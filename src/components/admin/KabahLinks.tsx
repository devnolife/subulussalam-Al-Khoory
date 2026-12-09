"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, ExternalLink, Link2, ListVideo, Plus, Radio, Trash2 } from "lucide-react";
import { KABAH_LINK_MAX, KABAH_TITLE_MAX } from "@/lib/kabah";
import type { KabahLink } from "@/lib/types";
import { parseYouTube, type YouTubeLink } from "@/lib/youtube";
import type { YouTubeStatus } from "@/lib/youtube-status";
import { api } from "./api";
import { Button, EmptyState, TextInput } from "./ui";

/** Judul bawaan layar untuk link tanpa judul (sama dengan KABAH_TITLE di layar TV). */
const DEFAULT_TITLE = "Live Ka'bah Masjidil Haram";
const CHECK_DELAY_MS = 600;

const KIND_LABEL: Record<YouTubeLink["kind"], string> = { video: "Video", channel: "Siaran channel", playlist: "Playlist" };

/** Pesan untuk link yang tidak dikenali sebagai link YouTube. */
export function kabahLinkError(url: string): string | undefined {
  return !url.trim() || parseYouTube(url) ? undefined : "Bukan link YouTube yang dikenali.";
}

/** Hasil pemeriksaan server untuk link `page`; dianggap sedang memeriksa bila link sudah berganti. */
function useLinkStatus(link: YouTubeLink | null): YouTubeStatus | "checking" | null {
  const [result, setResult] = useState<{ page: string; status: YouTubeStatus } | null>(null);
  const page = link?.kind === "playlist" ? null : (link?.page ?? null);
  useEffect(() => {
    if (!page) return;
    let alive = true;
    const timer = setTimeout(() => {
      api<YouTubeStatus>(`/api/admin/youtube?url=${encodeURIComponent(page)}`)
        .then((status) => alive && setResult({ page, status }))
        .catch(() => alive && setResult({ page, status: { status: "unknown" } }));
    }, CHECK_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [page]);
  if (!page) return null;
  return result?.page === page ? result.status : "checking";
}

function StatusLine({ kind, status }: { kind: YouTubeLink["kind"]; status: YouTubeStatus | "checking" | null }) {
  if (status === null) return null;
  if (status === "checking") return <span className="yt-status">Memeriksa link…</span>;
  const title = status.title ? (
    <>
      {" · "}
      <bdi>{status.title}</bdi>
    </>
  ) : null;
  switch (status.status) {
    case "ok":
      return (
        <span className="yt-status yt-status--ok">
          <CircleCheck aria-hidden="true" />
          <span>
            {kind === "channel" ? "Sedang siaran langsung" : "Bisa diputar"}
            {title}
          </span>
        </span>
      );
    case "offline":
      return (
        <span className="yt-status yt-status--warn">
          <CircleAlert aria-hidden="true" />
          <span>Channel sedang tidak siaran langsung. Layar melewatinya sampai channel live lagi.</span>
        </span>
      );
    case "unavailable":
      return (
        <span className="yt-status yt-status--bad">
          <CircleAlert aria-hidden="true" />
          <span>Tidak bisa diputar: video dihapus, privat, siarannya sudah selesai, atau tidak boleh diputar di situs lain{title}</span>
        </span>
      );
    default:
      return <span className="yt-status">Tidak dapat memeriksa ke YouTube. Link tetap disimpan dan dicoba di layar.</span>;
  }
}

function Thumb({ link, videoId, index }: { link: YouTubeLink | null; videoId?: string; index: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  const id = videoId ?? (link?.kind === "video" ? link.id : undefined);
  const showImage = !!id && broken !== id;
  const Icon = link?.kind === "channel" ? Radio : link?.kind === "playlist" ? ListVideo : Link2;
  return (
    <div className={`yt-thumb${showImage ? "" : " yt-thumb--empty"}`} aria-hidden="true">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- Gambar sampul dari server YouTube.
        <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" onError={() => setBroken(id)} />
      ) : (
        <>
          <Icon className="size-6" strokeWidth={1.8} />
          <span>{link ? KIND_LABEL[link.kind] : "Belum ada link"}</span>
        </>
      )}
      <span className="yt-thumb__num">{index + 1}</span>
    </div>
  );
}

function LinkRow({
  rowKey,
  link,
  index,
  count,
  autoFocus,
  onChange,
  onMove,
  onRemove,
}: {
  rowKey: number;
  link: KabahLink;
  index: number;
  count: number;
  autoFocus: boolean;
  onChange: (value: Partial<KabahLink>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const parsed = parseYouTube(link.url);
  const status = useLinkStatus(parsed);
  const error = kabahLinkError(link.url);
  const n = index + 1;
  const urlId = `yt-url-${rowKey}`;
  const titleId = `yt-title-${rowKey}`;
  const errorId = `yt-error-${rowKey}`;
  const labelClass = index === 0 ? "label" : "sr-only";
  return (
    <li data-key={rowKey} className="yt-row">
      <Thumb link={parsed} videoId={typeof status === "object" ? status?.videoId : undefined} index={index} />
      <div className="yt-row__fields">
        <div className="field">
          <label htmlFor={urlId} className={labelClass}>
            Link YouTube {n}
          </label>
          <TextInput
            id={urlId}
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            autoFocus={autoFocus}
            placeholder="https://www.youtube.com/watch?v=…"
            value={link.url}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => onChange({ url: e.target.value })}
          />
          {error && (
            <span id={errorId} className="error">
              {error}
            </span>
          )}
        </div>
        <div className="field">
          <label htmlFor={titleId} className={labelClass}>
            Judul di layar {n} (opsional)
          </label>
          <TextInput
            id={titleId}
            maxLength={KABAH_TITLE_MAX}
            placeholder={DEFAULT_TITLE}
            value={link.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </div>
        {parsed && (
          <div className="yt-row__meta" aria-live="polite">
            <span>{KIND_LABEL[parsed.kind]}</span>
            <a className="link" href={parsed.page} target="_blank" rel="noopener noreferrer">
              Buka di YouTube
              <ExternalLink className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span className="sr-only"> (tab baru)</span>
            </a>
            <StatusLine kind={parsed.kind} status={status} />
          </div>
        )}
      </div>
      <div className="yt-row__actions">
        <Button variant="ghost" size="sm" icon data-move={-1} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Naikkan link ${n}`} title="Naikkan">
          <ArrowUp className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon
          data-move={1}
          disabled={index === count - 1}
          onClick={() => onMove(1)}
          aria-label={`Turunkan link ${n}`}
          title="Turunkan"
        >
          <ArrowDown className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button variant="danger" size="sm" icon onClick={onRemove} aria-label={`Hapus link ${n}`} title="Hapus">
          <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

/**
 * Daftar link YouTube untuk giliran Live Ka'bah (design-new.md §13.17): diputar dari atas, bisa ditambah,
 * diurutkan, dan dihapus. Tiap link diperiksa ke YouTube lewat server agar link mati terlihat sebelum disimpan.
 */
export function KabahLinks({ links, onChange }: { links: KabahLink[]; onChange: (links: KabahLink[]) => void }) {
  // Kunci tetap per baris agar fokus, sampul, dan status ikut berpindah saat baris diurutkan ulang.
  const [keys, setKeys] = useState(() => links.map((_, i) => i));
  const [seq, setSeq] = useState(links.length);
  const [focusKey, setFocusKey] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const addId = useId();
  if (keys.length !== links.length) {
    setKeys(links.map((_, i) => seq + i));
    setSeq(seq + links.length);
  }

  const update = (next: KabahLink[], nextKeys: number[]) => {
    setKeys(nextKeys);
    onChange(next);
  };
  const add = () => {
    setFocusKey(seq);
    setSeq(seq + 1);
    update([...links, { url: "", title: "" }], [...keys, seq]);
  };
  const remove = (i: number) => {
    update(
      links.filter((_, j) => j !== i),
      keys.filter((_, j) => j !== i),
    );
    document.getElementById(addId)?.focus();
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    const swap = <T,>(arr: T[]) => {
      const out = [...arr];
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    };
    const key = keys[i];
    update(swap(links), swap(keys));
    // Fokus ikut baris yang dipindah; bila tombolnya kini nonaktif (baris di ujung), pindah ke tombol arah sebaliknya.
    requestAnimationFrame(() => {
      const row = list.current?.querySelector<HTMLElement>(`[data-key="${key}"]`);
      const target =
        row?.querySelector<HTMLButtonElement>(`[data-move="${dir}"]:not(:disabled)`) ??
        row?.querySelector<HTMLButtonElement>("[data-move]:not(:disabled)");
      target?.focus();
    });
  };
  const set = (i: number, value: Partial<KabahLink>) => onChange(links.map((l, j) => (j === i ? { ...l, ...value } : l)));

  return (
    <div>
      {links.length === 0 ? (
        <EmptyState>Belum ada link. Giliran Live Ka&apos;bah dilewati di layar sampai ada link atau siaran kamera.</EmptyState>
      ) : (
        <ol ref={list} className="yt-list">
          {links.map((link, i) => (
            <LinkRow
              key={keys[i]}
              rowKey={keys[i]}
              link={link}
              index={i}
              count={links.length}
              autoFocus={keys[i] === focusKey}
              onChange={(value) => set(i, value)}
              onMove={(dir) => move(i, dir)}
              onRemove={() => remove(i)}
            />
          ))}
        </ol>
      )}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button id={addId} variant="ghost" onClick={add} disabled={links.length >= KABAH_LINK_MAX}>
          <Plus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Tambah link
        </Button>
        <span className="hint">
          {links.length >= KABAH_LINK_MAX
            ? `Paling banyak ${KABAH_LINK_MAX} link.`
            : "Bisa link video, siaran live, youtu.be, playlist, atau channel (youtube.com/@nama)."}
        </span>
      </div>
    </div>
  );
}
