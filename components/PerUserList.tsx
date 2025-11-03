"use client"
import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { getProfiles, peekProfile, ProfileLite } from "@/lib/profileChace"
import { fIDR } from "@/lib/walletUtils"

type Row = { user_id: string; net: number }

const FallbackAvatar = ({ name }: { name: string }) => (
  <div className="w-full h-full grid place-items-center bg-[#0e1424] text-[#9aa0ae] text-sm font-medium">
    {name.slice(0,1).toUpperCase()}
  </div>
)

function fallbackName(uid: string) {
  if (!uid) return "User"
  const tail = uid.replace(/-/g,"").slice(-4)
  return `User-${tail}`
}

export default function PerUserList({ rows }: { rows: Row[] }) {
  const [names, setNames] = useState<Record<string, ProfileLite>>({})

  // de-dupe id
  const ids = useMemo(() => {
    const s = new Set<string>()
    rows.forEach(r => { const k = String(r.user_id||"").trim(); if (k) s.add(k) })
    return Array.from(s)
  }, [rows])

  const maxAbs = useMemo(() => Math.max(1, ...rows.map(r => Math.abs(r.net))), [rows])

  // Prefill dari cache supaya render instan
  useEffect(() => {
    const snap: Record<string, ProfileLite> = {}
    ids.forEach(id => { snap[id] = peekProfile(id) || { full_name: null, avatar_url: null } })
    setNames(prev => ({ ...snap, ...prev }))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join("|")])

  // Fetch missing di background; update begitu selesai (tanpa "memuat profil…")
  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!ids.length) return
      const map = await getProfiles(ids)
      if (alive) setNames(map)
    })()
    return () => { alive = false }
  }, [ids])

  if (!rows.length) return <div className="helper">Belum ada transaksi.</div>

  return (
    <div className="grid gap-2">
      {rows.map(r => {
        const p = names[r.user_id]
        const rawName = (p?.full_name ?? "").trim()
        const name = rawName || fallbackName(r.user_id)
        const pct = Math.min(100, Math.round((Math.abs(r.net)/maxAbs)*100))
        const positive = r.net >= 0
        const avatarUrl = p?.avatar_url || ""

        return (
          <div key={r.user_id} className="flex items-center gap-3 p-3 md:p-4 rounded-xl border border-[#232943] bg-gradient-to-b from-[#11182b] to-[#0f1626]">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl overflow-hidden bg-[#0e1424] border border-[#2a2f45] shrink-0">
              {avatarUrl
                ? <Image src={avatarUrl} alt={name} width={48} height={48} className="w-full h-full object-cover" unoptimized />
                : <FallbackAvatar name={name} />
              }
            </div>

            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate text-sm md:text-base">{name}</div>
              {/* <div className="mt-1 h-2 rounded bg-white/10 overflow-hidden">
                <div className={`${positive? "bg-emerald-400" : "bg-rose-400"} h-2`} style={{ width: pct+"%" }} />
              </div> */}
            </div>

            <div className="font-bold text-sm md:text-base">
              {fIDR(r.net)}
            </div>
          </div>
        )
      })}
    </div>
  )
}
