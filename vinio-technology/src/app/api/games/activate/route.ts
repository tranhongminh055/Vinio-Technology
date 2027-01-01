import { NextRequest, NextResponse } from "next/server";
import { activateSteamGameHub } from "@/lib/steam-catalog";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { steamAppId?: number; name?: string };
    const steamAppId = Number(body.steamAppId);
    if (!steamAppId || Number.isNaN(steamAppId)) {
      return NextResponse.json({ error: "Thiếu Steam AppID hợp lệ." }, { status: 400 });
    }
    const game = await activateSteamGameHub(steamAppId, body.name);
    return NextResponse.json({ game });
  } catch (err) {
    console.error("Activate Steam game hub error:", err);
    return NextResponse.json({ error: "Không thể kích hoạt Game Hub." }, { status: 500 });
  }
}

