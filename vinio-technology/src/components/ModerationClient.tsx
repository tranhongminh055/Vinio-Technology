"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FolderTree,
  Loader2,
  Flag,
  Settings2,
  EyeOff,
  Eye,
} from "lucide-react";
import { formatBytes, formatRelativeDate, safeJsonParse } from "@/lib/utils";

interface PendingMod {
  id: string;
  slug: string;
  title: string;
  summary: string;
  createdAt: string;
  game: { name: string; slug: string };
  author: { displayName: string; username: string };
  category: { name: string };
  files: Array<{
    id: string;
    name: string;
    sizeBytes: number;
    scanStatus: string;
    scanDetail: string | null;
    archiveTreeJson: string;
  }>;
}

interface ReportItem {
  id: string;
  reason: string;
  details: string;
  createdAt: string;
  reporter: { displayName: string; username: string };
  mod: { id: string; slug: string; title: string; game: { slug: string; name: string } };
}

interface ManagedModRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  latestVersion: string;
  totalDownloads: number;
  game: { slug: string; name: string };
  category: { name: string };
  _count: { files: number; bugs: number };
}

export default function ModerationClient({
  initialPendingMods,
  initialReports,
  initialAllMods,
}: {
  initialPendingMods: PendingMod[];
  initialReports: ReportItem[];
  initialAllMods: ManagedModRow[];
}) {
  const [tab, setTab] = useState<"pending" | "reports" | "all">("pending");
  const [mods, setMods] = useState<PendingMod[]>(initialPendingMods);
  const [reports, setReports] = useState<ReportItem[]>(initialReports);
  const [allMods, setAllMods] = useState<ManagedModRow[]>(initialAllMods);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function handleModAction(modId: string, action: "APPROVE" | "REJECT" | "HIDE") {
    setBusyId(modId);
    setNotice("");
    try {
      const res = await fetch("/api/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modId, action }),
      });
      if (res.ok) {
        setMods((prev) => prev.filter((m) => m.id !== modId));
        setAllMods((prev) =>
          prev.map((m) =>
            m.id === modId
              ? { ...m, status: action === "APPROVE" ? "PUBLISHED" : action === "HIDE" ? "HIDDEN" : "REJECTED" }
              : m
          )
        );
        setNotice(
          action === "APPROVE"
            ? "Đã duyệt mod lên sóng và tự động mở khóa SEO cho Game Hub!"
            : action === "HIDE"
            ? "Đã tạm ẩn bản mod khỏi công khai."
            : "Đã từ chối bản mod."
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleReportAction(reportId: string, reportStatus: "RESOLVED" | "DISMISSED") {
    setBusyId(reportId);
    try {
      const res = await fetch("/api/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, reportStatus }),
      });
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.id !== reportId));
        setNotice(reportStatus === "RESOLVED" ? "Đã xử lý báo cáo." : "Đã bỏ qua báo cáo.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-[#10F5A0]/30 bg-[#10F5A0]/10 px-4 py-3 text-sm font-medium text-[#10F5A0]">
          {notice}
        </div>
      )}

      {/* 3 Moderation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0d121f]/90 p-1.5">
        {[
          { id: "pending", label: `Chờ duyệt (${mods.length})`, icon: ShieldCheck },
          { id: "reports", label: `Báo cáo DMCA / Lỗi (${reports.length})`, icon: Flag },
          { id: "all", label: `Tất cả Mod (${allMods.length})`, icon: Settings2 },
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

      {/* TAB 1: PENDING QUEUE */}
      {tab === "pending" && (
        mods.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#10F5A0]" />
            <h2 className="mt-3 text-lg font-bold text-white">Hàng chờ kiểm duyệt hoàn toàn sạch sẽ!</h2>
          </div>
        ) : (
          <div className="space-y-4">
            {mods.map((m) => {
              const firstFile = m.files[0];
              const tree = safeJsonParse<string[]>(firstFile?.archiveTreeJson, []);
              return (
                <div key={m.id} className="glass-panel rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 font-bold text-cyan-300">
                          {m.game.name}
                        </span>
                        <span className="text-slate-400">{m.category.name}</span>
                        <span className="text-slate-400">• bởi {m.author.displayName}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{m.title}</h3>
                      <p className="text-sm text-slate-300">{m.summary}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={busyId === m.id}
                        onClick={() => handleModAction(m.id, "APPROVE")}
                        className="brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                      >
                        {busyId === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        Duyệt lên sóng
                      </button>
                      <button
                        disabled={busyId === m.id}
                        onClick={() => handleModAction(m.id, "REJECT")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-4 w-4" /> Từ chối
                      </button>
                    </div>
                  </div>

                  {firstFile && (
                    <div className="rounded-xl border border-white/10 bg-[#07090E] p-3.5 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-white">
                          {firstFile.name} ({formatBytes(firstFile.sizeBytes)})
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
                            firstFile.scanStatus === "CLEAN"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {firstFile.scanStatus === "CLEAN" ? (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          {firstFile.scanStatus}: {firstFile.scanDetail}
                        </span>
                      </div>
                      {tree.length > 0 && (
                        <div className="border-t border-white/[0.06] pt-2 font-mono text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 text-slate-300 mb-1">
                            <FolderTree className="h-3 w-3 text-[#22D3EE]" /> Nội dung gói nén:
                          </span>
                          <div className="pl-2">{tree.join(" • ")}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2: DMCA & BROKEN LINK REPORTS */}
      {tab === "reports" && (
        reports.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-sm text-slate-400">
            Không có báo cáo vi phạm, DMCA hay link hỏng nào đang chờ xử lý.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono font-bold text-rose-300">
                      {r.reason}
                    </span>
                    <Link
                      href={`/games/${r.mod.game.slug}/mods/${r.mod.slug}`}
                      className="font-bold text-white hover:text-[#10F5A0]"
                    >
                      {r.mod.title}
                    </Link>
                    <span className="text-slate-400">({r.mod.game.name})</span>
                  </div>
                  <p className="text-sm text-slate-300">{r.details}</p>
                  <p className="text-[11px] text-slate-500">
                    Báo bởi {r.reporter.displayName} • {formatRelativeDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/mods/${r.mod.id}`}
                    className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300"
                  >
                    Mở quản lý Mod
                  </Link>
                  <button
                    disabled={busyId === r.id}
                    onClick={() => handleReportAction(r.id, "RESOLVED")}
                    className="brand-btn rounded-xl px-3.5 py-2 text-xs"
                  >
                    Đã xử lý
                  </button>
                  <button
                    disabled={busyId === r.id}
                    onClick={() => handleReportAction(r.id, "DISMISSED")}
                    className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Bỏ qua
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB 3: ALL MODS QUICK MANAGEMENT */}
      {tab === "all" && (
        <div className="glass-panel overflow-hidden rounded-2xl divide-y divide-white/[0.06]">
          {allMods.map((m) => (
            <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                      m.status === "PUBLISHED"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : m.status === "HIDDEN"
                        ? "bg-slate-500/20 text-slate-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {m.status}
                  </span>
                  <Link
                    href={`/games/${m.game.slug}/mods/${m.slug}`}
                    className="truncate text-sm font-bold text-white hover:text-[#10F5A0]"
                  >
                    {m.title}
                  </Link>
                  <span className="font-mono text-xs text-[#22D3EE]">v{m.latestVersion}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {m.game.name} • {m.category.name} • {m._count.files} tệp • {m._count.bugs} báo lỗi
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/admin/mods/${m.id}`}
                  className="brand-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
                >
                  <Settings2 className="h-3.5 w-3.5" /> Cập nhật / Sửa
                </Link>
                {m.status === "PUBLISHED" ? (
                  <button
                    disabled={busyId === m.id}
                    onClick={() => handleModAction(m.id, "HIDE")}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-amber-400/40"
                  >
                    <EyeOff className="h-3.5 w-3.5" /> Ẩn
                  </button>
                ) : (
                  <button
                    disabled={busyId === m.id}
                    onClick={() => handleModAction(m.id, "APPROVE")}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
                  >
                    <Eye className="h-3.5 w-3.5" /> Công khai
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
