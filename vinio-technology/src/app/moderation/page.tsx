import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import ModerationClient from "@/components/ModerationClient";
import { ShieldAlert, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trung Tâm Kiểm Duyệt & Quản Lý Mod",
};

export default async function ModerationPage() {
  const user = await getCurrentUser();
  const isStaff = user && (user.role === "ADMIN" || user.role === "MODERATOR");

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
          <h1 className="mt-4 text-xl font-bold text-white">Khu vực dành riêng cho Kiểm duyệt viên</h1>
          <p className="mt-2 text-sm text-slate-400">
            Hãy bấm <strong>Đăng nhập</strong> ở góc trên và chọn đăng nhập nhanh 1-click bằng tài khoản <strong>Admin</strong> để mở Trung tâm Kiểm duyệt & Quản lý Mod.
          </p>
        </div>
      </div>
    );
  }

  const [pendingMods, openReports, allMods] = await Promise.all([
    prisma.mod.findMany({
      where: { status: "PENDING" },
      include: {
        game: { select: { name: true, slug: true } },
        author: { select: { displayName: true, username: true } },
        category: { select: { name: true } },
        files: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.modReport.findMany({
      where: { status: "OPEN" },
      include: {
        mod: { include: { game: { select: { slug: true, name: true } } } },
        reporter: { select: { displayName: true, username: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mod.findMany({
      include: {
        game: { select: { slug: true, name: true } },
        category: { select: { name: true } },
        _count: { select: { files: true, bugs: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 80,
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="glass-panel rounded-3xl p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
          <ShieldCheck className="h-3.5 w-3.5" /> Vinio Trust, Safety & Mod Management
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">Trung tâm Kiểm duyệt & Quản lý Mod</h1>
        <p className="mt-1 text-sm text-slate-400">
          Duyệt bài đăng mới, xử lý báo cáo DMCA/link hỏng trong 24–48h và phát hành phiên bản mới cho toàn bộ kho mod.
        </p>
      </div>

      <ModerationClient
        initialPendingMods={pendingMods.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))}
        initialReports={openReports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
        initialAllMods={allMods}
      />
    </div>
  );
}
