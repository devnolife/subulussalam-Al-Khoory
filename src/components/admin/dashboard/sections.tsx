import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { describeAudit } from "@/components/admin/audit-label";
import { DateBox } from "@/components/admin/DateBox";
import { canOpen } from "@/components/admin/menu";
import { Pill } from "@/components/admin/ui";
import type { AgendaItem, AgendaKind } from "@/lib/agenda";
import type { Dashboard, DashboardFinance } from "@/lib/dashboard";
import type { UpcomingIslamicDay } from "@/lib/islamic-days";
import { can, type Role } from "@/lib/permissions";
import { addDays, formatClock, formatDateStr, rupiah, shortMonthLabel, witaDateStr } from "@/lib/time";
import { ZISWAF_LABELS, type Announcement } from "@/lib/types";
import type { AuditEntry } from "@/lib/users";
import { CashFlowChart } from "./CashFlowChart";
import { Panel } from "./Panel";

const AMOUNT_TEXT = { in: "amount-in", out: "amount-out" } as const;
const SIGN = { in: "+", out: "−" } as const;
const KIND_LABEL: Record<AgendaKind, string> = { jumat: "Jum'at", kajian: "Kajian", ied: "Sholat Ied", tarawih: "Tarawih" };

function Empty({ children }: { children: ReactNode }) {
  return <div className="empty text-sm leading-relaxed">{children}</div>;
}

function DirectionIcon({ kind }: { kind: "in" | "out" }) {
  const Icon = kind === "in" ? ArrowUp : ArrowDown;
  return (
    <span className={`arrow arrow--sm ${kind === "in" ? "arrow--masuk" : "arrow--keluar"}`} aria-hidden="true">
      <Icon className="size-4" strokeWidth={2} />
    </span>
  );
}

