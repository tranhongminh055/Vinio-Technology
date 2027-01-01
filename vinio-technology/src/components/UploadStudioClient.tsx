"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  Globe,
  Search,
  CheckCircle2,
  HardDrive,
  Cloud,
  Loader2,
  Sparkles,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

interface GameOption {
  id: string;
  slug: string;
  name: string;
  coverUrl: string;
}

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
}

interface SteamHit {
  steamAppId: number;
  name: string;
  isActivated: boolean;
}

export default function UploadStudioClient({
  games: initialGames,
  categories,
  isLoggedIn,
}: {
  games: GameOption[];
  categories: CategoryOption[];
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [games, setGames] = useState<GameOption[]>(initialGames);
  const [selectedGameId, setSelectedGameId] = useState(initialGames[0]?.id || "");
  const [steamQuery, setSteamQuery] = useState("");
  const [steamHits, setSteamHits] = useState<SteamHit[]>([]);
  const [searchingSteam, setSearchingSteam] = useState(false);
  const [activatingId, setActivatingId] = useState<number | null>(null);

  // Mod Fields
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [descriptionMd, setDescriptionMd] = useState("");
  const [installGuideMd, setInstallGuideMd] = useState(
    "1. Tải tệp ở tab Tệp tải về.\n2. Giải nén vào thư mục cài đặt gốc của game.\n3. Mở game và thưởng thức!"
  );
  const [modOrigin, setModOrigin] = useState("ORIGINAL");
  const [originalAuthorName, setOriginalAuthorName] = useState("");
  const [originalSourceUrl, setOriginalSourceUrl] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [fileCategory, setFileCategory] = useState("MAIN");
  const [gameVersion, setGameVersion] = useState("Mới nhất");
  const [platforms, setPlatforms] = useState("Steam, Epic, GOG");
  const [tags, setTags] = useState("Mod PC, Tiếng Việt");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [beforeImageUrl, setBeforeImageUrl] = useState("");
  const [afterImageUrl, setAfterImageUrl] = useState("");
  const [depExternalName, setDepExternalName] = useState("");
  const [depExternalUrl, setDepExternalUrl] = useState("");
  const [changelogNotes, setChangelogNotes] = useState("- Phát hành phiên bản đầu tiên trên Vinio Technology.");

  // Hybrid Storage Fields
  const [storageMode, setStorageMode] = useState<"HOSTED" | "EXTERNAL_MIRROR">("HOSTED");
  const [modFile, setModFile] = useState<File | null>(null);
  const [mirrorProvider, setMirrorProvider] = useState("Gofile");
  const [mirrorUrl, setMirrorUrl] = useState("");
  const [mirrorSizeMb, setMirrorSizeMb] = useState("750");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const preSlug = searchParams.get("game");
    if (preSlug) {
      const found = games.find((g) => g.slug === preSlug);
      if (found) setSelectedGameId(found.id);
    }
  }, [searchParams, games]);

  useEffect(() => {
    if (steamQuery.trim().length < 2) {
      setSteamHits([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setSearchingSteam(true);
      try {
        const res = await fetch(`/api/games/search-external?q=${encodeURIComponent(steamQuery)}`);
        const data = await res.json();
        if (!cancelled) setSteamHits(data.results || []);
      } finally {
        if (!cancelled) setSearchingSteam(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [steamQuery]);

  async function activateAndSelectSteamGame(hit: SteamHit) {
    setActivatingId(hit.steamAppId);
    try {
      const res = await fetch("/api/games/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steamAppId: hit.steamAppId, name: hit.name }),
      });
      const data = await res.json();
      if (data.game) {
        setGames((prev) =>
          prev.some((g) => g.id === data.game.id) ? prev : [data.game, ...prev]
        );
        setSelectedGameId(data.game.id);
        setSteamQuery("");
        setSteamHits([]);
      }
    } finally {
      setActivatingId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("gameId", selectedGameId);
      fd.append("categoryId", categoryId);
      fd.append("title", title);
      fd.append("summary", summary);
      fd.append("descriptionMd", descriptionMd);
      fd.append("installGuideMd", installGuideMd);
      fd.append("modOrigin", modOrigin);
      fd.append("originalAuthorName", originalAuthorName);
      fd.append("originalSourceUrl", originalSourceUrl);
      fd.append("version", version);
      fd.append("fileCategory", fileCategory);
      fd.append("gameVersion", gameVersion);
      fd.append("platforms", platforms);
      fd.append("tags", tags);
      fd.append("coverImageUrl", coverImageUrl);
      fd.append("beforeImageUrl", beforeImageUrl);
      fd.append("afterImageUrl", afterImageUrl);
      fd.append("depExternalName", depExternalName);
      fd.append("depExternalUrl", depExternalUrl);
      fd.append("changelogNotes", changelogNotes);
      fd.append("storageMode", storageMode);
      if (storageMode === "HOSTED" && modFile) {
        fd.append("modFile", modFile);
      } else {
        fd.append("mirrorProvider", mirrorProvider);
        fd.append("mirrorUrl", mirrorUrl);
        fd.append("mirrorSizeMb", mirrorSizeMb);
      }

      const res = await fetch("/api/mods", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đăng mod thất bại");

      if (data.status === "PUBLISHED") {
        router.push(`/games/${data.mod.game.slug}/mods/${data.mod.slug}`);
      } else {
        router.push(`/games/${data.mod.game.slug}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi đăng tải");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedGame = games.find((g) => g.id === selectedGameId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10F5A0]/30 bg-[#10F5A0]/10 px-3 py-1 text-xs font-bold text-[#10F5A0]">
          <Sparkles className="h-3.5 w-3.5" /> Vinio Creator Upload Studio
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">Đăng tải bản Mod mới (100% Miễn phí)</h1>
        <p className="mt-1 text-sm text-slate-400">
          Hỗ trợ đăng mod cho bất kỳ tựa game PC nào trên thế giới. File ≤ 500MB tự động quét virus, băm SHA-256 và xem trước cây thư mục `.zip`.
        </p>
      </div>

      {!isLoggedIn && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            Bạn chưa đăng nhập. Hãy bấm nút <strong>Đăng nhập</strong> ở góc trên bên phải (có thể chọn đăng nhập nhanh 1-click tài khoản Modder/Admin) trước khi xuất bản mod.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* STEP 1: SELECT ANY PC GAME IN THE WORLD */}
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10F5A0] text-xs font-extrabold text-black">1</span>
            Chọn tựa Game PC (Phủ 100% game toàn cầu)
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-300">Chọn từ danh sách Hub đã kích hoạt *</label>
              <select
                value={selectedGameId}
                onChange={(e) => setSelectedGameId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-cyan-300 flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> Chưa thấy game? Tìm trực tiếp trên Steam (100K+ game)
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  value={steamQuery}
                  onChange={(e) => setSteamQuery(e.target.value)}
                  placeholder="Gõ tên bất kỳ game PC nào (VD: Sekiro, Terraria)..."
                  className="w-full rounded-xl border border-cyan-500/30 bg-[#07090E] py-2.5 pl-9 pr-9 text-sm text-white outline-none focus:border-cyan-400"
                />
                {searchingSteam && (
                  <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-400" />
                )}
              </div>
            </div>
          </div>

          {steamHits.length > 0 && (
            <div className="rounded-xl border border-cyan-500/20 bg-[#07090E] p-2 space-y-1 max-h-48 overflow-y-auto">
              {steamHits.map((hit) => (
                <button
                  type="button"
                  key={hit.steamAppId}
                  onClick={() => activateAndSelectSteamGame(hit)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-cyan-500/10 transition"
                >
                  <span className="font-semibold text-white">{hit.name}</span>
                  <span className="text-cyan-300 font-semibold">
                    {activatingId === hit.steamAppId ? "Đang chọn..." : "+ Chọn game này"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {selectedGame && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-[#10F5A0]" />
                Đang chọn game: <strong className="text-white">{selectedGame.name}</strong>
              </span>
              <Link href="/games?addCustom=Game%20PC%20Moi" className="text-cyan-300 hover:underline">
                Game không có trên Steam? Thêm mới
              </Link>
            </div>
          )}
        </section>

        {/* STEP 2: MOD INFORMATION & VIETNAMESE GUIDE */}
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22D3EE] text-xs font-extrabold text-black">2</span>
            Thông tin Mod, Nguồn gốc & Hướng dẫn Tiếng Việt
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Tên bản Mod *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Việt Hóa Full 100% + Font Sắc Nét hoặc Đồ Họa 4K Ultra..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300">Danh mục *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300">Phân loại nguồn gốc (Permissions)</label>
              <select
                value={modOrigin}
                onChange={(e) => setModOrigin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              >
                <option value="ORIGINAL">Tự sáng tạo (Original Creator)</option>
                <option value="TRANSLATION">Bản Việt hóa (Translation)</option>
                <option value="CURATED">Tổng hợp có ghi nguồn tác giả gốc</option>
              </select>
            </div>

            {modOrigin !== "ORIGINAL" && (
              <>
                <input
                  value={originalAuthorName}
                  onChange={(e) => setOriginalAuthorName(e.target.value)}
                  placeholder="Tên tác giả gốc (nếu tổng hợp/dịch)"
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#10F5A0]"
                />
                <input
                  value={originalSourceUrl}
                  onChange={(e) => setOriginalSourceUrl(e.target.value)}
                  placeholder="Link nguồn gốc (GitHub / trang tác giả)"
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#10F5A0]"
                />
              </>
            )}

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Mô tả ngắn gọn (hiển thị trên Card) *</label>
              <input
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tóm tắt tính năng nổi bật nhất trong 1–2 câu..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Giới thiệu chi tiết</label>
              <textarea
                rows={4}
                value={descriptionMd}
                onChange={(e) => setDescriptionMd(e.target.value)}
                placeholder="Mô tả đầy đủ tính năng, lưu ý FPS, tương thích..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-emerald-300">Hướng dẫn cài đặt từng bước (Tiếng Việt) *</label>
              <textarea
                required
                rows={4}
                value={installGuideMd}
                onChange={(e) => setInstallGuideMd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300">Phiên bản game tương thích</label>
              <input
                value={gameVersion}
                onChange={(e) => setGameVersion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Nền tảng hỗ trợ (cách bằng dấu phẩy)</label>
              <input
                value={platforms}
                onChange={(e) => setPlatforms(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300">Ảnh bìa Mod (URL — bỏ trống dùng ảnh Game)</label>
              <input
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Tags (cách bằng dấu phẩy)</label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">Ảnh Trước khi mod (Before Slider — tùy chọn)</label>
              <input
                value={beforeImageUrl}
                onChange={(e) => setBeforeImageUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Ảnh Sau khi mod (After Slider — tùy chọn)</label>
              <input
                value={afterImageUrl}
                onChange={(e) => setAfterImageUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">Mod nền yêu cầu (Dependency — tùy chọn)</label>
              <input
                value={depExternalName}
                onChange={(e) => setDepExternalName(e.target.value)}
                placeholder="VD: SMAPI, SKSE64, Script Hook V..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Link tải Mod nền (tùy chọn)</label>
              <input
                value={depExternalUrl}
                onChange={(e) => setDepExternalUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
          </div>
        </section>

        {/* STEP 3: HYBRID FILE UPLOAD (R2 / LOCAL <= 500MB vs EXTERNAL MIRROR > 500MB) */}
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-400 text-xs font-extrabold text-black">3</span>
            Lưu trữ Kết hợp (Hybrid R2 Direct / Đa Mirror) & Quét Mã Độc
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setStorageMode("HOSTED")}
              className={`rounded-2xl border p-4 text-left transition ${
                storageMode === "HOSTED"
                  ? "border-[#10F5A0] bg-[#10F5A0]/10"
                  : "border-white/10 bg-[#07090E] hover:border-white/25"
              }`}
            >
              <HardDrive className="h-5 w-5 text-[#10F5A0]" />
              <p className="mt-2 text-sm font-bold text-white">Tải trực tiếp lên Vinio R2 (≤ 500MB)</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Tự động quét virus, băm SHA-256, trích xuất cây thư mục `.zip` & tải Max Speed miễn phí.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStorageMode("EXTERNAL_MIRROR")}
              className={`rounded-2xl border p-4 text-left transition ${
                storageMode === "EXTERNAL_MIRROR"
                  ? "border-[#22D3EE] bg-[#22D3EE]/10"
                  : "border-white/10 bg-[#07090E] hover:border-white/25"
              }`}
            >
              <Cloud className="h-5 w-5 text-[#22D3EE]" />
              <p className="mt-2 text-sm font-bold text-white">Gắn Link Mirror ngoài (&gt; 500MB)</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Dành cho bản mod 4K/Overhaul nhiều GB (Google Drive, Gofile, Pixeldrain, Mega, Fshare).
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-300">Phiên bản tệp *</label>
              <input
                required
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 font-mono text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Loại tệp (chuẩn phân nhóm)</label>
              <select
                value={fileCategory}
                onChange={(e) => setFileCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-sm text-white outline-none"
              >
                <option value="MAIN">Main File (Tệp chính bắt buộc)</option>
                <option value="UPDATE">Update File (Bản vá cập nhật)</option>
                <option value="OPTIONAL">Optional File (Tùy chọn mở rộng)</option>
                <option value="MISC">Miscellaneous (Công cụ phụ trợ)</option>
              </select>
            </div>
          </div>

          {storageMode === "HOSTED" ? (
            <div className="rounded-2xl border-2 border-dashed border-white/15 bg-[#07090E] p-6 text-center">
              <Upload className="mx-auto h-8 w-8 text-[#10F5A0]" />
              <p className="mt-2 text-sm font-semibold text-white">
                {modFile ? `Đã chọn: ${modFile.name} (${(modFile.size / 1024 / 1024).toFixed(2)} MB)` : "Chọn tệp mod (.zip, .7z, .rar, .pak, .scs...)"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tối đa 500MB cho lưu trữ trực tiếp. Hệ thống tự phân tích cây thư mục nếu là tệp `.zip`.
              </p>
              <input
                type="file"
                onChange={(e) => setModFile(e.target.files?.[0] || null)}
                className="mt-4 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#10F5A0] file:px-4 file:py-2 file:text-xs file:font-bold file:text-black hover:file:brightness-110"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-slate-300">Nhà cung cấp Mirror</label>
                <select
                  value={mirrorProvider}
                  onChange={(e) => setMirrorProvider(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                >
                  <option>Gofile</option>
                  <option>Google Drive</option>
                  <option>Pixeldrain</option>
                  <option>Mega</option>
                  <option>Fshare</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300">Link tải trực tiếp *</label>
                <input
                  required
                  value={mirrorUrl}
                  onChange={(e) => setMirrorUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300">Dung lượng ước tính (MB)</label>
                <input
                  type="number"
                  value={mirrorSizeMb}
                  onChange={(e) => setMirrorSizeMb(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-300">Ghi chú phiên bản (Changelog)</label>
            <textarea
              rows={2}
              value={changelogNotes}
              onChange={(e) => setChangelogNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs text-white outline-none focus:border-[#10F5A0]"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[#10F5A0]" />
            Cấm tuyệt đối file game lậu/crack hoặc phần mềm độc hại.
          </p>
          <button
            type="submit"
            disabled={submitting || !isLoggedIn}
            className="brand-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-sm disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Xuất bản Mod lên Vinio Technology
          </button>
        </div>
      </form>
    </div>
  );
}

