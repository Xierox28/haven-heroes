"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SHOP_COSTS } from "@/lib/game-data";
import type { Player } from "@/types/game";
import { formatNum } from "../format";
import { ModalFrame } from "./ModalFrame";

interface EventShopModalProps {
  player: Player;
  onClose: () => void;
  onUpdated: (player: Player) => void;
}

export function EventShopModal({
  player,
  onClose,
  onUpdated,
}: EventShopModalProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const buy = async (item: "speed3x" | "multi50") => {
    setLoading(item);
    setMessage(null);
    try {
      const res = await fetch("/api/game/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item }),
      });
      const data = (await res.json()) as { player?: Player; error?: string };
      if (!res.ok || !data.player) {
        setMessage(data.error ?? "Purchase failed");
        return;
      }
      onUpdated(data.player);
      setMessage("Permanent F2P upgrade unlocked!");
    } catch {
      setMessage("Network error");
    } finally {
      setLoading(null);
    }
  };

  return (
    <ModalFrame
      title="EVENT SHOP"
      subtitle={`Event Crystals: ${formatNum(player.crystals)} — Earned from Boss Waves, Raids & Codes`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      {message && (
        <div className="pixel-panel mb-3 border-pink-400 px-3 py-2 text-center text-xs font-black text-pink-200">
          {message}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="pixel-panel flex flex-col justify-between p-4">
          <div className="flex flex-col items-center text-center">
            <img
              src="/sprites/ui/shop-speed3x.png"
              alt="3x Battle Speed"
              className="h-24 w-24 object-contain pixelated drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]"
            />
            <h3 className="pixel-title mt-2 text-base text-sky-300">
              3x BATTLE SPEED
            </h3>
            <p className="mt-1.5 text-xs font-bold text-slate-200">
              Permanently unlock 3x Auto-Battle speed to farm waves, Seeds, and Gems fast!
            </p>
          </div>
          <div className="mt-4">
            {player.speed3xUnlocked ? (
              <div className="pixel-btn pixel-btn-green w-full cursor-default gap-1.5 py-2 text-xs">
                <CheckCircle2 className="h-4 w-4" /> UNLOCKED
              </div>
            ) : (
              <button
                type="button"
                disabled={loading !== null || player.crystals < SHOP_COSTS.speed3x}
                onClick={() => void buy("speed3x")}
                className="pixel-btn pixel-btn-blue w-full gap-2 py-2 text-xs"
              >
                <img src="/sprites/ui/crystal-pink.png" alt="Crystals" className="h-4 w-4 object-contain pixelated" />
                {loading === "speed3x" ? "UNLOCKING..." : `${SHOP_COSTS.speed3x} CRYSTALS`}
              </button>
            )}
          </div>
        </div>

        <div className="pixel-panel flex flex-col justify-between p-4">
          <div className="flex flex-col items-center text-center">
            <img
              src="/sprites/ui/shop-multi50.png"
              alt="50x Multi-Summon"
              className="h-24 w-24 object-contain pixelated drop-shadow-[0_0_12px_rgba(244,114,182,0.5)]"
            />
            <h3 className="pixel-title mt-2 text-base">
              50x MULTI-SUMMON
            </h3>
            <p className="mt-1.5 text-xs font-bold text-slate-200">
              Permanently unlock 50x Summon pulls to hunt Mythic, Secret, and Divine heroes!
            </p>
          </div>
          <div className="mt-4">
            {player.multi50Unlocked ? (
              <div className="pixel-btn pixel-btn-green w-full cursor-default gap-1.5 py-2 text-xs">
                <CheckCircle2 className="h-4 w-4" /> UNLOCKED
              </div>
            ) : (
              <button
                type="button"
                disabled={loading !== null || player.crystals < SHOP_COSTS.multi50}
                onClick={() => void buy("multi50")}
                className="pixel-btn pixel-btn-gold w-full gap-2 py-2 text-xs text-white"
              >
                <img src="/sprites/ui/crystal-pink.png" alt="Crystals" className="h-4 w-4 object-contain pixelated" />
                {loading === "multi50" ? "UNLOCKING..." : `${SHOP_COSTS.multi50} CRYSTALS`}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}
