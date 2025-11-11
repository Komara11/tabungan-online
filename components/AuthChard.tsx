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
        <div className="min-h-screen flex items-center justify-center p-5 bg-gradient-to-br from-bg to-[#f8d6c2]">
            <div className="w-full max-w-[420px] p-8 rounded-2xl border border-border bg-gradient-to-b from-card/95 to-panel/90 backdrop-blur-2xl shadow-2xl animate-in fade-in-50">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-600 bg-clip-text text-transparent">
                        Dompet Bersama
                    </h1>
                    <p className="text-muted text-sm">Masuk ke akun Anda</p>
                </div>

                <label className="text-sm text-muted">Email</label>
                <input
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setMsg("") }}
                    placeholder="email@contoh.com"
                    type="email"
                    className="mt-1 mb-4 w-full rounded-xl border border-border bg-panel/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30"
                />

                <label className="text-sm text-muted">Password</label>
                <input
                    value={pass}
                    onChange={(e) => { setPass(e.target.value); setMsg("") }}
                    placeholder="••••••••"
                    type="password"
                    className="mt-1 w-full rounded-xl border border-border bg-panel/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30"
                />

                <button
                    onClick={login}
                    disabled={loading}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-600 text-white font-semibold px-4 py-3 shadow-lg hover:-translate-y-[2px] transition disabled:opacity-60 disabled:hover:translate-y-0"
                >
                    <LogIn size={18} /> {loading ? "Memproses..." : "Masuk"}
                </button>

                <div className="h-5 text-center text-rose-500 text-sm mt-2">
                    {msg}
                </div>
                <p className="text-muted text-md text-center">THEHERLY ID</p>
            </div>
        </div>
    )
}
