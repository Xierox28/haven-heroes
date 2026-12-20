export type Rarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legend"
  | "mythic"
  | "secret"
  | "divine";

export type CurrencyType = "seeds" | "gems" | "crystals";

export type BattleSpeed = 1 | 2 | 3;

export type GearSlot = "weapon" | "armor" | "accessory" | "relic";

export type GearGrade = "X" | "S" | "A" | "B" | "C";

export type HeroElement =
  | "flame"
  | "void"
  | "storm"
  | "water"
  | "light"
  | "shadow";

export type HeroClass =
  | "tank"
  | "fighter"
  | "ranger"
  | "support"
  | "healer";

export type FormationRow = "front" | "back";

export type PlayerRole = "player" | "admin";

export type AnnouncementKind = "pull" | "admin" | "event" | "system";

export interface HeroSkill {
  name: string;
  description: string;
  multiplier: number;
  cooldown: number;
  aoe?: boolean;
}

export interface HeroDefinition {
  id: string;
  name: string;
  title: string;
  animeRef: string;
  rarity: Rarity;
  element: HeroElement;
  heroClass: HeroClass;
  baseAtk: number;
  baseHp: number;
  baseAtkSpd: number;
  critRate: number;
  critDmg: number;
  sprite: string;
  fallbackSprite: string;
  auraColor: string;
  skill: HeroSkill;
  isCustom?: boolean;
}

export interface PlayerHero {
  id: string;
  playerId: string;
  heroId: string;
  level: number;
  stars: number;
  partySlot: number | null;
  createdAt?: string;
}

export interface GearSubStats {
  atkPct?: number;
  critRate?: number;
  critDmg?: number;
  atkSpd?: number;
  skillHaste?: number;
}

export interface GearDefinition {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  baseAtk: number;
  baseHp: number;
}

export interface PlayerGear {
  id: string;
  playerId: string;
  gearId: string;
  name?: string;
  slot: GearSlot;
  rarity: Rarity;
  level: number;
  quality: number;
  grade: GearGrade;
  stats: GearSubStats;
  equippedHeroId: string | null;
}

export interface Player {
  id: string;
  username: string;
  role: PlayerRole;
  level: number;
  xp: number;
  bestWave: number;
  currentWave: number;
  seeds: number;
  gems: number;
  crystals: number;
  ore: number;
  storyProgress: number;
  raidWins: number;
  speed3xUnlocked: boolean;
  multi50Unlocked: boolean;
  pityMythic: number;
  teamPower: number;
  lastIdleClaimAt?: string;
  lastOnlineAt?: string;
  createdAt?: string;
}

export type GachaRates = Record<Rarity, number>;

export interface Banner {
  id: string;
  name: string;
  active: boolean;
  rates: GachaRates;
  pityMythic: number;
  featuredHeroIds: string[];
  costGems: number;
  updatedAt?: string;
}

export interface RedeemRewards {
  seeds?: number;
  gems?: number;
  crystals?: number;
  heroId?: string;
}

export interface RedeemCode {
  code: string;
  rewards: RedeemRewards;
  maxUses: number;
  uses: number;
  expiresAt: string | null;
  active: boolean;
}

export interface WorldDefinition {
  id: string;
  name: string;
  startWave: number;
  endWave: number;
  bgSprite: string;
  bossName: string;
  themeColor: string;
}

export interface WaveEnemy {
  id: string;
  name: string;
  element: HeroElement;
  hp: number;
  atk: number;
  isBoss: boolean;
  sprite: string;
  rewardSeeds: number;
  rewardGems: number;
  rewardCrystals: number;
  rewardXp: number;
}

export interface Wave {
  waveNumber: number;
  worldId: string;
  worldName: string;
  isBoss: boolean;
  bgSprite: string;
  enemy: WaveEnemy;
  gearDropChance: number;
}

export interface ComputedHeroStats {
  atk: number;
  hp: number;
  atkSpd: number;
  critRate: number;
  critDmg: number;
  skillHaste: number;
  power: number;
}

export interface BattleUnit {
  instanceId: string;
  heroId: string;
  slot: number;
  x: number;
  y: number;
  atk: number;
  atkSpd: number;
  critRate: number;
  critDmg: number;
  skillHaste: number;
  skillCooldownLeft: number;
  attackTimer: number;
}

export interface BattleState {
  wave: number;
  worldId: string;
  speed: BattleSpeed;
  paused: boolean;
  enemyHp: number;
  enemyMaxHp: number;
  isBoss: boolean;
  bossTimer: number;
  autoAdvance: boolean;
  totalDps: number;
  units: BattleUnit[];
}

export interface GlobalAnnouncement {
  id: string;
  message: string;
  kind: AnnouncementKind;
  createdAt: string;
}

export interface ServerEvent {
  id: string;
  gemsMult: number;
  luckMult: number;
  active: boolean;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  bestWave: number;
  teamPower: number;
  level: number;
  raidWins: number;
  storyProgress: number;
}

export interface InspectGearView {
  id: string;
  gearId: string;
  slot: GearSlot;
  rarity: Rarity;
  level: number;
  grade: GearGrade;
  name?: string;
  sprite?: string;
}

export interface InspectHeroView {
  id: string;
  heroId: string;
  name: string;
  rarity: Rarity;
  level: number;
  stars: number;
  teamSlot: number;
  power: number;
  sprite?: string;
  element?: HeroElement;
  heroClass?: HeroClass;
  gear: InspectGearView[];
}

export interface InspectPlayerPayload {
  id: string;
  username: string;
  level: number;
  teamPower: number;
  bestWave: number;
  storyProgress: number;
  storyTotal: number;
  raidWins: number;
  collectionCount: number;
  totalHeroes: number;
  pityMythic: number;
  lastOnlineAt?: string;
  team: InspectHeroView[];
}

export interface SummonResultItem {
  heroId: string;
  rarity: Rarity;
  isNew: boolean;
  autoSold: boolean;
  seedsGained: number;
  gemsGained?: number;
  limitBreakTo?: number;
  maxedOut?: boolean;
  playerHeroId?: string;
}

export interface IdlePreview {
  minutes: number;
  gems: number;
  seeds: number;
}

export interface GameStatePayload {
  player: Player;
  heroes: PlayerHero[];
  gear: PlayerGear[];
  banner: Banner;
  customHeroes: HeroDefinition[];
  announcements: GlobalAnnouncement[];
  serverEvent: ServerEvent;
  onlineCount: number;
  leaderboard: LeaderboardEntry[];
  idle: IdlePreview;
}
