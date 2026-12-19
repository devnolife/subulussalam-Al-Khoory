"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Copy, Eye } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { Button, Card, PageHeader, Skeleton } from "@/components/admin/ui";
import { DisplayPreview } from "@/components/admin/DisplayPreview";
import { LayoutOptions } from "@/components/admin/LayoutOptions";
import { TvPicker } from "@/components/admin/TvPicker";
import type { DisplayRecord } from "@/lib/displays";
import {
  LAYOUT_OPTIONS,
  LAYOUT_SLOTS,
  LAYOUT_SLOT_LABELS,
  MODULE_LAYOUT_SLOTS,
  type LayoutSlot,
  type SlideLayouts,
} from "@/lib/layouts";
import { contentAvailability } from "@/lib/playlist";
import { DISPLAY_IDS, MODULE_TYPES, displayLabel, type DisplayId, type DisplayState, type ModuleType } from "@/lib/types";

/** Modul layar yang memuat tiap jenis slide; rekap ZISWAF dan donatur ada di modul yang sama. */
const previewFor = (slot: LayoutSlot): { module: ModuleType; focus?: string } => ({
  module: MODULE_TYPES.find((type) => MODULE_LAYOUT_SLOTS[type].includes(slot)) ?? "beranda",
  focus: slot === "donatur" ? "donatur" : undefined,
});

const SLOT_NOTES: Partial<Record<LayoutSlot, string>> = {
  kabah: "Berlaku juga untuk siaran kamera masjid yang tampil di giliran Live TV.",
  kajian: "Agenda memuat hingga 4 kajian dalam satu slide; layout lain menampilkan 3 kajian terdekat, satu per slide.",
  pengumuman: "Hanya pengumuman yang ditandai tampil di panel. Papan menampilkan satu pengumuman per giliran durasi.",
  ziswaf: "Rekap ZISWAF tampil di awal modul Donatur dan ZISWAF.",
  donatur: "Paling banyak dua halaman donatur per putaran.",
  pengurus: "Bagan menampilkan pengurus pertama di urutan sebagai kepala di setiap halaman.",
  ramadhan: "Tampil hanya di musim Ramadhan dan menjelang Ied. Mihrab dan Jadwal dipakai selama ada hari puasa; di luar itu tampil Sorotan.",
};

const layoutName = (slot: LayoutSlot, layout: string) =>
  (LAYOUT_OPTIONS[slot] as Record<string, { name: string }>)[layout]?.name ?? layout;

/** Halaman pengelola data tiap modul, untuk pesan "belum ada data" di bawah pratinjau. */
const DATA_SOURCE: Partial<Record<ModuleType, { href: string; label: string; empty: string }>> = {
  kabah: { href: "/admin/pengaturan", label: "Pengaturan", empty: "Belum ada tautan Live Ka'bah atau siaran kamera." },
  slides: { href: "/admin/slide", label: "Poster", empty: "Belum ada poster aktif." },
  kajian: { href: "/admin/kajian", label: "Jadwal kajian", empty: "Belum ada kajian mendatang." },
  jumat: { href: "/admin/jumat", label: "Petugas Jum'at", empty: "Belum ada jadwal petugas Jum'at." },
  kas: { href: "/admin/kas", label: "Kas", empty: "Belum ada transaksi kas." },
  ayat: { href: "/admin/ayat", label: "Ayat dan hadis", empty: "Belum ada ayat atau hadis aktif." },
  qris: { href: "/admin/pengaturan", label: "Pengaturan", empty: "Gambar QRIS dan nomor rekening belum diisi." },
  pengumuman: { href: "/admin/pengumuman", label: "Pengumuman", empty: "Belum ada pengumuman yang ditandai tampil di panel." },
  haribesar: { href: "/admin/hari-besar", label: "Hari besar Islam", empty: "Semua hari besar disembunyikan." },
  donatur: { href: "/admin/kas", label: "Kas", empty: "Belum ada donatur 60 hari terakhir atau transaksi ZISWAF tahun ini." },
  pengurus: { href: "/admin/pengurus", label: "Pengurus", empty: "Belum ada pengurus aktif." },
  ramadhan: { href: "/admin/tarawih", label: "Petugas tarawih", empty: "Sekarang bukan musim Ramadhan atau menjelang Ied." },
};

/**
 * Keterangan di bawah pratinjau: bila modul slide ini belum punya data, TV melewatinya dan pratinjau tampak kosong.
 * `available` null selama status layar belum dimuat.
 */
