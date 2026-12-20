import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  computeTeamPower,
  DEFAULT_BANNER,
  GEAR_BAG_LIMIT,
  GEAR_BY_ID,
  getGearGrade,
  getSalvageValue,
  STARTER_HEROES,
} from "@/lib/game-data";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  AnnouncementKind,
  Banner,
  GameStatePayload,
  GearSubStats,
  GlobalAnnouncement,
  HeroDefinition,
  IdlePreview,
  LeaderboardEntry,
  Player,
  PlayerGear,
  PlayerHero,
  PlayerRole,
  RedeemCode,
  ServerEvent,
} from "@/types/game";

export interface StoredPlayer extends Player {
  passwordHash: string;
}

interface LocalDbSchema {
  players: StoredPlayer[];
  playerHeroes: PlayerHero[];
  playerGear: PlayerGear[];
  banners: Banner[];
  customHeroes: { id: string; data: HeroDefinition; active: boolean }[];
  redeemCodes: RedeemCode[];
  codeRedemptions: { playerId: string; code: string; redeemedAt: string }[];
  announcements: GlobalAnnouncement[];
  serverEvents: ServerEvent[];
}

function getLocalDbPath(): string {
  const custom = process.env.LOCAL_DB_FILE?.trim();
  if (custom) {
    return path.isAbsolute(custom) ? custom : path.resolve(process.cwd(), custom);
  }
  return path.join(process.cwd(), ".local-db.json");
}

let writeChain: Promise<unknown> = Promise.resolve();

function createDefaultLocalDb(): LocalDbSchema {
  return {
    players: [],
    playerHeroes: [],
    playerGear: [],
    banners: [{ ...DEFAULT_BANNER, updatedAt: new Date().toISOString() }],
    customHeroes: [],
    redeemCodes: [
      {
        code: "HAVENLAUNCH",
        rewards: { gems: 1500, seeds: 1000, crystals: 50 },
        maxUses: 10000,
        uses: 0,
        expiresAt: null,
        active: true,
      },
    ],
    codeRedemptions: [],
    announcements: [
      {
        id: crypto.randomUUID(),
        message: "Welcome to Haven Heroes! Use code HAVENLAUNCH for starter rewards.",
        kind: "system",
        createdAt: new Date().toISOString(),
      },
    ],
    serverEvents: [{ id: "global", gemsMult: 1, luckMult: 1, active: true }],
  };
}

function normalizeLocalPlayer(p: Partial<StoredPlayer>): StoredPlayer {
  return {
    id: String(p.id ?? crypto.randomUUID()),
    username: String(p.username ?? ""),
    passwordHash: String(p.passwordHash ?? ""),
    role: (p.role as PlayerRole) || "player",
    level: Number(p.level ?? 1),
    xp: Number(p.xp ?? 0),
    bestWave: Number(p.bestWave ?? 1),
    currentWave: Number(p.currentWave ?? 1),
    seeds: Number(p.seeds ?? 0),
    gems: Number(p.gems ?? 0),
    crystals: Number(p.crystals ?? 0),
    ore: Number(p.ore ?? 0),
    storyProgress: Number(p.storyProgress ?? 0),
    raidWins: Number(p.raidWins ?? 0),
    speed3xUnlocked: Boolean(p.speed3xUnlocked),
    multi50Unlocked: Boolean(p.multi50Unlocked),
    pityMythic: Number(p.pityMythic ?? 0),
    teamPower: Number(p.teamPower ?? 0),
    lastIdleClaimAt: p.lastIdleClaimAt ? String(p.lastIdleClaimAt) : p.createdAt,
    lastOnlineAt: p.lastOnlineAt ? String(p.lastOnlineAt) : undefined,
    createdAt: p.createdAt ? String(p.createdAt) : undefined,
  };
}

function normalizeLocalGear(g: Partial<PlayerGear>): PlayerGear {
  const quality = Number.isFinite(Number(g.quality)) ? Number(g.quality) : 50;
  const gearId = String(g.gearId ?? "");
  return {
    id: String(g.id ?? crypto.randomUUID()),
    playerId: String(g.playerId ?? ""),
    gearId,
    name: g.name ?? GEAR_BY_ID[gearId]?.name,
    slot: (g.slot as PlayerGear["slot"]) ?? "weapon",
    rarity: (g.rarity as PlayerGear["rarity"]) ?? "common",
    level: Number(g.level ?? 1),
    quality,
    grade: g.grade ?? getGearGrade(quality),
    stats: (g.stats as GearSubStats) ?? {},
    equippedHeroId: g.equippedHeroId ? String(g.equippedHeroId) : null,
  };
}

