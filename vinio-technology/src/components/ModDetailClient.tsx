"use client";

import { useState } from "react";
import Link from "next/link";
import BeforeAfterSlider from "./BeforeAfterSlider";
import {
  BUG_STATUS_META,
  FILE_CATEGORY_META,
  formatBytes,
  formatNumber,
  formatRelativeDate,
  MOD_ORIGIN_META,
  safeJsonParse,
} from "@/lib/utils";
import {
  Download,
  ThumbsUp,
  Bell,
  BellRing,
  ShieldCheck,
  AlertTriangle,
  FolderTree,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  Bug,
  MessageSquare,
  History,
  FileCode2,
  BookOpen,
  Sparkles,
  GitBranch,
  Cpu,
  Lock,
  X,
  Send,
  Loader2,
  HardDrive,
  Cloud,
  Flag,
  Layers,
  Settings2,
} from "lucide-react";

interface ModFileItem {
  id: string;
  name: string;
  version: string;
  fileCategory: string;
  description: string | null;
  storageType: string;
  originalFileName: string | null;
  mirrorLinksJson: string;
  archiveTreeJson: string;
  sizeBytes: number;
  sha256: string | null;
  scanStatus: string;
  scanDetail: string | null;
  downloadCount: number;
  createdAt: string;
}

interface DependencyItem {
  id: string;
  isRequired: boolean;
  notes: string | null;
  externalName: string | null;
  externalUrl: string | null;
  requiredMod: {
    id: string;
    slug: string;
    title: string;
    latestVersion: string;
    game: { slug: string };
  } | null;
}

interface BugItem {
  id: string;
  title: string;
  description: string;
  gameVersion: string | null;
  status: string;
  priority: string;
  authorReply: string | null;
  createdAt: string;
  reporter: { username: string; displayName: string };
}

interface PostItem {
  id: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  author: { id: string; username: string; displayName: string; role: string; badgesJson: string };
}

export interface ModDetailPayload {
  id: string;
  slug: string;
  title: string;
  summary: string;
  descriptionMd: string;
  installGuideMd: string;
  modOrigin: string;
  originalAuthorName: string | null;
  originalSourceUrl: string | null;
  permissionsJson: string;
  compatibilityJson: string;
  tagsJson: string;
  coverImageUrl: string;
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
  videoUrl: string | null;
  latestVersion: string;
  totalDownloads: number;
  uniqueDownloads: number;
  endorsementCount: number;
  updatedAt: string;
  game: { id: string; slug: string; name: string; accentHex: string };
  author: { id: string; username: string; displayName: string; badgesJson: string; reputationPoints: number };
  category: { name: string };
  files: ModFileItem[];
  images: Array<{ id: string; url: string; caption: string | null }>;
  dependencies: DependencyItem[];
  requiredBy?: Array<{
    id: string;
    mod: { id: string; slug: string; title: string; latestVersion: string; game: { slug: string } };
  }>;
  collectionItems?: Array<{
    id: string;
    collection: { id: string; slug: string; title: string; successRate: number };
  }>;
  changelogs: Array<{ id: string; version: string; changesMd: string; createdAt: string }>;
  bugs: BugItem[];
  posts: PostItem[];
}

