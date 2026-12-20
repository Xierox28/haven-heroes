import { getWaveData } from "@/lib/game-data";
import type { HeroElement, Rarity } from "@/types/game";

export type PlayModeType = "infinite" | "story" | "raid";
export type RaidDifficulty = "normal" | "hard" | "abyss";

export interface RaidOdds {
  epic?: number;
  legend?: number;
  mythic?: number;
}

export interface StoryStageDef {
  id: string;
  chapterIndex: number;
  stageIndex: number;
  code: string;
  name: string;
  tag: "NORMAL" | "ELITE" | "BOSS";
  waveNumber: number;
  recPower: number;
  rewardGems: number;
  rewardSeeds: number;
}

export interface StoryChapterDef {
  index: number;
  name: string;
  bgSprite: string;
  element: HeroElement;
  lootGearIds: string[];
  stages: StoryStageDef[];
}

export interface RaidDifficultyDef {
  label: string;
  bossLv: number;
  recPower: number;
  rewardGems: number;
  rewardCrystals: number;
  odds: RaidOdds;
  oddsLabel: string;
  minRarity: Rarity;
}

export interface RaidBossDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  bgSprite: string;
  element: HeroElement;
  baseWave: number;
  dropGearIds: string[];
  difficulties: Record<RaidDifficulty, RaidDifficultyDef>;
}

export function computeRecPowerForWave(waveNumber: number, isRaid = false): number {
  const data = getWaveData(waveNumber);
  const effectiveHp = isRaid ? data.enemy.hp * 2.2 : data.enemy.hp;
  const divisor = isRaid ? 68 : data.isBoss ? 30 : 18;
  return Math.max(80, Math.round(effectiveHp / divisor));
}

export function formatRaidOddsLabel(odds: RaidOdds): string {
  const parts: string[] = [];
  if (odds.epic && odds.epic > 0) parts.push(`EPIC ${odds.epic}%`);
  if (odds.legend && odds.legend > 0) parts.push(`LEGEND ${odds.legend}%`);
  if (odds.mythic && odds.mythic > 0) parts.push(`MYTHIC ${odds.mythic}%`);
  return parts.join(" • ");
}

function makeRaidDiff(
  label: string,
  bossLv: number,
  rewardGems: number,
  rewardCrystals: number,
  odds: RaidOdds,
  minRarity: Rarity
): RaidDifficultyDef {
  return {
    label,
    bossLv,
    recPower: computeRecPowerForWave(bossLv, true),
    rewardGems,
    rewardCrystals,
    odds,
    oddsLabel: formatRaidOddsLabel(odds),
    minRarity,
  };
}

const CHAPTER_SPECS: Array<{
  name: string;
  bgSprite: string;
  element: HeroElement;
  stageNames: string[];
  lootGearIds: string[];
  baseWave: number;
}> = [
  {
    name: "Infinity Castle",
    bgSprite: "/sprites/bg-infinity-castle.webp",
    element: "flame",
    stageNames: ["Lantern Path", "Stone Steps", "Wooden Gate", "Hall of Pillars", "Upper Moon Oni"],
    lootGearIds: ["wooden-katana", "nichirin-blade", "cloth-haori", "checkered-haori", "seed-charm"],
    baseWave: 1,
  },
  {
    name: "Shibuya Crossing",
    bgSprite: "/sprites/bg-shibuya-crossing.webp",
    element: "void",
    stageNames: ["Neon Scramble", "Station Exit", "Curtain Edge", "Subway Abyss", "Special Grade"],
    lootGearIds: ["jujutsu-coat", "inverted-spear", "gojo-blindfold", "cursed-finger", "leaf-headband"],
    baseWave: 26,
  },
  {
    name: "Grand Line",
    bgSprite: "/sprites/bg-grand-line.webp",
    element: "water",
    stageNames: ["Calm Harbor", "Sea Mist", "Cannon Deck", "Tempest Reef", "Sea Emperor"],
    lootGearIds: ["enma-katana", "straw-hat-relic", "nichirin-blade", "leaf-headband"],
    baseWave: 61,
  },
  {
    name: "Plantation 13",
    bgSprite: "/sprites/bg-franxx-plantation.webp",
    element: "flame",
    stageNames: ["Sakura Dome", "Hangar Wing", "Glass Bridge", "Klaxosaur Front", "Gutenberg Dragon"],
    lootGearIds: ["franxx-plugsuit", "red-horns-band", "strelitzia-lance", "darling-core"],
    baseWave: 101,
  },
  {
    name: "Divine Citadel",
    bgSprite: "/sprites/bg-divine-citadel.webp",
    element: "light",
    stageNames: ["Cloud Gate", "Aurora Steps", "Starlight Sanctum", "Golden Throne", "Astral Overlord"],
    lootGearIds: ["divine-mantle", "strelitzia-lance", "darling-core", "straw-hat-relic"],
    baseWave: 161,
  },
];

