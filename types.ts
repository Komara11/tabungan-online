// src/types.ts
export type Profile = { id: string; full_name: string | null; avatar_url: string | null; role: "admin" | "member" | null }
export type Transaction = { id: string; wallet_id: string; user_id: string; kind: "income" | "withdraw"; status: "pending" | "settlement" | "cancel"; amount: number; note: string | null; created_at: string }