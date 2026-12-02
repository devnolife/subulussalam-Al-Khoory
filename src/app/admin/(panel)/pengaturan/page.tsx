"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { AccountSection, AdminLinks } from "@/components/admin/AccountSection";
import { useAdminUser } from "@/components/admin/AdminUser";
import { PanelThemeOptions } from "@/components/admin/PanelThemeOptions";
import { Button, Card, Field, ImageField, NumRow, PageHeader, Select, Skeleton, Stepper, TextInput, Toggle } from "@/components/admin/ui";
import type { HijriMonthStart, Settings } from "@/lib/types";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { HIJRI_MONTHS, formatHijri, hijriCalendar, hijriParts } from "@/lib/hijri";
import { can } from "@/lib/permissions";

/** Kartu yang bisa dibuka-tutup: judul berbelah ketupat, keterangan, dan panah. */
function Section({ title, desc, children, defaultOpen }: { title: string; desc: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group card p-0">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="card__title">{title}</span>
          <span className="mt-0.5 block pl-[19px] text-sm text-ink-muted">{desc}</span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-gold-dark transition-transform group-open:rotate-180" strokeWidth={1.8} aria-hidden="true" />
      </summary>
      <div className="flex flex-col gap-4 border-t border-sand px-4 pt-5 pb-6 sm:px-6">{children}</div>
    </details>
  );
}

function SaveRow({ children }: { children: ReactNode }) {
  return <div className="flex justify-end pt-1 max-sm:*:flex-1">{children}</div>;
}

export default function PengaturanPage() {
  const { role } = useAdminUser();
  const manage = can(role, "settings");
  const account = (
    <>
      <AccountSection />
      <AdminLinks />
    </>
  );
  return (
    <div className={manage ? undefined : "max-w-2xl"}>
      <PageHeader
        title="Pengaturan"
        description={manage ? "Akun, tema aplikasi, identitas masjid, dan lainnya." : "Akun Anda di panel pengurus."}
      />
      {manage ? (
        <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start">
          <div className="stack">{account}</div>
          <div className="stack">
            <h2 className="navy-title">Tampilan aplikasi</h2>
            <Card
              title="Tema aplikasi"
              note="Warna kanvas panel pengurus, halaman login, portal, dan simulasi untuk semua pengguna. Kartu krem dan aksen emas tetap. Tema layar TV diatur per TV di Urutan tampilan."
            >
              <PanelThemeOptions />
            </Card>
            <MosqueSettings />
          </div>
        </div>
      ) : (
        <div className="stack">{account}</div>
      )}
    </div>
  );
}

