"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, ThumbsUp, ShieldCheck, Layers, Sparkles } from "lucide-react";
import { formatNumber, MOD_ORIGIN_META } from "@/lib/utils";

export interface ModCardData {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string;
  beforeImageUrl?: string | null;
  afterImageUrl?: string | null;
  modOrigin: string;
  latestVersion: string;
  totalDownloads: number;
  endorsementCount: number;
  hasVietnameseGuide: boolean;
  game: { slug: string; name: string; accentHex: string };
  author: { username: string; displayName: string };
  category: { name: string };
  images?: Array<{ url: string }>;
}

export default function ModCard({ mod }: { mod: ModCardData }) {
  const gallery = [
    mod.coverImageUrl,
    ...(mod.images?.map((i) => i.url).filter((u) => u !== mod.coverImageUrl) || []),
  ].slice(0, 4);

  const [activeIdx, setActiveIdx] = useState(0);
  const origin = MOD_ORIGIN_META[mod.modOrigin] || MOD_ORIGIN_META.ORIGINAL;

  const originBadgeClass =
    origin.color === "cyan"
      ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/30"
      : origin.color === "violet"
      ? "bg-violet-500/20 text-violet-200 border-violet-400/30"
      : "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (gallery.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    setActiveIdx(Math.floor(ratio * gallery.length));
  }

  return (
    <Link
      href={`/games/${mod.game.slug}/mods/${mod.slug}`}
      className="group glass-panel glass-panel-hover flex flex-col overflow-hidden rounded-2xl"
    >
      {/* Hover-Scrub Cinematic Thumbnail */}
      <div
        className="relative aspect-[16/9] w-full overflow-hidden bg-[#0a0f1a]"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setActiveIdx(0)}
      >
        <img
          src={gallery[activeIdx] || mod.coverImageUrl}
          alt={mod.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-transparent to-black/30" />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-md ${originBadgeClass}`}>
            {origin.label}
          </span>
          {mod.beforeImageUrl && mod.afterImageUrl && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3 w-3" /> So sánh 4K
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3">
          <span
            title="Đã quét ClamAV & SHA-256 an toàn"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-black/60 px-2 py-0.5 text-[11px] font-medium text-emerald-300 backdrop-blur-md"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Sạch
          </span>
        </div>

        {/* Bottom Overlay: Game Pill & Scrub Indicators */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: mod.game.accentHex || "#10F5A0" }}
            />
            {mod.game.name}
          </span>
          <span className="rounded-md bg-black/65 px-2 py-0.5 font-mono text-[11px] text-slate-300 backdrop-blur-md">
            v{mod.latestVersion}
          </span>
        </div>

        {gallery.length > 1 && (
          <div className="absolute bottom-0 left-0 right-0 flex gap-1 px-3 pb-1 opacity-0 transition group-hover:opacity-100">
            {gallery.map((_, idx) => (
              <div
                key={idx}
                className={`h-0.5 flex-1 rounded-full transition ${
                  idx === activeIdx ? "bg-[#10F5A0]" : "bg-white/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Layers className="h-3 w-3 text-[#22D3EE]" /> {mod.category.name}
          </span>
          <span>•</span>
          <span className="truncate">bởi {mod.author.displayName}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-base font-bold leading-snug text-white transition group-hover:text-[#10F5A0]">
          {mod.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-400">
          {mod.summary}
        </p>

        {/* Footer Metrics */}
        <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs">
          <div className="flex items-center gap-3.5 text-slate-300">
            <span className="inline-flex items-center gap-1 font-mono">
              <Download className="h-3.5 w-3.5 text-[#22D3EE]" />
              {formatNumber(mod.totalDownloads)}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <ThumbsUp className="h-3.5 w-3.5 text-[#10F5A0]" />
              {formatNumber(mod.endorsementCount)}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-300/90">
            Miễn phí 100%
          </span>
        </div>
      </div>
    </Link>
  );
}

