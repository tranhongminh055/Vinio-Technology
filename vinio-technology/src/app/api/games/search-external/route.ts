import { NextRequest, NextResponse } from "next/server";
import { searchSteamStoreCatalog } from "@/lib/steam-catalog";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const external = await searchSteamStoreCatalog(q);
  const appIds = external.map((g) => g.steamAppId);
  const existing = appIds.length
    ? await prisma.game.findMany({
        where: { steamAppId: { in: appIds } },
        select: { steamAppId: true, slug: true, activeModCount: true },
      })
    : [];
  const existingMap = new Map(existing.map((e) => [e.steamAppId, e]));

  const results = external.map((item) => {
    const local = existingMap.get(item.steamAppId);
    return {
      ...item,
      localSlug: local?.slug || null,
      activeModCount: local?.activeModCount || 0,
      isActivated: Boolean(local),
    };
  });

  return NextResponse.json({ results });
}

