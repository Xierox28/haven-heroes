import { NextResponse } from "next/server";
import { buildGameState, requireAuthPlayer } from "@/lib/server-game";

export async function GET() {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  const state = await buildGameState(auth.player.id);
  if (!state) {
    return NextResponse.json({ error: "Player state not found" }, { status: 404 });
  }
  return NextResponse.json(state);
}
