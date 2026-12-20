"use client";

import { Plus } from "lucide-react";
import {
  ELEMENT_META,
  FALLBACK_SPRITE,
  HERO_CLASS_META,
  MAX_PARTY_SIZE,
  RARITY_META,
  computeHeroStats,
  getHeroById,
} from "@/lib/game-data";
import type { HeroDefinition, PlayerGear, PlayerHero } from "@/types/game";
import type { PartyTelemetry } from "./BattleCanvas";
import { formatNum, rarityCardBorder } from "./format";

interface PartyBarProps {
  partyHeroes: PlayerHero[];
  gear: PlayerGear[];
  customHeroes: HeroDefinition[];
  teamPower: number;
  telemetry: PartyTelemetry[];
  onSlotClick: (slot: number, hasHero: boolean, ultReady: boolean) => void;
}

export function PartyBar({
  partyHeroes,
  gear,
  customHeroes,
  teamPower,
  telemetry,
  onSlotClick,
}: PartyBarProps) {
  const slots = Array.from({ length: MAX_PARTY_SIZE }, (_, idx) => {
    return partyHeroes.find((h) => h.partySlot === idx) ?? null;
  });

  return (
    <div className="haven-hud-bottom pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-1.5 px-3">
      <div className="pixel-panel pointer-events-auto flex items-center gap-2 rounded-full px-4 py-1 text-sm font-black text-amber-300">
        <img src="/sprites/ui/power-bolt.png" alt="Power" className="h-5 w-5 object-contain pixelated" />
        TEAM POWER: <span className="text-white">{formatNum(teamPower)}</span>
      </div>

      <div className="pointer-events-auto grid w-full max-w-5xl grid-cols-4 gap-3">
        {slots.map((inst, slotIdx) => {
          if (!inst) {
            return (
              <button
                key={slotIdx}
                type="button"
                onClick={() => onSlotClick(slotIdx, false, false)}
                className="flex h-[90px] items-center justify-center gap-2 rounded-lg border-2 border-dashed border-purple-400/55 bg-[#161127]/90 text-sm font-black text-purple-300 hover:border-amber-300 hover:text-amber-200"
              >
                <Plus className="h-5 w-5" />
                SLOT {slotIdx + 1}
              </button>
            );
          }

          const def = getHeroById(inst.heroId, customHeroes);
          if (!def) return null;
          const eq = gear.filter((g) => g.equippedHeroId === inst.id);
          const stats = computeHeroStats(def, inst, eq);
          const live = telemetry.find((t) => t.heroInstanceId === inst.id);
          const hp = live?.hp ?? stats.hp;
          const maxHp = live?.maxHp ?? stats.hp;
          const hpPct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));
          const ultPct = live?.ultPct ?? 0;
          const ultReady = ultPct >= 100;

          return (
            <button
              key={inst.id}
              type="button"
              onClick={() => onSlotClick(slotIdx, true, ultReady)}
              className={`relative flex h-[90px] items-center gap-2.5 overflow-hidden rounded-lg p-2 text-left transition hover:brightness-110 active:scale-[0.99] ${rarityCardBorder(
                def.rarity
              )}`}
            >
              <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-md border border-white/25 bg-black/45">
                <img
                  src={def.sprite || FALLBACK_SPRITE}
                  alt={def.name}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_SPRITE;
                  }}
                  className="h-full w-full object-contain pixelated"
                />
                <span
                  className={`absolute left-0 top-0 rounded-br px-1 text-[8px] font-black uppercase text-white ${
                    slotIdx < 2 ? "bg-amber-600/95" : "bg-sky-600/95"
                  }`}
                >
                  {slotIdx < 2 ? "FRONT" : "BACK"}
                </span>
                <span
                  className="absolute bottom-0 inset-x-0 text-center text-[9px] font-black uppercase tracking-tight bg-black/80"
                  style={{ color: RARITY_META[def.rarity].color }}
                >
                  {RARITY_META[def.rarity].label}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-black uppercase text-white">
                    {def.name}
                  </span>
                  <span className="shrink-0 text-[11px] font-black text-amber-300">
                    LV{inst.level}
                  </span>
                </div>

                <div className="mt-0.5 flex items-center gap-1">
                  {Array.from({ length: Math.min(5, inst.stars) }).map((_, i) => (
                    <img
                      key={i}
                      src="/sprites/ui/star-gold.png"
                      alt="Star"
                      className="h-3 w-3 object-contain pixelated"
                    />
                  ))}
                  <img
                    src={`/sprites/ui/class-${def.heroClass}.png`}
                    alt={HERO_CLASS_META[def.heroClass].label}
                    title={HERO_CLASS_META[def.heroClass].label}
                    className="h-4 w-4 object-contain pixelated"
                  />
                  <img
                    src={`/sprites/ui/elem-${def.element}.png`}
                    alt={ELEMENT_META[def.element].label}
                    title={ELEMENT_META[def.element].label}
                    className="h-4 w-4 object-contain pixelated"
                  />
                  {ultReady && (
                    <span className="ml-auto rounded bg-amber-400 px-1.5 text-[9px] font-black text-black animate-pulse">
                      ULT!
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <div className="relative h-3.5 w-full overflow-hidden rounded-sm border border-black/80 bg-black/75">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                      style={{ width: `${hpPct}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow">
                      {formatNum(hp)} / {formatNum(maxHp)}
                    </span>
                  </div>

                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm border border-black/80 bg-black/75">
                    <div
                      className={`h-full transition-all ${
                        ultReady
                          ? "bg-gradient-to-r from-amber-300 via-pink-400 to-sky-300"
                          : "bg-gradient-to-r from-sky-500 to-cyan-300"
                      }`}
                      style={{ width: `${ultPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
