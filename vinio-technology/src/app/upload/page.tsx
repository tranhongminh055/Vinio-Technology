import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import UploadStudioClient from "@/components/UploadStudioClient";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Đăng tải Mod mới (Quản trị viên)",
};

export default async function UploadPage() {
  const user = await getCurrentUser();
  const isStaff = Boolean(user && (user.role === "ADMIN" || user.role === "MODERATOR"));

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
          <h1 className="text-xl font-bold text-white">
            Khu vực đăng tải Mod chỉ dành cho Quản trị viên
          </h1>
          <p className="text-sm text-slate-400">
            Để đảm bảo 100% file mod trên Vinio Technology sạch mã độc và đã kiểm thử kỹ, tài khoản người dùng thường chỉ được tải mod, Endorse, thảo luận và báo lỗi.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.1] transition"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [games, categories] = await Promise.all([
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
  ]);

  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải Upload Studio...</div>}>
      <UploadStudioClient games={games} categories={categories} isLoggedIn={true} />
    </Suspense>
  );
}
