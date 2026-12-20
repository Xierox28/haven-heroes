import { NextResponse } from "next/server";
import {
  GEAR_BY_ID,
  STARTER_HEROES,
  computeHeroStats,
  getHeroById,
} from "@/lib/game-data";
import { STORY_STAGE_COUNT } from "@/lib/modes-data";
import {
  findPlayerById,
  getCustomHeroes,
  getPlayerGear,
  getPlayerHeroes,
  requireAuthPlayer,
} from "@/lib/server-game";
import type {
  InspectGearView,
  InspectHeroView,
  InspectPlayerPayload,
} from "@/types/game";

export async function GET(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const playerId = String(searchParams.get("playerId") ?? "").trim();
  if (!playerId) {
    return NextResponse.json({ error: "Missing playerId" }, { status: 400 });
  }

  try {
    const target = await findPlayerById(playerId);
    if (!target) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    const [heroes, gear, customHeroes] = await Promise.all([
      getPlayerHeroes(target.id),
      getPlayerGear(target.id),
      getCustomHeroes(true),
    ]);

    const gearByHero = new Map<string, typeof gear>();
    for (const g of gear) {
      if (!g.equippedHeroId) continue;
      const list = gearByHero.get(g.equippedHeroId) ?? [];
      list.push(g);
      gearByHero.set(g.equippedHeroId, list);
    }

    const equipped = heroes
      .filter((h) => typeof h.partySlot === "number" && h.partySlot >= 0)
      .sort((a, b) => (a.partySlot ?? 0) - (b.partySlot ?? 0));

    const team: InspectHeroView[] = equipped.map((h) => {
      const def = getHeroById(h.heroId, customHeroes);
      const eq = gearByHero.get(h.id) ?? [];
      const stats = def ? computeHeroStats(def, h, eq) : null;
      const gearViews: InspectGearView[] = eq.map((g) => ({
        id: g.id,
        gearId: g.gearId,
        slot: g.slot,
        rarity: g.rarity,
        level: g.level,
        grade: g.grade,
        name: g.name ?? GEAR_BY_ID[g.gearId]?.name ?? g.gearId,
        sprite: `/sprites/gear/${g.gearId}.png`,
      }));
      return {
        id: h.id,
        heroId: h.heroId,
        name: def?.name ?? h.heroId,
        rarity: def?.rarity ?? "common",
        level: h.level,
        stars: h.stars,
        teamSlot: h.partySlot ?? 0,
        power: stats?.power ?? 0,
        sprite: def?.sprite,
        element: def?.element,
        heroClass: def?.heroClass,
        gear: gearViews,
      };
    });

    const uniqueOwned = new Set(heroes.map((h) => h.heroId)).size;
    const totalHeroes = new Set([
      ...STARTER_HEROES.map((h) => h.id),
      ...customHeroes.map((h) => h.id),
    ]).size;

    const payload: InspectPlayerPayload = {
      id: target.id,
      username: target.username,
      level: target.level,
      teamPower: target.teamPower,
      bestWave: target.bestWave,
      storyProgress: target.storyProgress ?? 0,
      storyTotal: STORY_STAGE_COUNT,
      raidWins: target.raidWins ?? 0,
      collectionCount: uniqueOwned,
      totalHeroes,
      pityMythic: target.pityMythic ?? 0,
      lastOnlineAt: target.lastOnlineAt,
      team,
    };

    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to inspect player" },
      { status: 500 }
    );
  }
}
