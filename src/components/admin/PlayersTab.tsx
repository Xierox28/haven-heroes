"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Gift,
  Shield,
  Gem,
  Sparkles,
  Sprout,
  UserPlus,
  Hammer,
  Swords,
} from "lucide-react";
import type { HeroDefinition, Player, PlayerRole, Rarity } from "@/types/game";
import {
  RARITY_META,
  RARITY_ORDER,
  STARTER_GEAR,
  STARTER_HEROES,
} from "@/lib/game-data";
import { STORY_STAGE_COUNT } from "@/lib/modes-data";

interface Props {
  players: Player[];
  customHeroes: HeroDefinition[];
  onGrant: (payload: {
    playerId: string;
    gems?: number;
    crystals?: number;
    seeds?: number;
    ore?: number;
    heroId?: string;
    gearId?: string;
    gearRarity?: Rarity;
  }) => Promise<void>;
  onToggleRole: (playerId: string, role: PlayerRole) => Promise<void>;
}

export function PlayersTab({
  players,
  customHeroes,
  onGrant,
  onToggleRole,
}: Props) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(players[0]?.id ?? "");
  const [gems, setGems] = useState(1000);
  const [crystals, setCrystals] = useState(50);
  const [seeds, setSeeds] = useState(5000);
  const [ore, setOre] = useState(250);
  const [heroId, setHeroId] = useState("");
  const [gearId, setGearId] = useState(STARTER_GEAR[0]?.id ?? "");
  const [gearRarity, setGearRarity] = useState<Rarity>("mythic");
  const [busy, setBusy] = useState(false);

  const allHeroes = useMemo(
    () => [...STARTER_HEROES, ...customHeroes],
    [customHeroes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [players, query]);

  const selected =
    players.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300/60" />
          <input
            type="text"
            placeholder="Search username or role..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border-2 border-purple-500/30 bg-[#120e1e] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-amber-400"
          />
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
          {filtered.length} / {players.length} Players
        </span>
      </div>

      <div className="pixel-panel overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="border-b border-amber-400/30 bg-[#1b1530] text-[11px] uppercase tracking-wider text-amber-200">
            <tr>
              <th className="px-3 py-2.5">Username</th>
              <th className="px-3 py-2.5">Role</th>
              <th className="px-3 py-2.5 text-right">Lv</th>
              <th className="px-3 py-2.5 text-right">Best Wave</th>
              <th className="px-3 py-2.5 text-right">Story</th>
              <th className="px-3 py-2.5 text-right">Raids</th>
              <th className="px-3 py-2.5 text-right">Power</th>
              <th className="px-3 py-2.5 text-right">Seeds</th>
              <th className="px-3 py-2.5 text-right">Gems</th>
              <th className="px-3 py-2.5 text-right">Crystals</th>
              <th className="px-3 py-2.5 text-right">Ore</th>
              <th className="px-3 py-2.5 text-right">Pity</th>
              <th className="px-3 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-500/15">
            {filtered.map((p) => {
              const isSelected = selected?.id === p.id;
              return (
                <tr
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`cursor-pointer transition ${
                    isSelected
                      ? "bg-amber-500/15"
                      : "hover:bg-purple-500/10"
                  }`}
                >
                  <td className="px-3 py-2.5 font-bold text-white">
                    {p.username}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        p.role === "admin"
                          ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                          : "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                      }`}
                    >
                      {p.role}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-white/90">
                    {p.level}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-amber-300">
                    {p.bestWave}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-cyan-300">
                    {p.storyProgress ?? 0}/{STORY_STAGE_COUNT}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-rose-300">
                    {p.raidWins ?? 0}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-emerald-300">
                    {p.teamPower.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-yellow-200">
                    {p.seeds.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-sky-300">
                    {p.gems.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-pink-300">
                    {p.crystals.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-orange-300">
                    {(p.ore ?? 0).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-rose-200">
                    {p.pityMythic.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      disabled={busy}
                      title="Toggle Admin Role"
                      onClick={(e) => {
                        e.stopPropagation();
                        runAction(() =>
                          onToggleRole(
                            p.id,
                            p.role === "admin" ? "player" : "admin"
                          )
                        );
                      }}
                      className={`pixel-btn ${
                        p.role === "admin" ? "pixel-btn-crimson" : "pixel-btn-blue"
                      } gap-1 px-2 py-0.5 text-[10px]`}
                    >
                      <Shield className="h-3 w-3" />
                      {p.role === "admin" ? "Demote" : "Admin"}
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={13}
                  className="px-4 py-8 text-center text-sm text-purple-300/60"
                >
                  No players found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="pixel-panel p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-amber-400" />
              <h3 className="pixel-title text-sm">
                Grant Rewards to {selected.username}
              </h3>
            </div>
            <span className="font-mono text-[11px] text-purple-300/70">
              ID: {selected.id}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-sky-300">
                  <Gem className="h-3 w-3" /> Gems
                </span>
                <input
                  type="number"
                  value={gems}
                  onChange={(e) => setGems(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2.5 py-1.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => onGrant({ playerId: selected.id, gems }))
                }
                className="pixel-btn pixel-btn-blue px-3 py-1 text-xs"
              >
                +Gems
              </button>
            </div>

            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-pink-300">
                  <Sparkles className="h-3 w-3" /> Crystals
                </span>
                <input
                  type="number"
                  value={crystals}
                  onChange={(e) => setCrystals(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2.5 py-1.5 text-sm text-white outline-none focus:border-pink-400"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => onGrant({ playerId: selected.id, crystals }))
                }
                className="pixel-btn pixel-btn-crimson px-3 py-1 text-xs"
              >
                +Crys
              </button>
            </div>

            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-yellow-200">
                  <Sprout className="h-3 w-3" /> Seeds
                </span>
                <input
                  type="number"
                  value={seeds}
                  onChange={(e) => setSeeds(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2.5 py-1.5 text-sm text-white outline-none focus:border-yellow-400"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => onGrant({ playerId: selected.id, seeds }))
                }
                className="pixel-btn pixel-btn-green px-3 py-1 text-xs"
              >
                +Seeds
              </button>
            </div>

            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-orange-300">
                  <Hammer className="h-3 w-3" /> Ore
                </span>
                <input
                  type="number"
                  value={ore}
                  onChange={(e) => setOre(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2.5 py-1.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => onGrant({ playerId: selected.id, ore }))
                }
                className="pixel-btn pixel-btn-gold px-3 py-1 text-xs"
              >
                +Ore
              </button>
            </div>
          </div>

          <div className="grid gap-3 border-t border-purple-500/20 pt-3 lg:grid-cols-2">
            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-amber-300">
                  <UserPlus className="h-3 w-3" /> Grant Hero
                </span>
                <select
                  value={heroId}
                  onChange={(e) => setHeroId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2 py-1.5 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value="">Select hero...</option>
                  {allHeroes.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.rarity})
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busy || !heroId}
                onClick={() =>
                  runAction(() => onGrant({ playerId: selected.id, heroId }))
                }
                className="pixel-btn pixel-btn-gold px-4 py-1 text-xs"
              >
                Grant Hero
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label className="flex-1 min-w-[140px]">
                <span className="flex items-center gap-1 text-[11px] font-bold text-cyan-300">
                  <Swords className="h-3 w-3" /> Grant Gear
                </span>
                <select
                  value={gearId}
                  onChange={(e) => setGearId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2 py-1.5 text-sm text-white outline-none focus:border-cyan-400"
                >
                  {STARTER_GEAR.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.slot})
                    </option>
                  ))}
                </select>
              </label>
              <label className="w-32">
                <span className="text-[11px] font-bold text-pink-300">
                  Rarity
                </span>
                <select
                  value={gearRarity}
                  onChange={(e) => setGearRarity(e.target.value as Rarity)}
                  className="mt-1 w-full rounded-lg border border-purple-500/35 bg-[#100c1b] px-2 py-1.5 text-sm text-white outline-none focus:border-pink-400"
                >
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {RARITY_META[r].label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busy || !gearId}
                onClick={() =>
                  runAction(() =>
                    onGrant({ playerId: selected.id, gearId, gearRarity })
                  )
                }
                className="pixel-btn pixel-btn-blue px-4 py-1 text-xs"
              >
                Grant Gear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
