import { NextResponse } from "next/server";
import {
  createGearInstance,
  getSalvageValue,
  getWaveData,
  rollGearDrop,
} from "@/lib/game-data";
import {
  getChapterForStage,
  getRaidBossById,
  getStageByLinearIndex,
  getStageLinearIndex,
  STORY_STAGE_COUNT,
  type PlayModeType,
  type RaidDifficulty,
  type RaidOdds,
} from "@/lib/modes-data";
import {
  getServerEvent,
  insertGearDropsWithLimit,
  requireAuthPlayer,
  toPublicPlayer,
  updatePlayer,
} from "@/lib/server-game";
import type { PlayerGear, Rarity } from "@/types/game";

function applyXp(level: number, xp: number, gain: number): { level: number; xp: number } {
  let nextLevel = level;
  let nextXp = xp + gain;
  while (nextXp >= nextLevel * 100) {
    nextXp -= nextLevel * 100;
    nextLevel += 1;
  }
  return { level: nextLevel, xp: nextXp };
}

function rollRaidRarity(odds: RaidOdds, fallbackRarity: Rarity): Rarity {
  const entries: Array<{ rarity: Rarity; weight: number }> = [];
  if ((odds.mythic ?? 0) > 0) entries.push({ rarity: "mythic", weight: odds.mythic! });
  if ((odds.legend ?? 0) > 0) entries.push({ rarity: "legend", weight: odds.legend! });
  if ((odds.epic ?? 0) > 0) entries.push({ rarity: "epic", weight: odds.epic! });
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  if (total <= 0) return fallbackRarity;
  let roll = Math.random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.rarity;
  }
  return entries[entries.length - 1]?.rarity ?? fallbackRarity;
}

