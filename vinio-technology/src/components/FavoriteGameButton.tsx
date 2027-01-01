"use client";

import { useState } from "react";
import { Heart, Loader2 } from "lucide-react";

export default function FavoriteGameButton({
  gameId,
  initialFavorited,
}: {
  gameId: string;
  initialFavorited: boolean;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch(`/api/games/${gameId}/favorite`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setFavorited(Boolean(data.favorited));
      } else {
        alert(data.error || "Vui lòng đăng nhập để thêm vào My Games.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      disabled={loading}
      onClick={toggle}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 py-3 text-sm font-bold transition shrink-0 ${
        favorited
          ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
          : "border-white/15 bg-white/[0.06] text-white hover:border-rose-400/40 hover:bg-white/[0.1]"
      }`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart className={`h-4 w-4 ${favorited ? "fill-rose-400 text-rose-400" : ""}`} />
      )}
      {favorited ? "Đã lưu My Games" : "Theo dõi Game"}
    </button>
  );
}

