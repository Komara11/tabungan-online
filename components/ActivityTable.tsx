"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  Tx,
  KIND_IN,
  KIND_OUT,
  ST_PENDING,
  ST_SETTLED,
  CANCEL_CANDIDATES,
  fIDR,
} from "@/lib/walletUtils";
import { getProfiles, type ProfileLite } from "@/lib/profileChace"; // ← fix import

type Props = { walletId: string | null; isAdmin: boolean; onRefresh: () => void };
type RowWithProfile = Tx & { profile?: { full_name: string | null } };

export default function ActivityTable({ walletId, isAdmin, onRefresh }: Props) {
  const [rows, setRows] = useState<RowWithProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [prof, setProf] = useState<Record<string, ProfileLite>>({});

  const ids = useMemo(
    () => Array.from(new Set(rows.map((r) => String(r.user_id || "").trim()).filter(Boolean))),
    [rows]
  );

  const load = async () => {
    if (!walletId) return;
    setLoading(true);

    // 1) Coba join eksplisit (sesuaikan nama FK kalau beda)
    let dataJoined: RowWithProfile[] | null = null;
    {
      const { data, error } = await supabase
        .from("transactions")
        .select(
          `id,user_id,wallet_id,kind,status,amount,note,created_at,
           profile:profiles!transactions_user_id_fkey(full_name)`
        )
        .eq("wallet_id", walletId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (!error && data) dataJoined = data as any;
    }

    // 2) Fallback join implisit (butuh FK)
    if (!dataJoined) {
      const { data } = await supabase
        .from("transactions")
        .select(
          `id,user_id,wallet_id,kind,status,amount,note,created_at,
           profiles(full_name)`
        )
        .eq("wallet_id", walletId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (data) {
        dataJoined = (data as any).map((d: any) => ({
          ...d,
          profile: d.profiles ? { full_name: d.profiles.full_name } : undefined,
        }));
      }
    }

    // 3) Tanpa join → nama di-cache/fallback
    if (!dataJoined) {
      const { data } = await supabase
        .from("transactions")
        .select("id,user_id,wallet_id,kind,status,amount,note,created_at")
        .eq("wallet_id", walletId)
        .order("created_at", { ascending: false })
        .limit(200);
      dataJoined = (data || []) as any;
    }

    setRows(dataJoined || []);
    setLoading(false);

    // Prefetch nama untuk id yang tampil (cache global)
    if (dataJoined?.length) {
      const map = await getProfiles(Array.from(new Set(dataJoined.map((r) => r.user_id))));
      setProf(map);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletId]);

  const confirm = async (t: Tx) => {
    if (!walletId) return;
    // hitung saldo settlement
    const { data: settled } = await supabase
      .from("transactions")
      .select("kind,amount,status")
      .eq("wallet_id", walletId)
      .eq("status", ST_SETTLED);

    let incNow = 0,
      wdNow = 0;
    for (const x of settled || []) {
      if (String(x.kind) === KIND_IN) incNow += Number(x.amount);
      else if (String(x.kind) === KIND_OUT) wdNow += Number(x.amount);
    }
    const currentEffectiveBalance = incNow - wdNow;
    if (t.kind === KIND_OUT && Number(t.amount) > currentEffectiveBalance) {
      alert("Saldo tidak cukup untuk menyelesaikan penarikan ini.");
      return;
    }

    const { error } = await supabase
      .from("transactions")
      .update({ status: ST_SETTLED })
      .eq("id", t.id);

    if (error) alert(error.message);
    else {
      await load();
      onRefresh?.();
    }
  };

  /** Coba beberapa kandidat status 'batal' sampai ada yang diterima DB */
  const cancelAny = async (t: Tx) => {
    let lastErr: any = null;
    for (const candidate of CANCEL_CANDIDATES) {
      const { error } = await supabase
        .from("transactions")
        .update({ status: candidate })
        .eq("id", t.id);
      if (!error) {
        await load();
        onRefresh?.();
        return;
      }
      lastErr = error;
    }
    alert(
      (lastErr?.message || "Gagal mengubah status") +
        '\n\nHint: enum "transaction_status" tidak memiliki salah satu dari: ' +
        CANCEL_CANDIDATES.join(", ") +
        '\nCek:\nSELECT unnest(enum_range(NULL::transaction_status));'
    );
  };

  const nameOf = (r: RowWithProfile) => {
    const joined = r.profile?.full_name?.trim();
    if (joined) return joined;
    const cached = prof[r.user_id]?.full_name?.trim();
    if (cached) return cached;
    // fallback manusiawi (jangan tampilkan UUID mentah)
    const tail = r.user_id?.replace(/-/g, "").slice(-4) || "user";
    return `User-${tail}`;
  };

  if (!walletId)
    return <div className="helper">Dompet belum dibuat / walletId kosong.</div>;

  return (
    <div className="w-full">
      {/* Cards untuk mobile & tablet */}
      <div className="lg:hidden grid gap-2">
        {loading && <div className="helper">Memuat…</div>}
        {!loading && rows.length === 0 && (
          <div className="helper">Belum ada transaksi.</div>
        )}
        {rows.map((t) => (
          <div
            key={t.id}
            className="bg-gradient-to-b from-[#12182a] to-[#0f1524fa] border border-[#23283a] rounded-xl p-3"
          >
            <div className="flex justify-between">
              <div className="text-sm font-semibold">{nameOf(t)}</div>
              <div className="text-xs text-muted">
                {new Date(t.created_at).toLocaleString("id-ID")}
              </div>
            </div>
            <div className="mt-1 text-sm">
              <span className="mr-2 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                {t.kind}
              </span>
              {t.note ? <span className="text-muted"> {t.note}</span> : null}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div
                className={`font-bold ${
                  t.kind === KIND_IN ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {t.kind === KIND_IN ? "+" : "-"}
                {fIDR(t.amount)}
              </div>
              <span
                className={`px-2 py-1 rounded-lg text-xs border ${
                  t.status === ST_SETTLED
                    ? "badge-ok"
                    : t.status === ST_PENDING
                    ? "badge-pending"
                    : "badge-cancel"
                }`}
              >
                {t.status}
              </span>
            </div>

            {isAdmin && t.status === ST_PENDING && (
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => confirm(t)}
                  className="flex-1 px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
                >
                  Konfirmasi
                </button>
                <button
                  onClick={() => cancelAny(t)}
                  className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tabel untuk desktop lebar */}
      <div className="hidden lg:block">
        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="text-left text-sm text-muted">
              <th className="py-2 border-b border-[#232940] w-[16rem]">
                Waktu
              </th>
              <th className="py-2 border-b border-[#232940] w-[18rem]">
                Jenis
              </th>
              <th className="py-2 border-b border-[#232940] w-[10rem]">
                Nominal
              </th>
              <th className="py-2 border-b border-[#232940]">Catatan</th>
              <th className="py-2 border-b border-[#232940] w-[10rem]">
                Status
              </th>
              <th className="py-2 border-b border-[#232940] w-[12rem]">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="py-3 text-sm helper">
                  Memuat…
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-sm helper">
                  Belum ada transaksi.
                </td>
              </tr>
            )}
            {rows.map((t) => (
              <tr key={t.id} className="text-sm align-top">
                <td className="py-2 border-b border-[#232940] whitespace-nowrap">
                  {new Date(t.created_at).toLocaleString("id-ID")}
                </td>
                <td className="py-2 border-b border-[#232940] whitespace-nowrap">
                  {t.kind}{" "}
                  <span className="ml-2 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                    {nameOf(t)}
                  </span>
                </td>
                <td className="py-2 border-b border-[#232940] whitespace-nowrap">
                  {fIDR(t.amount)}
                </td>
                <td className="py-2 border-b border-[#232940] break-words">
                  {t.note || ""}
                </td>
                <td className="py-2 border-b border-[#232940] whitespace-nowrap">
                  <span
                    className={`px-2 py-1 rounded-lg text-xs border ${
                      t.status === ST_SETTLED
                        ? "badge-ok"
                        : t.status === ST_PENDING
                        ? "badge-pending"
                        : "badge-cancel"
                    }`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="py-2 border-b border-[#232940]">
                  {isAdmin && t.status === ST_PENDING ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => confirm(t)}
                        className="px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
                      >
                        Konfirmasi
                      </button>
                      <button
                        onClick={() => cancelAny(t)}
                        className="px-3 py-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <span className="helper">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
