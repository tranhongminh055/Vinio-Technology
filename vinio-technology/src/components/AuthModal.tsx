"use client";

import { useState } from "react";
import { X, Shield, Sparkles, UserCheck, Gamepad2, Loader2 } from "lucide-react";
import type { NavUser } from "./Navbar";

export default function AuthModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: NavUser) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function quickDemoLogin(demoUsername: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoUsername }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đăng nhập thất bại");
      onSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi đăng nhập");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { identifier, password }
          : { username, displayName, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra");
      onSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c111d] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              {mode === "login" ? "Đăng nhập Vinio Technology" : "Tạo tài khoản miễn phí 100%"}
            </h2>
            <p className="text-xs text-slate-400">
              Tải mod tốc độ tối đa, Endorse, Track cập nhật & báo lỗi hoàn toàn miễn phí.
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Demo Quick-Login Switcher for Instant Localhost Testing */}
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300 mb-2">
            Đăng nhập nhanh 1-Click (Tài khoản mẫu Localhost)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              disabled={loading}
              onClick={() => quickDemoLogin("admin")}
              className="flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-[#07090E]/80 p-2 text-xs text-amber-300 hover:border-amber-400/50 transition"
            >
              <Shield className="h-4 w-4" />
              <span className="font-semibold">Admin</span>
            </button>
            <button
              disabled={loading}
              onClick={() => quickDemoLogin("kuro_modder")}
              className="flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-[#07090E]/80 p-2 text-xs text-[#10F5A0] hover:border-[#10F5A0]/50 transition"
            >
              <Sparkles className="h-4 w-4" />
              <span className="font-semibold">Modder</span>
            </button>
            <button
              disabled={loading}
              onClick={() => quickDemoLogin("gamer_hanoi")}
              className="flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-[#07090E]/80 p-2 text-xs text-cyan-300 hover:border-cyan-400/50 transition"
            >
              <Gamepad2 className="h-4 w-4" />
              <span className="font-semibold">Gamer</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "login" ? (
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Tên đăng nhập hoặc Email"
              className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
            />
          ) : (
            <>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username (vd: gamer_vn)"
                className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
              />
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Tên hiển thị (vd: Minh Khôi)"
                className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
              />
            </>
          )}
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu (demo: vinio123)"
            className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#10F5A0]"
          />

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="brand-btn w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            {mode === "login" ? "Đăng nhập" : "Đăng ký miễn phí"}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-400">
          {mode === "login" ? (
            <>
              Chưa có tài khoản?{" "}
              <button onClick={() => setMode("register")} className="font-semibold text-[#10F5A0] hover:underline">
                Tạo tài khoản miễn phí
              </button>
            </>
          ) : (
            <>
              Đã có tài khoản?{" "}
              <button onClick={() => setMode("login")} className="font-semibold text-[#22D3EE] hover:underline">
                Đăng nhập ngay
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