async function readLocalDb(): Promise<LocalDbSchema> {
  const dbPath = getLocalDbPath();
  const defaults = createDefaultLocalDb();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const raw = await fs.readFile(dbPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      return {
        players: (parsed.players ?? defaults.players).map(normalizeLocalPlayer),
        playerHeroes: parsed.playerHeroes ?? defaults.playerHeroes,
        playerGear: (parsed.playerGear ?? defaults.playerGear).map(normalizeLocalGear),
        banners: parsed.banners?.length ? parsed.banners : defaults.banners,
        customHeroes: parsed.customHeroes ?? defaults.customHeroes,
        redeemCodes: parsed.redeemCodes ?? defaults.redeemCodes,
        codeRedemptions: parsed.codeRedemptions ?? defaults.codeRedemptions,
        announcements: parsed.announcements ?? defaults.announcements,
        serverEvents: parsed.serverEvents?.length ? parsed.serverEvents : defaults.serverEvents,
      };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT") {
        await writeLocalDbAtomic(defaults);
        return defaults;
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 30));
        continue;
      }
      throw err;
    }
  }
  return defaults;
}

async function writeLocalDbAtomic(db: LocalDbSchema): Promise<void> {
  const dbPath = getLocalDbPath();
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpPath, dbPath);
}

async function mutateLocalDb<T>(fn: (db: LocalDbSchema) => T | Promise<T>): Promise<T> {
  const run = writeChain.then(async () => {
    const db = await readLocalDb();
    const result = await fn(db);
    await writeLocalDbAtomic(db);
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
}

export function toPublicPlayer(p: StoredPlayer): Player {
  const { passwordHash: _, ...rest } = p;
  return rest;
}

function mapPlayerRow(row: Record<string, unknown>): StoredPlayer {
  return {
    id: String(row.id),
    username: String(row.username),
    passwordHash: String(row.password_hash ?? ""),
    role: (row.role as PlayerRole) || "player",
    level: Number(row.level ?? 1),
    xp: Number(row.xp ?? 0),
    bestWave: Number(row.best_wave ?? 1),
    currentWave: Number(row.current_wave ?? 1),
    seeds: Number(row.seeds ?? 0),
    gems: Number(row.gems ?? 0),
    crystals: Number(row.crystals ?? 0),
    ore: Number(row.ore ?? 0),
    storyProgress: Number(row.story_progress ?? 0),
    raidWins: Number(row.raid_wins ?? 0),
    speed3xUnlocked: Boolean(row.speed3x_unlocked),
    multi50Unlocked: Boolean(row.multi50_unlocked),
    pityMythic: Number(row.pity_mythic ?? 0),
    teamPower: Number(row.team_power ?? 0),
    lastIdleClaimAt: row.last_idle_claim_at
      ? String(row.last_idle_claim_at)
      : row.created_at
        ? String(row.created_at)
        : undefined,
    lastOnlineAt: row.last_online_at ? String(row.last_online_at) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapHeroRow(row: Record<string, unknown>): PlayerHero {
  return {
    id: String(row.id),
    playerId: String(row.player_id),
    heroId: String(row.hero_id),
    level: Number(row.level ?? 1),
    stars: Number(row.stars ?? 1),
    partySlot: row.party_slot === null || row.party_slot === undefined ? null : Number(row.party_slot),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapGearRow(row: Record<string, unknown>): PlayerGear {
  const gearId = String(row.gear_id);
  const rawQuality = row.quality === null || row.quality === undefined ? 50 : Number(row.quality);
  const quality = Number.isFinite(rawQuality) ? rawQuality : 50;
  return {
    id: String(row.id),
    playerId: String(row.player_id),
    gearId,
    name: GEAR_BY_ID[gearId]?.name,
    slot: row.slot as PlayerGear["slot"],
    rarity: row.rarity as PlayerGear["rarity"],
    level: Number(row.level ?? 1),
    quality,
    grade: (row.grade as PlayerGear["grade"]) || getGearGrade(quality),
    stats: (row.stats as GearSubStats) ?? {},
    equippedHeroId: row.equipped_hero_id ? String(row.equipped_hero_id) : null,
  };
}

function mapBannerRow(row: Record<string, unknown>): Banner {
  return {
    id: String(row.id),
    name: String(row.name),
    active: Boolean(row.active),
    rates: (row.rates as Banner["rates"]) ?? DEFAULT_BANNER.rates,
    pityMythic: Number(row.pity_mythic ?? 5000),
    featuredHeroIds: Array.isArray(row.featured_hero_ids)
      ? row.featured_hero_ids.map(String)
      : [],
    costGems: Number(row.cost_gems ?? 100),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapCodeRow(row: Record<string, unknown>): RedeemCode {
  return {
    code: String(row.code),
    rewards: (row.rewards as RedeemCode["rewards"]) ?? {},
    maxUses: Number(row.max_uses ?? 0),
    uses: Number(row.uses ?? 0),
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    active: Boolean(row.active),
  };
}

function mapAnnouncementRow(row: Record<string, unknown>): GlobalAnnouncement {
  return {
    id: String(row.id),
    message: String(row.message),
    kind: (row.kind as AnnouncementKind) || "system",
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapEventRow(row: Record<string, unknown>): ServerEvent {
  return {
    id: String(row.id),
    gemsMult: Number(row.gems_mult ?? 1),
    luckMult: Number(row.luck_mult ?? 1),
    active: Boolean(row.active),
  };
}

export async function findPlayerByUsername(username: string): Promise<StoredPlayer | null> {
  const sb = getSupabaseAdmin();
  const normalized = username.trim().toLowerCase();
  if (sb) {
    const { data } = await sb
      .from("players")
      .select("*")
      .ilike("username", normalized)
      .maybeSingle();
    return data ? mapPlayerRow(data) : null;
  }
  const db = await readLocalDb();
  return db.players.find((p) => p.username.toLowerCase() === normalized) ?? null;
}

export async function findPlayerById(id: string): Promise<StoredPlayer | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb.from("players").select("*").eq("id", id).maybeSingle();
    return data ? mapPlayerRow(data) : null;
  }
  const db = await readLocalDb();
  return db.players.find((p) => p.id === id) ?? null;
}

export async function countPlayers(): Promise<number> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { count } = await sb
      .from("players")
      .select("id", { count: "exact", head: true });
    return count ?? 0;
  }
  const db = await readLocalDb();
  return db.players.length;
}

export async function createPlayer(input: {
  username: string;
  passwordHash: string;
  role: PlayerRole;
}): Promise<Player> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();
  const starterHeroId = "cozy-haven";

  if (sb) {
    const { data, error } = await sb
      .from("players")
      .insert({
        username: input.username,
        password_hash: input.passwordHash,
        role: input.role,
        level: 1,
        xp: 0,
        best_wave: 1,
        current_wave: 1,
        seeds: 500,
        gems: 1200,
        crystals: 0,
        ore: 50,
        story_progress: 0,
        raid_wins: 0,
        speed3x_unlocked: false,
        multi50_unlocked: false,
        pity_mythic: 0,
        team_power: 0,
        last_idle_claim_at: now,
        last_online_at: now,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to create player");
    const player = mapPlayerRow(data);
    await sb.from("player_heroes").insert({
      player_id: player.id,
      hero_id: starterHeroId,
      level: 1,
      stars: 1,
      party_slot: 0,
    });
    const power = await recomputeAndSaveTeamPower(player.id);
    return toPublicPlayer({ ...player, teamPower: power });
  }

  return mutateLocalDb((db) => {
    const playerId = crypto.randomUUID();
    const starterHero: PlayerHero = {
      id: crypto.randomUUID(),
      playerId,
      heroId: starterHeroId,
      level: 1,
      stars: 1,
      partySlot: 0,
      createdAt: now,
    };
    const power = computeTeamPower([starterHero], []);
    const stored: StoredPlayer = {
      id: playerId,
      username: input.username,
      passwordHash: input.passwordHash,
      role: input.role,
      level: 1,
      xp: 0,
      bestWave: 1,
      currentWave: 1,
      seeds: 500,
      gems: 1200,
      crystals: 0,
      ore: 50,
      storyProgress: 0,
      raidWins: 0,
      speed3xUnlocked: false,
      multi50Unlocked: false,
      pityMythic: 0,
      teamPower: power,
      lastIdleClaimAt: now,
      lastOnlineAt: now,
      createdAt: now,
    };
    db.players.push(stored);
    db.playerHeroes.push(starterHero);
    return toPublicPlayer(stored);
  });
}

export async function updatePlayer(
  playerId: string,
  patch: Partial<Omit<Player, "id" | "username" | "createdAt">>
): Promise<Player | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const dbPatch: Record<string, unknown> = {};
    if (patch.role !== undefined) dbPatch.role = patch.role;
    if (patch.level !== undefined) dbPatch.level = patch.level;
    if (patch.xp !== undefined) dbPatch.xp = patch.xp;
    if (patch.bestWave !== undefined) dbPatch.best_wave = patch.bestWave;
    if (patch.currentWave !== undefined) dbPatch.current_wave = patch.currentWave;
    if (patch.seeds !== undefined) dbPatch.seeds = Math.max(0, Math.floor(patch.seeds));
    if (patch.gems !== undefined) dbPatch.gems = Math.max(0, Math.floor(patch.gems));
    if (patch.crystals !== undefined) dbPatch.crystals = Math.max(0, Math.floor(patch.crystals));
    if (patch.ore !== undefined) dbPatch.ore = Math.max(0, Math.floor(patch.ore));
    if (patch.storyProgress !== undefined) dbPatch.story_progress = Math.max(0, Math.floor(patch.storyProgress));
    if (patch.raidWins !== undefined) dbPatch.raid_wins = Math.max(0, Math.floor(patch.raidWins));
    if (patch.speed3xUnlocked !== undefined) dbPatch.speed3x_unlocked = patch.speed3xUnlocked;
    if (patch.multi50Unlocked !== undefined) dbPatch.multi50_unlocked = patch.multi50Unlocked;
    if (patch.pityMythic !== undefined) dbPatch.pity_mythic = patch.pityMythic;
    if (patch.teamPower !== undefined) dbPatch.team_power = patch.teamPower;
    if (patch.lastIdleClaimAt !== undefined) dbPatch.last_idle_claim_at = patch.lastIdleClaimAt;
    if (patch.lastOnlineAt !== undefined) dbPatch.last_online_at = patch.lastOnlineAt;

    const { data } = await sb
      .from("players")
      .update(dbPatch)
      .eq("id", playerId)
      .select("*")
      .maybeSingle();
    return data ? toPublicPlayer(mapPlayerRow(data)) : null;
  }

  return mutateLocalDb((db) => {
    const idx = db.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return null;
    const next = { ...db.players[idx], ...patch };
    if (patch.seeds !== undefined) next.seeds = Math.max(0, Math.floor(patch.seeds));
    if (patch.gems !== undefined) next.gems = Math.max(0, Math.floor(patch.gems));
    if (patch.crystals !== undefined) next.crystals = Math.max(0, Math.floor(patch.crystals));
    if (patch.ore !== undefined) next.ore = Math.max(0, Math.floor(patch.ore));
    if (patch.storyProgress !== undefined) next.storyProgress = Math.max(0, Math.floor(patch.storyProgress));
    if (patch.raidWins !== undefined) next.raidWins = Math.max(0, Math.floor(patch.raidWins));
    db.players[idx] = next;
    return toPublicPlayer(next);
  });
}

export async function listPlayers(limit = 50): Promise<Player[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("players")
      .select("*")
      .order("best_wave", { ascending: false })
      .order("team_power", { ascending: false })
      .limit(limit);
    return (data ?? []).map((r) => toPublicPlayer(mapPlayerRow(r)));
  }
  const db = await readLocalDb();
  return [...db.players]
    .sort((a, b) => b.bestWave - a.bestWave || b.teamPower - a.teamPower)
    .slice(0, limit)
    .map(toPublicPlayer);
}

export async function getPlayerHeroes(playerId: string): Promise<PlayerHero[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("player_heroes")
      .select("*")
      .eq("player_id", playerId)
      .order("created_at", { ascending: true });
    return (data ?? []).map(mapHeroRow);
  }
  const db = await readLocalDb();
  return db.playerHeroes.filter((h) => h.playerId === playerId);
}

export async function insertPlayerHeroes(
  playerId: string,
  items: { heroId: string; level?: number; stars?: number; partySlot?: number | null }[]
): Promise<PlayerHero[]> {
  if (items.length === 0) return [];
  const sb = getSupabaseAdmin();
  if (sb) {
    const rows = items.map((item) => ({
      player_id: playerId,
      hero_id: item.heroId,
      level: item.level ?? 1,
      stars: item.stars ?? 1,
      party_slot: item.partySlot ?? null,
    }));
    const { data, error } = await sb.from("player_heroes").insert(rows).select("*");
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapHeroRow);
  }
  return mutateLocalDb((db) => {
    const now = new Date().toISOString();
    const created: PlayerHero[] = items.map((item) => ({
      id: crypto.randomUUID(),
      playerId,
      heroId: item.heroId,
      level: item.level ?? 1,
      stars: item.stars ?? 1,
      partySlot: item.partySlot ?? null,
      createdAt: now,
    }));
    db.playerHeroes.push(...created);
    return created;
  });
}

export async function updatePlayerHero(
  id: string,
  playerId: string,
  patch: Partial<Pick<PlayerHero, "level" | "stars" | "partySlot">>
): Promise<PlayerHero | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const dbPatch: Record<string, unknown> = {};
    if (patch.level !== undefined) dbPatch.level = patch.level;
    if (patch.stars !== undefined) dbPatch.stars = patch.stars;
    if (patch.partySlot !== undefined) dbPatch.party_slot = patch.partySlot;
    const { data } = await sb
      .from("player_heroes")
      .update(dbPatch)
      .eq("id", id)
      .eq("player_id", playerId)
      .select("*")
      .maybeSingle();
    return data ? mapHeroRow(data) : null;
  }
  return mutateLocalDb((db) => {
    const idx = db.playerHeroes.findIndex((h) => h.id === id && h.playerId === playerId);
    if (idx === -1) return null;
    db.playerHeroes[idx] = { ...db.playerHeroes[idx], ...patch };
    return db.playerHeroes[idx];
  });
}

