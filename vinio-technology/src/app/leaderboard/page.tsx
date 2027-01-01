import { prisma } from "@/lib/prisma";
import { formatNumber, safeJsonParse } from "@/lib/utils";
import { Trophy, Award, Sparkles, Download, ThumbsUp } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vinh Danh Cộng Đồng Modder",
};

export default async function LeaderboardPage() {
  const users = await prisma.user.findMany({
    include: {
      mods: {
        where: { status: "PUBLISHED" },
        select: { totalDownloads: true, uniqueDownloads: true, endorsementCount: true },
      },
    },
    orderBy: { reputationPoints: "desc" },
    take: 30,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="glass-panel rounded-3xl p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Trophy className="h-3.5 w-3.5" /> Vinh Danh Cộng Đồng Phi Lợi Nhuận
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">Bảng Xếp Hạng Modder & Dịch Giả</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Ghi nhận những cá nhân và nhóm dịch thuật đóng góp bản mod sạch, chất lượng và hoàn toàn miễn phí cho cộng đồng game PC Việt Nam trên Vinio Technology.
        </p>
      </div>

      <div className="space-y-3">
        {users.map((u, idx) => {
          const badges = safeJsonParse<string[]>(u.badgesJson, []);
          const totalDl = u.mods.reduce((s, m) => s + m.totalDownloads, 0);
          const totalEndorse = u.mods.reduce((s, m) => s + m.endorsementCount, 0);

          return (
            <div
              key={u.id}
              className="glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5"
            >
              <div className="flex items-start sm:items-center gap-4">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-lg font-extrabold ${
                    idx === 0
                      ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                      : idx === 1
                      ? "bg-cyan-400/20 text-cyan-300 border border-cyan-400/40"
                      : idx === 2
                      ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
                      : "bg-white/[0.05] text-slate-400 border border-white/10"
                  }`}
                >
                  #{idx + 1}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white">{u.displayName}</h2>
                    <span className="font-mono text-xs text-slate-400">@{u.username}</span>
                  </div>
                  {u.bio && <p className="mt-0.5 text-xs text-slate-400 max-w-xl">{u.bio}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {badges.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center gap-1 rounded-md border border-[#10F5A0]/25 bg-[#10F5A0]/10 px-2 py-0.5 text-[10px] font-semibold text-[#10F5A0]"
                      >
                        <Award className="h-3 w-3" /> {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-3 sm:border-t-0 sm:pt-0 text-right shrink-0">
                <div>
                  <p className="font-mono text-sm font-extrabold text-[#10F5A0] inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> {formatNumber(u.reputationPoints)}
                  </p>
                  <p className="text-[10px] text-slate-400">Điểm uy tín</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-white inline-flex items-center gap-1">
                    <Download className="h-3.5 w-3.5 text-[#22D3EE]" /> {formatNumber(totalDl)}
                  </p>
                  <p className="text-[10px] text-slate-400">{u.mods.length} mod</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-white inline-flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5 text-[#10F5A0]" /> {formatNumber(totalEndorse)}
                  </p>
                  <p className="text-[10px] text-slate-400">Endorse</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

