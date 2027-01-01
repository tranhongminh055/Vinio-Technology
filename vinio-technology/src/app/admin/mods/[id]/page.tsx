import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import AdminModManagerClient from "@/components/AdminModManagerClient";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminModManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  const isStaff = Boolean(user && (user.role === "ADMIN" || user.role === "MODERATOR"));
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
          <h1 className="text-xl font-bold text-white">Chỉ Quản trị viên mới có quyền quản lý bản Mod</h1>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-[#10F5A0]">
            <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const { id } = await params;
  const mod = await prisma.mod.findUnique({
    where: { id },
    include: {
      game: { select: { slug: true, name: true } },
      files: { orderBy: { createdAt: "desc" } },
      dependencies: {
        include: {
          requiredMod: { select: { id: true, title: true, latestVersion: true } },
        },
      },
    },
  });

  if (!mod) notFound();

  const [sameGameMods, trackerCount] = await Promise.all([
    prisma.mod.findMany({
      where: { gameId: mod.gameId, id: { not: mod.id }, status: "PUBLISHED" },
      select: { id: true, title: true, latestVersion: true },
      orderBy: { totalDownloads: "desc" },
      take: 40,
    }),
    prisma.modTrack.count({ where: { modId: mod.id } }),
  ]);

  return (
    <AdminModManagerClient
      mod={mod}
      sameGameMods={sameGameMods}
      trackerCount={trackerCount}
    />
  );
}

