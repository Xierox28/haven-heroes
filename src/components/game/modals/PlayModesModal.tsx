"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ELEMENT_META, GEAR_BY_ID, RARITY_META } from "@/lib/game-data";
import type { Player } from "@/types/game";
import { formatNum, rarityCardBorder } from "../format";
import {
  RAID_BOSSES,
  STORY_CHAPTERS,
  STORY_STAGE_COUNT,
  getStageLinearIndex,
  type PlayModeType,
  type RaidBossDef,
  type RaidDifficulty,
  type StoryStageDef,
} from "../modes-data";
import { ModalFrame } from "./ModalFrame";

interface PlayModesModalProps {
  player: Player;
  currentWave: number;
  activeMode: PlayModeType;
  autoRetryRaid: boolean;
  autoNextStory: boolean;
  onToggleAutoRetryRaid: () => void;
  onToggleAutoNextStory: () => void;
  onClose: () => void;
  onStartInfinite: () => void;
  onRestartInfinite: () => void;
  onStartStory: (stage: StoryStageDef) => void;
  onStartRaid: (boss: RaidBossDef, difficulty: RaidDifficulty) => void;
}

export function PlayModesModal({
  player,
  currentWave,
  activeMode,
  autoRetryRaid,
  autoNextStory,
  onToggleAutoRetryRaid,
  onToggleAutoNextStory,
  onClose,
  onStartInfinite,
  onRestartInfinite,
  onStartStory,
  onStartRaid,
}: PlayModesModalProps) {
  const [view, setView] = useState<"hub" | "story" | "raid">("hub");
  const [chapterIdx, setChapterIdx] = useState(0);
  const [selectedStageIdx, setSelectedStageIdx] = useState(0);
  const [raidIdx, setRaidIdx] = useState(0);
  const [raidDiff, setRaidDiff] = useState<RaidDifficulty>("normal");

  const storyProgress = player.storyProgress ?? 0;
  const raidWins = player.raidWins ?? 0;

  const chapter = STORY_CHAPTERS[chapterIdx] ?? STORY_CHAPTERS[0];
  const stage = chapter.stages[selectedStageIdx] ?? chapter.stages[0];
  const selectedLinearIdx = getStageLinearIndex(stage.id);
  const selectedStageLocked = selectedLinearIdx > storyProgress;
  const selectedStageCleared = selectedLinearIdx >= 0 && selectedLinearIdx < storyProgress;

  const chapterClearedCount = chapter.stages.filter((s) => {
    const li = getStageLinearIndex(s.id);
    return li >= 0 && li < storyProgress;
  }).length;

  const raid = RAID_BOSSES[raidIdx] ?? RAID_BOSSES[0];
  const diffInfo = raid.difficulties[raidDiff];

  const diffKeys: RaidDifficulty[] = ["normal", "hard", "abyss"];
  const shiftDiff = (dir: -1 | 1) => {
    const i = diffKeys.indexOf(raidDiff);
    const next = (i + dir + diffKeys.length) % diffKeys.length;
    setRaidDiff(diffKeys[next]);
  };

  return (
    <ModalFrame
      title={view === "hub" ? "PLAY MODES" : view === "story" ? "STORY MODE" : "RAID BOSS"}
      subtitle={
        view === "hub"
          ? `Active: ${activeMode.toUpperCase()} • Story ${storyProgress}/${STORY_STAGE_COUNT} • Raid Wins ${raidWins} • Power ${formatNum(player.teamPower)}`
          : view === "story"
          ? `Progress: ${storyProgress} / ${STORY_STAGE_COUNT} Stages Cleared`
          : `Raid Wins: ${raidWins} • Guaranteed Legend & Mythic Gear Drops`
      }
      onClose={onClose}
      maxWidth="max-w-5xl"
    >
      {view !== "hub" && (
        <button
          type="button"
          onClick={() => setView("hub")}
          className="pixel-btn pixel-btn-blue mb-3 gap-1 px-3 py-1 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> BACK TO MODES
        </button>
      )}

      {view === "hub" && (
        <div className="space-y-3">
          <div className="pixel-panel flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <span className="text-xs font-black tracking-wider text-emerald-300">
              WAVE {currentWave} — {activeMode.toUpperCase()} ACTIVE
            </span>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn pixel-btn-blue px-4 py-1 text-xs"
            >
              RETURN TO BATTLE
            </button>
          </div>

          <div className="pixel-panel grid grid-cols-1 items-center gap-3 p-3 sm:grid-cols-[250px_1fr_165px]">
            <img
              src="/sprites/ui/story-banner-wide.webp"
              alt="Story"
              className="h-24 w-full rounded border-2 border-black object-cover pixelated"
            />
            <div>
              <div className="pixel-title text-lg">
                CONTINUE STORY
              </div>
              <div className="mt-0.5 text-xs font-black text-emerald-300">
                {storyProgress} / {STORY_STAGE_COUNT} STAGES CLEARED
              </div>
              <div className="mt-1 text-[11px] font-bold text-purple-200/85">
                5 Chapters • Targeted Gear Drops • Guaranteed Boss Loot
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView("story")}
              className="pixel-btn pixel-btn-gold py-2.5 text-sm"
            >
              OPEN STORY
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="pixel-panel flex flex-col justify-between p-2.5 text-center">
              <div className="pixel-title text-xs text-sky-300">INFINITE</div>
              <img
                src="/sprites/ui/mode-infinite.png"
                alt="Infinite"
                className="my-2 h-24 w-full rounded border-2 border-black object-cover pixelated"
              />
              <div className="text-[10px] font-black text-emerald-300">
                BEST WAVE {player.bestWave}
              </div>
              <button
                type="button"
                onClick={() => {
                  onStartInfinite();
                  onClose();
                }}
                className="pixel-btn pixel-btn-blue mt-2 w-full py-1.5 text-[11px]"
              >
                PLAY
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestartInfinite();
                  onClose();
                }}
                className="pixel-btn pixel-btn-crimson mt-1.5 w-full py-1 text-[10px]"
              >
                RESTART W1
              </button>
            </div>

            <div className="pixel-panel flex flex-col justify-between p-2.5 text-center">
              <div className="pixel-title text-xs text-rose-300">RAIDS</div>
              <img
                src="/sprites/ui/mode-raids.png"
                alt="Raids"
                className="my-2 h-24 w-full rounded border-2 border-black object-cover pixelated"
              />
              <div className="text-[10px] font-black text-amber-300">
                {raidWins} {raidWins === 1 ? "WIN" : "WINS"} • MYTHIC GEAR
              </div>
              <button
                type="button"
                onClick={() => setView("raid")}
                className="pixel-btn pixel-btn-crimson mt-2 w-full py-1.5 text-[11px]"
              >
                BOSSES
              </button>
            </div>

            <div className="pixel-panel flex flex-col justify-between p-2.5 text-center opacity-75">
              <div className="text-xs font-black tracking-wider text-purple-200">BOSS RUSH</div>
              <img
                src="/sprites/ui/mode-bossrush.png"
                alt="Boss Rush"
                className="my-2 h-24 w-full rounded border-2 border-black object-cover pixelated grayscale-[35%]"
              />
              <div className="text-[10px] font-black text-slate-400">COMING SOON</div>
              <div className="mt-2 flex items-center justify-center gap-1 rounded border-2 border-purple-500/40 bg-black/60 py-1.5 text-[10px] font-black text-slate-400">
                <img src="/sprites/ui/icon-lock.png" alt="Locked" className="h-3.5 w-3.5 object-contain pixelated" /> LOCKED
              </div>
            </div>

            <div className="pixel-panel flex flex-col justify-between p-2.5 text-center opacity-75">
              <div className="text-xs font-black tracking-wider text-purple-200">CO-OP ARENA</div>
              <img
                src="/sprites/ui/mode-arena.png"
                alt="Co-op Arena"
                className="my-2 h-24 w-full rounded border-2 border-black object-cover pixelated grayscale-[35%]"
              />
              <div className="text-[10px] font-black text-slate-400">COMING SOON</div>
              <div className="mt-2 flex items-center justify-center gap-1 rounded border-2 border-purple-500/40 bg-black/60 py-1.5 text-[10px] font-black text-slate-400">
                <img src="/sprites/ui/icon-lock.png" alt="Locked" className="h-3.5 w-3.5 object-contain pixelated" /> LOCKED
              </div>
            </div>
          </div>
        </div>
      )}

      {view === "story" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STORY_CHAPTERS.map((c, idx) => {
              const clearedInChap = c.stages.filter((s) => {
                const li = getStageLinearIndex(s.id);
                return li >= 0 && li < storyProgress;
              }).length;
              return (
                <button
                  key={c.index}
                  type="button"
                  onClick={() => {
                    setChapterIdx(idx);
                    setSelectedStageIdx(0);
                  }}
                  className={`overflow-hidden rounded border-2 text-left transition ${
                    idx === chapterIdx
                      ? "border-amber-300 ring-2 ring-amber-400/50"
                      : "border-purple-500/40 opacity-85 hover:opacity-100"
                  }`}
                >
                  <img src={c.bgSprite} alt={c.name} className="h-12 w-full object-cover" />
                  <div className="bg-[#120d24] px-2 py-1">
                    <div className="flex items-center justify-between text-[9px] font-black">
                      <span className="text-amber-300">CH {c.index}</span>
                      <span className="text-emerald-300">{clearedInChap}/5</span>
                    </div>
                    <div className="truncate text-[10px] font-black text-white">{c.name}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="relative overflow-hidden rounded-md border-2 border-amber-400/65 px-4 py-3">
            <img
              src={chapter.bgSprite}
              alt={chapter.name}
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d0919]/85 via-[#0d0919]/40 to-[#0d0919]/75" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="pixel-title text-lg">
                  CHAPTER {chapter.index}: {chapter.name}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-black text-amber-200">
                  <img
                    src={`/sprites/ui/elem-${chapter.element}.png`}
                    alt={chapter.element}
                    className="h-4 w-4 object-contain pixelated"
                  />
                  {ELEMENT_META[chapter.element].label} Element
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="pixel-panel px-2.5 py-1 text-[11px] font-black text-emerald-300">
                  {chapterClearedCount}/5 CLEARED
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {chapter.stages.map((s, si) => {
              const li = getStageLinearIndex(s.id);
              const isCleared = li >= 0 && li < storyProgress;
              const isLocked = li > storyProgress;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStageIdx(si)}
                  className={`relative rounded-md border-2 p-2 text-left transition ${
                    si === selectedStageIdx
                      ? "border-amber-300 bg-[#2d1f4e] ring-2 ring-amber-400/50"
                      : isLocked
                      ? "border-slate-700 bg-[#0d0a18] opacity-65"
                      : "border-purple-500/45 bg-[#120d22] hover:border-purple-300"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-black">
                    <span className={isLocked ? "text-slate-400" : "text-amber-300"}>{s.code}</span>
                    {isLocked ? (
                      <img src="/sprites/ui/icon-lock.png" alt="Locked" className="h-3.5 w-3.5 object-contain pixelated" />
                    ) : (
                      <span
                        className={
                          s.tag === "BOSS"
                            ? "text-rose-400"
                            : s.tag === "ELITE"
                            ? "text-fuchsia-300"
                            : "text-slate-400"
                        }
                      >
                        {s.tag}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11px] font-black text-white">{s.name}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[9px] font-bold text-slate-300">W{s.waveNumber}</span>
                    {isCleared && (
                      <span className="flex items-center gap-0.5">
                        <img src="/sprites/ui/star-gold.png" alt="" className="h-3 w-3 object-contain pixelated" />
                        <img src="/sprites/ui/star-gold.png" alt="" className="h-3 w-3 object-contain pixelated" />
                        <img src="/sprites/ui/star-gold.png" alt="" className="h-3 w-3 object-contain pixelated" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pixel-panel grid grid-cols-1 items-center gap-3 p-3 sm:grid-cols-[1fr_auto_170px]">
            <div>
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <span>{stage.code} {stage.name} ({stage.tag})</span>
                {selectedStageCleared && (
                  <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] text-white">
                    CLEARED
                  </span>
                )}
                {selectedStageLocked && (
                  <span className="rounded bg-rose-700 px-1.5 py-0.5 text-[9px] text-white">
                    LOCKED
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-3 text-xs font-bold">
                <span className="text-slate-300">
                  REC PWR: <span className="text-amber-300">{formatNum(stage.recPower)}</span>
                </span>
                <span
                  className={
                    player.teamPower >= stage.recPower ? "text-emerald-300" : "text-rose-400"
                  }
                >
                  YOURS: {formatNum(player.teamPower)}
                </span>
                <span className="text-sky-300">+{formatNum(stage.rewardGems)} GEMS</span>
                <span className="text-amber-200">+{formatNum(stage.rewardSeeds)} SEEDS</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {chapter.lootGearIds.slice(0, 4).map((gid) => {
                const g = GEAR_BY_ID[gid];
                return (
                  <div
                    key={gid}
                    title={g ? `${g.name} (${RARITY_META[g.rarity].label})` : gid}
                    className={`flex h-12 w-12 items-center justify-center rounded p-1 ${
                      g ? rarityCardBorder(g.rarity) : "border border-slate-700 bg-black/40"
                    }`}
                  >
                    <img
                      src={`/sprites/gear/${gid}.png`}
                      alt={gid}
                      className="h-9 w-9 object-contain pixelated"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleAutoNextStory}
                className={`pixel-btn py-1.5 text-xs ${
                  autoNextStory ? "pixel-btn-green" : "pixel-btn-blue"
                }`}
              >
                AUTO NEXT: {autoNextStory ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                disabled={selectedStageLocked}
                onClick={() => {
                  onStartStory(stage);
                  onClose();
                }}
                className={`pixel-btn gap-1.5 py-2.5 text-sm ${
                  selectedStageLocked ? "pixel-btn-blue" : "pixel-btn-gold"
                }`}
              >
                {selectedStageLocked ? (
                  <>
                    <img src="/sprites/ui/icon-lock.png" alt="" className="h-4 w-4 object-contain pixelated" />
                    LOCKED
                  </>
                ) : (
                  "PLAY STAGE"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {view === "raid" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {RAID_BOSSES.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setRaidIdx(i)}
                  className={`pixel-btn px-4 py-1.5 text-xs ${
                    i === raidIdx ? "pixel-btn-crimson" : "pixel-btn-blue opacity-75"
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
            <span className="pixel-panel px-3 py-1 text-xs font-black text-amber-300">
              RAID WINS: {raidWins}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-[260px_1fr]">
            <div className="pixel-panel relative flex flex-col items-center justify-center overflow-hidden p-4">
              <img
                src={raid.bgSprite}
                alt={raid.name}
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <img
                src={raid.sprite}
                alt={raid.name}
                className="relative z-10 h-44 w-44 object-contain pixelated animate-float"
              />
              <div className="relative z-10 mt-2 text-center">
                <div className="pixel-title text-base text-rose-300">{raid.name}</div>
                <div className="text-[11px] font-bold text-purple-200">{raid.title}</div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3">
              <div className="pixel-panel p-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shiftDiff(-1)}
                    className="pixel-btn pixel-btn-crimson p-1.5"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="text-center">
                    <div className="text-[10px] font-black text-purple-300">DIFFICULTY</div>
                    <div className="pixel-title text-xl">
                      {diffInfo.label}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => shiftDiff(1)}
                    className="pixel-btn pixel-btn-crimson p-1.5"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 space-y-1.5 text-xs font-bold">
                  <div className="flex justify-between">
                    <span className="text-slate-400">BOSS LV</span>
                    <span className="text-white">{diffInfo.bossLv}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">REC. POWER</span>
                    <span
                      className={
                        player.teamPower >= diffInfo.recPower ? "text-emerald-300" : "text-rose-400"
                      }
                    >
                      {formatNum(diffInfo.recPower)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">GEMS REWARD</span>
                    <span className="text-sky-300">+{formatNum(diffInfo.rewardGems)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">EVENT CRYSTALS</span>
                    <span className="text-pink-300">+{diffInfo.rewardCrystals}</span>
                  </div>
                  <div className="pt-1 text-[11px] font-black text-amber-300">
                    GEAR ODDS: {diffInfo.oddsLabel}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  {raid.dropGearIds.map((gid) => {
                    const g = GEAR_BY_ID[gid];
                    return (
                      <div
                        key={gid}
                        title={g?.name ?? gid}
                        className={`flex h-12 w-12 items-center justify-center rounded p-1 ${
                          g ? rarityCardBorder(g.rarity) : "border border-slate-700"
                        }`}
                      >
                        <img
                          src={`/sprites/gear/${gid}.png`}
                          alt={gid}
                          className="h-9 w-9 object-contain pixelated"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-[1fr_195px] gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onStartRaid(raid, raidDiff);
                    onClose();
                  }}
                  className="pixel-btn pixel-btn-gold w-full py-3 text-sm"
                >
                  PLAY SOLO RAID
                </button>
                <button
                  type="button"
                  onClick={onToggleAutoRetryRaid}
                  className={`pixel-btn w-full py-3 text-xs ${
                    autoRetryRaid ? "pixel-btn-green" : "pixel-btn-blue"
                  }`}
                >
                  AUTO RETRY: {autoRetryRaid ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
