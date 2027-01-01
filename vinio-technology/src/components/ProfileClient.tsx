"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BellRing,
  Download,
  Heart,
  ThumbsUp,
  Bell,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Trash2,
  CheckCheck,
} from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";

interface TrackedModItem {
  id: string;
  modId: string;
  modSlug: string;
  modTitle: string;
  latestVersion: string;
  downloadedVersion: string | null;
  hasUpdate: boolean;
  coverImageUrl: string;
  gameSlug: string;
  gameName: string;
  gameAccent: string;
  updatedAt: string;
}

interface DownloadHistoryItem {
  id: string;
  modId: string;
  modSlug: string;
  modTitle: string;
  fileName: string;
  fileVersion: string;
  latestVersion: string;
  gameSlug: string;
  gameName: string;
  downloadedAt: string;
  isEndorsed: boolean;
}

interface FavoriteGameItem {
  id: string;
  gameId: string;
  slug: string;
  name: string;
  coverUrl: string;
  accentHex: string;
  activeModCount: number;
}

interface EndorsedModItem {
  id: string;
  modSlug: string;
  modTitle: string;
  latestVersion: string;
  coverImageUrl: string;
  gameSlug: string;
  gameName: string;
  endorsedAt: string;
}

interface NotificationRecord {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function ProfileClient({
  user,
  trackedMods: initialTracked,
  downloadHistory: initialHistory,
  favoriteGames: initialFavs,
  endorsedMods,
  notifications: initialNotifs,
}: {
  user: { displayName: string; username: string; role: string; reputationPoints: number; badges: string[] };
  trackedMods: TrackedModItem[];
  downloadHistory: DownloadHistoryItem[];
  favoriteGames: FavoriteGameItem[];
  endorsedMods: EndorsedModItem[];
  notifications: NotificationRecord[];
}) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as "tracking" | "downloads" | "games" | "endorsed" | "notifications") || "tracking";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [tracked, setTracked] = useState(initialTracked);
  const [history, setHistory] = useState(initialHistory);
  const [favGames, setFavGames] = useState(initialFavs);
  const [notifs, setNotifs] = useState(initialNotifs);

  async function untrackMod(modId: string) {
    const res = await fetch(`/api/mods/${modId}/track`, { method: "POST" });
    if (res.ok) setTracked((prev) => prev.filter((t) => t.modId !== modId));
  }

  async function quickEndorse(modId: string) {
    const res = await fetch(`/api/mods/${modId}/endorse`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setHistory((prev) =>
        prev.map((h) => (h.modId === modId ? { ...h, isEndorsed: data.endorsed } : h))
      );
    }
  }

  async function removeFavoriteGame(gameId: string) {
    const res = await fetch(`/api/games/${gameId}/favorite`, { method: "POST" });
    if (res.ok) setFavGames((prev) => prev.filter((g) => g.gameId !== gameId));
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const updatesCount = tracked.filter((t) => t.hasUpdate).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Header Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">{user.displayName}</h1>
            <span className="font-mono text-xs text-slate-400">@{user.username}</span>
            <span className="rounded-md bg-[#10F5A0]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#10F5A0]">
              {user.role}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Trung tâm Theo dõi (Tracking Centre) • Lịch sử tải xuống • My Games • Thông báo cập nhật
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="rounded-xl border border-white/10 bg-[#080c14] px-4 py-2">
            <p className="font-mono text-lg font-extrabold text-[#10F5A0]">{tracked.length}</p>
            <p className="text-[10px] text-slate-400">Đang Track</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080c14] px-4 py-2">
            <p className="font-mono text-lg font-extrabold text-[#22D3EE]">{history.length}</p>
            <p className="text-[10px] text-slate-400">Lượt tải</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080c14] px-4 py-2">
            <p className="font-mono text-lg font-extrabold text-amber-300">{favGames.length}</p>
            <p className="text-[10px] text-slate-400">My Games</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0d121f]/90 p-1.5">
        {[
          {
            id: "tracking",
            label: `Tracking Centre (${tracked.length})${updatesCount > 0 ? ` • ${updatesCount} mới` : ""}`,
            icon: BellRing,
          },
          { id: "downloads", label: `Lịch sử tải (${history.length})`, icon: Download },
          { id: "games", label: `My Games (${favGames.length})`, icon: Heart },
          { id: "endorsed", label: `Đã Endorse (${endorsedMods.length})`, icon: ThumbsUp },
          { id: "notifications", label: `Thông báo (${notifs.filter((n) => !n.isRead).length})`, icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition ${
                active ? "bg-[#10F5A0] text-[#041014]" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: TRACKING CENTRE */}
      {activeTab === "tracking" && (
        <div className="space-y-3">
          {tracked.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              Bạn chưa theo dõi bản mod nào. Bấm nút <strong>Theo dõi (Track)</strong> trên bất kỳ trang mod nào để nhận thông báo ngay khi có bản cập nhật mới!
            </div>
          ) : (
            tracked.map((item) => (
              <div
                key={item.id}
                className={`glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  item.hasUpdate ? "border-[#10F5A0]/45" : ""
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.coverImageUrl}
                    alt={item.modTitle}
                    className="h-16 w-28 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className="rounded px-2 py-0.5 font-bold text-black"
                        style={{ backgroundColor: item.gameAccent }}
                      >
                        {item.gameName}
                      </span>
                      <span className="font-mono text-[#10F5A0]">Mới nhất: v{item.latestVersion}</span>
                      {item.downloadedVersion && (
                        <span className="font-mono text-slate-400">Đã tải: v{item.downloadedVersion}</span>
                      )}
                      {item.hasUpdate && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#10F5A0]/20 px-2 py-0.5 text-[11px] font-bold text-[#10F5A0]">
                          <Sparkles className="h-3 w-3" /> Có bản cập nhật mới!
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/games/${item.gameSlug}/mods/${item.modSlug}`}
                      className="mt-1 block truncate text-sm font-bold text-white hover:text-[#10F5A0]"
                    >
                      {item.modTitle}
                    </Link>
                    <p className="text-[11px] text-slate-400">Cập nhật {formatRelativeDate(item.updatedAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/games/${item.gameSlug}/mods/${item.modSlug}`}
                    className="brand-btn inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
                  >
                    Mở trang Mod <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    onClick={() => untrackMod(item.modId)}
                    title="Bỏ theo dõi"
                    className="rounded-xl border border-white/10 p-2 text-slate-400 hover:border-rose-400/40 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: DOWNLOAD HISTORY (Classic Nexus Quick-Endorse!) */}
      {activeTab === "downloads" && (
        <div className="glass-panel overflow-hidden rounded-2xl">
          {history.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              Bạn chưa tải bản mod nào khi đang đăng nhập.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-white/[0.02]"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/games/${item.gameSlug}/mods/${item.modSlug}`}
                      className="text-sm font-bold text-white hover:text-[#10F5A0]"
                    >
                      {item.modTitle}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {item.gameName} • Tệp: <span className="text-slate-200">{item.fileName}</span> (
                      <span className="font-mono text-[#22D3EE]">v{item.fileVersion}</span>) •{" "}
                      {formatRelativeDate(item.downloadedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.fileVersion !== item.latestVersion && (
                      <span className="rounded-md bg-amber-500/15 px-2 py-1 font-mono text-[11px] font-bold text-amber-300">
                        Có bản v{item.latestVersion}
                      </span>
                    )}
                    <button
                      onClick={() => quickEndorse(item.modId)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        item.isEndorsed
                          ? "border-[#10F5A0] bg-[#10F5A0]/15 text-[#10F5A0]"
                          : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-[#10F5A0]"
                      }`}
                    >
                      {item.isEndorsed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đã Endorse
                        </>
                      ) : (
                        <>
                          <ThumbsUp className="h-3.5 w-3.5" /> Endorse nhanh
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY GAMES */}
      {activeTab === "games" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favGames.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              Bạn chưa ghim tựa game nào vào <strong>My Games</strong>. Vào bất kỳ trang Game Hub nào và bấm nút trái tim <strong>Theo dõi Game</strong>!
            </div>
          ) : (
            favGames.map((g) => (
              <div key={g.id} className="glass-panel overflow-hidden rounded-2xl">
                <Link href={`/games/${g.slug}`} className="block relative aspect-[16/9]">
                  <img src={g.coverUrl} alt={g.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-transparent to-transparent" />
                </Link>
                <div className="flex items-center justify-between p-4">
                  <Link href={`/games/${g.slug}`} className="min-w-0">
                    <p className="truncate text-sm font-bold text-white hover:text-[#10F5A0]">{g.name}</p>
                    <p className="text-xs text-slate-400">{g.activeModCount} bản mod</p>
                  </Link>
                  <button
                    onClick={() => removeFavoriteGame(g.gameId)}
                    title="Bỏ khỏi My Games"
                    className="rounded-lg p-2 text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: ENDORSED MODS */}
      {activeTab === "endorsed" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {endorsedMods.length === 0 ? (
            <div className="sm:col-span-2 glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              Bạn chưa Endorse bản mod nào.
            </div>
          ) : (
            endorsedMods.map((m) => (
              <Link
                key={m.id}
                href={`/games/${m.gameSlug}/mods/${m.modSlug}`}
                className="glass-panel glass-panel-hover flex items-center gap-3.5 rounded-2xl p-3.5"
              >
                <img src={m.coverImageUrl} alt={m.modTitle} className="h-16 w-24 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{m.modTitle}</p>
                  <p className="text-xs text-slate-400">
                    {m.gameName} • <span className="font-mono text-[#10F5A0]">v{m.latestVersion}</span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Endorse {formatRelativeDate(m.endorsedAt)}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {/* TAB 5: NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <h2 className="text-sm font-bold text-white">Tất cả thông báo cập nhật</h2>
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#10F5A0] hover:underline"
            >
              <CheckCheck className="h-4 w-4" /> Đánh dấu tất cả đã đọc
            </button>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {notifs.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-400">Chưa có thông báo nào.</p>
            ) : (
              notifs.map((n) => (
                <Link
                  key={n.id}
                  href={n.linkUrl || "/profile"}
                  className={`block p-4 transition hover:bg-white/[0.04] ${
                    !n.isRead ? "bg-[#10F5A0]/[0.05]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">{n.title}</p>
                    <span className="text-[11px] text-slate-500">{formatRelativeDate(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