export const STORY_CHAPTERS: StoryChapterDef[] = CHAPTER_SPECS.map((c, ci) => ({
  index: ci + 1,
  name: c.name,
  bgSprite: c.bgSprite,
  element: c.element,
  lootGearIds: c.lootGearIds,
  stages: c.stageNames.map((sname, si) => {
    const waveNumber = c.baseWave + si * 2;
    return {
      id: `${ci + 1}-${si + 1}`,
      chapterIndex: ci + 1,
      stageIndex: si + 1,
      code: `${ci + 1}-${si + 1}`,
      name: sname,
      tag: si === 4 ? "BOSS" : si >= 2 ? "ELITE" : "NORMAL",
      waveNumber,
      recPower: computeRecPowerForWave(waveNumber, false),
      rewardGems: 40 + ci * 35 + si * 20,
      rewardSeeds: Math.round((150 + ci * 280) * (1 + si * 0.35)),
    };
  }),
}));

export const STORY_STAGES: StoryStageDef[] = STORY_CHAPTERS.flatMap((c) => c.stages);
export const STORY_STAGE_COUNT = STORY_STAGES.length;

export function getStageLinearIndex(stageId: string): number {
  return STORY_STAGES.findIndex((s) => s.id === stageId);
}

export function getStageByLinearIndex(index: number): StoryStageDef | undefined {
  if (index < 0 || index >= STORY_STAGES.length) return undefined;
  return STORY_STAGES[index];
}

export function getChapterForStage(stageId: string): StoryChapterDef | undefined {
  return STORY_CHAPTERS.find((c) => c.stages.some((s) => s.id === stageId));
}

export const RAID_BOSSES: RaidBossDef[] = [
  {
    id: "raid-oni",
    name: "Upper Moon Oni",
    title: "Infinity Castle Warden",
    sprite: "/sprites/enemy-boss.png",
    bgSprite: "/sprites/bg-infinity-castle.webp",
    element: "flame",
    baseWave: 20,
    dropGearIds: ["enma-katana", "checkered-haori", "inverted-spear", "divine-mantle"],
    difficulties: {
      normal: makeRaidDiff("NORMAL", 20, 180, 8, { epic: 65, legend: 30, mythic: 5 }, "epic"),
      hard: makeRaidDiff("HARD", 50, 420, 15, { legend: 80, mythic: 20 }, "legend"),
      abyss: makeRaidDiff("ABYSS", 100, 900, 30, { legend: 55, mythic: 45 }, "legend"),
    },
  },
  {
    id: "raid-klaxosaur",
    name: "Klaxosaur Dragon",
    title: "Plantation 13 Calamity",
    sprite: "/sprites/enemy-boss-klaxosaur.png",
    bgSprite: "/sprites/bg-franxx-plantation.webp",
    element: "void",
    baseWave: 40,
    dropGearIds: ["franxx-plugsuit", "red-horns-band", "strelitzia-lance", "darling-core"],
    difficulties: {
      normal: makeRaidDiff("NORMAL", 40, 260, 12, { epic: 50, legend: 40, mythic: 10 }, "epic"),
      hard: makeRaidDiff("HARD", 80, 620, 22, { legend: 68, mythic: 32 }, "legend"),
      abyss: makeRaidDiff("ABYSS", 130, 1400, 45, { mythic: 100 }, "mythic"),
    },
  },
];

export function getRaidBossById(raidId: string): RaidBossDef | undefined {
  return RAID_BOSSES.find((b) => b.id === raidId);
}
