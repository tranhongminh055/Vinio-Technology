import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import UploadStudioClient from "@/components/UploadStudioClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Đăng tải Mod mới",
};

export default async function UploadPage() {
  const [games, categories, user] = await Promise.all([
    prisma.game.findMany({
      select: { id: true, slug: true, name: true, coverUrl: true },
      orderBy: [{ activeModCount: "desc" }, { name: "asc" }],
      take: 100,
    }),
    prisma.category.findMany({
      where: { gameId: null },
      select: { id: true, slug: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
    getCurrentUser(),
  ]);

  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải Upload Studio...</div>}>
      <UploadStudioClient games={games} categories={categories} isLoggedIn={Boolean(user)} />
    </Suspense>
  );
}

