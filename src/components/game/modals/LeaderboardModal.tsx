"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Skull, Swords, Users } from "lucide-react";
import { GEAR_SLOTS, MAX_HERO_STARS, RARITY_META } from "@/lib/game-data";
import type {
  GearGrade,
  InspectPlayerPayload,
  LeaderboardEntry,
} from "@/types/game";
import { formatNum } from "../format";
import { ModalFrame } from "./ModalFrame";

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  currentPlayerId: string;
  onClose: () => void;
}

type SortTab = "power" | "wave" | "raid" | "story";

const GRADE_STYLE: Record<GearGrade, string> = {
  C: "bg-slate-600 text-slate-100",
  B: "bg-sky-600 text-white",
  A: "bg-purple-600 text-white",
  S: "bg-amber-500 text-black",
  X: "bg-rose-500 text-white",
};

const SLOT_LABELS = ["FRONT 1", "FRONT 2", "BACK 1", "BACK 2"];

function formatLastOnline(iso?: string): string {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "Online";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 3) return "Online";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function LeaderboardModal({
  entries,
  currentPlayerId,
  onClose,
}: LeaderboardModalProps) {
  const [sortBy, setSortBy] = useState<SortTab>("power");
  const [inspectData, setInspectData] = useState<InspectPlayerPayload | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) => {
      if (sortBy === "wave") {
        return b.bestWave - a.bestWave || b.teamPower - a.teamPower;
      }
      if (sortBy === "raid") {
        return (b.raidWins ?? 0) - (a.raidWins ?? 0) || b.teamPower - a.teamPower;
      }
      if (sortBy === "story") {
        return (b.storyProgress ?? 0) - (a.storyProgress ?? 0) || b.teamPower - a.teamPower;
      }
      return b.teamPower - a.teamPower || b.bestWave - a.bestWave;
    });
  }, [entries, sortBy]);

  const openInspect = async (entry: LeaderboardEntry) => {
    setSelectedName(entry.username);
    setInspectError(null);
    setInspectData(null);
    setInspectLoading(true);
    try {
      const res = await fetch(`/api/game/inspect?playerId=${encodeURIComponent(entry.id)}`);
      const data = await res.json();
      if (!res.ok) {
        setInspectError(data?.error ?? "Failed to load player profile");
      } else {
        setInspectData(data as InspectPlayerPayload);
      }
    } catch {
      setInspectError("Network error while inspecting player");
    } finally {
      setInspectLoading(false);
    }
  };

  const closeInspect = () => {
    setInspectData(null);
    setInspectError(null);
    setSelectedName(null);
    setInspectLoading(false);
  };

  const isInspecting = inspectLoading || Boolean(inspectData) || Boolean(inspectError);

  return (
    <ModalFrame
      title={isInspecting ? `INSPECT • ${selectedName ?? ""}` : "LEADERBOARD"}
      subtitle={
        isInspecting
          ? "Player overview, equipped team & gear"
          : "Tap any player to inspect their team & stats"
      }
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      {isInspecting ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={closeInspect}
            className="pixel-btn pixel-btn-blue gap-1.5 px-3 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BACK
          </button>

          {inspectLoading && (
            <div className="pixel-panel py-12 text-center text-sm font-black text-amber-200">
              Loading {selectedName}&apos;s profile...
            </div>
          )}

          {inspectError && (
            <div className="pixel-panel py-10 text-center text-sm font-black text-rose-300">
              {inspectError}
            </div>
          )}

          {inspectData && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[270px_1fr]">
              <div className="pixel-panel space-y-3 p-3">
                <div className="border-b border-purple-500/30 pb-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-base font-black text-white">
                      {inspectData.username}
                      {inspectData.id === currentPlayerId && (
                        <span className="ml-1.5 text-xs text-amber-300">(YOU)</span>
                      )}
                    </span>
                    <span className="shrink-0 rounded border border-purple-400/50 bg-purple-900/60 px-2 py-0.5 text-[11px] font-black text-purple-100">
                      LV {inspectData.level}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 rounded border border-amber-400/40 bg-black/40 px-2.5 py-1.5">
                    <img
                      src="/sprites/ui/power-bolt.png"
                      alt="Power"
                      className="h-5 w-5 object-contain pixelated"
                    />
                    <div>
                      <div className="text-[10px] font-black text-amber-200/80">TEAM POWER</div>
                      <div className="text-base font-black text-amber-300">
                        {formatNum(inspectData.teamPower)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">BEST WAVE</div>
                    <div className="text-sm font-black text-sky-300">
                      {formatNum(inspectData.bestWave)}
                    </div>
                  </div>
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">STORY</div>
                    <div className="text-sm font-black text-emerald-300">
                      {inspectData.storyProgress}/{inspectData.storyTotal}
                    </div>
                  </div>
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">RAID WINS</div>
                    <div className="text-sm font-black text-rose-300">
                      {formatNum(inspectData.raidWins)}
                    </div>
                  </div>
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">COLLECTION</div>
                    <div className="text-sm font-black text-amber-200">
                      {inspectData.collectionCount}/{inspectData.totalHeroes}
                    </div>
                  </div>
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">MYTHIC PITY</div>
                    <div className="text-sm font-black text-fuchsia-300">
                      {formatNum(inspectData.pityMythic)}
                    </div>
                  </div>
                  <div className="rounded border border-purple-500/30 bg-black/35 p-2">
                    <div className="text-[10px] font-black text-purple-300">LAST ONLINE</div>
                    <div
                      className={`text-sm font-black ${
                        formatLastOnline(inspectData.lastOnlineAt) === "Online"
                          ? "text-emerald-300"
                          : "text-slate-200"
                      }`}
                    >
                      {formatLastOnline(inspectData.lastOnlineAt)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pixel-panel space-y-2.5 p-3">
                <div className="flex items-center gap-2 border-b border-purple-500/30 pb-2 text-xs font-black text-amber-200">
                  <Users className="h-4 w-4" />
                  EQUIPPED TEAM ({inspectData.team.length}/4)
                </div>

                {inspectData.team.length === 0 ? (
                  <div className="py-10 text-center text-xs font-black text-slate-400">
                    No heroes equipped yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {inspectData.team.map((hero) => {
                      const rm = RARITY_META[hero.rarity] ?? RARITY_META.common;
                      const lb = Math.max(0, hero.stars - 1);
                      const isMaxLb = hero.stars >= MAX_HERO_STARS;
                      const slotLabel = SLOT_LABELS[hero.teamSlot] ?? `SLOT ${hero.teamSlot + 1}`;
                      return (
                        <div
                          key={hero.id}
                          className="rounded-md border-2 bg-black/45 p-2.5"
                          style={{ borderColor: rm.borderColor }}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded border-2 bg-black/50"
                              style={{ borderColor: rm.borderColor }}
                            >
                              {hero.sprite && (
                                <img
                                  src={hero.sprite}
                                  alt={hero.name}
                                  className="h-12 w-12 object-contain pixelated"
                                />
                              )}
                              <span className="absolute -top-1.5 left-1 rounded bg-slate-900 px-1 text-[9px] font-black text-amber-200">
                                {slotLabel}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-black text-white">
                                {hero.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black">
                                <span style={{ color: rm.color }}>
                                  {rm.label.toUpperCase()}
                                </span>
                                <span className="text-slate-300">Lv.{hero.level}</span>
                                <span className={isMaxLb ? "text-amber-300" : "text-sky-300"}>
                                  {isMaxLb ? "MAX LB" : `LB ${lb}/5`}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px] font-black text-amber-300">
                                PWR {formatNum(hero.power)}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                            {GEAR_SLOTS.map((slot) => {
                              const g = hero.gear.find((item) => item.slot === slot);
                              const gMeta = g ? RARITY_META[g.rarity] ?? RARITY_META.common : null;
                              return (
                                <div
                                  key={slot}
                                  className={`relative flex h-12 w-full items-center justify-center rounded border-2 bg-black/55 ${
                                    g ? "" : "border-dashed border-slate-600/70 opacity-60"
                                  }`}
                                  style={gMeta ? { borderColor: gMeta.borderColor } : undefined}
                                >
                                  <img
                                    src={g?.sprite ?? `/sprites/ui/slot-${slot}.png`}
                                    alt={g?.name ?? slot}
                                    className="h-8 w-8 object-contain pixelated"
                                  />
                                  {g && (
                                    <>
                                      <span
                                        className={`absolute left-0.5 top-0.5 rounded px-1 text-[9px] font-black leading-tight ${
                                          GRADE_STYLE[g.grade] ?? GRADE_STYLE.C
                                        }`}
                                      >
                                        {g.grade}
                                      </span>
                                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 text-[9px] font-black leading-tight text-amber-200">
                                        +{g.level}
                                      </span>
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setSortBy("power")}
              className={`pixel-btn gap-1.5 py-2 text-xs ${
                sortBy === "power" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <img
                src="/sprites/ui/power-bolt.png"
                alt="Power"
                className="h-4 w-4 object-contain pixelated"
              />
              TEAM POWER
            </button>
            <button
              type="button"
              onClick={() => setSortBy("wave")}
              className={`pixel-btn gap-1.5 py-2 text-xs ${
                sortBy === "wave" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <Swords className="h-4 w-4" />
              BEST WAVE
            </button>
            <button
              type="button"
              onClick={() => setSortBy("raid")}
              className={`pixel-btn gap-1.5 py-2 text-xs ${
                sortBy === "raid" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <Skull className="h-4 w-4" />
              RAID WINS
            </button>
            <button
              type="button"
              onClick={() => setSortBy("story")}
              className={`pixel-btn gap-1.5 py-2 text-xs ${
                sortBy === "story" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              STORY
            </button>
          </div>

          <div className="space-y-2">
            {sorted.map((entry, idx) => {
              const isMe = entry.id === currentPlayerId;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => void openInspect(entry)}
                  className={`pixel-panel flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:brightness-110 active:scale-[0.995] ${
                    isMe ? "ring-2 ring-amber-300" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {idx === 0 ? (
                      <img
                        src="/sprites/ui/rank-gold.png"
                        alt="#1"
                        className="h-9 w-9 object-contain pixelated"
                      />
                    ) : idx === 1 ? (
                      <img
                        src="/sprites/ui/rank-silver.png"
                        alt="#2"
                        className="h-9 w-9 object-contain pixelated"
                      />
                    ) : idx === 2 ? (
                      <img
                        src="/sprites/ui/rank-bronze.png"
                        alt="#3"
                        className="h-9 w-9 object-contain pixelated"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded border-2 border-amber-500/40 bg-black/50 text-xs font-black text-amber-200">
                        #{idx + 1}
                      </span>
                    )}
                    <div>
                      <div className="text-sm font-black text-white">
                        {entry.username} {isMe && <span className="text-amber-300">(YOU)</span>}
                      </div>
                      <div className="text-[11px] font-black text-purple-200">
                        LV {entry.level}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right font-black sm:gap-5">
                    <div className="hidden sm:block">
                      <div className="text-[10px] text-purple-300">STORY</div>
                      <div className="text-emerald-300">{entry.storyProgress ?? 0}</div>
                    </div>
                    <div className="hidden sm:block">
                      <div className="text-[10px] text-purple-300">RAIDS</div>
                      <div className="text-rose-300">{formatNum(entry.raidWins ?? 0)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-purple-300">WAVE</div>
                      <div className="text-sky-300">{entry.bestWave}</div>
                    </div>
                    <div className="min-w-[74px]">
                      <div className="text-[10px] text-purple-300">POWER</div>
                      <div className="text-amber-300">{formatNum(entry.teamPower)}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </ModalFrame>
  );
}
