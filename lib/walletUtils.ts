// lib/walletUtils.ts

/** Kinds & Status (samakan dengan enum di DB kamu) */
export const KIND_IN = "income" as const;
export const KIND_OUT = "withdraw" as const;

export const ST_PENDING = "pending" as const;
export const ST_SETTLED = "settlement" as const;

// Kandidat nilai 'batal' yang umum dipakai di skema berbeda
export const CANCEL_CANDIDATES = [
  "canceled",   // US
  "cancel",     // singkat
  "cancelled",  // UK
  "rejected",   // sering dipakai untuk ditolak
  "void",       // beberapa skema pakai 'void'
] as const;

export type Kind = typeof KIND_IN | typeof KIND_OUT;
export type Status =
  | typeof ST_PENDING
  | typeof ST_SETTLED
  | (typeof CANCEL_CANDIDATES)[number];

export type Tx = {
  id: string;
  user_id: string;
  wallet_id: string;
  kind: Kind;
  status: Status;
  amount: number;
  note: string | null;
  created_at: string; // ISO
};

/** Helpers */
export const kindOf = (t?: Pick<Tx, "kind"> | null) =>
  String(t?.kind ?? "").trim().toLowerCase();

export const statusOf = (t?: Pick<Tx, "status"> | null) =>
  String(t?.status ?? "").trim().toLowerCase();

export function isCanceled(s?: string) {
  const v = String(s || "").toLowerCase();
  return CANCEL_CANDIDATES.includes(v as any);
}

export const fIDR = (n: number | string | null | undefined) =>
  "Rp " + Number(n || 0).toLocaleString("id-ID");

/** Agregasi 6 bulan terakhir (hanya settlement) */
export function aggregateMonthlyAccurate(txs: Tx[]) {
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

  for (const t of txs || []) {
    if (statusOf(t) !== ST_SETTLED) continue;
    const dt = new Date(t.created_at);
    const idx = buckets.findIndex((b) => b.y === dt.getFullYear() && b.m === dt.getMonth());
    if (idx < 0) continue;
    if (kindOf(t) === KIND_IN) income[idx] += Number(t.amount);
    else if (kindOf(t) === KIND_OUT) withdraw[idx] += Number(t.amount);
  }
  return { labels: buckets.map((b) => b.label), income, withdraw };
}

/** Net per user (settlement saja) */
export function aggregatePerUser(txs: Tx[]) {
  const map: Record<string, { income: number; withdraw: number }> = {};
  for (const t of txs || []) {
    if (statusOf(t) !== ST_SETTLED) continue;
    const uid = t.user_id || "unknown";
    if (!map[uid]) map[uid] = { income: 0, withdraw: 0 };
    if (kindOf(t) === KIND_IN) map[uid].income += Number(t.amount);
    else if (kindOf(t) === KIND_OUT) map[uid].withdraw += Number(t.amount);
  }
  return Object.entries(map)
    .map(([user_id, v]) => ({ user_id, net: v.income - v.withdraw }))
    .sort((a, b) => b.net - a.net);
}
