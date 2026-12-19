"use client";

import { useState } from "react";
import type { Player, PlayerHero, RedeemRewards } from "@/types/game";
import { ModalFrame } from "./ModalFrame";

interface RedeemModalProps {
  onClose: () => void;
  onRedeemed: (payload: {
    player: Player;
    rewards: RedeemRewards;
    addedHero: PlayerHero | null;
  }) => void;
}

export function RedeemModal({ onClose, onRedeemed }: RedeemModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/game/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = (await res.json()) as {
        player?: Player;
        rewards?: RedeemRewards;
        addedHero?: PlayerHero | null;
        error?: string;
      };
      if (!res.ok || !data.player) {
        setResult({ ok: false, text: data.error ?? "Invalid code" });
        return;
      }
      const parts: string[] = [];
      if (data.rewards?.gems) parts.push(`+${data.rewards.gems} Gems`);
      if (data.rewards?.crystals) parts.push(`+${data.rewards.crystals} Crystals`);
      if (data.rewards?.seeds) parts.push(`+${data.rewards.seeds} Seeds`);
      if (data.rewards?.heroId) parts.push(`Hero: ${data.rewards.heroId}`);
      setResult({ ok: true, text: `Claimed: ${parts.join(", ") || "Success!"}` });
      setCode("");
      onRedeemed({
        player: data.player,
        rewards: data.rewards ?? {},
        addedHero: data.addedHero ?? null,
      });
    } catch {
      setResult({ ok: false, text: "Network error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalFrame
      title="GIFT CODES"
      subtitle="Enter event or admin codes for free Gems, Crystals & Heroes"
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="pixel-panel p-4">
        <div className="mb-3 flex flex-col items-center text-center">
          <img src="/sprites/ui/gift.png" alt="Gift" className="h-14 w-14 object-contain pixelated animate-float" />
          <p className="mt-1 text-xs font-black text-amber-200">
            CLAIM REWARDS INSTANTLY
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="HAVEN2026"
              className="flex-1 rounded border-2 border-amber-500/60 bg-[#0d0a1a] px-3 py-2 text-sm font-black tracking-wider text-white uppercase outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              disabled={loading}
              className="pixel-btn pixel-btn-green px-4 py-2 text-xs"
            >
              {loading ? "..." : "CLAIM"}
            </button>
          </div>

          {result && (
            <div
              className={`rounded border-2 px-3 py-2 text-center text-xs font-black ${
                result.ok
                  ? "border-emerald-400 bg-emerald-950/80 text-emerald-200"
                  : "border-rose-400 bg-rose-950/80 text-rose-200"
              }`}
            >
              {result.text}
            </div>
          )}
        </form>
      </div>
    </ModalFrame>
  );
}
