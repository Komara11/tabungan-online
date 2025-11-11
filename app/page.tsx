"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import AuthCard from "@/components/AuthChard";
import Dashboard from "@/components/Dashboard";
import AccountPanel from "@/components/AccountPannel";
import TopupFlow from "@/components/TopupFlow";
import WithdrawForm from "@/components/WithdrawForm";
import LoaderOverlay from "@/components/LoaderOverlay";

const ActivityTable = dynamic(() => import("@/components/ActivityTable"), { ssr: false });

export default function Page() {
  const [userId, setUserId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [view, setView] = useState<string>("dashboard");
  const [drawer, setDrawer] = useState(false);
  const [booting, setBooting] = useState(true); // anti-flicker login

  const boot = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setUserId(null);
        return;
      }
      setUserId(user.id);

      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, role")
        .eq("id", user.id)
        .maybeSingle();

      setIsAdmin(prof?.role === "admin");

      const { data: wallet } = await supabase
        .from("wallets")
        .select("id")
        .limit(1)
        .maybeSingle();

      setWalletId(wallet?.id || null);
    } finally {
      setBooting(false);
    }
  };

  useEffect(() => {
    boot();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setUserId(null);
    setWalletId(null);
    setIsAdmin(false);
  };

  // ===== BOOTING SCREEN (anti-flicker) =====
  if (booting)
    return (
      <div className="min-h-screen grid place-items-center bg-bg">
        <LoaderOverlay show />
      </div>
    );

  // ===== BELUM LOGIN =====
  if (!userId) return <AuthCard onLoggedIn={boot} />;

  // ===== MAIN APP =====
  return (
    <div className="min-h-screen bg-bg md:grid md:grid-cols-[280px_1fr]">
      {/* Topbar (mobile) */}
      <Topbar onMenu={() => setDrawer(true)} />

      {/* Sidebar desktop */}
      <Sidebar
        view={view}
        setView={(v) => {
          setView(v);
          setDrawer(false);
        }}
        onLogout={logout}
      />

      {/* Sidebar mobile (drawer) */}
      {drawer && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
            onClick={() => setDrawer(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 z-50 md:hidden transition-transform duration-300 will-change-transform">
            <Sidebar
              mobile
              view={view}
              setView={(v) => {
                setView(v);
                setDrawer(false);
              }}
              onLogout={logout}
            />
          </aside>
        </>
      )}

      {/* Main content */}
      <main className="max-w-[1180px] w-full mx-auto p-6 md:p-10">
        {view === "dashboard" && <Dashboard walletId={walletId} />}
        {view === "akun" && <AccountPanel userId={userId} />}
        {view === "topup" && (
          <TopupFlow walletId={walletId} userId={userId} onDone={() => {}} />
        )}
        {view === "tarik" && (
          <WithdrawForm walletId={walletId} userId={userId} onDone={() => {}} />
        )}
        {view === "activity" && (
          <ActivityTable walletId={walletId} isAdmin={isAdmin} onRefresh={() => {}} />
        )}
      </main>
    </div>
  );
}
