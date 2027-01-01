"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ModCard, { type ModCardData } from "./ModCard";
import { removeVietnameseTones, safeJsonParse } from "@/lib/utils";
import { Search, SlidersHorizontal, Upload, Sparkles, Clock } from "lucide-react";

interface CategoryItem {
  id: string;
  slug: string;
  name: string;
}

type HubModItem = ModCardData & {
  tagsJson?: string;
  createdAt?: string;
  updatedAt?: string;
};

export default function GameHubClient({
  gameSlug,
  gameName,
  accentHex,
  categories,
  mods,
  canUpload = false,
}: {
  gameSlug: string;
  gameName: string;
  accentHex: string;
  categories: CategoryItem[];
  mods: HubModItem[];
  canUpload?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedOrigin, setSelectedOrigin] = useState("ALL");
  const [timeRange, setTimeRange] = useState<"all" | "30d" | "7d" | "24h">("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState("trending");

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of mods) {
      for (const tag of safeJsonParse<string[]>(m.tagsJson, [])) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [mods]);

  const filtered = useMemo(() => {
    const q = removeVietnameseTones(search);
    const now = Date.now();
    const maxAgeMs =
      timeRange === "24h"
        ? 86_400_000
        : timeRange === "7d"
        ? 7 * 86_400_000
        : timeRange === "30d"
        ? 30 * 86_400_000
        : Infinity;

    const list = mods.filter((m) => {
      if (selectedCategory !== "all" && m.category.name !== selectedCategory) return false;
      if (selectedOrigin !== "ALL" && m.modOrigin !== selectedOrigin) return false;
      if (selectedTag) {
        const tags = safeJsonParse<string[]>(m.tagsJson, []);
        if (!tags.includes(selectedTag)) return false;
      }
      if (maxAgeMs !== Infinity && m.updatedAt) {
        const age = now - new Date(m.updatedAt).getTime();
        if (age > maxAgeMs) return false;
      }
      if (q) {
        const hay = removeVietnameseTones(`${m.title} ${m.summary} ${m.author.displayName} ${m.tagsJson || ""}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "downloads") return [...list].sort((a, b) => b.totalDownloads - a.totalDownloads);
    if (sortBy === "endorse") return [...list].sort((a, b) => b.endorsementCount - a.endorsementCount);
    if (sortBy === "updated") {
      return [...list].sort(
        (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      );
    }
    return [...list].sort(
      (a, b) => b.endorsementCount * 3 + b.totalDownloads - (a.endorsementCount * 3 + a.totalDownloads)
    );
  }, [mods, search, selectedCategory, selectedOrigin, timeRange, selectedTag, sortBy]);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm mod trong ${gameName} (hỗ trợ gõ không dấu)...`}
              className="w-full rounded-xl border border-white/10 bg-[#07090E] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Nexus Time-Range Filter */}
            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-[#22D3EE]" />
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
                className="bg-transparent font-semibold text-slate-200 outline-none"
              >
                <option value="all" className="bg-[#0c111d]">Mọi thời đại</option>
                <option value="30d" className="bg-[#0c111d]">30 ngày qua</option>
                <option value="7d" className="bg-[#0c111d]">7 ngày qua</option>
                <option value="24h" className="bg-[#0c111d]">Hôm nay (24h)</option>
              </select>
            </div>

            <select
              value={selectedOrigin}
              onChange={(e) => setSelectedOrigin(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs font-semibold text-slate-200 outline-none focus:border-[#10F5A0]"
            >
              <option value="ALL">Mọi nguồn gốc</option>
              <option value="ORIGINAL">Tự sáng tạo</option>
              <option value="TRANSLATION">Bản Việt hóa</option>
              <option value="CURATED">Tổng hợp có nguồn</option>
            </select>

            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-semibold text-slate-200 outline-none"
              >
                <option value="trending" className="bg-[#0c111d]">Phổ biến nhất</option>
                <option value="downloads" className="bg-[#0c111d]">Lượt tải cao nhất</option>
                <option value="endorse" className="bg-[#0c111d]">Endorse cao nhất</option>
                <option value="updated" className="bg-[#0c111d]">Mới cập nhật</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tag Quick Filters */}
        {availableTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">Tags nổi bật:</span>
            {availableTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? "bg-[#22D3EE] text-black font-bold"
                      : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}

        {/* Universal Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${selectedCategory === "all"
                ? "text-black"
                : "border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]"
              }`}
            style={selectedCategory === "all" ? { backgroundColor: accentHex } : undefined}
          >
            Tất cả ({mods.length})
          </button>
          {categories.map((cat) => {
            const count = mods.filter((m) => m.category.name === cat.name).length;
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${active
                    ? "text-black font-bold"
                    : "border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]"
                  }`}
                style={active ? { backgroundColor: accentHex } : undefined}
              >
                {cat.name} {count > 0 ? `(${count})` : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid or First-Uploader CTA */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((mod) => (
            <ModCard key={mod.id} mod={mod} />
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15"
            style={{ backgroundColor: `${accentHex}20`, color: accentHex }}
          >
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-white">
            {mods.length === 0
              ? `Hub cho ${gameName} đã sẵn sàng!`
              : "Không tìm thấy mod khớp bộ lọc hiện tại"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            {mods.length === 0
              ? `Hub cho ${gameName} đã sẵn sàng trên Vinio Technology. Đội ngũ quản trị sẽ sớm cập nhật các bản mod sạch và hướng dẫn cài tiếng Việt cho tựa game này.`
              : "Thử xóa bớt bộ lọc danh mục hoặc từ khóa tìm kiếm."}
          </p>
          {canUpload && (
            <Link
              href={`/upload?game=${gameSlug}`}
              className="brand-btn mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
            >
              <Upload className="h-4 w-4" />
              Đăng bản mod đầu tiên cho {gameName}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
