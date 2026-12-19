import type {
  AnnouncementKind,
  Banner,
  GlobalAnnouncement,
  HeroDefinition,
  Player,
  PlayerRole,
  Rarity,
  RedeemCode,
  RedeemRewards,
  ServerEvent,
} from "@/types/game";

export interface AdminOverview {
  banner: Banner;
  players: Player[];
  codes: RedeemCode[];
  serverEvent: ServerEvent;
  announcements: GlobalAnnouncement[];
  customHeroes: HeroDefinition[];
  onlineCount?: number;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchCurrentUser(): Promise<Player | null> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.player ?? null;
  } catch {
    return null;
  }
}

export function fetchAdminOverview() {
  return apiJson<AdminOverview>("/api/admin/overview");
}

export function saveAdminBanner(banner: Partial<Banner>) {
  return apiJson<{ banner: Banner }>("/api/admin/banner", {
    method: "POST",
    body: JSON.stringify(banner),
  });
}

export function grantAdminPlayer(payload: {
  playerId?: string;
  username?: string;
  gems?: number;
  crystals?: number;
  seeds?: number;
  ore?: number;
  heroId?: string;
  gearId?: string;
  gearRarity?: Rarity;
  role?: PlayerRole;
}) {
  return apiJson<{ player: Player }>("/api/admin/grant", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function saveAdminCode(payload: {
  code: string;
  rewards?: RedeemRewards;
  maxUses?: number;
  expiresAt?: string | null;
  active?: boolean;
}) {
  return apiJson<{ code: RedeemCode }>("/api/admin/codes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function saveAdminEvent(payload: {
  gemsMult: number;
  luckMult: number;
  active: boolean;
}) {
  return apiJson<{ serverEvent: ServerEvent }>("/api/admin/event", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function sendAdminBroadcast(payload: {
  message: string;
  kind?: AnnouncementKind;
}) {
  return apiJson<{ announcement: GlobalAnnouncement }>("/api/admin/announce", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createAdminCustomHero(hero: HeroDefinition) {
  return apiJson<{ hero: HeroDefinition }>("/api/admin/heroes", {
    method: "POST",
    body: JSON.stringify(hero),
  });
}
