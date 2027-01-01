import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import ModCard, { type ModCardData } from "@/components/ModCard";
import { formatNumber } from "@/lib/utils";

interface HomeGameItem {
  id: string;
  slug: string;
  name: string;
  coverUrl: string;
  accentHex: string;
  activeModCount: number;
  totalDownloads: number;
}

interface HomeCollectionItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverUrl: string;
  successRate: number;
  game: { slug: string; name: string; accentHex: string };
  author: { displayName: string };
  _count: { items: number };
}
import {
  Globe,
  ShieldCheck,
  Zap,
  ArrowRight,
  Layers,
  Upload,
  CheckCircle2,
  Gamepad2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [games, trendingMods, collections, stats, currentUser] = await Promise.all([
    prisma.game.findMany({
      where: { catalogStatus: "ACTIVE_HUB" },
      orderBy: [{ totalDownloads: "desc" }, { activeModCount: "desc" }],
      take: 8,
    }),
    prisma.mod.findMany({
      where: { status: "PUBLISHED" },
      include: {
        game: { select: { slug: true, name: true, accentHex: true } },
        author: { select: { username: true, displayName: true } },
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 4 },
      },
      orderBy: [{ endorsementCount: "desc" }, { totalDownloads: "desc" }],
      take: 8,
    }),
    prisma.collection.findMany({
      include: {
        game: { select: { slug: true, name: true, accentHex: true } },
        author: { select: { displayName: true } },
        _count: { select: { items: true } },
      },
      orderBy: { totalDownloads: "desc" },
      take: 2,
    }),
    prisma.mod.aggregate({
      where: { status: "PUBLISHED" },
      _count: { id: true },
      _sum: { totalDownloads: true, endorsementCount: true },
    }),
    getCurrentUser(),
  ]);

  const isStaff = Boolean(currentUser && (currentUser.role === "ADMIN" || currentUser.role === "MODERATOR"));

  const spotlight =
    trendingMods.find((m: ModCardData) => m.beforeImageUrl && m.afterImageUrl) || trendingMods[0];

  return (
    <div className="bg-atmos-grid">
      {/* Cinematic Obsidian Atmos Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full blur-[130px] opacity-25"
          style={{
            background: "radial-gradient(circle, #10F5A0 0%, #22D3EE 45%, transparent 75%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
                Kho Mod Game PC{" "}
                <span className="brand-gradient-text">Không Giới Hạn</span> Cho Cộng Đồng Việt Nam
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Hỗ trợ <strong className="text-white">mọi tựa game PC trên toàn thế giới</strong> — đồng bộ trực tiếp kho Steam toàn cầu và cho phép thêm game Indie không giới hạn. Mọi bản mod đều được quét mã độc tự động, xem trước cây thư mục nén và tải thẳng tốc độ tối đa.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/games"
                  className="brand-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm sm:text-base"
                >
                  <Globe className="h-4 w-4" />
                  Khám phá 100% Game PC
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {isStaff ? (
                  <Link
                    href="/upload"
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-[#22D3EE]/50 hover:bg-white/[0.09] sm:text-base"
                  >
                    <Upload className="h-4 w-4 text-[#22D3EE]" />
                    Đăng tải Mod ngay
                  </Link>
                ) : (
                  <Link
                    href="/collections"
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-[#22D3EE]/50 hover:bg-white/[0.09] sm:text-base"
                  >
                    <Layers className="h-4 w-4 text-[#22D3EE]" />
                    Xem Bộ sưu tập Mod
                  </Link>
                )}
              </div>

              {/* Trust & Scale Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/[0.07]">
                <div>
                  <p className="font-mono text-2xl font-extrabold text-white">100.000+</p>
                  <p className="text-xs text-slate-400">Game PC toàn cầu hỗ trợ</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-extrabold text-[#10F5A0]">
                    {formatNumber(stats._sum.totalDownloads || 0)}
                  </p>
                  <p className="text-xs text-slate-400">Lượt tải Max Speed miễn phí</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-extrabold text-[#22D3EE]">0 đ</p>
                  <p className="text-xs text-slate-400">Không VIP • Không thu phí</p>
                </div>
              </div>
            </div>

            {/* Right Spotlight Card */}
            {spotlight && (
              <div className="lg:col-span-5">
                <Link
                  href={`/games/${spotlight.game.slug}/mods/${spotlight.slug}`}
                  className="group glass-panel glass-panel-hover block overflow-hidden rounded-3xl p-3"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
                    <img
                      src={spotlight.coverImageUrl}
                      alt={spotlight.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-black/20 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: spotlight.game.accentHex }}
                        />
                        {spotlight.game.name}
                      </span>
                      <h2 className="mt-1.5 text-lg font-bold leading-snug text-white group-hover:text-[#10F5A0] transition">
                        {spotlight.title}
                      </h2>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <ShieldCheck className="h-4 w-4" /> Quét sạch ClamAV • Có so sánh 4K
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#22D3EE]">
                      Xem chi tiết <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Active Game Hubs — Dynamic Accent Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#10F5A0]">
              Dynamic Game Hubs
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Tựa game PC đang sôi động
            </h2>
          </div>
          <Link
            href="/games"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22D3EE] hover:text-[#10F5A0] transition"
          >
            <Gamepad2 className="h-4 w-4" />
            Tìm trong 100.000+ game PC toàn cầu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {games.map((game: HomeGameItem) => (
            <Link
              key={game.id}
              href={`/games/${game.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d121f] transition duration-300 hover:-translate-y-1"
              style={{
                boxShadow: `0 0 0 1px rgba(255,255,255,0.04)`,
              }}
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={game.coverUrl}
                  alt={game.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 opacity-0 transition duration-300 group-hover:opacity-35"
                  style={{
                    background: `radial-gradient(circle at 50% 100%, ${game.accentHex}, transparent 75%)`,
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/30 to-transparent" />
                <span
                  className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full shadow-lg"
                  style={{
                    backgroundColor: game.accentHex,
                    boxShadow: `0 0 12px ${game.accentHex}`,
                  }}
                />
              </div>
              <div className="p-3.5">
                <h3 className="truncate text-sm font-bold text-white group-hover:text-[#10F5A0] transition">
                  {game.name}
                </h3>
                <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                  <span>{game.activeModCount} bản mod</span>
                  <span className="font-mono text-slate-300">
                    {formatNumber(game.totalDownloads)} tải
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Mods Editorial Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#22D3EE]">
              Tuyển chọn từ cộng đồng
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Bản Mod được đề xuất nhiều nhất
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Mẹo: Rê chuột ngang qua thẻ mod để xem nhanh bộ ảnh preview
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingMods.map((mod: ModCardData) => (
            <ModCard key={mod.id} mod={mod} />
          ))}
        </div>
      </section>

      {/* Featured Collections */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-400">
                Modpacks & Load Order
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-white">
                Bộ sưu tập cài đặt chuẩn chỉnh
              </h2>
            </div>
            <Link
              href="/collections"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#10F5A0]"
            >
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {collections.map((col: HomeCollectionItem) => (
              <Link
                key={col.id}
                href={`/collections/${col.slug}`}
                className="group glass-panel glass-panel-hover relative overflow-hidden rounded-2xl p-5 flex flex-col sm:flex-row gap-5"
              >
                <img
                  src={col.coverUrl}
                  alt={col.title}
                  className="h-36 w-full sm:w-48 rounded-xl object-cover shrink-0 border border-white/10"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="rounded-full px-2.5 py-0.5 font-semibold text-black"
                        style={{ backgroundColor: col.game.accentHex }}
                      >
                        {col.game.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-mono">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {col.successRate}% cài thành công
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-white group-hover:text-[#10F5A0] transition">
                      {col.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">{col.summary}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <Layers className="h-3.5 w-3.5 text-[#22D3EE]" /> {col._count.items} mod theo thứ tự chuẩn
                    </span>
                    <span>bởi {col.author.displayName}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4 Core Architectural Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Globe,
              color: "text-[#22D3EE]",
              title: "Phủ 100% Game PC Thế Giới",
              desc: "Tìm bất kỳ tựa game Steam nào để kích hoạt Hub trong 2 giây, hoặc tự thêm game Indie/itch.io không giới hạn.",
            },
            {
              icon: Zap,
              color: "text-[#10F5A0]",
              title: "Miễn Phí & Tải Max Speed",
              desc: "Không gói VIP, không đếm ngược, không quảng cáo popup. Kết hợp R2 băng thông mở và đa Mirror dự phòng.",
            },
            {
              icon: ShieldCheck,
              color: "text-emerald-300",
              title: "Quét Mã Độc & Xem Cây File",
              desc: "Kiểm tra SHA-256, quét thực thi đáng ngờ và xem trước cấu trúc thư mục bên trong file nén trước khi tải.",
            },
            {
              icon: Layers,
              color: "text-violet-300",
              title: "Nghiệp Vụ Chuyên Sâu",
              desc: "Đủ phiên bản Main/Optional/Old, cây phụ thuộc Dependencies, Endorse sau khi tải, Track cập nhật và Bug Tracker.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="glass-panel rounded-2xl p-5">
                <Icon className={`h-6 w-6 ${item.color}`} />
                <h3 className="mt-3 text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