export async function deletePlayerHeroes(ids: string[], playerId: string): Promise<void> {
  if (ids.length === 0) return;
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb
      .from("player_gear")
      .update({ equipped_hero_id: null })
      .eq("player_id", playerId)
      .in("equipped_hero_id", ids);
    await sb
      .from("player_heroes")
      .delete()
      .eq("player_id", playerId)
      .in("id", ids);
    return;
  }
  await mutateLocalDb((db) => {
    const set = new Set(ids);
    for (const g of db.playerGear) {
      if (g.playerId === playerId && g.equippedHeroId && set.has(g.equippedHeroId)) {
        g.equippedHeroId = null;
      }
    }
    db.playerHeroes = db.playerHeroes.filter(
      (h) => !(h.playerId === playerId && set.has(h.id))
    );
  });
}

export async function getPlayerGear(playerId: string): Promise<PlayerGear[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("player_gear")
      .select("*")
      .eq("player_id", playerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map(mapGearRow);
  }
  const db = await readLocalDb();
  return db.playerGear.filter((g) => g.playerId === playerId);
}

export async function insertPlayerGear(
  playerId: string,
  item: Omit<PlayerGear, "id" | "playerId">
): Promise<PlayerGear> {
  const quality = Number.isFinite(item.quality) ? item.quality : 50;
  const grade = item.grade ?? getGearGrade(quality);
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("player_gear")
      .insert({
        player_id: playerId,
        gear_id: item.gearId,
        slot: item.slot,
        rarity: item.rarity,
        level: item.level,
        quality,
        grade,
        stats: item.stats,
        equipped_hero_id: item.equippedHeroId,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to insert gear");
    return mapGearRow(data);
  }
  return mutateLocalDb((db) => {
    const created: PlayerGear = {
      ...item,
      quality,
      grade,
      id: crypto.randomUUID(),
      playerId,
    };
    db.playerGear.unshift(created);
    return created;
  });
}

export async function insertGearDropsWithLimit(
  playerId: string,
  items: Omit<PlayerGear, "id" | "playerId">[]
): Promise<{ inserted: PlayerGear[]; autoSalvagedOre: number; autoSalvagedSeeds: number }> {
  if (items.length === 0) {
    return { inserted: [], autoSalvagedOre: 0, autoSalvagedSeeds: 0 };
  }
  const existing = await getPlayerGear(playerId);
  let remainingSlots = Math.max(0, GEAR_BAG_LIMIT - existing.length);
  const inserted: PlayerGear[] = [];
  let autoSalvagedOre = 0;
  let autoSalvagedSeeds = 0;

  for (const item of items) {
    if (remainingSlots > 0) {
      inserted.push(await insertPlayerGear(playerId, item));
      remainingSlots -= 1;
    } else {
      const val = getSalvageValue(item.rarity, item.level);
      autoSalvagedOre += val.ore;
      autoSalvagedSeeds += val.seeds;
    }
  }
  return { inserted, autoSalvagedOre, autoSalvagedSeeds };
}

export async function updatePlayerGear(
  id: string,
  playerId: string,
  patch: Partial<Pick<PlayerGear, "level" | "equippedHeroId" | "stats" | "quality" | "grade">>
): Promise<PlayerGear | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const dbPatch: Record<string, unknown> = {};
    if (patch.level !== undefined) dbPatch.level = patch.level;
    if (patch.equippedHeroId !== undefined) dbPatch.equipped_hero_id = patch.equippedHeroId;
    if (patch.stats !== undefined) dbPatch.stats = patch.stats;
    if (patch.quality !== undefined) dbPatch.quality = patch.quality;
    if (patch.grade !== undefined) dbPatch.grade = patch.grade;
    const { data, error } = await sb
      .from("player_gear")
      .update(dbPatch)
      .eq("id", id)
      .eq("player_id", playerId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapGearRow(data) : null;
  }
  return mutateLocalDb((db) => {
    const idx = db.playerGear.findIndex((g) => g.id === id && g.playerId === playerId);
    if (idx === -1) return null;
    db.playerGear[idx] = { ...db.playerGear[idx], ...patch };
    return db.playerGear[idx];
  });
}

