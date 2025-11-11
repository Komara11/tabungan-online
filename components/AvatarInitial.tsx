"use client";

export default function AvatarInitial({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  const initial = (name?.trim() || "U").slice(0, 1).toUpperCase();
  return (
    <div
      aria-label={name}
      className={`grid place-items-center rounded-xl bg-panel border border-border text-muted font-semibold ${className}`}
    >
      {initial}
    </div>
  );
}
