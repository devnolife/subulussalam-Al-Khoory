"use client";

import { useEffect, useMemo, useState } from "react";
import { Landmark, LayoutGrid, Moon, Presentation, RotateCcw, Sunrise, Type } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { SourceOptions, type SourceOption } from "@/components/admin/SourceOptions";
import { Button, Card, Field, NumRow, PageHeader, Pill, Select, Skeleton, Stepper, TextArea, TextInput, Toggle } from "@/components/admin/ui";
import { KHUTBAH_TEXT_MAX, KHUTBAH_TITLE_MAX } from "@/lib/khutbah";
import { applyPrayerConfig, iqamahDelaySec, outOfOrder } from "@/lib/prayer/schedule";
import { shiftHHMM } from "@/lib/time";
import {
  FARDH_KEYS,
  MODULE_LABELS,
  MODULE_TYPES,
  PRAYER_KEYS,
  PRAYER_LABELS,
  type DayTimes,
  type FardhKey,
  type KhutbahMode,
  type KhutbahScreen,
  type ModuleType,
  type PrayerConfig,
  type PrayerKey,
  type PrayerSource,
  type Settings,
} from "@/lib/types";

const PRAYER_ARABIC: Record<FardhKey, string> = {
  subuh: "الفجر",
  dzuhur: "الظهر",
  ashar: "العصر",
  maghrib: "المغرب",
  isya: "العشاء",
};

const SOURCE_OPTIONS: SourceOption<PrayerSource>[] = [
  {
    value: "muhammadiyah",
    name: "Muhammadiyah (KHGT)",
    desc: "Hisab Majelis Tarjih dan Tajdid PP Muhammadiyah dari khgt.muhammadiyah.or.id, sesuai koordinat masjid. Subuh 18°.",
    icon: Sunrise,
  },
  {
    value: "kemenag",
    name: "Kemenag RI",
    desc: "Jadwal resmi Kementerian Agama per kota lewat myQuran, sesuai ID kota di Pengaturan › Lokasi. Subuh 20°.",
    icon: Landmark,
  },
];

const SOURCE_SHORT: Record<PrayerSource, string> = { muhammadiyah: "Muhammadiyah", kemenag: "Kemenag" };

const KHUTBAH_OPTIONS: SourceOption<KhutbahMode>[] = [
  {
    value: "khutbah",
    name: "Layar khutbah",
    desc: "Layar gelap \"Khutbah Jum'at Sedang Berlangsung\" dengan hadits larangan berbicara saat khutbah.",
    icon: Moon,
  },
  {
    value: "teks",
    name: "Teks sendiri",
    desc: "Layar gelap yang sama, berisi judul dan pesan yang Anda tulis.",
    icon: Type,
  },
  {
    value: "slide",
    name: "Satu slide pilihan",
    desc: "Satu slide tampil terus, mis. Imam & Khatib Jumat atau siaran kamera khatib. Suara Live Ka'bah dimatikan.",
    icon: Presentation,
  },
  {
    value: "biasa",
    name: "Tampilan biasa",
    desc: "Tanpa layar khutbah; slide berputar seperti biasa. Suara Live Ka'bah dimatikan.",
    icon: LayoutGrid,
  },
];

const KHUTBAH_MODULES = MODULE_TYPES.map((t) => ({ value: t, label: MODULE_LABELS[t] }));

const isFardh = (k: PrayerKey): k is FardhKey => (FARDH_KEYS as readonly string[]).includes(k);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Jam iqamah dari jam adzan "HH:MM" + jeda dalam detik; detik hanya ditampilkan bila tidak nol. */
function iqamahClock(adzan: string, delaySec: number): string {
  const hhmm = shiftHHMM(adzan, Math.floor(delaySec / 60));
  const sec = delaySec % 60;
  return sec ? `${hhmm}:${String(sec).padStart(2, "0")}` : hhmm;
}

