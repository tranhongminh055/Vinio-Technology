import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để thêm vào My Games." }, { status: 401 });
  }

  const { id: gameId } = await context.params;
  const existing = await prisma.favoriteGame.findUnique({
    where: { userId_gameId: { userId: user.id, gameId } },
  });

  if (existing) {
    await prisma.favoriteGame.delete({ where: { id: existing.id } });
    return NextResponse.json({ favorited: false });
  }

  await prisma.favoriteGame.create({ data: { userId: user.id, gameId } });
  return NextResponse.json({ favorited: true });
}

