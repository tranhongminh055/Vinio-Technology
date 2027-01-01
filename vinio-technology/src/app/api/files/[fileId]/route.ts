import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getR2PresignedDownloadUrl, isR2Configured, readLocalModFile } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const file = await prisma.modFile.findUnique({ where: { id: fileId } });

  if (!file || !file.storageKey) {
    return NextResponse.json({ error: "Tệp không tồn tại." }, { status: 404 });
  }

  const fileName = file.originalFileName || `${file.name}.zip`;

  if (file.storageType === "R2_HOSTED" && isR2Configured()) {
    const presignedUrl = await getR2PresignedDownloadUrl(file.storageKey, fileName);
    return NextResponse.redirect(presignedUrl);
  }

  const buffer = await readLocalModFile(file.storageKey);
  if (!buffer) {
    return NextResponse.json({ error: "Không đọc được tệp trên máy chủ lưu trữ." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${fileName.replace(/"/g, "")}"`,
      "Content-Length": String(buffer.byteLength),
    },
  });
}

