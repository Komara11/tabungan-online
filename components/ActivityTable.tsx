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
import { getProfiles, type ProfileLite } from "@/lib/profileChace";

type Props = { walletId: string | null; isAdmin: boolean; onRefresh: () => void };
type RowWithProfile = Tx & { profile?: { full_name: string | null } };

export default function ActivityTable({ walletId, isAdmin, onRefresh }: Props) {
  const [rows, setRows] = useState<RowWithProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [prof, setProf] = useState<Record<string, ProfileLite>>({});

  const ids = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .map((r) => String(r.user_id || "").trim())
            .filter(Boolean)
        )
      ),
    [rows]
  );

  const load = async () => {
    if (!walletId) return;
    setLoading(true);

    // 1) Join eksplisit ke profiles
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

    // 2) Fallback join implisit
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

    if (dataJoined?.length) {
      const map = await getProfiles(
        Array.from(new Set(dataJoined.map((r) => r.user_id)))
      );
      setProf(map);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletId]);

  const confirm = async (t: Tx) => {
    if (!walletId) return;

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
    const tail = r.user_id?.replace(/-/g, "").slice(-4) || "user";
    return `User-${tail}`;
  };

  if (!walletId)
    return <div className="helper">Dompet belum dibuat / walletId kosong.</div>;

  return (
    <div className="w-full space-y-4">
      {/* MOBILE + TABLET: kartu */}
      <div className="lg:hidden grid gap-3">
        {loading && <div className="helper">Memuat…</div>}
        {!loading && rows.length === 0 && (
          <div className="helper">Belum ada transaksi.</div>
        )}

        {rows.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-border bg-card/95 shadow-sm p-3 md:p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-text">
                  {nameOf(t)}
                </div>
                {t.note && (
                  <div className="mt-1 text-xs md:text-sm text-muted break-words">
                    {t.note}
                  </div>
                )}
              </div>
              <div className="text-right space-y-1">
                <div className="text-[11px] md:text-xs text-muted whitespace-nowrap">
                  {new Date(t.created_at).toLocaleString("id-ID")}
                </div>
                <div
                  className={`font-bold text-sm md:text-base ${
                    t.kind === KIND_IN ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {t.kind === KIND_IN ? "+" : "-"}
                  {fIDR(t.amount)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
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

              {isAdmin && t.status === ST_PENDING && (
                <div className="flex gap-2">
                  <button
                    onClick={() => confirm(t)}
                    className="px-3 py-1.5 rounded-xl border border-border bg-primary/5 text-xs md:text-sm hover:bg-primary/10 transition"
                  >
                    Konfirmasi
                  </button>
                  <button
                    onClick={() => cancelAny(t)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white text-xs md:text-sm"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* DESKTOP: tabel */}
      <div className="hidden lg:block overflow-x-auto rounded-2xl border border-border bg-card/80 shadow-sm">
        <table className="w-full border-collapse min-w-[840px]">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-3 px-4 border-b border-border w-[16rem]">
                Waktu
              </th>
              <th className="py-3 px-4 border-b border-border w-[18rem]">
                Jenis & Pengguna
              </th>
              <th className="py-3 px-4 border-b border-border w-[10rem]">
                Nominal
              </th>
              <th className="py-3 px-4 border-b border-border">
                Catatan
              </th>
              <th className="py-3 px-4 border-b border-border w-[10rem]">
                Status
              </th>
              <th className="py-3 px-4 border-b border-border w-[14rem]">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="py-4 px-4 text-sm helper">
                  Memuat…
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 px-4 text-sm helper">
                  Belum ada transaksi.
                </td>
              </tr>
            )}

            {rows.map((t) => (
              <tr key={t.id} className="text-sm align-top">
                <td className="py-3 px-4 border-b border-border whitespace-nowrap">
                  {new Date(t.created_at).toLocaleString("id-ID")}
                </td>
                <td className="py-3 px-4 border-b border-border whitespace-nowrap">
                  <div className="flex flex-col gap-1">
                    <span>
                      {t.kind === KIND_IN ? "Pemasukan" : "Pengeluaran"}
                    </span>
                    <span className="inline-flex w-fit px-2 py-0.5 rounded-full bg-primary/10 text-primary-600 border border-border/60 text-xs">
                      {nameOf(t)}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 border-b border-border whitespace-nowrap">
                  {fIDR(t.amount)}
                </td>
                <td className="py-3 px-4 border-b border-border break-words">
                  {t.note || "—"}
                </td>
                <td className="py-3 px-4 border-b border-border whitespace-nowrap">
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
                <td className="py-3 px-4 border-b border-border">
                  {isAdmin && t.status === ST_PENDING ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => confirm(t)}
                        className="px-3 py-2 rounded-xl border border-border bg-primary/5 hover:bg-primary/10 transition text-xs"
                      >
                        Konfirmasi
                      </button>
                      <button
                        onClick={() => cancelAny(t)}
                        className="px-3 py-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-400 text-white text-xs"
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
