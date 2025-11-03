"use client";

export default function AvatarInitial({ name, className = "" }: { name: string; className?: string }) {
  const initial = (name?.trim() || "U").slice(0, 1).toUpperCase();
  return (
    <div
      aria-label={name}
      className={`grid place-items-center rounded-xl bg-[#0e1424] border border-[#2a2f45] text-[#9aa0ae] font-semibold ${className}`}
    >
      {initial}
    </div>
  );
}
