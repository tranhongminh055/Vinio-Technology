import Link from "next/link";
import { ShieldCheck, Globe, Zap, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/[0.07] bg-[#05070b]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-white">
                VINIO <span className="brand-gradient-text">TECHNOLOGY</span>
              </span>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                100% Free
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Nền tảng chia sẻ mod game PC cộng đồng hàng đầu Việt Nam — hỗ trợ không sót bất kỳ tựa game PC nào trên thế giới, không bán gói VIP, không quảng cáo làm phiền và tải thẳng tốc độ tối đa.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#22D3EE]" /> Phủ 100% Game PC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#10F5A0]" /> Quét mã độc tự động
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-300" /> Tải Max Speed Free
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Khám phá</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link href="/games" className="hover:text-[#10F5A0] transition">Kho 100% Game PC</Link></li>
              <li><Link href="/collections" className="hover:text-[#10F5A0] transition">Bộ sưu tập (Collections)</Link></li>
              <li><Link href="/leaderboard" className="hover:text-[#10F5A0] transition">Bảng xếp hạng Modder</Link></li>
              <li><Link href="/upload" className="hover:text-[#10F5A0] transition">Đăng tải Mod mới</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Chính sách cộng đồng</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>Không đăng file game lậu / crack</li>
              <li>Minh bạch nguồn gốc & bản quyền tác giả</li>
              <li>Xử lý gỡ bỏ DMCA trong 24–48 giờ</li>
              <li className="inline-flex items-center gap-1 text-emerald-300">
                <Heart className="h-3.5 w-3.5" /> Xây dựng cho cộng đồng Việt Nam
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-white/[0.06] pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Vinio Technology. Nền tảng phi thương mại dành cho cộng đồng game PC.</p>
          <p className="font-mono">Obsidian Atmos UI • Hybrid R2 + Mirror Engine</p>
        </div>
      </div>
    </footer>
  );
}

