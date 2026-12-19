import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import {
  countPlayers,
  createPlayer,
  findPlayerByUsername,
} from "@/lib/server-game";

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";

    if (!USERNAME_RE.test(username)) {
      return NextResponse.json(
        { error: "Username must be 3-20 characters (letters, numbers, _ or -)." },
        { status: 400 }
      );
    }
    if (password.length < 4 || password.length > 72) {
      return NextResponse.json(
        { error: "Password must be 4-72 characters." },
        { status: 400 }
      );
    }

    const existing = await findPlayerByUsername(username);
    if (existing) {
      return NextResponse.json({ error: "Username already taken." }, { status: 409 });
    }

    const total = await countPlayers();
    const adminEnv = (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
    const isAdmin = total === 0 || (Boolean(adminEnv) && username.toLowerCase() === adminEnv);

    const passwordHash = await hashPassword(password);
    const player = await createPlayer({
      username,
      passwordHash,
      role: isAdmin ? "admin" : "player",
    });

    const res = NextResponse.json({ player }, { status: 201 });
    setSessionCookie(res, {
      playerId: player.id,
      username: player.username,
      role: player.role,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
