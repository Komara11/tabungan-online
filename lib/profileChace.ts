// lib/profileCache.ts
import { supabase } from "@/lib/supabaseClient"

export type ProfileLite = { full_name: string | null; avatar_url: string | null }
const cache = new Map<string, ProfileLite>()

/** Ambil dari cache; fetch hanya ID yang belum ada. Mengembalikan Map siap pakai. */
export async function getProfiles(ids: string[]) {
  const need: string[] = []
  for (const id of ids) {
    const k = String(id || "").trim()
    if (!k) continue
    if (!cache.has(k)) need.push(k)
  }
  if (need.length) {
    for (let i = 0; i < need.length; i += 50) {
      const slice = need.slice(i, i + 50)
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", slice)
      if (!error && data) {
        for (const p of data) cache.set(p.id, { full_name: p.full_name, avatar_url: p.avatar_url })
      }
    }
  }
  // kembalikan snapshot map
  const out: Record<string, ProfileLite> = {}
  for (const id of ids) {
    const k = String(id || "").trim()
    if (!k) continue
    out[k] = cache.get(k) || { full_name: null, avatar_url: null }
  }
  return out
}

/** Untuk prefill cepat pada UI sebelum fetch */
export function peekProfile(id: string): ProfileLite | undefined {
  return cache.get(String(id || "").trim())
}
