import { NextResponse } from "next/server";
import {
  createGearInstance,
  GEAR_BY_ID,
  getHeroById,
  RARITY_ORDER,
} from "@/lib/game-data";
import {
  findPlayerById,
  findPlayerByUsername,
  getCustomHeroes,
  insertPlayerGear,
  insertPlayerHeroes,
  requireAdminPlayer,
  updatePlayer,
} from "@/lib/server-game";
import type { PlayerGear, PlayerHero, PlayerRole, Rarity } from "@/types/game";

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      playerId?: string;
      username?: string;
      gems?: number;
      seeds?: number;
      crystals?: number;
      ore?: number;
      heroId?: string;
      gearId?: string;
      gearRarity?: Rarity;
      role?: PlayerRole;
    };

    const target = body.playerId
      ? await findPlayerById(body.playerId)
      : body.username
        ? await findPlayerByUsername(body.username)
        : null;

    if (!target) {
      return NextResponse.json({ error: "Target player not found" }, { status: 404 });
    }

    let addedHero: PlayerHero | null = null;
    if (body.heroId) {
      const customHeroes = await getCustomHeroes(false);
      if (!getHeroById(body.heroId, customHeroes)) {
        return NextResponse.json({ error: "Hero ID not found" }, { status: 400 });
      }
      const inserted = await insertPlayerHeroes(target.id, [{ heroId: body.heroId }]);
      addedHero = inserted[0] ?? null;
    }

    let addedGear: PlayerGear | null = null;
    if (body.gearId) {
      if (!GEAR_BY_ID[body.gearId]) {
        return NextResponse.json({ error: "Gear ID not found" }, { status: 400 });
      }
      const validRarity = RARITY_ORDER.includes(body.gearRarity as Rarity)
        ? (body.gearRarity as Rarity)
        : undefined;
      addedGear = await insertPlayerGear(
        target.id,
        createGearInstance(body.gearId, validRarity)
      );
    }

    const addGems = Math.floor(Number(body.gems ?? 0));
    const addSeeds = Math.floor(Number(body.seeds ?? 0));
    const addCrystals = Math.floor(Number(body.crystals ?? 0));
    const addOre = Math.floor(Number(body.ore ?? 0));

    const updated = await updatePlayer(target.id, {
      gems: target.gems + addGems,
      seeds: target.seeds + addSeeds,
      crystals: target.crystals + addCrystals,
      ore: target.ore + addOre,
      role: body.role === "admin" || body.role === "player" ? body.role : target.role,
    });

    return NextResponse.json({ player: updated, addedHero, addedGear });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Grant failed" },
      { status: 500 }
    );
  }
}
