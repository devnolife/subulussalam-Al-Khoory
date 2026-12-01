"use client";

import { useId, useRef } from "react";
import { flushSync } from "react-dom";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { PANEL_THEMES, PANEL_THEME_OPTIONS, type PanelPalette, type PanelTheme } from "@/lib/panel-theme";
import { api } from "./api";
import { usePanelTheme } from "./PanelTheme";

/** Sketsa panel 160×90: sidebar krem, kanvas tema bermotif, kartu krem, stat emas, dan save bar. */
function Thumb({ p }: { p: PanelPalette }) {
  const id = `pt${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 160 90" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.dark} />
          <stop offset="1" stopColor={p.deep} />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a87d3f" />
          <stop offset="1" stopColor="#5a3f18" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.navy} />
          <stop offset="1" stopColor={p.dark} />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill={`url(#${id}c)`} />
      <g fill="none" stroke="#c9a66b" strokeOpacity="0.18" strokeWidth="0.8">
        {[
          [70, 20],
          [130, 20],
          [100, 66],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x - 6} y={y - 6} width="12" height="12" />
            <rect x={x - 6} y={y - 6} width="12" height="12" transform={`rotate(45 ${x} ${y})`} />
          </g>
        ))}
      </g>
      <rect width="40" height="90" fill="#fbf3e2" />
      <path d="M40 0V90" stroke="#e6d3ad" strokeWidth="0.8" />
      <rect x="5" y="5" width="8" height="8" rx="1.5" fill="#fff" stroke="#c9a66b" strokeWidth="0.7" />
      <rect x="15" y="6.5" width="20" height="2.2" rx="1.1" fill="#7a5726" />
      <rect x="15" y="10.2" width="13" height="1.6" rx="0.8" fill="#c9a66b" />
      <rect x="8" y="19" width="24" height="4" rx="2" fill="#c9a66b" opacity="0.8" />
      {[0, 1, 2, 3, 4].map((i) =>
        i === 1 ? (
          <rect key={i} x="4" y={29 + i * 9} width="32" height="6.5" rx="2" fill={`url(#${id}g)`} />
        ) : (
          <rect key={i} x="7" y={31 + i * 9} width={18 + ((i * 5) % 9)} height="2.2" rx="1.1" fill="#4a5568" opacity="0.45" />
        ),
      )}
      <rect x="48" y="8" width="44" height="4" rx="2" fill="#fff" />
      <rect x="48" y="15" width="60" height="2.4" rx="1.2" fill={p.onCanvas} opacity="0.85" />
      <rect x="48" y="23" width="62" height="27" rx="4" fill="#fbf3e2" stroke="#d9bd84" strokeWidth="0.8" />
      <rect x="52" y="27" width="26" height="19" rx="3" fill={`url(#${id}g)`} />
      <rect x="55" y="31" width="14" height="2" rx="1" fill="#f6e3bb" />
      <rect x="55" y="37" width="19" height="4" rx="2" fill="#fff" />
      <rect x="82" y="29" width="22" height="2.4" rx="1.2" fill="#2a3140" opacity="0.7" />
      <rect x="82" y="35" width="16" height="2" rx="1" fill="#5f6673" opacity="0.5" />
      <rect x="82" y="40" width="20" height="2" rx="1" fill="#5f6673" opacity="0.5" />
      <rect x="114" y="23" width="38" height="27" rx="4" fill="#fbf3e2" stroke="#d9bd84" strokeWidth="0.8" />
      <rect x="118" y="28" width="22" height="2.4" rx="1.2" fill="#2a3140" opacity="0.7" />
      <rect x="118" y="34" width="28" height="11" rx="2" fill="#fff" stroke="#e6d3ad" strokeWidth="0.6" />
      <rect x="48" y="54" width="104" height="20" rx="4" fill="#fbf3e2" stroke="#d9bd84" strokeWidth="0.8" />
      <rect x="53" y="59" width="40" height="2.4" rx="1.2" fill="#2a3140" opacity="0.7" />
      <rect x="53" y="65" width="70" height="2" rx="1" fill="#5f6673" opacity="0.5" />
      <rect x="56" y="78" width="96" height="9" rx="3" fill={`url(#${id}s)`} stroke="#c9a66b" strokeWidth="0.9" />
      <rect x="61" y="81.3" width="30" height="2.2" rx="1.1" fill="#fff" opacity="0.9" />
      <rect x="128" y="80" width="20" height="5" rx="2" fill="#e2c48a" />
    </svg>
  );
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Pilihan tema aplikasi berupa kartu bergambar (design-new.md §2.4). Tema langsung terpasang lalu disimpan;
 * bila gagal disimpan, tema kembali ke pilihan terakhir yang tersimpan.
 */
export function PanelThemeOptions() {
  const { theme, setTheme } = usePanelTheme();
  const name = useId();
  const saved = useRef(theme);
  const latest = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  // Pilihan lewat klik atau sentuh memakai crossfade; pilihan lewat tombol panah langsung berganti.
  const pointerAt = useRef(0);

  const apply = (next: PanelTheme, animate: boolean) => {
    if (animate && "startViewTransition" in document && !prefersReducedMotion()) {
      document.startViewTransition(() => flushSync(() => setTheme(next)));
    } else {
      setTheme(next);
    }
  };

  /** `viaPointer`: pilihan berasal dari klik/sentuh (bukan tombol panah), jadi boleh memakai crossfade. */
  const choose = (next: PanelTheme, viaPointer: boolean) => {
    if (next === theme) return;
    apply(next, viaPointer);
    const seq = ++latest.current;
    queue.current = queue.current.then(async () => {
      // Pilihan yang sudah diganti sebelum sempat dikirim tidak perlu disimpan.
      if (seq !== latest.current) return;
      try {
        await api("/api/admin/settings", { method: "PUT", body: { panel: { theme: next } } });
        saved.current = next;
        if (seq === latest.current) toast.success(`Tema aplikasi ${PANEL_THEME_OPTIONS[next].name} dipakai`);
      } catch (e) {
        toast.error((e as Error).message);
        if (seq === latest.current) apply(saved.current, false);
      }
    });
  };

  return (
    <fieldset className="opt-field" onPointerDown={(e) => (pointerAt.current = e.timeStamp)}>
      <legend className="sr-only">Tema aplikasi</legend>
      <div className="opts opts--responsive">
        {PANEL_THEMES.map((value, i) => {
          const option = PANEL_THEME_OPTIONS[value];
          return (
            <label key={value} className="opt">
              <input
                className="sr-only"
                type="radio"
                name={name}
                value={value}
                checked={theme === value}
                onChange={(e) => choose(value, e.timeStamp - pointerAt.current < 1000)}
              />
              <Thumb p={option.palette} />
              <span className="opt__name">
                {i + 1}. {option.name}
              </span>
              <span className="opt__desc">{option.desc}</span>
              <span className="opt__check" aria-hidden="true">
                <Check className="size-4" strokeWidth={2.4} />
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
