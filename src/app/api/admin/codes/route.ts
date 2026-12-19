import { NextResponse } from "next/server";
import {
  getRedeemCode,
  listRedeemCodes,
  requireAdminPlayer,
  upsertRedeemCode,
} from "@/lib/server-game";
import type { RedeemRewards } from "@/types/game";

export async function GET() {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;
  const codes = await listRedeemCodes();
  return NextResponse.json({ codes });
}

export async function POST(req: Request) {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      code?: string;
      rewards?: RedeemRewards;
      maxUses?: number;
      expiresAt?: string | null;
      active?: boolean;
    };

    const codeStr = (body.code ?? "").trim().toUpperCase();
    if (!codeStr || codeStr.length < 3 || codeStr.length > 32) {
      return NextResponse.json({ error: "Code must be 3-32 characters" }, { status: 400 });
    }

    const existing = await getRedeemCode(codeStr);
    const saved = await upsertRedeemCode({
      code: codeStr,
      rewards: body.rewards ?? existing?.rewards ?? { gems: 500 },
      maxUses: Math.max(1, Math.floor(Number(body.maxUses ?? existing?.maxUses ?? 100))),
      uses: existing?.uses ?? 0,
      expiresAt: body.expiresAt !== undefined ? body.expiresAt : (existing?.expiresAt ?? null),
      active: body.active !== undefined ? Boolean(body.active) : (existing?.active ?? true),
    });

    return NextResponse.json({ code: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save redeem code" },
      { status: 500 }
    );
  }
}
