"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Plus, Trash2, ArrowUp, ArrowDown, Loader2 } from "lucide-react";

interface GameWithMods {
  id: string;
  name: string;
  mods: Array<{ id: string; title: string; latestVersion: string }>;
}

export default function CollectionBuilderClient({ games }: { games: GameWithMods[] }) {
  const router = useRouter();
  const [gameId, setGameId] = useState(games[0]?.id || "");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [descriptionMd, setDescriptionMd] = useState("");
  const [items, setItems] = useState<Array<{ modId: string; title: string; notes: string; isRequired: boolean }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const currentGame = games.find((g) => g.id === gameId);
  const availableMods = (currentGame?.mods || []).filter((m) => !items.some((i) => i.modId === m.id));

  function addMod(mod: { id: string; title: string }) {
    setItems((prev) => [...prev, { modId: mod.id, title: mod.title, notes: "", isRequired: true }]);
  }

  function moveItem(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setItems(copy);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId,
          title,
          summary,
          descriptionMd,
          items: items.map((i) => ({ modId: i.modId, notes: i.notes, isRequired: i.isRequired })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tạo Bộ sưu tập");
      router.push(`/collections/${data.collection.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tạo Collection");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-300">
          <Layers className="h-3.5 w-3.5" /> Vinio Collection & Load Order Builder
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-white">Tạo Bộ sưu tập Mod mới</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300">Chọn tựa Game *</label>
            <select
              value={gameId}
              onChange={(e) => {
                setGameId(e.target.value);
                setItems([]);
              }}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.mods.length} mod)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300">Tên Bộ sưu tập *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Combo 5 Mod Đồ Họa + Việt Hóa Chuẩn Cho GTA V"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300">Tóm tắt *</label>
            <input
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Mô tả ngắn gọn điểm mạnh của bộ sưu tập này..."
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300">Hướng dẫn cài chung (Load Order Notes)</label>
            <textarea
              rows={3}
              value={descriptionMd}
              onChange={(e) => setDescriptionMd(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#07090E] p-3 text-xs text-white"
            />
          </div>
        </div>

        {/* Mod Picker + Ordered Load Order */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Chọn Mod để thêm ({availableMods.length})</h2>
            <div className="max-h-72 overflow-y-auto space-y-1.5">
              {availableMods.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => addMod(m)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-left text-xs hover:border-[#10F5A0]/50"
                >
                  <span className="truncate text-white font-medium">{m.title}</span>
                  <Plus className="h-4 w-4 text-[#10F5A0] shrink-0 ml-2" />
                </button>
              ))}
              {availableMods.length === 0 && (
                <p className="text-xs text-slate-500">Không còn mod nào để thêm cho game này.</p>
              )}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#10F5A0]">Thứ tự cài đặt Load Order ({items.length})</h2>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={item.modId} className="rounded-xl border border-white/10 bg-[#07090E] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white truncate">
                      <span className="mr-1.5 font-mono text-[#10F5A0]">#{idx + 1}</span>
                      {item.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => moveItem(idx, -1)} className="p-1 text-slate-400 hover:text-white">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => moveItem(idx, 1)} className="p-1 text-slate-400 hover:text-white">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={item.notes}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, notes: e.target.value } : it))
                      )
                    }
                    placeholder="Ghi chú cài cho bước này (VD: Cài đầu tiên làm nền tảng)"
                    className="w-full rounded-lg border border-white/10 bg-[#05070c] px-2.5 py-1.5 text-[11px] text-slate-200"
                  />
                </div>
              ))}
              {items.length === 0 && (
                <p className="text-xs text-slate-500">Bấm dấu + ở cột bên trái để xếp thứ tự Load Order.</p>
              )}
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-rose-300">{error}</p>}

        <button
          type="submit"
          disabled={submitting || items.length === 0}
          className="brand-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm disabled:opacity-50"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
          Xuất bản Bộ sưu tập
        </button>
      </form>
    </div>
  );
}

