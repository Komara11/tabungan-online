// src/components/Dashboard.tsx
"use client"
import { useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { aggregateMonthlyAccurate, aggregatePerUser, fIDR, KIND_IN, KIND_OUT, ST_PENDING, ST_SETTLED } from "@/lib/walletUtils"
import { Line } from "react-chartjs-2"
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Legend, Tooltip } from "chart.js"
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Legend, Tooltip)
import PerUserList from "./PerUserList"


type Tx = {
    id: string; user_id: string; wallet_id: string; kind: "income" | "withdraw"; status: "pending" | "settlement" | "cancel"; amount: number; note: string | null; created_at: string
}

export default function Dashboard({ walletId }: { walletId: string | null }) {
    const [txs, setTxs] = useState<Tx[]>([])
    const [loading, setLoading] = useState(false)


    useEffect(() => {
        if (!walletId) return; let sub: any
        (async () => {
            setLoading(true)
            const { data } = await supabase.from("transactions").select("id,user_id,wallet_id,kind,status,amount,note,created_at").eq("wallet_id", walletId)
            setTxs(data || [])
            setLoading(false)
            sub = supabase.channel("realtime-wallet-" + walletId)
                .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `wallet_id=eq.${walletId}` }, async () => {
                    const { data } = await supabase.from("transactions").select("id,user_id,wallet_id,kind,status,amount,note,created_at").eq("wallet_id", walletId)
                    setTxs(data || [])
                })
                .subscribe()
        })()
        return () => { sub?.unsubscribe?.() }
    }, [walletId])

    const { inc, wd, balance, pendingIncome } = useMemo(() => {
        let inc = 0, wd = 0, pendingIncome = 0
        for (const t of txs) {
            if (t.status === ST_SETTLED) { if (t.kind === KIND_IN) inc += t.amount; else if (t.kind === KIND_OUT) wd += t.amount }
            if (t.kind === KIND_IN && t.status === ST_PENDING) pendingIncome += t.amount
        }
        return { inc, wd, balance: inc - wd, pendingIncome }
    }, [txs])


    const series = useMemo(() => aggregateMonthlyAccurate(txs as any), [txs])
    const perUser = useMemo(() => aggregatePerUser(txs as any), [txs])

    return (
        <div className="space-y-6">
            {/* KPI */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                <div className="card kpi mobile-card-gap">
                    <div className="text-xs text-muted">Saldo Keseluruhan</div>
                    <div className="mt-1 text-2xl md:text-3xl font-extrabold">{loading ? "…" : fIDR(balance)}</div>
                    <div className="helper">Saldo tersedia saat ini</div>
                </div>
                <div className="card kpi mobile-card-gap">
                    <div className="text-xs text-muted">Total Pemasukan</div>
                    <div className="mt-1 text-2xl md:text-3xl font-extrabold">{loading ? "…" : fIDR(inc)}</div>
                    <div className="helper">Saldo yang masuk saat ini</div>
                </div>
                <div className="card kpi mobile-card-gap">
                    <div className="text-xs text-muted">Total Pengeluaran</div>
                    <div className="mt-1 text-2xl md:text-3xl font-extrabold">{loading ? "…" : fIDR(wd)}</div>
                    <div className="helper">Saldo yang keluar saat ini</div>
                </div>
            </div>
            {/* Area Grafik (full width) */}
            <div className="card mobile-card-gap">
                <div className="flex items-center justify-between mb-3">
                    <div className="text-xs text-muted">Grafik Tren 6 Bulan</div>
                    <span className="text-xs rounded-lg bg-[#1c2235] border border-[#2b3350] px-2 py-1">Auto</span>
                </div>
                <div className="h-[240px] md:h-[360px] lg:h-[420px]">
                    <Line
                        data={{
                            labels: series.labels,
                            datasets: [
                                {
                                    label: "Pemasukan",
                                    data: series.income,
                                    borderWidth: 3,
                                    borderColor: "rgba(52, 211, 153, 1)",
                                    backgroundColor: "rgba(52, 211, 153, 0.15)",
                                    pointRadius: 0,
                                    tension: 0.35,
                                    fill: true,
                                },
                                {
                                    label: "Pengeluaran",
                                    data: series.withdraw,
                                    borderWidth: 3,
                                    borderColor: "rgba(248, 113, 113, 1)",
                                    backgroundColor: "rgba(248, 113, 113, 0.15)",
                                    pointRadius: 0,
                                    tension: 0.35,
                                    fill: true,
                                },
                            ],
                        }}
                        options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: "#cfd3e1" } } }, scales: { x: { ticks: { color: "#cfd3e1" }, grid: { color: "rgba(255,255,255,.08)" } }, y: { ticks: { color: "#cfd3e1" }, grid: { color: "rgba(255,255,255,.08)" } } } }}
                    />
                </div>
            </div>
            {/* Saldo per Orang (selalu di bawah grafik) */}
            <div className="card mobile-card-gap">
                <div className="flex items-center justify-between mb-3">
                    <div className="text-xs text-muted">Saldo per Orang</div>
                </div>
                <PerUserList rows={perUser} />
            </div>
        </div>
    )
}