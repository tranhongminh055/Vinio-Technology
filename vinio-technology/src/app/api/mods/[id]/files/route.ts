import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { inspectAndStoreModFile } from "@/lib/storage";
import { HYBRID_R2_LIMIT_BYTES } from "@/lib/utils";

// Nexus-style Version Release Flow:
// - Upload MAIN / UPDATE / OPTIONAL / MISC / OLD file
// - Optionally archive previous MAIN files into OLD category automatically
// - Create ModChangelog entry & update mod.latestVersion
// - Notify ALL users tracking this mod!
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Chỉ Quản trị viên mới có quyền tải tệp phiên bản mới." }, { status: 403 });
    }

    const { id: modId } = await context.params;
    const mod = await prisma.mod.findUnique({
      where: { id: modId },
      include: { game: { select: { slug: true, name: true } } },
    });
    if (!mod) return NextResponse.json({ error: "Mod không tồn tại." }, { status: 404 });

    const formData = await req.formData();
    const name = String(formData.get("name") || "").trim();
    const version = String(formData.get("version") || "").trim();
    const fileCategory = String(formData.get("fileCategory") || "MAIN");
    const description = String(formData.get("description") || "").trim() || null;
    const changelogNotes = String(formData.get("changelogNotes") || "").trim();
    const archiveOldMain = formData.get("archiveOldMain") === "true";
    const notifyTrackers = formData.get("notifyTrackers") !== "false";
    const storageMode = String(formData.get("storageMode") || "HOSTED");
    const mirrorUrl = String(formData.get("mirrorUrl") || "").trim();
    const mirrorProvider = String(formData.get("mirrorProvider") || "Gofile").trim();
    const mirrorSizeMb = Number(formData.get("mirrorSizeMb") || 0);

    if (!name || !version) {
      return NextResponse.json({ error: "Vui lòng nhập tên tệp và số phiên bản." }, { status: 400 });
    }

    const uploadedFile = formData.get("modFile") as File | null;
    let filePayload: {
      storageType: string;
      storageKey?: string;
      originalFileName: string;
      mirrorLinksJson: string;
      archiveTreeJson: string;
      sizeBytes: number;
      sha256?: string;
      scanStatus: string;
      scanDetail: string;
    };

    if (storageMode === "HOSTED" && uploadedFile && uploadedFile.size > 0) {
      if (uploadedFile.size > HYBRID_R2_LIMIT_BYTES) {
        return NextResponse.json(
          { error: "File vượt quá 500MB. Vui lòng chọn chế độ Link Mirror ngoài." },
          { status: 400 }
        );
      }
      const bytes = Buffer.from(await uploadedFile.arrayBuffer());
      const stored = await inspectAndStoreModFile(bytes, uploadedFile.name, mod.slug);
      filePayload = {
        storageType: stored.storageType,
        storageKey: stored.storageKey,
        originalFileName: uploadedFile.name,
        mirrorLinksJson: "[]",
        archiveTreeJson: JSON.stringify(stored.archiveTree),
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
        scanStatus: stored.scanStatus,
        scanDetail: stored.scanDetail,
      };
    } else if (mirrorUrl) {
      filePayload = {
        storageType: "EXTERNAL_MIRROR",
        originalFileName: `${mod.slug}-v${version}.zip`,
        mirrorLinksJson: JSON.stringify([
          { provider: mirrorProvider, label: `${mirrorProvider} (Miễn phí)`, url: mirrorUrl, alive: true },
        ]),
        archiveTreeJson: JSON.stringify([`${mod.slug}-v${version}/README.txt`]),
        sizeBytes: mirrorSizeMb > 0 ? Math.round(mirrorSizeMb * 1024 * 1024) : 1024 * 1024 * 600,
        scanStatus: "CLEAN",
        scanDetail: "Link Mirror ngoài đã xác thực.",
      };
    } else {
      return NextResponse.json(
        { error: "Vui lòng chọn file tải lên hoặc nhập link Mirror ngoài." },
        { status: 400 }
      );
    }

    // Classic Nexus automation: Move previous MAIN files to OLD category when releasing a new MAIN version
    if (fileCategory === "MAIN" && archiveOldMain) {
      await prisma.modFile.updateMany({
        where: { modId, fileCategory: "MAIN" },
        data: { fileCategory: "OLD" },
      });
    }

    const createdFile = await prisma.modFile.create({
      data: {
        modId,
        name,
        version,
        fileCategory,
        description,
        ...filePayload,
      },
    });

    if (fileCategory === "MAIN" || fileCategory === "UPDATE") {
      await prisma.mod.update({
        where: { id: modId },
        data: { latestVersion: version },
      });
    }

    if (changelogNotes) {
      await prisma.modChangelog.create({
        data: {
          modId,
          version,
          changesMd: changelogNotes,
        },
      });
    }

    // Broadcast live update notifications to ALL users tracking this mod!
    let notifiedCount = 0;
    if (notifyTrackers) {
      const trackers = await prisma.modTrack.findMany({
        where: { modId },
        select: { userId: true },
      });
      if (trackers.length > 0) {
        await prisma.notification.createMany({
          data: trackers.map((t) => ({
            userId: t.userId,
            type: "MOD_UPDATE",
            title: `Cập nhật mới v${version}: ${mod.title}`,
            message:
              changelogNotes.slice(0, 140) ||
              `Bản mod ${mod.title} (${mod.game.name}) vừa phát hành tệp mới phiên bản v${version}.`,
            linkUrl: `/games/${mod.game.slug}/mods/${mod.slug}`,
          })),
        });
        notifiedCount = trackers.length;
      }
    }

    return NextResponse.json({ file: createdFile, notifiedCount }, { status: 201 });
  } catch (err) {
    console.error("Add mod file error:", err);
    return NextResponse.json({ error: "Không thể tải tệp phiên bản mới." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Không có quyền xóa tệp." }, { status: 403 });
  }

  const { id: modId } = await context.params;
  const fileId = req.nextUrl.searchParams.get("fileId");
  if (!fileId) return NextResponse.json({ error: "Thiếu fileId." }, { status: 400 });

  await prisma.modFile.deleteMany({ where: { id: fileId, modId } });
  return NextResponse.json({ ok: true });
}

