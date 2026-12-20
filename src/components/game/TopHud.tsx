"use client";

import Link from "next/link";
import {
  Clock,
  Crown,
  FastForward,
  Lock,
  LogOut,
  Megaphone,
  Pause,
  Play,
  Plus,
  Settings,
  ShieldCheck,
  Skull,
  Users,
} from "lucide-react";
import type {
  BattleSpeed,
  GlobalAnnouncement,
  Player,
  ServerEvent,
} from "@/types/game";
import type { BossTelemetry } from "./BattleCanvas";
import { formatNum, xpForLevel } from "./format";

export type GameModalType =
  | null
  | "play"
  | "summon"
  | "heroes"
  | "gear"
  | "shop"
  | "ranks"
  | "codes"
  | "settings";

interface TopHudProps {
  player: Player;
  wave: number;
  modeLabel: string;
  modeTone: "infinite" | "story" | "raid";
  bossTelemetry: BossTelemetry;
  speed: BattleSpeed;
  paused: boolean;
  autoUlt: boolean;
  autoRetryRaid: boolean;
  autoNextStory: boolean;
  onlineCount: number;
  serverEvent: ServerEvent;
  announcements: GlobalAnnouncement[];
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onToggleAuto: () => void;
  onToggleAutoRetryRaid: () => void;
  onToggleAutoNextStory: () => void;
  onRestartInfinite: () => void;
  onOpenModal: (modal: GameModalType) => void;
  onLogout: () => void;
}

