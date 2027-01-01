import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import CollectionBuilderClient from "@/components/CollectionBuilderClient";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewCollectionPage() {
  const user = await getCurrentUser();
  const isStaff = Boolean(user && (user.role === "ADMIN" || user.role === "MODERATOR"));

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
          <h1 className="text-xl font-bold text-white">Chỉ Quản trị viên mới có quyền tạo Bộ sưu tập</h1>
          <Link href="/collections" className="inline-flex items-center gap-1.5 text-sm text-[#10F5A0]">
            <ArrowLeft className="h-4 w-4" /> Quay lại Bộ sưu tập
          </Link>
        </div>
      </div>
    );
  }

  const games = await prisma.game.findMany({
    where: { activeModCount: { gt: 0 } },
    include: {
      mods: {
        where: { status: "PUBLISHED" },
        select: { id: true, title: true, latestVersion: true },
        orderBy: { totalDownloads: "desc" },
      },
    },
    orderBy: { totalDownloads: "desc" },
  });

  return <CollectionBuilderClient games={games} />;
}

