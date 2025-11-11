// src/components/Topbar.tsx
"use client";

import { Menu } from "lucide-react";

type Props = { onMenu: () => void };

export default function Topbar({ onMenu }: Props) {
  return (
    <div className="md:hidden sticky top-0 z-30 flex items-center px-4 py-3 border-b border-border bg-panel/95 backdrop-blur-xl">
      {/* Tombol menu kiri */}
      <button
        onClick={onMenu}
        className="inline-flex items-center justify-center rounded-xl border border-border/70 bg-card/80 px-3 py-2 active:scale-95 transition"
        aria-label="Buka menu"
      >
        <Menu className="w-5 h-5 text-primary-600" />
      </button>

      {/* Spacer biar brand ke kanan */}
      <div className="flex-1" />

      {/* Brand di pojok kanan */}
      <div className="font-bold text-sm tracking-wide text-text">
        THEHERLY ID
      </div>
    </div>
  );
}
