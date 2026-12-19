"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Repeat, Sparkles } from "lucide-react";
import {
  FALLBACK_SPRITE,
  RARITY_META,
  RARITY_ORDER,
  SHOP_COSTS,
  STARTER_HEROES,
  getHeroById,
} from "@/lib/game-data";
import type {
  Banner,
  GlobalAnnouncement,
  HeroDefinition,
  Player,
  PlayerHero,
  Rarity,
  ServerEvent,
  SummonResultItem,
} from "@/types/game";
import { formatNum, rarityCardBorder } from "../format";
import { ModalFrame } from "./ModalFrame";

interface SummonModalProps {
  player: Player;
  heroes: PlayerHero[];
  banner: Banner;
  customHeroes: HeroDefinition[];
  serverEvent: ServerEvent;
  onClose: () => void;
  onOpenShop: () => void;
  onSummonSuccess: (payload: {
    player: Player;
    addedHeroes: PlayerHero[];
    announcements: GlobalAnnouncement[];
  }) => void;
}

const AUTO_SELL_OPTIONS: Rarity[] = ["common", "uncommon", "rare"];
const HIGH_RARITIES: Rarity[] = ["mythic", "secret", "divine"];

function getStarCount(rarity: Rarity): number {
  switch (rarity) {
    case "divine":
      return 6;
    case "secret":
      return 6;
    case "mythic":
      return 5;
    case "legend":
      return 4;
    default:
      return 3;
  }
}

