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
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để tạo Bộ sưu tập." }, { status: 401 });
  }

  const body = (await req.json()) as {
    gameId?: string;
    title?: string;
    summary?: string;
    descriptionMd?: string;
    modIds?: string[];
  };

  if (!body.gameId || !body.title?.trim() || !body.modIds?.length) {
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
        create: body.modIds.map((modId, idx) => ({
          modId,
          loadOrder: idx + 1,
          isRequired: true,
        })),
      },
    },
  });

  return NextResponse.json({ collection }, { status: 201 });
}

