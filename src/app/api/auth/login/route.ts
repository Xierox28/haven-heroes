import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import {
  findPlayerByUsername,
  toPublicPlayer,
  updatePlayer,
} from "@/lib/server-game";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password required." }, { status: 400 });
    }

    const stored = await findPlayerByUsername(username);
    if (!stored) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    const ok = await verifyPassword(password, stored.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    const updated =
      (await updatePlayer(stored.id, { lastOnlineAt: new Date().toISOString() })) ??
      toPublicPlayer(stored);

    const res = NextResponse.json({ player: updated });
    setSessionCookie(res, {
      playerId: updated.id,
      username: updated.username,
      role: updated.role,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
