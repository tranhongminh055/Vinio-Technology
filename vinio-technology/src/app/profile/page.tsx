import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";
import ProfileClient from "@/components/ProfileClient";
import { UserCheck, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trung Tâm Theo Dõi (Tracking Centre)",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <UserCheck className="mx-auto h-12 w-12 text-[#10F5A0]" />
          <h1 className="text-xl font-bold text-white">Đăng nhập để mở Trung tâm Theo dõi (Tracking Centre)</h1>
          <p className="text-sm text-slate-400">
            Theo dõi lịch sử tải mod, nhận cảnh báo khi mod có bản cập nhật mới, ghim My Games và Endorse nhanh các mod bạn đã trải nghiệm.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.1]"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const [tracks, downloads, favorites, endorsements, notifications] = await Promise.all([
    prisma.modTrack.findMany({
      where: { userId: user.id },
      include: {
        mod: { include: { game: { select: { slug: true, name: true, accentHex: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.modDownload.findMany({
      where: { userId: user.id },
      include: {
        mod: { include: { game: { select: { slug: true, name: true } } } },
        file: { select: { name: true, version: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.favoriteGame.findMany({
      where: { userId: user.id },
      include: { game: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.modEndorsement.findMany({
      where: { userId: user.id },
      include: {
        mod: { include: { game: { select: { slug: true, name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const endorsedSet = new Set(endorsements.map((e) => e.modId));
  const latestDownloadedVerMap = new Map<string, string>();
  for (const d of downloads) {
    if (!latestDownloadedVerMap.has(d.modId)) {
      latestDownloadedVerMap.set(d.modId, d.file.version);
    }
  }

  const trackedMods = tracks.map((t) => {
    const dlVer = latestDownloadedVerMap.get(t.modId) || null;
    return {
      id: t.id,
      modId: t.modId,
      modSlug: t.mod.slug,
      modTitle: t.mod.title,
      latestVersion: t.mod.latestVersion,
      downloadedVersion: dlVer,
      hasUpdate: Boolean(dlVer && dlVer !== t.mod.latestVersion),
      coverImageUrl: t.mod.coverImageUrl,
      gameSlug: t.mod.game.slug,
      gameName: t.mod.game.name,
      gameAccent: t.mod.game.accentHex,
      updatedAt: t.mod.updatedAt.toISOString(),
    };
  });

  const downloadHistory = downloads.map((d) => ({
    id: d.id,
    modId: d.modId,
    modSlug: d.mod.slug,
    modTitle: d.mod.title,
    fileName: d.file.name,
    fileVersion: d.file.version,
    latestVersion: d.mod.latestVersion,
    gameSlug: d.mod.game.slug,
    gameName: d.mod.game.name,
    downloadedAt: d.createdAt.toISOString(),
    isEndorsed: endorsedSet.has(d.modId),
  }));

  const favoriteGames = favorites.map((f) => ({
    id: f.id,
    gameId: f.gameId,
    slug: f.game.slug,
    name: f.game.name,
    coverUrl: f.game.coverUrl,
    accentHex: f.game.accentHex,
    activeModCount: f.game.activeModCount,
  }));

  const endorsedMods = endorsements.map((e) => ({
    id: e.id,
    modSlug: e.mod.slug,
    modTitle: e.mod.title,
    latestVersion: e.mod.latestVersion,
    coverImageUrl: e.mod.coverImageUrl,
    gameSlug: e.mod.game.slug,
    gameName: e.mod.game.name,
    endorsedAt: e.createdAt.toISOString(),
  }));

  const serializedNotifs = notifications.map((n) => ({
    ...n,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải Tracking Centre...</div>}>
      <ProfileClient
        user={{
          displayName: user.displayName,
          username: user.username,
          role: user.role,
          reputationPoints: user.reputationPoints,
          badges: safeJsonParse<string[]>(user.badgesJson, []),
        }}
        trackedMods={trackedMods}
        downloadHistory={downloadHistory}
        favoriteGames={favoriteGames}
        endorsedMods={endorsedMods}
        notifications={serializedNotifs}
      />
    </Suspense>
  );
}

