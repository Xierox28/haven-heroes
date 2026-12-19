import { NextResponse } from "next/server";
import {
  getActiveBanner,
  getAnnouncements,
  getCustomHeroes,
  getOnlineCount,
  getServerEvent,
  listPlayers,
  listRedeemCodes,
  requireAdminPlayer,
} from "@/lib/server-game";

export async function GET() {
  const auth = await requireAdminPlayer();
  if (auth.error) return auth.error;

  const [banner, serverEvent, codes, customHeroes, players, announcements, onlineCount] =
    await Promise.all([
      getActiveBanner(),
      getServerEvent(),
      listRedeemCodes(),
      getCustomHeroes(false),
      listPlayers(50),
      getAnnouncements(20),
      getOnlineCount(),
    ]);

  return NextResponse.json({
    banner,
    serverEvent,
    codes,
    customHeroes,
    players,
    announcements,
    onlineCount,
  });
}
