"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { LogOut, Tv } from "lucide-react";
import { formatHijri, type HijriCalendar } from "@/lib/hijri";
import { activeHref } from "@/lib/nav";
import { ROLE_LABELS } from "@/lib/permissions";
import { formatClock, formatGregorian } from "@/lib/time";
import { MosqueLogo } from "@/components/MosqueLogo";
import { api } from "./api";
import { useAdminUser } from "./AdminUser";
import { buttonClass } from "./classes";
import { HOME_HREF, menuFor } from "./menu";
import { HexAvatar } from "./ui";

const subscribeSecond = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};

/**
 * Tanggal Masehi, Hijriah, dan jam masjid (WITA) yang diperbarui tiap detik. `masjidNow` = jam server + koreksi
 * Pengaturan saat halaman dibuat; selisihnya dengan jam perangkat dipakai agar jam ini sama dengan layar TV.
 * Kosong saat render server.
 */
function Clock({ calendar, masjidNow }: { calendar: HijriCalendar; masjidNow: number }) {
  const skew = useRef(0);
  useEffect(() => {
    skew.current = masjidNow - Date.now();
  }, [masjidNow]);
  const currentSecond = useCallback(() => Math.floor((Date.now() + skew.current) / 1000), []);
  const second = useSyncExternalStore(subscribeSecond, currentSecond, () => null);
  const ms = second === null ? null : second * 1000;
  return (
    <div className="clock" role="timer" aria-label="Waktu masjid">
      <div className="clock__dates">
        <span>{ms === null ? "\u00a0" : formatGregorian(ms)}</span>
        <span>{ms === null ? "\u00a0" : formatHijri(ms, calendar)}</span>
      </div>
      <div className="clock__time" aria-hidden="true">
        {ms === null ? "--:--:--" : formatClock(ms)}
      </div>
    </div>
  );
}

/** Brand panel: logo masjid (design-new.md §10.3), nama masjid, dan keterangan. */
function Brand({ name, logo, sub }: { name: string; logo: string | null; sub: React.ReactNode }) {
  return (
    <Link href={HOME_HREF} className="brand">
      <MosqueLogo src={logo} className="brand__logo" />
      <span className="brand__text">
        <b className="brand__name">{name}</b>
        <span className="brand__sub">{sub}</span>
      </span>
    </Link>
  );
}

/**
 * Bilah samping krem (design-new.md §11.1). Di layar ≤1024px CSS mengubahnya menjadi header tipis
 * berisi brand saja; menu pindah ke navigasi bawah (AdminNav).
 */
export function AdminSidebar({
  mosqueName,
  mosqueLogo,
  calendar,
  masjidNow,
}: {
  mosqueName: string;
  mosqueLogo: string | null;
  calendar: HijriCalendar;
  /** Jam masjid saat halaman dibuat (jam server + koreksi Pengaturan). */
  masjidNow: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAdminUser();
  const groups = menuFor(user.role);
  const active = activeHref(
    pathname,
    groups.flatMap((g) => g.items.map((i) => i.href)),
    [HOME_HREF],
  );
  const displayName = user.name || user.username;
  const sideRef = useRef<HTMLElement>(null);

  // Di layar pendek bilah samping bisa digulir: pastikan menu aktif terlihat.
  useEffect(() => {
    const side = sideRef.current;
    const link = side?.querySelector<HTMLElement>('.nav [aria-current="page"]');
    if (!side || !link || side.scrollHeight <= side.clientHeight) return;
    const s = side.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    if (l.top < s.top || l.bottom > s.bottom) side.scrollTop += l.top - s.top - (s.height - l.height) / 2;
  }, [active]);

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <aside ref={sideRef} className="side" aria-label="Navigasi panel">
      <Brand
        name={mosqueName}
        logo={mosqueLogo}
        sub={
          <>
            Panel Pengelola TV <span className="tag">{ROLE_LABELS[user.role]}</span>
          </>
        }
      />
      <div className="rule" aria-hidden="true" />
      <Clock calendar={calendar} masjidNow={masjidNow} />

      <nav className="nav" aria-label="Menu panel">
        {groups.map((group, index) => (
          <div key={group.label ?? index} className="contents">
            {group.label && <p className="nav__group">{group.label}</p>}
            {group.items.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="nav__link">
                <Icon className="ic size-5" strokeWidth={1.8} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <a className={`${buttonClass({ block: true })} side__tv`} href="/" target="_blank" rel="noopener">
        <Tv className="ic size-[18px]" strokeWidth={1.8} aria-hidden="true" />
        Buka layar TV
      </a>
      <div className="side__user">
        <HexAvatar name={displayName} photo={null} size="sm" />
        <div className="min-w-0 flex-1">
          <b>{displayName}</b>
          <small>
            {ROLE_LABELS[user.role]} · @{user.username}
          </small>
        </div>
        <button type="button" onClick={logout} aria-label="Keluar" title="Keluar" className={buttonClass({ variant: "quiet", size: "sm", icon: true })}>
          <LogOut className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
