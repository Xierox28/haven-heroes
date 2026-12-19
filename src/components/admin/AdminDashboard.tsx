"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Users,
  Ticket,
  Flame,
  PlusCircle,
  ShieldAlert,
  RefreshCw,
  Crown,
  Swords,
  Radio,
} from "lucide-react";
import type {
  Banner,
  GlobalAnnouncement,
  HeroDefinition,
  Player,
  PlayerRole,
  RedeemCode,
  ServerEvent,
} from "@/types/game";
import { DEFAULT_BANNER } from "@/lib/game-data";
import {
  createAdminCustomHero,
  fetchAdminOverview,
  fetchCurrentUser,
  grantAdminPlayer,
  saveAdminBanner,
  saveAdminCode,
  saveAdminEvent,
  sendAdminBroadcast,
} from "./admin-api";
import { BannersTab } from "./BannersTab";
import { PlayersTab } from "./PlayersTab";
import { CodesTab } from "./CodesTab";
import { EventsTab } from "./EventsTab";
import { CustomHeroesTab } from "./CustomHeroesTab";

type TabId = "banners" | "players" | "codes" | "events" | "heroes";

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: "banners", label: "Banners & Gacha", icon: Sparkles },
  { id: "players", label: "Players", icon: Users },
  { id: "codes", label: "Redeem Codes", icon: Ticket },
  { id: "events", label: "Events & Broadcast", icon: Flame },
  { id: "heroes", label: "Custom Heroes", icon: PlusCircle },
];

const DEFAULT_EVENT: ServerEvent = {
  id: "global",
  gemsMult: 1,
  luckMult: 1,
  active: false,
};

