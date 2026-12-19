import { NextResponse } from "next/server";
import { createAnnouncement, requireAdminPlayer } from "@/lib/server-game";
import type { AnnouncementKind } from "@/types/game";

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      message?: string;
      kind?: AnnouncementKind;
    };
    const message = (body.message ?? "").trim();
    if (!message || message.length > 240) {
      return NextResponse.json(
        { error: "Announcement message must be 1-240 characters" },
        { status: 400 }
      );
    }
    const kind: AnnouncementKind =
      body.kind === "event" || body.kind === "pull" || body.kind === "system"
        ? body.kind
        : "admin";

    const announcement = await createAnnouncement(message, kind);
    return NextResponse.json({ announcement });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to broadcast announcement" },
      { status: 500 }
    );
  }
}
