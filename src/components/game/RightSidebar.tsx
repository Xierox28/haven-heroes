"use client";

import { FALLBACK_SPRITE, getHeroById } from "@/lib/game-data";
import type { Banner, HeroDefinition, ServerEvent } from "@/types/game";
import type { GameModalType } from "./TopHud";

interface RightSidebarProps {
  banner: Banner;
  customHeroes: HeroDefinition[];
  serverEvent: ServerEvent;
  onOpenModal: (modal: GameModalType) => void;
}

export function RightSidebar({
  banner,
  customHeroes,
  serverEvent,
  onOpenModal,
}: RightSidebarProps) {
  const featured = getHeroById(banner.featuredHeroIds[0] ?? "zero-two-haven", customHeroes);

  return (
    <div className="haven-hud-right pointer-events-auto absolute right-3 bottom-28 z-20 flex flex-col items-end gap-2.5">
      <button
        type="button"
        onClick={() => onOpenModal("summon")}
        className="pixel-panel group relative flex w-[154px] flex-col items-center overflow-hidden p-1.5 text-center transition hover:brightness-110 active:translate-y-0.5"
      >
        <div className="relative h-[74px] w-full overflow-hidden rounded border border-white/20">
          <img
            src="/sprites/banner-anime-multiverse.webp"
            alt={banner.name}
            onError={(e) => {
              e.currentTarget.src = featured?.sprite || FALLBACK_SPRITE;
            }}
            className="h-full w-full object-cover pixelated"
          />
          <span className="absolute left-1 top-1 rounded bg-pink-600 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white shadow">
            {serverEvent.active && serverEvent.luckMult > 1
              ? `${serverEvent.luckMult}x LUCK!`
              : "LIMITED!"}
          </span>
        </div>
        <span className="mt-1 line-clamp-1 text-[10px] font-black uppercase text-amber-200">
          {banner.name}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onOpenModal("summon")}
        className="pixel-btn pixel-btn-gold h-[102px] w-[154px] flex-col gap-0.5 p-2 shadow-[0_0_22px_rgba(250,204,21,0.45)]"
      >
        <img
          src="/sprites/ui/summon-orb.png"
          alt="Summon"
          className="h-13 w-13 object-contain pixelated drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
        />
        <span className="text-base font-black tracking-wider leading-none">
          SUMMON
        </span>
      </button>
    </div>
  );
}
