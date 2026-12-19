"use client";

import { useState, useMemo, useEffect } from "react";
import { Sparkles, RotateCcw, Save, Check, AlertTriangle } from "lucide-react";
import type { Banner, GachaRates, HeroDefinition, Rarity } from "@/types/game";
import {
  DEFAULT_BANNER,
  DEFAULT_GACHA_RATES,
  RARITY_META,
  RARITY_ORDER,
  STARTER_HEROES,
} from "@/lib/game-data";

interface Props {
  banner: Banner;
  customHeroes: HeroDefinition[];
  onSave: (banner: Banner) => Promise<void>;
}

export function BannersTab({ banner, customHeroes, onSave }: Props) {
  const [name, setName] = useState(banner.name);
  const [costGems, setCostGems] = useState(banner.costGems);
  const [pityMythic, setPityMythic] = useState(banner.pityMythic);
  const [active, setActive] = useState(banner.active);
  const [featured, setFeatured] = useState<string[]>(banner.featuredHeroIds);
  const [rates, setRates] = useState<GachaRates>({ ...banner.rates });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(banner.name);
    setCostGems(banner.costGems);
    setPityMythic(banner.pityMythic);
    setActive(banner.active);
    setFeatured(banner.featuredHeroIds);
    setRates({ ...banner.rates });
  }, [banner]);

  const allHeroes = useMemo(
    () => [...STARTER_HEROES, ...customHeroes],
    [customHeroes]
  );

  const totalRate = useMemo(
    () =>
      RARITY_ORDER.reduce((sum, r) => sum + (Number(rates[r]) || 0), 0),
    [rates]
  );

  const rateValid = Math.abs(totalRate - 100) < 0.001;

  const toggleFeatured = (id: string) => {
    setFeatured((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const normalizeRates = () => {
    if (totalRate <= 0) {
      setRates({ ...DEFAULT_GACHA_RATES });
      return;
    }
    const next = { ...rates };
    let running = 0;
    RARITY_ORDER.forEach((r, i) => {
      if (i === RARITY_ORDER.length - 1) {
        next[r] = Number(Math.max(0, 100 - running).toFixed(4));
      } else {
        const val = Number((((Number(rates[r]) || 0) / totalRate) * 100).toFixed(4));
        next[r] = val;
        running += val;
      }
    });
    setRates(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...banner,
        name: name.trim() || DEFAULT_BANNER.name,
        costGems: Math.max(1, Number(costGems) || 100),
        pityMythic: Math.max(1, Number(pityMythic) || 5000),
        active,
        featuredHeroIds: featured,
        rates,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <label className="block md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300/90">
            Active Banner Name
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border-2 border-purple-500/30 bg-[#120e1e] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
          />
        </label>

        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-300/90">
            Gem Cost (1x Pull)
          </span>
          <input
            type="number"
            min={1}
            value={costGems}
            onChange={(e) => setCostGems(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border-2 border-purple-500/30 bg-[#120e1e] px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
          />
        </label>

        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-300/90">
            Mythic Pity Threshold
          </span>
          <input
            type="number"
            min={1}
            value={pityMythic}
            onChange={(e) => setPityMythic(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border-2 border-purple-500/30 bg-[#120e1e] px-3 py-2 text-sm text-white outline-none focus:border-rose-400"
          />
        </label>
      </div>

      <div className="pixel-panel rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
              8-Tier Rarity Drop Rates (%)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                rateValid
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
              }`}
            >
              {rateValid ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              Total: {totalRate.toFixed(4).replace(/\.?0+$/, "")}%
            </span>
            {!rateValid && (
              <button
                type="button"
                onClick={normalizeRates}
                className="pixel-btn pixel-btn-gold px-2.5 py-0.5 text-xs"
              >
                Normalize 100%
              </button>
            )}
            <button
              type="button"
              onClick={() => setRates({ ...DEFAULT_GACHA_RATES })}
              className="pixel-btn pixel-btn-blue gap-1 px-2.5 py-0.5 text-xs"
            >
              <RotateCcw className="h-3 w-3" /> Defaults
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RARITY_ORDER.map((r: Rarity) => {
            const meta = RARITY_META[r];
            return (
              <div
                key={r}
                className="rounded-lg border-2 p-2.5"
                style={{
                  borderColor: `${meta.borderColor}66`,
                  backgroundColor: `${meta.bgColor}cc`,
                }}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className="text-xs font-extrabold uppercase tracking-wide"
                    style={{ color: meta.color }}
                  >
                    {meta.label}
                  </span>
                  <span className="text-[10px] text-white/50">%</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={rates[r]}
                  onChange={(e) =>
                    setRates((prev) => ({
                      ...prev,
                      [r]: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded border border-white/15 bg-black/40 px-2 py-1.5 text-sm font-bold text-white outline-none focus:border-amber-400"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="pixel-panel rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
            Featured Hero IDs ({featured.length} selected)
          </h3>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-purple-200">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Banner Active
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {allHeroes.map((h) => {
            const selected = featured.includes(h.id);
            const meta = RARITY_META[h.rarity];
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => toggleFeatured(h.id)}
                className={`flex items-center gap-2 rounded-lg border-2 px-2.5 py-2 text-left transition ${
                  selected
                    ? "border-amber-400 bg-amber-500/15 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                    : "border-white/10 bg-[#1a142a] hover:border-purple-400/40"
                }`}
              >
                <img
                  src={h.sprite}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = h.fallbackSprite;
                  }}
                  alt={h.name}
                  className="pixelated h-8 w-8 shrink-0 rounded bg-black/40 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">
                    {h.name}
                  </div>
                  <div
                    className="text-[10px] font-bold uppercase"
                    style={{ color: meta.color }}
                  >
                    {meta.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving || !rateValid}
          onClick={handleSave}
          className="pixel-btn pixel-btn-gold gap-2 px-6 py-2 text-sm"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Banner Settings"}
        </button>
      </div>
    </div>
  );
}
