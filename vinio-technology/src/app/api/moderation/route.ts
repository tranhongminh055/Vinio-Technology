import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Chỉ Admin / Moderator mới có quyền truy cập hàng chờ kiểm duyệt." }, { status: 403 });
  }

  const [pendingMods, customGames] = await Promise.all([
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
    prisma.game.findMany({
      where: { catalogStatus: "CUSTOM_PENDING" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ pendingMods, customGames });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Không có quyền kiểm duyệt." }, { status: 403 });
  }

  const body = (await req.json()) as {
    modId?: string;
    action?: "APPROVE" | "REJECT";
    gameId?: string;
  };

  if (body.modId && body.action) {
    const newStatus = body.action === "APPROVE" ? "PUBLISHED" : "REJECTED";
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

  if (body.gameId && body.action) {
    await prisma.game.update({
      where: { id: body.gameId },
      data: { catalogStatus: body.action === "APPROVE" ? "CATALOG_ONLY" : "CUSTOM_PENDING" },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Thiếu tham số kiểm duyệt." }, { status: 400 });
}