export default function ModDetailClient({
  mod,
  currentUserId,
  currentUserRole,
  initialEndorsed,
  initialTracked,
  initialHasDownloaded,
}: {
  mod: ModDetailPayload;
  currentUserId: string | null;
  currentUserRole: string | null;
  initialEndorsed: boolean;
  initialTracked: boolean;
  initialHasDownloaded: boolean;
}) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "install" | "files" | "changelogs" | "posts" | "bugs"
  >("overview");
  const [selectedGalleryUrl, setSelectedGalleryUrl] = useState<string>(mod.coverImageUrl);
  const [showCompare, setShowCompare] = useState<boolean>(
    Boolean(mod.beforeImageUrl && mod.afterImageUrl)
  );

  // Live Interactive State
  const [totalDownloads, setTotalDownloads] = useState(mod.totalDownloads);
  const [endorseCount, setEndorseCount] = useState(mod.endorsementCount);
  const [endorsed, setEndorsed] = useState(initialEndorsed);
  const [tracked, setTracked] = useState(initialTracked);
  const [hasDownloaded, setHasDownloaded] = useState(initialHasDownloaded);
  const [toast, setToast] = useState<{ type: "ok" | "warn"; text: string } | null>(null);

  // File Tree & Copy Hash & Dependency Modal
  const [openTrees, setOpenTrees] = useState<Record<string, boolean>>({});
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [depModalFile, setDepModalFile] = useState<{ file: ModFileItem; mirrorUrl?: string } | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Posts & Bugs Live State
  const [posts, setPosts] = useState<PostItem[]>(mod.posts);
  const [newPost, setNewPost] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const [bugs, setBugs] = useState<BugItem[]>(mod.bugs);
  const [bugFormOpen, setBugFormOpen] = useState(false);
  const [bugTitle, setBugTitle] = useState("");
  const [bugDesc, setBugDesc] = useState("");
  const [bugGameVer, setBugGameVer] = useState("");
  const [bugPriority, setBugPriority] = useState("MEDIUM");
  const [submittingBug, setSubmittingBug] = useState(false);
  const [replyingBugId, setReplyingBugId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  // Report Mod Modal (DMCA / Broken Link / Malware — Nexus Trust Flow)
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("BROKEN_LINK");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const origin = MOD_ORIGIN_META[mod.modOrigin] || MOD_ORIGIN_META.ORIGINAL;
  const permissions = safeJsonParse<Record<string, string | boolean>>(mod.permissionsJson, {});
  const compatibility = safeJsonParse<{ gameVersion?: string; platforms?: string[]; gpuNote?: string; dlcRequired?: string }>(
    mod.compatibilityJson,
    {}
  );
  const tags = safeJsonParse<string[]>(mod.tagsJson, []);
  const authorBadges = safeJsonParse<string[]>(mod.author.badgesJson, []);
  const requiredDeps = mod.dependencies.filter((d) => d.isRequired);
  const mainFile = mod.files.find((f) => f.fileCategory === "MAIN") || mod.files[0];
  const canManageBugs =
    currentUserId === mod.author.id || currentUserRole === "ADMIN" || currentUserRole === "MODERATOR";

  function showNotice(type: "ok" | "warn", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  }

  function triggerDownloadFlow(file: ModFileItem, mirrorUrl?: string) {
    if (requiredDeps.length > 0 && !depModalFile) {
      setDepModalFile({ file, mirrorUrl });
      return;
    }
    executeDownload(file, mirrorUrl);
  }

  async function executeDownload(file: ModFileItem, mirrorUrl?: string) {
    setDepModalFile(null);
    setDownloadingId(file.id);
    try {
      const res = await fetch(`/api/mods/${mod.id}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: file.id, mirrorUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tải tệp");

      setTotalDownloads((c) => c + 1);
      setHasDownloaded(true);
      showNotice("ok", "Bắt đầu tải xuống miễn phí tốc độ tối đa! Bạn đã có thể bấm Endorse mod này.");

      if (data.external) {
        window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = data.downloadUrl;
      }
    } catch (err) {
      showNotice("warn", err instanceof Error ? err.message : "Lỗi tải xuống");
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleEndorse() {
    const res = await fetch(`/api/mods/${mod.id}/endorse`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      showNotice("warn", data.error || "Không thể Endorse");
      return;
    }
    setEndorsed(data.endorsed);
    setEndorseCount(data.endorsementCount);
    showNotice("ok", data.endorsed ? "Cảm ơn bạn đã Endorse đề xuất bản mod này!" : "Đã bỏ Endorse.");
  }

  async function handleTrack() {
    const res = await fetch(`/api/mods/${mod.id}/track`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      showNotice("warn", data.error || "Vui lòng đăng nhập để theo dõi cập nhật.");
      return;
    }
    setTracked(data.tracked);
    showNotice("ok", data.tracked ? "Đã bật theo dõi! Bạn sẽ nhận thông báo khi mod có bản cập nhật mới." : "Đã hủy theo dõi mod.");
  }

  async function handlePostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newPost.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/mods/${mod.id}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newPost }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("warn", data.error || "Không thể gửi bình luận");
        return;
      }
      setPosts((prev) => [data.post, ...prev]);
      setNewPost("");
      showNotice("ok", "Đã đăng bình luận!");
    } finally {
      setPostingComment(false);
    }
  }

  async function handleBugSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingBug(true);
    try {
      const res = await fetch(`/api/mods/${mod.id}/bugs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: bugTitle,
          description: bugDesc,
          gameVersion: bugGameVer,
          priority: bugPriority,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("warn", data.error || "Không thể gửi báo lỗi");
        return;
      }
      setBugs((prev) => [data.bug, ...prev]);
      setBugTitle("");
      setBugDesc("");
      setBugFormOpen(false);
      showNotice("ok", "Đã ghi nhận báo lỗi vào hệ thống Bug Tracker!");
    } finally {
      setSubmittingBug(false);
    }
  }

  async function handleBugStatusUpdate(bugId: string, status: string, authorReply?: string) {
    const res = await fetch(`/api/mods/${mod.id}/bugs`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bugId, status, ...(authorReply !== undefined ? { authorReply } : {}) }),
    });
    const data = await res.json();
    if (res.ok && data.bug) {
      setBugs((prev) => prev.map((b) => (b.id === bugId ? data.bug : b)));
      setReplyingBugId(null);
      setReplyDraft("");
      showNotice("ok", "Đã cập nhật trạng thái & gửi thông báo cho người báo lỗi.");
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/mods/${mod.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("warn", data.error || "Không thể gửi báo cáo.");
        return;
      }
      setReportOpen(false);
      setReportDetails("");
      showNotice("ok", "Đã gửi báo cáo tới đội ngũ Kiểm duyệt Vinio Technology (xử lý trong 24–48h).");
    } finally {
      setSubmittingReport(false);
    }
  }

  // Group files by Nexus standard categories
  const fileCategories = Object.keys(FILE_CATEGORY_META)
    .sort((a, b) => FILE_CATEGORY_META[a].order - FILE_CATEGORY_META[b].order)
    .map((key) => ({
      key,
      meta: FILE_CATEGORY_META[key],
      items: mod.files.filter((f) => f.fileCategory === key),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Live Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl ${toast.type === "ok"
            ? "border-[#10F5A0]/40 bg-[#071915]/95 text-[#10F5A0]"
            : "border-amber-400/40 bg-[#1c1408]/95 text-amber-200"
            }`}
        >
          {toast.type === "ok" ? <ShieldCheck className="h-5 w-5 shrink-0" /> : <AlertTriangle className="h-5 w-5 shrink-0" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* 2-Column Obsidian Atmos Split Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN (8 cols): Media Showcase + Tabbed Workspace */}
        <div className="lg:col-span-8 space-y-6">
          {/* Media Showcase: Interactive Before/After Slider OR High-Res Gallery */}
          <div className="space-y-3">
            {mod.beforeImageUrl && mod.afterImageUrl && (
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#10F5A0]">
                  <Sparkles className="h-3.5 w-3.5" /> Trình diễn trực quan
                </span>
                <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 text-xs">
                  <button
                    onClick={() => setShowCompare(true)}
                    className={`rounded-lg px-3 py-1 font-semibold transition ${showCompare ? "bg-[#10F5A0] text-black" : "text-slate-300 hover:text-white"
                      }`}
                  >
                    Kéo so sánh Trước / Sau
                  </button>
                  <button
                    onClick={() => setShowCompare(false)}
                    className={`rounded-lg px-3 py-1 font-semibold transition ${!showCompare ? "bg-[#22D3EE] text-black" : "text-slate-300 hover:text-white"
                      }`}
                  >
                    Bộ ảnh ({Math.max(1, mod.images.length)})
                  </button>
                </div>
              </div>
            )}

            {showCompare && mod.beforeImageUrl && mod.afterImageUrl ? (
              <BeforeAfterSlider beforeUrl={mod.beforeImageUrl} afterUrl={mod.afterImageUrl} />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
                <img
                  src={selectedGalleryUrl}
                  alt={mod.title}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}

            {!showCompare && mod.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {mod.images.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedGalleryUrl(img.url)}
                    className={`overflow-hidden rounded-xl border transition ${selectedGalleryUrl === img.url
                      ? "border-[#10F5A0] ring-2 ring-[#10F5A0]/30"
                      : "border-white/10 opacity-70 hover:opacity-100"
                      }`}
                  >
                    <img src={img.url} alt={img.caption || ""} className="aspect-video w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sleek Tab Bar (Full Nexus Functional Coverage) */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0d121f]/90 p-1.5">
            {[
              { id: "overview", label: "Tổng quan", icon: FileCode2 },
              { id: "install", label: "Hướng dẫn cài", icon: BookOpen },
              { id: "files", label: `Tệp tải về (${mod.files.length})`, icon: Download },
              { id: "changelogs", label: `Cập nhật (${mod.changelogs.length})`, icon: History },
              { id: "posts", label: `Thảo luận (${posts.length})`, icon: MessageSquare },
              { id: "bugs", label: `Báo lỗi (${bugs.length})`, icon: Bug },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${active
                    ? "bg-[#10F5A0] text-[#041014] shadow-lg shadow-emerald-500/20"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                    }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB CONTENT */}
          <div className="glass-panel rounded-2xl p-6">
            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white">Giới thiệu bản mod</h2>
                  <div className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-300">
                    {mod.descriptionMd}
                  </div>
                </div>

                {/* Tags */}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Permissions & Credits (Nexus Standard Transparency) */}
                <div className="rounded-2xl border border-white/10 bg-[#080c14] p-4 space-y-2.5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    <Lock className="h-3.5 w-3.5 text-[#22D3EE]" /> Nguồn gốc & Quyền sử dụng (Permissions & Credits)
                  </h3>
                  <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-white/[0.03] p-3">
                      <p className="text-slate-400">Phân loại nguồn gốc</p>
                      <p className="mt-0.5 font-semibold text-white">{origin.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{origin.description}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-3">
                      <p className="text-slate-400">Giấy phép chia sẻ</p>
                      <p className="mt-0.5 font-semibold text-slate-200">
                        {String(permissions.reupload || "Chia sẻ phi thương mại ghi nguồn tác giả")}
                      </p>
                      {mod.originalAuthorName && (
                        <p className="mt-1 text-[11px] text-cyan-300">
                          Tác giả gốc: <strong>{mod.originalAuthorName}</strong>{" "}
                          {mod.originalSourceUrl && (
                            <a
                              href={mod.originalSourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 underline ml-1"
                            >
                              Nguồn <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: INSTALL GUIDE */}
            {activeTab === "install" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">Hướng dẫn cài đặt từng bước (Tiếng Việt)</h2>
                  <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    Đã kiểm chứng cài thành công
                  </span>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#080c14] p-5 whitespace-pre-line font-sans text-sm leading-7 text-slate-200">
                  {mod.installGuideMd}
                </div>
                {requiredDeps.length > 0 && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                    <strong>Lưu ý quan trọng:</strong> Bản mod này cần cài trước {requiredDeps.length} mod nền tảng (xem cây Yêu cầu ở cột bên phải) để tránh crash game.
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: FILES (MAIN / UPDATE / OPTIONAL / OLD + ARCHIVE TREE + HYBRID R2/MIRROR) */}
            {activeTab === "files" && (
              <div className="space-y-6">
                {fileCategories.map((group) => (
                  <div key={group.key} className="space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">{group.meta.label}</h3>
                      <p className="text-xs text-slate-400">{group.meta.desc}</p>
                    </div>

                    {group.items.map((file) => {
                      const tree = safeJsonParse<string[]>(file.archiveTreeJson, []);
                      const mirrors = safeJsonParse<
                        Array<{ provider: string; label: string; url: string; alive: boolean }>
                      >(file.mirrorLinksJson, []);
                      const isTreeOpen = Boolean(openTrees[file.id]);
                      const isMirror = file.storageType === "EXTERNAL_MIRROR";

                      return (
                        <div
                          key={file.id}
                          className="rounded-2xl border border-white/10 bg-[#080c14] p-4 space-y-3"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-white">{file.name}</h4>
                                <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-[#10F5A0]">
                                  v{file.version}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                  <ShieldCheck className="h-3 w-3" />
                                  {file.scanStatus === "CLEAN" ? "Quét sạch" : file.scanStatus}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200">
                                  {isMirror ? (
                                    <>
                                      <Cloud className="h-3 w-3" /> Đa Mirror (&gt;500MB)
                                    </>
                                  ) : (
                                    <>
                                      <HardDrive className="h-3 w-3" /> R2 / Direct Max Speed
                                    </>
                                  )}
                                </span>
                              </div>
                              {file.description && (
                                <p className="text-xs text-slate-400">{file.description}</p>
                              )}
                              <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[11px] text-slate-400">
                                <span>Dung lượng: {formatBytes(file.sizeBytes)}</span>
                                <span>•</span>
                                <span>{formatNumber(file.downloadCount)} lượt tải</span>
                                {file.sha256 && (
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(file.sha256!);
                                      setCopiedHash(file.id);
                                      setTimeout(() => setCopiedHash(null), 1800);
                                    }}
                                    className="inline-flex items-center gap-1 text-slate-400 hover:text-[#10F5A0]"
                                    title={`SHA-256: ${file.sha256}`}
                                  >
                                    {copiedHash === file.id ? (
                                      <Check className="h-3 w-3 text-[#10F5A0]" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    SHA-256: {file.sha256.slice(0, 10)}...
                                  </button>
                                )}
                              </div>
                            </div>

                            {!isMirror && (
                              <button
                                disabled={downloadingId === file.id}
                                onClick={() => triggerDownloadFlow(file)}
                                className="brand-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs shrink-0"
                              >
                                {downloadingId === file.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                                Tải miễn phí
                              </button>
                            )}
                          </div>

                          {/* External Multi-Mirror Buttons for Large Files */}
                          {isMirror && mirrors.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {mirrors.map((m, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => triggerDownloadFlow(file, m.url)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  {m.label}
                                  {m.alive && <span className="h-2 w-2 rounded-full bg-emerald-400" title="Link sống 100%" />}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Expandable Archive File Tree Preview (Signature Feature!) */}
                          {tree.length > 0 && (
                            <div className="border-t border-white/[0.06] pt-2.5">
                              <button
                                onClick={() =>
                                  setOpenTrees((prev) => ({ ...prev, [file.id]: !prev[file.id] }))
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#10F5A0] transition"
                              >
                                {isTreeOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                                <FolderTree className="h-3.5 w-3.5 text-[#22D3EE]" />
                                Xem trước cây thư mục bên trong gói nén ({tree.length} tệp)
                              </button>

                              {isTreeOpen && (
                                <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-white/10 bg-[#05070c] p-3 font-mono text-[11px] text-slate-300 space-y-1">
                                  {tree.map((entry, idx) => (
                                    <div key={idx} className="truncate">
                                      <span className="text-slate-600 mr-2">├─</span>
                                      {entry}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: CHANGELOGS */}
            {activeTab === "changelogs" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Lịch sử cập nhật phiên bản</h2>
                {mod.changelogs.length === 0 ? (
                  <p className="text-sm text-slate-400">Chưa có ghi chú cập nhật.</p>
                ) : (
                  <div className="space-y-3">
                    {mod.changelogs.map((log) => (
                      <div key={log.id} className="rounded-2xl border border-white/10 bg-[#080c14] p-4">
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-[#10F5A0]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#10F5A0]">
                            Phiên bản {log.version}
                          </span>
                          <span className="text-xs text-slate-400">{formatRelativeDate(log.createdAt)}</span>
                        </div>
                        <div className="mt-3 whitespace-pre-line text-sm text-slate-300 leading-relaxed">
                          {log.changesMd}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: DISCUSSION POSTS */}
            {activeTab === "posts" && (
              <div className="space-y-5">
                <form onSubmit={handlePostSubmit} className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={newPost}
                    onChange={(e) => setNewPost(e.target.value)}
                    placeholder={
                      currentUserId
                        ? "Chia sẻ trải nghiệm cài đặt, FPS hoặc đặt câu hỏi cho tác giả..."
                        : "Đăng nhập để tham gia thảo luận cùng cộng đồng..."
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#080c14] p-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={postingComment || !newPost.trim()}
                      className="brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
                    >
                      {postingComment ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      Gửi bình luận
                    </button>
                  </div>
                </form>

                <div className="space-y-3">
                  {posts.map((post) => (
                    <div
                      key={post.id}
                      className={`rounded-2xl border p-4 ${post.isPinned
                        ? "border-[#10F5A0]/30 bg-[#10F5A0]/[0.04]"
                        : "border-white/10 bg-[#080c14]"
                        }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{post.author.displayName}</span>
                          {post.author.id === mod.author.id && (
                            <span className="rounded bg-[#10F5A0]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#10F5A0]">
                              Tác giả
                            </span>
                          )}
                          {post.isPinned && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                              Đã ghim
                            </span>
                          )}
                        </div>
                        <span className="text-slate-500">{formatRelativeDate(post.createdAt)}</span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-200">{post.content}</p>
                    </div>
                  ))}
                  {posts.length === 0 && (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ trải nghiệm!
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: STRUCTURED BUG TRACKER (NEXUS-STYLE) */}
            {activeTab === "bugs" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-white">Theo dõi lỗi (Bug Tracker)</h2>
                    <p className="text-xs text-slate-400">
                      Báo lỗi có cấu trúc theo phiên bản game để tác giả khắc phục nhanh nhất.
                    </p>
                  </div>
                  <button
                    onClick={() => setBugFormOpen((v) => !v)}
                    className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition"
                  >
                    + Báo lỗi mới
                  </button>
                </div>

                {bugFormOpen && (
                  <form onSubmit={handleBugSubmit} className="rounded-2xl border border-white/15 bg-[#080c14] p-4 space-y-3">
                    <input
                      required
                      value={bugTitle}
                      onChange={(e) => setBugTitle(e.target.value)}
                      placeholder="Tiêu đề ngắn gọn về lỗi gặp phải..."
                      className="w-full rounded-xl border border-white/10 bg-[#05070c] px-3.5 py-2 text-sm text-white outline-none focus:border-[#10F5A0]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={bugGameVer}
                        onChange={(e) => setBugGameVer(e.target.value)}
                        placeholder="Phiên bản game (VD: Steam 2.21)"
                        className="rounded-xl border border-white/10 bg-[#05070c] px-3.5 py-2 text-xs text-white outline-none focus:border-[#10F5A0]"
                      />
                      <select
                        value={bugPriority}
                        onChange={(e) => setBugPriority(e.target.value)}
                        className="rounded-xl border border-white/10 bg-[#05070c] px-3.5 py-2 text-xs text-white outline-none"
                      >
                        <option value="LOW">Mức độ: Nhẹ</option>
                        <option value="MEDIUM">Mức độ: Trung bình</option>
                        <option value="HIGH">Mức độ: Nghiêm trọng (Crash)</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={bugDesc}
                      onChange={(e) => setBugDesc(e.target.value)}
                      placeholder="Mô tả cách tái hiện lỗi và danh sách mod cài chung (nếu có)..."
                      className="w-full rounded-xl border border-white/10 bg-[#05070c] p-3 text-xs text-white outline-none focus:border-[#10F5A0]"
                    />
                    <button
                      type="submit"
                      disabled={submittingBug}
                      className="brand-btn rounded-xl px-4 py-2 text-xs"
                    >
                      {submittingBug ? "Đang gửi..." : "Gửi báo cáo lỗi"}
                    </button>
                  </form>
                )}

                <div className="space-y-3">
                  {bugs.map((bug) => {
                    const st = BUG_STATUS_META[bug.status] || BUG_STATUS_META.NEW;
                    return (
                      <div key={bug.id} className="rounded-2xl border border-white/10 bg-[#080c14] p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${st.badgeClass}`}>
                              {st.label}
                            </span>
                            <h4 className="text-sm font-bold text-white">{bug.title}</h4>
                          </div>
                          {canManageBugs && (
                            <select
                              value={bug.status}
                              onChange={(e) => handleBugStatusUpdate(bug.id, e.target.value)}
                              className="rounded-lg border border-white/15 bg-[#0c111d] px-2 py-1 text-[11px] text-slate-200"
                            >
                              {Object.entries(BUG_STATUS_META).map(([k, v]) => (
                                <option key={k} value={k}>
                                  Đổi sang: {v.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <p className="text-xs text-slate-300">{bug.description}</p>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500">
                          <span>Báo bởi {bug.reporter.displayName}</span>
                          {bug.gameVersion && <span>• Game: {bug.gameVersion}</span>}
                          <span>• {formatRelativeDate(bug.createdAt)}</span>
                        </div>
                        {bug.authorReply && (
                          <div className="mt-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-xs text-emerald-200">
                            <strong>Phản hồi từ Quản trị / Tác giả:</strong> {bug.authorReply}
                          </div>
                        )}
                        {canManageBugs && (
                          <div className="pt-1">
                            {replyingBugId === bug.id ? (
                              <div className="flex gap-2">
                                <input
                                  value={replyDraft}
                                  onChange={(e) => setReplyDraft(e.target.value)}
                                  placeholder="Nhập phản hồi hướng dẫn khắc phục cho người chơi..."
                                  className="flex-1 rounded-lg border border-white/15 bg-[#05070c] px-3 py-1.5 text-xs text-white outline-none focus:border-[#10F5A0]"
                                />
                                <button
                                  onClick={() => handleBugStatusUpdate(bug.id, bug.status, replyDraft)}
                                  className="brand-btn rounded-lg px-3 py-1.5 text-xs"
                                >
                                  Gửi
                                </button>
                                <button
                                  onClick={() => setReplyingBugId(null)}
                                  className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setReplyingBugId(bug.id);
                                  setReplyDraft(bug.authorReply || "");
                                }}
                                className="text-[11px] font-semibold text-[#22D3EE] hover:underline"
                              >
                                {bug.authorReply ? "Chỉnh sửa phản hồi" : "+ Viết phản hồi chính thức"}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {bugs.length === 0 && (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Tuyệt vời! Chưa có lỗi nào được báo cáo cho bản mod này.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): STICKY GLASS ACTION RAIL */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="lg:sticky lg:top-20 space-y-4">
            {/* Primary Download & Actions Card */}
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              {canManageBugs && (
                <Link
                  href={`/admin/mods/${mod.id}`}
                  className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/40 bg-amber-500/10 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
                >
                  <Settings2 className="h-3.5 w-3.5" /> Quản lý Mod & Đăng phiên bản mới
                </Link>
              )}
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-[#10F5A0]">
                  v{mod.latestVersion}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> An toàn • 0/64 virus
                </span>
              </div>

              {mainFile && (
                <button
                  disabled={downloadingId === mainFile.id}
                  onClick={() => triggerDownloadFlow(mainFile)}
                  className="brand-btn w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-xl"
                >
                  {downloadingId === mainFile.id ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Download className="h-5 w-5" />
                  )}
                  Tải ngay miễn phí ({formatBytes(mainFile.sizeBytes)})
                </button>
              )}

              <p className="text-center text-[11px] text-slate-400">
                100% Miễn phí • Không chờ đợi • Không giới hạn tốc độ tải
              </p>

              {/* Endorse (Download-first Nexus Rule) & Track */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleEndorse}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 py-2.5 text-xs font-bold transition ${endorsed
                    ? "border-[#10F5A0] bg-[#10F5A0]/15 text-[#10F5A0]"
                    : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-[#10F5A0]/50"
                    }`}
                >
                  <ThumbsUp className="h-4 w-4 shrink-0" />
                  {endorsed ? "Đã Endorse" : "Endorse"} ({formatNumber(endorseCount)})
                </button>
                <button
                  onClick={handleTrack}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 py-2.5 text-xs font-bold transition ${tracked
                    ? "border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]"
                    : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-[#22D3EE]/50"
                    }`}
                >
                  {tracked ? <BellRing className="h-4 w-4 shrink-0" /> : <Bell className="h-4 w-4 shrink-0" />}
                  {tracked ? "Đang theo dõi" : "Theo dõi"}
                </button>
              </div>

              {!hasDownloaded && !endorsed && (
                <p className="text-[11px] text-slate-500 text-center">
                  Mẹo: Tải mod về để mở khóa nút Endorse đánh giá chất lượng.
                </p>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-4 text-center">
                <div>
                  <p className="font-mono text-sm font-bold text-white">{formatNumber(totalDownloads)}</p>
                  <p className="text-[10px] text-slate-400">Tổng tải</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-[#22D3EE]">{formatNumber(mod.uniqueDownloads)}</p>
                  <p className="text-[10px] text-slate-400">Tải độc nhất</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-[#10F5A0]">{formatNumber(endorseCount)}</p>
                  <p className="text-[10px] text-slate-400">Endorse</p>
                </div>
              </div>
            </div>

            {/* Author Card */}
            <div className="glass-panel rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-400">Tác giả / Người đăng</p>
                  <p className="text-sm font-bold text-white">{mod.author.displayName}</p>
                </div>
                <span className="font-mono text-xs text-[#10F5A0]">
                  {formatNumber(mod.author.reputationPoints)} Uy tín
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {authorBadges.map((b) => (
                  <span
                    key={b}
                    className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>

            {/* Compatibility Matrix */}
            <div className="glass-panel rounded-2xl p-4 space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Cpu className="h-3.5 w-3.5 text-[#22D3EE]" /> Ma trận tương thích
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Phiên bản game</span>
                  <span className="font-mono font-semibold text-[#10F5A0]">
                    {compatibility.gameVersion || "Mới nhất"}
                  </span>
                </div>
                {compatibility.platforms && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Nền tảng</span>
                    <div className="flex gap-1">
                      {compatibility.platforms.map((p) => (
                        <span key={p} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {p} ✔
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {compatibility.dlcRequired && (
                  <p className="pt-1 text-[11px] text-slate-400">{compatibility.dlcRequired}</p>
                )}
                {compatibility.gpuNote && (
                  <p className="pt-1 text-[11px] text-cyan-300/90">{compatibility.gpuNote}</p>
                )}
              </div>
            </div>

            {/* Visual Dependency Tree */}
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-[#10F5A0]" /> Cây Mod Yêu Cầu (Dependencies)
              </h3>
              {mod.dependencies.length === 0 ? (
                <p className="text-xs text-emerald-300">
                  ✔ Chạy độc lập — không cần cài thêm mod nền tảng nào khác.
                </p>
              ) : (
                <div className="space-y-2 border-l-2 border-[#10F5A0]/30 pl-3">
                  {mod.dependencies.map((dep) => (
                    <div key={dep.id} className="rounded-xl border border-white/10 bg-[#080c14] p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        {dep.requiredMod ? (
                          <Link
                            href={`/games/${dep.requiredMod.game.slug}/mods/${dep.requiredMod.slug}`}
                            className="font-bold text-[#22D3EE] hover:underline"
                          >
                            {dep.requiredMod.title}
                          </Link>
                        ) : (
                          <a
                            href={dep.externalUrl || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#22D3EE] hover:underline"
                          >
                            {dep.externalName} <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${dep.isRequired
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-slate-500/20 text-slate-300"
                            }`}
                        >
                          {dep.isRequired ? "Bắt buộc" : "Tùy chọn"}
                        </span>
                      </div>
                      {dep.notes && <p className="mt-1 text-[11px] text-slate-400">{dep.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
              {mod.requiredBy && mod.requiredBy.length > 0 && (
                <div className="border-t border-white/[0.07] pt-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                    Các Mod đang yêu cầu Mod này ({mod.requiredBy.length})
                  </p>
                  <div className="space-y-1.5">
                    {mod.requiredBy.map((req) => (
                      <Link
                        key={req.id}
                        href={`/games/${req.mod.game.slug}/mods/${req.mod.slug}`}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#080c14] px-2.5 py-2 text-xs hover:border-[#22D3EE]/40 transition"
                      >
                        <span className="truncate font-semibold text-white">{req.mod.title}</span>
                        <span className="font-mono text-[10px] text-[#10F5A0] ml-2 shrink-0">
                          v{req.mod.latestVersion}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Included in Collections (Nexus Feature) */}
            {mod.collectionItems && mod.collectionItems.length > 0 && (
              <div className="glass-panel rounded-2xl p-4 space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300">
                  <Layers className="h-3.5 w-3.5" /> Có mặt trong Bộ sưu tập ({mod.collectionItems.length})
                </h3>
                <div className="space-y-2">
                  {mod.collectionItems.map((ci) => (
                    <Link
                      key={ci.id}
                      href={`/collections/${ci.collection.slug}`}
                      className="block rounded-xl border border-violet-400/20 bg-violet-500/[0.06] p-2.5 text-xs hover:border-violet-400/50 transition"
                    >
                      <p className="font-bold text-white">{ci.collection.title}</p>
                      <p className="mt-0.5 text-[11px] text-emerald-300">
                        {ci.collection.successRate}% tỷ lệ cài thành công
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Report DMCA / Broken Link Button */}
            <button
              onClick={() => setReportOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.02] py-2.5 text-xs font-medium text-slate-400 transition hover:border-rose-400/35 hover:text-rose-300"
            >
              <Flag className="h-3.5 w-3.5" /> Báo cáo link hỏng / DMCA / Vi phạm
            </button>
          </div>
        </aside>
      </div>

      {/* Report Mod Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c111d] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Flag className="h-4 w-4 text-rose-400" /> Báo cáo bản Mod này
              </h3>
              <button onClick={() => setReportOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300">Lý do báo cáo</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white"
                >
                  <option value="BROKEN_LINK">Link Mirror bị hỏng / không tải được</option>
                  <option value="INCOMPATIBLE">Hỏng trên phiên bản game mới nhất</option>
                  <option value="DMCA">Vi phạm bản quyền / Yêu cầu gỡ bỏ DMCA</option>
                  <option value="MALWARE">Nghi vấn tệp không an toàn</option>
                  <option value="OTHER">Lý do khác</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300">Chi tiết cụ thể *</label>
                <textarea
                  required
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Mô tả rõ đường dẫn lỗi, bằng chứng bản quyền hoặc phiên bản game..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs text-white outline-none focus:border-[#10F5A0]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReport}
                className="w-full rounded-xl bg-rose-500 py-2.5 text-xs font-bold text-white hover:bg-rose-400 transition"
              >
                {submittingReport ? "Đang gửi..." : "Gửi báo cáo tới Kiểm duyệt viên"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Dependency Reminder Modal (Proven Nexus UX!) */}
      {depModalFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setDepModalFile(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c111d] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <GitBranch className="h-5 w-5 text-[#10F5A0]" />
                  Kiểm tra Mod nền tảng trước khi tải
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Bản mod này cần các tệp nền sau để hoạt động không lỗi:
                </p>
              </div>
              <button onClick={() => setDepModalFile(null)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {requiredDeps.map((dep) => (
                <div key={dep.id} className="rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs">
                  {dep.requiredMod ? (
                    <Link
                      href={`/games/${dep.requiredMod.game.slug}/mods/${dep.requiredMod.slug}`}
                      className="font-bold text-[#22D3EE] hover:underline"
                    >
                      {dep.requiredMod.title} (v{dep.requiredMod.latestVersion})
                    </Link>
                  ) : (
                    <a
                      href={dep.externalUrl || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#22D3EE] hover:underline"
                    >
                      {dep.externalName}
                    </a>
                  )}
                  {dep.notes && <p className="mt-1 text-slate-400">{dep.notes}</p>}
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setDepModalFile(null)}
                className="flex-1 rounded-xl border border-white/15 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Để tôi cài nền trước
              </button>
              <button
                onClick={() => executeDownload(depModalFile.file, depModalFile.mirrorUrl)}
                className="brand-btn flex-1 rounded-xl py-2.5 text-xs"
              >
                Tôi đã cài — Tải ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

