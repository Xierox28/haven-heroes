"use client";

import { useState, useEffect } from "react";
import { PlusCircle, Sparkles } from "lucide-react";
import type { HeroClass, HeroDefinition, HeroElement, Rarity } from "@/types/game";
import { FALLBACK_SPRITE, HERO_CLASS_META, RARITY_META, RARITY_ORDER } from "@/lib/game-data";

const ELEMENTS: HeroElement[] = [
  "flame",
  "void",
  "storm",
  "water",
  "light",
  "shadow",
];

const CLASSES: HeroClass[] = [
  "tank",
  "fighter",
  "ranger",
  "support",
  "healer",
];

function HeroSpriteImg({
  heroId,
  sprite,
  fallback,
  alt,
  className,
}: {
  heroId: string;
  sprite: string;
  fallback: string;
  alt: string;
  className: string;
}) {
  const slug = heroId.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
  const primary = slug ? `/sprites/anim/${slug}-idle.png` : sprite || fallback;
  const [src, setSrc] = useState(primary);
  const [step, setStep] = useState(0);

  useEffect(() => {
    setSrc(primary);
    setStep(0);
  }, [primary]);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (step === 0 && sprite && src !== sprite) {
          setStep(1);
          setSrc(sprite);
        } else if (src !== fallback) {
          setStep(2);
          setSrc(fallback);
        }
      }}
    />
  );
}

interface Props {
  customHeroes: HeroDefinition[];
  onCreate: (hero: HeroDefinition) => Promise<void>;
}

