import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  // Only include ACTIVE_HUB games (>= 1 published mod) to prevent Thin Content SEO penalty!
  const [activeGames, publishedMods, collections] = await Promise.all([
    prisma.game.findMany({
      where: { catalogStatus: "ACTIVE_HUB", activeModCount: { gt: 0 } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.mod.findMany({
      where: { status: "PUBLISHED", isNsfw: false },
      select: { slug: true, updatedAt: true, game: { select: { slug: true } } },
    }),
    prisma.collection.findMany({
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return [
    { url: `${baseUrl}/`, lastModified: new Date(), priority: 1.0 },
    { url: `${baseUrl}/games`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/collections`, lastModified: new Date(), priority: 0.8 },
    { url: `${baseUrl}/leaderboard`, lastModified: new Date(), priority: 0.7 },
    ...activeGames.map((g) => ({
      url: `${baseUrl}/games/${g.slug}`,
      lastModified: g.updatedAt,
      priority: 0.85,
    })),
    ...publishedMods.map((m) => ({
      url: `${baseUrl}/games/${m.game.slug}/mods/${m.slug}`,
      lastModified: m.updatedAt,
      priority: 0.8,
    })),
    ...collections.map((c) => ({
      url: `${baseUrl}/collections/${c.slug}`,
      lastModified: c.updatedAt,
      priority: 0.75,
    })),
  ];
}

