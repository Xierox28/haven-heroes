import { NextResponse } from "next/server";
import {
  getHeroById,
  getHeroUpgradeCost,
  MAX_PARTY_SIZE,
  RARITY_META,
} from "@/lib/game-data";
import {
  deletePlayerHeroes,
  getCustomHeroes,
  getPlayerHeroes,
  recomputeAndSaveTeamPower,
  requireAuthPlayer,
  updatePlayer,
  updatePlayerHero,
} from "@/lib/server-game";

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      action?: "equip" | "unequip" | "levelup" | "fuse" | "sell";
      heroInstanceId?: string;
      heroInstanceIds?: string[];
      partySlot?: number;
      materialIds?: string[];
      levels?: number;
      targetLevel?: number;
    };

    const player = auth.player;
    const [heroes, customHeroes] = await Promise.all([
      getPlayerHeroes(player.id),
      getCustomHeroes(true),
    ]);

    if (body.action === "equip") {
      const slot = Number(body.partySlot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_PARTY_SIZE) {
        return NextResponse.json({ error: "Invalid party slot (0-3)" }, { status: 400 });
      }
      const target = heroes.find((h) => h.id === body.heroInstanceId);
      if (!target) {
        return NextResponse.json({ error: "Hero not found" }, { status: 404 });
      }
      const sameHeroInParty = heroes.find(
        (h) =>
          h.heroId === target.heroId &&
          h.partySlot !== null &&
          h.partySlot !== slot &&
          h.id !== target.id
      );
      if (sameHeroInParty) {
        return NextResponse.json(
          { error: "Cannot place duplicate hero in the same team" },
          { status: 400 }
        );
      }
      const occupant = heroes.find((h) => h.partySlot === slot && h.id !== target.id);
      if (occupant) {
        await updatePlayerHero(occupant.id, player.id, { partySlot: null });
      }
      await updatePlayerHero(target.id, player.id, { partySlot: slot });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextHeroes, updatedPlayer] = await Promise.all([
        getPlayerHeroes(player.id),
        updatePlayer(player.id, { teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, heroes: nextHeroes });
    }

    if (body.action === "unequip") {
      const target = heroes.find((h) => h.id === body.heroInstanceId);
      if (!target) {
        return NextResponse.json({ error: "Hero not found" }, { status: 404 });
      }
      const inParty = heroes.filter((h) => h.partySlot !== null);
      if (inParty.length <= 1 && target.partySlot !== null) {
        return NextResponse.json(
          { error: "At least 1 hero must stay in your active party" },
          { status: 400 }
        );
      }
      await updatePlayerHero(target.id, player.id, { partySlot: null });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextHeroes, updatedPlayer] = await Promise.all([
        getPlayerHeroes(player.id),
        updatePlayer(player.id, { teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, heroes: nextHeroes });
    }

    if (body.action === "levelup") {
      const target = heroes.find((h) => h.id === body.heroInstanceId);
      if (!target) {
        return NextResponse.json({ error: "Hero not found" }, { status: 404 });
      }
      const rawSteps =
        typeof body.targetLevel === "number" && body.targetLevel > target.level
          ? Math.floor(body.targetLevel) - target.level
          : Math.floor(Number(body.levels ?? 1));
      const steps = Math.max(1, Math.min(200, rawSteps));
      let totalCost = 0;
      let nextLevel = target.level;
      for (let i = 0; i < steps; i++) {
        totalCost += getHeroUpgradeCost(nextLevel);
        nextLevel += 1;
      }
      if (player.seeds < totalCost) {
        return NextResponse.json({ error: "Not enough Seeds" }, { status: 400 });
      }
      await updatePlayerHero(target.id, player.id, { level: nextLevel });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextHeroes, updatedPlayer] = await Promise.all([
        getPlayerHeroes(player.id),
        updatePlayer(player.id, { seeds: player.seeds - totalCost, teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, heroes: nextHeroes });
    }

    if (body.action === "fuse") {
      const target = heroes.find((h) => h.id === body.heroInstanceId);
      if (!target) {
        return NextResponse.json({ error: "Target hero not found" }, { status: 404 });
      }
      const requestedIds = Array.isArray(body.materialIds) ? body.materialIds : [];
      const materials = heroes.filter(
        (h) =>
          h.id !== target.id &&
          h.heroId === target.heroId &&
          h.partySlot === null &&
          (requestedIds.length > 0 ? requestedIds.includes(h.id) : true)
      );
      if (materials.length === 0) {
        return NextResponse.json(
          { error: "No eligible duplicate heroes to fuse" },
          { status: 400 }
        );
      }
      const maxAdd = Math.max(0, 10 - target.stars);
      if (maxAdd <= 0) {
        return NextResponse.json({ error: "Hero is already max stars (10)" }, { status: 400 });
      }
      const consumed = materials.slice(0, maxAdd);
      await deletePlayerHeroes(
        consumed.map((m) => m.id),
        player.id
      );
      await updatePlayerHero(target.id, player.id, {
        stars: target.stars + consumed.length,
      });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextHeroes, updatedPlayer] = await Promise.all([
        getPlayerHeroes(player.id),
        updatePlayer(player.id, { teamPower }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        heroes: nextHeroes,
        fusedCount: consumed.length,
      });
    }

    if (body.action === "sell") {
      const ids = Array.isArray(body.heroInstanceIds)
        ? body.heroInstanceIds
        : body.heroInstanceId
          ? [body.heroInstanceId]
          : [];
      const toSell = heroes.filter((h) => ids.includes(h.id) && h.partySlot === null);
      if (toSell.length === 0) {
        return NextResponse.json(
          { error: "No sellable heroes selected (unequip from party first)" },
          { status: 400 }
        );
      }
      let seedsGained = 0;
      for (const h of toSell) {
        const def = getHeroById(h.heroId, customHeroes);
        const rarity = def?.rarity ?? "common";
        seedsGained += RARITY_META[rarity].sellSeeds * h.stars;
      }
      await deletePlayerHeroes(
        toSell.map((h) => h.id),
        player.id
      );
      const [nextHeroes, updatedPlayer] = await Promise.all([
        getPlayerHeroes(player.id),
        updatePlayer(player.id, { seeds: player.seeds + seedsGained }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        heroes: nextHeroes,
        seedsGained,
      });
    }

    return NextResponse.json({ error: "Invalid hero action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Hero action failed" },
      { status: 500 }
    );
  }
}
