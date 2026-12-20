"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, RotateCcw, Sparkles, Swords } from "lucide-react";
import { FALLBACK_SPRITE, RARITY_META } from "@/lib/game-data";
import type {
  BattleSpeed,
  GameStatePayload,
  IdlePreview,
  Player,
  PlayerGear,
} from "@/types/game";
import {
  BattleCanvas,
  type BattleModeConfig,
  type BossTelemetry,
  type PartyTelemetry,
  type UltCutInEvent,
} from "./BattleCanvas";
import { LeftSidebar } from "./LeftSidebar";
import { PartyBar } from "./PartyBar";
import { RightSidebar } from "./RightSidebar";
import { TopHud, type GameModalType } from "./TopHud";
import { UnitStatsPanel } from "./UnitStatsPanel";
import { formatNum, rarityCardBorder } from "./format";
import { AuthModal } from "./modals/AuthModal";
import { EventShopModal } from "./modals/EventShopModal";
import { GearModal } from "./modals/GearModal";
import { HeroesModal } from "./modals/HeroesModal";
import { LeaderboardModal } from "./modals/LeaderboardModal";
import { PlayModesModal } from "./modals/PlayModesModal";
import { RedeemModal } from "./modals/RedeemModal";
import { SettingsModal, type ComfortSettings, type DisplayMode } from "./modals/SettingsModal";
import { SummonModal } from "./modals/SummonModal";
import {
  getChapterForStage,
  getStageByLinearIndex,
  getStageLinearIndex,
  type PlayModeType,
  type RaidBossDef,
  type RaidDifficulty,
  type StoryStageDef,
} from "@/lib/modes-data";

interface RaidLootSummary {
  bossName: string;
  difficultyLabel: string;
  rewards: { gems?: number; seeds?: number; crystals?: number; ore?: number };
  droppedGears: PlayerGear[];
}

