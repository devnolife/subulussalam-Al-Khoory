"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Copy, ExternalLink, KeyRound, Pin, Video } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { buttonClass } from "@/components/admin/classes";
import { Button, Card, Field, LiveDot, Notice, PageHeader, Select, Skeleton, TextInput, Toggle, useConfirm } from "@/components/admin/ui";
import { DisplayPreview } from "@/components/admin/DisplayPreview";
import { ThemeOptions } from "@/components/admin/ThemeOptions";
import { TvPicker, copyText } from "@/components/admin/TvPicker";
import type { DisplayRecord } from "@/lib/displays";
import { LAYOUT_OPTIONS, MODULE_LAYOUT_SLOTS, type LayoutSlot } from "@/lib/layouts";
import {
  CAMERA_MODES,
  CAMERA_MODE_LABELS,
  DISPLAY_IDS,
  MODULE_LABELS,
  displayLabel,
  type CameraMode,
  type DisplayId,
  type PlaylistItem,
} from "@/lib/types";

const CAMERA_MODE_HELP: Record<CameraMode, string> = {
  replace: "Selama siaran kamera, giliran Live Ka'bah di urutan tampilan diisi kamera masjid.",
  focus: "Selama siaran kamera, layar ini hanya menampilkan kamera masjid sampai siaran selesai.",
  off: "Layar ini tetap menampilkan Live Ka'bah walau ada siaran kamera.",
};

const layoutNames = (record: DisplayRecord, slots: LayoutSlot[]) =>
  slots.map((slot) => (LAYOUT_OPTIONS[slot] as Record<string, { name: string }>)[record.layouts[slot]]?.name).join(" + ");

const subscribeNothing = () => () => {};
const useOrigin = () =>
  useSyncExternalStore(
    subscribeNothing,
    () => location.origin,
    () => "",
  );

