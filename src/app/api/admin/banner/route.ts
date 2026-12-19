import { NextResponse } from "next/server";
import { RARITY_ORDER } from "@/lib/game-data";
import {
  getActiveBanner,
  requireAdminPlayer,
  upsertBanner,
} from "@/lib/server-game";
import type { Banner, GachaRates } from "@/types/game";

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as Partial<Banner>;
    const current = await getActiveBanner();

    const nextRates: GachaRates = { ...current.rates };
    if (body.rates && typeof body.rates === "object") {
      for (const r of RARITY_ORDER) {
        const val = Number(body.rates[r]);
        if (Number.isFinite(val) && val >= 0) {
          nextRates[r] = val;
        }
      }
    }

    const totalRate = RARITY_ORDER.reduce((acc, r) => acc + (nextRates[r] ?? 0), 0);
    if (totalRate <= 0) {
      return NextResponse.json({ error: "Total gacha rate must be > 0" }, { status: 400 });
    }

    const saved = await upsertBanner({
      id: body.id?.trim() || current.id,
      name: body.name?.trim() || current.name,
      active: body.active !== undefined ? Boolean(body.active) : current.active,
      rates: nextRates,
      pityMythic: Math.max(10, Math.floor(Number(body.pityMythic ?? current.pityMythic))),
      featuredHeroIds: Array.isArray(body.featuredHeroIds)
        ? body.featuredHeroIds.map(String)
        : current.featuredHeroIds,
      costGems: Math.max(1, Math.floor(Number(body.costGems ?? current.costGems))),
    });

    return NextResponse.json({ banner: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update banner" },
      { status: 500 }
    );
  }
}
