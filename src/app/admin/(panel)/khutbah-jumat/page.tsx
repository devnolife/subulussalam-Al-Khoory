"use client";

import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Moon, Presentation, Type } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { DisplayPreview, displayPreviewUrl } from "@/components/admin/DisplayPreview";
import { SourceOptions, type SourceOption } from "@/components/admin/SourceOptions";
import { Button, Card, Field, NumRow, PageHeader, Select, Skeleton, Stepper, TextArea, TextInput } from "@/components/admin/ui";
import type { JumatPreview } from "@/components/display/screen";
import { JUMAT_SHALAT_MIN_RANGE, KHUTBAH_MIN_RANGE, KHUTBAH_TEXT_MAX, KHUTBAH_TITLE_MAX } from "@/lib/khutbah";
import { applyPrayerConfig } from "@/lib/prayer/schedule";
import {
  MODULE_LABELS,
  MODULE_TYPES,
  type DayTimes,
  type KhutbahMode,
  type KhutbahScreen,
  type ModuleType,
  type PrayerConfig,
  type Settings,
} from "@/lib/types";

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

const MODE_NAMES = Object.fromEntries(KHUTBAH_OPTIONS.map((o) => [o.value, o.name])) as Record<KhutbahMode, string>;
const MODULE_OPTIONS = MODULE_TYPES.map((t) => ({ value: t, label: MODULE_LABELS[t] }));
const PREVIEWS: [JumatPreview, string][] = [
  ["khutbah", "Layar khutbah"],
  ["sholat-jumat", "Layar sholat Jum'at"],
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const pad = (n: number) => String(n).padStart(2, "0");

/** Jam "HH:MM" digeser sekian detik; detik hanya ditampilkan bila tidak nol. */
function clockAfter(hhmm: string, sec: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h * 3600 + m * 60 + sec) % 86_400) + 86_400) % 86_400;
  const s = total % 60;
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}${s ? `:${pad(s)}` : ""}`;
}

/** Urutan dan isi layar TV setelah adzan Jum'at: tampilan khutbah, lalu layar sholat Jum'at berlangsung. */
export default function KhutbahJumatPage() {
  const [saved, setSaved] = useState<PrayerConfig | null>(null);
  const [cfg, setCfg] = useState<PrayerConfig | null>(null);
  const [today, setToday] = useState<DayTimes | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<JumatPreview>("khutbah");

  useEffect(() => {
    api<Settings>("/api/admin/settings")
      .then((s) => {
        setSaved(s.prayer);
        setCfg(s.prayer);
      })
      .catch((e: Error) => toast.error(e.message));
  }, []);

  const source = cfg?.source;
  useEffect(() => {
    if (!source) return;
    let alive = true;
    api<{ today: DayTimes }>(`/api/admin/prayer-times?source=${source}`)
      .then((r) => alive && setToday(r.today))
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, [source]);

  const dirty = !!cfg && !!saved && !same(cfg, saved);
  const dzuhur = useMemo(() => (today && cfg ? applyPrayerConfig(today, cfg).times.dzuhur : null), [today, cfg]);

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
        <PageHeader title="Khutbah Jum'at" />
        <div className="stack">
          <Skeleton className="h-56 rounded-[22px]" />
          <Skeleton className="h-72 rounded-[22px]" />
        </div>
      </div>
    );
  }

  const k = cfg.khutbah;
  const setKhutbah = (value: Partial<KhutbahScreen>) => setCfg((c) => (c ? { ...c, khutbah: { ...c.khutbah, ...value } } : c));

  const save = async () => {
    if (k.mode === "teks" && !k.title.trim()) {
      toast.error("Isi judul untuk tampilan teks saat khutbah.");
      return;
    }
    setSaving(true);
    try {
      // Ambil pengaturan terbaru agar perubahan dari halaman Jadwal sholat (tab lain) tidak tertimpa.
      const latest = await api<Settings>("/api/admin/settings");
      const s = await api<Settings>("/api/admin/settings", { method: "PUT", body: { prayer: { ...latest.prayer, khutbah: k } } });
      setSaved(s.prayer);
      setCfg(s.prayer);
      toast.success("Pengaturan khutbah Jum'at disimpan. Semua TV memakainya.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const khutbahEnd = cfg.adzanSec + k.minutes * 60;
  const shalatEnd = khutbahEnd + k.shalatMin * 60;
  const steps: { name: string; from: number; to: number | null; note: string }[] = [
    { name: "Adzan Jum'at", from: 0, to: cfg.adzanSec, note: "Lama layar adzan diatur di Jadwal sholat." },
    { name: "Khutbah", from: cfg.adzanSec, to: khutbahEnd, note: MODE_NAMES[k.mode] + (k.mode === "slide" ? `: ${MODULE_LABELS[k.module]}` : "") },
    { name: "Sholat Jum'at", from: khutbahEnd, to: shalatEnd, note: "Layar gelap \"Sholat Jum'at Sedang Berlangsung\"." },
    { name: "Tampilan biasa", from: shalatEnd, to: null, note: "Slide kembali berputar." },
  ];

  return (
    <div>
      <PageHeader
        title="Khutbah Jum'at"
        description="Urutan layar TV setelah adzan Jum'at: tampilan khutbah, lalu layar sholat Jum'at sedang berlangsung. Berlaku untuk semua layar TV."
      />

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1.5fr)_minmax(19rem,1fr)] xl:items-start">
        <div className="stack">
          <Card title="Lama tampilan" note="Sesuaikan dengan lama khutbah dan sholat Jum'at di masjid. Setelah keduanya selesai, TV kembali ke tampilan biasa.">
            <NumRow label="Tampilan khutbah" hint="Dihitung sejak layar adzan Jum'at selesai.">
              <Stepper
                label="lama tampilan khutbah"
                min={KHUTBAH_MIN_RANGE.min}
                max={KHUTBAH_MIN_RANGE.max}
                value={k.minutes}
                onChange={(v) => setKhutbah({ minutes: v })}
              />
              <span className="unit">menit</span>
            </NumRow>
            <NumRow label="Sholat Jum'at berlangsung" hint="Layar gelap setelah tampilan khutbah selesai.">
              <Stepper
                label="lama layar sholat Jum'at berlangsung"
                min={JUMAT_SHALAT_MIN_RANGE.min}
                max={JUMAT_SHALAT_MIN_RANGE.max}
                value={k.shalatMin}
                onChange={(v) => setKhutbah({ shalatMin: v })}
              />
              <span className="unit">menit</span>
            </NumRow>
          </Card>

          <Card title="Tampilan saat khutbah" note={`Tampil selama ${k.minutes} menit, lalu berganti ke layar sholat Jum'at sedang berlangsung.`}>
            <SourceOptions legend="Tampilan saat khutbah Jum'at" value={k.mode} options={KHUTBAH_OPTIONS} onChange={(v) => setKhutbah({ mode: v })} />
            {k.mode === "teks" && (
              <div className="form-grid mt-4">
                <Field label="Judul" help={`Paling banyak ${KHUTBAH_TITLE_MAX} huruf.`} full>
                  <TextInput
                    value={k.title}
                    maxLength={KHUTBAH_TITLE_MAX}
                    placeholder="Khutbah Jum'at Sedang Berlangsung"
                    required
                    onChange={(e) => setKhutbah({ title: e.target.value })}
                  />
                </Field>
                <Field label="Pesan" help={`Boleh kosong. Paling banyak ${KHUTBAH_TEXT_MAX} huruf; baris baru ikut tampil.`} full>
                  <TextArea
                    value={k.text}
                    maxLength={KHUTBAH_TEXT_MAX}
                    placeholder="Mohon tenang dan dengarkan khutbah."
                    onChange={(e) => setKhutbah({ text: e.target.value })}
                  />
                </Field>
              </div>
            )}
            {k.mode === "slide" && (
              <div className="form-grid mt-4">
                <Field
                  label="Slide yang ditampilkan"
                  help="Bila slide ini belum punya isi, layar menampilkan Beranda. Live TV menampilkan siaran kamera masjid bila sedang siaran."
                  full
                >
                  <Select value={k.module} options={MODULE_OPTIONS} onChange={(e) => setKhutbah({ module: e.target.value as ModuleType })} />
                </Field>
              </div>
            )}
          </Card>
        </div>

        <div className="xl:sticky xl:top-6">
          <Card
            title="Urutan layar Jum'at"
            note={dzuhur ? `Menurut jadwal Dzuhur hari ini (${dzuhur})${dirty ? " · pratinjau perubahan yang belum disimpan" : ""}.` : undefined}
          >
            {dzuhur ? (
              <table className="sched">
                <thead>
                  <tr>
                    <th scope="col">Layar</th>
                    <th scope="col">Mulai</th>
                    <th scope="col">Selesai</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((s) => (
                    <tr key={s.name}>
                      <th scope="row">
                        {s.name}
                        <span className="sched__note">{s.note}</span>
                      </th>
                      <td>{clockAfter(dzuhur, s.from)}</td>
                      <td>{s.to === null ? "—" : clockAfter(dzuhur, s.to)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Skeleton className="h-56" />
            )}
          </Card>

          <Card
            className="mt-[22px]"
            title="Pratinjau"
            note={dirty ? "Pratinjau memakai pengaturan tersimpan. Simpan dulu untuk melihat perubahan." : "Memakai pengaturan tersimpan; TV masjid tidak terpengaruh."}
          >
            <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Layar yang dipratinjau">
              {PREVIEWS.map(([value, label]) => (
                <Button key={value} size="sm" variant={preview === value ? "gold" : "ghost"} aria-pressed={preview === value} onClick={() => setPreview(value)}>
                  {label}
                </Button>
              ))}
            </div>
            <DisplayPreview jumat={preview} />
            <a href={displayPreviewUrl(1, { jumat: preview })} target="_blank" rel="noopener" className="link mt-2 inline-block text-sm">
              Buka pratinjau ukuran penuh (tab baru)
            </a>
          </Card>
        </div>
      </div>

      <div className={`savebar${dirty ? " is-visible" : ""}`} role="region" aria-label="Simpan perubahan" aria-hidden={!dirty} inert={!dirty}>
        <div className="savebar__text">
          <b>Ada perubahan yang belum disimpan</b>
          <span>Di Khutbah Jum&apos;at</span>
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
