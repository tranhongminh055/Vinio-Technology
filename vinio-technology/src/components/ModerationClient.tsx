"use client";

import { useState } from "react";
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, FolderTree, Loader2 } from "lucide-react";
import { formatBytes, safeJsonParse } from "@/lib/utils";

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

export default function ModerationClient({
  initialPendingMods,
}: {
  initialPendingMods: PendingMod[];
}) {
  const [mods, setMods] = useState<PendingMod[]>(initialPendingMods);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function handleAction(modId: string, action: "APPROVE" | "REJECT") {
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
        setNotice(
          action === "APPROVE"
            ? "Đã duyệt mod lên sóng và tự động kích hoạt SEO cho Game Hub!"
            : "Đã từ chối bản mod."
        );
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

      {mods.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#10F5A0]" />
          <h2 className="mt-3 text-lg font-bold text-white">Hàng chờ kiểm duyệt hoàn toàn sạch sẽ!</h2>
          <p className="mt-1 text-sm text-slate-400">
            Không còn bản mod nào đang chờ duyệt thủ công.
          </p>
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
                      <span className="text-slate-400">• đăng bởi {m.author.displayName} (@{m.author.username})</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{m.title}</h3>
                    <p className="text-sm text-slate-300">{m.summary}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      disabled={busyId === m.id}
                      onClick={() => handleAction(m.id, "APPROVE")}
                      className="brand-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                    >
                      {busyId === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Duyệt lên sóng
                    </button>
                    <button
                      disabled={busyId === m.id}
                      onClick={() => handleAction(m.id, "REJECT")}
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
      )}
    </div>
  );
}

