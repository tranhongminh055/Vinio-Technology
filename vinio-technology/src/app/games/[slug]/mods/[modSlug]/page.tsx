import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import ModDetailClient from "@/components/ModDetailClient";
import { ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; modSlug: string }>;
}): Promise<Metadata> {
  const { slug, modSlug } = await params;
  const mod = await prisma.mod.findFirst({
    where: { slug: modSlug, game: { slug } },
    include: { game: { select: { name: true } } },
  });
  if (!mod) return { title: "Không tìm thấy Mod" };
  return {
    title: `${mod.title} — Mod ${mod.game.name}`,
    description: mod.summary,
  };
}

export default async function ModDetailPage({
  params,
}: {
  params: Promise<{ slug: string; modSlug: string }>;
}) {
  const { slug, modSlug } = await params;

  const [mod, user] = await Promise.all([
    prisma.mod.findFirst({
      where: { slug: modSlug, game: { slug } },
      include: {
        game: { select: { id: true, slug: true, name: true, accentHex: true, heroBgUrl: true } },
        author: {
          select: { id: true, username: true, displayName: true, badgesJson: true, reputationPoints: true },
        },
        category: { select: { name: true } },
        files: { orderBy: { createdAt: "desc" } },
        images: { orderBy: { sortOrder: "asc" } },
        dependencies: {
          include: {
            requiredMod: {
              select: { id: true, slug: true, title: true, latestVersion: true, game: { select: { slug: true } } },
            },
          },
        },
        requiredBy: {
          include: {
            mod: {
              select: { id: true, slug: true, title: true, latestVersion: true, game: { select: { slug: true } } },
            },
          },
        },
        collectionItems: {
          include: {
            collection: { select: { id: true, slug: true, title: true, successRate: true } },
          },
        },
        changelogs: { orderBy: { createdAt: "desc" } },
        bugs: {
          include: { reporter: { select: { username: true, displayName: true } } },
          orderBy: { createdAt: "desc" },
        },
        posts: {
          include: {
            author: { select: { id: true, username: true, displayName: true, role: true, badgesJson: true } },
          },
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!mod) notFound();

  let initialEndorsed = false;
  let initialTracked = false;
  let initialHasDownloaded = false;

  if (user) {
    const [e, t, d] = await Promise.all([
      prisma.modEndorsement.findUnique({ where: { modId_userId: { modId: mod.id, userId: user.id } } }),
      prisma.modTrack.findUnique({ where: { modId_userId: { modId: mod.id, userId: user.id } } }),
      prisma.modDownload.findFirst({ where: { modId: mod.id, userId: user.id } }),
    ]);
    initialEndorsed = Boolean(e);
    initialTracked = Boolean(t);
    initialHasDownloaded = Boolean(d);
  }

  const serializedMod = {
    ...mod,
    updatedAt: mod.updatedAt.toISOString(),
    files: mod.files.map((f) => ({ ...f, createdAt: f.createdAt.toISOString() })),
    changelogs: mod.changelogs.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
    bugs: mod.bugs.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() })),
    posts: mod.posts.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
  };

  return (
    <div className="relative">
      {/* Dynamic Game Ambient Header */}
      <div className="relative overflow-hidden border-b border-white/[0.07]">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 80% 0%, ${mod.game.accentHex}30, transparent 55%), linear-gradient(to bottom, rgba(11,15,25,0.85), #07090E)`,
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            <Link href="/games" className="hover:text-white transition">Game PC</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              href={`/games/${mod.game.slug}`}
              className="font-semibold hover:underline"
              style={{ color: mod.game.accentHex }}
            >
              {mod.game.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-slate-300">{mod.category.name}</span>
          </nav>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            {mod.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-300 sm:text-base">{mod.summary}</p>
        </div>
      </div>

      <ModDetailClient
        mod={serializedMod}
        currentUserId={user?.id || null}
        currentUserRole={user?.role || null}
        initialEndorsed={initialEndorsed}
        initialTracked={initialTracked}
        initialHasDownloaded={initialHasDownloaded}
      />
    </div>
  );
}

