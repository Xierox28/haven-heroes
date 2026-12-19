import { NextResponse } from "next/server";
import { FALLBACK_SPRITE, RARITY_ORDER } from "@/lib/game-data";
import {
  getCustomHeroes,
  requireAdminPlayer,
  upsertCustomHero,
} from "@/lib/server-game";
import type { HeroClass, HeroDefinition, HeroElement, Rarity } from "@/types/game";

const VALID_ELEMENTS = new Set<HeroElement>([
  "flame",
  "void",
  "storm",
  "water",
  "light",
  "shadow",
]);

const VALID_CLASSES = new Set<HeroClass>([
  "tank",
  "fighter",
  "ranger",
  "support",
  "healer",
]);

export async function GET() {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;
  const customHeroes = await getCustomHeroes(false);
  return NextResponse.json({ customHeroes });
}

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as Partial<HeroDefinition> & { active?: boolean };
    const name = (body.name ?? "").trim();
    if (!name) {
      return NextResponse.json({ error: "Hero name is required" }, { status: 400 });
    }

    const id =
      (body.id ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-") ||
      `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

    const rarity: Rarity = RARITY_ORDER.includes(body.rarity as Rarity)
      ? (body.rarity as Rarity)
      : "legend";
    const element: HeroElement = VALID_ELEMENTS.has(body.element as HeroElement)
      ? (body.element as HeroElement)
      : "light";
    const heroClass: HeroClass = VALID_CLASSES.has(body.heroClass as HeroClass)
      ? (body.heroClass as HeroClass)
      : "fighter";

    const hero: HeroDefinition = {
      id,
      name,
      title: body.title?.trim() || "Custom Haven",
      animeRef: body.animeRef?.trim() || "Custom",
      rarity,
      element,
      heroClass,
      baseAtk: Math.max(10, Math.floor(Number(body.baseAtk ?? 300))),
      baseHp: Math.max(100, Math.floor(Number(body.baseHp ?? 2500))),
      baseAtkSpd: Math.max(0.5, Number(body.baseAtkSpd ?? 1.3)),
      critRate: Math.max(0.05, Math.min(0.9, Number(body.critRate ?? 0.2))),
      critDmg: Math.max(1.2, Number(body.critDmg ?? 2.0)),
      sprite: body.sprite?.trim() || FALLBACK_SPRITE,
      fallbackSprite: FALLBACK_SPRITE,
      auraColor: body.auraColor?.trim() || "#f472b6",
      skill: {
        name: body.skill?.name?.trim() || "Haven Burst",
        description: body.skill?.description?.trim() || "Unleashes a custom anime finisher.",
        multiplier: Math.max(1.5, Number(body.skill?.multiplier ?? 3.5)),
        cooldown: Math.max(2, Number(body.skill?.cooldown ?? 6.5)),
        aoe: Boolean(body.skill?.aoe ?? true),
      },
      isCustom: true,
    };

    const saved = await upsertCustomHero(hero, body.active !== false);
    return NextResponse.json({ hero: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save custom hero" },
      { status: 500 }
    );
  }
}