export function CashFlowPanel({ finance }: { finance: DashboardFinance }) {
  const income = finance.series.reduce((sum, m) => sum + m.in, 0);
  const expense = finance.series.reduce((sum, m) => sum + m.out, 0);
  const range = finance.series.length ? `${finance.series[0].label} sampai ${finance.series[finance.series.length - 1].label}` : undefined;
  return (
    <Panel title="Arus kas 6 bulan terakhir" meta={range} action={{ href: "/admin/kas", label: "Buka kas" }}>
      {income === 0 && expense === 0 ? (
        <Empty>Belum ada transaksi pada periode ini.</Empty>
      ) : (
        <>
          <CashFlowChart series={finance.series} />
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-dashed border-sand pt-4">
            <div>
              <dt className="text-sm text-ink-muted">Total pemasukan</dt>
              <dd className={`mt-0.5 font-display text-xl font-semibold tabular-nums ${AMOUNT_TEXT.in}`}>{rupiah(income)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-muted">Total pengeluaran</dt>
              <dd className={`mt-0.5 font-display text-xl font-semibold tabular-nums ${AMOUNT_TEXT.out}`}>{rupiah(expense)}</dd>
            </div>
          </dl>
        </>
      )}
    </Panel>
  );
}

export function CategoriesPanel({ finance }: { finance: DashboardFinance }) {
  const totals = { in: finance.monthIn, out: finance.monthOut };
  const rows = finance.categories.slice(0, 5);
  return (
    <Panel title="Kas per kategori" meta={finance.monthLabel}>
      {rows.length === 0 ? (
        <Empty>Belum ada transaksi bulan ini.</Empty>
      ) : (
        <ul className="rows">
          {rows.map((c) => {
            const share = totals[c.kind] > 0 ? Math.round((c.amount / totals[c.kind]) * 100) : 0;
            return (
              <li key={`${c.kind}:${c.name}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{c.name}</span>
                  <span className={`shrink-0 font-bold tabular-nums ${AMOUNT_TEXT[c.kind]}`}>
                    {SIGN[c.kind]}
                    {rupiah(c.amount)}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <span className={`bar flex-1 ${c.kind === "in" ? "bar--in" : "bar--out"}`} aria-hidden="true">
                    <span style={{ width: `${share}%` }} />
                  </span>
                  <span className="shrink-0 text-[13px] font-bold text-gold-dark tabular-nums">
                    {c.kind === "in" ? "Masuk" : "Keluar"} {share}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

export function RecentTransactionsPanel({ finance }: { finance: DashboardFinance }) {
  const rows = finance.recent.slice(0, 5);
  return (
    <Panel title="Transaksi terbaru" action={{ href: "/admin/kas", label: "Semua" }}>
      {rows.length === 0 ? (
        <Empty>Belum ada transaksi.</Empty>
      ) : (
        <ul className="rows rows--tight">
          {rows.map((t) => (
            <li key={t.id} className="flex items-center gap-3">
              <DirectionIcon kind={t.kind} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold [overflow-wrap:anywhere]">
                  {t.description || t.category || (t.kind === "in" ? "Pemasukan" : "Pengeluaran")}
                </p>
                <p className="text-[13px] text-ink-muted [overflow-wrap:anywhere]">
                  {[formatDateStr(t.date), t.category].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className={`shrink-0 font-bold tabular-nums ${AMOUNT_TEXT[t.kind]}`}>
                <span className="sr-only">{t.kind === "in" ? "Pemasukan " : "Pengeluaran "}</span>
                {SIGN[t.kind]}
                {rupiah(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function AgendaPanel({ items, today, role }: { items: AgendaItem[]; today: string; role: Role }) {
  const tomorrow = addDays(today, 1);
  return (
    <Panel title="Agenda masjid" action={canOpen(role, "/admin/kajian") ? { href: "/admin/kajian", label: "Kajian" } : null}>
      {items.length === 0 ? (
        <Empty>Belum ada agenda terjadwal. Isi petugas Jum&apos;at atau jadwal kajian agar tampil di sini dan di layar TV.</Empty>
      ) : (
        <ul>
          {items.map((a) => {
            const when = a.date === today ? "Hari ini" : a.date === tomorrow ? "Besok" : null;
            const meta = [a.time, a.note && `Tema: ${a.note}`].filter(Boolean).join(" · ");
            const body = (
              <>
                <DateBox date={a.date} />
                <span className="event__text">
                  <span className="event__jenis">{KIND_LABEL[a.kind]}</span>
                  <span className="event__judul">{a.title}</span>
                  {a.detail && (
                    <span className={a.pending ? "text-sm font-bold text-gold-dark" : "event__meta"}>{a.detail}</span>
                  )}
                  {meta && <span className="event__meta">{meta}</span>}
                </span>
                {(when || a.weekly) && (
                  <span className="event__side">
                    {when && <Pill tone="soon">{when}</Pill>}
                    {a.weekly && <Pill>Rutin pekanan</Pill>}
                  </span>
                )}
              </>
            );
            return (
              <li key={a.key} className="mt-2.5 first:mt-0">
                {canOpen(role, a.href) ? (
                  <Link href={a.href} className="event">
                    {body}
                  </Link>
                ) : (
                  <div className="event">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

export function AnnouncementsPanel({ items, role }: { items: Announcement[]; role: Role }) {
  const shown = items.slice(0, 4);
  return (
    <Panel
      title="Pengumuman aktif"
      action={canOpen(role, "/admin/pengumuman") ? { href: "/admin/pengumuman", label: "Kelola" } : null}
    >
      {shown.length === 0 ? (
        <Empty>Tidak ada pengumuman aktif.</Empty>
      ) : (
        <ul className="rows">
          {shown.map((a) => (
            <li key={a.id}>
              {a.title && <p className="font-semibold">{a.title}</p>}
              {a.body && <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{a.body}</p>}
              <p className="mt-2 flex flex-wrap gap-1.5">
                {a.showTicker && <Pill>Teks berjalan</Pill>}
                {a.showPanel && <Pill>Panel</Pill>}
                <Pill tone="past">{a.endsAt ? `Sampai ${formatDateStr(a.endsAt)}` : "Tanpa batas waktu"}</Pill>
              </p>
            </li>
          ))}
        </ul>
      )}
      {items.length > shown.length && <p className="hint hint--gap">+{items.length - shown.length} pengumuman lainnya</p>}
    </Panel>
  );
}

function activityTime(iso: string, today: string): string {
  const ms = Date.parse(iso);
  const date = witaDateStr(ms);
  const clock = formatClock(ms, false);
  if (date === today) return clock;
  if (date === addDays(today, -1)) return `Kemarin ${clock}`;
  return `${Number(date.slice(8, 10))} ${shortMonthLabel(date)} ${clock}`;
}

export function ActivityPanel({ items, today }: { items: AuditEntry[]; today: string }) {
  return (
    <Panel title="Aktivitas pengurus" action={{ href: "/admin/riwayat", label: "Semua" }}>
      {items.length === 0 ? (
        <Empty>Belum ada aktivitas tercatat.</Empty>
      ) : (
        <ul className="rows rows--tight">
          {items.map((e) => (
            <li key={e.id} className="flex items-center gap-3">
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-bold">{e.name || `@${e.username}`}</span> <span className="text-ink-soft">{describeAudit(e)}</span>
              </p>
              <time dateTime={e.at} className="shrink-0 text-[13px] text-ink-muted tabular-nums">
                {activityTime(e.at, today)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function IslamicDaysPanel({ days }: { days: UpcomingIslamicDay[] }) {
  return (
    <Panel title="Hari besar Islam" meta="Menurut kalender Hijriah masjid">
      {days.length === 0 ? (
        <Empty>Tidak ada hari besar dalam setahun ke depan.</Empty>
      ) : (
        <ul className="rows rows--tight">
          {days.map((d) => (
            <li key={d.key} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{d.name}</p>
                <p className="text-[13px] text-ink-muted">
                  {formatDateStr(d.date)} · {d.note}
                </p>
              </div>
              <Pill tone={d.daysLeft <= 1 ? "soon" : "default"} className="shrink-0">
                {d.daysLeft === 0 ? "Hari ini" : d.daysLeft === 1 ? "Besok" : `${d.daysLeft} hari lagi`}
              </Pill>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ZiswafPanel({ finance }: { finance: DashboardFinance }) {
  const any = finance.ziswaf.some((z) => z.yearIn || z.yearOut);
  return (
    <Panel title={`ZISWAF ${finance.year}`}>
      {!any ? (
        <Empty>
          Belum ada transaksi ZISWAF tahun ini. Tandai kategori sebagai zakat, infaq, sedekah, atau wakaf di{" "}
          <Link href="/admin/kas/kategori" className="link">
            Kategori kas
          </Link>
          .
        </Empty>
      ) : (
        <ul className="rows rows--tight">
          {finance.ziswaf.map((z) => (
            <li key={z.kind}>
              <p className="font-semibold">{ZISWAF_LABELS[z.kind]}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-4 text-[13px] text-ink-muted">
                <span>
                  Diterima <span className={`font-bold tabular-nums ${AMOUNT_TEXT.in}`}>{rupiah(z.yearIn)}</span>
                </span>
                <span>
                  Disalurkan <span className={`font-bold tabular-nums ${AMOUNT_TEXT.out}`}>{rupiah(z.yearOut)}</span>
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ContentCountsPanel({ counts, role }: { counts: Dashboard["counts"]; role: Role }) {
  const rows = [
    { href: "/admin/pengumuman", label: "Pengumuman aktif", value: counts.announcements },
    { href: "/admin/kajian", label: "Kajian terjadwal", value: counts.kajian },
    { href: "/admin/slide", label: "Poster aktif", value: counts.slides },
    { href: "/admin/pembicara", label: "Pembicara", value: counts.speakers },
    { href: "/admin/pengurus", label: "Pengurus", value: counts.board },
    { href: "/admin/ayat", label: "Ayat dan hadis", value: counts.verses },
  ];
  const row = "flex min-h-11 items-center gap-3";
  return (
    <Panel title="Konten layar" meta="Data aktif yang tampil di TV" action={can(role, "content") ? { href: "/admin/konten", label: "Semua" } : null}>
      <ul className="rows rows--tight">
        {rows.map((r, i) => {
          const body = (
            <>
              <span className="rot__no">{i + 1}</span>
              <span className="flex-1">{r.label}</span>
              <span className="font-display text-xl font-semibold tabular-nums">{r.value}</span>
            </>
          );
          return (
            <li key={r.href} className="py-1">
              {canOpen(role, r.href) ? (
                <Link href={r.href} className={`${row} rounded-lg font-semibold transition-colors hover:text-gold-dark`}>
                  {body}
                </Link>
              ) : (
                <div className={`${row} font-semibold`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
