"use client";

import { useState } from "react";
import { Ticket, Plus, Power } from "lucide-react";
import type { RedeemCode, RedeemRewards } from "@/types/game";

interface Props {
  codes: RedeemCode[];
  onCreate: (payload: {
    code: string;
    rewards: RedeemRewards;
    maxUses: number;
    active: boolean;
  }) => Promise<void>;
  onToggle: (code: string, active: boolean) => Promise<void>;
}

export function CodesTab({ codes, onCreate, onToggle }: Props) {
  const [code, setCode] = useState("");
  const [gems, setGems] = useState(500);
  const [crystals, setCrystals] = useState(10);
  const [seeds, setSeeds] = useState(1000);
  const [maxUses, setMaxUses] = useState(100);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setBusy(true);
    try {
      const rewards: RedeemRewards = {};
      if (gems > 0) rewards.gems = gems;
      if (crystals > 0) rewards.crystals = crystals;
      if (seeds > 0) rewards.seeds = seeds;
      await onCreate({
        code: clean,
        rewards,
        maxUses: Math.max(1, Number(maxUses) || 1),
        active,
      });
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="pixel-panel rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <Ticket className="h-4 w-4 text-amber-400" />
          <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
            Create Redeem Code
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="block lg:col-span-2">
            <span className="text-[11px] font-bold uppercase text-amber-300">
              Code String
            </span>
            <input
              type="text"
              required
              placeholder="HAVEN2026"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 font-mono text-sm uppercase text-white outline-none focus:border-amber-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-sky-300">
              Gems
            </span>
            <input
              type="number"
              min={0}
              value={gems}
              onChange={(e) => setGems(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-pink-300">
              Crystals
            </span>
            <input
              type="number"
              min={0}
              value={crystals}
              onChange={(e) => setCrystals(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-pink-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-yellow-200">
              Seeds
            </span>
            <input
              type="number"
              min={0}
              value={seeds}
              onChange={(e) => setSeeds(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-yellow-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-purple-200">
              Max Uses
            </span>
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-purple-400"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-purple-200">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Active Immediately
          </label>

          <button
            type="submit"
            disabled={busy || !code.trim()}
            className="pixel-btn pixel-btn-gold gap-1.5 px-5 py-1.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            Create Code
          </button>
        </div>
      </form>

      <div className="pixel-panel overflow-x-auto rounded-xl border-2 border-amber-400/30 bg-[#120e1e]/90">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-purple-500/25 bg-[#1b1530] text-[11px] uppercase tracking-wider text-purple-200">
            <tr>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Rewards</th>
              <th className="px-4 py-2.5 text-right">Uses</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-500/15">
            {codes.map((c) => (
              <tr key={c.code} className="hover:bg-purple-500/10">
                <td className="px-4 py-2.5 font-mono font-extrabold text-amber-300">
                  {c.code}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {c.rewards.gems ? (
                      <span className="rounded bg-sky-500/20 px-2 py-0.5 font-bold text-sky-300">
                        +{c.rewards.gems.toLocaleString()} Gems
                      </span>
                    ) : null}
                    {c.rewards.crystals ? (
                      <span className="rounded bg-pink-500/20 px-2 py-0.5 font-bold text-pink-300">
                        +{c.rewards.crystals.toLocaleString()} Crystals
                      </span>
                    ) : null}
                    {c.rewards.seeds ? (
                      <span className="rounded bg-yellow-500/20 px-2 py-0.5 font-bold text-yellow-200">
                        +{c.rewards.seeds.toLocaleString()} Seeds
                      </span>
                    ) : null}
                    {c.rewards.heroId ? (
                      <span className="rounded bg-purple-500/25 px-2 py-0.5 font-bold text-purple-200">
                        Hero: {c.rewards.heroId}
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-white/90">
                  {c.uses} / {c.maxUses}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      c.active
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-600/30 text-slate-400"
                    }`}
                  >
                    {c.active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onToggle(c.code, !c.active);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className={`pixel-btn gap-1 px-2.5 py-0.5 text-[11px] ${
                      c.active ? "pixel-btn-crimson" : "pixel-btn-green"
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {c.active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
            {codes.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-purple-300/60"
                >
                  No redeem codes created yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
