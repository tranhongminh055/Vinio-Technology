import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatNumber, safeJsonParse } from "@/lib/utils";
import GameHubClient from "@/components/GameHubClient";
import FavoriteGameButton from "@/components/FavoriteGameButton";
import { ExternalLink, Upload, Layers, Download, ShieldCheck, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await prisma.game.findUnique({ where: { slug } });
  if (!game) return { title: "Không tìm thấy Game" };

  // Smart SEO Protection: Prevent Thin Content penalty when Hub has 0 mods yet!
  const shouldIndex = game.catalogStatus === "ACTIVE_HUB" && game.activeModCount > 0;

  return {
    title: `Mod ${game.name} Miễn Phí`,
    description:
      game.description ||
      `Tải mod ${game.name} 100% miễn phí tốc độ tối đa, hướng dẫn tiếng Việt và quét mã độc tự động trên Vinio Technology.`,
    robots: shouldIndex ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function GameHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [game, categories, currentUser] = await Promise.all([
    prisma.game.findUnique({
      where: { slug },
      include: {
        mods: {
          where: { status: "PUBLISHED" },
          include: {
            game: { select: { slug: true, name: true, accentHex: true } },
            author: { select: { username: true, displayName: true } },
            category: { select: { name: true } },
            images: { orderBy: { sortOrder: "asc" }, take: 4 },
          },
          orderBy: [{ endorsementCount: "desc" }, { totalDownloads: "desc" }],
        },
      },
    }),
    prisma.category.findMany({
      where: { gameId: null },
      orderBy: { sortOrder: "asc" },
    }),
    getCurrentUser(),
  ]);

  if (!game) notFound();
  const isStaff = Boolean(currentUser && (currentUser.role === "ADMIN" || currentUser.role === "MODERATOR"));
  const initialFavorited = currentUser
    ? Boolean(
      await prisma.favoriteGame.findUnique({
        where: { userId_gameId: { userId: currentUser.id, gameId: game.id } },
      })
    )
    : false;
  const genres = safeJsonParse<string[]>(game.genresJson, ["PC Game"]);
  const serializedMods = game.mods.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  }));

  return (
    <div className="relative min-h-screen">
      {/* Dynamic Ambient Background Colored Specifically for This Game */}
      <div className="relative overflow-hidden border-b border-white/[0.07]">
        <img
          src={game.heroBgUrl || game.coverUrl}
          alt={game.name}
          className="absolute inset-0 h-full w-full object-cover opacity-25 scale-105 blur-[2px]"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 75% 20%, ${game.accentHex}38, transparent 55%), linear-gradient(to bottom, rgba(7,9,14,0.45) 0%, #07090E 96%)`,
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8">
          <Link
            href="/games"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kho 100% Game PC
          </Link>

          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col sm:flex-row gap-5 sm:items-end">
              <img
                src={game.coverUrl}
                alt={game.name}
                className="h-28 w-48 rounded-2xl object-cover shadow-2xl border border-white/15 shrink-0"
                style={{ boxShadow: `0 16px 40px -12px ${game.accentHex}55` }}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {genres.slice(0, 3).map((g) => (
                    <span
                      key={g}
                      className="rounded-md border border-white/15 bg-black/50 px-2 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-md"
                    >
                      {g}
                    </span>
                  ))}
                  {game.catalogStatus === "CATALOG_ONLY" && (
                    <span className="rounded-md border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                      Hub Mới Kích Hoạt (SEO Auto-Ready)
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                  {game.name}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                  {game.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-4 w-4" style={{ color: game.accentHex }} />
                    <strong className="text-white">{game.mods.length}</strong> bản mod
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Download className="h-4 w-4 text-[#22D3EE]" />
                    <strong className="text-white">{formatNumber(game.totalDownloads)}</strong> lượt tải
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <ShieldCheck className="h-4 w-4" /> Quét mã độc 100%
                  </span>
                  {game.storeUrl && (
                    <a
                      href={game.storeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition"
                    >
                      Trang gốc <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <FavoriteGameButton gameId={game.id} initialFavorited={initialFavorited} />
              {isStaff && (
                <Link
                  href={`/upload?game=${game.slug}`}
                  className="brand-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shrink-0"
                >
                  <Upload className="h-4 w-4" />
                  Đăng Mod cho game này
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mods Explorer */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <GameHubClient
          gameSlug={game.slug}
          gameName={game.name}
          accentHex={game.accentHex}
          categories={categories}
          mods={serializedMods}
          canUpload={isStaff}
        />
      </div>
    </div>
  );
}

