"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import type { DisplayTheme } from "@/lib/types";

type TvTheme = Exclude<DisplayTheme, "bawaan">;

/** Warna utama tiap tema layar, sama dengan token di src/app/tv.css. */
type Swatch = { bg: string; surface: string; warm: string; ink: string; heading: string; brand: string; motif: string };

const THEMES: { value: TvTheme; name: string; desc: string; c: Swatch }[] = [
  {
    value: "klasik",
    name: "Klasik",
    desc: "Putih bersih, emas, dan pita biru",
    c: { bg: "#f6f9fc", surface: "#fff", warm: "#fbf3e2", ink: "#2a3140", heading: "#2a3140", brand: "#0e3a8a", motif: "#b9cbe0" },
  },
  {
    value: "zamrud",
    name: "Zamrud",
    desc: "Hijau muda dengan judul zamrud",
    c: { bg: "#e8f2eb", surface: "#fff", warm: "#f1f4e6", ink: "#22322b", heading: "#0f5c45", brand: "#0f5c45", motif: "#a5cbb6" },
  },
  {
    value: "malam",
    name: "Malam",
    desc: "Biru gelap dan emas, untuk ruang redup",
    c: { bg: "#0b1a33", surface: "#13284d", warm: "#182f59", ink: "#f3ead6", heading: "#e8cf9b", brand: "#142c57", motif: "#2a4777" },
  },
  {
    value: "marun",
    name: "Marun",
    desc: "Krem hangat dengan merah marun",
    c: { bg: "#f5ebe1", surface: "#fff", warm: "#f9eddf", ink: "#3a2627", heading: "#7a1f2b", brand: "#7a1f2b", motif: "#d8bba8" },
  },
];

const GOLD = "#c9a66b";

/** Sketsa layar modul: kop, jadwal sholat di kiri, kartu konten, dan ticker. */
function Thumb({ c }: { c: Swatch }) {
  return (
    <svg viewBox="0 0 160 90" aria-hidden="true">
      <rect width="160" height="90" fill={c.bg} />
      <g fill="none" stroke={c.motif} strokeWidth="0.8">
        {[20, 60, 100, 140].map((x) => (
          <rect key={x} x={x - 5} y="40" width="10" height="10" transform={`rotate(45 ${x} 45)`} />
        ))}
      </g>
      <rect x="8" y="5" width="10" height="10" rx="2" fill="#fff" stroke={GOLD} strokeWidth="0.8" />
      <rect x="22" y="8" width="46" height="4" rx="2" fill="#b8924f" />
      <path d="M8 19H152" stroke={GOLD} strokeWidth="0.8" />
      <rect x="12" y="23" width="26" height="4" rx="2" fill={GOLD} />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="8"
          y={31 + i * 10}
          width="34"
          height="7"
          rx="2"
          fill={i === 1 ? "#8a6630" : c.surface}
          stroke={GOLD}
          strokeWidth="0.8"
        />
      ))}
      <rect x="78" y="23" width="44" height="4" rx="2" fill={c.heading} />
      <rect x="50" y="31" width="102" height="40" rx="3" fill={c.warm} stroke="#d9bd84" strokeWidth="0.8" />
      <rect x="55" y="35" width="22" height="32" rx="2" fill="#8a6630" />
      <rect x="83" y="39" width="54" height="4" rx="2" fill={c.ink} opacity="0.75" />
      <rect x="83" y="48" width="40" height="3" rx="1.5" fill={c.ink} opacity="0.45" />
      <rect x="83" y="55" width="46" height="3" rx="1.5" fill={c.ink} opacity="0.45" />
      <rect x="6" y="77" width="148" height="16" rx="4" fill={c.brand} stroke={GOLD} strokeWidth="1.4" />
      <rect x="16" y="82.5" width="64" height="2.5" rx="1.25" fill="#fff" opacity="0.85" />
      <rect x="88" y="82.5" width="30" height="2.5" rx="1.25" fill="#f6d77d" />
    </svg>
  );
}

/** Pilihan tema layar berupa kartu bergambar (design-new.md §13.14). Tema "bawaan" tampil sebagai Klasik. */
export function ThemeOptions({
  value,
  busy,
  onChange,
  hint,
}: {
  value: DisplayTheme;
  /** Sedang menyimpan: pilihan baru diabaikan, tetapi kontrol tidak dinonaktifkan agar fokus keyboard tidak hilang. */
  busy?: boolean;
  onChange: (theme: TvTheme) => void;
  hint?: string;
}) {
  const name = useId();
  const hintId = useId();
  const current: TvTheme = value === "bawaan" ? "klasik" : value;
  return (
    <fieldset className="opt-field" aria-busy={busy || undefined} aria-describedby={hint ? hintId : undefined}>
      <legend className="label">Tema layar</legend>
      <div className="opts opts--2">
        {THEMES.map((t, i) => (
          <label key={t.value} className="opt">
            <input
              className="sr-only"
              type="radio"
              name={name}
              value={t.value}
              checked={current === t.value}
              onChange={() => !busy && onChange(t.value)}
            />
            <Thumb c={t.c} />
            <span className="opt__name">
              {i + 1}. {t.name}
            </span>
            <span className="opt__desc">{t.desc}</span>
            <span className="opt__check" aria-hidden="true">
              <Check className="size-4" strokeWidth={2.4} />
            </span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
