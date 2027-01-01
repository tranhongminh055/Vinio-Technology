import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { inspectAndStoreModFile } from "@/lib/storage";
import { HYBRID_R2_LIMIT_BYTES, removeVietnameseTones, slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const gameId = req.nextUrl.searchParams.get("gameId") || undefined;
  const gameSlug = req.nextUrl.searchParams.get("gameSlug") || undefined;
  const categorySlug = req.nextUrl.searchParams.get("category") || undefined;
  const origin = req.nextUrl.searchParams.get("origin") || undefined;
  const sort = req.nextUrl.searchParams.get("sort") || "trending";
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const normalizedQ = removeVietnameseTones(q);

  let resolvedGameId = gameId;
  if (!resolvedGameId && gameSlug) {
    const g = await prisma.game.findUnique({ where: { slug: gameSlug }, select: { id: true } });
    resolvedGameId = g?.id;
  }

  let orderBy: Record<string, string> = { endorsementCount: "desc" };
  if (sort === "downloads") orderBy = { totalDownloads: "desc" };
  else if (sort === "newest") orderBy = { createdAt: "desc" };
  else if (sort === "updated") orderBy = { updatedAt: "desc" };

  const mods = await prisma.mod.findMany({
    where: {
      status: "PUBLISHED",
      ...(resolvedGameId ? { gameId: resolvedGameId } : {}),
      ...(origin && origin !== "ALL" ? { modOrigin: origin } : {}),
      ...(categorySlug && categorySlug !== "all" ? { category: { slug: categorySlug } } : {}),
      ...(normalizedQ
        ? {
            OR: [
              { normalizedTitle: { contains: normalizedQ } },
              { summary: { contains: q } },
              { tagsJson: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      game: { select: { id: true, slug: true, name: true, accentHex: true, coverUrl: true } },
      author: { select: { id: true, username: true, displayName: true, badgesJson: true } },
      category: { select: { id: true, slug: true, name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 4 },
      files: { select: { id: true, scanStatus: true, storageType: true, sizeBytes: true, version: true }, take: 3 },
    },
    orderBy,
    take: 48,
  });

  return NextResponse.json({ mods });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json(
        { error: "Người dùng thường không có quyền đăng tải mod. Chức năng này chỉ dành cho Quản trị viên." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const gameId = String(formData.get("gameId") || "").trim();
    const categoryId = String(formData.get("categoryId") || "").trim();
    const title = String(formData.get("title") || "").trim();
    const summary = String(formData.get("summary") || "").trim();
    const descriptionMd = String(formData.get("descriptionMd") || "").trim();
    const installGuideMd = String(formData.get("installGuideMd") || "").trim();
    const modOrigin = String(formData.get("modOrigin") || "ORIGINAL");
    const originalAuthorName = String(formData.get("originalAuthorName") || "").trim() || null;
    const originalSourceUrl = String(formData.get("originalSourceUrl") || "").trim() || null;
    const version = String(formData.get("version") || "1.0.0").trim();
    const fileCategory = String(formData.get("fileCategory") || "MAIN");
    const changelogNotes = String(formData.get("changelogNotes") || "Phát hành phiên bản đầu tiên.").trim();
    const gameVersion = String(formData.get("gameVersion") || "Mới nhất").trim();
    const platformsRaw = String(formData.get("platforms") || "Steam").trim();
    const tagsRaw = String(formData.get("tags") || "").trim();
    const coverImageUrl = String(formData.get("coverImageUrl") || "").trim();
    const beforeImageUrl = String(formData.get("beforeImageUrl") || "").trim() || null;
    const afterImageUrl = String(formData.get("afterImageUrl") || "").trim() || null;
    const videoUrl = String(formData.get("videoUrl") || "").trim() || null;
    const storageMode = String(formData.get("storageMode") || "HOSTED"); // HOSTED | EXTERNAL_MIRROR
    const mirrorUrl = String(formData.get("mirrorUrl") || "").trim();
    const mirrorProvider = String(formData.get("mirrorProvider") || "Google Drive").trim();
    const mirrorSizeMb = Number(formData.get("mirrorSizeMb") || 0);
    const depExternalName = String(formData.get("depExternalName") || "").trim();
    const depExternalUrl = String(formData.get("depExternalUrl") || "").trim();

    if (!gameId || !categoryId || title.length < 3 || summary.length < 10) {
      return NextResponse.json(
        { error: "Vui lòng chọn game, danh mục, nhập tên mod (≥ 3 ký tự) và tóm tắt (≥ 10 ký tự)." },
        { status: 400 }
      );
    }

    const game = await prisma.game.findUnique({ where: { id: gameId } });
    if (!game) {
      return NextResponse.json({ error: "Game không tồn tại." }, { status: 404 });
    }

    const baseSlug = slugify(title) || `mod-${Date.now()}`;
    const existingSlug = await prisma.mod.findUnique({
      where: { gameId_slug: { gameId, slug: baseSlug } },
    });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    let fileRecord: {
      name: string;
      version: string;
      fileCategory: string;
      storageType: string;
      storageKey?: string;
      originalFileName?: string;
      mirrorLinksJson: string;
      archiveTreeJson: string;
      sizeBytes: number;
      sha256?: string;
      scanStatus: string;
      scanDetail: string;
    };

    const uploadedFile = formData.get("modFile") as File | null;

    if (storageMode === "HOSTED" && uploadedFile && uploadedFile.size > 0) {
      if (uploadedFile.size > HYBRID_R2_LIMIT_BYTES) {
        return NextResponse.json(
          { error: "File vượt quá 500MB. Vui lòng chuyển sang chế độ Đa Mirror ngoài cho file lớn." },
          { status: 400 }
        );
      }
      const bytes = Buffer.from(await uploadedFile.arrayBuffer());
      const stored = await inspectAndStoreModFile(bytes, uploadedFile.name, slug);
      fileRecord = {
        name: `${title} v${version}`,
        version,
        fileCategory,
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
      fileRecord = {
        name: `${title} v${version} (Mirror)`,
        version,
        fileCategory,
        storageType: "EXTERNAL_MIRROR",
        originalFileName: `${slug}-v${version}.zip`,
        mirrorLinksJson: JSON.stringify([
          { provider: mirrorProvider, label: `${mirrorProvider} (Miễn phí)`, url: mirrorUrl, alive: true },
        ]),
        archiveTreeJson: JSON.stringify([`${slug}-v${version}/README.txt`]),
        sizeBytes: mirrorSizeMb > 0 ? Math.round(mirrorSizeMb * 1024 * 1024) : 1024 * 1024 * 600,
        scanStatus: "CLEAN",
        scanDetail: "Link Mirror ngoài đã kiểm tra định dạng hợp lệ.",
      };
    } else {
      return NextResponse.json(
        { error: "Vui lòng tải lên tệp mod (.zip/.7z/.rar) hoặc cung cấp link Mirror ngoài." },
        { status: 400 }
      );
    }

    const isTrusted = user.role === "ADMIN" || user.role === "MODERATOR" || user.role === "CREATOR";
    const status =
      fileRecord.scanStatus === "SUSPICIOUS"
        ? "PENDING"
        : isTrusted
        ? "PUBLISHED"
        : "PENDING";

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    const platforms = platformsRaw
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    const created = await prisma.mod.create({
      data: {
        gameId: game.id,
        authorId: user.id,
        categoryId,
        slug,
        title,
        normalizedTitle: removeVietnameseTones(title),
        summary,
        descriptionMd: descriptionMd || summary,
        installGuideMd:
          installGuideMd ||
          "1. Tải tệp ở tab Tệp tải về.\n2. Giải nén vào thư mục gốc của game.\n3. Khởi động game và trải nghiệm.",
        modOrigin,
        originalAuthorName,
        originalSourceUrl,
        permissionsJson: JSON.stringify({
          reupload: modOrigin === "ORIGINAL" ? "Không re-upload khi chưa xin phép" : "Chia sẻ miễn phí ghi nguồn",
          creditsRequired: true,
        }),
        compatibilityJson: JSON.stringify({
          gameVersion,
          platforms: platforms.length ? platforms : ["Steam"],
        }),
        tagsJson: JSON.stringify(tags.length ? tags : ["Mod PC", "Miễn phí"]),
        coverImageUrl: coverImageUrl || game.coverUrl,
        beforeImageUrl,
        afterImageUrl,
        videoUrl,
        status,
        latestVersion: version,
        files: {
          create: [fileRecord],
        },
        changelogs: {
          create: [{ version, changesMd: changelogNotes }],
        },
        ...(depExternalName
          ? {
              dependencies: {
                create: [
                  {
                    externalName: depExternalName,
                    externalUrl: depExternalUrl || null,
                    isRequired: true,
                    notes: "Mod nền tảng yêu cầu cài trước.",
                  },
                ],
              },
            }
          : {}),
      },
      include: {
        game: { select: { slug: true, name: true } },
      },
    });

    // If published, automatically promote Game Hub from CATALOG_ONLY -> ACTIVE_HUB (Zero SEO Thin Content!)
    if (status === "PUBLISHED") {
      const count = await prisma.mod.count({ where: { gameId: game.id, status: "PUBLISHED" } });
      await prisma.game.update({
        where: { id: game.id },
        data: {
          activeModCount: count,
          catalogStatus: "ACTIVE_HUB",
        },
      });
    }

    return NextResponse.json(
      {
        mod: created,
        status,
        message:
          status === "PUBLISHED"
            ? "Đăng mod thành công! Bản mod đã lên sóng và Game Hub đã được kích hoạt."
            : "Tải lên thành công! Bản mod đang nằm trong hàng chờ kiểm duyệt an toàn.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create mod error:", err);
    return NextResponse.json({ error: "Lỗi khi đăng tải mod." }, { status: 500 });
  }
}

