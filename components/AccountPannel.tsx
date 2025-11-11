// src/components/AccountPanel.tsx
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AvatarInitial from "@/components/AvatarInitial";

export default function AccountPanel({ userId }: { userId: string }) {
  const [fullName, setFullName] = useState<string>("-");
  const [email, setEmail] = useState<string>("-");
  const [role, setRole] = useState<string>("-");

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (alive) setEmail(auth?.user?.email || "-");

      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", userId)
        .maybeSingle();

      if (!alive) return;
      setFullName(prof?.full_name?.trim() || "-");
      setRole(prof?.role === "admin" ? "Admin" : "Member");
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  return (
    <section>
      <h1 className="text-lg md:text-xl font-bold mb-6 text-text">Akun</h1>

      <div className="card bg-card/95 border border-border shadow-glass">
        {/* Header: avatar + nama */}
        <div className="flex items-center gap-4 mb-6">
          {/* Avatar default huruf — seragam */}
          <AvatarInitial
            name={fullName !== "-" ? fullName : email}
            className="w-14 h-14 md:w-16 md:h-16"
          />

          <div className="flex-1 min-w-0">
            <div className="font-bold text-lg truncate text-text">
              {fullName}
            </div>
            <div className="helper truncate">{email}</div>
            <div
              className={`badge mt-2 ${
                role === "Admin" ? "badge-ok" : ""
              }`}
            >
              {role}
            </div>
          </div>
        </div>

        {/* Detail info */}
        <div className="pt-4 border-t border-border">
          <h2 className="text-sm font-medium text-muted mb-4">
            Informasi Akun
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="text-xs font-medium text-muted mb-2">
                Nama Lengkap
              </div>
              <div className="rounded-xl border border-border bg-panel/70 px-3 py-2 text-sm text-text truncate">
                {fullName}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted mb-2">
                Email
              </div>
              <div className="rounded-xl border border-border bg-panel/70 px-3 py-2 text-sm text-text truncate">
                {email}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted mb-2">
                Peran
              </div>
              <div className="rounded-xl border border-border bg-panel/70 px-3 py-2 text-sm text-text truncate">
                {role}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