export function SummonModal({
  player,
  heroes,
  banner,
  customHeroes,
  serverEvent,
  onClose,
  onOpenShop,
  onSummonSuccess,
}: SummonModalProps) {
  const [tab, setTab] = useState<"standard" | "index">("standard");
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [showOdds, setShowOdds] = useState(false);
  const [skipAnim, setSkipAnim] = useState(false);
  const [results, setResults] = useState<SummonResultItem[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [flashRarity, setFlashRarity] = useState<Rarity | null>(null);
  const [featuredArtSrc, setFeaturedArtSrc] = useState<string>(FALLBACK_SPRITE);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [autoSell, setAutoSell] = useState<Record<Rarity, boolean>>({
    common: false,
    uncommon: false,
    rare: false,
    epic: false,
    legend: false,
    mythic: false,
    secret: false,
    divine: false,
  });
  const [autoSummon, setAutoSummon] = useState(false);
  const [autoCount, setAutoCount] = useState<1 | 10 | 50>(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const storageKey = `haven_index_${player.id}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setDiscoveredIds(parsed);
      }
    } catch {}
  }, [storageKey]);

  const allHeroes = useMemo(() => {
    const merged = [...STARTER_HEROES, ...customHeroes];
    return merged.sort(
      (a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity)
    );
  }, [customHeroes]);

  const featuredHeroes = useMemo(() => {
    const list = banner.featuredHeroIds
      .map((id) => getHeroById(id, customHeroes))
      .filter((h): h is HeroDefinition => Boolean(h));
    if (list.length > 0) return list;
    return STARTER_HEROES.slice(0, 4);
  }, [banner.featuredHeroIds, customHeroes]);

  const featuredHero = featuredHeroes[featuredIdx % featuredHeroes.length] ?? featuredHeroes[0];

  useEffect(() => {
    if (!featuredHero) return;
    setFeaturedArtSrc(`/sprites/anim/${featuredHero.id}-ult.png`);
  }, [featuredHero?.id]);

  const ownedHeroIds = useMemo(() => {
    const set = new Set<string>(discoveredIds);
    for (const h of heroes) set.add(h.heroId);
    return set;
  }, [heroes, discoveredIds]);

  const collectedCount = useMemo(
    () => allHeroes.filter((h) => ownedHeroIds.has(h.id)).length,
    [allHeroes, ownedHeroIds]
  );

  const pityMax = Math.max(1, banner.pityMythic || 5000);
  const pityPct = Math.min(100, (player.pityMythic / pityMax) * 100);
  const superCost = SHOP_COSTS.superSummon10 ?? 80;

  useEffect(() => {
    if (results.length === 0) return;
    if (skipAnim) {
      setRevealedCount(results.length);
      return;
    }
    if (revealedCount >= results.length) return;
    const stepMs = results.length > 20 ? 35 : results.length > 5 ? 75 : 140;
    const timer = setTimeout(() => {
      setRevealedCount((c) => Math.min(results.length, c + 1));
    }, stepMs);
    return () => clearTimeout(timer);
  }, [results, revealedCount, skipAnim]);

  const doSummon = async (count: 1 | 10 | 50, currency: "gems" | "crystals" = "gems") => {
    if (currency === "gems" && count === 50 && !player.multi50Unlocked) {
      onOpenShop();
      return;
    }
    if (busyRef.current) return;

    if (currency === "crystals") {
      if (player.crystals < superCost) {
        setError(`Need ${superCost} Event Crystals`);
        setAutoSummon(false);
        return;
      }
    } else {
      const cost = banner.costGems * count;
      if (player.gems < cost) {
        setError(`Need ${formatNum(cost)} Gems`);
        setAutoSummon(false);
        return;
      }
    }

    busyRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const autoSellRarities = AUTO_SELL_OPTIONS.filter((r) => autoSell[r]);
      const payload =
        currency === "crystals"
          ? { count: 10, currency: "crystals", autoSellRarities }
          : { count, currency: "gems", autoSellRarities };
      const res = await fetch("/api/game/summon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        player?: Player;
        results?: SummonResultItem[];
        addedHeroes?: PlayerHero[];
        announcements?: GlobalAnnouncement[];
      };
      if (!res.ok || !data.player) {
        setError(data.error ?? "Summon failed");
        setAutoSummon(false);
        return;
      }
      const pulled = data.results ?? [];
      setResults(pulled);
      setRevealedCount(skipAnim ? pulled.length : 0);
      setTab("standard");

      const topPull = pulled.reduce<Rarity | null>((best, item) => {
        if (!HIGH_RARITIES.includes(item.rarity)) return best;
        if (!best) return item.rarity;
        return RARITY_ORDER.indexOf(item.rarity) > RARITY_ORDER.indexOf(best)
          ? item.rarity
          : best;
      }, null);

      if (topPull) {
        setFlashRarity(topPull);
        setTimeout(() => setFlashRarity(null), 1350);
      }

      if (pulled.length > 0) {
        setDiscoveredIds((prev) => {
          const next = Array.from(new Set([...prev, ...pulled.map((r) => r.heroId)]));
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
      onSummonSuccess({
        player: data.player,
        addedHeroes: data.addedHeroes ?? [],
        announcements: data.announcements ?? [],
      });
    } catch {
      setError("Network error during summon");
      setAutoSummon(false);
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!autoSummon) return;
    const timer = setInterval(() => {
      if (!busyRef.current) {
        void doSummon(autoCount, "gems");
      }
    }, 1050);
    return () => clearInterval(timer);
  });

  const visibleResults = skipAnim ? results : results.slice(0, revealedCount);

  return (
    <ModalFrame
      title={banner.name || "SUMMON"}
      subtitle={`Gems: ${formatNum(player.gems)} • Crystals: ${formatNum(player.crystals)}${
        serverEvent.active && serverEvent.luckMult > 1 ? ` • ${serverEvent.luckMult}x LUCK EVENT!` : ""
      }`}
      onClose={() => {
        setAutoSummon(false);
        onClose();
      }}
      maxWidth="max-w-6xl"
    >
      <div className="relative flex flex-col gap-3">
        {flashRarity && (
          <div className="animate-banner-pop pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-lg border-4 border-amber-300 bg-gradient-to-br from-fuchsia-950/90 via-purple-950/85 to-amber-950/90 backdrop-blur-xs">
            <div className="text-center">
              <div
                className="pixel-title text-4xl drop-shadow-[0_6px_0_#09070f]"
                style={{ color: RARITY_META[flashRarity].color }}
              >
                {RARITY_META[flashRarity].label} PULL!
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("standard")}
              className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
                tab === "standard" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <img src="/sprites/ui/summon-orb.png" alt="" className="h-4 w-4 object-contain pixelated" />
              STANDARD
            </button>
            <button
              type="button"
              onClick={() => setTab("index")}
              className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
                tab === "index" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
              }`}
            >
              <img src="/sprites/ui/icon-index-book.png" alt="" className="h-4 w-4 object-contain pixelated" />
              INDEX ({collectedCount}/{allHeroes.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOdds((v) => !v)}
              className={`pixel-btn px-3 py-1.5 text-[11px] ${
                showOdds ? "pixel-btn-gold" : "pixel-btn-blue"
              }`}
            >
              {showOdds ? "HIDE ODDS" : "SHOW ODDS"}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded border-2 border-rose-400 bg-rose-950/85 px-3 py-1.5 text-center text-xs font-black text-rose-200">
            {error}
          </div>
        )}

        {tab === "index" ? (
          <div className="pixel-panel p-3">
            <div className="grid max-h-[54vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5 md:grid-cols-6">
              {allHeroes.map((h) => {
                const owned = ownedHeroIds.has(h.id);
                const meta = RARITY_META[h.rarity];
                return (
                  <div
                    key={h.id}
                    className={`relative flex flex-col items-center rounded-md p-2 text-center transition ${
                      owned
                        ? rarityCardBorder(h.rarity)
                        : "border-2 border-slate-600/80 bg-[#1c1630]"
                    }`}
                  >
                    {owned ? (
                      <span className="absolute right-1 top-1 rounded bg-emerald-500 p-0.5 text-white">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    ) : (
                      <span className="absolute right-1 top-1 rounded bg-black/75 p-0.5">
                        <img src="/sprites/ui/icon-lock.png" alt="Locked" className="h-3.5 w-3.5 object-contain pixelated" />
                      </span>
                    )}
                    <div className="flex h-12 w-12 items-center justify-center rounded bg-black/30">
                      <img
                        src={h.sprite || FALLBACK_SPRITE}
                        alt={owned ? h.name : "Locked hero"}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SPRITE;
                        }}
                        className={`h-12 w-12 object-contain pixelated ${
                          owned ? "" : "brightness-0 invert opacity-25"
                        }`}
                      />
                    </div>
                    <span className={`mt-1 line-clamp-1 text-[10px] font-black ${owned ? "text-white" : "text-slate-300"}`}>
                      {owned ? h.name : "???"}
                    </span>
                    <span className="text-[9px] font-black uppercase" style={{ color: owned ? meta.color : "#94a3b8" }}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 lg:grid-cols-[1fr_290px]">
              <div className="pixel-panel relative min-h-[250px] overflow-hidden p-3 sm:p-4">
                {results.length === 0 ? (
                  <div className="grid h-full items-center gap-3 sm:grid-cols-[1fr_220px]">
                    <div className="flex flex-col justify-between gap-3">
                      <div>
                        <span
                          className="inline-block rounded border px-2 py-0.5 text-[10px] font-black uppercase"
                          style={{
                            borderColor: RARITY_META[featuredHero.rarity].color,
                            color: RARITY_META[featuredHero.rarity].color,
                            backgroundColor: "rgba(0,0,0,0.55)",
                          }}
                        >
                          FEATURED {RARITY_META[featuredHero.rarity].label}
                        </span>
                        <h3 className="pixel-title mt-1.5 text-xl sm:text-2xl">
                          {featuredHero.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-1">
                          {Array.from({ length: getStarCount(featuredHero.rarity) }).map((_, i) => (
                            <img
                              key={i}
                              src="/sprites/ui/star-gold.png"
                              alt=""
                              className="h-4 w-4 object-contain pixelated"
                            />
                          ))}
                          <span className="ml-1 text-[11px] font-black text-purple-200">
                            {featuredHero.animeRef}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="flex items-center gap-1 rounded border border-purple-500/40 bg-black/50 px-2 py-0.5 text-[10px] font-black text-white">
                            <img src={`/sprites/ui/class-${featuredHero.heroClass}.png`} alt="" className="h-4 w-4 object-contain pixelated" />
                            {featuredHero.heroClass.toUpperCase()}
                          </span>
                          <span className="flex items-center gap-1 rounded border border-purple-500/40 bg-black/50 px-2 py-0.5 text-[10px] font-black text-white">
                            <img src={`/sprites/ui/elem-${featuredHero.element}.png`} alt="" className="h-4 w-4 object-contain pixelated" />
                            {featuredHero.element.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 rounded border border-amber-500/40 bg-black/45 p-2">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded ${rarityCardBorder(featuredHero.rarity)}`}>
                          <img
                            src={featuredHero.sprite || FALLBACK_SPRITE}
                            alt={featuredHero.name}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_SPRITE;
                            }}
                            className="h-10 w-10 object-contain pixelated"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[9px] font-black uppercase text-amber-300">
                            YOU SUMMON AS
                          </div>
                          <div className="truncate text-xs font-black text-white">
                            {featuredHero.title}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {featuredHeroes.slice(0, 4).map((h, i) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => setFeaturedIdx(i)}
                            className={`rounded border-2 p-0.5 transition ${
                              i === featuredIdx % featuredHeroes.length
                                ? "border-amber-300 bg-amber-500/20 scale-105"
                                : "border-purple-500/40 bg-black/50 opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={h.sprite || FALLBACK_SPRITE}
                              alt={h.name}
                              className="h-9 w-9 object-contain pixelated"
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative flex h-52 items-center justify-center">
                      <div
                        className="absolute inset-4 rounded-full opacity-55 blur-2xl"
                        style={{ backgroundColor: featuredHero.auraColor || RARITY_META[featuredHero.rarity].color }}
                      />
                      <img
                        src={featuredArtSrc}
                        alt={featuredHero.name}
                        onError={() => {
                          const fb = featuredHero.sprite || FALLBACK_SPRITE;
                          if (featuredArtSrc !== fb) {
                            setFeaturedArtSrc(fb);
                          } else {
                            setFeaturedArtSrc(FALLBACK_SPRITE);
                          }
                        }}
                        className="relative z-10 h-48 w-48 object-contain pixelated animate-float drop-shadow-[0_8px_16px_rgba(0,0,0,0.85)]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-amber-300">
                        SUMMON RESULTS ({visibleResults.length}/{results.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setResults([])}
                        className="pixel-btn pixel-btn-blue px-2.5 py-0.5 text-[10px]"
                      >
                        BANNER
                      </button>
                    </div>
                    <div className="grid max-h-[250px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                      {visibleResults.map((item, idx) => {
                        const def = getHeroById(item.heroId, customHeroes);
                        return (
                          <div
                            key={`${item.heroId}-${idx}`}
                            className={`relative flex flex-col items-center rounded-md p-1.5 text-center transition-all ${rarityCardBorder(
                              item.rarity
                            )}`}
                          >
                            {item.isNew && !item.autoSold && (
                              <span className="absolute left-1 top-1 rounded bg-amber-400 px-1 text-[8px] font-black text-black">
                                NEW
                              </span>
                            )}
                            {item.autoSold && (
                              <span className="absolute right-1 top-1 rounded bg-emerald-500 px-1 text-[8px] font-black text-white">
                                +{item.seedsGained}
                              </span>
                            )}
                            <img
                              src={def?.sprite || FALLBACK_SPRITE}
                              alt={def?.name || item.heroId}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_SPRITE;
                              }}
                              className="h-12 w-12 object-contain pixelated"
                            />
                            <span className="mt-0.5 line-clamp-1 text-[10px] font-black text-white">
                              {def?.name ?? item.heroId}
                            </span>
                            <span
                              className="text-[9px] font-black uppercase"
                              style={{ color: RARITY_META[item.rarity].color }}
                            >
                              {RARITY_META[item.rarity].label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="pixel-panel p-3">
                  <div className="text-[10px] font-black uppercase text-rose-400">
                    GUARANTEED MYTHIC
                  </div>
                  <div className="mt-0.5 text-lg font-black text-amber-300">
                    {player.pityMythic.toLocaleString()} / {pityMax.toLocaleString()}
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded border border-rose-500/60 bg-black/70">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 via-pink-400 to-amber-300 transition-all"
                      style={{ width: `${pityPct}%` }}
                    />
                  </div>
                </div>

                {showOdds && (
                  <div className="pixel-panel p-3">
                    <div className="mb-1.5 text-[10px] font-black uppercase text-amber-300">
                      8-TIER DROP RATES
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RARITY_ORDER.map((r) => (
                        <div
                          key={r}
                          className="flex items-center justify-between rounded border border-white/10 bg-black/45 px-2 py-1 text-[10px] font-black"
                        >
                          <span style={{ color: RARITY_META[r].color }}>
                            {RARITY_META[r].label}
                          </span>
                          <span className="text-slate-200">{banner.rates[r] ?? 0}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pixel-panel p-3">
                  <div className="mb-1.5 text-[10px] font-black uppercase text-purple-200">
                    AUTO-SELL LOW RARITIES
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {AUTO_SELL_OPTIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setAutoSell((prev) => ({ ...prev, [r]: !prev[r] }))}
                        className={`flex flex-col items-center rounded border-2 py-1 text-[10px] font-black leading-tight ${
                          autoSell[r]
                            ? "border-emerald-300 bg-emerald-600/85 text-white"
                            : "border-slate-600 bg-slate-900 text-slate-300"
                        }`}
                      >
                        <span>{RARITY_META[r].label}</span>
                        <span className="text-[9px] opacity-80">{autoSell[r] ? "ON" : "OFF"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => void doSummon(1, "gems")}
                className="pixel-btn pixel-btn-blue flex-col py-2"
              >
                <span className="flex items-center gap-1 text-sm font-black">
                  <Sparkles className="h-4 w-4" /> x1
                </span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-sky-100">
                  <img src="/sprites/ui/gem-blue.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                  {formatNum(banner.costGems)}
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => void doSummon(10, "gems")}
                className="pixel-btn pixel-btn-gold flex-col py-2"
              >
                <span className="flex items-center gap-1 text-sm font-black">
                  <Sparkles className="h-4 w-4" /> x10
                </span>
                <span className="flex items-center gap-1 text-[10px] font-bold">
                  <img src="/sprites/ui/gem-blue.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                  {formatNum(banner.costGems * 10)}
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => void doSummon(50, "gems")}
                className={`pixel-btn flex-col py-2 ${
                  player.multi50Unlocked ? "pixel-btn-green" : "pixel-btn-blue opacity-70"
                }`}
              >
                <span className="flex items-center gap-1 text-sm font-black">
                  {player.multi50Unlocked ? (
                    <img src="/sprites/ui/shop-multi50.png" alt="" className="h-4 w-4 object-contain pixelated" />
                  ) : (
                    <img src="/sprites/ui/icon-lock.png" alt="" className="h-4 w-4 object-contain pixelated" />
                  )}
                  x50
                </span>
                <span className="text-[10px] font-bold">
                  {player.multi50Unlocked
                    ? `${formatNum(banner.costGems * 50)} GEMS`
                    : "UNLOCK IN SHOP"}
                </span>
              </button>

              <button
                type="button"
                disabled={loading || player.crystals < superCost}
                onClick={() => void doSummon(10, "crystals")}
                className="pixel-btn pixel-btn-crimson relative flex-col py-2"
              >
                <span className="absolute -right-1 -top-2 rounded border border-yellow-200 bg-yellow-400 px-1.5 py-0.5 text-[8px] font-black text-black">
                  5x LUCK!
                </span>
                <span className="text-sm font-black">SUPER x10</span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-pink-100">
                  <img src="/sprites/ui/crystal-pink.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                  {superCost}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSkipAnim((v) => !v)}
                className={`pixel-btn px-3 py-1.5 text-[11px] ${
                  skipAnim ? "pixel-btn-green" : "pixel-btn-blue opacity-80"
                }`}
              >
                SKIP ANIMATION: {skipAnim ? "ON" : "OFF"}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoSummon((v) => !v)}
                  className={`pixel-btn gap-1.5 px-3 py-1.5 text-[11px] ${
                    autoSummon ? "pixel-btn-green animate-pulse" : "pixel-btn-blue opacity-85"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  AUTO SUMMON: {autoSummon ? "ON" : "OFF"}
                </button>
                <select
                  value={autoCount}
                  onChange={(e) => setAutoCount(Number(e.target.value) as 1 | 10 | 50)}
                  className="rounded border-2 border-amber-500/60 bg-[#0d0a1a] px-2 py-1.5 text-xs font-black text-amber-300"
                >
                  <option value={1}>1x</option>
                  <option value={10}>10x</option>
                  {player.multi50Unlocked && <option value={50}>50x</option>}
                </select>
              </div>
            </div>
          </>
        )}
      </div>
    </ModalFrame>
  );
}
