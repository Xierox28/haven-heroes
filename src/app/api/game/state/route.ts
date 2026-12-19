import { NextResponse } from "next/server";
import { DUPE_MAX_GEMS, getHeroById, MAX_HERO_STARS } from "@/lib/game-data";
import {
  buildGameState,
  deletePlayerHeroes,
  getCustomHeroes,
  getPlayerGear,
  getPlayerHeroes,
  recomputeAndSaveTeamPower,
  requireAuthPlayer,
  updatePlayer,
  updatePlayerGear,
  updatePlayerHero,
} from "@/lib/server-game";
import type { PlayerHero } from "@/types/game";

async function consolidateDuplicateHeroes(playerId: string): Promise<void> {
  const heroes = await getPlayerHeroes(playerId);
  const byHeroId = new Map<string, PlayerHero[]>();
  for (const h of heroes) {
    const list = byHeroId.get(h.heroId) ?? [];
    list.push(h);
    byHeroId.set(h.heroId, list);
  }

  let hasDupes = false;
  for (const list of byHeroId.values()) {
    if (list.length > 1) {
      hasDupes = true;
      break;
    }
  }
  if (!hasDupes) return;

  const [gear, customHeroes] = await Promise.all([
    getPlayerGear(playerId),
    getCustomHeroes(true),
  ]);

  const toDelete: string[] = [];
  let gemsGained = 0;

  for (const [heroId, list] of byHeroId.entries()) {
    if (list.length <= 1) continue;

    list.sort((a, b) => {
      const aEq = a.partySlot !== null ? 1 : 0;
      const bEq = b.partySlot !== null ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
      if (a.level !== b.level) return b.level - a.level;
      return b.stars - a.stars;
    });

    const keeper = list[0];
    const dupes = list.slice(1);
    const def = getHeroById(heroId, customHeroes);
    const rarity = def?.rarity ?? "common";

    let totalExtraStars = 0;
    for (const d of dupes) totalExtraStars += Math.max(1, d.stars);

    const combinedStars = keeper.stars + totalExtraStars;
    const nextStars = Math.min(MAX_HERO_STARS, combinedStars);
    const overflow = Math.max(0, combinedStars - MAX_HERO_STARS);
    if (overflow > 0) {
      gemsGained += overflow * (DUPE_MAX_GEMS[rarity] ?? 15);
    }

    const keeperSlots = new Set(
      gear.filter((g) => g.equippedHeroId === keeper.id).map((g) => g.slot)
    );
    for (const d of dupes) {
      const dGear = gear.filter((g) => g.equippedHeroId === d.id);
      for (const g of dGear) {
        if (!keeperSlots.has(g.slot)) {
          keeperSlots.add(g.slot);
          await updatePlayerGear(g.id, playerId, { equippedHeroId: keeper.id });
        } else {
          await updatePlayerGear(g.id, playerId, { equippedHeroId: null });
        }
      }
      toDelete.push(d.id);
    }

    if (nextStars !== keeper.stars) {
      await updatePlayerHero(keeper.id, playerId, { stars: nextStars });
    }
  }

  await deletePlayerHeroes(toDelete, playerId);
  const teamPower = await recomputeAndSaveTeamPower(playerId);
  const current = await requireAuthPlayer();
  if (current.player) {
    await updatePlayer(playerId, {
      gems: current.player.gems + gemsGained,
      teamPower,
    });
  }
}

export async function GET() {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  await consolidateDuplicateHeroes(auth.player.id);

  const state = await buildGameState(auth.player.id);
  if (!state) {
    return NextResponse.json({ error: "Player state not found" }, { status: 404 });
  }
  return NextResponse.json(state);
}
