export function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function slugify(str: string): string {
  return removeVietnameseTones(str)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${units[i]}`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString("vi-VN");
}

export function formatRelativeDate(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Vừa xong";
  if (diffMins < 60) return `${diffMins} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} tháng trước`;
  return date.toLocaleDateString("vi-VN");
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const HYBRID_R2_LIMIT_BYTES = 500 * 1024 * 1024; // 500 MB

export const MOD_ORIGIN_META: Record<
  string,
  { label: string; color: string; description: string }
> = {
  ORIGINAL: {
    label: "Tự sáng tạo",
    color: "emerald",
    description: "Mod do tác giả trực tiếp phát triển và phát hành trên Vinio Technology.",
  },
  TRANSLATION: {
    label: "Bản Việt hóa",
    color: "cyan",
    description: "Bản dịch tiếng Việt / font Việt hóa kèm hướng dẫn chuẩn cho gamer VN.",
  },
  CURATED: {
    label: "Tổng hợp có nguồn",
    color: "violet",
    description: "Bản tổng hợp kèm hướng dẫn tiếng Việt chi tiết, ghi rõ nguồn & tác giả gốc.",
  },
};

export const BUG_STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  NEW: { label: "Mới báo cáo", badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  CONFIRMED: { label: "Đã xác nhận", badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
  FIXING: { label: "Đang sửa", badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" },
  FIXED: { label: "Đã khắc phục", badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  NOT_A_BUG: { label: "Không phải lỗi", badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30" },
};

export const FILE_CATEGORY_META: Record<string, { label: string; order: number; desc: string }> = {
  MAIN: { label: "Tệp chính (Main Files)", order: 1, desc: "Bắt buộc tải để mod hoạt động" },
  UPDATE: { label: "Bản vá cập nhật (Update Files)", order: 2, desc: "Cài đè lên tệp chính để sửa lỗi/nâng phiên bản" },
  OPTIONAL: { label: "Tùy chọn mở rộng (Optional Files)", order: 3, desc: "Bản 2K/4K, patch tương thích hoặc tùy biến phụ" },
  MISC: { label: "Tệp phụ trợ (Miscellaneous)", order: 4, desc: "File cấu hình, công cụ hỗ trợ" },
  OLD: { label: "Phiên bản cũ (Old Files)", order: 5, desc: "Lưu trữ cho các phiên bản game cũ hơn" },
};

const ACCENT_PALETTE = [
  "#10F5A0",
  "#22D3EE",
  "#F59E0B",
  "#A855F7",
  "#38BDF8",
  "#F43F5E",
  "#34D399",
  "#818CF8",
];

export function pickAccentForSeed(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

