import { NextResponse } from "next/server";
import {
  computeIdleRewards,
  requireAuthPlayer,
  toPublicPlayer,
  updatePlayer,
} from "@/lib/server-game";

export async function POST() {
  const auth = await requireAuthPlayer();
  if (auth.error) return auth.error;

  try {
    const player = auth.player;
    const calc = computeIdleRewards(player);
    if (calc.minutes < 1) {
      return NextResponse.json({
        player: toPublicPlayer(player),
        rewards: { gems: 0, seeds: 0, xp: 0 },
        minutes: 0,
      });
    }

    let nextLevel = player.level;
    let nextXp = player.xp + calc.xp;
    while (nextXp >= nextLevel * 100) {
      nextXp -= nextLevel * 100;
      nextLevel += 1;
    }

    const now = new Date().toISOString();
    const updated = await updatePlayer(player.id, {
      level: nextLevel,
      xp: nextXp,
      gems: player.gems + calc.gems,
      seeds: player.seeds + calc.seeds,
      lastIdleClaimAt: now,
      lastOnlineAt: now,
    });

    return NextResponse.json({
      player: updated,
      rewards: {
        gems: calc.gems,
        seeds: calc.seeds,
        xp: calc.xp,
      },
      minutes: calc.minutes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Idle claim failed" },
      { status: 500 }
    );
  }
}