export default function TampilanAdmin() {
  const [tv, setTv] = useState<DisplayId>(1);
  const [displays, setDisplays] = useState<DisplayRecord[] | null>(null);
  // Urutan tampilan per layar; disimpan per TV agar pindah tab tidak menampilkan daftar layar lain.
  const [lists, setLists] = useState<Partial<Record<DisplayId, PlaylistItem[]>>>({});
  const items = lists[tv] ?? null;
  const record = displays?.find((d) => d.id === tv) ?? null;

  useEffect(() => {
    let alive = true;
    api<DisplayRecord[]>("/api/admin/displays")
      .then((d) => alive && setDisplays(d))
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api<PlaylistItem[]>(`/api/admin/playlist?tv=${tv}`)
      .then((d) => alive && setLists((l) => ({ ...l, [tv]: d })))
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, [tv]);

  const reload = (id: DisplayId) =>
    api<PlaylistItem[]>(`/api/admin/playlist?tv=${id}`)
      .then((d) => setLists((l) => ({ ...l, [id]: d })))
      .catch((e: Error) => toast.error(e.message));

  const setItems = (id: DisplayId, next: PlaylistItem[]) => setLists((l) => ({ ...l, [id]: next }));

  const update = async (item: PlaylistItem, patch: Partial<PlaylistItem>) => {
    const id = tv;
    setLists((l) => ({ ...l, [id]: l[id]?.map((i) => (i.id === item.id ? { ...i, ...patch } : i)) }));
    try {
      await api(`/api/admin/playlist/${item.id}`, { method: "PUT", body: patch });
    } catch (e) {
      toast.error((e as Error).message);
      reload(id);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const id = tv;
    if (!items) return;
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = next.map((i, idx) => ({ ...i, sort: idx }));
    setItems(id, renumbered);
    try {
      await Promise.all(
        renumbered
          .filter((i, idx) => items[idx].id !== i.id)
          .map((i) => api(`/api/admin/playlist/${i.id}`, { method: "PUT", body: { sort: i.sort } })),
      );
    } catch (e) {
      toast.error((e as Error).message);
      reload(id);
    }
  };

  const anyPinned = items?.some((i) => i.pinned && i.enabled);
  const cameraMode = record?.cameraMode ?? "replace";

  return (
    <div>
      <PageHeader
        title="Tampilan Layar TV"
        description="Tiap layar punya urutan modul dan pengaturan sendiri. Perubahan langsung berlaku di TV."
      />

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-2 xl:items-start">
        <div className="stack">
          <Card title="Pratinjau" aside={<LiveDot>Langsung</LiveDot>}>
            <div className="flex flex-col gap-3.5">
              <TvPicker
                label="Pilih layar TV"
                value={tv}
                onChange={setTv}
                options={DISPLAY_IDS.map((id) => ({ value: id, label: `TV ${id}` }))}
              />
              <DisplayPreview tv={tv} />
            </div>
          </Card>

          {record ? (
            <ScreenSettings
              key={record.id}
              record={record}
              onSaved={(next) => setDisplays((list) => list?.map((d) => (d.id === next.id ? next : d)) ?? null)}
            />
          ) : (
            <Card title="Pengaturan layar">
              <Skeleton className="h-40" />
            </Card>
          )}
        </div>

        <div className="stack">
          <Card
            title={`Urutan tampilan ${record ? displayLabel(record) : `TV ${tv}`}`}
            note="Atur modul mana yang tampil duluan, berapa lama, atau sematkan agar tampil terus."
            aside={items ? <span className="muted">{items.filter((i) => i.enabled).length} dari {items.length} tampil</span> : undefined}
          >
            {anyPinned && (
              <Notice className="mb-3 flex gap-2">
                <Pin className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                Ada modul yang disematkan: hanya modul tersemat yang tampil (bergantian jika lebih dari satu).
              </Notice>
            )}
            {!items ? (
              <div className="grid gap-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : (
              <ol className="rows">
                {items.map((item, idx) => (
                  <li key={item.id} className={item.enabled ? "" : "opacity-60"}>
                    <div className="flex items-center gap-3">
                      <span className="rot__no">{idx + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{MODULE_LABELS[item.type]}</p>
                        <label className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                          Durasi
                          <input
                            type="number"
                            inputMode="numeric"
                            min={5}
                            max={3600}
                            defaultValue={item.durationSec}
                            onBlur={(e) => {
                              const v = Math.min(3600, Math.max(5, Number(e.target.value) || 5));
                              e.target.value = String(v);
                              if (v !== item.durationSec) update(item, { durationSec: v });
                            }}
                            className="input h-9 w-20 px-2 text-center font-bold tabular-nums"
                          />
                          <span className="unit">detik{item.type === "slides" ? " / slide" : ""}</span>
                        </label>
                        {record && (
                          <p className="hint mt-1.5">
                            Layout {layoutNames(record, MODULE_LAYOUT_SLOTS[item.type])} ·{" "}
                            <Link href="/admin/layout-slide" className="link">
                              Ubah layout
                            </Link>
                          </p>
                        )}
                        {item.type === "kabah" && cameraMode !== "off" && (
                          <p className="hint mt-1.5 flex items-start gap-1.5">
                            <Video className="mt-px size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                            {cameraMode === "replace" && !item.enabled
                              ? "Aktifkan agar siaran kamera masjid bisa tampil di layar ini."
                              : "Diisi kamera masjid selama ada siaran kamera."}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon
                          onClick={() => move(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Naikkan ${MODULE_LABELS[item.type]}`}
                        >
                          <ChevronUp className="size-4" strokeWidth={1.8} aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon
                          onClick={() => move(idx, 1)}
                          disabled={idx === items.length - 1}
                          aria-label={`Turunkan ${MODULE_LABELS[item.type]}`}
                        >
                          <ChevronDown className="size-4" strokeWidth={1.8} aria-hidden="true" />
                        </Button>
                        <Button
                          variant={item.pinned ? "primary" : "ghost"}
                          size="sm"
                          icon
                          onClick={() => update(item, { pinned: !item.pinned })}
                          aria-label={item.pinned ? `Lepas sematan ${MODULE_LABELS[item.type]}` : `Sematkan ${MODULE_LABELS[item.type]} (tampil terus)`}
                          aria-pressed={item.pinned}
                          title={item.pinned ? "Lepas sematan" : "Sematkan"}
                        >
                          <Pin className="size-4" strokeWidth={1.8} aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <Toggle label="Tampilkan di layar" checked={item.enabled} onChange={(v) => update(item, { enabled: v })} />
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <p className="text-[13px] text-on-navy">Modul tanpa konten (misalnya slide kosong) dilewati otomatis.</p>
        </div>
      </div>
    </div>
  );
}
/** Pengaturan dan tautan berkunci untuk satu TV. */
function ScreenSettings({ record, onSaved }: { record: DisplayRecord; onSaved: (next: DisplayRecord) => void }) {
  const origin = useOrigin();
  const [name, setName] = useState(record.name);
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, confirmDialog] = useConfirm();
  const link = `${origin}/display/${record.id}?kunci=${record.accessKey}`;

  const save = async (patch: Record<string, unknown>, what: string, success: string): Promise<DisplayRecord | null> => {
    setBusy(what);
    try {
      const next = await api<DisplayRecord>(`/api/admin/displays/${record.id}`, { method: "PUT", body: patch });
      onSaved(next);
      toast.success(success);
      return next;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const saveName = async () => {
    const next = name.trim();
    if (next === record.name) return setName(next);
    const saved = await save({ name: next }, "name", "Nama layar disimpan");
    setName(saved?.name ?? record.name);
  };

  const rotate = async () => {
    const ok = await ask({
      title: `Buat kunci baru untuk ${displayLabel(record)}?`,
      message: "Layar yang memakai tautan lama tetap tampil, tetapi tidak menerima siaran kamera sampai dibuka dengan tautan baru.",
      confirmLabel: "Buat kunci baru",
    });
    if (ok) save({ rotateKey: true }, "key", "Kunci baru dibuat. Buka tautan baru di TV.");
  };

  const copy = async () => {
    if (await copyText(link)) toast.success("Tautan layar disalin");
    else toast.error("Gagal menyalin. Salin manual dari kotak tautan.");
  };

  return (
    <Card title={`Pengaturan ${displayLabel(record)}`}>
      {confirmDialog}
      <div className="flex flex-col gap-4">
        <Field label="Nama layar" help="Contoh: Ruang utama, Selasar, Lantai 2. Kosongkan untuk memakai “TV n”.">
          <TextInput
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            disabled={busy === "name"}
          />
        </Field>
        <ThemeOptions
          value={record.theme}
          busy={busy !== null}
          onChange={(theme) => save({ theme }, "theme", "Tema layar disimpan")}
          hint="Warna langsung berubah di pratinjau dan di TV ini. TV lain tidak terpengaruh."
        />
        <Field label="Siaran kamera masjid" help={CAMERA_MODE_HELP[record.cameraMode]}>
          <Select
            value={record.cameraMode}
            disabled={busy === "mode"}
            onChange={(e) => save({ cameraMode: e.target.value }, "mode", "Pengaturan kamera disimpan")}
            options={CAMERA_MODES.map((m) => ({ value: m, label: CAMERA_MODE_LABELS[m] }))}
          />
        </Field>
        <Toggle
          label="Suara video di layar ini"
          hint="Berlaku untuk Live Ka'bah dan siaran kamera. Matikan bila TV berdekatan agar suara tidak dobel."
          checked={record.sound}
          onChange={(v) => save({ sound: v }, "sound", v ? "Suara layar dinyalakan" : "Suara layar dimatikan")}
        />
        <div className="border-t border-dashed border-sand pt-4">
          <p className="label mb-1.5">Tautan layar</p>
          <p className="tv-url">
            <code className="w-full font-mono break-all">{link}</code>
          </p>
          <p className="hint mt-1.5">
            Buka sekali di browser TV ini. Kunci di tautan tersimpan di TV dan diperlukan agar layar bisa menerima siaran kamera.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Button variant="ghost" onClick={copy}>
              <Copy className="size-4" strokeWidth={1.8} aria-hidden="true" /> Salin
            </Button>
            <a href={link} target="_blank" rel="noopener" className={buttonClass()}>
              <ExternalLink className="size-4" strokeWidth={1.8} aria-hidden="true" /> Buka
            </a>
            <Button variant="ghost" loading={busy === "key"} onClick={rotate}>
              {busy !== "key" && <KeyRound className="size-4" strokeWidth={1.8} aria-hidden="true" />} Kunci baru
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}