import { NextResponse } from "next/server";
import { SHOP_COSTS } from "@/lib/game-data";
import { requireAuthPlayer, updatePlayer } from "@/lib/server-game";

export async function POST(req: Request) {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as { item?: "speed3x" | "multi50" };
    const player = auth.player;

    if (body.item === "speed3x") {
      if (player.speed3xUnlocked) {
        return NextResponse.json({ error: "3x Speed already unlocked" }, { status: 400 });
      }
      if (player.crystals < SHOP_COSTS.speed3x) {
        return NextResponse.json({ error: "Not enough Event Crystals" }, { status: 400 });
      }
      const updated = await updatePlayer(player.id, {
        crystals: player.crystals - SHOP_COSTS.speed3x,
        speed3xUnlocked: true,
      });
      return NextResponse.json({ player: updated });
    }

    if (body.item === "multi50") {
      if (player.multi50Unlocked) {
        return NextResponse.json({ error: "50x Summon already unlocked" }, { status: 400 });
      }
      if (player.crystals < SHOP_COSTS.multi50) {
        return NextResponse.json({ error: "Not enough Event Crystals" }, { status: 400 });
      }
      const updated = await updatePlayer(player.id, {
        crystals: player.crystals - SHOP_COSTS.multi50,
        multi50Unlocked: true,
      });
      return NextResponse.json({ player: updated });
    }

    return NextResponse.json({ error: "Invalid shop item" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Shop purchase failed" },
      { status: 500 }
    );
  }
}
