"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, CalendarClock, ExternalLink, MonitorPlay, RefreshCw, RotateCw, Square, Video } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { buttonClass } from "@/components/admin/classes";
import { Button, Card, LiveDot, Notice, PageHeader, Pill, Select, TextArea, useConfirm } from "@/components/admin/ui";
import { DisplayPreview } from "@/components/admin/DisplayPreview";
import { TvPicker } from "@/components/admin/TvPicker";
import type { CameraStatus } from "@/lib/camera-protocol";
import { clockNow } from "@/lib/clock";
import { witaParts } from "@/lib/time";
import {
  DISPLAY_IDS,
  FARDH_KEYS,
  MODULE_LABELS,
  MODULE_TYPES,
  PRAYER_LABELS,
  displayLabel,
  type DisplayId,
  type ScreenStatus,
  type Settings,
} from "@/lib/types";

type Status = { connected: number; displays: ScreenStatus[]; camera: CameraStatus };
/** 0 = semua layar TV. */
type Target = DisplayId | 0;

const clock = (ms: number) => new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export default function RemotePage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [target, setTarget] = useState<Target>(0);
  const [showType, setShowType] = useState<string>("kabah");
  const [showMinutes, setShowMinutes] = useState("15");
  const [emergencyText, setEmergencyText] = useState("");
  const [prayer, setPrayer] = useState<string>("dzuhur");
  const [now, setNow] = useState(() => Date.now());
  const [ask, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    try {
      const [s, st] = await Promise.all([api<Settings>("/api/admin/settings"), api<Status>("/api/admin/status")]);
      setSettings(s);
      setStatus(st);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([api<Settings>("/api/admin/settings"), api<Status>("/api/admin/status")])
      .then(([s, st]) => {
        if (!alive) return;
        setSettings(s);
        setStatus(st);
      })
      .catch((e: Error) => toast.error(e.message));
    const iv = setInterval(() => {
      setNow(Date.now());
      api<Status>("/api/admin/status").then(setStatus).catch(() => {});
    }, 10_000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  const command = async (body: Record<string, unknown>, success: string, key = String(body.action)) => {
    setBusy(key);
    try {
      await api("/api/admin/command", { method: "POST", body });
      toast.success(success);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const stopCamera = async (session: string) => {
    setBusy("camera");
    try {
      await api("/api/admin/camera", { method: "POST", body: { action: "stop", session } });
      toast.success("Siaran kamera dihentikan");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const screens = status?.displays ?? [];
  const screenOf = (id: DisplayId) => screens.find((d) => d.id === id) ?? { id, name: `TV ${id}` };
  const targetLabel = target ? displayLabel(screenOf(target)) : "semua layar TV";
  const targetBody = target ? { tv: target } : {};
  const shown = target ? screens.filter((d) => d.id === target) : screens;
  const unkeyed = shown.some((d) => d.connected > d.keyed);
  const camera = status?.camera;
  const manual = settings?.manualPrayer;

  return (
    <div>
      <PageHeader title="Remote Layar" description="Kendali langsung TV 1–4: modul tampilan, pesan darurat, dan mode sholat." />

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-2 xl:items-start">
        <div className="stack">
          <Card
            title="Layar TV saat ini"
            aside={
              status && (
                <LiveDot tone={screens.some((d) => d.connected > 0) ? "on" : "off"}>
                  {screens.filter((d) => d.connected > 0).length} dari {screens.length} terhubung
                </LiveDot>
              )
            }
          >
            <div className="flex flex-col gap-3.5">
              <TvPicker
                label="Layar tujuan"
                value={target}
                onChange={setTarget}
                options={[
                  { value: 0 as Target, label: "Semua" },
                  ...DISPLAY_IDS.map((id) => ({
                    value: id as Target,
                    label: `TV ${id}`,
                    online: (screens.find((d) => d.id === id)?.connected ?? 0) > 0,
                  })),
                ]}
              />
              <DisplayPreview tv={target || 1} />
              {!target && <p className="hint">Pratinjau menampilkan TV 1. Pilih TV untuk melihat layar lainnya.</p>}
            </div>
            <ul className="rows mt-2">
              {shown.map((d) => {
                const active = !!d.override.type && (!d.override.until || d.override.until > clockNow(settings?.clock, now));
                return (
                  <li key={d.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{displayLabel(d)}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <LiveDot tone={d.connected ? "on" : "off"}>
                            {d.connected ? `${d.connected} perangkat terhubung` : "Tidak terhubung"}
                          </LiveDot>
                          {d.connected > d.keyed && <Pill>{d.connected - d.keyed} tanpa kunci</Pill>}
                        </p>
                      </div>
                      <Link href={`/display/${d.id}`} target="_blank" className={buttonClass({ variant: "quiet", size: "sm" })}>
                        Buka <ExternalLink className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                      </Link>
                    </div>
                    {active && d.override.type && (
                      <div className="notice mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Dikunci: <b>{MODULE_LABELS[d.override.type]}</b>
                          {d.override.until ? ` s/d ${clock(d.override.until)}` : ""}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={busy === `clearShow:${d.id}`}
                          onClick={() => command({ action: "clearShow", tv: d.id }, `${displayLabel(d)} kembali ke urutan tampilan`, `clearShow:${d.id}`)}
                        >
                          <Square className="size-4" strokeWidth={1.8} aria-hidden="true" /> Lepas
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {unkeyed && (
              <p className="hint hint--gap">
                Perangkat tanpa kunci tetap tampil, tetapi tidak menerima siaran kamera. Buka tautan berkunci dari menu Tampilan di TV tersebut.
              </p>
            )}
          </Card>

          <Card title="Kamera masjid" aside={camera?.live ? <LiveDot>Langsung</LiveDot> : undefined}>
            {camera?.live ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-soft">
                  Sejak {clock(camera.startedAt)} oleh {camera.by}
                </p>
                {!camera.connected && (
                  <Notice>Perangkat kamera terputus. Siaran berakhir otomatis bila tidak tersambung lagi dalam 15 detik.</Notice>
                )}
                <p className="text-sm text-ink-muted">
                  {camera.viewers.length
                    ? `Tampil di ${[...new Set(camera.viewers.map((v) => v.tv))]
                        .sort()
                        .map((id) => displayLabel(screenOf(id)))
                        .join(", ")}`
                    : "Belum tampil di layar mana pun. Layar menampilkan kamera saat giliran Live TV, atau terus bila diatur begitu di menu Tampilan."}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/admin/kamera" className={buttonClass()}>
                    Halaman kamera
                  </Link>
                  <Button variant="danger" loading={busy === "camera"} onClick={() => stopCamera(camera.id)}>
                    Hentikan siaran
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-muted">
                  Siarkan video langsung dari HP atau laptop berkamera ke layar TV, menggantikan Live TV untuk sementara (mis. saat khutbah atau
                  kajian).
                </p>
                <Link href="/admin/kamera" className={buttonClass({ variant: "primary", block: true })}>
                  <Video className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Mulai siaran kamera
                </Link>
              </div>
            )}
          </Card>
        </div>

        <div className="stack">
          <Card
            title="Tampilkan sekarang"
            note={
              <>
                Di <b className="text-ink">{targetLabel}</b>. Ganti lewat pilihan layar tujuan.
              </>
            }
          >
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-[1fr_auto] gap-2.5">
                <Select
                  value={showType}
                  onChange={(e) => setShowType(e.target.value)}
                  options={MODULE_TYPES.map((t) => ({ value: t, label: MODULE_LABELS[t] }))}
                  aria-label="Modul"
                />
                <Select
                  value={showMinutes}
                  onChange={(e) => setShowMinutes(e.target.value)}
                  aria-label="Lama"
                  options={[
                    { value: "5", label: "5 mnt" },
                    { value: "15", label: "15 mnt" },
                    { value: "30", label: "30 mnt" },
                    { value: "60", label: "1 jam" },
                    { value: "0", label: "Terus" },
                  ]}
                />
              </div>
              <Button
                block
                loading={busy === "show"}
                onClick={() =>
                  command({ action: "show", type: showType, minutes: Number(showMinutes), ...targetBody }, `Ditampilkan di ${targetLabel}`)
                }
              >
                <MonitorPlay className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Tampilkan di {target ? `TV ${target}` : "semua TV"}
              </Button>
            </div>
          </Card>

          <Card title="Pengumuman darurat" aside={settings?.emergency.active ? <LiveDot tone="off">Sedang tampil</LiveDot> : undefined}>
            {settings?.emergency.active ? (
              <div className="flex flex-col gap-3">
                <Notice tone="danger" className="whitespace-pre-line">
                  {settings.emergency.text}
                </Notice>
                <Button
                  variant="danger"
                  block
                  loading={busy === "clearEmergency"}
                  onClick={() => command({ action: "clearEmergency" }, "Pengumuman darurat dihentikan")}
                >
                  Hentikan
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <TextArea
                  value={emergencyText}
                  onChange={(e) => setEmergencyText(e.target.value)}
                  placeholder="Contoh: Telah berpulang ke rahmatullah…"
                  aria-label="Teks pengumuman darurat"
                />
                <Button
                  variant="gold"
                  block
                  disabled={!emergencyText.trim()}
                  loading={busy === "emergency"}
                  onClick={async () => {
                    const ok = await ask({
                      title: "Tampilkan pengumuman darurat?",
                      message: (
                        <>
                          Pesan ini langsung menutupi tampilan di <b>semua layar TV</b> sampai dihentikan:
                          <span className="mt-2 block whitespace-pre-line font-semibold">“{emergencyText.trim()}”</span>
                        </>
                      ),
                      confirmLabel: "Tampilkan sekarang",
                    });
                    if (ok) command({ action: "emergency", text: emergencyText }, "Pengumuman darurat tampil").then(() => setEmergencyText(""));
                  }}
                >
                  <BellRing className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Tampilkan di semua layar
                </Button>
              </div>
            )}
          </Card>

          <Card
            title="Mode sholat manual"
            note="Mode sholat berjalan otomatis sesuai jadwal di semua layar. Gunakan ini bila waktu pelaksanaan berbeda (mis. sholat tarawih/ied)."
          >
            {manual?.prayer ? (
              <Button variant="danger" block loading={busy === "clearPrayer"} onClick={() => command({ action: "clearPrayer" }, "Mode sholat manual dihentikan")}>
                Hentikan mode {PRAYER_LABELS[manual.prayer]}
              </Button>
            ) : (
              <div className="grid grid-cols-[1fr_auto] gap-2.5">
                <Select value={prayer} onChange={(e) => setPrayer(e.target.value)} options={FARDH_KEYS.map((k) => ({ value: k, label: PRAYER_LABELS[k] }))} aria-label="Waktu sholat" />
                <Button
                  loading={busy === "prayer"}
                  onClick={async () => {
                    const jumat = prayer === "dzuhur" && witaParts(clockNow(settings?.clock, Date.now())).weekday === 5;
                    const ok = await ask({
                      title: `Mulai mode adzan ${jumat ? "Jum'at" : PRAYER_LABELS[prayer as keyof typeof PRAYER_LABELS]}?`,
                      message: jumat
                        ? "Semua layar TV langsung beralih ke tampilan adzan Jum'at, lalu tampilan khutbah dan sholat Jum'at sesuai halaman Khutbah Jum'at, tanpa menunggu jadwal."
                        : "Semua layar TV langsung beralih ke tampilan adzan, lalu hitung mundur iqamah dan sholat, tanpa menunggu jadwal.",
                      confirmLabel: "Mulai adzan",
                    });
                    if (ok) command({ action: "prayer", prayer }, "Mode adzan dimulai");
                  }}
                >
                  <CalendarClock className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Mulai adzan
                </Button>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button
              variant="ghost"
              loading={busy === "reload"}
              onClick={async () => {
                const ok = await ask({
                  title: `Muat ulang ${target ? targetLabel : "semua layar TV"}?`,
                  message: "Layar akan berkedip dan memuat ulang halaman selama beberapa detik. Video yang sedang diputar mulai lagi dari awal.",
                  confirmLabel: "Muat ulang",
                });
                if (ok) command({ action: "reload", ...targetBody }, target ? `${targetLabel} dimuat ulang` : "Semua layar TV dimuat ulang");
              }}
            >
              <RotateCw className="size-4" strokeWidth={1.8} aria-hidden="true" /> Muat ulang {target ? `TV ${target}` : "semua TV"}
            </Button>
            <Button variant="ghost" loading={busy === "refreshPrayer"} onClick={() => command({ action: "refreshPrayer" }, "Jadwal sholat diperbarui")}>
              <RefreshCw className="size-4" strokeWidth={1.8} aria-hidden="true" /> Perbarui jadwal
            </Button>
          </div>
          <p className="text-center text-[13px] text-on-navy">
            Tips: buka tautan layar dari menu Tampilan di browser TV, lalu jadikan layar penuh (F11) atau mode kiosk.
          </p>
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}