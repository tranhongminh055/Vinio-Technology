import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { ArrowLeft, CheckCircle2, Download, Layers, ArrowRight, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const col = await prisma.collection.findUnique({
    where: { slug },
    include: {
      game: true,
      author: true,
      items: {
        orderBy: { loadOrder: "asc" },
        include: {
          mod: {
            include: {
              category: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!col) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link href="/collections" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Tất cả Bộ sưu tập
      </Link>

      <div className="glass-panel overflow-hidden rounded-3xl">
        <div className="relative h-60 overflow-hidden">
          <img src={col.coverUrl} alt={col.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b101b] via-[#0b101b]/40 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className="rounded-lg px-2.5 py-0.5 font-bold text-black"
                style={{ backgroundColor: col.game.accentHex }}
              >
                {col.game.name}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-0.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> {col.successRate}% tỷ lệ cài thành công
              </span>
              <span className="rounded-lg bg-black/70 px-2.5 py-0.5 font-mono text-slate-200">
                {formatNumber(col.totalDownloads)} lượt dùng
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">{col.title}</h1>
            <p className="mt-1 text-xs text-slate-300">Biên tập bởi {col.author.displayName}</p>
          </div>
        </div>

        <div className="p-6 whitespace-pre-line text-sm leading-7 text-slate-300">
          {col.descriptionMd}
        </div>
      </div>

      {/* Numbered Load Order */}
      <div className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <Layers className="h-5 w-5 text-[#10F5A0]" />
          Danh sách & Thứ tự cài đặt (Load Order)
        </h2>

        <div className="space-y-3">
          {col.items.map((item) => (
            <Link
              key={item.id}
              href={`/games/${col.game.slug}/mods/${item.mod.slug}`}
              className="group glass-panel glass-panel-hover flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl p-4"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#10F5A0]/15 font-mono text-lg font-extrabold text-[#10F5A0] border border-[#10F5A0]/30">
                #{item.loadOrder}
              </div>
              <img
                src={item.mod.coverImageUrl}
                alt={item.mod.title}
                className="h-16 w-28 rounded-xl object-cover border border-white/10 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-white group-hover:text-[#10F5A0] transition">
                    {item.mod.title}
                  </h3>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#22D3EE]">
                    v{item.mod.latestVersion}
                  </span>
                </div>
                {item.notes && <p className="mt-1 text-xs text-emerald-300">Ghi chú: {item.notes}</p>}
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
                  <span>{item.mod.category.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="h-3 w-3" /> {formatNumber(item.mod.totalDownloads)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <ShieldCheck className="h-3 w-3" /> Đã quét sạch
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22D3EE] shrink-0">
                Mở trang tải <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

