import { NextResponse } from "next/server";
import {
  CRAFT_COSTS,
  createGearInstance,
  getGearGrade,
  getGearUpgradeCost,
  getReforgeCost,
  getSalvageValue,
  RARITY_META,
  rollGearQuality,
  rollGearSubStats,
  STARTER_GEAR,
} from "@/lib/game-data";
import {
  deletePlayerGear,
  getPlayerGear,
  getPlayerHeroes,
  insertGearDropsWithLimit,
  recomputeAndSaveTeamPower,
  requireAuthPlayer,
  updatePlayer,
  updatePlayerGear,
} from "@/lib/server-game";
import type { GearGrade, GearSlot } from "@/types/game";

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      action?: "equip" | "unequip" | "upgrade" | "sell" | "salvage" | "reforge" | "auto_reforge" | "craft";
      gearInstanceId?: string;
      gearInstanceIds?: string[];
      heroInstanceId?: string;
      targetGrade?: GearGrade;
      slot?: GearSlot;
      craftRarity?: "legend" | "mythic";
      targetLevel?: number;
      levels?: number;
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
      const rawSteps =
        typeof body.targetLevel === "number" && body.targetLevel > targetGear.level
          ? Math.floor(body.targetLevel) - targetGear.level
          : Math.floor(Number(body.levels ?? 1));
      const steps = Math.max(1, Math.min(200, rawSteps));
      let totalCost = 0;
      let nextLevel = targetGear.level;
      for (let i = 0; i < steps; i++) {
        totalCost += getGearUpgradeCost(nextLevel, targetGear.rarity);
        nextLevel += 1;
      }
      if (player.seeds < totalCost) {
        return NextResponse.json({ error: "Not enough Seeds" }, { status: 400 });
      }
      await updatePlayerGear(targetGear.id, player.id, { level: nextLevel });
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { seeds: player.seeds - totalCost, teamPower }),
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
      if (!reforged) {
        return NextResponse.json(
          { error: "Failed to save reforged gear" },
          { status: 500 }
        );
      }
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

    if (body.action === "auto_reforge") {
      const targetGear = gearList.find((g) => g.id === body.gearInstanceId);
      if (!targetGear) {
        return NextResponse.json({ error: "Gear not found" }, { status: 404 });
      }
      const oreCost = getReforgeCost(targetGear.rarity);
      if (player.ore < oreCost) {
        return NextResponse.json({ error: "Not enough Reforge Ore" }, { status: 400 });
      }
      const rank: Record<GearGrade, number> = { C: 0, B: 1, A: 2, S: 3, X: 4 };
      const goalGrade: GearGrade =
        body.targetGrade === "X" || body.targetGrade === "S" || body.targetGrade === "A"
          ? body.targetGrade
          : "S";
      const goalRank = rank[goalGrade];

      let remainingOre = player.ore;
      let rolls = 0;
      let bestQuality = targetGear.quality ?? 50;
      let bestGrade = targetGear.grade ?? getGearGrade(bestQuality);
      let bestStats = targetGear.stats;
      let hitTarget = false;

      while (remainingOre >= oreCost) {
        remainingOre -= oreCost;
        rolls += 1;
        const q = rollGearQuality();
        const g = getGearGrade(q);
        bestQuality = q;
        bestGrade = g;
        bestStats = rollGearSubStats(targetGear.rarity, q);
        if (rank[g] >= goalRank) {
          hitTarget = true;
          break;
        }
      }

      const reforged = await updatePlayerGear(targetGear.id, player.id, {
        quality: bestQuality,
        grade: bestGrade,
        stats: bestStats,
      });
      if (!reforged) {
        return NextResponse.json(
          { error: "Failed to save reforged gear (check Supabase grade X constraint)" },
          { status: 500 }
        );
      }
      const teamPower = await recomputeAndSaveTeamPower(player.id);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, { ore: remainingOre, teamPower }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        gear: nextGear,
        reforgedGear: reforged,
        rolls,
        hitTarget,
      });
    }

    if (body.action === "craft") {
      const slot: GearSlot =
        body.slot === "weapon" || body.slot === "armor" || body.slot === "accessory" || body.slot === "relic"
          ? body.slot
          : "weapon";
      const rarity: "legend" | "mythic" = body.craftRarity === "mythic" ? "mythic" : "legend";
      const oreCost = CRAFT_COSTS[rarity];
      if (player.ore < oreCost) {
        return NextResponse.json({ error: `Need ${oreCost} Ore` }, { status: 400 });
      }
      const pool = STARTER_GEAR.filter((g) => g.slot === slot);
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? STARTER_GEAR[0];
      const minQuality = rarity === "mythic" ? 45 : 25;
      const craftedDef = createGearInstance(picked.id, rarity, minQuality);
      const dropRes = await insertGearDropsWithLimit(player.id, [craftedDef]);
      const [nextGear, updatedPlayer] = await Promise.all([
        getPlayerGear(player.id),
        updatePlayer(player.id, {
          ore: player.ore - oreCost + dropRes.autoSalvagedOre,
          seeds: player.seeds + dropRes.autoSalvagedSeeds,
        }),
      ]);
      return NextResponse.json({
        player: updatedPlayer,
        gear: nextGear,
        craftedGear: dropRes.inserted[0] ?? null,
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
