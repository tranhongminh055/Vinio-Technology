import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để gửi báo lỗi." }, { status: 401 });
  }

  const { id: modId } = await context.params;
  const body = (await req.json()) as {
    title?: string;
    description?: string;
    gameVersion?: string;
    priority?: string;
  };

  const title = (body.title || "").trim();
  const description = (body.description || "").trim();
  if (title.length < 4 || description.length < 8) {
    return NextResponse.json({ error: "Vui lòng nhập tiêu đề và mô tả chi tiết lỗi." }, { status: 400 });
  }

  const bug = await prisma.modBug.create({
    data: {
      modId,
      reporterId: user.id,
      title,
      description,
      gameVersion: body.gameVersion?.trim() || "Mới nhất",
      priority: ["LOW", "MEDIUM", "HIGH"].includes(body.priority || "") ? body.priority! : "MEDIUM",
      status: "NEW",
    },
    include: {
      reporter: { select: { id: true, username: true, displayName: true } },
    },
  });

  return NextResponse.json({ bug }, { status: 201 });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { id: modId } = await context.params;
  const mod = await prisma.mod.findUnique({ where: { id: modId } });
  if (!mod) return NextResponse.json({ error: "Mod không tồn tại." }, { status: 404 });

  const canManage = mod.authorId === user.id || user.role === "ADMIN" || user.role === "MODERATOR";
  if (!canManage) {
    return NextResponse.json({ error: "Chỉ tác giả hoặc Moderator mới có quyền cập nhật trạng thái lỗi." }, { status: 403 });
  }

  const body = (await req.json()) as { bugId?: string; status?: string; authorReply?: string };
  if (!body.bugId) return NextResponse.json({ error: "Thiếu bugId." }, { status: 400 });

  const updated = await prisma.modBug.update({
    where: { id: body.bugId },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.authorReply !== undefined ? { authorReply: body.authorReply } : {}),
    },
    include: {
      reporter: { select: { id: true, username: true, displayName: true } },
      mod: { include: { game: { select: { slug: true } } } },
    },
  });

  // Notify bug reporter when Admin/Author updates status or replies
  if (updated.reporterId !== user.id) {
    await prisma.notification.create({
      data: {
        userId: updated.reporterId,
        type: "BUG_REPLY",
        title: `Phản hồi báo lỗi: ${updated.title}`,
        message: body.authorReply
          ? body.authorReply.slice(0, 140)
          : `Trạng thái lỗi đã được cập nhật sang ${updated.status}.`,
        linkUrl: `/games/${updated.mod.game.slug}/mods/${updated.mod.slug}`,
      },
    });
  }

  return NextResponse.json({ bug: updated });
}

