import { NextResponse } from "next/server";
import { RARITY_META, rollGachaPull, SHOP_COSTS } from "@/lib/game-data";
import {
  createAnnouncement,
  getActiveBanner,
  getAllHeroPool,
  getCustomHeroes,
  getPlayerHeroes,
  getServerEvent,
  insertPlayerHeroes,
  requireAuthPlayer,
  updatePlayer,
} from "@/lib/server-game";
import type { GachaRates, GlobalAnnouncement, Rarity, SummonResultItem } from "@/types/game";

const ALLOWED_COUNTS = new Set([1, 10, 50]);

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      count?: number;
      autoSellRarities?: Rarity[];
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
    const ownedIds = new Set(existingHeroes.map((h) => h.heroId));
    const autoSellSet = new Set<Rarity>(
      Array.isArray(body.autoSellRarities) ? body.autoSellRarities : []
    );
    const luckMult = serverEvent.active ? Math.max(1, serverEvent.luckMult) : 1;

    let pity = player.pityMythic;
    let seedsGainedTotal = 0;
    const toInsert: { heroId: string; resultIndex: number }[] = [];
    const results: SummonResultItem[] = [];
    const announceQueue: { heroName: string; rarity: Rarity }[] = [];

    for (let i = 0; i < count; i++) {
      const pull = rollGachaPull(
        effectiveRates,
        pity,
        banner.pityMythic,
        luckMult,
        pool
      );
      pity = pull.nextPity;

      const isNew = !ownedIds.has(pull.hero.id);
      const shouldAutoSell =
        autoSellSet.has(pull.rarity) &&
        pull.rarity !== "mythic" &&
        pull.rarity !== "secret" &&
        pull.rarity !== "divine";

      if (shouldAutoSell) {
        const seeds = RARITY_META[pull.rarity].sellSeeds;
        seedsGainedTotal += seeds;
        results.push({
          heroId: pull.hero.id,
          rarity: pull.rarity,
          isNew,
          autoSold: true,
          seedsGained: seeds,
        });
      } else {
        ownedIds.add(pull.hero.id);
        toInsert.push({ heroId: pull.hero.id, resultIndex: i });
        results.push({
          heroId: pull.hero.id,
          rarity: pull.rarity,
          isNew,
          autoSold: false,
          seedsGained: 0,
        });
      }

      if (RARITY_META[pull.rarity].announcePull) {
        announceQueue.push({ heroName: pull.hero.name, rarity: pull.rarity });
      }
    }

    const addedHeroes = await insertPlayerHeroes(
      player.id,
      toInsert.map((item) => ({ heroId: item.heroId }))
    );

    addedHeroes.forEach((h, idx) => {
      const targetIdx = toInsert[idx]?.resultIndex;
      if (targetIdx !== undefined && results[targetIdx]) {
        results[targetIdx].playerHeroId = h.id;
      }
    });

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
      gems: player.gems - gemCost,
      crystals: player.crystals - crystalCost,
      seeds: player.seeds + seedsGainedTotal,
      pityMythic: pity,
      lastOnlineAt: new Date().toISOString(),
    });

    return NextResponse.json({
      player: updatedPlayer,
      results,
      addedHeroes,
      announcements: newAnnouncements,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Summon failed" },
      { status: 500 }
    );
  }
}
