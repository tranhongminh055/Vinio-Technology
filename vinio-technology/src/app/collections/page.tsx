import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatNumber } from "@/lib/utils";
import { Layers, CheckCircle2, Download, ThumbsUp, ArrowRight, PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Bộ Sưu Tập Mod (Collections)",
};

export default async function CollectionsPage() {
  const [collections, currentUser] = await Promise.all([
    prisma.collection.findMany({
      include: {
        game: { select: { slug: true, name: true, accentHex: true } },
        author: { select: { displayName: true } },
        items: {
          orderBy: { loadOrder: "asc" },
          include: { mod: { select: { title: true, latestVersion: true } } },
        },
      },
      orderBy: { totalDownloads: "desc" },
    }),
    getCurrentUser(),
  ]);
  const isStaff = Boolean(currentUser && (currentUser.role === "ADMIN" || currentUser.role === "MODERATOR"));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="glass-panel rounded-3xl p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-300">
            <Layers className="h-3.5 w-3.5" /> Collections & Load Order Chuẩn
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-white">Bộ sưu tập Mod tuyển chọn</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Các bộ mod đã được cộng đồng kiểm thử tương thích 100% theo đúng thứ tự cài đặt (Load Order) để người mới chỉ cần làm theo từng bước, không lo xung đột hay văng game.
          </p>
        </div>
        {isStaff && (
          <Link
            href="/collections/new"
            className="brand-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shrink-0"
          >
            <PlusCircle className="h-4 w-4" /> Tạo Bộ sưu tập mới
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {collections.map((col) => (
          <Link
            key={col.id}
            href={`/collections/${col.slug}`}
            className="group glass-panel glass-panel-hover overflow-hidden rounded-3xl flex flex-col"
          >
            <div className="relative aspect-[16/8] overflow-hidden">
              <img
                src={col.coverUrl}
                alt={col.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/30 to-transparent" />
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-bold text-black"
                  style={{ backgroundColor: col.game.accentHex }}
                >
                  {col.game.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {col.successRate}% thành công
                </span>
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <h2 className="text-xl font-extrabold text-white group-hover:text-[#10F5A0] transition">
                  {col.title}
                </h2>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
              <p className="text-sm text-slate-300">{col.summary}</p>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Thứ tự cài đặt ({col.items.length} mod):
                </p>
                {col.items.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5 text-xs"
                  >
                    <span className="truncate text-slate-200">
                      <span className="mr-2 font-mono font-bold text-[#10F5A0]">#{item.loadOrder}</span>
                      {item.mod.title}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                      v{item.mod.latestVersion}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1 font-mono text-slate-200">
                    <Download className="h-3.5 w-3.5 text-[#22D3EE]" /> {formatNumber(col.totalDownloads)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-200">
                    <ThumbsUp className="h-3.5 w-3.5 text-[#10F5A0]" /> {formatNumber(col.endorsementCount)}
                  </span>
                  <span>bởi {col.author.displayName}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-[#10F5A0]">
                  Xem Load Order <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

