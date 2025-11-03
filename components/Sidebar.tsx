// components/Sidebar.tsx
"use client"
import { useState } from "react"
import {
  Gauge,           // modern dashboard icon
  UserRound,       // akun
  PlusCircle,      // topup
  HandCoins,       // tarik
  ListOrdered,     // aktivitas
  LogOut,
  X
} from "lucide-react"

type Props = {
  view: string
  setView: (v: string) => void
  onLogout: () => void
  mobile?: boolean
}

export default function Sidebar({ view, setView, onLogout, mobile = false }: Props){
  const [showConfirm, setShowConfirm] = useState(false)

  const Item = ({label, v, Icon}:{label:string; v:string; Icon:any}) => {
    const active = view===v
    return (
      <button
        onClick={() => setView(v)}
        className={`group relative w-full flex items-center gap-3 px-3 py-2 rounded-xl border transition
          ${active
            ? "bg-gradient-to-r from-primary/25 to-primary/10 text-white border-[#2b2f42] -translate-y-[1px] shadow"
            : "text-[#d6dbec] border-transparent hover:bg-white/5"
          }`}
      >
        <span className={`inline-grid place-items-center w-6 h-6 rounded-lg
          ${active ? "bg-primary/25" : "bg-[#1a2132] group-hover:bg-white/10"}`}>
          <Icon size={16}/>
        </span>
        <span className="font-medium">{label}</span>

        {/* ripple accent */}
        <span className={`absolute inset-0 rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition
          bg-[radial-gradient(200px_80px_at_var(--x)_var(--y),rgba(124,92,255,0.08),transparent)]`} />
      </button>
    )
  }

  const rootCls = mobile
    ? "flex flex-col w-72 h-full border-r border-border bg-gradient-to-b from-panel to-[#0a0c12]"
    : "hidden md:flex flex-col w-[280px] flex-shrink-0 sticky top-0 h-screen border-r border-border bg-gradient-to-b from-panel to-[#0a0c12]"

  return (
    <aside className={rootCls}
      onMouseMove={(e)=>{ // untuk ripple
        const t = e.currentTarget as HTMLElement
        const r = t.getBoundingClientRect()
        t.style.setProperty("--x", `${e.clientX - r.left}px`)
        t.style.setProperty("--y", `${e.clientY - r.top}px`)
      }}
    >
      <div className="px-4 py-4 border-b border-border">
        <div className="font-bold text-lg">Dompet Bersama</div>
        <div className="text-xs text-muted">e-wallet mini</div>
      </div>

      <nav className="p-3 space-y-2">
        <Item label="Dashboard"  v="dashboard" Icon={Gauge} />
        <Item label="Akun"       v="akun"      Icon={UserRound} />
        <Item label="Topup"      v="topup"     Icon={PlusCircle} />
        <Item label="Tarik Uang" v="tarik"     Icon={HandCoins} />
        <Item label="Aktivitas"  v="activity"  Icon={ListOrdered} />
      </nav>

      <div className="mt-auto p-3">
        <button
          onClick={()=>setShowConfirm(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white"
        >
          <LogOut size={16}/> Keluar
        </button>
      </div>

      {/* Modal konfirmasi logout */}
      {showConfirm && (
        <div className="fixed inset-0 z-[70] grid place-items-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={()=>setShowConfirm(false)} />
          <div className="relative z-[71] w-[92%] max-w-sm rounded-2xl border border-white/10 bg-[#131a2c] p-5 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Keluar Akun?</div>
              <button onClick={()=>setShowConfirm(false)} className="p-1 rounded hover:bg-white/5"><X size={18}/></button>
            </div>
            <p className="text-sm text-muted">Anda yakin ingin keluar? Anda bisa masuk lagi kapan saja.</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={()=>setShowConfirm(false)}
                className="flex-1 px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
              >
                Batal
              </button>
              <button
                onClick={()=>{ setShowConfirm(false); onLogout(); }}
                className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white"
              >
                Setuju
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
