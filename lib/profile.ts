// src/lib/profiles.ts
import { supabase } from "@/lib/supabaseClient"


export async function fetchProfileMap(ids: string[]) {
const map: Record<string, { full_name: string|null; avatar_url: string|null }> = {}
if (!ids.length) return map
// batch agar aman (max 50 sekali query, opsional)
for (let i=0; i<ids.length; i+=50){
const slice = ids.slice(i, i+50)
const { data } = await supabase
.from("profiles")
.select("id, full_name, avatar_url")
.in("id", slice)
for (const p of (data||[])){
map[p.id] = { full_name: p.full_name, avatar_url: p.avatar_url }
}
}
return map
}