"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import {
  ELEMENT_META,
  FALLBACK_SPRITE,
  HERO_CLASS_META,
  RARITY_META,
  RARITY_ORDER,
  STARTER_HEROES,
  computeHeroStats,
  getHeroById,
  getHeroUpgradeCost,
} from "@/lib/game-data";
import type {
  HeroClass,
  HeroDefinition,
  HeroElement,
  Player,
  PlayerGear,
  PlayerHero,
} from "@/types/game";
import { formatNum, rarityCardBorder, rarityRank } from "../format";
import { ModalFrame } from "./ModalFrame";

interface HeroesModalProps {
  player: Player;
  heroes: PlayerHero[];
  gear: PlayerGear[];
  customHeroes: HeroDefinition[];
  onClose: () => void;
  onUpdated: (payload: { player: Player; heroes: PlayerHero[] }) => void;
}

const SLOTS_ORDER = [
  { slot: 2, label: "BACK L", row: "back" as const },
  { slot: 3, label: "BACK R", row: "back" as const },
  { slot: 0, label: "FRONT L", row: "front" as const },
  { slot: 1, label: "FRONT R", row: "front" as const },
];

export function HeroesModal({
  player,
  heroes,
  gear,
  customHeroes,
  onClose,
  onUpdated,
}: HeroesModalProps) {
  const [tab, setTab] = useState<"team" | "collection" | "guide">("team");
  const [selectedId, setSelectedId] = useState<string>(heroes[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<HeroClass | "all">("all");
  const [elemFilter, setElemFilter] = useState<HeroElement | "all">("all");
  const [busy, setBusy] = useState(false);
  const [targetHeroLv, setTargetHeroLv] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [portraitSrc, setPortraitSrc] = useState<string>("");

  const enriched = useMemo(() => {
    return heroes
      .map((inst) => {
        const def = getHeroById(inst.heroId, customHeroes);
        if (!def) return null;
        const eq = gear.filter((g) => g.equippedHeroId === inst.id);
        const stats = computeHeroStats(def, inst, eq);
        return { inst, def, stats };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => {
        const rDiff = rarityRank(b.def.rarity) - rarityRank(a.def.rarity);
        if (rDiff !== 0) return rDiff;
        return b.stats.power - a.stats.power;
      });
  }, [heroes, gear, customHeroes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ def }) => {
      if (classFilter !== "all" && def.heroClass !== classFilter) return false;
      if (elemFilter !== "all" && def.element !== elemFilter) return false;
      if (q && !def.name.toLowerCase().includes(q) && !def.animeRef.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [enriched, query, classFilter, elemFilter]);

  const allCollection = useMemo(() => {
    const map = new Map<string, HeroDefinition>();
    for (const h of STARTER_HEROES) map.set(h.id, h);
    for (const h of customHeroes) map.set(h.id, h);
    return Array.from(map.values()).sort(
      (a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity)
    );
  }, [customHeroes]);

  const ownedCountByHeroId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of heroes) {
      counts.set(h.heroId, (counts.get(h.heroId) ?? 0) + 1);
    }
    return counts;
  }, [heroes]);

  const uniqueOwnedCount = allCollection.filter((h) => ownedCountByHeroId.has(h.id)).length;

  const selected =
    enriched.find((e) => e.inst.id === selectedId) ?? filtered[0] ?? enriched[0] ?? null;

  useEffect(() => {
    if (!selected) {
      setPortraitSrc(FALLBACK_SPRITE);
      return;
    }
    setPortraitSrc(`/sprites/anim/${selected.def.id}-idle.png`);
  }, [selected?.def.id]);

  const dupesForSelected = useMemo(() => {
    if (!selected) return [];
    return heroes.filter(
      (h) =>
        h.id !== selected.inst.id &&
        h.heroId === selected.inst.heroId &&
        h.partySlot === null
    );
  }, [heroes, selected]);

  const runAction = async (body: Record<string, unknown>, successMsg?: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/game/heroes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        player?: Player;
        heroes?: PlayerHero[];
        error?: string;
        seedsGained?: number;
        fusedCount?: number;
      };
      if (!res.ok || !data.player || !data.heroes) {
        setNotice(data.error ?? "Action failed");
        return false;
      }
      onUpdated({ player: data.player, heroes: data.heroes });
      if (data.seedsGained) setNotice(`Sold for +${formatNum(data.seedsGained)} Seeds!`);
      else if (data.fusedCount) setNotice(`Fused +${data.fusedCount} Star(s)!`);
      else if (successMsg) setNotice(successMsg);
      return true;
    } catch {
      setNotice("Network error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const equipBestFour = async () => {
    const frontPool = enriched
      .filter((e) => e.def.heroClass === "tank" || e.def.heroClass === "fighter")
      .sort((a, b) => b.stats.power - a.stats.power);
    const backPool = enriched
      .filter((e) => e.def.heroClass !== "tank" && e.def.heroClass !== "fighter")
      .sort((a, b) => b.stats.power - a.stats.power);

    const picked: Array<{ slot: number; id: string }> = [];
    const used = new Set<string>();
    const takeFrom = (pool: typeof enriched, slot: number) => {
      const cand = pool.find((x) => !used.has(x.inst.id)) ?? enriched.find((x) => !used.has(x.inst.id));
      if (cand) {
        used.add(cand.inst.id);
        picked.push({ slot, id: cand.inst.id });
      }
    };
    takeFrom(frontPool, 0);
    takeFrom(frontPool, 1);
    takeFrom(backPool, 2);
    takeFrom(backPool, 3);

    for (const p of picked) {
      await runAction({ action: "equip", heroInstanceId: p.id, partySlot: p.slot });
    }
    setNotice("Equipped your best 4 heroes (2 Front / 2 Back)!");
  };

  return (
    <ModalFrame
      title="HEROES"
      subtitle={`Team Power: ${formatNum(player.teamPower)} • Seeds: ${formatNum(player.seeds)} • Collection: ${uniqueOwnedCount}/${allCollection.length}`}
      onClose={onClose}
      maxWidth="max-w-6xl"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("team")}
            className={`pixel-btn px-4 py-1.5 text-xs ${
              tab === "team" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            TEAM ({heroes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("collection")}
            className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
              tab === "collection" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            <img src="/sprites/ui/icon-index-book.png" alt="" className="h-4 w-4 object-contain pixelated" />
            COLLECTION ({uniqueOwnedCount}/{allCollection.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("guide")}
            className={`pixel-btn gap-1.5 px-4 py-1.5 text-xs ${
              tab === "guide" ? "pixel-btn-gold" : "pixel-btn-blue opacity-75"
            }`}
          >
            GUIDE
          </button>
        </div>

        {notice && (
          <div className="rounded border-2 border-amber-400 bg-amber-950/75 px-3 py-1 text-xs font-black text-amber-200">
            {notice}
          </div>
        )}
      </div>

      {tab === "guide" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="pixel-panel space-y-3 p-4">
            <h3 className="pixel-title text-base">ELEMENTAL COUNTER (แพ้ทางธาตุ)</h3>
            <p className="text-xs font-bold text-purple-200">
              ชนะทาง: <span className="text-sky-300">+35% DMG (SUPER!)</span> • แพ้ทาง: <span className="text-rose-300">-20% DMG (RES)</span>
            </p>
            <div className="space-y-2.5">
              {[
                { name: "วงจรหลัก (Core Cycle)", items: ["flame", "storm", "water"] as HeroElement[] },
                { name: "วงจรพิเศษ (Special Cycle)", items: ["light", "shadow", "void"] as HeroElement[] },
              ].map((group) => (
                <div key={group.name} className="rounded-lg border border-purple-500/40 bg-black/45 p-3">
                  <div className="mb-2 text-xs font-black text-amber-300">{group.name}</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {group.items.map((el, i) => (
                      <div key={el} className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1a1333] px-2.5 py-1.5">
                          <img src={`/sprites/ui/elem-${el}.png`} alt={el} className="h-6 w-6 object-contain pixelated" />
                          <span className="text-xs font-black uppercase" style={{ color: ELEMENT_META[el].color }}>
                            {ELEMENT_META[el].label}
                          </span>
                        </div>
                        <span className="text-sm font-black text-amber-300">
                          {i < group.items.length - 1 ? "▶" : "↺"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pixel-panel space-y-2.5 p-4">
            <h3 className="pixel-title text-base">HERO CLASSES (บทบาท 5 คลาส)</h3>
            {[
              { cls: "tank" as HeroClass, row: "FRONT", desc: "เลือดสูง ยืนรับดาเมจแถวหน้า ปกป้องเพื่อนแถวหลัง (ศัตรูตีแถวหน้าก่อนเสมอ)" },
              { cls: "fighter" as HeroClass, row: "FRONT", desc: "ตัวทำดาเมจระยะประชิด พลังโจมตีและความอึดสมดุล" },
              { cls: "ranger" as HeroClass, row: "BACK", desc: "ตัวทำดาเมจระยะไกล ATK & Crit สูง ยืนแถวหลังปลอดภัย" },
              { cls: "support" as HeroClass, row: "BACK", desc: "ปล่อยอัลติช่วยเติมเกจอัลติเพื่อนทั้งทีม +15% (BUFF!)" },
              { cls: "healer" as HeroClass, row: "BACK", desc: "ปล่อยอัลติฮีลเลือดเพื่อนทั้งทีม +32% HP" },
            ].map(({ cls, row, desc }) => (
              <div key={cls} className="flex items-center gap-3 rounded-lg border border-purple-500/35 bg-black/45 p-2.5">
                <img src={`/sprites/ui/class-${cls}.png`} alt={cls} className="h-10 w-10 shrink-0 object-contain pixelated" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase" style={{ color: HERO_CLASS_META[cls].color }}>
                      {HERO_CLASS_META[cls].label}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-black text-white ${row === "FRONT" ? "bg-amber-600" : "bg-sky-600"}`}>
                      {row}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-purple-100/90">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "collection" ? (
        <div className="pixel-panel p-3">
          <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5 md:grid-cols-6">
            {allCollection.map((def) => {
              const count = ownedCountByHeroId.get(def.id) ?? 0;
              const owned = count > 0;
              const meta = RARITY_META[def.rarity];
              return (
                <div
                  key={def.id}
                  className={`relative flex flex-col items-center rounded-md p-2 text-center transition ${
                    owned ? rarityCardBorder(def.rarity) : "border-2 border-slate-600/80 bg-[#1c1630]"
                  }`}
                >
                  {owned ? (
                    <span className="absolute right-1 top-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                      x{count}
                    </span>
                  ) : (
                    <span className="absolute right-1 top-1 rounded bg-black/75 p-0.5">
                      <img src="/sprites/ui/icon-lock.png" alt="Locked" className="h-3.5 w-3.5 object-contain pixelated" />
                    </span>
                  )}
                  <img
                    src={def.sprite || FALLBACK_SPRITE}
                    alt={owned ? def.name : "Locked"}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_SPRITE;
                    }}
                    className={`h-14 w-14 object-contain pixelated ${
                      owned ? "" : "brightness-0 invert opacity-25"
                    }`}
                  />
                  <span className={`mt-1 line-clamp-1 text-[10px] font-black ${owned ? "text-white" : "text-slate-300"}`}>
                    {owned ? def.name : "???"}
                  </span>
                  <span className="text-[9px] font-black uppercase" style={{ color: owned ? meta.color : "#94a3b8" }}>
                    {meta.label}
                  </span>
                  {owned && (
                    <div className="mt-0.5 flex items-center gap-1">
                      <img src={`/sprites/ui/class-${def.heroClass}.png`} alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                      <img src={`/sprites/ui/elem-${def.element}.png`} alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="pixel-panel mb-3 p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-300">
                <span>EQUIPPED TEAM</span>
                <span className="flex items-center gap-1 rounded border border-amber-500/40 bg-black/50 px-2 py-0.5 text-white">
                  <img src="/sprites/ui/power-bolt.png" alt="Power" className="h-3.5 w-3.5 object-contain pixelated" />
                  {formatNum(player.teamPower)}
                </span>
              </div>
              <button
                type="button"
                disabled={busy || enriched.length === 0}
                onClick={() => void equipBestFour()}
                className="pixel-btn pixel-btn-green px-3 py-1 text-[11px]"
              >
                EQUIP BEST 4
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {SLOTS_ORDER.map(({ slot, label, row }) => {
                const occ = enriched.find((e) => e.inst.partySlot === slot);
                const isSel = occ && selected?.inst.id === occ.inst.id;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      if (occ) {
                        setSelectedId(occ.inst.id);
                      } else if (selected && !busy) {
                        void runAction(
                          { action: "equip", heroInstanceId: selected.inst.id, partySlot: slot },
                          `Placed ${selected.def.name} in ${label}`
                        );
                      }
                    }}
                    className={`relative flex items-center gap-2 rounded-md border-2 p-2 text-left transition ${
                      occ
                        ? rarityCardBorder(occ.def.rarity)
                        : "border-dashed border-purple-400/50 bg-black/40 hover:border-amber-300"
                    } ${isSel ? "ring-2 ring-white" : ""}`}
                  >
                    <span
                      className={`absolute left-1 top-1 rounded px-1 text-[8px] font-black text-white ${
                        row === "front" ? "bg-amber-600" : "bg-sky-600"
                      }`}
                    >
                      {label}
                    </span>
                    {occ ? (
                      <>
                        <img
                          src={occ.def.sprite || FALLBACK_SPRITE}
                          alt={occ.def.name}
                          className="mt-2 h-12 w-12 shrink-0 object-contain pixelated"
                        />
                        <div className="min-w-0 flex-1 pt-2">
                          <div className="truncate text-[11px] font-black text-white">{occ.def.name}</div>
                          <div className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
                            <span>Lv.{occ.inst.level}</span>
                            <img src={`/sprites/ui/class-${occ.def.heroClass}.png`} alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                            <img src={`/sprites/ui/elem-${occ.def.element}.png`} alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="w-full py-3 text-center text-[10px] font-black text-purple-300/80">
                        TAP TO PLACE
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_395px]">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[160px] flex-1">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search hero..."
                    className="w-full rounded border-2 border-amber-500/45 bg-[#0d0a1a] py-1.5 pl-8 pr-2 text-xs font-bold text-white outline-none focus:border-amber-300"
                  />
                </div>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value as HeroClass | "all")}
                  className="rounded border-2 border-amber-500/45 bg-[#0d0a1a] px-2.5 py-1.5 text-xs font-black text-amber-200"
                >
                  <option value="all">CLASS: ALL</option>
                  {(Object.keys(HERO_CLASS_META) as HeroClass[]).map((c) => (
                    <option key={c} value={c}>{HERO_CLASS_META[c].label.toUpperCase()}</option>
                  ))}
                </select>
                <select
                  value={elemFilter}
                  onChange={(e) => setElemFilter(e.target.value as HeroElement | "all")}
                  className="rounded border-2 border-amber-500/45 bg-[#0d0a1a] px-2.5 py-1.5 text-xs font-black text-sky-200"
                >
                  <option value="all">ELEM: ALL</option>
                  {(Object.keys(ELEMENT_META) as HeroElement[]).map((el) => (
                    <option key={el} value={el}>{ELEMENT_META[el].label.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div className="grid max-h-[44vh] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                {filtered.map(({ inst, def, stats }) => {
                  const isSel = selected?.inst.id === inst.id;
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => setSelectedId(inst.id)}
                      className={`relative flex flex-col items-center rounded-md p-1.5 text-center transition ${rarityCardBorder(
                        def.rarity
                      )} ${isSel ? "ring-2 ring-white scale-[1.02]" : "opacity-90 hover:opacity-100"}`}
                    >
                      {inst.partySlot !== null && (
                        <span className="absolute right-1 top-1 rounded bg-emerald-500 p-0.5 text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                      <span className="absolute left-1 top-1 text-[9px] font-black text-amber-300">
                        Lv{inst.level}
                      </span>
                      <img
                        src={def.sprite || FALLBACK_SPRITE}
                        alt={def.name}
                        onError={(e) => { e.currentTarget.src = FALLBACK_SPRITE; }}
                        className="mt-2 h-14 w-14 object-contain pixelated"
                      />
                      <span className="mt-0.5 line-clamp-1 text-[10px] font-black text-white">
                        {def.name}
                      </span>
                      <div className="mt-0.5 flex items-center gap-1">
                        <img src={`/sprites/ui/class-${def.heroClass}.png`} alt="" className="h-4 w-4 object-contain pixelated" />
                        <img src={`/sprites/ui/elem-${def.element}.png`} alt="" className="h-4 w-4 object-contain pixelated" />
                        <span className="text-[9px] font-bold text-slate-300">{formatNum(stats.power)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selected ? (
              <div className="pixel-panel flex flex-col justify-between p-3.5">
                <div>
                  <div className="flex items-center gap-3">
                    <div className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-lg ${rarityCardBorder(selected.def.rarity)}`}>
                      <img
                        src={portraitSrc || selected.def.sprite || FALLBACK_SPRITE}
                        alt={selected.def.name}
                        onError={() => {
                          const fallback = selected.def.sprite || FALLBACK_SPRITE;
                          if (portraitSrc !== fallback) {
                            setPortraitSrc(fallback);
                          } else {
                            setPortraitSrc(FALLBACK_SPRITE);
                          }
                        }}
                        className="h-20 w-20 object-contain pixelated animate-float"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white">{selected.def.name}</div>
                      <div className="text-[10px] font-black uppercase" style={{ color: RARITY_META[selected.def.rarity].color }}>
                        {RARITY_META[selected.def.rarity].label} • {selected.def.animeRef}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <img src={`/sprites/ui/class-${selected.def.heroClass}.png`} alt="" className="h-5 w-5 object-contain pixelated" />
                        <img src={`/sprites/ui/elem-${selected.def.element}.png`} alt="" className="h-5 w-5 object-contain pixelated" />
                        <span className="text-[10px] font-black text-amber-300">Lv.{selected.inst.level}</span>
                        <span className="flex items-center gap-0.5 text-[10px] font-black text-fuchsia-300">
                          <img src="/sprites/ui/star-gold.png" alt="" className="h-3 w-3 object-contain pixelated" />
                          {selected.inst.stars >= 6 ? "MAX LB" : `LB ${Math.max(0, selected.inst.stars - 1)}/5`}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] font-bold text-slate-300">
                        <span style={{ color: HERO_CLASS_META[selected.def.heroClass].color }}>
                          {HERO_CLASS_META[selected.def.heroClass].label}
                        </span>{" "}
                        ({HERO_CLASS_META[selected.def.heroClass].preferredRow.toUpperCase()}) • Beats{" "}
                        <span className="text-sky-300">
                          {ELEMENT_META[ELEMENT_META[selected.def.element].beats].label}
                        </span>{" "}
                        • Weak{" "}
                        <span className="text-rose-300">
                          {ELEMENT_META[ELEMENT_META[selected.def.element].weakTo].label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-1.5 rounded border border-amber-500/30 bg-black/50 p-2 text-center text-[11px] font-black">
                    <div><div className="text-[9px] text-slate-400">ATK</div><div className="text-white">{formatNum(selected.stats.atk)}</div></div>
                    <div><div className="text-[9px] text-slate-400">HP</div><div className="text-emerald-300">{formatNum(selected.stats.hp)}</div></div>
                    <div><div className="text-[9px] text-slate-400">PWR</div><div className="text-amber-300">{formatNum(selected.stats.power)}</div></div>
                  </div>

                  <div className="mt-2 rounded border border-purple-500/35 bg-purple-950/40 p-2">
                    <div className="text-[11px] font-black text-pink-300">
                      ULT: {selected.def.skill.name} ({selected.def.skill.multiplier}x)
                    </div>
                    <p className="mt-0.5 text-[10px] text-purple-200/85">{selected.def.skill.description}</p>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {selected.inst.partySlot !== null && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction({ action: "unequip", heroInstanceId: selected.inst.id }, "Removed from team")}
                        className="pixel-btn pixel-btn-crimson col-span-2 py-1 text-[11px]"
                      >
                        REMOVE FROM TEAM
                      </button>
                    )}
                    {SLOTS_ORDER.map(({ slot, label }) => (
                      <button
                        key={slot}
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction({ action: "equip", heroInstanceId: selected.inst.id, partySlot: slot }, `Placed in ${label}`)}
                        className={`pixel-btn py-1 text-[10px] ${
                          selected.inst.partySlot === slot ? "pixel-btn-green" : "pixel-btn-blue opacity-85"
                        }`}
                      >
                        {selected.inst.partySlot === slot ? `✓ ${label}` : label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-amber-500/30 pt-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={busy || player.seeds < getHeroUpgradeCost(selected.inst.level)}
                      onClick={() => void runAction({ action: "levelup", heroInstanceId: selected.inst.id, levels: 1 }, "Leveled up +1!")}
                      className="pixel-btn pixel-btn-gold gap-1 py-1.5 text-[10px]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction({ action: "levelup", heroInstanceId: selected.inst.id, levels: 5 }, "Leveled up +5!")}
                      className="pixel-btn pixel-btn-gold gap-1 py-1.5 text-[10px]"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction({ action: "levelup", heroInstanceId: selected.inst.id, levels: 10 }, "Leveled up +10!")}
                      className="pixel-btn pixel-btn-green gap-1 py-1.5 text-[10px]"
                    >
                      +10
                    </button>
                  </div>
                  <div className="text-center text-[10px] font-bold text-amber-200/85">
                    Next Lv Cost: {formatNum(getHeroUpgradeCost(selected.inst.level))} Seeds
                  </div>
                  {(() => {
                    const parsed = Math.floor(Number(targetHeroLv));
                    const valid = Number.isFinite(parsed) && parsed > selected.inst.level;
                    const clamped = valid ? Math.min(selected.inst.level + 200, parsed) : 0;
                    let cost = 0;
                    if (valid) {
                      for (let lv = selected.inst.level; lv < clamped; lv++) {
                        cost += getHeroUpgradeCost(lv);
                      }
                    }
                    const canAfford = valid && player.seeds >= cost;
                    return (
                      <div className="flex items-center gap-1.5 rounded border border-amber-500/40 bg-black/45 p-1.5">
                        <input
                          type="number"
                          min={selected.inst.level + 1}
                          value={targetHeroLv}
                          onChange={(e) => setTargetHeroLv(e.target.value)}
                          placeholder={`Lv ${selected.inst.level + 10}`}
                          className="w-20 rounded border border-purple-500/50 bg-[#0d0a1a] px-2 py-1 text-xs font-black text-white outline-none focus:border-amber-400"
                        />
                        <div className={`min-w-0 flex-1 truncate text-[10px] font-black ${canAfford ? "text-emerald-300" : valid ? "text-rose-400" : "text-slate-400"}`}>
                          {valid ? `${formatNum(cost)} Seeds` : "Enter target Lv"}
                        </div>
                        <button
                          type="button"
                          disabled={busy || !canAfford}
                          onClick={() => {
                            void runAction(
                              { action: "levelup", heroInstanceId: selected.inst.id, targetLevel: clamped },
                              `Upgraded to Lv.${clamped}!`
                            );
                            setTargetHeroLv("");
                          }}
                          className="pixel-btn pixel-btn-green px-2.5 py-1 text-[10px]"
                        >
                          GO → {valid ? clamped : "LV"}
                        </button>
                      </div>
                    );
                  })()}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={busy || dupesForSelected.length === 0 || selected.inst.stars >= 10}
                      onClick={() => void runAction({ action: "fuse", heroInstanceId: selected.inst.id })}
                      className="pixel-btn pixel-btn-blue gap-1 py-1.5 text-[10px]"
                    >
                      <img src="/sprites/ui/icon-fuse.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                      FUSE ({dupesForSelected.length})
                    </button>
                    <button
                      type="button"
                      disabled={busy || selected.inst.partySlot !== null}
                      onClick={() => void runAction({ action: "sell", heroInstanceId: selected.inst.id })}
                      className="pixel-btn pixel-btn-crimson gap-1 py-1.5 text-[10px]"
                    >
                      <img src="/sprites/ui/icon-sell.png" alt="" className="h-3.5 w-3.5 object-contain pixelated" />
                      +{formatNum(RARITY_META[selected.def.rarity].sellSeeds * selected.inst.stars)}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </ModalFrame>
  );
}
