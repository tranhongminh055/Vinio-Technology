"use client";

import { useState } from "react";
import { MoveHorizontal } from "lucide-react";

export default function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Bản gốc (Vanilla)",
  afterLabel = "Sau khi cài Mod",
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="relative aspect-[16/9] w-full select-none overflow-hidden rounded-2xl border border-white/15 bg-black">
      {/* After Image (Full background) */}
      <img
        src={afterUrl}
        alt={afterLabel}
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />

      {/* Before Image (Clipped to left side) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          className="h-full w-full object-cover brightness-90 saturate-75"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <span className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/15 bg-black/70 px-2.5 py-1 text-xs font-semibold text-slate-200 backdrop-blur-md">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-lg border border-[#10F5A0]/40 bg-black/70 px-2.5 py-1 text-xs font-semibold text-[#10F5A0] backdrop-blur-md">
        {afterLabel}
      </span>

      {/* Divider Line & Handle */}
      <div
        className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-gradient-to-b from-[#10F5A0] via-white to-[#22D3EE] shadow-[0_0_16px_rgba(16,245,160,0.8)]"
        style={{ left: `${position}%` }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#10F5A0] bg-[#07090E]/90 text-[#10F5A0] shadow-xl">
          <MoveHorizontal className="h-5 w-5" />
        </div>
      </div>

      {/* Accessible Full-Area Range Control */}
      <input
        type="range"
        min={2}
        max={98}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label="So sánh trước và sau khi cài mod"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