function MosqueSettings() {
  const [s, setS] = useState<Settings | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    api<Settings>("/api/admin/settings")
      .then(setS)
      .catch((e) => toast.error(e.message));
  }, []);

  if (!s) return <Skeleton className="h-64 rounded-[22px]" />;

  const patch = <K extends keyof Settings>(key: K, value: Partial<Settings[K]>) =>
    setS((prev) =>
      prev ? { ...prev, [key]: typeof value === "object" && value !== null ? { ...(prev[key] as object), ...value } : value } : prev,
    );

  const save = async (key: keyof Settings | (keyof Settings)[]) => {
    const keys = Array.isArray(key) ? key : [key];
    setSaving(keys[0]);
    try {
      setS(await api<Settings>("/api/admin/settings", { method: "PUT", body: Object.fromEntries(keys.map((k) => [k, s[k]])) }));
      toast.success("Pengaturan tersimpan");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  const calendar = hijriCalendar(s);
  const setMonth = (index: number, value: Partial<HijriMonthStart>) =>
    setS({ ...s, hijriMonths: s.hijriMonths.map((m, i) => (i === index ? { ...m, ...value } : m)) });
  const addMonth = () => {
    const h = hijriParts(now, calendar);
    const month = h.month === 12 ? 1 : h.month + 1;
    const year = h.month === 12 ? h.year + 1 : h.year;
    setS({ ...s, hijriMonths: [...s.hijriMonths, { year, month, start: "" }] });
  };

  const embedOk = !!youtubeEmbedUrl(s.kabah.youtubeUrl);
  const backupOk = !!youtubeEmbedUrl(s.kabah.backupUrl);

  return (
    <>
      <h2 className="navy-title">Pengaturan masjid</h2>

      <Section title="Identitas Masjid" desc="Nama, logo, dan alamat di header layar">
        <div className="form-grid">
          <Field label="Nama masjid">
            <TextInput value={s.mosque.name} onChange={(e) => patch("mosque", { name: e.target.value })} />
          </Field>
          <Field label="Subjudul">
            <TextInput value={s.mosque.subtitle} onChange={(e) => patch("mosque", { subtitle: e.target.value })} />
          </Field>
          <Field label="Alamat" full>
            <TextInput value={s.mosque.address} onChange={(e) => patch("mosque", { address: e.target.value })} />
          </Field>
          <Field label="Logo (opsional)" help="Jika dihapus, layar dan panel memakai logo bawaan masjid." full>
            <ImageField kind="logo" value={s.mosque.logo} onChange={(url) => patch("mosque", { logo: url })} />
          </Field>
        </div>
        <SaveRow>
          <Button loading={saving === "mosque"} onClick={() => save("mosque")}>
            Simpan identitas
          </Button>
        </SaveRow>
      </Section>

      <Section title="Live Ka'bah" desc="Siaran langsung YouTube dari Makkah">
        <Field
          label="URL siaran utama"
          help="Link video live (youtube.com/watch?v=…, youtu.be/…) atau link channel (…/channel/UC…/live)."
          error={!embedOk && s.kabah.youtubeUrl ? "URL utama tidak dikenali." : undefined}
        >
          <TextInput
            value={s.kabah.youtubeUrl}
            aria-invalid={!embedOk && !!s.kabah.youtubeUrl}
            onChange={(e) => patch("kabah", { youtubeUrl: e.target.value })}
          />
        </Field>
        <Field
          label="URL siaran cadangan"
          help="Dipakai otomatis bila siaran utama error atau tidak mulai dalam 30 detik."
          error={!backupOk && s.kabah.backupUrl ? "URL cadangan tidak dikenali." : undefined}
        >
          <TextInput
            value={s.kabah.backupUrl}
            aria-invalid={!backupOk && !!s.kabah.backupUrl}
            onChange={(e) => patch("kabah", { backupUrl: e.target.value })}
          />
        </Field>
        <Toggle
          label="Putar suara siaran"
          hint="Suara berhenti otomatis saat azan, iqamah, sholat, dan pengumuman darurat. Bila browser TV menahan suara, ketuk layar atau tekan tombol apa saja sekali."
          checked={s.kabah.sound}
          onChange={(v) => patch("kabah", { sound: v })}
        />
        <SaveRow>
          <Button loading={saving === "kabah"} onClick={() => save("kabah")}>
            Simpan
          </Button>
        </SaveRow>
      </Section>

      <Section title="QRIS & Rekening Donasi" desc="Ditampilkan pada panel QRIS">
        <Field label="Gambar QRIS">
          <ImageField kind="qris" value={s.qris.image} onChange={(url) => patch("qris", { image: url })} />
        </Field>
        <div className="form-grid">
          <Field label="Ajakan" full>
            <TextInput value={s.qris.note} onChange={(e) => patch("qris", { note: e.target.value })} />
          </Field>
          <Field label="Nama bank">
            <TextInput value={s.qris.bankName} onChange={(e) => patch("qris", { bankName: e.target.value })} placeholder="Bank Syariah Indonesia" />
          </Field>
          <Field label="Nomor rekening">
            <TextInput inputMode="numeric" value={s.qris.accountNo} onChange={(e) => patch("qris", { accountNo: e.target.value })} />
          </Field>
          <Field label="Atas nama" full>
            <TextInput value={s.qris.accountName} onChange={(e) => patch("qris", { accountName: e.target.value })} />
          </Field>
        </div>
        <SaveRow>
          <Button loading={saving === "qris"} onClick={() => save("qris")}>
            Simpan
          </Button>
        </SaveRow>
      </Section>

      <Section title="Kalender Hijriah" desc="Sesuaikan dengan keputusan Muhammadiyah">
        <p className="item text-sm">
          Hari ini: <span className="font-display text-base font-semibold text-gold-dark">{formatHijri(now, calendar)}</span>
        </p>
        <NumRow label="Koreksi hari" hint="Hanya dipakai bila tidak ada awal bulan di bawah yang berlaku.">
          <Stepper label="koreksi hari Hijriah" min={-3} max={3} value={s.hijriOffset} onChange={(v) => setS({ ...s, hijriOffset: v })} />
          <span className="unit">hari</span>
        </NumRow>
        <div className="flex flex-col gap-3">
          <div>
            <p className="label">Awal bulan sesuai penetapan</p>
            <p className="hint mt-0.5">
              Isi tanggal Masehi 1 Ramadhan, 1 Syawal, 1 Dzulhijjah, dan bulan lain sesuai maklumat. Tanggal Hijriah mengikuti
              penetapan ini mulai sehari sebelumnya sampai awal bulan berikutnya yang diisi, paling lama sekitar satu tahun.
            </p>
          </div>
          {s.hijriMonths.map((m, i) => (
            <div key={i} className="item grid grid-cols-[1fr_5.5rem] items-end gap-2.5 sm:grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)_auto]">
              <Field label="Bulan">
                <Select
                  value={String(m.month)}
                  onChange={(e) => setMonth(i, { month: Number(e.target.value) })}
                  options={HIJRI_MONTHS.map((label, idx) => ({ value: String(idx + 1), label }))}
                />
              </Field>
              <Field label="Tahun H">
                <TextInput type="number" inputMode="numeric" value={String(m.year)} onChange={(e) => setMonth(i, { year: Number(e.target.value) })} />
              </Field>
              <Field label="Tanggal 1 (Masehi)">
                <TextInput type="date" value={m.start} onChange={(e) => setMonth(i, { start: e.target.value })} />
              </Field>
              <Button
                variant="danger"
                icon
                aria-label={`Hapus awal bulan ${HIJRI_MONTHS[m.month - 1] ?? ""} ${m.year}`}
                title="Hapus"
                onClick={() => setS({ ...s, hijriMonths: s.hijriMonths.filter((_, idx) => idx !== i) })}
              >
                <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </Button>
            </div>
          ))}
          <Button variant="ghost" className="self-start" onClick={addMonth}>
            <Plus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Tambah awal bulan
          </Button>
        </div>
        <SaveRow>
          <Button
            disabled={s.hijriMonths.some((m) => !m.start)}
            loading={saving === "hijriOffset"}
            onClick={() => save(["hijriOffset", "hijriMonths"])}
          >
            Simpan
          </Button>
        </SaveRow>
      </Section>

      <Section title="Lokasi" desc="Untuk jadwal sholat & cuaca">
        <div className="form-grid">
          <Field label="Nama kota">
            <TextInput value={s.location.cityName} onChange={(e) => patch("location", { cityName: e.target.value })} />
          </Field>
          <Field label="ID kota Kemenag (myQuran)" help="Kota Makassar = 2622">
            <TextInput inputMode="numeric" value={s.location.kemenagCityId} onChange={(e) => patch("location", { kemenagCityId: e.target.value })} />
          </Field>
          <Field label="Latitude">
            <TextInput value={String(s.location.lat)} onChange={(e) => patch("location", { lat: e.target.value as unknown as number })} />
          </Field>
          <Field label="Longitude">
            <TextInput value={String(s.location.lng)} onChange={(e) => patch("location", { lng: e.target.value as unknown as number })} />
          </Field>
        </div>
        <SaveRow>
          <Button loading={saving === "location"} onClick={() => save("location")}>
            Simpan lokasi
          </Button>
        </SaveRow>
      </Section>
    </>
  );
}
