"use client";

import { useMemo, useState } from "react";
import { Swords } from "lucide-react";
import type { LeaderboardEntry } from "@/types/game";
import { formatNum } from "../format";
import { ModalFrame } from "./ModalFrame";

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  currentPlayerId: string;
  onClose: () => void;
}

export function LeaderboardModal({
  entries,
  currentPlayerId,
  onClose,
}: LeaderboardModalProps) {
  const [sortBy, setSortBy] = useState<"power" | "wave">("power");

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) =>
      sortBy === "power"
        ? b.teamPower - a.teamPower || b.bestWave - a.bestWave
        : b.bestWave - a.bestWave || b.teamPower - a.teamPower
    );
  }, [entries, sortBy]);

  return (
    <ModalFrame
      title="LEADERBOARD"
      subtitle="Top Haven Masters across the realm"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSortBy("power")}
          className={`pixel-btn gap-1.5 py-2 text-xs ${
            sortBy === "power" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
          }`}
        >
          <img src="/sprites/ui/power-bolt.png" alt="Power" className="h-4 w-4 object-contain pixelated" />
          TEAM POWER
        </button>
        <button
          type="button"
          onClick={() => setSortBy("wave")}
          className={`pixel-btn gap-1.5 py-2 text-xs ${
            sortBy === "wave" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
          }`}
        >
          <Swords className="h-4 w-4" />
          BEST WAVE
        </button>
      </div>

      <div className="space-y-2">
        {sorted.map((entry, idx) => {
          const isMe = entry.id === currentPlayerId;
          return (
            <div
              key={entry.id}
              className={`pixel-panel flex items-center justify-between px-3 py-2 text-xs ${
                isMe ? "ring-2 ring-amber-300" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                {idx === 0 ? (
                  <img src="/sprites/ui/rank-gold.png" alt="#1" className="h-9 w-9 object-contain pixelated" />
                ) : idx === 1 ? (
                  <img src="/sprites/ui/rank-silver.png" alt="#2" className="h-9 w-9 object-contain pixelated" />
                ) : idx === 2 ? (
                  <img src="/sprites/ui/rank-bronze.png" alt="#3" className="h-9 w-9 object-contain pixelated" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded border-2 border-amber-500/40 bg-black/50 text-xs font-black text-amber-200">
                    #{idx + 1}
                  </span>
                )}
                <div>
                  <div className="text-sm font-black text-white drop-shadow-[0_1px_0_#09070f]">
                    {entry.username} {isMe && <span className="text-amber-300">(YOU)</span>}
                  </div>
                  <div className="text-[10px] font-black text-purple-200">
                    LV {entry.level}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-right font-black">
                <div>
                  <div className="text-[9px] text-purple-300">BEST WAVE</div>
                  <div className="text-sky-300">{entry.bestWave}</div>
                </div>
                <div className="min-w-[74px]">
                  <div className="text-[9px] text-purple-300">POWER</div>
                  <div className="text-amber-300">{formatNum(entry.teamPower)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
