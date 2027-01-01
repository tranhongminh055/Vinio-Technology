import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để Endorse mod." }, { status: 401 });
  }

  const { id: modId } = await context.params;

  // Proven Nexus Mods rule: user must download the mod before endorsing (prevents fake votes!)
  const hasDownloaded = await prisma.modDownload.findFirst({
    where: { modId, userId: user.id },
  });

  const existing = await prisma.modEndorsement.findUnique({
    where: { modId_userId: { modId, userId: user.id } },
  });

  if (!existing && !hasDownloaded) {
    return NextResponse.json(
      {
        error: "Quy tắc chất lượng Vinio: Bạn cần tải mod về trải nghiệm trước khi bấm Endorse!",
        requireDownload: true,
      },
      { status: 403 }
    );
  }

  if (existing) {
    await prisma.modEndorsement.delete({ where: { id: existing.id } });
    const updated = await prisma.mod.update({
      where: { id: modId },
      data: { endorsementCount: { decrement: 1 } },
      select: { endorsementCount: true },
    });
    return NextResponse.json({ endorsed: false, endorsementCount: updated.endorsementCount });
  }

  await prisma.modEndorsement.create({ data: { modId, userId: user.id } });
  const updated = await prisma.mod.update({
    where: { id: modId },
    data: { endorsementCount: { increment: 1 } },
    select: { endorsementCount: true, authorId: true },
  });

  await prisma.user.update({
    where: { id: updated.authorId },
    data: { reputationPoints: { increment: 10 } },
  });

  return NextResponse.json({ endorsed: true, endorsementCount: updated.endorsementCount });
}