/** Jeda iqamah, lama layar sholat, koreksi jadwal, dan jam manual (design-new.md §16, halaman Jadwal Sholat). */
export default function JadwalSholatPage() {
  const [saved, setSaved] = useState<PrayerConfig | null>(null);
  const [cfg, setCfg] = useState<PrayerConfig | null>(null);
  const [raw, setRaw] = useState<{ today: DayTimes; city: string; source: PrayerSource } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Settings>("/api/admin/settings")
      .then((s) => {
        setSaved(s.prayer);
        setCfg(s.prayer);
      })
      .catch((e: Error) => toast.error(e.message));
  }, []);

  // Jadwal otomatis untuk sumber yang dipilih, termasuk pilihan yang belum disimpan.
  const source = cfg?.source;
  useEffect(() => {
    if (!source) return;
    let alive = true;
    api<{ today: DayTimes; city: string; source: PrayerSource }>(`/api/admin/prayer-times?source=${source}`)
      .then((r) => alive && setRaw(r))
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, [source]);
  const rawReady = raw && raw.source === source ? raw : null;

  const dirty = !!cfg && !!saved && !same(cfg, saved);
  // Jadwal otomatis setelah koreksi, untuk keterangan di bawah setiap kolom jam manual.
  const auto = useMemo(() => (rawReady && cfg ? applyPrayerConfig(rawReady.today, { corrections: cfg.corrections }) : null), [rawReady, cfg]);
  const effective = useMemo(() => (rawReady && cfg ? applyPrayerConfig(rawReady.today, cfg) : null), [rawReady, cfg]);
  const orderError = useMemo(() => {
    const bad = effective && outOfOrder(effective.times);
    return bad ? `${PRAYER_LABELS[bad[1]]} (${effective.times[bad[1]]}) harus setelah ${PRAYER_LABELS[bad[0]]} (${effective.times[bad[0]]}).` : "";
  }, [effective]);

  // Peringatan sebelum menutup tab bila ada perubahan yang belum disimpan.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!cfg) {
    return (
      <div>
        <PageHeader title="Jadwal Sholat" />
        <div className="stack">
          <Skeleton className="h-56 rounded-[22px]" />
          <Skeleton className="h-72 rounded-[22px]" />
        </div>
      </div>
    );
  }

  const patch = (value: Partial<PrayerConfig>) => setCfg((c) => (c ? { ...c, ...value } : c));
  const setKhutbah = (value: Partial<KhutbahScreen>) => setCfg((c) => (c ? { ...c, khutbah: { ...c.khutbah, ...value } } : c));
  const setManualTime = (k: PrayerKey, value: string) => patch({ manual: { ...cfg.manual, times: { ...cfg.manual.times, [k]: value } } });

  const save = async () => {
    if (orderError) {
      toast.error(`Urutan jadwal salah: ${orderError}`);
      return;
    }
    if (cfg.khutbah.mode === "teks" && !cfg.khutbah.title.trim()) {
      toast.error("Isi judul untuk tampilan teks saat khutbah.");
      return;
    }
    setSaving(true);
    try {
      const s = await api<Settings>("/api/admin/settings", { method: "PUT", body: { prayer: cfg } });
      setSaved(s.prayer);
      setCfg(s.prayer);
      toast.success("Jadwal sholat disimpan. Semua TV memakai jadwal baru.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const manualCount = PRAYER_KEYS.filter((k) => cfg.manual.times[k]).length;

  return (
    <div>
      <PageHeader
        title="Jadwal Sholat"
        description="Jeda adzan ke iqamah, lama layar sholat, koreksi, dan jam manual. Berlaku untuk semua layar TV."
      />

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1.5fr)_minmax(19rem,1fr)] xl:items-start">
        <div className="stack">
          <Card
            title="Sumber jadwal otomatis"
            note="Jadwal yang dipakai sebelum koreksi menit dan jam manual. Bila sumber tidak bisa dihubungi, layar memakai perhitungan perkiraan dengan metode yang sama."
          >
            <SourceOptions legend="Sumber jadwal sholat" value={cfg.source} options={SOURCE_OPTIONS} onChange={(v) => patch({ source: v })} />
          </Card>

          <Card
            title="Jeda adzan ke iqamah"
            note="Menit dan detik dari awal adzan sampai iqamah. Layar menampilkan hitung mundur iqamah selama jeda ini."
          >
            <div className="prayer-grid grid-cols-2 sm:grid-cols-3">
              {FARDH_KEYS.map((k) => (
                <div key={k} className="prayer-card">
                  <span className="prayer-card__ar" lang="ar" dir="rtl">
                    {PRAYER_ARABIC[k]}
                  </span>
                  <span className="prayer-card__name">{PRAYER_LABELS[k]}</span>
                  <Stepper
                    label={`jeda iqamah ${PRAYER_LABELS[k]} (menit)`}
                    min={0}
                    max={120}
                    value={cfg.iqamahMin[k]}
                    onChange={(v) => patch({ iqamahMin: { ...cfg.iqamahMin, [k]: v } })}
                  />
                  <span className="unit">menit</span>
                  <Stepper
                    label={`jeda iqamah ${PRAYER_LABELS[k]} (detik)`}
                    min={0}
                    max={59}
                    step={5}
                    value={cfg.iqamahSec[k]}
                    onChange={(v) => patch({ iqamahSec: { ...cfg.iqamahSec, [k]: v } })}
                  />
                  <span className="unit">detik</span>
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Jam manual"
            note="Jam yang diisi menggantikan jadwal otomatis. Kosongkan satu waktu agar tetap otomatis."
            aside={cfg.manual.active && manualCount > 0 ? <Pill tone="soon">{manualCount} waktu manual</Pill> : undefined}
          >
            <Toggle
              label="Gunakan jam manual"
              hint={cfg.manual.active ? "Koreksi menit tidak berlaku untuk waktu yang diisi manual." : "Isian tetap tersimpan saat dimatikan."}
              checked={cfg.manual.active}
              onChange={(v) => patch({ manual: { ...cfg.manual, active: v } })}
            />
            {cfg.manual.active && (
              <div className="time-grid">
                {PRAYER_KEYS.map((k) => {
                  const value = cfg.manual.times[k];
                  const id = `jam-manual-${k}`;
                  return (
                    <div key={k} className={`time-field${value ? " is-manual" : ""}`}>
                      <label htmlFor={id} className="label">
                        {PRAYER_LABELS[k]}
                      </label>
                      <input
                        id={id}
                        type="time"
                        className="input tabular-nums"
                        value={value}
                        onChange={(e) => setManualTime(k, e.target.value)}
                        aria-describedby={`${id}-hint`}
                      />
                      <span id={`${id}-hint`} className="time-field__hint">
                        {auto ? `Otomatis ${auto.times[k]}` : "Otomatis"}
                        {value && (
                          <button type="button" className="time-field__reset" onClick={() => setManualTime(k, "")}>
                            <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                            Pakai otomatis
                          </button>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-[22px] 2xl:grid-cols-2 2xl:items-start">
            <Card title="Lama layar sholat berlangsung" note="Setelah iqamah, layar gelap menampilkan sholat berlangsung selama ini.">
              {FARDH_KEYS.map((k) => (
                <NumRow key={k} label={PRAYER_LABELS[k]}>
                  <Stepper
                    label={`lama layar sholat ${PRAYER_LABELS[k]}`}
                    min={0}
                    max={120}
                    value={cfg.shalatMin[k]}
                    onChange={(v) => patch({ shalatMin: { ...cfg.shalatMin, [k]: v } })}
                  />
                  <span className="unit">menit</span>
                </NumRow>
              ))}
            </Card>
            <Card title="Layar adzan dan Jum'at">
              <NumRow label="Layar adzan">
                <Stepper label="lama layar adzan" min={30} max={900} step={10} value={cfg.adzanSec} onChange={(v) => patch({ adzanSec: v })} />
                <span className="unit">detik</span>
              </NumRow>
              <NumRow label="Doa setelah adzan" hint="0 = tanpa layar doa. Tidak tampil saat Jum'at.">
                <Stepper label="lama layar doa" min={0} max={600} step={10} value={cfg.doaSec} onChange={(v) => patch({ doaSec: v })} />
                <span className="unit">detik</span>
              </NumRow>
              <NumRow label="Khutbah dan sholat Jum'at">
                <Stepper label="lama khutbah dan sholat Jum'at" min={10} max={120} value={cfg.jumatMin} onChange={(v) => patch({ jumatMin: v })} />
                <span className="unit">menit</span>
              </NumRow>
            </Card>
          </div>

          <Card title="Tampilan saat khutbah Jum'at" note={`Berlaku setelah adzan Jum'at selama ${cfg.jumatMin} menit (khutbah dan sholat Jum'at).`}>
            <SourceOptions legend="Tampilan saat khutbah Jum'at" value={cfg.khutbah.mode} options={KHUTBAH_OPTIONS} onChange={(v) => setKhutbah({ mode: v })} />
            {cfg.khutbah.mode === "teks" && (
              <div className="form-grid mt-4">
                <Field label="Judul" help={`Paling banyak ${KHUTBAH_TITLE_MAX} huruf.`} full>
                  <TextInput
                    value={cfg.khutbah.title}
                    maxLength={KHUTBAH_TITLE_MAX}
                    placeholder="Khutbah Jum'at Sedang Berlangsung"
                    required
                    onChange={(e) => setKhutbah({ title: e.target.value })}
                  />
                </Field>
                <Field label="Pesan" help={`Boleh kosong. Paling banyak ${KHUTBAH_TEXT_MAX} huruf; baris baru ikut tampil.`} full>
                  <TextArea
                    value={cfg.khutbah.text}
                    maxLength={KHUTBAH_TEXT_MAX}
                    placeholder="Mohon tenang dan dengarkan khutbah."
                    onChange={(e) => setKhutbah({ text: e.target.value })}
                  />
                </Field>
              </div>
            )}
            {cfg.khutbah.mode === "slide" && (
              <div className="form-grid mt-4">
                <Field
                  label="Slide yang ditampilkan"
                  help="Bila slide ini belum punya isi, layar menampilkan Beranda. Live TV menampilkan siaran kamera masjid bila sedang siaran."
                  full
                >
                  <Select value={cfg.khutbah.module} options={KHUTBAH_MODULES} onChange={(e) => setKhutbah({ module: e.target.value as ModuleType })} />
                </Field>
              </div>
            )}
          </Card>

          <Card
            title="Koreksi jadwal otomatis"
            note={`Tambah atau kurangi menit dari jadwal ${SOURCE_SHORT[cfg.source]} bila jadwal masjid berbeda. Boleh negatif.`}
          >
            <div className="corr-grid">
              {PRAYER_KEYS.map((k) => (
                <NumRow key={k} label={PRAYER_LABELS[k]} hint={cfg.manual.active && cfg.manual.times[k] ? "Jam manual" : undefined}>
                  <Stepper
                    label={`koreksi ${PRAYER_LABELS[k]}`}
                    min={-60}
                    max={60}
                    disabled={cfg.manual.active && !!cfg.manual.times[k]}
                    value={cfg.corrections[k]}
                    onChange={(v) => patch({ corrections: { ...cfg.corrections, [k]: v } })}
                  />
                  <span className="unit">menit</span>
                </NumRow>
              ))}
            </div>
          </Card>
        </div>

        <div className="xl:sticky xl:top-6">
          <Card
            title="Jadwal hari ini"
            note={[raw?.city, dirty ? "Pratinjau perubahan yang belum disimpan" : "Sesuai yang tampil di TV"].filter(Boolean).join(" · ")}
          >
            {effective && rawReady ? (
              <>
                <table className="sched">
                  <thead>
                    <tr>
                      <th scope="col">Waktu</th>
                      <th scope="col">Adzan</th>
                      <th scope="col">Iqamah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRAYER_KEYS.map((k) => {
                      const manual = cfg.manual.active && !!cfg.manual.times[k];
                      const changed = effective.times[k] !== rawReady.today.times[k];
                      return (
                        <tr key={k} className={isFardh(k) ? undefined : "is-minor"}>
                          <th scope="row">
                            {PRAYER_LABELS[k]}
                            {manual && <span className="sched__tag">manual</span>}
                          </th>
                          <td className={changed ? "is-changed" : undefined}>{effective.times[k]}</td>
                          <td>{isFardh(k) ? iqamahClock(effective.times[k], iqamahDelaySec(cfg, k)) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {orderError ? (
                  <p role="alert" className="notice notice--danger mt-3 text-sm">
                    Urutan jadwal salah: {orderError}
                  </p>
                ) : (
                  <p className="hint mt-3">
                    {rawReady.today.source === "offline"
                      ? `${SOURCE_SHORT[cfg.source]} sedang tidak bisa dihubungi; jadwal ini perkiraan. `
                      : `Sumber: ${SOURCE_OPTIONS.find((o) => o.value === cfg.source)?.name}. `}
                    Waktu emas berbeda dari jadwal sumber. Hari Jum&apos;at, Dzuhur diganti adzan lalu khutbah dan sholat Jum&apos;at
                    selama {cfg.jumatMin} menit, tanpa hitung mundur iqamah.
                  </p>
                )}
              </>
            ) : (
              <Skeleton className="h-72" />
            )}
          </Card>
        </div>
      </div>

      <div className={`savebar${dirty ? " is-visible" : ""}`} role="region" aria-label="Simpan perubahan" aria-hidden={!dirty} inert={!dirty}>
        <div className="savebar__text">
          <b>Ada perubahan yang belum disimpan</b>
          <span>Di Jadwal Sholat</span>
        </div>
        <div className="savebar__actions">
          <Button variant="onDark" disabled={saving} onClick={() => saved && setCfg(saved)}>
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