export async function deletePlayerGear(ids: string[], playerId: string): Promise<void> {
  if (ids.length === 0) return;
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb
      .from("player_gear")
      .delete()
      .eq("player_id", playerId)
      .in("id", ids);
    return;
  }
  await mutateLocalDb((db) => {
    const set = new Set(ids);
    db.playerGear = db.playerGear.filter(
      (g) => !(g.playerId === playerId && set.has(g.id))
    );
  });
}

export async function getActiveBanner(): Promise<Banner> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("banners")
      .select("*")
      .eq("active", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data ? mapBannerRow(data) : DEFAULT_BANNER;
  }
  const db = await readLocalDb();
  return db.banners.find((b) => b.active) ?? db.banners[0] ?? DEFAULT_BANNER;
}

export async function upsertBanner(banner: Banner): Promise<Banner> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("banners")
      .upsert({
        id: banner.id,
        name: banner.name,
        active: banner.active,
        rates: banner.rates,
        pity_mythic: banner.pityMythic,
        featured_hero_ids: banner.featuredHeroIds,
        cost_gems: banner.costGems,
        updated_at: now,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to save banner");
    return mapBannerRow(data);
  }
  return mutateLocalDb((db) => {
    const next = { ...banner, updatedAt: now };
    const idx = db.banners.findIndex((b) => b.id === banner.id);
    if (idx === -1) db.banners.push(next);
    else db.banners[idx] = next;
    return next;
  });
}

