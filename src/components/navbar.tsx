"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { IconSprout } from "./icons";
import { NotificationBell } from "./notification-bell";

export interface SessionState {
  authenticated: boolean;
  name: string | null;
  role: "ADMIN" | "VILLAGE" | "INNOVATOR" | "KEMENTERIAN" | null;
}

const roleLabel = (role: SessionState["role"]) => {
  if (role === "ADMIN") return "Admin";
  if (role === "KEMENTERIAN") return "Kementerian";
  return "Dashboard";
};

export function Navbar({ initial, dbMode }: { initial: SessionState; dbMode: boolean }) {
  const [session, setSession] = useState<SessionState>(initial);
  const pathname = usePathname();

  // Layout tidak di-render ulang saat navigasi klien. Ambil ulang sesi dari
  // server saat rute berubah, jendela mendapat fokus, atau setelah login/logout.
  const load = useCallback(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && typeof j.authenticated === "boolean") {
          setSession({
            authenticated: j.authenticated,
            name: typeof j.name === "string" ? j.name : null,
            role: j.role ?? null,
          });
        }
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  const user = session.authenticated ? session : null;
  const dashboardHref = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/95 backdrop-blur">
      {!dbMode && (
        <p className="demo-banner bg-accent-400 px-4 py-1 text-center text-xs font-semibold text-brand-900">
          Mode demo — tanpa DATABASE_URL data tersimpan sementara (in-memory). Isi MongoDB Atlas untuk persisten.
        </p>
      )}
      <nav className="site-nav mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4" aria-label="Navigasi utama">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-brand-700">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white"><IconSprout className="h-5 w-5" /></span>
          <span className="leading-tight">KMS Desa Digital<small className="brand-sub block text-xs font-medium text-brand-400">Indonesia</small></span>
        </Link>
        <div className="hidden items-center gap-5 text-sm font-medium md:flex">
          <Link href="/innovations" className="hover:text-brand-600">Inovasi</Link>
          <Link href="/villages" className="hover:text-brand-600">Desa</Link>
          <Link href="/innovators" className="hover:text-brand-600">Inovator</Link>
          <Link href="/assessment" className="hover:text-brand-600">Assessment</Link>
        </div>
        <div className="flex shrink-0 items-center gap-1 text-sm sm:gap-2">
          {user ? (
            <>
              {user.name && <span className="hidden max-w-[130px] truncate text-xs text-gray-500 lg:inline" title={user.name}>{user.name}</span>}
              {user.role !== "ADMIN" && <NotificationBell />}
              <Link href={dashboardHref} className="rounded-lg bg-brand-600 px-3 py-2 font-semibold text-white hover:bg-brand-700">
                {roleLabel(user.role)}
              </Link>
              <button
                type="button"
                onClick={() => { void signOut({ callbackUrl: "/" }); }}
                className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-gray-100">Masuk</Link>
              <Link href="/register" className="rounded-lg bg-brand-600 px-3 py-2 font-semibold text-white hover:bg-brand-700">Daftar</Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex gap-4 overflow-x-auto border-t border-brand-50 px-4 py-2 text-sm font-medium md:hidden [&>a]:whitespace-nowrap">
        <Link href="/innovations">Inovasi</Link><Link href="/villages">Desa</Link>
        <Link href="/innovators">Inovator</Link><Link href="/assessment">Assessment</Link>
      </div>
    </header>
  );
}
