import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Chỉ Admin / Moderator mới có quyền truy cập hàng chờ kiểm duyệt." }, { status: 403 });
  }

  const [pendingMods, openReports, allMods] = await Promise.all([
    prisma.mod.findMany({
      where: { status: "PENDING" },
      include: {
        game: true,
        author: { select: { id: true, username: true, displayName: true, role: true } },
        category: true,
        files: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.modReport.findMany({
      where: { status: "OPEN" },
      include: {
        mod: { include: { game: { select: { slug: true, name: true } } } },
        reporter: { select: { username: true, displayName: true } },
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
      take: 60,
    }),
  ]);

  return NextResponse.json({ pendingMods, openReports, allMods });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Không có quyền kiểm duyệt." }, { status: 403 });
  }

  const body = (await req.json()) as {
    modId?: string;
    action?: "APPROVE" | "REJECT" | "HIDE";
    reportId?: string;
    reportStatus?: "RESOLVED" | "DISMISSED";
    adminNote?: string;
  };

  if (body.reportId && body.reportStatus) {
    await prisma.modReport.update({
      where: { id: body.reportId },
      data: {
        status: body.reportStatus,
        adminNote: body.adminNote?.trim() || null,
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.modId && body.action) {
    const newStatus =
      body.action === "APPROVE"
        ? "PUBLISHED"
        : body.action === "HIDE"
        ? "HIDDEN"
        : "REJECTED";
    const mod = await prisma.mod.update({
      where: { id: body.modId },
      data: { status: newStatus },
    });

    const activeCount = await prisma.mod.count({
      where: { gameId: mod.gameId, status: "PUBLISHED" },
    });

    await prisma.game.update({
      where: { id: mod.gameId },
      data: {
        activeModCount: activeCount,
        catalogStatus: activeCount > 0 ? "ACTIVE_HUB" : "CATALOG_ONLY",
      },
    });

    if (newStatus === "PUBLISHED") {
      await prisma.user.update({
        where: { id: mod.authorId },
        data: { reputationPoints: { increment: 100 } },
      });
    }

    return NextResponse.json({ ok: true, status: newStatus });
  }

  return NextResponse.json({ error: "Thiếu tham số kiểm duyệt." }, { status: 400 });
}
