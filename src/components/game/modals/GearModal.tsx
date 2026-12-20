"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Hammer, Lock, Sparkles, Trash2, Unlock } from "lucide-react";
import {
  CRAFT_COSTS,
  FALLBACK_SPRITE,
  GEAR_BAG_LIMIT,
  GEAR_BY_ID,
  GEAR_PASSIVES,
  GEAR_SLOTS,
  RARITY_META,
  RARITY_ORDER,
  computeHeroStats,
  getActiveSetBonuses,
  getGearGrade,
  getGearSetForId,
  getGearUpgradeCost,
  getHeroById,
  getReforgeCost,
  getSalvageValue,
} from "@/lib/game-data";
import type {
  GearGrade,
  GearSlot,
  GearSubStats,
  HeroDefinition,
  Player,
  PlayerGear,
  PlayerHero,
  Rarity,
} from "@/types/game";
import { formatNum, rarityCardBorder, rarityRank } from "../format";
import { ModalFrame } from "./ModalFrame";

interface GearModalProps {
  player: Player;
  heroes: PlayerHero[];
  gear: PlayerGear[];
  customHeroes: HeroDefinition[];
  onClose: () => void;
  onUpdated: (payload: { player: Player; gear: PlayerGear[] }) => void;
}

function formatSubStats(stats: GearSubStats): string[] {
  const out: string[] = [];
  if (stats.atkPct) out.push(`ATK +${Math.round(stats.atkPct * 100)}%`);
  if (stats.critRate) out.push(`CRIT +${(stats.critRate * 100).toFixed(1)}%`);
  if (stats.critDmg) out.push(`CDMG +${Math.round(stats.critDmg * 100)}%`);
  if (stats.atkSpd) out.push(`SPD +${stats.atkSpd.toFixed(2)}`);
  if (stats.skillHaste) out.push(`HASTE +${Math.round(stats.skillHaste * 100)}%`);
  return out;
}

function getGradeBadgeClass(grade: GearGrade): string {
  switch (grade) {
    case "X":
      return "border-pink-200 bg-gradient-to-br from-fuchsia-500 via-amber-400 to-cyan-400 text-[#12061c] shadow-[0_0_8px_rgba(244,114,182,0.85)]";
    case "S":
      return "border-yellow-200 bg-amber-500 text-[#1b0e04]";
    case "A":
      return "border-purple-200 bg-purple-600 text-white";
    case "B":
      return "border-sky-200 bg-sky-600 text-white";
    default:
      return "border-slate-400 bg-slate-600 text-slate-100";
  }
}

const AUTO_SALVAGE_RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legend"];
const SELECT_RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legend", "mythic", "secret", "divine"];

