import { NextResponse } from "next/server";
import {
  DUPE_MAX_GEMS,
  MAX_HERO_STARS,
  RARITY_META,
  rollGachaPull,
  SHOP_COSTS,
} from "@/lib/game-data";
import {
  createAnnouncement,
  getActiveBanner,
  getAllHeroPool,
  getCustomHeroes,
  getPlayerHeroes,
  getServerEvent,
  insertPlayerHeroes,
  recomputeAndSaveTeamPower,
  requireAuthPlayer,
  updatePlayer,
  updatePlayerHero,
} from "@/lib/server-game";
import type {
  GachaRates,
  GlobalAnnouncement,
  PlayerHero,
  Rarity,
  SummonResultItem,
} from "@/types/game";

const ALLOWED_COUNTS = new Set([1, 10, 50]);

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      count?: number;
      currency?: "gems" | "crystals";
    };
    const count = Number(body.count ?? 1);
    const currency = body.currency === "crystals" ? "crystals" : "gems";

    if (!ALLOWED_COUNTS.has(count)) {
      return NextResponse.json({ error: "Summon count must be 1, 10, or 50" }, { status: 400 });
    }
    if (currency === "crystals" && count !== 10) {
      return NextResponse.json(
        { error: "Crystal Super Summon is only available as 10x" },
        { status: 400 }
      );
    }

    const player = auth.player;
    if (currency === "gems" && count === 50 && !player.multi50Unlocked) {
      return NextResponse.json(
        { error: "Unlock 50x Summon in the Crystal Shop first" },
        { status: 403 }
      );
    }

    const [banner, customHeroes, existingHeroes, serverEvent] = await Promise.all([
      getActiveBanner(),
      getCustomHeroes(true),
      getPlayerHeroes(player.id),
      getServerEvent(),
    ]);

    const gemCost = currency === "gems" ? banner.costGems * count : 0;
    const crystalCost = currency === "crystals" ? SHOP_COSTS.superSummon10 : 0;

    if (currency === "gems" && player.gems < gemCost) {
      return NextResponse.json({ error: "Not enough Gems" }, { status: 400 });
    }
    if (currency === "crystals" && player.crystals < crystalCost) {
      return NextResponse.json({ error: "Not enough Event Crystals" }, { status: 400 });
    }

    const effectiveRates: GachaRates =
      currency === "crystals"
        ? {
            ...banner.rates,
            mythic: banner.rates.mythic * 5,
            secret: banner.rates.secret * 5,
            divine: banner.rates.divine * 5,
          }
        : banner.rates;

    const pool = getAllHeroPool(customHeroes);
    const luckMult = serverEvent.active ? Math.max(1, serverEvent.luckMult) : 1;

    const ownedMap = new Map<string, PlayerHero>();
    for (const h of existingHeroes) {
      const prev = ownedMap.get(h.heroId);
      if (!prev || h.stars > prev.stars || h.level > prev.level) {
        ownedMap.set(h.heroId, h);
      }
    }

    const pendingNew = new Map<string, { stars: number; resultIndices: number[] }>();
    const updatedStarsMap = new Map<string, { hero: PlayerHero; stars: number }>();

    let pity = player.pityMythic;
    let gemsGainedTotal = 0;
    let upgradedParty = false;
    const results: SummonResultItem[] = [];
    const announceQueue: { heroName: string; rarity: Rarity }[] = [];

    for (let i = 0; i < count; i++) {
      const pull = rollGachaPull(effectiveRates, pity, banner.pityMythic, luckMult, pool);
      pity = pull.nextPity;
      const hid = pull.hero.id;
      const existing = ownedMap.get(hid);
      const pending = pendingNew.get(hid);

      if (!existing && !pending) {
        pendingNew.set(hid, { stars: 1, resultIndices: [i] });
        results.push({
          heroId: hid,
          rarity: pull.rarity,
          isNew: true,
          autoSold: false,
          seedsGained: 0,
          gemsGained: 0,
        });
      } else if (pending) {
        if (pending.stars < MAX_HERO_STARS) {
          pending.stars += 1;
          pending.resultIndices.push(i);
          results.push({
            heroId: hid,
            rarity: pull.rarity,
            isNew: false,
            autoSold: false,
            seedsGained: 0,
            gemsGained: 0,
            limitBreakTo: pending.stars - 1,
          });
        } else {
          const g = DUPE_MAX_GEMS[pull.rarity] ?? 15;
          gemsGainedTotal += g;
          results.push({
            heroId: hid,
            rarity: pull.rarity,
            isNew: false,
            autoSold: true,
            seedsGained: 0,
            gemsGained: g,
            maxedOut: true,
          });
        }
      } else if (existing) {
        const curStars = updatedStarsMap.get(existing.id)?.stars ?? existing.stars;
        if (curStars < MAX_HERO_STARS) {
          const nextStars = curStars + 1;
          updatedStarsMap.set(existing.id, { hero: existing, stars: nextStars });
          if (existing.partySlot !== null) upgradedParty = true;
          results.push({
            heroId: hid,
            rarity: pull.rarity,
            isNew: false,
            autoSold: false,
            seedsGained: 0,
            gemsGained: 0,
            limitBreakTo: nextStars - 1,
            playerHeroId: existing.id,
          });
        } else {
          const g = DUPE_MAX_GEMS[pull.rarity] ?? 15;
          gemsGainedTotal += g;
          results.push({
            heroId: hid,
            rarity: pull.rarity,
            isNew: false,
            autoSold: true,
            seedsGained: 0,
            gemsGained: g,
            maxedOut: true,
            playerHeroId: existing.id,
          });
        }
      }

      if (RARITY_META[pull.rarity].announcePull) {
        announceQueue.push({ heroName: pull.hero.name, rarity: pull.rarity });
      }
    }

    const newEntries = Array.from(pendingNew.entries());
    const addedHeroes = await insertPlayerHeroes(
      player.id,
      newEntries.map(([heroId, info]) => ({ heroId, stars: info.stars }))
    );

    addedHeroes.forEach((h, idx) => {
      const entry = newEntries[idx]?.[1];
      if (!entry) return;
      for (const rIdx of entry.resultIndices) {
        if (results[rIdx]) results[rIdx].playerHeroId = h.id;
      }
    });

    for (const { hero, stars } of updatedStarsMap.values()) {
      await updatePlayerHero(hero.id, player.id, { stars });
    }

    const newAnnouncements: GlobalAnnouncement[] = [];
    for (const item of announceQueue) {
      const label = RARITY_META[item.rarity].label.toUpperCase();
      const ann = await createAnnouncement(
        `${player.username} summoned [${label}] ${item.heroName}!`,
        "pull"
      );
      newAnnouncements.push(ann);
    }

    const updatedPlayer = await updatePlayer(player.id, {
      gems: player.gems - gemCost + gemsGainedTotal,
      crystals: player.crystals - crystalCost,
      pityMythic: pity,
      lastOnlineAt: new Date().toISOString(),
    });

    const finalPlayer = upgradedParty
      ? await updatePlayer(player.id, {
          teamPower: await recomputeAndSaveTeamPower(player.id),
        })
      : updatedPlayer;
    const allHeroes = await getPlayerHeroes(player.id);

    return NextResponse.json({
      player: finalPlayer,
      results,
      addedHeroes,
      heroes: allHeroes,
      gemsGained: gemsGainedTotal,
      announcements: newAnnouncements,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Summon failed" },
      { status: 500 }
    );
  }
}
