"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Gamepad2,
  Sparkles,
  Globe,
  ArrowRight,
  Loader2,
  PlusCircle,
} from "lucide-react";

interface SearchGame {
  id: string;
  slug: string;
  name: string;
  coverUrl: string;
  accentHex: string;
  activeModCount: number;
}

interface SearchMod {
  id: string;
  slug: string;
  title: string;
  latestVersion: string;
  game: { slug: string; name: string; accentHex: string };
}

interface ExternalSteamItem {
  steamAppId: number;
  name: string;
  coverUrl: string;
}

export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [games, setGames] = useState<SearchGame[]>([]);
  const [mods, setMods] = useState<SearchMod[]>([]);
  const [externalGames, setExternalGames] = useState<ExternalSteamItem[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (!cancelled) {
          setGames(data.games || []);
          setMods(data.mods || []);
          setExternalGames(data.externalGames || []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  if (!open) return null;

  async function handleActivateExternal(ext: ExternalSteamItem) {
    setActivatingId(ext.steamAppId);
    try {
      const res = await fetch("/api/games/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steamAppId: ext.steamAppId, name: ext.name }),
      });
      const data = await res.json();
      if (data.game?.slug) {
        onClose();
        router.push(`/games/${data.game.slug}`);
      }
    } finally {
      setActivatingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 sm:pt-24 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0c111d] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input Bar */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 text-[#10F5A0]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bất kỳ tựa game PC nào trên thế giới (VD: Hollow Knight, Sekiro, GTA V) hoặc tên mod..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder-slate-500 outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-[#22D3EE]" />}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {games.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Gamepad2 className="h-3.5 w-3.5 text-[#10F5A0]" /> Game Hub trên Vinio
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {games.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      onClose();
                      router.push(`/games/${g.slug}`);
                    }}
                    className="flex items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/[0.06]"
                  >
                    <img
                      src={g.coverUrl}
                      alt={g.name}
                      className="h-10 w-16 rounded-lg object-cover border border-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{g.name}</p>
                      <p className="text-xs text-slate-400">{g.activeModCount} bản mod</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {mods.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" /> Bản Mod phù hợp
              </div>
              <div className="space-y-1">
                {mods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      onClose();
                      router.push(`/games/${m.game.slug}/mods/${m.slug}`);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{m.title}</p>
                      <p className="text-xs text-slate-400">
                        {m.game.name} • <span className="font-mono text-[#10F5A0]">v{m.latestVersion}</span>
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Universal Steam Global Catalog Live Fallback — ZERO PC games missed! */}
          {externalGames.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" /> Kho Game PC Toàn Cầu (Steam Live — Kích hoạt Hub tức thì)
              </div>
              <div className="space-y-1">
                {externalGames.map((ext) => (
                  <button
                    key={ext.steamAppId}
                    disabled={activatingId === ext.steamAppId}
                    onClick={() => handleActivateExternal(ext)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-cyan-500/15 bg-cyan-500/[0.04] px-3 py-2 text-left transition hover:border-cyan-400/40 hover:bg-cyan-500/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={`https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${ext.steamAppId}/capsule_sm_120.jpg`}
                        alt={ext.name}
                        className="h-9 w-16 rounded-md object-cover bg-slate-900"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{ext.name}</p>
                        <p className="text-xs text-cyan-300/80 font-mono">
                          Steam App #{ext.steamAppId} • Chưa có mod — bấm để mở Hub ngay
                        </p>
                      </div>
                    </div>
                    {activatingId === ext.steamAppId ? (
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-300 shrink-0" />
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-semibold text-cyan-200 shrink-0">
                        <PlusCircle className="h-3.5 w-3.5" /> Mở Hub
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!loading && query.length >= 2 && games.length === 0 && mods.length === 0 && externalGames.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-400">
                Không thấy game &ldquo;{query}&rdquo; trên Steam? Bạn vẫn có thể thêm game PC độc lập / itch.io ngay!
              </p>
              <button
                onClick={() => {
                  onClose();
                  router.push(`/games?addCustom=${encodeURIComponent(query)}`);
                }}
                className="mt-3 brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm"
              >
                <PlusCircle className="h-4 w-4" /> Thêm Game PC Tùy Chỉnh
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-[#080c14] px-4 py-2 text-[11px] text-slate-400">
          <span>Hỗ trợ tìm kiếm tiếng Việt không dấu & 100% kho game PC toàn cầu</span>
          <span className="font-mono text-slate-500">ESC để đóng</span>
        </div>
      </div>
    </div>
  );
}

