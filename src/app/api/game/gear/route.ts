import { NextResponse } from "next/server";
import {
  getGearGrade,
  getGearUpgradeCost,
  getReforgeCost,
  getSalvageValue,
  RARITY_META,
  rollGearQuality,
  rollGearSubStats,
} from "@/lib/game-data";
import {
  deletePlayerGear,
  getPlayerGear,
  getPlayerHeroes,
  recomputeAndSaveTeamPower,
  requireAuthPlayer,
  updatePlayer,
  updatePlayerGear,
} from "@/lib/server-game";

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      action?: "equip" | "unequip" | "upgrade" | "sell" | "salvage" | "reforge";
      gearInstanceId?: string;
      gearInstanceIds?: string[];
      heroInstanceId?: string;
    };

    const player = auth.player;
    const [gearList, heroes] = await Promise.all([
      getPlayerGear(player.id),
      getPlayerHeroes(player.id),
    ]);

    if (body.action === "equip") {
      const targetGear = gearList.find((g) => g.id === body.gearInstanceId);
      const targetHero = heroes.find((h) => h.id === body.heroInstanceId);
      if (!targetGear || !targetHero) {
        return NextResponse.json({ error: "Gear or hero not found" }, { status: 404 });
      }
      const conflict = gearList.find(
        (g) =>
          g.equippedHeroId === targetHero.id &&
          g.slot === targetGear.slot &&
          g.id !== targetGear.id
      );
      if (conflict) {
        await updatePlayerGear(conflict.id, player.id, { equippedHeroId: null });
      }
      await updatePlayerGear(targetGear.id, player.id, { equippedHeroId: targetHero.id });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, gear: nextGear });
    }

    if (body.action === "unequip") {
      const targetGear = gearList.find((g) => g.id === body.gearInstanceId);
      if (!targetGear) {
        return NextResponse.json({ error: "Gear not found" }, { status: 404 });
      }
      await updatePlayerGear(targetGear.id, player.id, { equippedHeroId: null });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, gear: nextGear });
    }

    if (body.action === "upgrade") {
      const targetGear = gearList.find((g) => g.id === body.gearInstanceId);
      if (!targetGear) {
        return NextResponse.json({ error: "Gear not found" }, { status: 404 });
      }
      const cost = getGearUpgradeCost(targetGear.level, targetGear.rarity);
      if (player.seeds < cost) {
        return NextResponse.json({ error: "Not enough Seeds" }, { status: 400 });
      }
      await updatePlayerGear(targetGear.id, player.id, { level: targetGear.level + 1 });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { seeds: player.seeds - cost, teamPower }),
      ]);
      return NextResponse.json({ player: updatedPlayer, gear: nextGear });
    }

    if (body.action === "reforge") {
      const targetGear = gearList.find((g) => g.id === body.gearInstanceId);
      if (!targetGear) {
        return NextResponse.json({ error: "Gear not found" }, { status: 404 });
      }
      const oreCost = getReforgeCost(targetGear.rarity);
      if (player.ore < oreCost) {
        return NextResponse.json({ error: "Not enough Reforge Ore" }, { status: 400 });
      }
      const nextQuality = rollGearQuality();
      const nextGrade = getGearGrade(nextQuality);
      const nextStats = rollGearSubStats(targetGear.rarity, nextQuality);
      const reforged = await updatePlayerGear(targetGear.id, player.id, {
        quality: nextQuality,
        grade: nextGrade,
        stats: nextStats,
      });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { ore: player.ore - oreCost, teamPower }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        gear: nextGear,
        reforgedGear: reforged,
      });
    }

    if (body.action === "salvage") {
      const ids = Array.isArray(body.gearInstanceIds)
        ? body.gearInstanceIds
        : body.gearInstanceId
          ? [body.gearInstanceId]
          : [];
      const toSalvage = gearList.filter(
        (g) => ids.includes(g.id) && g.equippedHeroId === null
      );
      if (toSalvage.length === 0) {
        return NextResponse.json(
          { error: "No unequipped gear selected to salvage" },
          { status: 400 }
        );
      }
      let oreGained = 0;
      let seedsGained = 0;
      for (const g of toSalvage) {
        const val = getSalvageValue(g.rarity, g.level);
        oreGained += val.ore;
        seedsGained += val.seeds;
      }
      await deletePlayerGear(
        toSalvage.map((g) => g.id),
        player.id
      );
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, {
          ore: player.ore + oreGained,
          seeds: player.seeds + seedsGained,
        }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        gear: nextGear,
        oreGained,
        seedsGained,
      });
    }

    if (body.action === "sell") {
      const ids = Array.isArray(body.gearInstanceIds)
        ? body.gearInstanceIds
        : body.gearInstanceId
          ? [body.gearInstanceId]
          : [];
      const toSell = gearList.filter((g) => ids.includes(g.id));
      if (toSell.length === 0) {
        return NextResponse.json({ error: "No gear selected" }, { status: 400 });
      }
      let seedsGained = 0;
      for (const g of toSell) {
        seedsGained += Math.round((RARITY_META[g.rarity]?.sellSeeds ?? 25) * 0.6 * g.level);
      }
      await deletePlayerGear(
        toSell.map((g) => g.id),
        player.id
      );
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { seeds: player.seeds + seedsGained, teamPower }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        gear: nextGear,
        seedsGained,
      });
    }

    return NextResponse.json({ error: "Invalid gear action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gear action failed" },
      { status: 500 }
    );
  }
}
