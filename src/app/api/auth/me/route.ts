import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { findPlayerById, toPublicPlayer } from "@/lib/server-game";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, player: null });
  }
  const stored = await findPlayerById(session.playerId);
  if (!stored) {
    return NextResponse.json({ authenticated: false, player: null });
  }
  return NextResponse.json({
    authenticated: true,
    player: toPublicPlayer(stored),
  });
}
