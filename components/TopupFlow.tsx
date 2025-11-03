// src/components/TopupFlow.tsx
"use client"
import { useState } from "react"
import Image from "next/image"
import { supabase } from "@/lib/supabaseClient"
import { fIDR } from "@/lib/walletUtils"
import { ArrowRight, ArrowLeft, Check } from "lucide-react"


export default function TopupFlow({ walletId, userId, onDone }: { walletId: string | null; userId: string | null; onDone: () => void }) {
    const [amount, setAmount] = useState<number>(0)
    const [note, setNote] = useState("")
    const [step, setStep] = useState<1 | 2>(1)
    const [msg, setMsg] = useState<string>("")


    const setNom = (n: number) => { setAmount(n) }


    const confirm = async () => {
        if (!walletId || !userId) return setMsg("Belum ada dompet")
        if (!amount || amount <= 0) return setMsg("Nominal tidak valid")
        const { error } = await supabase.from("transactions").insert({ wallet_id: walletId, user_id: userId, kind: "income", status: "pending", amount, note })
        if (error) setMsg(error.message)
        else { setMsg("Topup berhasil dibuat! Menunggu konfirmasi admin."); setAmount(0); setNote(""); setStep(1); onDone() }
    }


    return (
        <div className="card">
            <div className="flex justify-center gap-2 mb-4">
                <div className={`w-2 h-2 rounded-full ${step === 1 ? "bg-primary" : "bg-white/20"}`} />
                <div className={`w-2 h-2 rounded-full ${step === 2 ? "bg-primary" : "bg-white/20"}`} />
            </div>


            {step === 1 && (
                <div>
                    <label className="text-sm text-muted">Pilih atau Masukkan Nominal</label>
                    <div className="grid grid-cols-3 gap-2 my-3">
                        {[10000, 25000, 50000, 100000, 200000, 500000].map((n) => (
                            <button key={n} onClick={() => setNom(n)} className={`rounded-xl p-3 border transition ${amount === n ? "bg-primary/20 border-primary/60" : "bg-[#0c1324]/70 border-[#2a2f45]/50 hover:border-primary/50"}`}>{fIDR(n)}</button>
                        ))}
                    </div>
                    <input type="number" value={amount ? amount : "" as any} onChange={(e) => setAmount(Number(e.target.value || 0))} placeholder="Atau masukkan nominal lainnya" className="w-full rounded-xl border border-[#2a2f45]/80 bg-[#0c1324]/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30" />
                    <div className="mt-4">
                        <label className="text-sm text-muted">Catatan (opsional)</label>
                        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: Topup bulanan" className="mt-1 w-full rounded-xl border border-[#2a2f45]/80 bg-[#0c1324]/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30" />
                    </div>
                    <button onClick={() => { if (!amount) { setMsg("Pilih nominal dulu"); return } setStep(2) }} className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-600 text-white font-semibold px-4 py-3"><ArrowRight size={18} /> Lanjut ke Pembayaran</button>
                </div>
            )}


            {step === 2 && (
                <div>
                    <div className="text-center">
                        <div className="text-lg font-semibold mb-3">Scan QRIS untuk Pembayaran</div>
                        <Image src="/qris.jpeg" alt="QRIS" width={280} height={280} className="mx-auto rounded-2xl border-2 border-white/10" />
                        <div className="mt-4 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm">
                            <div className="font-semibold mb-1">Cara Pembayaran:</div>
                            <ol className="text-left list-decimal ml-4 space-y-1">
                                <li>Buka aplikasi e-wallet atau mobile banking Anda</li>
                                <li>Pilih fitur scan QRIS</li>
                                <li>Arahkan kamera ke QR code di atas</li>
                                <li>Konfirmasi pembayaran sesuai nominal</li>
                                <li>Tunggu konfirmasi dari admin</li>
                            </ol>
                        </div>
                    </div>
                    <div className="mt-4 p-4 rounded-xl bg-[#0c1324]/50">
                        <div className="flex items-center justify-between mb-1"><span className="helper">Nominal Topup:</span><span className="font-semibold">{fIDR(amount)}</span></div>
                        <div className="flex items-center justify-between"><span className="helper">Catatan:</span><span className="font-semibold">{note || "-"}</span></div>
                    </div>
                    <div className="flex gap-2 mt-4">
                        <button onClick={() => setStep(1)} className="flex-1 rounded-xl border border-border px-4 py-3 inline-flex items-center justify-center gap-2"><ArrowLeft size={18} /> Kembali</button>
                        <button onClick={confirm} className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-600 text-white px-4 py-3 inline-flex items-center justify-center gap-2"><Check size={18} /> Konfirmasi Topup</button>
                    </div>
                </div>
            )}


            <div className="mt-3 text-center text-sm">{msg}</div>
        </div>
    )
}