export async function getCustomHeroes(activeOnly = true): Promise<HeroDefinition[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    let query = sb.from("custom_heroes").select("*");
    if (activeOnly) query = query.eq("active", true);
    const { data } = await query;
    return (data ?? []).map((r) => ({
      ...(r.data as HeroDefinition),
      id: String(r.id),
      isCustom: true,
    }));
  }
  const db = await readLocalDb();
  return db.customHeroes
    .filter((h) => !activeOnly || h.active)
    .map((h) => ({ ...h.data, id: h.id, isCustom: true }));
}

export async function upsertCustomHero(
  hero: HeroDefinition,
  active = true
): Promise<HeroDefinition> {
  const normalized: HeroDefinition = { ...hero, isCustom: true };
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from("custom_heroes").upsert({
      id: normalized.id,
      data: normalized,
      active,
    });
    if (error) throw new Error(error.message);
    return normalized;
  }
  return mutateLocalDb((db) => {
    const idx = db.customHeroes.findIndex((h) => h.id === normalized.id);
    if (idx === -1) db.customHeroes.push({ id: normalized.id, data: normalized, active });
    else db.customHeroes[idx] = { id: normalized.id, data: normalized, active };
    return normalized;
  });
}

export async function listRedeemCodes(): Promise<RedeemCode[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("redeem_codes")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []).map(mapCodeRow);
  }
  const db = await readLocalDb();
  return db.redeemCodes;
}

