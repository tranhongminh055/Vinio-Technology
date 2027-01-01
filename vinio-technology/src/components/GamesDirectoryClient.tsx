"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Globe,
  PlusCircle,
  Loader2,
  Gamepad2,
  ArrowRight,
  Sparkles,
  X,
  CheckCircle2,
} from "lucide-react";
import { formatNumber, removeVietnameseTones } from "@/lib/utils";

interface LocalGame {
  id: string;
  slug: string;
  name: string;
  steamAppId: number | null;
  catalogStatus: string;
  developer: string | null;
  releaseYear: number | null;
  coverUrl: string;
  accentHex: string;
  activeModCount: number;
  totalDownloads: number;
}

interface ExternalSteamResult {
  steamAppId: number;
  name: string;
  coverUrl: string;
  storeUrl: string;
  isActivated: boolean;
  localSlug: string | null;
  activeModCount: number;
}

export default function GamesDirectoryClient({
  initialGames,
  canAddCustomGame = false,
}: {
  initialGames: LocalGame[];
  canAddCustomGame?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [externalResults, setExternalResults] = useState<ExternalSteamResult[]>([]);
  const [searchingExternal, setSearchingExternal] = useState(false);
  const [activatingId, setActivatingId] = useState<number | null>(null);

  // Custom Unlisted PC Game Modal (zero games left out!)
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDev, setCustomDev] = useState("");
  const [customYear, setCustomYear] = useState(String(new Date().getFullYear()));
  const [customStoreUrl, setCustomStoreUrl] = useState("");
  const [customCoverUrl, setCustomCoverUrl] = useState("");
  const [customError, setCustomError] = useState("");
  const [creatingCustom, setCreatingCustom] = useState(false);

  useEffect(() => {
    const prefill = searchParams.get("addCustom");
    if (prefill) {
      setCustomName(prefill);
      setCustomOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setExternalResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingExternal(true);
      try {
        const res = await fetch(`/api/games/search-external?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (!cancelled) setExternalResults(data.results || []);
      } finally {
        if (!cancelled) setSearchingExternal(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const normalizedQ = removeVietnameseTones(query);
  const filteredLocal = initialGames.filter((g) =>
    normalizedQ ? removeVietnameseTones(g.name).includes(normalizedQ) : true
  );

  async function handleActivate(item: ExternalSteamResult) {
    if (item.isActivated && item.localSlug) {
      router.push(`/games/${item.localSlug}`);
      return;
    }
    setActivatingId(item.steamAppId);
    try {
      const res = await fetch("/api/games/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steamAppId: item.steamAppId, name: item.name }),
      });
      const data = await res.json();
      if (data.game?.slug) {
        router.push(`/games/${data.game.slug}`);
      }
    } finally {
      setActivatingId(null);
    }
  }

  async function handleCreateCustomGame(e: React.FormEvent) {
    e.preventDefault();
    setCustomError("");
    setCreatingCustom(true);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customName,
          developer: customDev,
          releaseYear: Number(customYear),
          storeUrl: customStoreUrl,
          coverUrl: customCoverUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể thêm game mới");
      setCustomOpen(false);
      router.push(`/games/${data.game.slug}`);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : "Lỗi tạo game");
    } finally {
      setCreatingCustom(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header + Universal Search */}
      <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Globe className="h-3.5 w-3.5" /> Universal PC Game Catalog — Không sót bất kỳ game nào
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
              Mọi tựa game PC trên toàn thế giới
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Gõ tên <strong className="text-white">bất kỳ game PC nào</strong> (hoặc dán thẳng link Steam Store) để tìm trong hơn 100.000+ tựa game toàn cầu và mở Game Hub tức thì. Game Indie/itch.io không có trên Steam? Bấm nút thêm mới ngay bên phải!
            </p>
          </div>
          {canAddCustomGame && (
            <button
              onClick={() => setCustomOpen(true)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#10F5A0]/40 bg-[#10F5A0]/10 px-4 py-3 text-sm font-bold text-[#10F5A0] transition hover:bg-[#10F5A0]/20 shrink-0"
            >
              <PlusCircle className="h-4 w-4" />
              Thêm Game PC Độc Lập / Indie
            </button>
          )}
        </div>

        {/* Live Universal Search Input */}
        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#10F5A0]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập tên bất kỳ game PC nào (VD: Sekiro, Hollow Knight, Terraria, Hades, Counter-Strike) hoặc dán link Steam..."
            className="w-full rounded-2xl border border-white/15 bg-[#07090E]/90 py-4 pl-12 pr-12 text-sm sm:text-base text-white placeholder-slate-500 outline-none transition focus:border-[#10F5A0]"
          />
          {searchingExternal && (
            <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-[#22D3EE]" />
          )}
        </div>
      </div>

      {/* Live External Steam Results (when typing) */}
      {query.trim().length >= 2 && (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-cyan-300">
              <Globe className="h-5 w-5" />
              Kết quả trực tiếp từ Kho Steam Toàn Cầu ({externalResults.length})
            </h2>
            <span className="text-xs text-slate-400">
              Bấm bất kỳ game nào để tự động tạo Hub & bắt đầu đăng mod
            </span>
          </div>

          {searchingExternal && externalResults.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
              <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-[#22D3EE]" />
              Đang tra cứu kho game PC toàn cầu...
            </div>
          ) : externalResults.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {externalResults.map((ext) => (
                <button
                  key={ext.steamAppId}
                  disabled={activatingId === ext.steamAppId}
                  onClick={() => handleActivate(ext)}
                  className="glass-panel glass-panel-hover flex items-center gap-3.5 rounded-2xl p-3 text-left"
                >
                  <img
                    src={`https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${ext.steamAppId}/header.jpg`}
                    alt={ext.name}
                    className="h-14 w-24 rounded-xl object-cover bg-slate-900 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{ext.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      Steam #{ext.steamAppId}
                    </p>
                    <div className="mt-1.5">
                      {activatingId === ext.steamAppId ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tạo Hub...
                        </span>
                      ) : ext.isActivated ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10F5A0]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đã mở Hub ({ext.activeModCount} mod)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300">
                          <Sparkles className="h-3.5 w-3.5" /> Kích hoạt Hub trong 2 giây
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-6 text-center text-sm text-slate-400">
              Không tìm thấy &ldquo;{query}&rdquo; trên Steam Store?{" "}
              <button
                onClick={() => {
                  setCustomName(query);
                  setCustomOpen(true);
                }}
                className="font-bold text-[#10F5A0] hover:underline"
              >
                Thêm ngay dưới dạng Game PC Độc Lập
              </button>
            </div>
          )}
        </section>
      )}

      {/* Local Active & Activated Game Hubs */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Gamepad2 className="h-5 w-5 text-[#10F5A0]" />
            Game Hubs đã kích hoạt trên Vinio ({filteredLocal.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredLocal.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.slug}`}
              className="group glass-panel glass-panel-hover overflow-hidden rounded-2xl"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={game.coverUrl}
                  alt={game.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-transparent to-black/20" />
                <span
                  className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: game.accentHex,
                    boxShadow: `0 0 12px ${game.accentHex}`,
                  }}
                />
                {game.activeModCount === 0 && (
                  <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 backdrop-blur-md">
                    Mới mở Hub
                  </span>
                )}
              </div>
              <div className="p-4">
                <h3 className="truncate text-sm font-bold text-white group-hover:text-[#10F5A0] transition">
                  {game.name}
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {game.developer || "PC Studio"} {game.releaseYear ? `• ${game.releaseYear}` : ""}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-xs">
                  <span className="font-semibold text-slate-200">{game.activeModCount} mod</span>
                  <span className="font-mono text-slate-400">
                    {formatNumber(game.totalDownloads)} lượt tải
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Modal: Add Custom / Indie / Non-Steam PC Game */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setCustomOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0c111d] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Thêm Game PC Độc Lập / Không Có Trên Steam</h3>
                <p className="text-xs text-slate-400">
                  Hỗ trợ itch.io, Epic, Battle.net, game cổ điển hoặc game Việt tự làm — không sót game nào.
                </p>
              </div>
              <button onClick={() => setCustomOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomGame} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300">Tên game PC *</label>
                <input
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="VD: Thần Trùng, Escape From Tarkov, Minecraft Java..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300">Nhà phát triển</label>
                  <input
                    value={customDev}
                    onChange={(e) => setCustomDev(e.target.value)}
                    placeholder="VD: DUT Studio"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Năm phát hành</label>
                  <input
                    type="number"
                    value={customYear}
                    onChange={(e) => setCustomYear(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300">Link trang chủ / itch.io / Epic (tùy chọn)</label>
                <input
                  value={customStoreUrl}
                  onChange={(e) => setCustomStoreUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300">Link ảnh bìa (tùy chọn)</label>
                <input
                  value={customCoverUrl}
                  onChange={(e) => setCustomCoverUrl(e.target.value)}
                  placeholder="https://... (bỏ trống sẽ dùng ảnh mặc định)"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
                />
              </div>

              {customError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {customError}
                </p>
              )}

              <button
                type="submit"
                disabled={creatingCustom}
                className="brand-btn w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm"
              >
                {creatingCustom ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
                Tạo Game Hub ngay
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

