import type {
  Banner,
  ComputedHeroStats,
  FormationRow,
  GachaRates,
  GearDefinition,
  GearGrade,
  GearSlot,
  GearSubStats,
  HeroClass,
  HeroDefinition,
  HeroElement,
  PlayerGear,
  PlayerHero,
  Rarity,
  Wave,
  WorldDefinition,
} from "@/types/game";

export const FALLBACK_SPRITE = "/sprites/haven-base.png";
export const MYTHIC_PITY_THRESHOLD = 5000;
export const MAX_PARTY_SIZE = 4;
export const MAX_HERO_STARS = 6;

export const DUPE_MAX_GEMS: Record<Rarity, number> = {
  common: 15,
  uncommon: 30,
  rare: 60,
  epic: 120,
  legend: 250,
  mythic: 500,
  secret: 1000,
  divine: 2000,
};
export const GEAR_BAG_LIMIT = 100;

export const SHOP_COSTS = {
  speed3x: 50,
  multi50: 100,
  superSummon10: 80,
} as const;

export const RARITY_ORDER: Rarity[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legend",
  "mythic",
  "secret",
  "divine",
];

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    color: string;
    bgColor: string;
    borderColor: string;
    glowColor: string;
    powerMult: number;
    sellSeeds: number;
    announcePull: boolean;
  }
> = {
  common: {
    label: "Common",
    color: "#cbd5e1",
    bgColor: "#1e293b",
    borderColor: "#64748b",
    glowColor: "rgba(148, 163, 184, 0.35)",
    powerMult: 1,
    sellSeeds: 25,
    announcePull: false,
  },
  uncommon: {
    label: "Uncommon",
    color: "#4ade80",
    bgColor: "#14291d",
    borderColor: "#22c55e",
    glowColor: "rgba(74, 222, 128, 0.4)",
    powerMult: 1.4,
    sellSeeds: 60,
    announcePull: false,
  },
  rare: {
    label: "Rare",
    color: "#38bdf8",
    bgColor: "#102538",
    borderColor: "#0ea5e9",
    glowColor: "rgba(56, 189, 248, 0.45)",
    powerMult: 2.1,
    sellSeeds: 150,
    announcePull: false,
  },
  epic: {
    label: "Epic",
    color: "#c084fc",
    bgColor: "#26143b",
    borderColor: "#a855f7",
    glowColor: "rgba(192, 132, 252, 0.5)",
    powerMult: 3.4,
    sellSeeds: 400,
    announcePull: false,
  },
  legend: {
    label: "Legend",
    color: "#facc15",
    bgColor: "#33260b",
    borderColor: "#eab308",
    glowColor: "rgba(250, 204, 21, 0.55)",
    powerMult: 6.0,
    sellSeeds: 1200,
    announcePull: false,
  },
  mythic: {
    label: "Mythic",
    color: "#fb7185",
    bgColor: "#3b101b",
    borderColor: "#f43f5e",
    glowColor: "rgba(251, 113, 133, 0.65)",
    powerMult: 12.0,
    sellSeeds: 4000,
    announcePull: true,
  },
  secret: {
    label: "Secret",
    color: "#2dd4bf",
    bgColor: "#0d2e2d",
    borderColor: "#14b8a6",
    glowColor: "rgba(45, 212, 191, 0.75)",
    powerMult: 24.0,
    sellSeeds: 12000,
    announcePull: true,
  },
  divine: {
    label: "Divine",
    color: "#f472b6",
    bgColor: "#3b0f2c",
    borderColor: "#fde047",
    glowColor: "rgba(244, 114, 182, 0.85)",
    powerMult: 48.0,
    sellSeeds: 30000,
    announcePull: true,
  },
};

export const DEFAULT_GACHA_RATES: GachaRates = {
  common: 50,
  uncommon: 28,
  rare: 13,
  epic: 6.5,
  legend: 2.0,
  mythic: 0.4,
  secret: 0.08,
  divine: 0.02,
};

export const DEFAULT_BANNER: Banner = {
  id: "standard-anime",
  name: "Anime Multiverse Banner",
  active: true,
  rates: DEFAULT_GACHA_RATES,
  pityMythic: MYTHIC_PITY_THRESHOLD,
  featuredHeroIds: [
    "zero-two-haven",
    "strelitzia-haven",
    "gojo-haven",
    "sukuna-haven",
    "gear5-haven",
  ],
  costGems: 100,
};

const heroSprite = (id: string) => `/sprites/${id}.png`;

export const HERO_CLASS_META: Record<
  HeroClass,
  {
    label: string;
    color: string;
    bg: string;
    preferredRow: FormationRow;
    short: string;
    atkMult: number;
    hpMult: number;
    bonusCritRate: number;
    bonusHaste: number;
  }