function splitAutoSalvageDrops(
  drops: Omit<PlayerGear, "id" | "playerId">[],
  autoSalvageSet: Set<Rarity>
): {
  kept: Omit<PlayerGear, "id" | "playerId">[];
  salvagedCount: number;
  salvagedOre: number;
  salvagedSeeds: number;
} {
  const kept: Omit<PlayerGear, "id" | "playerId">[] = [];
  let salvagedCount = 0;
  let salvagedOre = 0;
  let salvagedSeeds = 0;
  for (const d of drops) {
    if (autoSalvageSet.has(d.rarity)) {
      const val = getSalvageValue(d.rarity, d.level);
      salvagedCount += 1;
      salvagedOre += val.ore;
      salvagedSeeds += val.seeds;
    } else {
      kept.push(d);
    }
  }
  return { kept, salvagedCount, salvagedOre, salvagedSeeds };
}

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      wave?: number;
      cleared?: boolean;
      setWave?: number;
      mode?: PlayModeType;
      stageId?: string;
      raidId?: string;
      difficulty?: RaidDifficulty;
      success?: boolean;
      autoSalvageRarities?: Rarity[];
    };
    const player = auth.player;
    const autoSalvageSet = new Set<Rarity>(
      Array.isArray(body.autoSalvageRarities) ? body.autoSalvageRarities : []
    );
    const now = new Date().toISOString();

    if (typeof body.setWave === "number") {
      const target = Math.max(1, Math.min(Math.floor(body.setWave), player.bestWave));
      const updated = await updatePlayer(player.id, {
        currentWave: target,
        lastOnlineAt: now,
      });
      return NextResponse.json({ player: updated });
    }

    if (body.success === false) {
      const updated =
        (await updatePlayer(player.id, { lastOnlineAt: now })) ?? toPublicPlayer(player);
      return NextResponse.json({
        player: updated,
        rewards: { gems: 0, seeds: 0, crystals: 0, xp: 0, ore: 0 },
        droppedGear: null,
        droppedGears: [],
      });
    }

    const mode: PlayModeType =
      body.mode === "story" || body.mode === "raid" ? body.mode : "infinite";
    const event = await getServerEvent();
    const gemsMult = event.active ? Math.max(1, event.gemsMult) : 1;
    const luckMult = event.active ? Math.max(1, event.luckMult) : 1;

    if (mode === "story") {
      const stageId = String(body.stageId ?? "");
      const idx = getStageLinearIndex(stageId);
      const stage = idx >= 0 ? getStageByLinearIndex(idx) : undefined;
      const chapter = stage ? getChapterForStage(stage.id) : undefined;
      if (!stage || !chapter) {
        return NextResponse.json({ error: "Invalid story stage" }, { status: 400 });
      }
      if (idx > player.storyProgress) {
        return NextResponse.json({ error: "Story stage is locked" }, { status: 403 });
      }

      const rewardGems = Math.round(stage.rewardGems * gemsMult);
      const rewardSeeds = stage.rewardSeeds;
      const rewardCrystals = stage.tag === "BOSS" ? 5 : 0;
      const rewardXp = Math.round(stage.rewardSeeds * 0.2);
      const baseOre = stage.tag === "BOSS" ? 12 : 4;

      const dropChance = stage.tag === "BOSS" ? 1 : 0.55;
      const pendingDrops: Omit<PlayerGear, "id" | "playerId">[] = [];
      if (chapter.lootGearIds.length > 0 && Math.random() < dropChance) {
        const pickedId =
          chapter.lootGearIds[Math.floor(Math.random() * chapter.lootGearIds.length)];
        pendingDrops.push(createGearInstance(pickedId));
      }

      const split = splitAutoSalvageDrops(pendingDrops, autoSalvageSet);
      const dropRes = await insertGearDropsWithLimit(player.id, split.kept);
      const nextStoryProgress =
        idx === player.storyProgress
          ? Math.min(STORY_STAGE_COUNT, player.storyProgress + 1)
          : player.storyProgress;
      const xpRes = applyXp(player.level, player.xp, rewardXp);

      const totalOre = baseOre + split.salvagedOre + dropRes.autoSalvagedOre;
      const totalSeeds = rewardSeeds + split.salvagedSeeds + dropRes.autoSalvagedSeeds;

      const updated = await updatePlayer(player.id, {
        level: xpRes.level,
        xp: xpRes.xp,
        seeds: player.seeds + totalSeeds,
        gems: player.gems + rewardGems,
        crystals: player.crystals + rewardCrystals,
        ore: player.ore + totalOre,
        storyProgress: nextStoryProgress,
        lastOnlineAt: now,
      });

      return NextResponse.json({
        player: updated,
        rewards: {
          gems: rewardGems,
          seeds: totalSeeds,
          crystals: rewardCrystals,
          xp: rewardXp,
          ore: totalOre,
        },
        autoSalvagedCount: split.salvagedCount,
        droppedGear: dropRes.inserted[0] ?? null,
        droppedGears: dropRes.inserted,
      });
    }

    if (mode === "raid") {
      const boss = getRaidBossById(String(body.raidId ?? ""));
      const difficulty = body.difficulty;
      if (
        !boss ||
        (difficulty !== "normal" && difficulty !== "hard" && difficulty !== "abyss")
      ) {
        return NextResponse.json({ error: "Invalid raid boss or difficulty" }, { status: 400 });
      }
      const diff = boss.difficulties[difficulty];
      const rewardGems = Math.round(diff.rewardGems * gemsMult);
      const rewardCrystals = diff.rewardCrystals;
      const rewardSeeds = Math.round(diff.rewardGems * 4);
      const rewardXp = Math.round(diff.rewardGems * 1.2);
      const baseOre = difficulty === "abyss" ? 40 : difficulty === "hard" ? 22 : 12;

      const dropCount = difficulty === "abyss" ? 2 : Math.random() < 0.45 ? 2 : 1;
      const pendingDrops: Omit<PlayerGear, "id" | "playerId">[] = [];
      for (let i = 0; i < dropCount; i++) {
        const pickedId =
          boss.dropGearIds[Math.floor(Math.random() * boss.dropGearIds.length)];
        const rarity = rollRaidRarity(diff.odds, diff.minRarity);
        const minQuality = difficulty === "abyss" ? 55 : difficulty === "hard" ? 35 : 15;
        pendingDrops.push(createGearInstance(pickedId, rarity, minQuality));
      }

      const split = splitAutoSalvageDrops(pendingDrops, autoSalvageSet);
      const dropRes = await insertGearDropsWithLimit(player.id, split.kept);
      const xpRes = applyXp(player.level, player.xp, rewardXp);
      const totalOre = baseOre + split.salvagedOre + dropRes.autoSalvagedOre;
      const totalSeeds = rewardSeeds + split.salvagedSeeds + dropRes.autoSalvagedSeeds;

      const updated = await updatePlayer(player.id, {
        level: xpRes.level,
        xp: xpRes.xp,
        seeds: player.seeds + totalSeeds,
        gems: player.gems + rewardGems,
        crystals: player.crystals + rewardCrystals,
        ore: player.ore + totalOre,
        raidWins: player.raidWins + 1,
        lastOnlineAt: now,
      });

      return NextResponse.json({
        player: updated,
        rewards: {
          gems: rewardGems,
          seeds: totalSeeds,
          crystals: rewardCrystals,
          xp: rewardXp,
          ore: totalOre,
        },
        autoSalvagedCount: split.salvagedCount,
        droppedGear: dropRes.inserted[0] ?? null,
        droppedGears: dropRes.inserted,
      });
    }

    const waveNum = Math.max(1, Math.floor(Number(body.wave ?? player.currentWave)));
    if (waveNum > player.bestWave + 1) {
      return NextResponse.json({ error: "Invalid wave progression" }, { status: 400 });
    }

    const cleared = body.cleared !== false;
    if (!cleared) {
      const updated = await updatePlayer(player.id, {
        currentWave: Math.max(1, waveNum),
        lastOnlineAt: now,
      });
      return NextResponse.json({
        player: updated,
        rewards: { gems: 0, seeds: 0, crystals: 0, xp: 0, ore: 0 },
        droppedGear: null,
        droppedGears: [],
      });
    }

    const waveData = getWaveData(waveNum);
    const rewardSeeds = waveData.enemy.rewardSeeds;
    const rewardGems = Math.round(waveData.enemy.rewardGems * gemsMult);
    const rewardCrystals = waveData.enemy.rewardCrystals;
    const rewardXp = waveData.enemy.rewardXp;
    const baseOre = waveData.isBoss ? 8 : 0;

    const xpRes = applyXp(player.level, player.xp, rewardXp);
    const nextWave = waveNum + 1;
    const nextBestWave = Math.max(player.bestWave, nextWave);

    const pendingDrops: Omit<PlayerGear, "id" | "playerId">[] = [];
    if (Math.random() < waveData.gearDropChance) {
      pendingDrops.push(rollGearDrop(waveNum, luckMult));
    }
    const split = splitAutoSalvageDrops(pendingDrops, autoSalvageSet);
    const dropRes = await insertGearDropsWithLimit(player.id, split.kept);
    const totalOre = baseOre + split.salvagedOre + dropRes.autoSalvagedOre;
    const totalSeeds = rewardSeeds + split.salvagedSeeds + dropRes.autoSalvagedSeeds;

    const updated = await updatePlayer(player.id, {
      level: xpRes.level,
      xp: xpRes.xp,
      currentWave: nextWave,
      bestWave: nextBestWave,
      seeds: player.seeds + totalSeeds,
      gems: player.gems + rewardGems,
      crystals: player.crystals + rewardCrystals,
      ore: player.ore + totalOre,
      lastOnlineAt: now,
    });

    return NextResponse.json({
      player: updated,
      rewards: {
        seeds: totalSeeds,
        gems: rewardGems,
        crystals: rewardCrystals,
        xp: rewardXp,
        ore: totalOre,
      },
      autoSalvagedCount: split.salvagedCount,
      droppedGear: dropRes.inserted[0] ?? null,
      droppedGears: dropRes.inserted,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Wave claim failed" },
      { status: 500 }
    );
  }
}
