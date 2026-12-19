import { NextResponse } from "next/server";
import {
  createAnnouncement,
  requireAdminPlayer,
  updateServerEvent,
} from "@/lib/server-game";

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      gemsMult?: number;
      luckMult?: number;
      active?: boolean;
      announce?: boolean;
    };

    const gemsMult = body.gemsMult !== undefined
      ? Math.max(1, Math.min(10, Number(body.gemsMult)))
      : undefined;
    const luckMult = body.luckMult !== undefined
      ? Math.max(1, Math.min(10, Number(body.luckMult)))
      : undefined;

    const serverEvent = await updateServerEvent({
      gemsMult,
      luckMult,
      active: body.active,
    });

    if (body.announce !== false) {
      await createAnnouncement(
        serverEvent.active && (serverEvent.gemsMult > 1 || serverEvent.luckMult > 1)
          ? `Global Event Active: ${serverEvent.gemsMult}x Gems & ${serverEvent.luckMult}x Luck!`
          : "Global Event multipliers reset to 1x.",
        "event"
      );
    }

    return NextResponse.json({ serverEvent });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update event" },
      { status: 500 }
    );
  }
}
