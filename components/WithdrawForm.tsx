// src/components/WithdrawForm.tsx
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function WithdrawForm({
  walletId,
  userId,
  onDone,
}: {
  walletId: string | null;
  userId: string | null;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState<number>(0);
  const [note, setNote] = useState<string>("");
  const [msg, setMsg] = useState<string>("");

  const submit = async () => {
    if (!walletId) return setMsg("Belum ada dompet");
    if (!amount || amount <= 0) return setMsg("Nominal tidak valid");

    const { error } = await supabase.from("transactions").insert({
      wallet_id: walletId,
      user_id: userId,
      kind: "withdraw",
      status: "pending",
      amount,
      note,
    });

    setAmount(0);
    setNote("");
    setMsg(
      error
        ? error.message
        : "Permintaan tarik dibuat. Menunggu konfirmasi admin."
    );
    onDone();
  };

  return (
    <div className="card">
      <div className="helper mb-4">
        Semua pengguna dapat meminta penarikan. <b>Admin</b> akan menyetujui.
      </div>

      <div className="grid md:grid-cols-[180px_1fr_auto] gap-3 items-end">
        <input
          value={(amount ? amount : "") as any}
          onChange={(e) => {
            setAmount(Number(e.target.value || 0));
            setMsg("");
          }}
          placeholder="Nominal (Rp)"
          className="rounded-xl border border-border bg-panel/70 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
        />
        <input
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setMsg("");
          }}
          placeholder="Catatan (opsional)"
          className="rounded-xl border border-border bg-panel/70 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button
          onClick={submit}
          className="rounded-xl bg-gradient-to-r from-primary to-primary-600 text-white px-4 py-3 text-sm font-semibold shadow-sm hover:brightness-105 transition"
        >
          Tarik
        </button>
      </div>

      <div className="mt-3 text-sm helper">{msg}</div>
    </div>
  );
}