> = {
  tank: { label: "Tank", color: "#60a5fa", bg: "#172554", preferredRow: "front", short: "TNK", atkMult: 0.68, hpMult: 1.6, bonusCritRate: 0, bonusHaste: 0 },
  fighter: { label: "Fighter", color: "#fb923c", bg: "#431407", preferredRow: "front", short: "FGT", atkMult: 1.15, hpMult: 1.05, bonusCritRate: 0, bonusHaste: 0 },
  ranger: { label: "Ranger", color: "#4ade80", bg: "#052e16", preferredRow: "back", short: "RNG", atkMult: 1.28, hpMult: 0.75, bonusCritRate: 0.08, bonusHaste: 0 },
  support: { label: "Support", color: "#facc15", bg: "#422006", preferredRow: "back", short: "SUP", atkMult: 0.85, hpMult: 0.95, bonusCritRate: 0, bonusHaste: 0.12 },
  healer: { label: "Healer", color: "#f472b6", bg: "#500724", preferredRow: "back", short: "HEL", atkMult: 0.65, hpMult: 1.15, bonusCritRate: 0, bonusHaste: 0 },
};

export const ELEMENT_META: Record<
  HeroElement,
  { label: string; color: string; beats: HeroElement; weakTo: HeroElement }
> = {
  flame: { label: "Flame", color: "#f97316", beats: "storm", weakTo: "water" },
  storm: { label: "Storm", color: "#facc15", beats: "water", weakTo: "flame" },
  water: { label: "Water", color: "#38bdf8", beats: "flame", weakTo: "storm" },
  light: { label: "Light", color: "#fef08a", beats: "shadow", weakTo: "void" },
  shadow: { label: "Shadow", color: "#c084fc", beats: "void", weakTo: "light" },
  void: { label: "Void", color: "#a855f7", beats: "light", weakTo: "shadow" },
};

export function getElementMultiplier(attacker: HeroElement, defender: HeroElement): number {
  const meta = ELEMENT_META[attacker];
  if (meta.beats === defender) return 1.35;
  if (meta.weakTo === defender) return 0.8;
  return 1;
}

export function getFormationRow(slot: number | null): FormationRow {
  return slot === 0 || slot === 1 ? "front" : "back";
}

