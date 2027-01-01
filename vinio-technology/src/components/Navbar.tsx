"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Search,
  Upload,
  Gamepad2,
  Layers,
  Trophy,
  ShieldCheck,
  LogIn,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  Sparkles,
  Bell,
  CheckCheck,
} from "lucide-react";
import CommandPalette from "./CommandPalette";
import AuthModal from "./AuthModal";
import { formatRelativeDate } from "@/lib/utils";

interface NotifItem {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NavUser {
  id: string;
  username: string;
  displayName: string;
  role: string;
  reputationPoints: number;
  badges: string[];
}

export default function Navbar({ initialUser }: { initialUser: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(initialUser);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setNotifications([]);
      return;
    }
    let cancelled = false;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setUnreadCount(d.unreadCount || 0);
          setNotifications(d.notifications || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  async function markAllNotificationsRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Khám phá", icon: Sparkles },
    { href: "/games", label: "Mọi Game PC", icon: Gamepad2 },
    { href: "/collections", label: "Bộ sưu tập", icon: Layers },
    { href: "/leaderboard", label: "Cộng đồng", icon: Trophy },
  ];

  const isStaff = user?.role === "ADMIN" || user?.role === "MODERATOR";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#07090E]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand Emblem — Original Vinio Technology Identity */}
          <Link href="/" className="group flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#10F5A0] via-[#22D3EE] to-indigo-500 p-[1px] shadow-lg shadow-emerald-500/20">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#07090E] transition group-hover:bg-[#0b111d]">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#10F5A0]" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M4 6l8 13L20 6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M9 6l3 5 3-5" strokeLinecap="round" strokeLinejoin="round" className="text-[#22D3EE]" stroke="currentColor" />
                </svg>
              </div>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
                VINIO <span className="brand-gradient-text">TECH</span>
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-widest uppercase text-slate-400 whitespace-nowrap">
                100% Free PC Mod Hub
              </span>
            </div>
          </Link>

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-white/[0.08] text-[#10F5A0]"
                      : "text-slate-300 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {isStaff && (
              <Link
                href="/moderation"
                className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  pathname.startsWith("/moderation")
                    ? "bg-amber-500/15 text-amber-300"
                    : "text-amber-300/80 hover:bg-amber-500/10 hover:text-amber-200"
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Kiểm duyệt</span>
              </Link>
            )}
          </nav>

          {/* Right Actions: Ctrl+K Global Search + Upload + Account */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCmdOpen(true)}
              className="group flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-300 transition hover:border-[#10F5A0]/40 hover:bg-white/[0.07] hover:text-white"
            >
              <Search className="h-4 w-4 shrink-0 text-[#10F5A0]" />
              <span className="hidden xl:inline text-slate-400 group-hover:text-slate-200">
                Tìm game PC & mod...
              </span>
              <kbd className="hidden sm:inline-flex items-center whitespace-nowrap shrink-0 rounded-md border border-white/10 bg-[#07090E] px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                Ctrl K
              </kbd>
            </button>

            {isStaff && (
              <Link
                href="/upload"
                className="brand-btn hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2 text-sm"
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span>Đăng Mod</span>
              </Link>
            )}

            {user ? (
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                {/* Notification Bell (Nexus Tracking Updates) */}
                <div className="relative">
                  <button
                    onClick={() => setNotifOpen((v) => !v)}
                    title="Thông báo cập nhật Mod"
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-[#10F5A0]/40 hover:text-white"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10F5A0] px-1 font-mono text-[10px] font-extrabold text-black">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/15 bg-[#0c111d] shadow-2xl z-50">
                      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                        <span className="text-xs font-bold text-white">Thông báo ({unreadCount} mới)</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#10F5A0] hover:underline"
                          >
                            <CheckCheck className="h-3.5 w-3.5" /> Đã đọc hết
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                        {notifications.length === 0 ? (
                          <p className="p-5 text-center text-xs text-slate-400">
                            Chưa có thông báo mới. Bấm <strong>Theo dõi</strong> ở các bản mod để nhận tin cập nhật!
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <Link
                              key={n.id}
                              href={n.linkUrl || "/profile"}
                              onClick={() => setNotifOpen(false)}
                              className={`block px-4 py-3 transition hover:bg-white/[0.05] ${
                                !n.isRead ? "bg-[#10F5A0]/[0.05]" : ""
                              }`}
                            >
                              <p className="text-xs font-bold text-white line-clamp-1">{n.title}</p>
                              <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">{n.message}</p>
                              <p className="mt-1 text-[10px] text-slate-500">{formatRelativeDate(n.createdAt)}</p>
                            </Link>
                          ))
                        )}
                      </div>
                      <Link
                        href="/profile?tab=notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block border-t border-white/10 bg-[#080c14] py-2.5 text-center text-xs font-semibold text-[#22D3EE] hover:text-[#10F5A0]"
                      >
                        Mở Tracking Centre →
                      </Link>
                    </div>
                  )}
                </div>

                {/* User Chip -> Profile / Tracking Centre */}
                <div className="flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/10 bg-white/[0.04] pl-3 pr-1.5 py-1">
                  <Link href="/profile" className="flex flex-col text-right leading-tight hover:opacity-85 transition">
                    <span className="text-xs font-semibold text-white whitespace-nowrap">{user.displayName}</span>
                    <span className="text-[10px] font-mono text-[#10F5A0] whitespace-nowrap">{user.role}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    title="Đăng xuất"
                    className="rounded-lg p-1.5 shrink-0 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-sm font-semibold text-white transition hover:border-[#22D3EE]/50 hover:bg-white/[0.09]"
              >
                <LogIn className="h-4 w-4 shrink-0 text-[#22D3EE]" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden shrink-0 rounded-xl border border-white/10 p-2 text-slate-300"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#0b0f19] px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  <Icon className="h-4 w-4 text-[#10F5A0]" />
                  {item.label}
                </Link>
              );
            })}
            {isStaff && (
              <Link
                href="/moderation"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-amber-300 hover:bg-white/5"
              >
                <ShieldCheck className="h-4 w-4" />
                Hàng chờ kiểm duyệt
              </Link>
            )}
            <div className="pt-2 flex gap-2">
              {isStaff && (
                <Link
                  href="/upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className="brand-btn flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm"
                >
                  <Upload className="h-4 w-4" /> Đăng Mod
                </Link>
              )}
              {user ? (
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-rose-300"
                >
                  <UserIcon className="h-4 w-4" /> Thoát
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 rounded-xl border border-white/15 px-3 py-2.5 text-sm font-semibold text-white"
                >
                  Đăng nhập
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          setAuthOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}