export async function getRedeemCode(code: string): Promise<RedeemCode | null> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("redeem_codes")
      .select("*")
      .eq("code", normalized)
      .maybeSingle();
    return data ? mapCodeRow(data) : null;
  }
  const db = await readLocalDb();
  return db.redeemCodes.find((c) => c.code.toUpperCase() === normalized) ?? null;
}

export async function upsertRedeemCode(codeObj: RedeemCode): Promise<RedeemCode> {
  const normalized: RedeemCode = {
    ...codeObj,
    code: codeObj.code.trim().toUpperCase(),
  };
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("redeem_codes")
      .upsert({
        code: normalized.code,
        rewards: normalized.rewards,
        max_uses: normalized.maxUses,
        uses: normalized.uses,
        expires_at: normalized.expiresAt,
        active: normalized.active,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to save code");
    return mapCodeRow(data);
  }
  return mutateLocalDb((db) => {
    const idx = db.redeemCodes.findIndex((c) => c.code === normalized.code);
    if (idx === -1) db.redeemCodes.unshift(normalized);
    else db.redeemCodes[idx] = normalized;
    return normalized;
  });
}

export async function hasRedeemedCode(playerId: string, code: string): Promise<boolean> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("code_redemptions")
      .select("code")
      .eq("player_id", playerId)
      .eq("code", normalized)
      .maybeSingle();
    return Boolean(data);
  }
  const db = await readLocalDb();
  return db.codeRedemptions.some(
    (r) => r.playerId === playerId && r.code.toUpperCase() === normalized
  );
}

