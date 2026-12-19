import { NextResponse } from "next/server";
import { getHeroById } from "@/lib/game-data";
import {
  getCustomHeroes,
  getRedeemCode,
  hasRedeemedCode,
  insertPlayerHeroes,
  recordCodeRedemption,
  requireAuthPlayer,
  updatePlayer,
} from "@/lib/server-game";
import type { PlayerHero } from "@/types/game";

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as { code?: string };
    const codeStr = (body.code ?? "").trim().toUpperCase();
    if (!codeStr) {
      return NextResponse.json({ error: "Enter a redeem code" }, { status: 400 });
    }

    const codeObj = await getRedeemCode(codeStr);
    if (!codeObj || !codeObj.active) {
      return NextResponse.json({ error: "Invalid or inactive code" }, { status: 404 });
    }
    if (codeObj.expiresAt && new Date(codeObj.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: "Code has expired" }, { status: 400 });
    }
    if (codeObj.uses >= codeObj.maxUses) {
      return NextResponse.json({ error: "Code usage limit reached" }, { status: 400 });
    }

    const player = auth.player;
    const already = await hasRedeemedCode(player.id, codeObj.code);
    if (already) {
      return NextResponse.json({ error: "You already redeemed this code" }, { status: 409 });
    }

    const rewards = codeObj.rewards ?? {};
    let addedHero: PlayerHero | null = null;
    if (rewards.heroId) {
      const customHeroes = await getCustomHeroes(true);
      if (getHeroById(rewards.heroId, customHeroes)) {
        const inserted = await insertPlayerHeroes(player.id, [{ heroId: rewards.heroId }]);
        addedHero = inserted[0] ?? null;
      }
    }

    await recordCodeRedemption(player.id, codeObj.code);
    const updated = await updatePlayer(player.id, {
      seeds: player.seeds + Math.max(0, Math.floor(rewards.seeds ?? 0)),
      gems: player.gems + Math.max(0, Math.floor(rewards.gems ?? 0)),
      crystals: player.crystals + Math.max(0, Math.floor(rewards.crystals ?? 0)),
    });

    return NextResponse.json({
      player: updated,
      rewards,
      addedHero,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Redeem failed" },
      { status: 500 }
    );
  }
}
