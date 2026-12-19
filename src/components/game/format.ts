import {
  FALLBACK_SPRITE,
  RARITY_META,
  RARITY_ORDER,
} from "@/lib/game-data";
import type { HeroDefinition, Rarity } from "@/types/game";

export function formatNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.floor(n).toLocaleString();
}

export function xpForLevel(level: number): number {
  return Math.max(100, Math.floor(level) * 100);
}

export function rarityRank(rarity: Rarity): number {
  return RARITY_ORDER.indexOf(rarity);
}

export function getHeroSprite(hero?: HeroDefinition): string {
  return hero?.sprite || FALLBACK_SPRITE;
}

export function rarityCardBorder(rarity: Rarity): string {
  switch (rarity) {
    case "divine":
      return "border-2 border-yellow-300 shadow-[0_0_16px_rgba(244,114,182,0.85),inset_0_0_12px_rgba(253,224,71,0.45)] bg-gradient-to-br from-pink-950/95 via-purple-950/95 to-amber-950/95";
    case "secret":
      return "border-2 border-teal-300 shadow-[0_0_15px_rgba(45,212,191,0.8),inset_0_0_10px_rgba(168,85,247,0.4)] bg-gradient-to-br from-teal-950/95 via-indigo-950/95 to-fuchsia-950/95";
    case "mythic":
      return "border-2 border-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.75)] bg-gradient-to-br from-rose-950/95 to-red-950/95";
    case "legend":
      return "border-2 border-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.6)] bg-gradient-to-br from-amber-950/95 to-yellow-950/90";
    case "epic":
      return "border-2 border-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.5)] bg-purple-950/90";
    case "rare":
      return "border-2 border-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.45)] bg-sky-950/90";
    case "uncommon":
      return "border-2 border-emerald-400 bg-emerald-950/90";
    default:
      return "border-2 border-slate-500 bg-slate-900/90";
  }
}

export function rarityTextStyle(rarity: Rarity) {
  return { color: RARITY_META[rarity]?.color ?? "#cbd5e1" };
}