export function GameShell() {
  const [state, setState] = useState<GameStatePayload | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeModal, setActiveModal] = useState<GameModalType>(null);
  const [activeMode, setActiveMode] = useState<PlayModeType>("infinite");
  const [activeStoryStage, setActiveStoryStage] = useState<StoryStageDef | null>(null);
  const [activeRaid, setActiveRaid] = useState<{
    boss: RaidBossDef;
    difficulty: RaidDifficulty;
  } | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [speed, setSpeed] = useState<BattleSpeed>(1);
  const [paused, setPaused] = useState(false);
  const [autoUlt, setAutoUlt] = useState(true);
  const [autoRetryRaid, setAutoRetryRaid] = useState(true);
  const [autoNextStory, setAutoNextStory] = useState(true);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("auto");
  const [detectedMode, setDetectedMode] = useState<"pc" | "ipad" | "mobile">("pc");
  const [comfort, setComfort] = useState<ComfortSettings>({
    hideFx: false,
    reduceShake: false,
    hideRaidLootPopup: false,
    hideDmgNumbers: false,
    reduceFlash: false,
  });
  const [qolLoaded, setQolLoaded] = useState(false);
  const [telemetry, setTelemetry] = useState<PartyTelemetry[]>([]);
  const [bossTelemetry, setBossTelemetry] = useState<BossTelemetry>({
    active: false,
    name: "",
    hp: 0,
    maxHp: 1,
    timeLeft: null,
    isRaid: false,
  });
  const [ultCutIn, setUltCutIn] = useState<UltCutInEvent | null>(null);
  const [bannerText, setBannerText] = useState<{ text: string; tone: "gold" | "crimson" } | null>(null);
  const [raidLoot, setRaidLoot] = useState<RaidLootSummary | null>(null);
  const [idlePopup, setIdlePopup] = useState<IdlePreview | null>(null);
  const [idleClaiming, setIdleClaiming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const ultTriggerRef = useRef<((slot: number) => void) | null>(null);
  const resetStatsRef = useRef<(() => void) | null>(null);
  const waveClaimingRef = useRef(false);
  const idleShownRef = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("haven_qol_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          speed?: BattleSpeed;
          autoUlt?: boolean;
          autoRetryRaid?: boolean;
          autoNextStory?: boolean;
        };
        if (parsed.speed === 1 || parsed.speed === 2 || parsed.speed === 3) {
          setSpeed(parsed.speed);
        }
        if (typeof parsed.autoUlt === "boolean") setAutoUlt(parsed.autoUlt);
        if (typeof parsed.autoRetryRaid === "boolean") setAutoRetryRaid(parsed.autoRetryRaid);
        if (typeof parsed.autoNextStory === "boolean") setAutoNextStory(parsed.autoNextStory);
        const dm = (parsed as { displayMode?: DisplayMode }).displayMode;
        if (dm === "auto" || dm === "pc" || dm === "ipad" || dm === "mobile") {
          setDisplayMode(dm);
        }
        const savedComfort = (parsed as { comfort?: Partial<ComfortSettings> }).comfort;
        if (savedComfort && typeof savedComfort === "object") {
          setComfort((prev) => ({ ...prev, ...savedComfort }));
        } else if (typeof (parsed as { hideFx?: boolean }).hideFx === "boolean") {
          setComfort((prev) => ({ ...prev, hideFx: Boolean((parsed as { hideFx?: boolean }).hideFx) }));
        }
      }
    } catch {}
    setQolLoaded(true);
  }, []);

  useEffect(() => {
    const updateDetected = () => {
      const w = window.innerWidth;
      if (w < 820) setDetectedMode("mobile");
      else if (w < 1280) setDetectedMode("ipad");
      else setDetectedMode("pc");
    };
    updateDetected();
    window.addEventListener("resize", updateDetected);
    return () => window.removeEventListener("resize", updateDetected);
  }, []);

  useEffect(() => {
    if (!qolLoaded) return;
    try {
      localStorage.setItem(
        "haven_qol_v1",
        JSON.stringify({ speed, autoUlt, autoRetryRaid, autoNextStory, displayMode, comfort })
      );
    } catch {}
  }, [qolLoaded, speed, autoUlt, autoRetryRaid, autoNextStory, displayMode, comfort]);

  useEffect(() => {
    if (state && speed === 3 && !state.player.speed3xUnlocked) {
      setSpeed(2);
    }
  }, [state, speed]);

  useEffect(() => {
    if (!raidLoot || !autoRetryRaid || !activeRaid) return;
    const t = setTimeout(() => {
      setRaidLoot(null);
      setRunNonce((n) => n + 1);
    }, 2000);
    return () => clearTimeout(t);
  }, [raidLoot, autoRetryRaid, activeRaid]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const flashBanner = useCallback((text: string, tone: "gold" | "crimson" = "gold") => {
    setBannerText({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!bannerText) return;
    const t = setTimeout(() => setBannerText(null), 1300);
    return () => clearTimeout(t);
  }, [bannerText]);

  useEffect(() => {
    if (!ultCutIn) return;
    const t = setTimeout(() => setUltCutIn(null), 760);
    return () => clearTimeout(t);
  }, [ultCutIn]);

  const loadGameState = useCallback(async () => {
    try {
      const res = await fetch("/api/game/state", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setState(null);
        setAuthChecked(true);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as GameStatePayload;
      setState(data);
      setAuthenticated(true);
      setAuthChecked(true);
      if (!idleShownRef.current && data.idle && data.idle.minutes >= 1) {
        idleShownRef.current = true;
        setIdlePopup(data.idle);
      }
    } catch {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void loadGameState();
  }, [loadGameState]);

  useEffect(() => {
    if (!authenticated) return;
    const poll = setInterval(() => {
      void loadGameState();
    }, 25000);
    return () => clearInterval(poll);
  }, [authenticated, loadGameState]);

  const handleClaimIdle = async () => {
    if (idleClaiming) return;
    setIdleClaiming(true);
    try {
      const res = await fetch("/api/game/idle", { method: "POST" });
      const data = (await res.json()) as {
        player?: Player;
        rewards?: { gems: number; seeds: number };
      };
      if (res.ok && data.player) {
        setState((prev) => (prev ? { ...prev, player: data.player! } : prev));
        showToast(
          `Claimed +${formatNum(data.rewards?.gems ?? 0)} Gems & +${formatNum(data.rewards?.seeds ?? 0)} Seeds!`
        );
      }
      setIdlePopup(null);
    } catch {
      setIdlePopup(null);
    } finally {
      setIdleClaiming(false);
    }
  };

  const handleRaidTimeout = useCallback(async () => {
    if (!activeRaid || waveClaimingRef.current) return;
    waveClaimingRef.current = true;
    const diff = activeRaid.boss.difficulties[activeRaid.difficulty];
    try {
      await fetch("/api/game/wave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wave: diff.bossLv,
          cleared: true,
          mode: "raid",
          raidId: activeRaid.boss.id,
          difficulty: activeRaid.difficulty,
          success: false,
        }),
      });
    } finally {
      waveClaimingRef.current = false;
      if (autoRetryRaid) {
        flashBanner("TIME UP — AUTO RETRYING!", "crimson");
        showToast("Auto-Retry Raid: restarting boss...");
        setRunNonce((n) => n + 1);
      } else {
        flashBanner("RAID FAILED — TIME UP!", "crimson");
        showToast("Raid timed out! Returning to Infinite Mode.");
        setActiveMode("infinite");
        setActiveRaid(null);
        setRunNonce((n) => n + 1);
      }
    }
  }, [activeRaid, autoRetryRaid, flashBanner, showToast]);

  const handleWaveClear = useCallback(
    async (clearedWave: number) => {
      if (waveClaimingRef.current) return;
      waveClaimingRef.current = true;
      try {
        const body: Record<string, unknown> = {
          wave: clearedWave,
          cleared: true,
          mode: activeMode,
        };
        if (state?.player?.id) {
          try {
            const raw = localStorage.getItem(`haven_auto_salvage_${state.player.id}`);
            if (raw) {
              const map = JSON.parse(raw) as Record<string, boolean>;
              body.autoSalvageRarities = Object.entries(map)
                .filter(([, on]) => Boolean(on))
                .map(([r]) => r);
            }
          } catch {}
        }
        if (activeMode === "story" && activeStoryStage) {
          body.stageId = activeStoryStage.id;
        } else if (activeMode === "raid" && activeRaid) {
          body.raidId = activeRaid.boss.id;
          body.difficulty = activeRaid.difficulty;
          body.success = true;
        }

        const res = await fetch("/api/game/wave", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          player?: Player;
          rewards?: { gems?: number; seeds?: number; crystals?: number; ore?: number };
          autoSalvagedCount?: number;
          droppedGear?: PlayerGear | null;
          droppedGears?: PlayerGear[];
        };

        if ((data.autoSalvagedCount ?? 0) > 0) {
          showToast(
            `Auto-Salvaged ${data.autoSalvagedCount} gear -> +${formatNum(data.rewards?.ore ?? 0)} ORE!`
          );
        }

        const drops =
          data.droppedGears && data.droppedGears.length > 0
            ? data.droppedGears
            : data.droppedGear
              ? [data.droppedGear]
              : [];

        if (data.player) {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  player: data.player!,
                  gear: drops.length > 0 ? [...drops, ...prev.gear] : prev.gear,
                }
              : prev
          );
        }

        if (activeMode === "raid" && activeRaid) {
          flashBanner("RAID CLEARED!", "gold");
          if (comfort.hideRaidLootPopup) {
            const dropSummary =
              drops.length > 0
                ? ` • ${drops.length} Gear`
                : (data.autoSalvagedCount ?? 0) > 0
                ? ` • Auto-Salvaged ${data.autoSalvagedCount}`
                : "";
            showToast(
              `Raid cleared! +${formatNum(data.rewards?.gems ?? 0)} Gems, +${data.rewards?.crystals ?? 0} Crystals${dropSummary}`
            );
            if (autoRetryRaid) {
              setRunNonce((n) => n + 1);
            }
          } else {
            setRaidLoot({
              bossName: activeRaid.boss.name,
              difficultyLabel: activeRaid.boss.difficulties[activeRaid.difficulty].label,
              rewards: data.rewards ?? {},
              droppedGears: drops,
            });
          }
        } else if (activeMode === "story" && activeStoryStage) {
          flashBanner(`STAGE ${activeStoryStage.code} CLEARED!`, "gold");
          const dropNote =
            drops.length > 0
              ? ` + [${drops[0].rarity.toUpperCase()}] ${drops[0].name ?? drops[0].gearId}`
              : "";
          showToast(
            `Cleared ${activeStoryStage.code}! +${formatNum(data.rewards?.gems ?? 0)} Gems${dropNote}`
          );
          if (autoNextStory) {
            const idx = getStageLinearIndex(activeStoryStage.id);
            const next = idx >= 0 ? getStageByLinearIndex(idx + 1) : undefined;
            if (next) {
              setActiveStoryStage(next);
              setRunNonce((n) => n + 1);
            } else {
              showToast("All Story Chapters cleared! Returning to Infinite Mode.");
              setActiveMode("infinite");
              setActiveStoryStage(null);
              setRunNonce((n) => n + 1);
            }
          } else {
            setRunNonce((n) => n + 1);
          }
        } else {
          flashBanner(`WAVE ${clearedWave} CLEARED!`, "gold");
          if (drops.length > 0) {
            showToast(
              `Dropped [${drops[0].rarity.toUpperCase()}] ${drops[0].name ?? drops[0].gearId}!`
            );
          }
        }
      } finally {
        waveClaimingRef.current = false;
      }
    },
    [
      activeMode,
      activeRaid,
      activeStoryStage,
      autoNextStory,
      autoRetryRaid,
      comfort.hideRaidLootPopup,
      flashBanner,
      showToast,
      state?.player?.id,
    ]
  );

  const handleRestartInfinite = useCallback(async () => {
    try {
      const res = await fetch("/api/game/wave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wave: 1, setWave: true }),
      });
      const data = (await res.json()) as { player?: Player };
      if (res.ok && data.player) {
        setState((prev) => (prev ? { ...prev, player: data.player! } : prev));
      } else {
        setState((prev) =>
          prev ? { ...prev, player: { ...prev.player, currentWave: 1 } } : prev
        );
      }
    } catch {
      setState((prev) =>
        prev ? { ...prev, player: { ...prev.player, currentWave: 1 } } : prev
      );
    } finally {
      setActiveMode("infinite");
      setActiveStoryStage(null);
      setActiveRaid(null);
      setRunNonce((n) => n + 1);
      flashBanner("RESTARTED AT WAVE 1!", "gold");
      showToast("Infinite reset to Wave 1 (Best Wave kept!)");
    }
  }, [flashBanner, showToast]);

  const handleCycleSpeed = () => {
    if (!state) return;
    if (speed === 1) {
      setSpeed(2);
    } else if (speed === 2) {
      if (state.player.speed3xUnlocked) {
        setSpeed(3);
      } else {
        setActiveModal("shop");
        showToast("Unlock 3x Speed permanently in the Event Crystal Shop!");
      }
    } else {
      setSpeed(1);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setState(null);
    setActiveModal(null);
    idleShownRef.current = false;
  };

  const battleConfig: BattleModeConfig = useMemo(() => {
    const baseWave = state?.player.currentWave ?? 1;
    if (activeMode === "story" && activeStoryStage) {
      const ch = getChapterForStage(activeStoryStage.id);
      return {
        mode: "story",
        runKey: `story-${activeStoryStage.id}-${runNonce}`,
        wave: activeStoryStage.waveNumber,
        bgSprite: ch?.bgSprite,
        forceBoss: activeStoryStage.tag === "BOSS",
        bossName: activeStoryStage.tag === "BOSS" ? activeStoryStage.name : undefined,
        bossElement: ch?.element,
      };
    }
    if (activeMode === "raid" && activeRaid) {
      const diff = activeRaid.boss.difficulties[activeRaid.difficulty];
      return {
        mode: "raid",
        runKey: `raid-${activeRaid.boss.id}-${activeRaid.difficulty}-${runNonce}`,
        wave: diff.bossLv,
        bgSprite: activeRaid.boss.bgSprite,
        forceBoss: true,
        bossName: `${activeRaid.boss.name} (${diff.label})`,
        bossSprite: activeRaid.boss.sprite,
        bossElement: activeRaid.boss.element,
        raidTimeLimit: 60,
      };
    }
    return {
      mode: "infinite",
      runKey: `inf-${runNonce}`,
      wave: baseWave,
    };
  }, [activeMode, activeRaid, activeStoryStage, runNonce, state?.player.currentWave]);

  const modeLabel =
    activeMode === "story" && activeStoryStage
      ? `STORY ${activeStoryStage.code}`
      : activeMode === "raid" && activeRaid
        ? `RAID ${activeRaid.boss.difficulties[activeRaid.difficulty].label}`
        : "INFINITE";

  if (!authChecked) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0d0b14] text-amber-300">
        <img
          src="/sprites/zero-two-haven.png"
          alt="Loading"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_SPRITE;
          }}
          className="h-20 w-20 object-contain pixelated animate-float"
        />
        <div className="mt-3 text-sm font-black tracking-widest">LOADING HAVEN HEROES...</div>
      </div>
    );
  }

  if (!authenticated || !state) {
    return <AuthModal onSuccess={() => void loadGameState()} />;
  }

  const partyHeroes = state.heroes.filter(
    (h) => h.partySlot !== null && h.partySlot >= 0 && h.partySlot < 4
  );

  const effectiveDevice = displayMode === "auto" ? detectedMode : displayMode;

  return (
    <main className={`haven-ui-scale-${effectiveDevice} relative h-screen w-screen overflow-hidden bg-[#0d0b14] select-none`}>
      <BattleCanvas
        config={battleConfig}
        speed={speed}
        paused={paused || raidLoot !== null}
        autoUlt={autoUlt}
        partyHeroes={partyHeroes}
        gear={state.gear}
        customHeroes={state.customHeroes}
        onWaveClear={handleWaveClear}
        onRaidTimeout={handleRaidTimeout}
        onTelemetry={setTelemetry}
        onBossTelemetry={setBossTelemetry}
        onUltCast={setUltCutIn}
        ultTriggerRef={ultTriggerRef}
        resetStatsRef={resetStatsRef}
        hideFx={comfort.hideFx}
        reduceShake={comfort.reduceShake}
        hideDmgNumbers={comfort.hideDmgNumbers}
        reduceFlash={comfort.reduceFlash}
      />

      <UnitStatsPanel
        partyHeroes={partyHeroes}
        customHeroes={state.customHeroes}
        telemetry={telemetry}
        onReset={() => resetStatsRef.current?.()}
      />

      <TopHud
        player={state.player}
        wave={battleConfig.wave}
        modeLabel={modeLabel}
        modeTone={activeMode}
        bossTelemetry={bossTelemetry}
        speed={speed}
        paused={paused}
        autoUlt={autoUlt}
        autoRetryRaid={autoRetryRaid}
        autoNextStory={autoNextStory}
        onlineCount={state.onlineCount}
        serverEvent={state.serverEvent}
        announcements={state.announcements}
        onTogglePause={() => setPaused((p) => !p)}
        onCycleSpeed={handleCycleSpeed}
        onToggleAuto={() => setAutoUlt((a) => !a)}
        onToggleAutoRetryRaid={() => setAutoRetryRaid((v) => !v)}
        onToggleAutoNextStory={() => setAutoNextStory((v) => !v)}
        onRestartInfinite={() => void handleRestartInfinite()}
        onOpenModal={setActiveModal}
        onLogout={() => void handleLogout()}
      />

      <LeftSidebar
        activeModal={activeModal}
        heroCount={state.heroes.length}
        gearCount={state.gear.length}
        onSelect={setActiveModal}
      />

      <RightSidebar
        banner={state.banner}
        customHeroes={state.customHeroes}
        serverEvent={state.serverEvent}
        onOpenModal={setActiveModal}
      />

      <PartyBar
        partyHeroes={partyHeroes}
        gear={state.gear}
        customHeroes={state.customHeroes}
        teamPower={state.player.teamPower}
        telemetry={telemetry}
        onSlotClick={(slot, hasHero, ultReady) => {
          if (hasHero && ultReady && ultTriggerRef.current) {
            ultTriggerRef.current(slot);
          } else {
            setActiveModal("heroes");
          }
        }}
      />

      {ultCutIn && (
        <div
          key={ultCutIn.id}
          className="pointer-events-none fixed left-24 top-1/2 z-30 -translate-y-1/2 animate-ult-cutin"
        >
          <div
            className="flex items-center gap-3 rounded-lg border-2 border-amber-300 bg-gradient-to-r from-[#140a29]/95 via-[#2e1047]/95 to-transparent py-2 pl-2 pr-8 shadow-[0_0_28px_rgba(250,204,21,0.5)]"
            style={{ borderColor: ultCutIn.auraColor }}
          >
            <img
              src={`/sprites/anim/${ultCutIn.heroId}-ult.png`}
              alt={ultCutIn.heroName}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith(FALLBACK_SPRITE)) {
                  e.currentTarget.src = ultCutIn.sprite || FALLBACK_SPRITE;
                }
              }}
              className="h-20 w-20 object-contain pixelated drop-shadow-[0_0_12px_rgba(255,255,255,0.65)]"
            />
            <div>
              <div
                className="text-[11px] font-black uppercase tracking-widest"
                style={{ color: RARITY_META[ultCutIn.rarity].color }}
              >
                {ultCutIn.heroName}
              </div>
              <div className="pixel-title text-xl leading-tight">
                {ultCutIn.skillName}!
              </div>
            </div>
          </div>
        </div>
      )}

      {bannerText && (
        <div
          key={bannerText.text + runNonce}
          className="pointer-events-none fixed inset-x-0 top-[34%] z-30 flex justify-center animate-banner-pop"
        >
          <div
            className={`pixel-panel px-8 py-2.5 text-center ${
              bannerText.tone === "crimson" ? "border-rose-400 bg-rose-950/90" : ""
            }`}
          >
            <span
              className={`pixel-title text-2xl ${
                bannerText.tone === "crimson" ? "!text-rose-300" : ""
              }`}
            >
              {bannerText.text}
            </span>
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-28 z-50 -translate-x-1/2 rounded-md border-2 border-amber-300 bg-[#1c1333]/95 px-4 py-1.5 text-xs font-black text-amber-200 shadow-xl">
          {toast}
        </div>
      )}

      {raidLoot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="pixel-panel w-full max-w-lg p-5 text-center">
            <div className="pixel-title text-2xl">RAID VICTORY!</div>
            <div className="mt-1 text-xs font-black text-amber-200 uppercase">
              {raidLoot.bossName} • {raidLoot.difficultyLabel}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs font-black">
              {(raidLoot.rewards.gems ?? 0) > 0 && (
                <span className="flex items-center gap-1 rounded bg-black/50 px-2.5 py-1 text-sky-300">
                  <img src="/sprites/ui/gem-blue.png" alt="Gems" className="h-4 w-4 pixelated" />
                  +{formatNum(raidLoot.rewards.gems ?? 0)}
                </span>
              )}
              {(raidLoot.rewards.crystals ?? 0) > 0 && (
                <span className="flex items-center gap-1 rounded bg-black/50 px-2.5 py-1 text-pink-300">
                  <img src="/sprites/ui/crystal-pink.png" alt="Crystals" className="h-4 w-4 pixelated" />
                  +{formatNum(raidLoot.rewards.crystals ?? 0)}
                </span>
              )}
              {(raidLoot.rewards.ore ?? 0) > 0 && (
                <span className="flex items-center gap-1 rounded bg-black/50 px-2.5 py-1 text-cyan-300">
                  +{formatNum(raidLoot.rewards.ore ?? 0)} ORE
                </span>
              )}
            </div>

            <div className="mt-4">
              <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-purple-200">
                Boss Gear Drops
              </div>
              {raidLoot.droppedGears.length === 0 ? (
                <div className="text-xs text-slate-400">No gear dropped this run.</div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {raidLoot.droppedGears.map((g) => (
                    <div
                      key={g.id}
                      className={`flex items-center gap-2 rounded-md p-2 text-left ${rarityCardBorder(g.rarity)}`}
                    >
                      <img
                        src={`/sprites/gear/${g.gearId}.png`}
                        alt={g.name ?? g.gearId}
                        onError={(e) => {
                          e.currentTarget.src = "/sprites/ui/bag.png";
                        }}
                        className="h-11 w-11 shrink-0 object-contain pixelated"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">
                          {g.name ?? g.gearId}
                        </div>
                        <div
                          className="text-[10px] font-black uppercase"
                          style={{ color: RARITY_META[g.rarity].color }}
                        >
                          {RARITY_META[g.rarity].label} • {g.slot}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRaidLoot(null);
                  setRunNonce((n) => n + 1);
                }}
                className="pixel-btn pixel-btn-gold gap-1.5 px-4 py-2 text-xs"
              >
                <RotateCcw className="h-4 w-4" /> FIGHT AGAIN
              </button>
              <button
                type="button"
                onClick={() => {
                  setRaidLoot(null);
                  setActiveMode("infinite");
                  setActiveRaid(null);
                  setRunNonce((n) => n + 1);
                }}
                className="pixel-btn pixel-btn-blue gap-1.5 px-4 py-2 text-xs"
              >
                <Swords className="h-4 w-4" /> INFINITE MODE
              </button>
            </div>
          </div>
        </div>
      )}

      {idlePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="pixel-panel w-full max-w-md p-5 text-center">
            <div className="pixel-title text-2xl">WELCOME BACK!</div>
            <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-bold text-purple-200">
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              Your Haven squad farmed for {idlePopup.minutes} min while away!
            </div>

            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="flex items-center gap-2 rounded-md border border-sky-400/50 bg-black/45 px-4 py-2 text-base font-black text-sky-300">
                <img src="/sprites/ui/gem-blue.png" alt="Gems" className="h-6 w-6 pixelated" />
                +{formatNum(idlePopup.gems)}
              </div>
              <div className="flex items-center gap-2 rounded-md border border-amber-400/50 bg-black/45 px-4 py-2 text-base font-black text-amber-300">
                <img src="/sprites/ui/seed-gold.png" alt="Seeds" className="h-6 w-6 pixelated" />
                +{formatNum(idlePopup.seeds)}
              </div>
            </div>

            <button
              type="button"
              disabled={idleClaiming}
              onClick={() => void handleClaimIdle()}
              className="pixel-btn pixel-btn-green mt-5 w-full gap-2 py-2.5 text-sm"
            >
              <Sparkles className="h-4 w-4" />
              {idleClaiming ? "CLAIMING..." : "CLAIM OFFLINE REWARDS"}
            </button>
          </div>
        </div>
      )}

      {activeModal === "play" && (
        <PlayModesModal
          player={state.player}
          currentWave={battleConfig.wave}
          activeMode={activeMode}
          autoRetryRaid={autoRetryRaid}
          autoNextStory={autoNextStory}
          onToggleAutoRetryRaid={() => setAutoRetryRaid((v) => !v)}
          onToggleAutoNextStory={() => setAutoNextStory((v) => !v)}
          onClose={() => setActiveModal(null)}
          onStartInfinite={() => {
            setActiveMode("infinite");
            setActiveStoryStage(null);
            setActiveRaid(null);
            setRunNonce((n) => n + 1);
            showToast("Infinite Mode active!");
          }}
          onRestartInfinite={() => void handleRestartInfinite()}
          onStartStory={(stage: StoryStageDef) => {
            setActiveMode("story");
            setActiveStoryStage(stage);
            setActiveRaid(null);
            setRunNonce((n) => n + 1);
            showToast(`Story ${stage.code}: ${stage.name}!`);
          }}
          onStartRaid={(boss: RaidBossDef, difficulty: RaidDifficulty) => {
            const diff = boss.difficulties[difficulty];
            setActiveMode("raid");
            setActiveStoryStage(null);
            setActiveRaid({ boss, difficulty });
            setRunNonce((n) => n + 1);
            showToast(`RAID: ${boss.name} (${diff.label})!`);
          }}
        />
      )}

      {activeModal === "summon" && (
        <SummonModal
          player={state.player}
          heroes={state.heroes}
          banner={state.banner}
          customHeroes={state.customHeroes}
          serverEvent={state.serverEvent}
          onClose={() => setActiveModal(null)}
          onOpenShop={() => setActiveModal("shop")}
          onSummonSuccess={({ player, addedHeroes, heroes, gemsGained, announcements }) => {
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    player,
                    heroes: heroes ?? [...addedHeroes, ...prev.heroes],
                    announcements: [...announcements, ...prev.announcements].slice(0, 15),
                  }
                : prev
            );
            if ((gemsGained ?? 0) > 0) {
              showToast(`Maxed dupes converted to +${gemsGained} Gems!`);
            }
          }}
        />
      )}

      {activeModal === "heroes" && (
        <HeroesModal
          player={state.player}
          heroes={state.heroes}
          gear={state.gear}
          customHeroes={state.customHeroes}
          onClose={() => setActiveModal(null)}
          onUpdated={({ player, heroes }) => {
            setState((prev) => (prev ? { ...prev, player, heroes } : prev));
          }}
        />
      )}

      {activeModal === "gear" && (
        <GearModal
          player={state.player}
          heroes={state.heroes}
          gear={state.gear}
          customHeroes={state.customHeroes}
          onClose={() => setActiveModal(null)}
          onUpdated={({ player, gear }) => {
            setState((prev) => (prev ? { ...prev, player, gear } : prev));
          }}
        />
      )}

      {activeModal === "shop" && (
        <EventShopModal
          player={state.player}
          onClose={() => setActiveModal(null)}
          onUpdated={(player) => {
            setState((prev) => (prev ? { ...prev, player } : prev));
          }}
        />
      )}

      {activeModal === "ranks" && (
        <LeaderboardModal
          entries={state.leaderboard}
          currentPlayerId={state.player.id}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "settings" && (
        <SettingsModal
          displayMode={displayMode}
          comfort={comfort}
          onChangeDisplayMode={(m) => {
            setDisplayMode(m);
            showToast(`Display mode: ${m.toUpperCase()}`);
          }}
          onToggleComfort={(key) => {
            setComfort((prev) => ({ ...prev, [key]: !prev[key] }));
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "codes" && (
        <RedeemModal
          onClose={() => setActiveModal(null)}
          onRedeemed={({ player, addedHero }) => {
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    player,
                    heroes: addedHero ? [addedHero, ...prev.heroes] : prev.heroes,
                  }
                : prev
            );
          }}
        />
      )}
    </main>
  );
}
