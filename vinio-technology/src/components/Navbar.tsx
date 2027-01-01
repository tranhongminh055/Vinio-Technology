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
} from "lucide-react";
import CommandPalette from "./CommandPalette";
import AuthModal from "./AuthModal";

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

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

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

            <Link
              href="/upload"
              className="brand-btn hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2 text-sm"
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span>Đăng Mod</span>
            </Link>

            {user ? (
              <div className="hidden sm:flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/10 bg-white/[0.04] pl-3 pr-1.5 py-1">
                <div className="flex flex-col text-right leading-tight">
                  <span className="text-xs font-semibold text-white whitespace-nowrap">{user.displayName}</span>
                  <span className="text-[10px] font-mono text-[#10F5A0] whitespace-nowrap">{user.role}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="rounded-lg p-1.5 shrink-0 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                </button>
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
              <Link
                href="/upload"
                onClick={() => setMobileMenuOpen(false)}
                className="brand-btn flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm"
              >
                <Upload className="h-4 w-4" /> Đăng Mod
              </Link>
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

