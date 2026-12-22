import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowUp, BellRing, BookOpen, Images, Megaphone, UsersRound, Wallet } from "lucide-react";
import { AutoRefresh } from "@/components/admin/dashboard/AutoRefresh";
import { Stat } from "@/components/admin/dashboard/Panel";
import { NextPrayerChip, PrayerTodayCard } from "@/components/admin/dashboard/PrayerCard";
import { ScreensCard } from "@/components/admin/dashboard/ScreensCard";
import {
  ActivityPanel,
  AgendaPanel,
  AnnouncementsPanel,
  CashFlowPanel,
  CategoriesPanel,
  ContentCountsPanel,
  IslamicDaysPanel,
  RecentTransactionsPanel,
  ZiswafPanel,
} from "@/components/admin/dashboard/sections";
import { buttonClass } from "@/components/admin/classes";
import { canOpen } from "@/components/admin/menu";
import { PageHeader } from "@/components/admin/ui";
import { currentUser } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import { can } from "@/lib/permissions";
import { rupiah } from "@/lib/time";

const SHORTCUTS = [
  { href: "/admin/kas", label: "Kas masjid" },
  { href: "/admin/kas/impor", label: "Impor transaksi" },
  { href: "/admin/pengumuman", label: "Pengumuman" },
  { href: "/admin/kajian", label: "Jadwal kajian" },
  { href: "/admin/remote", label: "Remote TV" },
  { href: "/admin/kamera", label: "Siaran kamera" },
];

/** Beranda panel pengurus: ringkasan masjid hari ini, isinya menyesuaikan peran akun. */
export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  const { role } = user;
  const d = await getDashboard(role);
  const f = d.finance;
  const shortcuts = SHORTCUTS.filter((s) => canOpen(role, s.href));
  const linkIf = (href: string) => (canOpen(role, href) ? href : null);

  return (
    <>
      <AutoRefresh today={d.today} />
      <PageHeader
        title="Beranda"
        description={
          <>
            Ringkasan masjid hari ini, {d.gregorian} / {d.hijri}.
          </>
        }
        action={d.prayer ? <NextPrayerChip prayer={d.prayer} serverNow={d.now} className="xl:hidden" /> : undefined}
      />

      <div className="page">
        {d.emergency.active && (
          <section role="status" className="banner banner--danger">
            <BellRing className="size-7 shrink-0 text-gold-light" strokeWidth={1.8} aria-hidden="true" />
            <div className="banner__main">
              <span className="font-display text-xl font-semibold">Pesan darurat sedang tampil di layar TV</span>
              {d.emergency.text && <span className="banner__sub mt-1 whitespace-pre-line">{d.emergency.text}</span>}
            </div>
            {canOpen(role, "/admin/remote") && (
              <Link href="/admin/remote" className={`${buttonClass({ variant: "onDark" })} relative`}>
                Kelola
              </Link>
            )}
          </section>
        )}

        <section aria-label="Ringkasan" className="board">
          {f ? (
            <>
              <Stat label="Saldo kas" value={rupiah(f.balance)} note="Dari seluruh transaksi kas" icon={Wallet} dark href="/admin/kas" />
              <Stat label="Pemasukan bulan ini" value={rupiah(f.monthIn)} note={f.monthLabel} icon={ArrowUp} valueClassName="amount-in" href="/admin/kas" />
              <Stat label="Pengeluaran bulan ini" value={rupiah(f.monthOut)} note={f.monthLabel} icon={ArrowDown} valueClassName="amount-out" href="/admin/kas" />
              <Stat label="Donatur bulan ini" value={`${f.monthDonors} orang`} note={f.monthLabel} icon={UsersRound} href="/admin/kas" />
            </>
          ) : (
            <>
              <Stat
                label="Pengumuman aktif"
                value={String(d.counts.announcements)}
                note="Teks berjalan dan panel"
                icon={Megaphone}
                dark
                href={linkIf("/admin/pengumuman")}
              />
              <Stat label="Kajian terjadwal" value={String(d.counts.kajian)} note="Mendatang dan rutin" icon={BookOpen} href={linkIf("/admin/kajian")} />
              <Stat label="Poster aktif" value={String(d.counts.slides)} note="Slide gambar" icon={Images} href={linkIf("/admin/slide")} />
              <Stat label="Pengurus" value={String(d.counts.board)} note="Tampil di layar" icon={UsersRound} href={linkIf("/admin/pengurus")} />
            </>
          )}
        </section>

        {shortcuts.length > 0 && (
          <nav aria-label="Pintasan" className="chips lg:hidden">
            {shortcuts.map(({ href, label }) => (
              <Link key={href} href={href} className="chip">
                {label}
              </Link>
            ))}
          </nav>
        )}

        {/* Di HP jadwal sholat dan status layar TV naik ke atas; sisa kolom kanan tetap di bawah ringkasan kas. */}
        <div className="flex flex-col gap-[22px] xl:grid xl:grid-cols-3 xl:items-start">
          <div className="stack min-w-0 xl:col-span-2">
            {f && (
              <>
                <CashFlowPanel finance={f} />
                {(f.recent.length > 0 || f.categories.length > 0) && (
                  <div className="grid grid-cols-1 items-start gap-[22px] md:grid-cols-2">
                    <CategoriesPanel finance={f} />
                    <RecentTransactionsPanel finance={f} />
                  </div>
                )}
              </>
            )}
            <AgendaPanel items={d.agenda} today={d.today} role={role} />
            <AnnouncementsPanel items={d.announcements} role={role} />
            {d.activity && <ActivityPanel items={d.activity} today={d.today} />}
          </div>
          <aside aria-label="Hari ini" className="grid min-w-0 content-start items-start gap-[22px] max-md:contents md:grid-cols-2 xl:grid-cols-1">
            <div className="grid min-w-0 gap-[22px] max-md:order-first md:contents">
              <PrayerTodayCard prayer={d.prayer} serverNow={d.now} city={d.city} />
              {d.screens && <ScreensCard initial={d.screens} serverNow={d.now} />}
            </div>
            <IslamicDaysPanel days={d.islamicDays} />
            {f && <ZiswafPanel finance={f} />}
            {f && can(role, "content") && <ContentCountsPanel counts={d.counts} role={role} />}
          </aside>
        </div>
      </div>
    </>
  );
}