function PreviewNote({ tv, slot, available }: { tv: DisplayId; slot: LayoutSlot; available: Record<ModuleType, boolean> | null }) {
  const { module, focus } = previewFor(slot);
  const source = DATA_SOURCE[module];
  const params = new URLSearchParams({ preview: "1", modul: module });
  if (focus) params.set("fokus", focus);
  return (
    <div className="flex flex-col gap-2">
      {available && !available[module] && source && (
        <p className="notice" role="status">
          {source.empty} Slide ini dilewati di TV sampai datanya ada, jadi pratinjaunya kosong. Isi di{" "}
          <Link href={source.href} className="link">
            {source.label}
          </Link>
          .
        </p>
      )}
      <a href={`/display/${tv}?${params}`} target="_blank" rel="noopener" className="link self-start text-sm">
        Buka pratinjau ukuran penuh (tab baru)
      </a>
    </div>
  );
}

/**
 * Pratinjau di dalam kartu slide yang dipilih, untuk layar di bawah 1280 px. Di sana kolom pratinjau ada jauh di atas
 * daftar slide, jadi hasil tombol Pratinjau (atau pilihan layout) langsung tampil di bawah tombolnya.
 */
function InlinePreview({
  tv,
  slot,
  scroll,
  available,
}: {
  tv: DisplayId;
  slot: LayoutSlot;
  scroll: boolean;
  available: Record<ModuleType, boolean> | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const preview = previewFor(slot);
  useEffect(() => {
    const el = ref.current;
    // Hanya setelah pengguna memilih slide, bukan saat halaman dibuka. Di layar lebar elemen ini tersembunyi (tanpa kotak).
    if (!scroll || !el || !el.getClientRects().length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [scroll]);
  return (
    <div ref={ref} className="mb-4 flex scroll-mt-4 scroll-mb-[calc(var(--bnav-total)+16px)] flex-col gap-2 xl:hidden">
      <DisplayPreview tv={tv} module={preview.module} focus={preview.focus} />
      <PreviewNote tv={tv} slot={slot} available={available} />
    </div>
  );
}

export default function LayoutSlideAdmin() {
  const [tv, setTv] = useState<DisplayId>(1);
  const [displays, setDisplays] = useState<DisplayRecord[] | null>(null);
  const [previewSlot, setPreviewSlot] = useState<LayoutSlot>("kajian");
  /** Pengguna sudah memilih slide sendiri; sejak itu pratinjau di kartu digulir ke layar bila perlu. */
  const [picked, setPicked] = useState(false);
  const showPreview = (slot: LayoutSlot) => {
    setPreviewSlot(slot);
    setPicked(true);
  };
  const [copying, setCopying] = useState(false);
  // Per TV dan jenis slide: nomor pilihan terakhir, dan antrean simpan agar permintaan tiba berurutan di server.
  const latest = useRef(new Map<string, number>());
  const queues = useRef(new Map<string, Promise<void>>());
  const record = displays?.find((d) => d.id === tv) ?? null;

  const load = () =>
    api<DisplayRecord[]>("/api/admin/displays")
      .then(setDisplays)
      .catch((e: Error) => toast.error(e.message));

  useEffect(() => {
    let alive = true;
    api<DisplayRecord[]>("/api/admin/displays")
      .then((d) => alive && setDisplays(d))
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, []);

  // Modul mana yang punya data di TV ini, untuk menjelaskan pratinjau yang kosong.
  const [available, setAvailable] = useState<Record<ModuleType, boolean> | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/display/state?tv=${tv}&preview=1`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<DisplayState>) : null))
      .then((state) => alive && setAvailable(state ? contentAvailability(state) : null))
      .catch(() => alive && setAvailable(null));
    return () => {
      alive = false;
    };
  }, [tv]);

  const setLayout = (id: DisplayId, slot: LayoutSlot, layout: string) =>
    setDisplays(
      (list) => list?.map((d) => (d.id === id ? { ...d, layouts: { ...d.layouts, [slot]: layout } as SlideLayouts } : d)) ?? null,
    );

  const choose = (slot: LayoutSlot, layout: string) => {
    if (!record) return;
    const id = record.id;
    showPreview(slot);
    if (record.layouts[slot] === layout) return;
    // Pilihan langsung tampil; bila gagal disimpan, data dimuat ulang dari server.
    setLayout(id, slot, layout);
    const key = `${id}:${slot}`;
    const seq = (latest.current.get(key) ?? 0) + 1;
    latest.current.set(key, seq);
    const save = async () => {
      // Pilihan yang sudah diganti sebelum sempat dikirim tidak perlu disimpan.
      if (latest.current.get(key) !== seq) return;
      try {
        const saved = await api<DisplayRecord>(`/api/admin/displays/${id}`, {
          method: "PUT",
          body: { layouts: { [slot]: layout } },
        });
        if (latest.current.get(key) !== seq) return;
        setLayout(id, slot, saved.layouts[slot]);
        toast.success(`${LAYOUT_SLOT_LABELS[slot]}: layout ${layoutName(slot, layout)} dipakai di ${displayLabel(saved)}`);
      } catch (e) {
        toast.error((e as Error).message);
        if (latest.current.get(key) === seq) load();
      }
    };
    const queued = (queues.current.get(key) ?? Promise.resolve()).then(save);
    queues.current.set(key, queued);
  };

  const copyToAll = async () => {
    if (!record || !displays) return;
    const others = displays.filter((d) => d.id !== record.id);
    setCopying(true);
    try {
      const saved = await Promise.all(
        others.map((d) => api<DisplayRecord>(`/api/admin/displays/${d.id}`, { method: "PUT", body: { layouts: record.layouts } })),
      );
      setDisplays((list) => list?.map((d) => saved.find((s) => s.id === d.id) ?? d) ?? null);
      const names = new Intl.ListFormat("id", { type: "conjunction" }).format(others.map((d) => `TV ${d.id}`));
      toast.success(`Layout ${displayLabel(record)} dipakai juga di ${names}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setCopying(false);
    }
  };

  const preview = previewFor(previewSlot);
  const tvLabel = record ? displayLabel(record) : `TV ${tv}`;

  return (
    <div>
      <PageHeader
        title="Layout Slide"
        description="Pilih tata letak tiap jenis slide untuk layar ini. Perubahan langsung berlaku di TV dan pratinjau."
      />

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
        <div className="xl:sticky xl:top-6 xl:order-last">
          <Card
            title={
              <>
                <span className="xl:hidden">Layar TV</span>
                <span className="hidden xl:inline">Pratinjau</span>
              </>
            }
            aside={
              <span className="muted hidden xl:inline">
                {LAYOUT_SLOT_LABELS[previewSlot]}
                {record && ` · ${layoutName(previewSlot, record.layouts[previewSlot])}`}
              </span>
            }
          >
            <div className="flex flex-col gap-3.5">
              <TvPicker
                label="Pilih layar TV"
                value={tv}
                onChange={setTv}
                options={DISPLAY_IDS.map((id) => ({ value: id, label: `TV ${id}` }))}
              />
              <div className="hidden xl:flex xl:flex-col xl:gap-2">
                <DisplayPreview tv={tv} module={preview.module} focus={preview.focus} />
                <PreviewNote tv={tv} slot={previewSlot} available={available} />
              </div>
              <p className="hint">
                <span className="xl:hidden">
                  Tekan <b>Pratinjau</b> atau pilih layout pada kartu slide di bawah; pratinjau {tvLabel} tampil di kartu itu
                  dengan data tersimpan, dan TV tetap memutar urutan biasa.
                </span>
                <span className="hidden xl:inline">
                  Pratinjau menahan slide {LAYOUT_SLOT_LABELS[previewSlot]} dengan data tersimpan dan tema {tvLabel}; TV tetap
                  memutar urutan biasa.
                </span>{" "}
                Atur urutan dan lama tayang di <Link href="/admin/playlist" className="link">
                  Urutan tampilan
                </Link>.
              </p>
              <Button variant="ghost" loading={copying} disabled={!record} onClick={copyToAll}>
                {!copying && <Copy className="size-4" strokeWidth={1.8} aria-hidden="true" />} Pakai layout ini di semua TV
              </Button>
            </div>
          </Card>
        </div>

        <div className="stack">
          {LAYOUT_SLOTS.map((slot) => (
            <Card
              key={slot}
              title={`Slide ${LAYOUT_SLOT_LABELS[slot]}`}
              note={SLOT_NOTES[slot]}
              aside={
                <button
                  type="button"
                  className="chip"
                  aria-pressed={previewSlot === slot}
                  onClick={() => showPreview(slot)}
                  aria-label={`Pratinjau slide ${LAYOUT_SLOT_LABELS[slot]}`}
                >
                  <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" /> Pratinjau
                </button>
              }
            >
              {previewSlot === slot && <InlinePreview tv={tv} slot={slot} scroll={picked} available={available} />}
              {record ? (
                <LayoutOptions
                  slot={slot}
                  legend={`Layout slide ${LAYOUT_SLOT_LABELS[slot]} di ${tvLabel}`}
                  value={record.layouts[slot]}
                  onChange={(layout) => choose(slot, layout)}
                />
              ) : (
                <Skeleton className="h-44" />
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
