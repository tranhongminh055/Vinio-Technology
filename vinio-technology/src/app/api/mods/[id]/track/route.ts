import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để theo dõi cập nhật mod." }, { status: 401 });
  }

  const { id: modId } = await context.params;
  const existing = await prisma.modTrack.findUnique({
    where: { modId_userId: { modId, userId: user.id } },
  });

  if (existing) {
    await prisma.modTrack.delete({ where: { id: existing.id } });
    return NextResponse.json({ tracked: false });
  }

  await prisma.modTrack.create({ data: { modId, userId: user.id } });
  return NextResponse.json({ tracked: true });
}

