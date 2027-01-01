import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { removeVietnameseTones } from "@/lib/utils";

async function recalculateGameCounts(gameId: string) {
  const agg = await prisma.mod.aggregate({
    where: { gameId, status: "PUBLISHED" },
    _count: { id: true },
    _sum: { totalDownloads: true },
  });
  await prisma.game.update({
    where: { id: gameId },
    data: {
      activeModCount: agg._count.id,
      totalDownloads: agg._sum.totalDownloads || 0,
      catalogStatus: agg._count.id > 0 ? "ACTIVE_HUB" : "CATALOG_ONLY",
    },
  });
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const mod = await prisma.mod.findUnique({
    where: { id },
    include: {
      game: true,
      category: true,
      files: { orderBy: { createdAt: "desc" } },
      dependencies: {
        include: {
          requiredMod: { select: { id: true, title: true, slug: true, latestVersion: true } },
        },
      },
      changelogs: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!mod) return NextResponse.json({ error: "Không tìm thấy Mod." }, { status: 404 });
  return NextResponse.json({ mod });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Chỉ Quản trị viên mới có quyền chỉnh sửa mod." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.mod.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Mod không tồn tại." }, { status: 404 });

  const body = (await req.json()) as {
    title?: string;
    summary?: string;
    descriptionMd?: string;
    installGuideMd?: string;
    categoryId?: string;
    modOrigin?: string;
    originalAuthorName?: string | null;
    originalSourceUrl?: string | null;
    status?: string;
    latestVersion?: string;
    coverImageUrl?: string;
    beforeImageUrl?: string | null;
    afterImageUrl?: string | null;
    compatibilityJson?: string;
    permissionsJson?: string;
    tagsJson?: string;
    addDependency?: {
      requiredModId?: string;
      externalName?: string;
      externalUrl?: string;
      isRequired?: boolean;
      notes?: string;
    };
    removeDependencyId?: string;
  };

  if (body.addDependency) {
    const dep = body.addDependency;
    if (dep.requiredModId && dep.requiredModId === id) {
      return NextResponse.json({ error: "Mod không thể phụ thuộc chính nó." }, { status: 400 });
    }
    const createdDep = await prisma.modDependency.create({
      data: {
        modId: id,
        requiredModId: dep.requiredModId || null,
        externalName: dep.externalName?.trim() || null,
        externalUrl: dep.externalUrl?.trim() || null,
        isRequired: dep.isRequired ?? true,
        notes: dep.notes?.trim() || null,
      },
      include: {
        requiredMod: { select: { id: true, title: true, slug: true, latestVersion: true } },
      },
    });
    return NextResponse.json({ dependency: createdDep });
  }

  if (body.removeDependencyId) {
    await prisma.modDependency.delete({ where: { id: body.removeDependencyId } });
    return NextResponse.json({ ok: true });
  }

  const updated = await prisma.mod.update({
    where: { id },
    data: {
      ...(body.title ? { title: body.title.trim(), normalizedTitle: removeVietnameseTones(body.title) } : {}),
      ...(body.summary !== undefined ? { summary: body.summary.trim() } : {}),
      ...(body.descriptionMd !== undefined ? { descriptionMd: body.descriptionMd } : {}),
      ...(body.installGuideMd !== undefined ? { installGuideMd: body.installGuideMd } : {}),
      ...(body.categoryId ? { categoryId: body.categoryId } : {}),
      ...(body.modOrigin ? { modOrigin: body.modOrigin } : {}),
      ...(body.originalAuthorName !== undefined ? { originalAuthorName: body.originalAuthorName } : {}),
      ...(body.originalSourceUrl !== undefined ? { originalSourceUrl: body.originalSourceUrl } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.latestVersion ? { latestVersion: body.latestVersion.trim() } : {}),
      ...(body.coverImageUrl ? { coverImageUrl: body.coverImageUrl.trim() } : {}),
      ...(body.beforeImageUrl !== undefined ? { beforeImageUrl: body.beforeImageUrl } : {}),
      ...(body.afterImageUrl !== undefined ? { afterImageUrl: body.afterImageUrl } : {}),
      ...(body.compatibilityJson ? { compatibilityJson: body.compatibilityJson } : {}),
      ...(body.permissionsJson ? { permissionsJson: body.permissionsJson } : {}),
      ...(body.tagsJson ? { tagsJson: body.tagsJson } : {}),
    },
  });

  if (body.status && body.status !== existing.status) {
    await recalculateGameCounts(existing.gameId);
  }

  return NextResponse.json({ mod: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return NextResponse.json({ error: "Chỉ Quản trị viên mới có quyền xóa mod." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.mod.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Mod không tồn tại." }, { status: 404 });

  await prisma.mod.delete({ where: { id } });
  await recalculateGameCounts(existing.gameId);

  return NextResponse.json({ ok: true });
}

