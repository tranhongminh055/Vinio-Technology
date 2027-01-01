import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { removeVietnameseTones } from "@/lib/utils";
import { searchSteamStoreCatalog } from "@/lib/steam-catalog";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const includeExternal = req.nextUrl.searchParams.get("external") !== "false";

  if (!q) {
    const [topGames, trendingMods] = await Promise.all([
      prisma.game.findMany({
        where: { catalogStatus: "ACTIVE_HUB" },
        orderBy: { totalDownloads: "desc" },
        take: 6,
      }),
      prisma.mod.findMany({
        where: { status: "PUBLISHED" },
        include: { game: { select: { slug: true, name: true, accentHex: true } } },
        orderBy: { endorsementCount: "desc" },
        take: 5,
      }),
    ]);
    return NextResponse.json({ games: topGames, mods: trendingMods, externalGames: [] });
  }

  const normalized = removeVietnameseTones(q);

  const [games, mods, externalRaw] = await Promise.all([
    prisma.game.findMany({
      where: { normalizedName: { contains: normalized } },
      orderBy: [{ activeModCount: "desc" }, { totalDownloads: "desc" }],
      take: 6,
    }),
    prisma.mod.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          { normalizedTitle: { contains: normalized } },
          { summary: { contains: q } },
          { tagsJson: { contains: q } },
        ],
      },
      include: {
        game: { select: { slug: true, name: true, accentHex: true } },
        category: { select: { name: true } },
      },
      orderBy: { totalDownloads: "desc" },
      take: 8,
    }),
    includeExternal && q.length >= 2 ? searchSteamStoreCatalog(q) : Promise.resolve([]),
  ]);

  const localSteamIds = new Set(games.map((g) => g.steamAppId).filter(Boolean));
  const externalGames = externalRaw.filter((ext) => !localSteamIds.has(ext.steamAppId)).slice(0, 6);

  return NextResponse.json({ games, mods, externalGames });
}