export function CustomHeroesTab({ customHeroes, onCreate }: Props) {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [title, setTitle] = useState("Custom Haven");
  const [animeRef, setAnimeRef] = useState("");
  const [rarity, setRarity] = useState<Rarity>("mythic");
  const [element, setElement] = useState<HeroElement>("flame");
  const [heroClass, setHeroClass] = useState<HeroClass>("fighter");
  const [baseAtk, setBaseAtk] = useState(550);
  const [baseHp, setBaseHp] = useState(4200);
  const [baseAtkSpd, setBaseAtkSpd] = useState(1.35);
  const [skillName, setSkillName] = useState("");
  const [skillMult, setSkillMult] = useState(4.5);
  const [sprite, setSprite] = useState(FALLBACK_SPRITE);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = id
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    if (!slug || !name.trim()) return;

    setBusy(true);
    try {
      const meta = RARITY_META[rarity];
      await onCreate({
        id: slug,
        name: name.trim(),
        title: title.trim() || "Custom Haven",
        animeRef: animeRef.trim() || "Custom Anime",
        rarity,
        element,
        heroClass,
        baseAtk: Math.max(10, Number(baseAtk) || 100),
        baseHp: Math.max(50, Number(baseHp) || 500),
        baseAtkSpd: Math.max(0.5, Number(baseAtkSpd) || 1.2),
        critRate: 0.22,
        critDmg: 2.0,
        sprite: sprite.trim() || FALLBACK_SPRITE,
        fallbackSprite: FALLBACK_SPRITE,
        auraColor: meta.color,
        skill: {
          name: skillName.trim() || "Haven Burst",
          description: "Unleashes a signature custom Haven attack.",
          multiplier: Math.max(1.2, Number(skillMult) || 3.5),
          cooldown: 6.5,
          aoe: true,
        },
        isCustom: true,
      });
      setId("");
      setName("");
      setAnimeRef("");
      setSkillName("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form
        onSubmit={handleSubmit}
        className="pixel-panel lg:col-span-3 rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-amber-400" />
          <h3 className="pixel-title text-sm font-black uppercase tracking-wider text-amber-300">
            Add Custom Haven Hero
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11px] font-bold uppercase text-amber-300">
              Hero ID (slug)
            </span>
            <input
              type="text"
              required
              placeholder="ichigo-haven"
              value={id}
              onChange={(e) => setId(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 font-mono text-sm text-white outline-none focus:border-amber-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-amber-300">
              Hero Name
            </span>
            <input
              type="text"
              required
              placeholder="Ichigo Haven"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-purple-200">
              Anime Source
            </span>
            <input
              type="text"
              required
              placeholder="Bleach"
              value={animeRef}
              onChange={(e) => setAnimeRef(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-purple-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-purple-200">
              Title
            </span>
            <input
              type="text"
              placeholder="Soul Reaper"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-purple-400"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-pink-300">
              Rarity
            </span>
            <select
              value={rarity}
              onChange={(e) => setRarity(e.target.value as Rarity)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-pink-400"
            >
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RARITY_META[r].label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-cyan-300">
              Class
            </span>
            <select
              value={heroClass}
              onChange={(e) => setHeroClass(e.target.value as HeroClass)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
            >
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  {HERO_CLASS_META[c].label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-bold uppercase text-sky-300">
              Element
            </span>
            <select
              value={element}
              onChange={(e) => setElement(e.target.value as HeroElement)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm capitalize text-white outline-none focus:border-sky-400"
            >
              {ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="text-[11px] font-bold uppercase text-rose-300">
              Base ATK
            </span>
            <input
              type="number"
              min={1}
              value={baseAtk}
              onChange={(e) => setBaseAtk(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-rose-400"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase text-emerald-300">
              Base HP
            </span>
            <input
              type="number"
              min={1}
              value={baseHp}
              onChange={(e) => setBaseHp(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase text-amber-300">
              Base SPD
            </span>
            <input
              type="number"
              step="0.05"
              min={0.5}
              value={baseAtkSpd}
              onChange={(e) => setBaseAtkSpd(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block sm:col-span-2">
            <span className="text-[11px] font-bold uppercase text-purple-200">
              Skill Name
            </span>
            <input
              type="text"
              required
              placeholder="Getsuga Tensho"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-purple-400"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase text-purple-200">
              Skill Mult
            </span>
            <input
              type="number"
              step="0.1"
              min={1}
              value={skillMult}
              onChange={(e) => setSkillMult(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-purple-400"
            />
          </label>
        </div>

        <div className="flex items-end gap-3">
          <label className="flex-1">
            <span className="text-[11px] font-bold uppercase text-sky-300">
              Sprite URL (preview tries /sprites/anim/&lt;id&gt;-idle.png first)
            </span>
            <input
              type="text"
              value={sprite}
              onChange={(e) => setSprite(e.target.value)}
              placeholder="/sprites/haven-base.png"
              className="mt-1 w-full rounded-lg border-2 border-purple-500/30 bg-[#1a142a] px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
          </label>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-amber-400/50 bg-black/50">
            <HeroSpriteImg
              heroId={id}
              sprite={sprite.trim() || FALLBACK_SPRITE}
              fallback={FALLBACK_SPRITE}
              alt="Preview"
              className="pixelated h-12 w-12 object-contain"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy || !id.trim() || !name.trim()}
          className="pixel-btn pixel-btn-gold w-full gap-2 py-2 text-sm"
        >
          <Sparkles className="h-4 w-4" />
          {busy ? "Adding Hero..." : "Add Custom Hero"}
        </button>
      </form>

      <div className="pixel-panel lg:col-span-2 rounded-xl border-2 border-amber-400/35 bg-[#120e1e]/90 p-5">
        <h3 className="pixel-title mb-3 text-sm font-black uppercase tracking-wider text-amber-300">
          Custom Heroes ({customHeroes.length})
        </h3>
        <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
          {customHeroes.map((h) => {
            const meta = RARITY_META[h.rarity];
            return (
              <div
                key={h.id}
                className="flex items-center gap-3 rounded-xl border-2 p-3"
                style={{
                  borderColor: `${meta.borderColor}66`,
                  backgroundColor: `${meta.bgColor}aa`,
                }}
              >
                <HeroSpriteImg
                  heroId={h.id}
                  sprite={h.sprite}
                  fallback={h.fallbackSprite || FALLBACK_SPRITE}
                  alt={h.name}
                  className="pixelated h-12 w-12 shrink-0 rounded-lg bg-black/40 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-extrabold text-white">
                      {h.name}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-black uppercase"
                      style={{ color: meta.color, backgroundColor: "rgba(0,0,0,0.4)" }}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-purple-200/80">
                    {h.animeRef} · {HERO_CLASS_META[h.heroClass]?.label ?? h.heroClass} · {h.skill.name}
                  </div>
                  <div className="mt-1 flex gap-3 font-mono text-[11px] text-white/80">
                    <span>ATK {h.baseAtk}</span>
                    <span>HP {h.baseHp}</span>
                    <span>SPD {h.baseAtkSpd}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {customHeroes.length === 0 && (
            <div className="rounded-lg border border-dashed border-purple-500/30 p-6 text-center text-xs text-purple-300/60">
              No custom heroes added yet. Create one using the form!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
