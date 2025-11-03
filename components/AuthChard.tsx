// src/components/AuthCard.tsx
"use client"
import { useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { LogIn, ShieldCheck, Clock, Sparkles } from "lucide-react"


export default function AuthCard({ onLoggedIn }: { onLoggedIn: () => void }) {
    const [email, setEmail] = useState("")
    const [pass, setPass] = useState("")
    const [msg, setMsg] = useState<string>("")
    const [loading, setLoading] = useState(false)


    const login = async () => {
        if (!email || !pass) { setMsg("Email dan password harus diisi"); return }
        setLoading(true)
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass })
        setLoading(false)
        if (error) setMsg(error.message)
        else { setMsg(""); onLoggedIn() }
    }


    return (
        <div className="min-h-screen flex items-center justify-center p-5 bg-gradient-to-br from-bg to-[#0a0c11]">
            <div className="w-full max-w-[420px] p-8 rounded-2xl border border-white/5 bg-gradient-to-b from-[rgba(18,24,42,.85)] to-[rgba(15,21,36,.7)] backdrop-blur-2xl shadow-2xl animate-in fade-in-50">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-600 bg-clip-text text-transparent">Dompet Bersama</h1>
                    <p className="text-muted text-sm">Masuk ke akun Anda</p>
                </div>
                <label className="text-sm text-muted">Email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@contoh.com" type="email" className="mt-1 mb-4 w-full rounded-xl border border-[#2a2f45]/80 bg-[#0c1324]/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30" />
                <label className="text-sm text-muted">Password</label>
                <input value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" type="password" className="mt-1 w-full rounded-xl border border-[#2a2f45]/80 bg-[#0c1324]/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30" />
                <button onClick={login} disabled={loading} className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-600 text-white font-semibold px-4 py-3 shadow-lg hover:-translate-y-[2px] transition">
                    <LogIn size={18} /> {loading ? "Memproses..." : "Masuk"}
                </button>
                <div className="h-5 text-center text-rose-400 text-sm mt-2">{msg}</div>
                <div className="mt-6 border-t border-white/10 pt-6 space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-white/5"><ShieldCheck size={18} /><span className="helper">Akses data dibatasi dengan Row Level Security</span></div>
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-white/5"><Clock size={18} /><span className="helper">Sesi tersimpan di browser Anda</span></div>
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-white/5"><Sparkles size={18} /><span className="helper">UI modern dengan efek glass & animasi</span></div>
                </div>
            </div>
        </div>
    )
}