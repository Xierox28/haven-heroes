"use client";

import { useState } from "react";
import { BarChart3, RotateCcw, X } from "lucide-react";
import { FALLBACK_SPRITE, HERO_CLASS_META, getHeroById } from "@/lib/game-data";
import type { HeroDefinition, PlayerHero } from "@/types/game";
import type { PartyTelemetry } from "./BattleCanvas";
import { formatNum } from "./format";

interface UnitStatsPanelProps {
  partyHeroes: PlayerHero[];
  customHeroes: HeroDefinition[];
  telemetry: PartyTelemetry[];
  onReset: () => void;
}

export function UnitStatsPanel({
  partyHeroes,
  customHeroes,
  telemetry,
  onReset,
}: UnitStatsPanelProps) {
  const [open, setOpen] = useState(false);
  const [metric, setMetric] = useState<"dmg" | "tank" | "heal">("dmg");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pixel-btn pixel-btn-blue pointer-events-auto absolute bottom-28 left-24 z-20 gap-1.5 px-3 py-1.5 text-xs"
      >
        <BarChart3 className="h-4 w-4" />
        STATS
      </button>
    );
  }

  const rows = partyHeroes
    .map((h) => {
      const def = getHeroById(h.heroId, customHeroes);
      const t = telemetry.find((x) => x.heroInstanceId === h.id);
      const val =
        metric === "dmg"
          ? t?.damageDealt ?? 0
          : metric === "tank"
          ? t?.damageTaken ?? 0
          : t?.healingDone ?? 0;
      return { h, def, val };
    })
    .sort((a, b) => b.val - a.val);

  const maxVal = Math.max(1, ...rows.map((r) => r.val));
  const totalVal = rows.reduce((s, r) => s + r.val, 0);

  const barColor =
    metric === "dmg"
      ? "from-orange-500 to-amber-300"
      : metric === "tank"
      ? "from-sky-500 to-cyan-300"
      : "from-emerald-500 to-pink-300";

  return (
    <div className="pixel-panel pointer-events-auto absolute bottom-28 left-24 z-20 w-[290px] p-2.5 shadow-2xl">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-black tracking-wide text-amber-300">
          UNIT STATS
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onReset}
            title="Reset counters"
            className="rounded border border-purple-400/40 bg-black/50 p-1 text-purple-200 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded border border-rose-400/40 bg-black/50 p-1 text-rose-200 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mb-2 grid grid-cols-3 gap-1">
        {(
          [
            { id: "dmg", label: "DMG" },
            { id: "tank", label: "TANK" },
            { id: "heal", label: "HEAL" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMetric(tab.id)}
            className={`rounded border py-0.5 text-[11px] font-black ${
              metric === tab.id
                ? "border-amber-300 bg-amber-500 text-black"
                : "border-purple-500/35 bg-black/40 text-purple-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        {rows.map(({ h, def, val }) => {
          const pct = totalVal > 0 ? Math.round((val / totalVal) * 100) : 0;
          const widthPct = Math.round((val / maxVal) * 100);
          return (
            <div key={h.id} className="flex items-center gap-2">
              <img
                src={def?.sprite || FALLBACK_SPRITE}
                alt={def?.name || h.heroId}
                className="h-7 w-7 shrink-0 rounded border border-white/20 bg-black/50 object-contain pixelated"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className="truncate text-white">
                    {def?.name ?? h.heroId}{" "}
                    {def && (
                      <span
                        className="text-[9px]"
                        style={{ color: HERO_CLASS_META[def.heroClass].color }}
                      >
                        [{HERO_CLASS_META[def.heroClass].short}]
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-amber-200">
                    {formatNum(val)} ({pct}%)
                  </span>
                </div>
                <div className="mt-0.5 h-2 w-full overflow-hidden rounded-sm bg-black/65">
                  <div
                    className={`h-full bg-gradient-to-r transition-all duration-150 ${barColor}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
