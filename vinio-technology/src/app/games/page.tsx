import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import GamesDirectoryClient from "@/components/GamesDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kho 100% Game PC Toàn Cầu",
  description:
    "Tìm kiếm và mở Hub mod cho bất kỳ tựa game PC nào trên toàn thế giới — đồng bộ trực tiếp Steam và hỗ trợ game Indie độc lập.",
};

export default async function GamesPage() {
  const [games, user] = await Promise.all([
    prisma.game.findMany({
      orderBy: [{ activeModCount: "desc" }, { totalDownloads: "desc" }, { name: "asc" }],
      take: 100,
    }),
    getCurrentUser(),
  ]);
  const isStaff = Boolean(user && (user.role === "ADMIN" || user.role === "MODERATOR"));

  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải kho game PC...</div>}>
      <GamesDirectoryClient initialGames={games} canAddCustomGame={isStaff} />
    </Suspense>
  );
}

