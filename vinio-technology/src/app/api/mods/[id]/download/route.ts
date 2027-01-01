import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashIp } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: modId } = await context.params;
    const body = (await req.json()) as { fileId?: string; mirrorUrl?: string };
    const fileId = body.fileId;

    const file = fileId
      ? await prisma.modFile.findUnique({ where: { id: fileId }, include: { mod: true } })
      : await prisma.modFile.findFirst({
          where: { modId },
          orderBy: { createdAt: "desc" },
          include: { mod: true },
        });

    if (!file || file.modId !== modId) {
      return NextResponse.json({ error: "Không tìm thấy tệp tải về." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const rawIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const ipHash = hashIp(rawIp);

    // Check if unique download for this user or IP
    const existingDownload = await prisma.modDownload.findFirst({
      where: user
        ? { modId, userId: user.id }
        : { modId, ipHash },
    });

    await prisma.modDownload.create({
      data: {
        modId,
        fileId: file.id,
        userId: user?.id || null,
        ipHash,
      },
    });

    await Promise.all([
      prisma.modFile.update({
        where: { id: file.id },
        data: { downloadCount: { increment: 1 } },
      }),
      prisma.mod.update({
        where: { id: modId },
        data: {
          totalDownloads: { increment: 1 },
          ...(existingDownload ? {} : { uniqueDownloads: { increment: 1 } }),
        },
      }),
      prisma.game.update({
        where: { id: file.mod.gameId },
        data: { totalDownloads: { increment: 1 } },
      }),
    ]);

    if (file.storageType === "EXTERNAL_MIRROR") {
      const mirrors = safeJsonParse<Array<{ url: string }>>(file.mirrorLinksJson, []);
      const targetUrl = body.mirrorUrl || mirrors[0]?.url || "#";
      return NextResponse.json({
        downloadUrl: targetUrl,
        external: true,
        canEndorseNow: Boolean(user),
      });
    }

    return NextResponse.json({
      downloadUrl: `/api/files/${file.id}`,
      external: false,
      canEndorseNow: Boolean(user),
    });
  } catch (err) {
    console.error("Download track error:", err);
    return NextResponse.json({ error: "Không thể khởi tạo lượt tải." }, { status: 500 });
  }
}