export const STARTER_HEROES: HeroDefinition[] = [
  {
    id: "zero-two-haven",
    name: "Zero Two Haven",
    title: "Code 002 Darling",
    animeRef: "Darling in the Franxx",
    rarity: "divine",
    element: "flame",
    heroClass: "fighter",
    baseAtk: 1450,
    baseHp: 9200,
    baseAtkSpd: 1.55,
    critRate: 0.35,
    critDmg: 2.6,
    sprite: heroSprite("zero-two-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#f472b6",
    skill: {
      name: "Crimson Stampede",
      description: "Unleashes a divine pink-gold horn dash dealing massive damage.",
      multiplier: 6.8,
      cooldown: 6,
      aoe: true,
    },
  },
  {
    id: "strelitzia-haven",
    name: "Strelitzia Haven",
    title: "Apus Queen Lance",
    animeRef: "Darling in the Franxx",
    rarity: "secret",
    element: "light",
    heroClass: "tank",
    baseAtk: 960,
    baseHp: 6800,
    baseAtkSpd: 1.4,
    critRate: 0.3,
    critDmg: 2.35,
    sprite: heroSprite("strelitzia-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#2dd4bf",
    skill: {
      name: "Queen Pike Piercer",
      description: "Impales the battlefield with a radiant mecha lance.",
      multiplier: 5.6,
      cooldown: 6.5,
      aoe: true,
    },
  },
  {
    id: "gojo-haven",
    name: "Gojo Haven",
    title: "Honored Fluffy One",
    animeRef: "Jujutsu Kaisen",
    rarity: "mythic",
    element: "void",
    heroClass: "ranger",
    baseAtk: 560,
    baseHp: 4200,
    baseAtkSpd: 1.32,
    critRate: 0.28,
    critDmg: 2.2,
    sprite: heroSprite("gojo-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#a855f7",
    skill: {
      name: "Hollow Purple",
      description: "Erases cursed foes with imaginary void mass.",
      multiplier: 4.8,
      cooldown: 7,
      aoe: true,
    },
  },
  {
    id: "sukuna-haven",
    name: "Sukuna Haven",
    title: "King of Curses",
    animeRef: "Jujutsu Kaisen",
    rarity: "mythic",
    element: "flame",
    heroClass: "fighter",
    baseAtk: 600,
    baseHp: 3900,
    baseAtkSpd: 1.38,
    critRate: 0.26,
    critDmg: 2.25,
    sprite: heroSprite("sukuna-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#ef4444",
    skill: {
      name: "Malevolent Shrine",
      description: "Rains relentless cleave and dismantle slashes.",
      multiplier: 5.0,
      cooldown: 7.5,
      aoe: true,
    },
  },
  {
    id: "gear5-haven",
    name: "Gear 5 Haven",
    title: "Sun God Nika",
    animeRef: "One Piece",
    rarity: "mythic",
    element: "storm",
    heroClass: "support",
    baseAtk: 540,
    baseHp: 4600,
    baseAtkSpd: 1.45,
    critRate: 0.25,
    critDmg: 2.15,
    sprite: heroSprite("gear5-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#fde047",
    skill: {
      name: "Bajrang Dawn Fist",
      description: "Bends cartoon lightning into a colossal sky punch.",
      multiplier: 4.6,
      cooldown: 6.5,
      aoe: true,
    },
  },
  {
    id: "toji-haven",
    name: "Toji Haven",
    title: "Sorcerer Killer",
    animeRef: "Jujutsu Kaisen",
    rarity: "legend",
    element: "shadow",
    heroClass: "fighter",
    baseAtk: 320,
    baseHp: 2400,
    baseAtkSpd: 1.5,
    critRate: 0.28,
    critDmg: 2.1,
    sprite: heroSprite("toji-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#facc15",
    skill: {
      name: "Inverted Spear Rush",
      description: "Zero-curse blitz strike that shatters defenses.",
      multiplier: 3.9,
      cooldown: 6,
    },
  },
  {
    id: "hiro-haven",
    name: "Hiro Haven",
    title: "Code 016 Pilot",
    animeRef: "Darling in the Franxx",
    rarity: "legend",
    element: "light",
    heroClass: "tank",
    baseAtk: 295,
    baseHp: 2650,
    baseAtkSpd: 1.3,
    critRate: 0.22,
    critDmg: 1.95,
    sprite: heroSprite("hiro-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#38bdf8",
    skill: {
      name: "Blue Klaxosaur Sync",
      description: "Channels twin-horn resonance for a piercing burst.",
      multiplier: 3.7,
      cooldown: 6.5,
    },
  },
  {
    id: "sage-naruto-haven",
    name: "Sage Naruto Haven",
    title: "Toad Sage",
    animeRef: "Naruto",
    rarity: "legend",
    element: "storm",
    heroClass: "ranger",
    baseAtk: 310,
    baseHp: 2550,
    baseAtkSpd: 1.35,
    critRate: 0.24,
    critDmg: 2.0,
    sprite: heroSprite("sage-naruto-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#fb923c",
    skill: {
      name: "Giant Rasenshuriken",
      description: "Hurls a spinning wind vortex that shreds enemies.",
      multiplier: 3.85,
      cooldown: 6.5,
      aoe: true,
    },
  },
  {
    id: "tanjiro-haven",
    name: "Tanjiro Haven",
    title: "Sun Breather",
    animeRef: "Demon Slayer",
    rarity: "epic",
    element: "flame",
    heroClass: "fighter",
    baseAtk: 175,
    baseHp: 1450,
    baseAtkSpd: 1.28,
    critRate: 0.18,
    critDmg: 1.85,
    sprite: heroSprite("tanjiro-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#f97316",
    skill: {
      name: "Hinokami Kagura",
      description: "Blazing sun-dance slash across the target.",
      multiplier: 3.2,
      cooldown: 6.5,
    },
  },
  {
    id: "megumi-haven",
    name: "Megumi Haven",
    title: "Ten Shadows",
    animeRef: "Jujutsu Kaisen",
    rarity: "epic",
    element: "shadow",
    heroClass: "support",
    baseAtk: 165,
    baseHp: 1520,
    baseAtkSpd: 1.24,
    critRate: 0.17,
    critDmg: 1.8,
    sprite: heroSprite("megumi-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#818cf8",
    skill: {
      name: "Divine Dogs Totality",
      description: "Summons twin shadow hounds to pounce on foes.",
      multiplier: 3.1,
      cooldown: 7,
    },
  },
  {
    id: "zoro-haven",
    name: "Zoro Haven",
    title: "Three-Sword Ronin",
    animeRef: "One Piece",
    rarity: "epic",
    element: "storm",
    heroClass: "fighter",
    baseAtk: 185,
    baseHp: 1380,
    baseAtkSpd: 1.3,
    critRate: 0.21,
    critDmg: 1.9,
    sprite: heroSprite("zoro-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#4ade80",
    skill: {
      name: "Oni Giri",
      description: "Triple-blade cross slash with high crit impact.",
      multiplier: 3.3,
      cooldown: 6.5,
    },
  },
  {
    id: "yuji-haven",
    name: "Yuji Haven",
    title: "Black Flash Brawler",
    animeRef: "Jujutsu Kaisen",
    rarity: "rare",
    element: "flame",
    heroClass: "fighter",
    baseAtk: 105,
    baseHp: 940,
    baseAtkSpd: 1.26,
    critRate: 0.16,
    critDmg: 1.75,
    sprite: heroSprite("yuji-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#38bdf8",
    skill: {
      name: "Divergent Black Flash",
      description: "Delayed cursed impact that crushes armor.",
      multiplier: 2.7,
      cooldown: 6.5,
    },
  },
  {
    id: "zenitsu-haven",
    name: "Zenitsu Haven",
    title: "Thunder Clap",
    animeRef: "Demon Slayer",
    rarity: "rare",
    element: "storm",
    heroClass: "ranger",
    baseAtk: 112,
    baseHp: 820,
    baseAtkSpd: 1.42,
    critRate: 0.19,
    critDmg: 1.8,
    sprite: heroSprite("zenitsu-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#facc15",
    skill: {
      name: "First Form Flash",
      description: "Blinding lightning dash in a single blink.",
      multiplier: 2.8,
      cooldown: 6,
    },
  },
  {
    id: "ninja-haven",
    name: "Ninja Haven",
    title: "Leaf Genin",
    animeRef: "Shinobi",
    rarity: "uncommon",
    element: "storm",
    heroClass: "ranger",
    baseAtk: 64,
    baseHp: 560,
    baseAtkSpd: 1.22,
    critRate: 0.12,
    critDmg: 1.6,
    sprite: heroSprite("ninja-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#4ade80",
    skill: {
      name: "Kunai Barrage",
      description: "Throws a rapid fan of sunflower-forged kunai.",
      multiplier: 2.2,
      cooldown: 7,
    },
  },
  {
    id: "sorcerer-haven",
    name: "Sorcerer Haven",
    title: "First-Year Student",
    animeRef: "Jujutsu",
    rarity: "uncommon",
    element: "void",
    heroClass: "healer",
    baseAtk: 68,
    baseHp: 520,
    baseAtkSpd: 1.18,
    critRate: 0.12,
    critDmg: 1.65,
    sprite: heroSprite("sorcerer-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#34d399",
    skill: {
      name: "Cursed Bolt",
      description: "Fires a concentrated spark of cursed energy.",
      multiplier: 2.25,
      cooldown: 7,
    },
  },
  {
    id: "cozy-haven",
    name: "Cozy Haven",
    title: "Fluffy Adventurer",
    animeRef: "Haven Original",
    rarity: "common",
    element: "light",
    heroClass: "healer",
    baseAtk: 40,
    baseHp: 380,
    baseAtkSpd: 1.15,
    critRate: 0.1,
    critDmg: 1.5,
    sprite: heroSprite("cozy-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#cbd5e1",
    skill: {
      name: "Seed Bonk",
      description: "Cheerfully bonks enemies with a giant sunflower seed.",
      multiplier: 1.9,
      cooldown: 7,
    },
  },
  {
    id: "stick-haven",
    name: "Stick Haven",
    title: "Twig Warrior",
    animeRef: "Haven Original",
    rarity: "common",
    element: "water",
    heroClass: "tank",
    baseAtk: 38,
    baseHp: 400,
    baseAtkSpd: 1.18,
    critRate: 0.1,
    critDmg: 1.5,
    sprite: heroSprite("stick-haven"),
    fallbackSprite: FALLBACK_SPRITE,
    auraColor: "#94a3b8",
    skill: {
      name: "Branch Whack",
      description: "Swings a trusty wooden stick with surprising spirit.",
      multiplier: 1.85,
      cooldown: 7,
    },
  },
];

export const HERO_BY_ID: Record<string, HeroDefinition> = Object.fromEntries(
  STARTER_HEROES.map((h) => [h.id, h])
);

export function getHeroById(
  id: string,
  customHeroes: HeroDefinition[] = []
): HeroDefinition | undefined {
  return HERO_BY_ID[id] ?? customHeroes.find((h) => h.id === id);
}

export const GEAR_SLOTS: GearSlot[] = ["weapon", "armor", "accessory", "relic"];

export const STARTER_GEAR: GearDefinition[] = [
  { id: "wooden-katana", name: "Wooden Katana", slot: "weapon", rarity: "common", baseAtk: 14, baseHp: 0 },
  { id: "nichirin-blade", name: "Nichirin Blade", slot: "weapon", rarity: "rare", baseAtk: 42, baseHp: 0 },
  { id: "inverted-spear", name: "Inverted Spear", slot: "weapon", rarity: "epic", baseAtk: 88, baseHp: 0 },
  { id: "enma-katana", name: "Enma Katana", slot: "weapon", rarity: "legend", baseAtk: 175, baseHp: 0 },
  { id: "strelitzia-lance", name: "Strelitzia Lance", slot: "weapon", rarity: "mythic", baseAtk: 360, baseHp: 0 },
  { id: "cloth-haori", name: "Cloth Haori", slot: "armor", rarity: "common", baseAtk: 4, baseHp: 90 },
  { id: "jujutsu-coat", name: "Jujutsu Coat", slot: "armor", rarity: "rare", baseAtk: 14, baseHp: 280 },
  { id: "checkered-haori", name: "Checkered Haori", slot: "armor", rarity: "epic", baseAtk: 30, baseHp: 620 },
  { id: "franxx-plugsuit", name: "Franxx Plugsuit", slot: "armor", rarity: "legend", baseAtk: 62, baseHp: 1250 },
  { id: "divine-mantle", name: "Divine Mantle", slot: "armor", rarity: "mythic", baseAtk: 130, baseHp: 2600 },
  { id: "seed-charm", name: "Seed Charm", slot: "accessory", rarity: "common", baseAtk: 8, baseHp: 40 },
  { id: "leaf-headband", name: "Leaf Headband", slot: "accessory", rarity: "uncommon", baseAtk: 18, baseHp: 95 },
  { id: "gojo-blindfold", name: "Infinity Blindfold", slot: "accessory", rarity: "epic", baseAtk: 56, baseHp: 280 },
  { id: "red-horns-band", name: "Crimson Horns", slot: "accessory", rarity: "legend", baseAtk: 118, baseHp: 560 },
  { id: "cursed-finger", name: "Cursed Relic", slot: "relic", rarity: "rare", baseAtk: 32, baseHp: 160 },
  { id: "straw-hat-relic", name: "Sun God Relic", slot: "relic", rarity: "legend", baseAtk: 135, baseHp: 680 },
  { id: "darling-core", name: "Darling Core", slot: "relic", rarity: "mythic", baseAtk: 280, baseHp: 1400 },
];

export const GEAR_BY_ID: Record<string, GearDefinition> = Object.fromEntries(
  STARTER_GEAR.map((g) => [g.id, g])
);

export const WORLDS: WorldDefinition[] = [
  {
    id: "infinity-castle",
    name: "Infinity Castle",
    startWave: 1,
    endWave: 25,
    bgSprite: "/sprites/bg-infinity-castle.webp",
    bossName: "Upper Moon Oni",
    themeColor: "#f59e0b",
  },
  {
    id: "shibuya-crossing",
    name: "Shibuya Crossing",
    startWave: 26,
    endWave: 60,
    bgSprite: "/sprites/bg-shibuya-crossing.webp",
    bossName: "Special Grade Disaster",
    themeColor: "#a855f7",
  },
  {
    id: "grand-line",
    name: "Grand Line",
    startWave: 61,
    endWave: 100,
    bgSprite: "/sprites/bg-grand-line.webp",
    bossName: "Emperor of the Sea",
    themeColor: "#38bdf8",
  },
  {
    id: "franxx-plantation",
    name: "Plantation 13",
    startWave: 101,
    endWave: 160,
    bgSprite: "/sprites/bg-franxx-plantation.webp",
    bossName: "Gutenberg Klaxosaur",
    themeColor: "#f472b6",
  },
  {
    id: "divine-citadel",
    name: "Divine Citadel",
    startWave: 161,
    endWave: 99999,
    bgSprite: "/sprites/bg-divine-citadel.webp",
    bossName: "Astral Overlord",
    themeColor: "#fde047",
  },
];

export function getWorldForWave(waveNumber: number): WorldDefinition {
  const w = Math.max(1, Math.floor(waveNumber));
  return (
    WORLDS.find((world) => w >= world.startWave && w <= world.endWave) ??
    WORLDS[WORLDS.length - 1]
  );
}

export function getWaveData(waveNumber: number): Wave {
  const w = Math.max(1, Math.floor(waveNumber));
  const world = getWorldForWave(w);
  const isBoss = w % 10 === 0;
  const scale = Math.pow(1.16, w - 1);
  const hp = Math.round((isBoss ? 1400 : 280) * scale);
  const atk = Math.round((isBoss ? 48 : 16) * Math.pow(1.12, w - 1));
  const rewardSeeds = Math.round((isBoss ? 180 : 35) * Math.pow(1.11, w - 1));
  const rewardGems = isBoss ? 80 + Math.floor(w / 10) * 15 : w % 5 === 0 ? 25 : 8;
  const rewardCrystals = isBoss ? 5 + Math.floor(w / 20) : 0;
  const rewardXp = Math.round((isBoss ? 120 : 25) * Math.pow(1.08, w - 1));

  const elementCycle: HeroElement[] = ["shadow", "flame", "water", "storm", "void", "light"];
  const enemyElement =
    world.id === "franxx-plantation"
      ? "flame"
      : world.id === "grand-line"
      ? "water"
      : world.id === "divine-citadel"
      ? "light"
      : elementCycle[(w - 1) % elementCycle.length];

  return {
    waveNumber: w,
    worldId: world.id,
    worldName: world.name,
    isBoss,
    bgSprite: world.bgSprite,
    gearDropChance: isBoss ? 0.85 : 0.08,
    enemy: {
      id: isBoss ? `boss-${w}` : `enemy-${w}`,
      name: isBoss ? `${world.bossName} Lv.${w}` : `Cursed Spirit Lv.${w}`,
      element: enemyElement,
      hp,
      atk,
      isBoss,
      sprite: isBoss
        ? w % 20 === 0 || world.id === "franxx-plantation"
          ? "/sprites/enemy-boss-klaxosaur.png"
          : "/sprites/enemy-boss.png"
        : w % 2 === 0 || world.id === "franxx-plantation"
        ? "/sprites/enemy-klaxosaur.png"
        : "/sprites/enemy-slime.png",
      rewardSeeds,
      rewardGems,
      rewardCrystals,
      rewardXp,
    },
  };
}

export function getHeroUpgradeCost(level: number): number {
  return Math.round(50 * Math.pow(1.22, Math.max(0, level - 1)));
}

export function getGearUpgradeCost(level: number, rarity: Rarity): number {
  const rIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  return Math.round(40 * (1 + rIdx * 0.5) * Math.pow(1.25, Math.max(0, level - 1)));
}

export function getGearGrade(quality: number): GearGrade {
  const q = Number.isFinite(quality) ? quality : 50;
  if (q >= 100) return "X";
  if (q >= 90) return "S";
  if (q >= 70) return "A";
  if (q >= 45) return "B";
  return "C";
}

export const CRAFT_COSTS: Record<"legend" | "mythic", number> = {
  legend: 220,
  mythic: 550,
};

export interface GearSetBonus {
  id: "franxx" | "jjk" | "slayer";
  name: string;
  color: string;
  gearIds: string[];
  bonus2Label: string;
  bonus4Label: string;
  bonus2: { atkPct?: number; critRate?: number; critDmg?: number; atkSpd?: number; skillHaste?: number; hpPct?: number };
  bonus4: { atkPct?: number; critRate?: number; critDmg?: number; atkSpd?: number; skillHaste?: number; hpPct?: number };
}

export const GEAR_SETS: GearSetBonus[] = [
  {
    id: "franxx",
    name: "Franxx Set",
    color: "#f472b6",
    gearIds: ["strelitzia-lance", "franxx-plugsuit", "red-horns-band", "darling-core"],
    bonus2Label: "CDMG +25%",
    bonus4Label: "CRIT +15%, ATK +20%",
    bonus2: { critDmg: 0.25 },
    bonus4: { critRate: 0.15, atkPct: 0.2 },
  },
  {
    id: "jjk",
    name: "JJK Set",
    color: "#a855f7",
    gearIds: ["inverted-spear", "jujutsu-coat", "gojo-blindfold", "cursed-finger"],
    bonus2Label: "HASTE +15%",
    bonus4Label: "ATK +22%, HP +15%",
    bonus2: { skillHaste: 0.15 },
    bonus4: { atkPct: 0.22, hpPct: 0.15 },
  },
  {
    id: "slayer",
    name: "Slayer Set",
    color: "#fb923c",
    gearIds: ["nichirin-blade", "enma-katana", "checkered-haori", "straw-hat-relic"],
    bonus2Label: "ATK +18%",
    bonus4Label: "SPD +0.25, CDMG +20%",
    bonus2: { atkPct: 0.18 },
    bonus4: { atkSpd: 0.25, critDmg: 0.2 },
  },
];

export function getGearSetForId(gearId: string): GearSetBonus | undefined {
  return GEAR_SETS.find((s) => s.gearIds.includes(gearId));
}

export function getActiveSetBonuses(equippedGear: PlayerGear[]): Array<{
  set: GearSetBonus;
  count: number;
  has2: boolean;
  has4: boolean;
}> {
  const counts = new Map<string, number>();
  for (const g of equippedGear) {
    const s = getGearSetForId(g.gearId);
    if (s) counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
  }
  return GEAR_SETS.map((set) => {
    const count = counts.get(set.id) ?? 0;
    return { set, count, has2: count >= 2, has4: count >= 4 };
  }).filter((x) => x.count > 0);
}

export const GEAR_PASSIVES: Record<
  string,
  { label: string; atkPct?: number; hpPct?: number; critRate?: number; critDmg?: number; skillHaste?: number; atkSpd?: number }
> = {
  "strelitzia-lance": { label: "ATK +12%", atkPct: 0.12 },
  "divine-mantle": { label: "HP +18%", hpPct: 0.18 },
  "darling-core": { label: "CRIT +8%, CDMG +22%", critRate: 0.08, critDmg: 0.22 },
  "enma-katana": { label: "CDMG +25%", critDmg: 0.25 },
  "franxx-plugsuit": { label: "HP +12%, HASTE +6%", hpPct: 0.12, skillHaste: 0.06 },
  "red-horns-band": { label: "ATK +10%, CRIT +5%", atkPct: 0.1, critRate: 0.05 },
  "straw-hat-relic": { label: "SPD +0.15, ATK +8%", atkSpd: 0.15, atkPct: 0.08 },
  "inverted-spear": { label: "CRIT +6%", critRate: 0.06 },
  "gojo-blindfold": { label: "HASTE +10%", skillHaste: 0.1 },
  "checkered-haori": { label: "HP +10%", hpPct: 0.1 },
};

const REFORGE_ORE_COSTS: Record<Rarity, number> = {
  common: 8,
  uncommon: 12,
  rare: 20,
  epic: 35,
  legend: 60,
  mythic: 100,
  secret: 150,
  divine: 220,
};

export function getReforgeCost(rarity: Rarity): number {
  return REFORGE_ORE_COSTS[rarity] ?? 20;
}

export function getSalvageValue(rarity: Rarity, level = 1): { ore: number; seeds: number } {
  const rIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const lv = Math.max(1, Math.floor(level));
  const ore = Math.round((4 + rIdx * 6 + Math.pow(rIdx, 2) * 2) * (1 + (lv - 1) * 0.25));
  const seeds = Math.round((RARITY_META[rarity]?.sellSeeds ?? 25) * 0.5 * lv);
  return { ore, seeds };
}

export function rollGearQuality(minQuality = 0): number {
  const clampedMin = Math.max(0, Math.min(99, Math.floor(minQuality)));
  return clampedMin + Math.floor(Math.random() * (101 - clampedMin));
}

export function rollGearSubStats(rarity: Rarity, quality = 50): GearSubStats {
  const rIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const subCount = Math.min(4, 1 + Math.floor(rIdx / 2) + (quality >= 90 ? 1 : 0));
  const stats: GearSubStats = {};
  const pool = [...SUBSTAT_KEYS];
  const qualityScale = 0.75 + (Math.max(0, Math.min(100, quality)) / 100) * 0.55;

  for (let i = 0; i < subCount && pool.length > 0; i++) {
    const pickIdx = Math.floor(Math.random() * pool.length);
    const key = pool.splice(pickIdx, 1)[0];
    const tierScale = (1 + rIdx * 0.35) * qualityScale;
    if (key === "atkPct") stats.atkPct = Number(((0.04 + Math.random() * 0.05) * tierScale).toFixed(3));
    if (key === "critRate") stats.critRate = Number(((0.015 + Math.random() * 0.025) * tierScale).toFixed(3));
    if (key === "critDmg") stats.critDmg = Number(((0.06 + Math.random() * 0.09) * tierScale).toFixed(2));
    if (key === "atkSpd") stats.atkSpd = Number(((0.03 + Math.random() * 0.05) * tierScale).toFixed(2));
    if (key === "skillHaste") stats.skillHaste = Number(((0.02 + Math.random() * 0.03) * tierScale).toFixed(3));
  }
  return stats;
}

export function createGearInstance(
  gearId: string,
  rarityOverride?: Rarity,
  minQuality = 0
): Omit<PlayerGear, "id" | "playerId"> {
  const def = GEAR_BY_ID[gearId] ?? STARTER_GEAR[0];
  const rarity = rarityOverride ?? def.rarity;
  const quality = rollGearQuality(minQuality);
  return {
    gearId: def.id,
    name: def.name,
    slot: def.slot,
    rarity,
    level: 1,
    quality,
    grade: getGearGrade(quality),
    stats: rollGearSubStats(rarity, quality),
    equippedHeroId: null,
  };
}

export function computeHeroStats(
  hero: HeroDefinition,
  instance: PlayerHero,
  equippedGear: PlayerGear[]
): ComputedHeroStats {
  const levelMult = 1 + (Math.max(1, instance.level) - 1) * 0.14;
  const starMult = 1 + Math.max(0, instance.stars - 1) * 0.25;

  const cls = HERO_CLASS_META[hero.heroClass] ?? HERO_CLASS_META.fighter;
  let flatAtk = 0;
  let flatHp = 0;
  let atkPct = 0;
  let hpPct = 0;
  let critRate = hero.critRate + cls.bonusCritRate;
  let critDmg = hero.critDmg;
  let atkSpd = hero.baseAtkSpd;
  let skillHaste = cls.bonusHaste;

  for (const g of equippedGear) {
    const def = GEAR_BY_ID[g.gearId];
    const lv = Math.max(1, g.level);
    const gLevelMult = 1 + (lv - 1) * 0.35;
    const subMult = 1 + (lv - 1) * 0.08;
    const rarityMult = RARITY_META[g.rarity]?.powerMult ?? 1;
    flatAtk += (def ? def.baseAtk : 20 * rarityMult) * gLevelMult;
    flatHp += (def ? def.baseHp : 80 * rarityMult) * gLevelMult;
    atkPct += (g.stats.atkPct ?? 0) * subMult;
    critRate += (g.stats.critRate ?? 0) * subMult;
    critDmg += (g.stats.critDmg ?? 0) * subMult;
    atkSpd += (g.stats.atkSpd ?? 0) * subMult;
    skillHaste += (g.stats.skillHaste ?? 0) * subMult;

    const passive = GEAR_PASSIVES[g.gearId];
    if (passive && RARITY_ORDER.indexOf(g.rarity) >= RARITY_ORDER.indexOf("epic")) {
      atkPct += passive.atkPct ?? 0;
      hpPct += passive.hpPct ?? 0;
      critRate += passive.critRate ?? 0;
      critDmg += passive.critDmg ?? 0;
      atkSpd += passive.atkSpd ?? 0;
      skillHaste += passive.skillHaste ?? 0;
    }
  }

  for (const entry of getActiveSetBonuses(equippedGear)) {
    if (entry.has2) {
      atkPct += entry.set.bonus2.atkPct ?? 0;
      hpPct += entry.set.bonus2.hpPct ?? 0;
      critRate += entry.set.bonus2.critRate ?? 0;
      critDmg += entry.set.bonus2.critDmg ?? 0;
      atkSpd += entry.set.bonus2.atkSpd ?? 0;
      skillHaste += entry.set.bonus2.skillHaste ?? 0;
    }
    if (entry.has4) {
      atkPct += entry.set.bonus4.atkPct ?? 0;
      hpPct += entry.set.bonus4.hpPct ?? 0;
      critRate += entry.set.bonus4.critRate ?? 0;
      critDmg += entry.set.bonus4.critDmg ?? 0;
      atkSpd += entry.set.bonus4.atkSpd ?? 0;
      skillHaste += entry.set.bonus4.skillHaste ?? 0;
    }
  }

  const atk = Math.round((hero.baseAtk * cls.atkMult * levelMult * starMult + flatAtk) * (1 + atkPct));
  const hp = Math.round((hero.baseHp * cls.hpMult * levelMult * starMult + flatHp) * (1 + hpPct));
  const clampedCritRate = Math.min(0.95, Math.max(0.05, critRate));
  const clampedSkillHaste = Math.min(0.6, Math.max(0, skillHaste));
  const effectiveCritMult = 1 + clampedCritRate * (critDmg - 1);
  const skillFactor = 1 + (hero.skill.multiplier / Math.max(1, hero.skill.cooldown * (1 - clampedSkillHaste))) * 0.6;
  const power = Math.round(atk * atkSpd * effectiveCritMult * skillFactor + hp * 0.12);

  return {
    atk,
    hp,
    atkSpd: Number(atkSpd.toFixed(2)),
    critRate: Number(clampedCritRate.toFixed(3)),
    critDmg: Number(critDmg.toFixed(2)),
    skillHaste: Number(clampedSkillHaste.toFixed(3)),
    power,
  };
}

export function computeTeamPower(
  heroes: PlayerHero[],
  gear: PlayerGear[],
  customHeroes: HeroDefinition[] = []
): number {
  const party = heroes.filter(
    (h) => h.partySlot !== null && h.partySlot >= 0 && h.partySlot < MAX_PARTY_SIZE
  );
  let total = 0;
  for (const inst of party) {
    const def = getHeroById(inst.heroId, customHeroes);
    if (!def) continue;
    const equipped = gear.filter((g) => g.equippedHeroId === inst.id);
    total += computeHeroStats(def, inst, equipped).power;
  }
  return Math.round(total);
}

const SUBSTAT_KEYS: (keyof GearSubStats)[] = [
  "atkPct",
  "critRate",
  "critDmg",
  "atkSpd",
  "skillHaste",
];

export function rollGearDrop(
  waveNumber: number,
  luckMult = 1
): Omit<PlayerGear, "id" | "playerId"> {
  const roll = Math.random() * 100 / Math.max(1, luckMult);
  let rarity: Rarity = "common";
  if (roll < 0.8 && waveNumber >= 40) rarity = "mythic";
  else if (roll < 4 && waveNumber >= 20) rarity = "legend";
  else if (roll < 14 && waveNumber >= 10) rarity = "epic";
  else if (roll < 34) rarity = "rare";
  else if (roll < 64) rarity = "uncommon";

  const slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
  const candidates = STARTER_GEAR.filter((g) => g.slot === slot);
  const matched =
    candidates.find((g) => g.rarity === rarity) ??
    candidates[Math.floor(Math.random() * candidates.length)] ??
    STARTER_GEAR[0];

  const quality = rollGearQuality();
  return {
    gearId: matched.id,
    name: matched.name,
    slot,
    rarity,
    level: 1,
    quality,
    grade: getGearGrade(quality),
    stats: rollGearSubStats(rarity, quality),
    equippedHeroId: null,
  };
}

export function rollGachaPull(
  rates: GachaRates,
  pityMythic: number,
  pityThreshold = MYTHIC_PITY_THRESHOLD,
  luckMult = 1,
  pool: HeroDefinition[] = STARTER_HEROES
): {
  hero: HeroDefinition;
  rarity: Rarity;
  nextPity: number;
  triggeredPity: boolean;
} {
  const nextCounter = pityMythic + 1;
  let rarity: Rarity = "common";
  let triggeredPity = false;

  if (nextCounter >= pityThreshold) {
    rarity = "mythic";
    triggeredPity = true;
  } else {
    const adjusted: Record<Rarity, number> = { ...rates };
    if (luckMult > 1) {
      adjusted.epic *= luckMult;
      adjusted.legend *= luckMult;
      adjusted.mythic *= luckMult;
      adjusted.secret *= luckMult;
      adjusted.divine *= luckMult;
    }
    const total = RARITY_ORDER.reduce((sum, r) => sum + (adjusted[r] ?? 0), 0);
    let cursor = Math.random() * total;
    for (const r of RARITY_ORDER) {
      cursor -= adjusted[r] ?? 0;
      if (cursor <= 0) {
        rarity = r;
        break;
      }
    }
  }

  let candidates = pool.filter((h) => h.rarity === rarity);
  if (candidates.length === 0) {
    candidates = pool.filter((h) => h.rarity === "common");
  }
  const hero = candidates[Math.floor(Math.random() * candidates.length)] ?? STARTER_HEROES[0];
  const resetsPity = rarity === "mythic" || rarity === "secret" || rarity === "divine";

  return {
    hero,
    rarity,
    nextPity: resetsPity ? 0 : nextCounter,
    triggeredPity,
  };
}
