// src/components/LoaderOverlay.tsx
"use client"
export default function LoaderOverlay({ show }: { show?: boolean }){
if (!show) return null
return (
<div className="fixed inset-0 z-[60] grid place-items-center bg-[rgba(7,9,14,.6)] backdrop-blur-sm">
<div className="w-16 h-16 rounded-full animate-spin border-4 border-white/20 border-t-white" />
</div>
)
}