export function TopHud({
  player,
  wave,
  modeLabel,
  modeTone,
  bossTelemetry,
  speed,
  paused,
  autoUlt,
  autoRetryRaid,
  autoNextStory,
  onlineCount,
  serverEvent,
  announcements,
  onTogglePause,
  onCycleSpeed,
  onToggleAuto,
  onToggleAutoRetryRaid,
  onToggleAutoNextStory,
  onRestartInfinite,
  onOpenModal,
  onLogout,
}: TopHudProps) {
  const neededXp = xpForLevel(player.level);
  const xpPct = Math.min(100, Math.round(((player.xp % neededXp) / Math.max(1, neededXp)) * 100));
  const bossIn = wave % 10 === 0 ? 0 : 10 - (wave % 10);
  const latestAnn = announcements[0];
  const oreCount = player.ore ?? 0;

  const modeBadgeClass =
    modeTone === "raid"
      ? "bg-rose-600 text-white border-rose-300"
      : modeTone === "story"
        ? "bg-sky-600 text-white border-sky-300"
        : "bg-indigo-700 text-amber-200 border-amber-300/70";

  const bossHpPct = bossTelemetry.active
    ? Math.max(0, Math.min(100, (bossTelemetry.hp / Math.max(1, bossTelemetry.maxHp)) * 100))
    : 0;

  return (
    <div className="haven-hud-scalable pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center gap-1.5 px-2.5 pt-2">
      {latestAnn && (
        <div className="pointer-events-auto flex max-w-3xl items-center gap-2 rounded-md border border-amber-400/70 bg-gradient-to-r from-[#241133]/95 via-[#3b1232]/95 to-[#241133]/95 px-3 py-1 text-xs font-bold tracking-wide text-amber-200 shadow-lg">
          <Megaphone className="h-3.5 w-3.5 shrink-0 text-pink-400" />
          <span className="truncate">{latestAnn.message}</span>
        </div>
      )}

      <div className="flex w-full items-start justify-between gap-2.5">
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="pixel-panel px-3 py-1.5">
            <div className="flex items-center justify-between gap-3 text-xs font-black tracking-wide">
              <span className="text-amber-300">LV {player.level}</span>
              <span className="truncate max-w-[105px] text-purple-200">{player.username}</span>
            </div>
            <div className="mt-1 h-2.5 w-40 overflow-hidden rounded-sm border border-purple-400/50 bg-[#0d0a1a]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-400 to-pink-400 transition-all"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="mt-0.5 text-[10px] font-bold text-purple-300/90">
              {formatNum(player.xp % neededXp)} / {formatNum(neededXp)} XP
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal("ranks")}
            className="pixel-btn pixel-btn-gold h-[62px] w-[64px] flex-col gap-0.5 px-1 py-1"
          >
            <img src="/sprites/ui/trophy.png" alt="Ranks" className="h-7 w-7 object-contain pixelated" />
            <span className="text-[10px] font-black leading-none">RANKS</span>
          </button>
        </div>

        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="pixel-panel min-w-[330px] px-5 py-1.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-black tracking-wider ${modeBadgeClass}`}>
                {modeLabel}
              </span>
              <span className="pixel-title text-xl leading-none">
                {modeTone === "raid" ? `LV ${wave}` : `WAVE ${wave}`}
              </span>
              {serverEvent.active && (serverEvent.gemsMult > 1 || serverEvent.luckMult > 1) && (
                <span className="rounded bg-pink-500/95 px-1.5 py-0.5 text-[10px] font-black text-white">
                  {serverEvent.gemsMult > 1 ? `${serverEvent.gemsMult}x GEMS` : `${serverEvent.luckMult}x LUCK`}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center justify-between gap-4 text-[11px] font-extrabold">
              <span className="text-slate-300">BEST {player.bestWave}</span>
              <span className={bossIn === 0 || modeTone === "raid" ? "text-rose-400 animate-pulse" : "text-amber-200"}>
                {modeTone === "raid"
                  ? "RAID BOSS"
                  : modeTone === "story"
                    ? "STORY STAGE"
                    : bossIn === 0
                      ? "BOSS WAVE!"
                      : `BOSS IN ${bossIn}`}
              </span>
              <span className="flex items-center gap-1 text-amber-300" title="Seeds">
                <img src="/sprites/ui/seed-gold.png" alt="Seeds" className="h-3.5 w-3.5 object-contain pixelated" />
                {formatNum(player.seeds)}
              </span>
              <span className="flex items-center gap-1 text-cyan-300" title="Reforge Ore">
                <img src="/sprites/ui/bag.png" alt="Ore" className="h-3.5 w-3.5 object-contain pixelated" />
                {formatNum(oreCount)} ORE
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePause}
              className={`pixel-btn min-w-[96px] gap-1 px-3 py-1 text-xs ${
                paused ? "pixel-btn-gold" : "pixel-btn-blue"
              }`}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "RESUME" : "PAUSE"}
            </button>

            <button
              type="button"
              onClick={onCycleSpeed}
              className="pixel-btn pixel-btn-blue min-w-[78px] gap-1 px-3 py-1 text-xs"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>{speed}x</span>
              {!player.speed3xUnlocked && speed === 2 && (
                <Lock className="h-3 w-3 text-pink-200" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAuto}
              className={`pixel-btn min-w-[98px] gap-1 px-3 py-1 text-xs ${
                autoUlt ? "pixel-btn-green" : "pixel-btn-crimson"
              }`}
            >
              AUTO {autoUlt ? "ON" : "OFF"}
            </button>

            {modeTone === "raid" && (
              <button
                type="button"
                onClick={onToggleAutoRetryRaid}
                className={`pixel-btn min-w-[110px] gap-1 px-3 py-1 text-xs ${
                  autoRetryRaid ? "pixel-btn-gold" : "pixel-btn-blue"
                }`}
              >
                RETRY {autoRetryRaid ? "ON" : "OFF"}
              </button>
            )}

            {modeTone === "story" && (
              <button
                type="button"
                onClick={onToggleAutoNextStory}
                className={`pixel-btn min-w-[106px] gap-1 px-3 py-1 text-xs ${
                  autoNextStory ? "pixel-btn-gold" : "pixel-btn-blue"
                }`}
              >
                NEXT {autoNextStory ? "ON" : "OFF"}
              </button>
            )}

            {modeTone === "infinite" && wave > 1 && (
              <button
                type="button"
                onClick={onRestartInfinite}
                className="pixel-btn pixel-btn-crimson min-w-[108px] gap-1 px-3 py-1 text-xs"
                title="Restart Infinite from Wave 1 (Best Wave is kept)"
              >
                RESET W1
              </button>
            )}
          </div>

          {bossTelemetry.active && bossTelemetry.isRaid && (
            <div className="pixel-panel w-[380px] border-rose-400 px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-black">
                <span className="flex items-center gap-1.5 text-rose-300 uppercase">
                  <Skull className="h-3.5 w-3.5 text-rose-400" />
                  {bossTelemetry.name}
                </span>
                {bossTelemetry.timeLeft !== null && (
                  <span
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-black ${
                      bossTelemetry.timeLeft <= 15
                        ? "bg-rose-600 text-white animate-pulse"
                        : "bg-black/55 text-amber-300"
                    }`}
                  >
                    <Clock className="h-3 w-3" /> {bossTelemetry.timeLeft}s
                  </span>
                )}
              </div>
              <div className="relative mt-1 h-4 w-full overflow-hidden rounded-sm border border-black bg-[#120714]">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all"
                  style={{ width: `${bossHpPct}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow">
                  {formatNum(bossTelemetry.hp)} / {formatNum(bossTelemetry.maxHp)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenModal("codes")}
              className="pixel-btn pixel-btn-green h-[52px] flex-col gap-0.5 px-2.5 py-1"
            >
              <img src="/sprites/ui/gift.png" alt="Rewards" className="h-5 w-5 object-contain pixelated" />
              <span className="text-[9px] font-black leading-none">REWARDS</span>
            </button>

            <div className="pixel-panel flex h-[52px] items-center gap-3 px-3">
              <button
                type="button"
                onClick={() => onOpenModal("shop")}
                className="flex items-center gap-1.5 text-sm font-black text-pink-300 hover:text-pink-200"
                title="Event Crystals"
              >
                <img src="/sprites/ui/crystal-pink.png" alt="Crystals" className="h-5 w-5 object-contain pixelated" />
                {formatNum(player.crystals)}
              </button>

              <div className="h-5 w-px bg-purple-500/40" />

              <button
                type="button"
                onClick={() => onOpenModal("summon")}
                className="flex items-center gap-1.5 text-sm font-black text-sky-300 hover:text-sky-200"
                title="Blue Gems"
              >
                <img src="/sprites/ui/gem-blue.png" alt="Gems" className="h-5 w-5 object-contain pixelated" />
                {formatNum(player.gems)}
              </button>

              <button
                type="button"
                onClick={() => onOpenModal("shop")}
                className="flex h-6 w-6 items-center justify-center rounded border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-500"
                title="Event Shop"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {player.role === "admin" && (
              <Link
                href="/admin"
                className="pixel-btn pixel-btn-crimson h-[52px] flex-col gap-0.5 px-2.5 py-1"
              >
                <ShieldCheck className="h-4 w-4 text-amber-200" />
                <span className="text-[9px] font-black leading-none">ADMIN</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => onOpenModal("settings")}
              title="Display Settings"
              className="pixel-btn pixel-btn-gold h-[52px] w-[46px] p-0"
            >
              <Settings className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Log Out"
              className="pixel-btn pixel-btn-blue h-[52px] w-[46px] p-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          <div className="pixel-panel flex items-center gap-2 px-2.5 py-1">
            <Users className="h-3.5 w-3.5 text-pink-300" />
            <div className="leading-tight">
              <div className="text-[10px] font-black tracking-wide text-white">
                PLAYERS <span className="ml-1 rounded bg-amber-400 px-1.5 text-[#1a1005]">{onlineCount}</span>
              </div>
              <div className="text-[9px] font-bold text-pink-200">
                +{Math.min(50, Math.max(0, (onlineCount - 1) * 5))}% COUPLE/FRIEND BOOST!
              </div>
            </div>
            <Crown className="h-3.5 w-3.5 text-amber-300" />
          </div>
        </div>
      </div>
    </div>
  );
}
