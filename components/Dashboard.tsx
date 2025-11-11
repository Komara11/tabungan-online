// components/Dashboard.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  aggregatePerUser,
  fIDR,
  KIND_IN,
  KIND_OUT,
  ST_PENDING,
  ST_SETTLED,
} from "@/lib/walletUtils";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Legend,
  Tooltip,
  Filler,
} from "chart.js";
import PerUserList from "./PerUserList";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Legend, Tooltip, Filler);

type Tx = {
  id: string;
  user_id: string;
  wallet_id: string;
  kind: "income" | "withdraw";
  status: "pending" | "settlement" | "cancel";
  amount: number;
  note: string | null;
  created_at: string;
};

/** Aggregator khusus untuk chart:
 * - range 6 bulan terakhir
 * - hitung IN & OUT untuk semua status kecuali "cancel"
 *   (jadi pending pengeluaran juga muncul di grafik)
 */
function buildChartSeries(txs: Tx[]) {
  const now = new Date();

  const buckets: { y: number; m: number; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      y: d.getFullYear(),
      m: d.getMonth(),
      label: d.toLocaleString("id-ID", { month: "short" }),
    });
  }

  const income = new Array(buckets.length).fill(0);
  const withdraw = new Array(buckets.length).fill(0);

  for (const t of txs) {
    if (t.status === "cancel") continue; // cancel nggak usah masuk chart

    const dt = new Date(t.created_at);
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const idx = buckets.findIndex((b) => b.y === y && b.m === m);
    if (idx === -1) continue;

    if (t.kind === KIND_IN) income[idx] += Number(t.amount);
    else if (t.kind === KIND_OUT) withdraw[idx] += Number(t.amount);
  }

  return {
    labels: buckets.map((b) => b.label),
    income,
    withdraw,
  };
}

export default function Dashboard({ walletId }: { walletId: string | null }) {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!walletId) return;
    let sub: any;

    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("transactions")
        .select("id,user_id,wallet_id,kind,status,amount,note,created_at")
        .eq("wallet_id", walletId);
      setTxs(data || []);
      setLoading(false);

      sub = supabase
        .channel("realtime-wallet-" + walletId)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "transactions", filter: `wallet_id=eq.${walletId}` },
          async () => {
            const { data } = await supabase
              .from("transactions")
              .select("id,user_id,wallet_id,kind,status,amount,note,created_at")
              .eq("wallet_id", walletId);
            setTxs(data || []);
          }
        )
        .subscribe();
    })();

    return () => {
      sub?.unsubscribe?.();
    };
  }, [walletId]);

  // KPI pakai settlement saja (ini tetap)
  const { inc, wd, balance, pendingIncome } = useMemo(() => {
    let inc = 0,
      wd = 0,
      pendingIncome = 0;
    for (const t of txs) {
      if (t.status === ST_SETTLED) {
        if (t.kind === KIND_IN) inc += t.amount;
        else if (t.kind === KIND_OUT) wd += t.amount;
      }
      if (t.kind === KIND_IN && t.status === ST_PENDING) pendingIncome += t.amount;
    }
    return { inc, wd, balance: inc - wd, pendingIncome };
  }, [txs]);

  // Chart pakai aggregator baru
  const series = useMemo(() => buildChartSeries(txs), [txs]);
  const perUser = useMemo(() => aggregatePerUser(txs as any), [txs]);

  return (
    <div className="space-y-6">
      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
        <div className="card kpi mobile-card-gap">
          <div className="text-xs text-muted">Saldo Keseluruhan</div>
          <div className="mt-1 text-2xl md:text-3xl font-extrabold">
            {loading ? "…" : fIDR(balance)}
          </div>
          <div className="helper">
            Saldo tersedia saat ini{" "}
            {/* {pendingIncome > 0 && (
              <span className="ml-1 text-xs bg-amber-500/10 text-amber-700 px-2 py-0.5 rounded-lg border border-amber-500/30">
                +{fIDR(pendingIncome)} pending
              </span>
            )} */}
          </div>
        </div>
        <div className="card kpi mobile-card-gap">
          <div className="text-xs text-muted">Total Pemasukan</div>
          <div className="mt-1 text-2xl md:text-3xl font-extrabold">
            {loading ? "…" : fIDR(inc)}
          </div>
          <div className="helper">Saldo yang masuk</div>
        </div>
        <div className="card kpi mobile-card-gap">
          <div className="text-xs text-muted">Total Pengeluaran</div>
          <div className="mt-1 text-2xl md:text-3xl font-extrabold">
            {loading ? "…" : fIDR(wd)}
          </div>
          <div className="helper">Saldo yang keluar</div>
        </div>
      </div>

      {/* Area Grafik (full width) */}
      <div className="card mobile-card-gap">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs text-muted">Grafik Tren 6 Bulan</div>
          <span className="text-xs rounded-lg bg-primary/10 text-primary-600 border border-border px-2 py-1">
            Auto
          </span>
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
                  borderColor: "rgba(34, 197, 94, 1)", // green-500
                  backgroundColor: "rgba(34, 197, 94, 0.15)",
                  pointRadius: 0,
                  tension: 0.35,
                  fill: true,
                  spanGaps: true,
                },
                {
                  label: "Pengeluaran",
                  data: series.withdraw,
                  borderWidth: 3,
                  borderColor: "rgba(239, 68, 68, 1)", // red-500
                  backgroundColor: "rgba(239, 68, 68, 0.12)",
                  pointRadius: 0,
                  tension: 0.35,
                  fill: true,
                  spanGaps: true,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  labels: {
                    color: "#3f2520",
                    font: { size: 12 },
                  },
                },
                tooltip: {
                  callbacks: {
                    label: (ctx) => {
                      const label = ctx.dataset.label || "";
                      const value = ctx.parsed.y || 0;
                      return `${label}: ${fIDR(value)}`;
                    },
                  },
                },
              },
              scales: {
                x: {
                  ticks: {
                    color: "#3f2520",
                    font: { size: 11 },
                  },
                  grid: {
                    color: "rgba(228, 200, 186, 0.7)",
                  },
                },
                y: {
                  ticks: {
                    color: "#3f2520",
                    font: { size: 11 },
                  },
                  grid: {
                    color: "rgba(228, 200, 186, 0.6)",
                  },
                },
              },
            }}
          />
        </div>
      </div>

      {/* Saldo per Orang */}
      <div className="card mobile-card-gap">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs text-muted">Saldo per Orang</div>
        </div>
        <PerUserList rows={perUser} />
      </div>
    </div>
  );
}