export async function recordCodeRedemption(playerId: string, code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from("code_redemptions").insert({
      player_id: playerId,
      code: normalized,
    });
    const existing = await getRedeemCode(normalized);
    if (existing) {
      await sb
        .from("redeem_codes")
        .update({ uses: existing.uses + 1 })
        .eq("code", normalized);
    }
    return;
  }
  await mutateLocalDb((db) => {
    db.codeRedemptions.push({
      playerId,
      code: normalized,
      redeemedAt: new Date().toISOString(),
    });
    const target = db.redeemCodes.find((c) => c.code.toUpperCase() === normalized);
    if (target) target.uses += 1;
  });
}

export async function getAnnouncements(limit = 20): Promise<GlobalAnnouncement[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []).map(mapAnnouncementRow);
  }
  const db = await readLocalDb();
  return db.announcements.slice(0, limit);
}

export async function createAnnouncement(
  message: string,
  kind: AnnouncementKind = "system"
): Promise<GlobalAnnouncement> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("announcements")
      .insert({ message, kind })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to announce");
    return mapAnnouncementRow(data);
  }
  return mutateLocalDb((db) => {
    const entry: GlobalAnnouncement = {
      id: crypto.randomUUID(),
      message,
      kind,
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(entry);
    db.announcements = db.announcements.slice(0, 50);
    return entry;
  });
}

export async function getServerEvent(): Promise<ServerEvent> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb
      .from("server_events")
      .select("*")
      .eq("id", "global")
      .maybeSingle();
    return data
      ? mapEventRow(data)
      : { id: "global", gemsMult: 1, luckMult: 1, active: true };
  }
  const db = await readLocalDb();
  return (
    db.serverEvents.find((e) => e.id === "global") ?? {
      id: "global",
      gemsMult: 1,
      luckMult: 1,
      active: true,
    }
  );
}

