"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  Save,
  Trash2,
  GitBranch,
  CheckCircle2,
  Loader2,
  FileArchive,
  BellRing,
  Plus,
} from "lucide-react";
import { FILE_CATEGORY_META, formatBytes } from "@/lib/utils";

interface ManagedFile {
  id: string;
  name: string;
  version: string;
  fileCategory: string;
  sizeBytes: number;
  downloadCount: number;
  storageType: string;
}

interface ManagedDep {
  id: string;
  isRequired: boolean;
  notes: string | null;
  externalName: string | null;
  externalUrl: string | null;
  requiredMod: { id: string; title: string; latestVersion: string } | null;
}

export default function AdminModManagerClient({
  mod,
  sameGameMods,
  trackerCount,
}: {
  mod: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    descriptionMd: string;
    installGuideMd: string;
    status: string;
    latestVersion: string;
    coverImageUrl: string;
    beforeImageUrl: string | null;
    afterImageUrl: string | null;
    game: { slug: string; name: string };
    files: ManagedFile[];
    dependencies: ManagedDep[];
  };
  sameGameMods: Array<{ id: string; title: string; latestVersion: string }>;
  trackerCount: number;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"files" | "edit" | "deps">("files");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Files & Versioning state
  const [files, setFiles] = useState<ManagedFile[]>(mod.files);
  const [fileName, setFileName] = useState(`${mod.title} v`);
  const [fileVersion, setFileVersion] = useState("");
  const [fileCategory, setFileCategory] = useState("MAIN");
  const [fileDesc, setFileDesc] = useState("");
  const [changelogNotes, setChangelogNotes] = useState("");
  const [archiveOldMain, setArchiveOldMain] = useState(true);
  const [notifyTrackers, setNotifyTrackers] = useState(true);
  const [storageMode, setStorageMode] = useState<"HOSTED" | "EXTERNAL_MIRROR">("HOSTED");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [mirrorUrl, setMirrorUrl] = useState("");
  const [mirrorProvider, setMirrorProvider] = useState("Gofile");
  const [mirrorSizeMb, setMirrorSizeMb] = useState("700");
  const [uploadingFile, setUploadingFile] = useState(false);

  // Edit info state
  const [title, setTitle] = useState(mod.title);
  const [summary, setSummary] = useState(mod.summary);
  const [descriptionMd, setDescriptionMd] = useState(mod.descriptionMd);
  const [installGuideMd, setInstallGuideMd] = useState(mod.installGuideMd);
  const [status, setStatus] = useState(mod.status);
  const [beforeImageUrl, setBeforeImageUrl] = useState(mod.beforeImageUrl || "");
  const [afterImageUrl, setAfterImageUrl] = useState(mod.afterImageUrl || "");
  const [savingInfo, setSavingInfo] = useState(false);

  // Dependencies state
  const [deps, setDeps] = useState<ManagedDep[]>(mod.dependencies);
  const [depMode, setDepMode] = useState<"internal" | "external">("internal");
  const [depModId, setDepModId] = useState(sameGameMods[0]?.id || "");
  const [depExtName, setDepExtName] = useState("");
  const [depExtUrl, setDepExtUrl] = useState("");
  const [depRequired, setDepRequired] = useState(true);
  const [depNotes, setDepNotes] = useState("");

  function flash(type: "ok" | "err", text: string) {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  }

  async function handleReleaseFile(e: React.FormEvent) {
    e.preventDefault();
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("name", fileName);
      fd.append("version", fileVersion);
      fd.append("fileCategory", fileCategory);
      fd.append("description", fileDesc);
      fd.append("changelogNotes", changelogNotes);
      fd.append("archiveOldMain", String(archiveOldMain));
      fd.append("notifyTrackers", String(notifyTrackers));
      fd.append("storageMode", storageMode);
      if (storageMode === "HOSTED" && uploadFile) {
        fd.append("modFile", uploadFile);
      } else {
        fd.append("mirrorUrl", mirrorUrl);
        fd.append("mirrorProvider", mirrorProvider);
        fd.append("mirrorSizeMb", mirrorSizeMb);
      }

      const res = await fetch(`/api/mods/${mod.id}/files`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể phát hành tệp mới.");

      setFiles((prev) => {
        const updatedPrev =
          fileCategory === "MAIN" && archiveOldMain
            ? prev.map((f) => (f.fileCategory === "MAIN" ? { ...f, fileCategory: "OLD" } : f))
            : prev;
        return [data.file, ...updatedPrev];
      });
      setFileVersion("");
      setFileDesc("");
      setChangelogNotes("");
      setUploadFile(null);
      flash(
        "ok",
        `Đã phát hành tệp mới thành công! ${
          data.notifiedCount > 0 ? `Đã gửi thông báo cho ${data.notifiedCount} người đang theo dõi.` : ""
        }`
      );
      router.refresh();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Lỗi phát hành tệp");
    } finally {
      setUploadingFile(false);
    }
  }

  async function deleteFile(fileId: string) {
    if (!confirm("Xóa tệp này khỏi trang tải của mod?")) return;
    const res = await fetch(`/api/mods/${mod.id}/files?fileId=${fileId}`, { method: "DELETE" });
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      flash("ok", "Đã xóa tệp.");
    }
  }

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const res = await fetch(`/api/mods/${mod.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          descriptionMd,
          installGuideMd,
          status,
          beforeImageUrl: beforeImageUrl || null,
          afterImageUrl: afterImageUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      flash("ok", "Đã lưu thay đổi thông tin Mod!");
      router.refresh();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Lỗi lưu");
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleDeleteMod() {
    if (!confirm(`XÓA VĨNH VIỄN bản mod "${mod.title}" cùng toàn bộ file và bình luận?`)) return;
    const res = await fetch(`/api/mods/${mod.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push(`/games/${mod.game.slug}`);
    }
  }

  async function handleAddDep(e: React.FormEvent) {
    e.preventDefault();
    const payload =
      depMode === "internal"
        ? { requiredModId: depModId, isRequired: depRequired, notes: depNotes }
        : { externalName: depExtName, externalUrl: depExtUrl, isRequired: depRequired, notes: depNotes };

    const res = await fetch(`/api/mods/${mod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addDependency: payload }),
    });
    const data = await res.json();
    if (res.ok && data.dependency) {
      setDeps((prev) => [...prev, data.dependency]);
      setDepExtName("");
      setDepExtUrl("");
      setDepNotes("");
      flash("ok", "Đã thêm Mod yêu cầu (Dependency).");
    } else {
      flash("err", data.error || "Không thể thêm Dependency.");
    }
  }

  async function removeDep(depId: string) {
    const res = await fetch(`/api/mods/${mod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeDependencyId: depId }),
    });
    if (res.ok) {
      setDeps((prev) => prev.filter((d) => d.id !== depId));
      flash("ok", "Đã gỡ Dependency.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/games/${mod.game.slug}/mods/${mod.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang Mod
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
          <BellRing className="h-3.5 w-3.5" /> {trackerCount} người đang Track mod này
        </span>
      </div>

      <div className="glass-panel rounded-3xl p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
          Vinio Mod Management Studio • {mod.game.name}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-white">{mod.title}</h1>
        <p className="mt-1 font-mono text-xs text-slate-400">
          Phiên bản hiện tại: <span className="text-[#10F5A0]">v{mod.latestVersion}</span> • Trạng thái:{" "}
          <span className="text-white">{mod.status}</span>
        </p>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.type === "ok"
              ? "border-[#10F5A0]/40 bg-[#10F5A0]/10 text-[#10F5A0]"
              : "border-rose-400/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0d121f]/90 p-1.5">
        {[
          { id: "files", label: `Phiên bản & Tệp tải (${files.length})`, icon: FileArchive },
          { id: "edit", label: "Sửa thông tin & Trạng thái", icon: Save },
          { id: "deps", label: `Cây Dependencies (${deps.length})`, icon: GitBranch },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id ? "bg-[#10F5A0] text-[#041014]" : "text-slate-300 hover:bg-white/[0.06]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VERSION RELEASE & FILE MANAGER (CORE NEXUS LIFECYCLE) */}
      {tab === "files" && (
        <div className="space-y-6">
          <form onSubmit={handleReleaseFile} className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Upload className="h-4 w-4 text-[#10F5A0]" /> Phát hành phiên bản / Tệp mở rộng mới
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Tên tệp hiển thị"
                className="sm:col-span-2 rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#10F5A0]"
              />
              <input
                required
                value={fileVersion}
                onChange={(e) => setFileVersion(e.target.value)}
                placeholder="Phiên bản mới (VD: 2.5.0)"
                className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-[#10F5A0]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={fileCategory}
                onChange={(e) => setFileCategory(e.target.value)}
                className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white"
              >
                {Object.entries(FILE_CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={storageMode}
                onChange={(e) => setStorageMode(e.target.value as "HOSTED" | "EXTERNAL_MIRROR")}
                className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white"
              >
                <option value="HOSTED">Lưu trữ trực tiếp R2 / Local (≤ 500MB)</option>
                <option value="EXTERNAL_MIRROR">Link Mirror ngoài (&gt; 500MB)</option>
              </select>
            </div>

            {storageMode === "HOSTED" ? (
              <input
                type="file"
                required
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-dashed border-white/15 bg-[#07090E] p-4 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#10F5A0] file:px-3 file:py-1.5 file:font-bold file:text-black"
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  value={mirrorProvider}
                  onChange={(e) => setMirrorProvider(e.target.value)}
                  placeholder="Gofile / Google Drive"
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                />
                <input
                  required
                  value={mirrorUrl}
                  onChange={(e) => setMirrorUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  value={mirrorSizeMb}
                  onChange={(e) => setMirrorSizeMb(e.target.value)}
                  placeholder="MB"
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            <input
              value={fileDesc}
              onChange={(e) => setFileDesc(e.target.value)}
              placeholder="Mô tả ngắn cho tệp này (tùy chọn)"
              className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white"
            />

            <textarea
              rows={2}
              value={changelogNotes}
              onChange={(e) => setChangelogNotes(e.target.value)}
              placeholder="Ghi chú thay đổi (Changelog) — sẽ hiển thị trong tab Cập nhật và gửi kèm thông báo..."
              className="w-full rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs text-white"
            />

            <div className="flex flex-wrap gap-5 text-xs text-slate-300">
              {fileCategory === "MAIN" && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={archiveOldMain}
                    onChange={(e) => setArchiveOldMain(e.target.checked)}
                    className="accent-[#10F5A0]"
                  />
                  Tự động chuyển Main File cũ sang <strong>Old Files</strong> (chuẩn Nexus)
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyTrackers}
                  onChange={(e) => setNotifyTrackers(e.target.checked)}
                  className="accent-[#10F5A0]"
                />
                Gửi thông báo cập nhật tới toàn bộ người đang Track ({trackerCount})
              </label>
            </div>

            <button
              type="submit"
              disabled={uploadingFile}
              className="brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
            >
              {uploadingFile ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Phát hành tệp mới ngay
            </button>
          </form>

          {/* Existing Files List */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Danh sách tệp hiện có ({files.length})</h3>
            {files.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#22D3EE]">
                      {f.fileCategory}
                    </span>
                    <span className="font-bold text-white">{f.name}</span>
                    <span className="font-mono text-[#10F5A0]">v{f.version}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {formatBytes(f.sizeBytes)} • {f.downloadCount} lượt tải • {f.storageType}
                  </p>
                </div>
                <button
                  onClick={() => deleteFile(f.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Xóa tệp
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: EDIT MOD INFO & HIDE/DELETE */}
      {tab === "edit" && (
        <form onSubmit={handleSaveInfo} className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Tên bản Mod</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Tóm tắt</label>
              <input
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-300">Giới thiệu chi tiết</label>
              <textarea
                rows={5}
                value={descriptionMd}
                onChange={(e) => setDescriptionMd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-emerald-300">Hướng dẫn cài đặt tiếng Việt</label>
              <textarea
                rows={5}
                value={installGuideMd}
                onChange={(e) => setInstallGuideMd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Ảnh Trước (Before Slider)</label>
              <input
                value={beforeImageUrl}
                onChange={(e) => setBeforeImageUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Ảnh Sau (After Slider)</label>
              <input
                value={afterImageUrl}
                onChange={(e) => setAfterImageUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">Trạng thái hiển thị</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white"
              >
                <option value="PUBLISHED">PUBLISHED (Đang công khai)</option>
                <option value="HIDDEN">HIDDEN (Tạm ẩn để bảo trì/update)</option>
                <option value="PENDING">PENDING (Chờ duyệt)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={handleDeleteMod}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" /> Xóa vĩnh viễn Mod
            </button>
            <button
              type="submit"
              disabled={savingInfo}
              className="brand-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs"
            >
              {savingInfo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Lưu thay đổi
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: INTERNAL & EXTERNAL DEPENDENCY MANAGER */}
      {tab === "deps" && (
        <div className="space-y-5">
          <form onSubmit={handleAddDep} className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">Thêm Mod nền yêu cầu (Dependency)</h2>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDepMode("internal")}
                className={`rounded-lg px-3 py-1.5 font-bold ${
                  depMode === "internal" ? "bg-[#10F5A0] text-black" : "bg-white/5 text-slate-300"
                }`}
              >
                Liên kết Mod nội bộ trên Vinio
              </button>
              <button
                type="button"
                onClick={() => setDepMode("external")}
                className={`rounded-lg px-3 py-1.5 font-bold ${
                  depMode === "external" ? "bg-[#22D3EE] text-black" : "bg-white/5 text-slate-300"
                }`}
              >
                Công cụ bên ngoài (ReShade, SKSE...)
              </button>
            </div>

            {depMode === "internal" ? (
              <select
                value={depModId}
                onChange={(e) => setDepModId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white"
              >
                {sameGameMods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} (v{m.latestVersion})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={depExtName}
                  onChange={(e) => setDepExtName(e.target.value)}
                  placeholder="Tên công cụ (VD: ReShade 6.3+)"
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white"
                />
                <input
                  value={depExtUrl}
                  onChange={(e) => setDepExtUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={depNotes}
                onChange={(e) => setDepNotes(e.target.value)}
                placeholder="Ghi chú (VD: Bắt buộc để nạp menu Lua)"
                className="sm:col-span-2 rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-white"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={depRequired}
                  onChange={(e) => setDepRequired(e.target.checked)}
                  className="accent-[#10F5A0]"
                />
                Bắt buộc cài trước
              </label>
            </div>

            <button type="submit" className="brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
              <Plus className="h-3.5 w-3.5" /> Thêm Dependency
            </button>
          </form>

          <div className="glass-panel rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-white">Danh sách Dependencies hiện tại</h3>
            {deps.length === 0 ? (
              <p className="text-xs text-slate-400">Chưa có Dependency nào.</p>
            ) : (
              deps.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      {d.requiredMod ? d.requiredMod.title : d.externalName}{" "}
                      <span className="ml-1 text-[10px] text-amber-300">
                        ({d.isRequired ? "Bắt buộc" : "Tùy chọn"})
                      </span>
                    </p>
                    {d.notes && <p className="text-slate-400">{d.notes}</p>}
                  </div>
                  <button
                    onClick={() => removeDep(d.id)}
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