export function AdminDashboard() {
  const [user, setUser] = useState<Player | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<TabId>("banners");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null
  );

  const [banner, setBanner] = useState<Banner>(DEFAULT_BANNER);
  const [players, setPlayers] = useState<Player[]>([]);
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [serverEvent, setServerEvent] = useState<ServerEvent>(DEFAULT_EVENT);
  const [announcements, setAnnouncements] = useState<GlobalAnnouncement[]>([]);
  const [customHeroes, setCustomHeroes] = useState<HeroDefinition[]>([]);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  const notify = useCallback((kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminOverview();
      if (data.banner) setBanner(data.banner);
      if (Array.isArray(data.players)) setPlayers(data.players);
      if (Array.isArray(data.codes)) setCodes(data.codes);
      if (data.serverEvent) setServerEvent(data.serverEvent);
      if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
      if (Array.isArray(data.customHeroes)) setCustomHeroes(data.customHeroes);
      if (typeof data.onlineCount === "number") setOnlineCount(data.onlineCount);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    let mounted = true;
    fetchCurrentUser().then((me) => {
      if (!mounted) return;
      setUser(me);
      setAuthChecked(true);
      if (me?.role === "admin") {
        loadAll();
      }
    });
    return () => {
      mounted = false;
    };
  }, [loadAll]);

  const computedOnline = useMemo(() => {
    if (onlineCount !== null) return onlineCount;
    const cutoff = Date.now() - 5 * 60 * 1000;
    return players.filter(
      (p) => p.lastOnlineAt && new Date(p.lastOnlineAt).getTime() >= cutoff
    ).length;
  }, [onlineCount, players]);

  const totalRaidWins = useMemo(
    () => players.reduce((sum, p) => sum + (p.raidWins ?? 0), 0),
    [players]
  );

  const wrap = async (fn: () => Promise<void>, okMsg: string) => {
    try {
      await fn();
      notify("ok", okMsg);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Action failed");
    }
  };

  if (!authChecked) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0d0b14] text-purple-200">
        <div className="pixel-panel px-8 py-6 text-center">
          <div className="pixel-title text-sm">Haven Heroes Admin</div>
          <div className="mt-2 text-xs text-purple-300/70">
            Verifying administrator credentials...
          </div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0d0b14] p-4">
        <div className="pixel-panel w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-rose-400/50 bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="pixel-title text-xl">Access Denied</h1>
          <p className="mt-2 text-sm text-purple-200/80">
            {user
              ? `Signed in as "${user.username}" (${user.role}). Administrator privileges are required to view this panel.`
              : "Please sign in with an administrator account in the game before accessing the Admin Panel."}
          </p>
          <Link
            href="/"
            className="pixel-btn pixel-btn-gold mt-6 gap-2 px-6 py-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Game
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="safe-area h-screen w-screen overflow-y-auto bg-[#0d0b14] text-[#f7f3ff] select-text">
      <header className="sticky top-0 z-30 border-b-2 border-amber-400/40 bg-[#140f22]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="pixel-btn pixel-btn-crimson gap-1.5 px-3 py-1.5 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Game
            </Link>
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-400" />
              <div>
                <h1 className="pixel-title text-base leading-tight">
                  Haven Admin Panel
                </h1>
                <div className="text-[11px] font-semibold text-purple-300/80">
                  Signed in as <span className="text-amber-300">{user.username}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={loadAll}
            className="pixel-btn pixel-btn-blue gap-1.5 px-3.5 py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`pixel-btn shrink-0 gap-2 px-3.5 py-1.5 text-xs ${
                  active ? "pixel-btn-gold" : "pixel-btn-blue opacity-85 hover:opacity-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50">
          <div
            className={`pixel-panel px-4 py-2.5 text-xs font-extrabold ${
              toast.kind === "ok" ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="pixel-panel flex items-center gap-3 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                Total Players
              </div>
              <div className="font-mono text-lg font-black text-white">
                {players.length.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="pixel-panel flex items-center gap-3 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <Radio className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                Online Now
              </div>
              <div className="font-mono text-lg font-black text-emerald-300">
                {computedOnline.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="pixel-panel flex items-center gap-3 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-300">
              <Swords className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                Total Raid Wins
              </div>
              <div className="font-mono text-lg font-black text-rose-300">
                {totalRaidWins.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="pixel-panel flex items-center gap-3 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                Active Banner
              </div>
              <div className="truncate text-sm font-black text-amber-300">
                {banner.name}
              </div>
            </div>
          </div>
        </section>

        <div className="pixel-panel p-4 sm:p-6">
          {tab === "banners" && (
            <BannersTab
              banner={banner}
              customHeroes={customHeroes}
              onSave={(next) =>
                wrap(async () => {
                  const res = await saveAdminBanner(next);
                  setBanner(res.banner ?? next);
                }, "Banner settings saved!")
              }
            />
          )}

          {tab === "players" && (
            <PlayersTab
              players={players}
              customHeroes={customHeroes}
              onGrant={(payload) =>
                wrap(async () => {
                  const res = await grantAdminPlayer(payload);
                  if (res.player) {
                    setPlayers((prev) =>
                      prev.map((p) => (p.id === res.player.id ? res.player : p))
                    );
                  }
                }, "Player rewards granted!")
              }
              onToggleRole={(playerId, role: PlayerRole) =>
                wrap(async () => {
                  const res = await grantAdminPlayer({ playerId, role });
                  if (res.player) {
                    setPlayers((prev) =>
                      prev.map((p) => (p.id === res.player.id ? res.player : p))
                    );
                  }
                }, `Updated role to ${role}!`)
              }
            />
          )}

          {tab === "codes" && (
            <CodesTab
              codes={codes}
              onCreate={(payload) =>
                wrap(async () => {
                  const res = await saveAdminCode(payload);
                  setCodes((prev) => [
                    res.code,
                    ...prev.filter((c) => c.code !== res.code.code),
                  ]);
                }, `Code ${payload.code} created!`)
              }
              onToggle={(code, active) =>
                wrap(async () => {
                  const res = await saveAdminCode({ code, active });
                  setCodes((prev) =>
                    prev.map((c) => (c.code === res.code.code ? res.code : c))
                  );
                }, `Code ${code} ${active ? "enabled" : "disabled"}!`)
              }
            />
          )}

          {tab === "events" && (
            <EventsTab
              serverEvent={serverEvent}
              announcements={announcements}
              onSaveEvent={(payload) =>
                wrap(async () => {
                  const res = await saveAdminEvent(payload);
                  if (res.serverEvent) setServerEvent(res.serverEvent);
                  await loadAll();
                }, "Global event multipliers updated!")
              }
              onBroadcast={(payload) =>
                wrap(async () => {
                  const res = await sendAdminBroadcast(payload);
                  if (res.announcement) {
                    setAnnouncements((prev) => [res.announcement, ...prev]);
                  }
                }, "Server announcement broadcasted!")
              }
            />
          )}

          {tab === "heroes" && (
            <CustomHeroesTab
              customHeroes={customHeroes}
              onCreate={(hero) =>
                wrap(async () => {
                  const res = await createAdminCustomHero(hero);
                  setCustomHeroes((prev) => [
                    res.hero,
                    ...prev.filter((h) => h.id !== res.hero.id),
                  ]);
                }, `Custom hero ${hero.name} added!`)
              }
            />
          )}
        </div>
      </main>
    </div>
  );
}