export async function updateServerEvent(
  patch: Partial<Omit<ServerEvent, "id">>
): Promise<ServerEvent> {
  const current = await getServerEvent();
  const next: ServerEvent = {
    id: "global",
    gemsMult: patch.gemsMult ?? current.gemsMult,
    luckMult: patch.luckMult ?? current.luckMult,
    active: patch.active ?? current.active,
  };
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("server_events")
      .upsert({
        id: "global",
        gems_mult: next.gemsMult,
        luck_mult: next.luckMult,
        active: next.active,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to update event");
    return mapEventRow(data);
  }
  return mutateLocalDb((db) => {
    const idx = db.serverEvents.findIndex((e) => e.id === "global");
    if (idx === -1) db.serverEvents.push(next);
    else db.serverEvents[idx] = next;
    return next;
  });
}

export async function getOnlineCount(): Promise<number> {
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { count } = await sb
      .from("players")
      .select("id", { count: "exact", head: true })
      .gte("last_online_at", cutoff);
    return Math.max(1, count ?? 1);
  }
  const db = await readLocalDb();
  const active = db.players.filter(
    (p) => p.lastOnlineAt && p.lastOnlineAt >= cutoff
  ).length;
  return Math.max(1, active);
}

export async function getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const players = await listPlayers(limit);
  return players.map((p) => ({
    id: p.id,
    username: p.username,
    bestWave: p.bestWave,
    teamPower: p.teamPower,
    level: p.level,
    raidWins: p.raidWins ?? 0,
    storyProgress: p.storyProgress ?? 0,
  }));
}

export async function recomputeAndSaveTeamPower(playerId: string): Promise<number> {
  const [heroes, gear, customHeroes] = await Promise.all([
    getPlayerHeroes(playerId),
    getPlayerGear(playerId),
    getCustomHeroes(true),
  ]);
  const power = computeTeamPower(heroes, gear, customHeroes);
  await updatePlayer(playerId, { teamPower: power });
  return power;
}

export function computeIdleRewards(player: Player): IdlePreview & { xp: number } {
  const refTime = player.lastIdleClaimAt ?? player.createdAt ?? player.lastOnlineAt;
  const elapsedMs = refTime ? Math.max(0, Date.now() - new Date(refTime).getTime()) : 0;
  const minutes = Math.min(720, Math.floor(elapsedMs / 60000));
  if (minutes < 1) {
    return { minutes: 0, gems: 0, seeds: 0, xp: 0 };
  }
  const waveFactor = Math.max(1, player.bestWave);
  const gems = Math.round(minutes * (0.8 + waveFactor * 0.12));
  const seeds = Math.round(minutes * (18 + waveFactor * 6));
  const xp = Math.round(minutes * (4 + waveFactor * 1.5));
  return { minutes, gems, seeds, xp };
}

export async function buildGameState(playerId: string): Promise<GameStatePayload | null> {
  const now = new Date().toISOString();
  const player = await updatePlayer(playerId, { lastOnlineAt: now });
  if (!player) return null;

  const [heroes, gear, banner, customHeroes, announcements, serverEvent, onlineCount, leaderboard] =
    await Promise.all([
      getPlayerHeroes(playerId),
      getPlayerGear(playerId),
      getActiveBanner(),
      getCustomHeroes(true),
      getAnnouncements(20),
      getServerEvent(),
      getOnlineCount(),
      getLeaderboard(20),
    ]);

  const idleCalc = computeIdleRewards(player);

  return {
    player,
    heroes,
    gear,
    banner,
    customHeroes,
    announcements,
    serverEvent,
    onlineCount,
    leaderboard,
    idle: {
      minutes: idleCalc.minutes,
      gems: idleCalc.gems,
      seeds: idleCalc.seeds,
    },
  };
}

export async function requireAuthPlayer(): Promise<
  { player: StoredPlayer; error?: never } | { player?: never; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const player = await findPlayerById(session.playerId);
  if (!player) {
    return { error: NextResponse.json({ error: "Session invalid" }, { status: 401 }) };
  }
  return { player };
}

export async function requireAdminPlayer(): Promise<
  { player: StoredPlayer; error?: never } | { player?: never; error: NextResponse }
> {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth;
  if (auth.player.role !== "admin") {
    return { error: NextResponse.json({ error: "Admin access required" }, { status: 403 }) };
  }
  return auth;
}

export function getAllHeroPool(customHeroes: HeroDefinition[]): HeroDefinition[] {
  const map = new Map<string, HeroDefinition>();
  for (const h of STARTER_HEROES) map.set(h.id, h);
  for (const h of customHeroes) map.set(h.id, h);
  return Array.from(map.values());
}
