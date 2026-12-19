"use client";

import { Swords, Users } from "lucide-react";
import type { GameModalType } from "./TopHud";

interface LeftSidebarProps {
  activeModal: GameModalType;
  heroCount: number;
  gearCount: number;
  onSelect: (modal: GameModalType) => void;
}

export function LeftSidebar({
  activeModal,
  heroCount,
  gearCount,
  onSelect,
}: LeftSidebarProps) {
  const items: Array<{
    id: GameModalType;
    label: string;
    icon: React.ReactNode;
    btnClass: string;
    badge?: number;
  }> = [
    {
      id: "play",
      label: "PLAY",
      icon: <Swords className="h-6 w-6" />,
      btnClass: "pixel-btn-crimson",
    },
    {
      id: "heroes",
      label: "HEROES",
      icon: <Users className="h-6 w-6" />,
      btnClass: "pixel-btn-blue",
      badge: heroCount,
    },
    {
      id: "gear",
      label: "GEAR",
      icon: <img src="/sprites/ui/bag.png" alt="Gear" className="h-7 w-7 object-contain pixelated" />,
      btnClass: "pixel-btn-gold",
      badge: gearCount,
    },
    {
      id: "shop",
      label: "SHOP",
      icon: <img src="/sprites/ui/crystal-pink.png" alt="Shop" className="h-7 w-7 object-contain pixelated" />,
      btnClass: "pixel-btn-crimson",
    },
    {
      id: "ranks",
      label: "RANKS",
      icon: <img src="/sprites/ui/trophy.png" alt="Ranks" className="h-7 w-7 object-contain pixelated" />,
      btnClass: "pixel-btn-green",
    },
    {
      id: "codes",
      label: "CODES",
      icon: <img src="/sprites/ui/gift.png" alt="Codes" className="h-7 w-7 object-contain pixelated" />,
      btnClass: "pixel-btn-blue",
    },
  ];

  return (
    <div className="pointer-events-auto absolute left-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
      {items.map((item) => {
        const isActive = activeModal === item.id;
        return (
          <button
            key={item.label}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`pixel-btn ${item.btnClass} relative h-[64px] w-[72px] flex-col gap-0.5 p-1 ${
              isActive ? "ring-2 ring-amber-300 scale-105" : ""
            }`}
          >
            {item.icon}
            <span className="text-[10px] font-black leading-none tracking-wider">
              {item.label}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full border border-white/90 bg-rose-600 px-1.5 py-0.5 text-[10px] font-black leading-none text-white shadow">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
