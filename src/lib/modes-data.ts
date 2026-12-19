import type { HeroElement, Rarity } from "@/types/game";

export type PlayModeType = "infinite" | "story" | "raid";
export type RaidDifficulty = "normal" | "hard" | "abyss";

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

export interface RaidBossDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  bgSprite: string;
  element: HeroElement;
  baseWave: number;
  dropGearIds: string[];
  difficulties: Record<
    RaidDifficulty,
    {
      label: string;
      bossLv: number;
      recPower: number;
      rewardGems: number;
      rewardCrystals: number;
      oddsLabel: string;
      minRarity: Rarity;
    }
  >;
}

const CHAPTER_SPECS: Array<{
  name: string;
  bgSprite: string;
  element: HeroElement;
  stageNames: string[];
  lootGearIds: string[];
  baseWave: number;
  basePower: number;
}> = [
  {
    name: "Infinity Castle",
    bgSprite: "/sprites/bg-infinity-castle.webp",
    element: "flame",
    stageNames: ["Lantern Path", "Stone Steps", "Wooden Gate", "Hall of Pillars", "Upper Moon Oni"],
    lootGearIds: ["wooden-katana", "nichirin-blade", "cloth-haori", "checkered-haori", "seed-charm"],
    baseWave: 1,
    basePower: 250,
  },
  {
    name: "Shibuya Crossing",
    bgSprite: "/sprites/bg-shibuya-crossing.webp",
    element: "void",
    stageNames: ["Neon Scramble", "Station Exit", "Curtain Edge", "Subway Abyss", "Special Grade"],
    lootGearIds: ["jujutsu-coat", "inverted-spear", "gojo-blindfold", "cursed-finger", "leaf-headband"],
    baseWave: 26,
    basePower: 1800,
  },
  {
    name: "Grand Line",
    bgSprite: "/sprites/bg-grand-line.webp",
    element: "water",
    stageNames: ["Calm Harbor", "Sea Mist", "Cannon Deck", "Tempest Reef", "Sea Emperor"],
    lootGearIds: ["enma-katana", "straw-hat-relic", "nichirin-blade", "leaf-headband"],
    baseWave: 61,
    basePower: 6500,
  },
  {
    name: "Plantation 13",
    bgSprite: "/sprites/bg-franxx-plantation.webp",
    element: "flame",
    stageNames: ["Sakura Dome", "Hangar Wing", "Glass Bridge", "Klaxosaur Front", "Gutenberg Dragon"],
    lootGearIds: ["franxx-plugsuit", "red-horns-band", "strelitzia-lance", "darling-core"],
    baseWave: 101,
    basePower: 18000,
  },
  {
    name: "Divine Citadel",
    bgSprite: "/sprites/bg-divine-citadel.webp",
    element: "light",
    stageNames: ["Cloud Gate", "Aurora Steps", "Starlight Sanctum", "Golden Throne", "Astral Overlord"],
    lootGearIds: ["divine-mantle", "strelitzia-lance", "darling-core", "straw-hat-relic"],
    baseWave: 161,
    basePower: 45000,
  },
];

export const STORY_CHAPTERS: StoryChapterDef[] = CHAPTER_SPECS.map((c, ci) => ({
  index: ci + 1,
  name: c.name,
  bgSprite: c.bgSprite,
  element: c.element,
  lootGearIds: c.lootGearIds,
  stages: c.stageNames.map((sname, si) => ({
    id: `${ci + 1}-${si + 1}`,
    chapterIndex: ci + 1,
    stageIndex: si + 1,
    code: `${ci + 1}-${si + 1}`,
    name: sname,
    tag: si === 4 ? "BOSS" : si >= 2 ? "ELITE" : "NORMAL",
    waveNumber: c.baseWave + si * 2,
    recPower: Math.round(c.basePower * Math.pow(1.42, si)),
    rewardGems: 40 + ci * 35 + si * 20,
    rewardSeeds: Math.round((150 + ci * 280) * (1 + si * 0.35)),
  })),
}));

export const STORY_STAGES: StoryStageDef[] = STORY_CHAPTERS.flatMap((c) => c.stages);
export const STORY_STAGE_COUNT = STORY_STAGES.length;

export function getStageByLinearIndex(index: number): StoryStageDef | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= STORY_STAGES.length) return undefined;
  return STORY_STAGES[index];
}

export function getStageLinearIndex(stageId: string): number {
  return STORY_STAGES.findIndex((s) => s.id === stageId);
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
      normal: {
        label: "NORMAL",
        bossLv: 20,
        recPower: 1200,
        rewardGems: 180,
        rewardCrystals: 8,
        oddsLabel: "EPIC 65% • LEGEND 30% • MYTHIC 5%",
        minRarity: "epic",
      },
      hard: {
        label: "HARD",
        bossLv: 50,
        recPower: 6500,
        rewardGems: 420,
        rewardCrystals: 15,
        oddsLabel: "LEGEND 80% • MYTHIC 20%",
        minRarity: "legend",
      },
      abyss: {
        label: "ABYSS",
        bossLv: 100,
        recPower: 25000,
        rewardGems: 900,
        rewardCrystals: 30,
        oddsLabel: "LEGEND 55% • MYTHIC 45%",
        minRarity: "legend",
      },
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
      normal: {
        label: "NORMAL",
        bossLv: 40,
        recPower: 3500,
        rewardGems: 260,
        rewardCrystals: 12,
        oddsLabel: "EPIC 50% • LEGEND 40% • MYTHIC 10%",
        minRarity: "epic",
      },
      hard: {
        label: "HARD",
        bossLv: 80,
        recPower: 15000,
        rewardGems: 620,
        rewardCrystals: 22,
        oddsLabel: "LEGEND 68% • MYTHIC 32%",
        minRarity: "legend",
      },
      abyss: {
        label: "ABYSS",
        bossLv: 130,
        recPower: 48000,
        rewardGems: 1400,
        rewardCrystals: 45,
        oddsLabel: "MYTHIC 100% + FRANXX LOOT",
        minRarity: "mythic",
      },
    },
  },
];

export function getRaidBossById(raidId: string): RaidBossDef | undefined {
  return RAID_BOSSES.find((b) => b.id === raidId);
}