export function GearModal({
  player,
  heroes,
  gear,
  customHeroes,
  onClose,
  onUpdated,
}: GearModalProps) {
  const partyFirst = useMemo(
    () =>
      [...heroes].sort((a, b) => {
        const sa = a.partySlot !== null ? a.partySlot : 99;
        const sb = b.partySlot !== null ? b.partySlot : 99;
        return sa - sb;
      }),
    [heroes]
  );

  const [tab, setTab] = useState<"gear" | "reforge" | "craft" | "salvage">("gear");
  const [selectedHeroId, setSelectedHeroId] = useState<string>(partyFirst[0]?.id ?? "");
  const [selectedGearId, setSelectedGearId] = useState<string>(gear[0]?.id ?? "");
  const [slotFilter, setSlotFilter] = useState<GearSlot | "all">("all");
  const [craftSlot, setCraftSlot] = useState<GearSlot>("weapon");
  const [autoReforgeTarget, setAutoReforgeTarget] = useState<"A" | "S" | "X">("S");
  const [salvageIds, setSalvageIds] = useState<string[]>([]);
  const [autoSalvage, setAutoSalvage] = useState<Record<string, boolean>>({});
  const [lockedMap, setLockedMap] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [targetGearLv, setTargetGearLv] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const storageKey = `haven_auto_salvage_${player.id}`;
  const lockKey = `haven_gear_locks_${player.id}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        if (parsed && typeof parsed === "object") setAutoSalvage(parsed);
      }
      const rawLocks = localStorage.getItem(lockKey);
      if (rawLocks) {
        const parsedL = JSON.parse(rawLocks) as Record<string, boolean>;
        if (parsedL && typeof parsedL === "object") setLockedMap(parsedL);
      }
    } catch {}
  }, [storageKey, lockKey]);

  const toggleLock = (gearId: string) => {
    setLockedMap((prev) => {
      const next = { ...prev, [gearId]: !prev[gearId] };
      if (!next[gearId]) delete next[gearId];
      try {
        localStorage.setItem(lockKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleAutoSalvage = (rarity: Rarity) => {
    setAutoSalvage((prev) => {
      const next = { ...prev, [rarity]: !prev[rarity] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const ore = player.ore ?? 0;

  const selectedHero = partyFirst.find((h) => h.id === selectedHeroId) ?? partyFirst[0] ?? null;
  const selectedDef = selectedHero ? getHeroById(selectedHero.heroId, customHeroes) : undefined;
  const equippedOnHero = useMemo(
    () => gear.filter((g) => g.equippedHeroId === selectedHero?.id),
    [gear, selectedHero]
  );
  const heroStats =
    selectedHero && selectedDef ? computeHeroStats(selectedDef, selectedHero, equippedOnHero) : null;

  const inventory = useMemo(() => {
    return gear
      .filter((g) => (slotFilter === "all" ? true : g.slot === slotFilter))
      .sort((a, b) => {
        const rDiff = rarityRank(b.rarity) - rarityRank(a.rarity);
        if (rDiff !== 0) return rDiff;
        const qDiff = (b.quality ?? 50) - (a.quality ?? 50);
        if (qDiff !== 0) return qDiff;
        return b.level - a.level;
      });
  }, [gear, slotFilter]);

  const selectedGear =
    gear.find((g) => g.id === selectedGearId) ?? inventory[0] ?? null;

  const unequippedGear = useMemo(
    () => gear.filter((g) => !g.equippedHeroId && !lockedMap[g.id]),
    [gear, lockedMap]
  );

  const activeSetBonuses = useMemo(
    () => getActiveSetBonuses(equippedOnHero),
    [equippedOnHero]
  );

  const compareDelta = useMemo(() => {
    if (!selectedGear || !selectedHero || !selectedDef) return null;
    if (selectedGear.equippedHeroId === selectedHero.id) return null;
    const currentPow = computeHeroStats(selectedDef, selectedHero, equippedOnHero).power;
    const swapped = [
      ...equippedOnHero.filter((g) => g.slot !== selectedGear.slot),
      selectedGear,
    ];
    const nextPow = computeHeroStats(selectedDef, selectedHero, swapped).power;
    return nextPow - currentPow;
  }, [selectedGear, selectedHero, selectedDef, equippedOnHero]);

  const salvagePreview = useMemo(() => {
    let totalOre = 0;
    let totalSeeds = 0;
    const set = new Set(salvageIds);
    for (const g of unequippedGear) {
      if (!set.has(g.id)) continue;
      const val = getSalvageValue(g.rarity, g.level);
      totalOre += val.ore;
      totalSeeds += val.seeds;
    }
    return { ore: totalOre, seeds: totalSeeds, count: set.size };
  }, [salvageIds, unequippedGear]);

  const runAction = async (body: Record<string, unknown>, okMsg?: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/game/gear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        player?: Player;
        gear?: PlayerGear[];
        error?: string;
        seedsGained?: number;
        oreGained?: number;
        rolls?: number;
        hitTarget?: boolean;
        craftedGear?: PlayerGear | null;
      };
      if (!res.ok || !data.player || !data.gear) {
        setNotice(data.error ?? "Gear action failed");
        return;
      }
      onUpdated({ player: data.player, gear: data.gear });
      if (data.craftedGear) {
        setSelectedGearId(data.craftedGear.id);
        setNotice(
          `Crafted [${data.craftedGear.rarity.toUpperCase()}] ${data.craftedGear.name ?? data.craftedGear.gearId} (${data.craftedGear.grade} ${data.craftedGear.quality}%)!`
        );
      } else if (typeof data.rolls === "number") {
        setNotice(
          data.hitTarget
            ? `Auto-Reforge HIT target in ${data.rolls} roll(s)!`
            : `Auto-Reforge ran ${data.rolls} roll(s) — out of Ore!`
        );
      } else if (data.oreGained || data.seedsGained) {
        const parts: string[] = [];
        if (data.oreGained) parts.push(`+${formatNum(data.oreGained)} Ore`);
        if (data.seedsGained) parts.push(`+${formatNum(data.seedsGained)} Seeds`);
        setNotice(`Gained ${parts.join(" & ")}!`);
      } else if (okMsg) {
        setNotice(okMsg);
      }
    } catch {
      setNotice("Network error");
    } finally {
      setBusy(false);
    }
  };

  const equipBestForHero = async () => {
    if (!selectedHero) return;
    for (const slot of GEAR_SLOTS) {
      const best = gear
        .filter((g) => g.slot === slot && (!g.equippedHeroId || g.equippedHeroId === selectedHero.id))
        .sort(
          (a, b) =>
            rarityRank(b.rarity) - rarityRank(a.rarity) ||
            (b.quality ?? 50) - (a.quality ?? 50) ||
            b.level - a.level
        )[0];
      if (best && best.equippedHeroId !== selectedHero.id) {
        await runAction({ action: "equip", gearInstanceId: best.id, heroInstanceId: selectedHero.id });
      }
    }
    setNotice(`Equipped best available gear on ${selectedDef?.name ?? "hero"}!`);
  };

  const toggleSalvageSelect = (id: string) => {
    setSalvageIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectByGrade = (target: GearGrade) => {
    const matched = unequippedGear
      .filter((g) => (g.grade ?? getGearGrade(g.quality ?? 50)) === target)
      .map((g) => g.id);
    setSalvageIds((prev) => Array.from(new Set([...prev, ...matched])));
  };

  const selectByRarity = (rarity: Rarity) => {
    const matched = unequippedGear
      .filter((g) => g.rarity === rarity)
      .map((g) => g.id);
    setSalvageIds((prev) => Array.from(new Set([...prev, ...matched])));
  };

  const doSalvage = async () => {
    if (salvageIds.length === 0) return;
    const ids = [...salvageIds];
    setSalvageIds([]);
    await runAction({ action: "salvage", gearInstanceIds: ids });
  };

  const selectedGrade = selectedGear
    ? selectedGear.grade ?? getGearGrade(selectedGear.quality ?? 50)
    : "C";
  const selectedQuality = selectedGear ? selectedGear.quality ?? 50 : 50;
  const reforgeCost = selectedGear ? getReforgeCost(selectedGear.rarity) : 0;

  return (
    <ModalFrame
      title="GEAR & FORGE"
      subtitle={`Bag: ${gear.length}/${GEAR_BAG_LIMIT} • Ore: ${formatNum(ore)} • Seeds: ${formatNum(player.seeds)} • Power: ${formatNum(player.teamPower)}`}
      onClose={onClose}
      maxWidth="max-w-6xl"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("gear")}
            className={`pixel-btn px-4 py-1.5 text-xs ${
              tab === "gear" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            MY GEAR
          </button>
          <button
            type="button"
            onClick={() => setTab("reforge")}
            className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
              tab === "reforge" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            <Hammer className="h-3.5 w-3.5" /> REFORGE
          </button>
          <button
            type="button"
            onClick={() => setTab("craft")}
            className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
              tab === "craft" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> CRAFT
          </button>
          <button
            type="button"
            onClick={() => setTab("salvage")}
            className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
              tab === "salvage" ? "pixel-btn-crimson" : "pixel-btn-blue opacity-75"
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" /> SALVAGE
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="pixel-panel px-2.5 py-1 text-[11px] font-black text-amber-300">
            BAG {gear.length}/{GEAR_BAG_LIMIT}
          </span>
          <span className="pixel-panel px-2.5 py-1 text-[11px] font-black text-cyan-300">
            ORE {formatNum(ore)}
          </span>
        </div>
      </div>

      {notice && (
        <div className="pixel-panel mb-2.5 border-amber-300 px-3 py-1.5 text-center text-xs font-black text-amber-200">
          {notice}
        </div>
      )}

      {tab === "gear" && (
        <>
          <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
            {partyFirst.slice(0, 8).map((h) => {
              const def = getHeroById(h.heroId, customHeroes);
              const isSel = h.id === selectedHero?.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelectedHeroId(h.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-md border-2 px-2.5 py-1.5 transition ${
                    isSel
                      ? "border-amber-300 bg-[#2e1f4d] ring-2 ring-amber-400/40"
                      : "border-purple-500/35 bg-[#110c21] opacity-85 hover:opacity-100"
                  }`}
                >
                  <img
                    src={def?.sprite || FALLBACK_SPRITE}
                    alt={def?.name || h.heroId}
                    className="h-9 w-9 object-contain pixelated"
                  />
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-black text-white">{def?.name ?? h.heroId}</div>
                    <div className="text-[9px] font-bold text-amber-300">
                      {h.partySlot !== null ? (h.partySlot < 2 ? `FRONT ${h.partySlot + 1}` : `BACK ${h.partySlot - 1}`) : `Lv.${h.level}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(["all", ...GEAR_SLOTS] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlotFilter(s)}
                      className={`pixel-btn px-2.5 py-1 text-[10px] ${
                        slotFilter === s ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy || !selectedHero || gear.length === 0}
                  onClick={() => void equipBestForHero()}
                  className="pixel-btn pixel-btn-green px-3 py-1 text-[10px]"
                >
                  AUTO-EQUIP BEST
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      const benchIds = new Set(heroes.filter((h) => h.partySlot === null).map((h) => h.id));
                      const toRemove = gear.filter((g) => g.equippedHeroId && benchIds.has(g.equippedHeroId));
                      if (toRemove.length === 0) {
                        setNotice("No gear equipped on benched heroes.");
                        return;
                      }
                      for (const g of toRemove) {
                        await runAction({ action: "unequip", gearInstanceId: g.id });
                      }
                      setNotice(`Unequipped ${toRemove.length} gear piece(s) from benched heroes!`);
                    })();
                  }}
                  className="pixel-btn pixel-btn-crimson px-3 py-1 text-[10px]"
                  title="Unequip all gear from heroes not in your active team"
                >
                  UNEQUIP BENCH
                </button>
              </div>

              {inventory.length === 0 ? (
                <div className="pixel-panel flex min-h-[260px] flex-1 items-center justify-center p-8 text-center text-xs font-black text-purple-200/80">
                  Bag empty! Play Story Chapters or Raids to farm targeted Gear drops.
                </div>
              ) : (
                <div className="grid max-h-[48vh] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
                  {inventory.map((g) => {
                    const isSel = selectedGear?.id === g.id;
                    const q = g.quality ?? 50;
                    const grade = g.grade ?? getGearGrade(q);
                    const wearer = g.equippedHeroId ? heroes.find((h) => h.id === g.equippedHeroId) : null;
                    const wearerDef = wearer ? getHeroById(wearer.heroId, customHeroes) : null;
                    const inTeam = wearer?.partySlot !== null && wearer?.partySlot !== undefined;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGearId(g.id)}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-md p-1.5 transition ${rarityCardBorder(
                          g.rarity
                        )} ${isSel ? "ring-2 ring-white scale-[1.03]" : "opacity-90 hover:opacity-100"}`}
                      >
                        <span
                          className={`absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded border text-[10px] font-black leading-none ${getGradeBadgeClass(grade)}`}
                        >
                          {grade}
                        </span>
                        <span className="absolute left-1 top-0.5 text-[10px] font-black text-amber-300 drop-shadow">
                          +{g.level}
                        </span>
                        <img
                          src={`/sprites/gear/${g.gearId}.png`}
                          alt={g.gearId}
                          className="h-14 w-14 object-contain pixelated"
                        />
                        <span className="text-[10px] font-black text-slate-200 drop-shadow">
                          {q}%
                        </span>
                        {wearerDef && (
                          <img
                            src={wearerDef.sprite || FALLBACK_SPRITE}
                            alt={wearerDef.name}
                            title={`${wearerDef.name}${inTeam ? " (In Team)" : " (Bench)"}`}
                            className={`absolute bottom-1 left-1 h-10 w-10 rounded-md border-2 bg-black/90 object-contain pixelated shadow-md ${
                              inTeam ? "border-emerald-400" : "border-rose-400"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="pixel-panel p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-black">
                  <span className="text-white">{selectedDef?.name ?? "Select Hero"}</span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <img src="/sprites/ui/power-bolt.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                    {formatNum(heroStats?.power ?? 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {GEAR_SLOTS.map((slot) => {
                    const eq = equippedOnHero.find((g) => g.slot === slot);
                    const eqGrade = eq ? eq.grade ?? getGearGrade(eq.quality ?? 50) : null;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => eq && setSelectedGearId(eq.id)}
                        className={`relative flex items-center gap-2 rounded-md border p-2 text-left transition ${
                          eq ? rarityCardBorder(eq.rarity) : "border-dashed border-purple-500/40 bg-black/40"
                        }`}
                      >
                        {eqGrade && (
                          <span
                            className={`absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded border text-[9px] font-black ${getGradeBadgeClass(eqGrade)}`}
                          >
                            {eqGrade}
                          </span>
                        )}
                        <img
                          src={eq ? `/sprites/gear/${eq.gearId}.png` : `/sprites/ui/slot-${slot}.png`}
                          alt={slot}
                          className={`h-9 w-9 shrink-0 object-contain pixelated ${eq ? "" : "opacity-55"}`}
                        />
                        <div className="min-w-0">
                          <div className="text-[9px] font-black uppercase text-purple-300">{slot}</div>
                          <div className="truncate text-[10px] font-black text-white">
                            {eq ? `+${eq.level} • ${eq.quality ?? 50}%` : "Empty"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {activeSetBonuses.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 border-t border-purple-500/30 pt-2">
                    {activeSetBonuses.map(({ set, count, has2, has4 }) => (
                      <span
                        key={set.id}
                        className="rounded border px-1.5 py-0.5 text-[10px] font-black"
                        style={{
                          borderColor: set.color,
                          color: has2 ? set.color : "#94a3b8",
                          backgroundColor: "rgba(0,0,0,0.45)",
                        }}
                      >
                        {set.name} {count}/4{has4 ? ` • ${set.bonus4Label}` : has2 ? ` • ${set.bonus2Label}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {selectedGear ? (
                <div className={`rounded-lg p-3 ${rarityCardBorder(selectedGear.rarity)}`}>
                  <div className="flex items-center gap-3">
                    <img
                      src={`/sprites/gear/${selectedGear.gearId}.png`}
                      alt={selectedGear.gearId}
                      className="h-14 w-14 shrink-0 rounded border border-white/25 bg-black/45 object-contain p-1 pixelated"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-black text-white">
                          {selectedGear.name || GEAR_BY_ID[selectedGear.gearId]?.name || selectedGear.gearId}
                        </span>
                        <span className={`rounded border px-1 text-[10px] font-black ${getGradeBadgeClass(selectedGrade)}`}>
                          {selectedGrade}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleLock(selectedGear.id)}
                          title={lockedMap[selectedGear.id] ? "Unlock Gear" : "Lock Gear (protects from sell/salvage)"}
                          className={`ml-auto rounded border p-1 ${
                            lockedMap[selectedGear.id]
                              ? "border-amber-300 bg-amber-500/30 text-amber-200"
                              : "border-white/20 bg-black/45 text-slate-300 hover:text-white"
                          }`}
                        >
                          {lockedMap[selectedGear.id] ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <div className="text-[10px] font-black uppercase" style={{ color: RARITY_META[selectedGear.rarity].color }}>
                        {RARITY_META[selectedGear.rarity].label} {selectedGear.slot} • LV {selectedGear.level} • {selectedQuality}%
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-black">
                        {getGearSetForId(selectedGear.gearId) && (
                          <span style={{ color: getGearSetForId(selectedGear.gearId)!.color }}>
                            [{getGearSetForId(selectedGear.gearId)!.name}]
                          </span>
                        )}
                        {compareDelta !== null && (
                          <span className={compareDelta >= 0 ? "text-emerald-300" : "text-rose-400"}>
                            {compareDelta >= 0 ? `▲ +${formatNum(compareDelta)}` : `▼ ${formatNum(compareDelta)}`} PWR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(() => {
                      const def = GEAR_BY_ID[selectedGear.gearId];
                      const lv = Math.max(1, selectedGear.level);
                      const lm = 1 + (lv - 1) * 0.35;
                      const bAtk = Math.round((def?.baseAtk ?? 0) * lm);
                      const bHp = Math.round((def?.baseHp ?? 0) * lm);
                      return (
                        <>
                          {bAtk > 0 && (
                            <span className="rounded bg-amber-500/25 border border-amber-400/60 px-2 py-0.5 text-[11px] font-black text-amber-200">
                              ATK +{formatNum(bAtk)}
                            </span>
                          )}
                          {bHp > 0 && (
                            <span className="rounded bg-sky-500/25 border border-sky-400/60 px-2 py-0.5 text-[11px] font-black text-sky-200">
                              HP +{formatNum(bHp)}
                            </span>
                          )}
                        </>
                      );
                    })()}
                    {formatSubStats(selectedGear.stats).map((s) => (
                      <span key={s} className="rounded bg-black/60 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        {s}
                      </span>
                    ))}
                    {GEAR_PASSIVES[selectedGear.gearId] &&
                      RARITY_ORDER.indexOf(selectedGear.rarity) >= RARITY_ORDER.indexOf("epic") && (
                        <span className="rounded border border-fuchsia-400/60 bg-fuchsia-950/60 px-2 py-0.5 text-[10px] font-black text-fuchsia-200">
                          PASSIVE: {GEAR_PASSIVES[selectedGear.gearId].label}
                        </span>
                      )}
                  </div>

                  <div className="mt-3 flex gap-1.5">
                    {selectedGear.equippedHeroId === selectedHero?.id ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction({ action: "unequip", gearInstanceId: selectedGear.id }, "Unequipped")}
                        className="pixel-btn pixel-btn-blue flex-1 py-1.5 text-xs"
                      >
                        UNEQUIP
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !selectedHero}
                        onClick={() =>
                          selectedHero &&
                          void runAction(
                            { action: "equip", gearInstanceId: selectedGear.id, heroInstanceId: selectedHero.id },
                            "Equipped!"
                          )
                        }
                        className="pixel-btn pixel-btn-green flex-1 py-1.5 text-xs"
                      >
                        EQUIP
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy || player.seeds < getGearUpgradeCost(selectedGear.level, selectedGear.rarity)}
                      onClick={() => void runAction({ action: "upgrade", gearInstanceId: selectedGear.id }, "Upgraded +1!")}
                      className="pixel-btn pixel-btn-gold gap-1 px-2.5 py-1.5 text-xs"
                    >
                      <img src="/sprites/ui/icon-levelup.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                      {formatNum(getGearUpgradeCost(selectedGear.level, selectedGear.rarity))}
                    </button>
                    <button
                      type="button"
                      disabled={busy || player.seeds < getGearUpgradeCost(selectedGear.level, selectedGear.rarity)}
                      onClick={() => void runAction({ action: "upgrade", gearInstanceId: selectedGear.id, levels: 5 }, "Upgraded +5!")}
                      className="pixel-btn pixel-btn-green px-2 py-1.5 text-xs"
                      title="Upgrade +5"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction({ action: "sell", gearInstanceId: selectedGear.id })}
                      className="pixel-btn pixel-btn-crimson px-2 py-1.5"
                      title="Sell"
                    >
                      <img src="/sprites/ui/icon-sell.png" alt="" className="h-4 w-4 object-contain pixelated" />
                    </button>
                  </div>

                  {(() => {
                    const parsed = Math.floor(Number(targetGearLv));
                    const valid = Number.isFinite(parsed) && parsed > selectedGear.level;
                    const clamped = valid ? Math.min(selectedGear.level + 200, parsed) : 0;
                    let cost = 0;
                    if (valid) {
                      for (let lv = selectedGear.level; lv < clamped; lv++) {
                        cost += getGearUpgradeCost(lv, selectedGear.rarity);
                      }
                    }
                    const canAfford = valid && player.seeds >= cost;
                    return (
                      <div className="mt-2 flex items-center gap-1.5 rounded border border-amber-500/40 bg-black/45 p-1.5">
                        <input
                          type="number"
                          min={selectedGear.level + 1}
                          value={targetGearLv}
                          onChange={(e) => setTargetGearLv(e.target.value)}
                          placeholder={`Lv ${selectedGear.level + 10}`}
                          className="w-20 rounded border border-purple-500/50 bg-[#0d0a1a] px-2 py-1 text-xs font-black text-white outline-none focus:border-amber-400"
                        />
                        <div className={`min-w-0 flex-1 truncate text-[10px] font-black ${canAfford ? "text-emerald-300" : valid ? "text-rose-400" : "text-slate-400"}`}>
                          {valid ? `${formatNum(cost)} Seeds` : "Enter target Lv"}
                        </div>
                        <button
                          type="button"
                          disabled={busy || !canAfford}
                          onClick={() => {
                            void runAction(
                              { action: "upgrade", gearInstanceId: selectedGear.id, targetLevel: clamped },
                              `Upgraded to Lv.${clamped}!`
                            );
                            setTargetGearLv("");
                          }}
                          className="pixel-btn pixel-btn-green px-2.5 py-1 text-[10px]"
                        >
                          GO → {valid ? clamped : "LV"}
                        </button>
                      </div>
                    );
                  })()}
                </div>
              ) : null}
            </div>
          </div>
        </>
      )}

      {tab === "reforge" && (
        <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
          <div className="pixel-panel p-3">
            <div className="mb-2 text-xs font-black text-amber-300">
              SELECT GEAR TO REFORGE QUALITY &amp; SUB-STATS
            </div>
            <div className="grid max-h-[50vh] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
              {inventory.map((g) => {
                const isSel = selectedGear?.id === g.id;
                const q = g.quality ?? 50;
                const grade = g.grade ?? getGearGrade(q);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGearId(g.id)}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-md p-1.5 transition ${rarityCardBorder(
                      g.rarity
                    )} ${isSel ? "ring-2 ring-white scale-[1.03]" : "opacity-85 hover:opacity-100"}`}
                  >
                    <span
                      className={`absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded border text-[9px] font-black leading-none ${getGradeBadgeClass(grade)}`}
                    >
                      {grade}
                    </span>
                    <span className="absolute left-1 top-0.5 text-[9px] font-black text-amber-300">
                      +{g.level}
                    </span>
                    <img
                      src={`/sprites/gear/${g.gearId}.png`}
                      alt={g.gearId}
                      className="h-11 w-11 object-contain pixelated"
                    />
                    <span className="text-[8px] font-black text-slate-200">{q}%</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pixel-panel flex flex-col justify-between p-4">
            {selectedGear ? (
              <>
                <div>
                  <div className="flex flex-col items-center text-center">
                    <div className={`relative flex h-24 w-24 items-center justify-center rounded-lg ${rarityCardBorder(selectedGear.rarity)}`}>
                      <span className={`absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded border text-xs font-black ${getGradeBadgeClass(selectedGrade)}`}>
                        {selectedGrade}
                      </span>
                      <img
                        src={`/sprites/gear/${selectedGear.gearId}.png`}
                        alt={selectedGear.gearId}
                        className="h-16 w-16 object-contain pixelated"
                      />
                    </div>
                    <div className="mt-2 text-base font-black text-white">
                      {selectedGear.name || GEAR_BY_ID[selectedGear.gearId]?.name || selectedGear.gearId}
                    </div>
                    <div className="text-xs font-black uppercase" style={{ color: RARITY_META[selectedGear.rarity].color }}>
                      {RARITY_META[selectedGear.rarity].label} {selectedGear.slot} • LV {selectedGear.level}
                    </div>
                    <div className="mt-2 w-full">
                      <div className="flex justify-between text-[11px] font-black">
                        <span className="text-purple-200">QUALITY</span>
                        <span className="text-amber-300">{selectedQuality}% ({selectedGrade})</span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded border border-amber-400/50 bg-black/70">
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 via-purple-400 to-amber-300"
                          style={{ width: `${Math.min(100, selectedQuality)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 rounded border border-purple-500/40 bg-black/45 p-2.5">
                    <div className="mb-1.5 text-[10px] font-black uppercase text-purple-300">
                      Current Sub-Stats
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {formatSubStats(selectedGear.stats).map((s) => (
                        <span key={s} className="rounded bg-emerald-950/90 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded border border-cyan-500/40 bg-black/45 px-3 py-2 text-xs font-black">
                    <span className="text-slate-300">REFORGE COST</span>
                    <span className={ore >= reforgeCost ? "text-cyan-300" : "text-rose-400"}>
                      {formatNum(reforgeCost)} ORE (YOU: {formatNum(ore)})
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busy || ore < reforgeCost}
                    onClick={() =>
                      void runAction(
                        { action: "reforge", gearInstanceId: selectedGear.id },
                        "Gear reforged!"
                      )
                    }
                    className="pixel-btn pixel-btn-gold w-full gap-1.5 py-2 text-sm"
                  >
                    <Hammer className="h-4 w-4" />
                    REFORGE x1 ({formatNum(reforgeCost)} ORE)
                  </button>

                  <div className="rounded border border-fuchsia-500/45 bg-fuchsia-950/25 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-black text-fuchsia-200">
                      <span>AUTO-REFORGE TARGET</span>
                      <span className="text-amber-300">X = 100%</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["A", "S", "X"] as const).map((gr) => (
                        <button
                          key={gr}
                          type="button"
                          onClick={() => setAutoReforgeTarget(gr)}
                          className={`rounded border-2 py-1 text-xs font-black ${
                            autoReforgeTarget === gr
                              ? "border-amber-200 bg-amber-500 text-black"
                              : "border-purple-500/40 bg-black/45 text-purple-200"
                          }`}
                        >
                          {gr === "X" ? "X (100%)" : `≥ ${gr}`}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={busy || ore < reforgeCost}
                      onClick={() =>
                        void runAction({
                          action: "auto_reforge",
                          gearInstanceId: selectedGear.id,
                          targetGrade: autoReforgeTarget,
                        })
                      }
                      className="pixel-btn pixel-btn-green mt-2 w-full py-2 text-xs"
                    >
                      AUTO-REFORGE TO {autoReforgeTarget}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs font-bold text-purple-200/80">
                Select a piece of gear to reforge.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "craft" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="pixel-panel space-y-3 p-4">
            <h3 className="pixel-title text-base">CHOOSE SLOT</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {GEAR_SLOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCraftSlot(s)}
                  className={`flex items-center gap-3 rounded-lg border-2 p-3 text-left transition ${
                    craftSlot === s
                      ? "border-amber-300 bg-[#2d1f4f] ring-2 ring-amber-400/50"
                      : "border-purple-500/35 bg-black/45 opacity-80 hover:opacity-100"
                  }`}
                >
                  <img src={`/sprites/ui/slot-${s}.png`} alt={s} className="h-11 w-11 object-contain pixelated" />
                  <span className="text-sm font-black uppercase text-white">{s}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pixel-panel flex flex-col justify-between space-y-3 p-4">
            <div>
              <h3 className="pixel-title text-base">BLACKSMITH CRAFT (ORE ONLY)</h3>
              <p className="mt-1 text-xs font-bold text-purple-200/90">
                Your Ore: <span className="text-cyan-300">{formatNum(ore)}</span> • Selected Slot:{" "}
                <span className="uppercase text-amber-300">{craftSlot}</span>
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy || ore < CRAFT_COSTS.legend}
                onClick={() => void runAction({ action: "craft", slot: craftSlot, craftRarity: "legend" })}
                className="pixel-btn pixel-btn-gold w-full py-3 text-sm"
              >
                CRAFT LEGEND {craftSlot.toUpperCase()} — {CRAFT_COSTS.legend} ORE
              </button>
              <button
                type="button"
                disabled={busy || ore < CRAFT_COSTS.mythic}
                onClick={() => void runAction({ action: "craft", slot: craftSlot, craftRarity: "mythic" })}
                className="pixel-btn pixel-btn-crimson w-full py-3 text-sm"
              >
                CRAFT MYTHIC {craftSlot.toUpperCase()} — {CRAFT_COSTS.mythic} ORE
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "salvage" && (
        <div className="space-y-3">
          <div className="pixel-panel space-y-2 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-black text-purple-200">GRADE:</span>
                {(["C", "B", "A", "S"] as GearGrade[]).map((gr) => (
                  <button
                    key={gr}
                    type="button"
                    onClick={() => selectByGrade(gr)}
                    className="pixel-btn pixel-btn-blue px-2.5 py-1 text-[10px]"
                  >
                    ALL {gr}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSalvageIds([])}
                  className="pixel-btn pixel-btn-crimson px-3 py-1 text-[10px]"
                >
                  CLEAR ({salvageIds.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-black text-purple-200">AUTO-SALVAGE:</span>
                {AUTO_SALVAGE_RARITIES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleAutoSalvage(r)}
                    className={`rounded border-2 px-2 py-0.5 text-[10px] font-black uppercase ${
                      autoSalvage[r]
                        ? "border-emerald-300 bg-emerald-600 text-white"
                        : "border-slate-600 bg-slate-900 text-slate-300"
                    }`}
                  >
                    {RARITY_META[r].label}: {autoSalvage[r] ? "ON" : "OFF"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-purple-500/30 pt-2">
              <span className="text-[10px] font-black text-amber-200">SELECT RARITY:</span>
              {SELECT_RARITIES.map((r) => {
                const count = unequippedGear.filter((g) => g.rarity === r).length;
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={count === 0}
                    onClick={() => selectByRarity(r)}
                    className="rounded border-2 border-white/20 bg-black/55 px-2 py-0.5 text-[10px] font-black uppercase hover:border-amber-300 disabled:opacity-35"
                    style={{ color: RARITY_META[r].color }}
                  >
                    {RARITY_META[r].label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {unequippedGear.length === 0 ? (
            <div className="pixel-panel py-12 text-center text-xs font-black text-purple-200/80">
              No unequipped gear available to salvage.
            </div>
          ) : (
            <div className="grid max-h-[42vh] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6 md:grid-cols-8">
              {unequippedGear.map((g) => {
                const checked = salvageIds.includes(g.id);
                const q = g.quality ?? 50;
                const grade = g.grade ?? getGearGrade(q);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleSalvageSelect(g.id)}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-md p-1.5 transition ${rarityCardBorder(
                      g.rarity
                    )} ${checked ? "ring-2 ring-rose-400 scale-[0.96] opacity-100" : "opacity-80 hover:opacity-100"}`}
                  >
                    {checked && (
                      <span className="absolute left-0.5 top-0.5 rounded bg-rose-600 p-0.5 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                    <span
                      className={`absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded border text-[9px] font-black ${getGradeBadgeClass(grade)}`}
                    >
                      {grade}
                    </span>
                    <img
                      src={`/sprites/gear/${g.gearId}.png`}
                      alt={g.gearId}
                      className="h-10 w-10 object-contain pixelated"
                    />
                    <span className="text-[8px] font-black text-slate-200">
                      +{g.level} • {q}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pixel-panel flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-black">
              <span className="text-white">SELECTED: {salvagePreview.count}</span>
              <span className="text-cyan-300">+{formatNum(salvagePreview.ore)} ORE</span>
              <span className="text-amber-300">+{formatNum(salvagePreview.seeds)} SEEDS</span>
            </div>
            <button
              type="button"
              disabled={busy || salvagePreview.count === 0}
              onClick={() => void doSalvage()}
              className="pixel-btn pixel-btn-crimson gap-1.5 px-5 py-2 text-xs"
            >
              <Trash2 className="h-4 w-4" />
              SALVAGE ({salvagePreview.count})
            </button>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
