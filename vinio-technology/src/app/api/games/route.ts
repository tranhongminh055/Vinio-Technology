import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pickAccentForSeed, removeVietnameseTones, slugify } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const includeEmpty = req.nextUrl.searchParams.get("includeEmpty") === "true";

  const normalized = removeVietnameseTones(q);
  const games = await prisma.game.findMany({
    where: {
      ...(normalized ? { normalizedName: { contains: normalized } } : {}),
      ...(!includeEmpty && !normalized ? { catalogStatus: "ACTIVE_HUB" } : {}),
    },
    orderBy: [{ activeModCount: "desc" }, { totalDownloads: "desc" }, { name: "asc" }],
    take: 60,
  });

  return NextResponse.json({ games });
}

// Create a Custom / Unlisted PC Game (Indie, itch.io, fan-game, non-Steam) so ZERO PC games are missed!
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên mới có quyền thêm game PC tùy chỉnh." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      name?: string;
      developer?: string;
      releaseYear?: number;
      storeUrl?: string;
      coverUrl?: string;
      description?: string;
      genres?: string[];
    };

    const name = (body.name || "").trim();
    if (name.length < 2) {
      return NextResponse.json({ error: "Tên game phải từ 2 ký tự trở lên." }, { status: 400 });
    }

    const baseSlug = slugify(name) || `pc-game-${Date.now()}`;
    const existing = await prisma.game.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return NextResponse.json({ game: existing, alreadyExisted: true });
    }

    const defaultCover =
      body.coverUrl?.trim() ||
      `https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80`;

    const game = await prisma.game.create({
      data: {
        slug: baseSlug,
        name,
        normalizedName: removeVietnameseTones(name),
        storeUrl: body.storeUrl?.trim() || null,
        catalogStatus: user.role === "ADMIN" || user.role === "MODERATOR" ? "CATALOG_ONLY" : "CUSTOM_PENDING",
        isCustomGame: true,
        developer: body.developer?.trim() || "Indie / PC Studio",
        releaseYear: body.releaseYear ? Number(body.releaseYear) : new Date().getFullYear(),
        genresJson: JSON.stringify(body.genres?.length ? body.genres : ["PC Game", "Indie"]),
        description:
          body.description?.trim() ||
          `Kho mod cộng đồng 100% miễn phí cho ${name} trên Vinio Technology.`,
        coverUrl: defaultCover,
        heroBgUrl: defaultCover,
        accentHex: pickAccentForSeed(name),
      },
    });

    return NextResponse.json({ game }, { status: 201 });
  } catch (err) {
    console.error("Create custom game error:", err);
    return NextResponse.json({ error: "Không thể tạo game mới." }, { status: 500 });
  }
}

