"use client";

import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import type { HijriCalendar } from "@/lib/hijri";
import { can, routePermission, type SessionUser } from "@/lib/permissions";
import { EmptyState } from "./ui";

const AdminUserContext = createContext<SessionUser | null>(null);
const MosqueNameContext = createContext("");
const CalendarContext = createContext<HijriCalendar>({ offset: 0, months: [] });
const HiddenDaysContext = createContext<readonly string[]>([]);

export function AdminUserProvider({
  user,
  mosqueName,
  calendar,
  hiddenDays,
  children,
}: {
  user: SessionUser;
  mosqueName: string;
  calendar: HijriCalendar;
  /** Hari besar Islam yang disembunyikan dari layar (Konten › Hari besar Islam). */
  hiddenDays: readonly string[];
  children: ReactNode;
}) {
  return (
    <AdminUserContext.Provider value={user}>
      <MosqueNameContext.Provider value={mosqueName}>
        <CalendarContext.Provider value={calendar}>
          <HiddenDaysContext.Provider value={hiddenDays}>{children}</HiddenDaysContext.Provider>
        </CalendarContext.Provider>
      </MosqueNameContext.Provider>
    </AdminUserContext.Provider>
  );
}

/** Nama masjid dari Pengaturan (saat halaman panel dimuat), untuk teks yang dibagikan. */
export const useMosqueName = () => useContext(MosqueNameContext);

/** Kalender Hijriah masjid (koreksi dan awal bulan dari Pengaturan). */
export const usePanelCalendar = () => useContext(CalendarContext);

/** Hari besar Islam yang tidak tampil di layar. */
export const usePanelHiddenDays = () => useContext(HiddenDaysContext);

export function useAdminUser(): SessionUser {
  const user = useContext(AdminUserContext);
  if (!user) throw new Error("useAdminUser harus dipakai di dalam AdminUserProvider");
  return user;
}

/** Sembunyikan halaman yang tidak sesuai peran; batas aksesnya tetap dijaga API. */
export function RoleGate({ children }: { children: ReactNode }) {
  const user = useAdminUser();
  const pathname = usePathname();
  const permission = routePermission(pathname);
  if (!permission || can(user.role, permission)) return children;
  return (
    <div className="pt-10">
      <EmptyState className="mx-auto max-w-lg border-gold-light/35 text-on-navy">
        <ShieldAlert className="mx-auto mb-3 size-8 text-gold-light" strokeWidth={1.8} aria-hidden="true" />
        <h1 className="font-display text-xl font-semibold text-white">Tidak punya akses</h1>
        Halaman ini tidak tersedia untuk peran akun Anda.
        <Link href="/admin" className="mt-4 block font-bold text-gold-light">
          Kembali ke beranda
        </Link>
      </EmptyState>
    </div>
  );
}
