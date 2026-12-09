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
import { DISPLAY_IDS, MODULE_TYPES, displayLabel, type DisplayId, type ModuleType } from "@/lib/types";

/** Modul layar yang memuat tiap jenis slide; rekap ZISWAF dan donatur ada di modul yang sama. */
const previewFor = (slot: LayoutSlot): { module: ModuleType; focus?: string } => ({
  module: MODULE_TYPES.find((type) => MODULE_LAYOUT_SLOTS[type].includes(slot)) ?? "beranda",
  focus: slot === "donatur" ? "donatur" : undefined,
});

const SLOT_NOTES: Partial<Record<LayoutSlot, string>> = {
  kabah: "Berlaku juga untuk siaran kamera masjid yang tampil di giliran Live Ka'bah.",
  kajian: "Agenda memuat hingga 4 kajian dalam satu slide; layout lain menampilkan 3 kajian terdekat, satu per slide.",
  pengumuman: "Hanya pengumuman yang ditandai tampil di panel. Papan menampilkan satu pengumuman per giliran durasi.",
  ziswaf: "Rekap ZISWAF tampil di awal modul Donatur dan ZISWAF.",
  donatur: "Paling banyak dua halaman donatur per putaran.",
  pengurus: "Bagan menampilkan pengurus pertama di urutan sebagai kepala di setiap halaman.",
  ramadhan: "Tampil hanya di musim Ramadhan dan menjelang Ied. Mihrab dan Jadwal dipakai selama ada hari puasa; di luar itu tampil Sorotan.",
};

const layoutName = (slot: LayoutSlot, layout: string) =>
  (LAYOUT_OPTIONS[slot] as Record<string, { name: string }>)[layout]?.name ?? layout;

export default function LayoutSlideAdmin() {
  const [tv, setTv] = useState<DisplayId>(1);
  const [displays, setDisplays] = useState<DisplayRecord[] | null>(null);
  const [previewSlot, setPreviewSlot] = useState<LayoutSlot>("kajian");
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

  const setLayout = (id: DisplayId, slot: LayoutSlot, layout: string) =>
    setDisplays(
      (list) => list?.map((d) => (d.id === id ? { ...d, layouts: { ...d.layouts, [slot]: layout } as SlideLayouts } : d)) ?? null,
    );

  const choose = (slot: LayoutSlot, layout: string) => {
    if (!record) return;
    const id = record.id;
    setPreviewSlot(slot);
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
      toast.success(`Layout ${displayLabel(record)} dipakai juga di ${others.map((d) => `TV ${d.id}`).join(" dan ")}`);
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

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start">
        <div className="xl:sticky xl:top-6 xl:order-last">
          <Card
            title="Pratinjau"
            aside={
              <span className="muted">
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
              <DisplayPreview tv={tv} module={preview.module} focus={preview.focus} />
              <p className="hint">
                Pratinjau menahan slide {LAYOUT_SLOT_LABELS[previewSlot]} dengan data tersimpan dan tema {tvLabel}; TV tetap
                memutar urutan biasa. Atur urutan dan lama tayang di <Link href="/admin/playlist" className="link">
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
                  onClick={() => setPreviewSlot(slot)}
                  aria-label={`Pratinjau slide ${LAYOUT_SLOT_LABELS[slot]}`}
                >
                  <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" /> Pratinjau
                </button>
              }
            >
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
