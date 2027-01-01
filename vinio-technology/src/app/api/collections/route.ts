import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function GET() {
  const collections = await prisma.collection.findMany({
    include: {
      game: { select: { id: true, slug: true, name: true, accentHex: true, coverUrl: true } },
      author: { select: { id: true, username: true, displayName: true, badgesJson: true } },
      items: {
        orderBy: { loadOrder: "asc" },
        include: {
          mod: { select: { id: true, slug: true, title: true, latestVersion: true, totalDownloads: true } },
        },
      },
    },
    orderBy: { totalDownloads: "desc" },
  });
  return NextResponse.json({ collections });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Chỉ Quản trị viên mới có quyền tạo Bộ sưu tập." }, { status: 403 });
  }

  const body = (await req.json()) as {
    gameId?: string;
    title?: string;
    summary?: string;
    descriptionMd?: string;
    modIds?: string[];
    items?: Array<{ modId: string; isRequired?: boolean; notes?: string }>;
  };

  const normalizedItems =
    body.items && body.items.length > 0
      ? body.items
      : (body.modIds || []).map((modId) => ({ modId, isRequired: true, notes: "" }));

  if (!body.gameId || !body.title?.trim() || normalizedItems.length === 0) {
    return NextResponse.json({ error: "Vui lòng chọn game, nhập tên và chọn ít nhất 1 mod." }, { status: 400 });
  }

  const game = await prisma.game.findUnique({ where: { id: body.gameId } });
  if (!game) return NextResponse.json({ error: "Game không tồn tại." }, { status: 404 });

  const baseSlug = slugify(body.title) || `collection-${Date.now()}`;
  const conflict = await prisma.collection.findUnique({ where: { slug: baseSlug } });
  const slug = conflict ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const collection = await prisma.collection.create({
    data: {
      slug,
      gameId: game.id,
      authorId: user.id,
      title: body.title.trim(),
      summary: (body.summary || body.title).trim(),
      descriptionMd: (body.descriptionMd || body.summary || "").trim(),
      coverUrl: game.heroBgUrl || game.coverUrl,
      items: {
        create: normalizedItems.map((item, idx) => ({
          modId: item.modId,
          loadOrder: idx + 1,
          isRequired: item.isRequired ?? true,
          notes: item.notes?.trim() || null,
        })),
      },
    },
  });

  return NextResponse.json({ collection }, { status: 201 });
}

