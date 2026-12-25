"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { usePanelCalendar, usePanelHiddenDays } from "@/components/admin/AdminUser";
import { Button, Card, Notice, PageHeader, Pill, Toggle } from "@/components/admin/ui";
import { ISLAMIC_DAYS, upcomingIslamicDays } from "@/lib/islamic-days";
import { formatDateStr, witaDateStr, witaToMs } from "@/lib/time";

/** Banyak hari besar yang tampil di slide (layout Daftar/Linimasa); layout lain memakai sebagian dari awal daftar ini. */
const PREVIEW_COUNT = 4;

const whenLabel = (daysLeft: number) => (daysLeft === 0 ? "Hari ini" : daysLeft === 1 ? "Besok" : `${daysLeft} hari lagi`);

/** Konten › Hari besar Islam: pilih hari besar yang tampil di slide Hari Besar Islam dan teks berjalan TV. */
export default function HariBesarAdmin() {
  const router = useRouter();
  const calendar = usePanelCalendar();
  const initial = usePanelHiddenDays();
  const [saved, setSaved] = useState<readonly string[]>(initial);
  const [hidden, setHidden] = useState<readonly string[]>(initial);
  const [saving, setSaving] = useState(false);
  const [today] = useState(() => witaDateStr(Date.now()));
  const noon = witaToMs(today, "12:00");

  // Tanggal berikutnya untuk semua hari besar (daftar lengkap), dan yang akan tampil menurut pilihan sekarang.
  const next = useMemo(() => new Map(upcomingIslamicDays(noon, calendar, ISLAMIC_DAYS.length).map((d) => [d.key, d])), [noon, calendar]);
  const preview = useMemo(() => upcomingIslamicDays(noon, calendar, PREVIEW_COUNT, hidden), [noon, calendar, hidden]);
  const shown = ISLAMIC_DAYS.length - hidden.length;
  const dirty = [...hidden].sort().join() !== [...saved].sort().join();

  const toggle = (key: string, on: boolean) => setHidden((list) => (on ? list.filter((k) => k !== key) : [...list, key]));

  const save = async () => {
    setSaving(true);
    try {
      const res = await api<{ hidden: string[] }>("/api/admin/islamic-days", { method: "PUT", body: { hidden } });
      setSaved(res.hidden);
      setHidden(res.hidden);
      toast.success("Pilihan hari besar disimpan. Semua TV memakai pilihan baru.");
      // Muat ulang data panel (mis. pratinjau teks berjalan dan kartu beranda) dengan pilihan baru.
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Hari Besar Islam"
        description="Pilih hari besar yang tampil di slide Hari Besar Islam dan teks berjalan. Berlaku untuk semua layar TV."
      />
      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start">
        <Card
          title="Hari besar di layar"
          aside={<span className="muted">{`${shown} dari ${ISLAMIC_DAYS.length} tampil`}</span>}
          note="Tanggal mengikuti kalender Hijriah masjid (Pengaturan › Kalender Hijriah)."
        >
          <ul className="rows">
            {ISLAMIC_DAYS.map((day) => {
              const upcoming = next.get(day.key);
              const when = upcoming ? ` · ${formatDateStr(upcoming.date)} (${whenLabel(upcoming.daysLeft).toLowerCase()})` : "";
              return (
                <li key={day.key}>
                  <Toggle label={day.name} hint={`${day.note}${when}`} checked={!hidden.includes(day.key)} onChange={(on) => toggle(day.key, on)} />
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Button variant="ghost" size="sm" disabled={hidden.length === 0} onClick={() => setHidden([])}>
              Tampilkan semua
            </Button>
          </div>
        </Card>

        <div className="xl:sticky xl:top-6">
          <Card title="Urutan di layar" note={`Hari besar terdekat yang tampil di slide, paling banyak ${PREVIEW_COUNT}.`}>
            {preview.length ? (
              <ol className="rows rows--tight">
                {preview.map((d, i) => (
                  <li key={d.key} className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <b className="block truncate">{d.name}</b>
                      <small className="block text-[13px] text-ink-muted">
                        {d.note} · {formatDateStr(d.date)}
                      </small>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Pill tone={d.daysLeft <= 7 ? "soon" : "default"}>{whenLabel(d.daysLeft)}</Pill>
                      {i === 0 && <small className="text-[12px] text-ink-muted">juga di teks berjalan</small>}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <Notice>
                Semua hari besar disembunyikan. Slide Hari Besar Islam dilewati, dan teks berjalan tidak menyebut hari besar.
              </Notice>
            )}
          </Card>
        </div>
      </div>

      <div className={`savebar${dirty ? " is-visible" : ""}`} role="region" aria-label="Simpan perubahan" aria-hidden={!dirty} inert={!dirty}>
        <div className="savebar__text">
          <b>Ada perubahan yang belum disimpan</b>
          <span>Di Hari Besar Islam</span>
        </div>
        <div className="savebar__actions">
          <Button variant="onDark" disabled={saving} onClick={() => setHidden(saved)}>
            Batalkan
          </Button>
          <Button variant="gold" loading={saving} onClick={save}>
            Simpan perubahan
          </Button>
        </div>
      </div>
    </div>
  );
}
