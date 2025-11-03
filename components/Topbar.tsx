// src/components/Topbar.tsx
"use client"
import { Menu } from "lucide-react"


type Props = { onMenu: () => void }
export default function Topbar({ onMenu }: Props) {
    return (
        <div className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-border bg-[#0f1420cc] backdrop-blur-xl">
            <button onClick={onMenu} className="inline-flex gap-2 items-center"><Menu /></button>
            <div className="font-bold">Dompet Bersama</div>
            <span />
        </div>
    )
}