"use client";

import { useId, useLayoutEffect, useRef, type ElementType, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { countdownLabel } from "@/lib/ticker";

/** Ornamen layar TV (design-new.md bagian 20.4), diporting dari prototipe. */

const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

/** Latar kisi bintang delapan; warnanya mengikuti --motif tiap tema. */
export function Pattern() {
  const id = `p${safeId(useId())}`;
  return (
    <svg className="pattern" aria-hidden="true">
      <defs>
        <pattern id={id} width="120" height="120" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="35" y="35" width="50" height="50" />
            <rect x="35" y="35" width="50" height="50" transform="rotate(45 60 60)" />
            <path d="M0 60H25M95 60H120M60 0V25M60 95V120" />
            <circle cx="60" cy="60" r="10" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Garis emas dengan titik di kedua ujung. */
export function Divider({ className }: { className: string }) {
  return <div className={`divider ${className}`} aria-hidden="true" />;
}

/** Garis pendek dengan belah ketupat di tengah. */
export function OrnamentRule() {
  return <span className="ornament-rule" aria-hidden="true" />;
}

/** Bingkai bersudut runcing di kiri-kanan (r = radius sudut, s = tinggi taji). */
function framePath(w: number, h: number, r: number, s: number, x = 0, y = 0) {
  const mid = h / 2;
  return [
    `M${x + s + r} ${y}`,
    `H${x + w - s - r}`,
    `A${r} ${r} 0 0 0 ${x + w - s} ${y + r}`,
    `V${y + mid - s}`,
    `L${x + w} ${y + mid}`,
    `L${x + w - s} ${y + mid + s}`,
    `V${y + h - r}`,
    `A${r} ${r} 0 0 0 ${x + w - s - r} ${y + h}`,
    `H${x + s + r}`,
    `A${r} ${r} 0 0 0 ${x + s} ${y + h - r}`,
    `V${y + mid + s}`,
    `L${x} ${y + mid}`,
    `L${x + s} ${y + mid - s}`,
    `V${y + r}`,
    `A${r} ${r} 0 0 0 ${x + s + r} ${y}`,
    "Z",
  ].join(" ");
}

/** Bingkai emas: krem untuk keadaan biasa, isi emas tua untuk yang aktif. */
export function Frame({
  width,
  height,
  active = false,
  radius = 16,
  spike = 12,
  border = 5,
  className,
  children,
}: {
  width: number;
  height: number;
  active?: boolean;
  radius?: number;
  spike?: number;
  border?: number;
  className?: string;
  children: ReactNode;
}) {
  const id = `f${safeId(useId())}`;
  const inset = (n: number) =>
    framePath(width - n * 2, height - n * 2, Math.max(radius - n / 2, 4), Math.max(spike - n / 3, 4), n, n);
  return (
    <div className={`frame${active ? " is-active" : ""}${className ? ` ${className}` : ""}`} style={{ width, height }}>
      <svg className="frame__bg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2d9a6" />
            <stop offset="0.45" stopColor="#c09a5b" />
            <stop offset="1" stopColor="#7a5726" />
          </linearGradient>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0">
            {active ? (
              <>
                <stop offset="0" stopColor="#a87d3f" />
                <stop offset="1" stopColor="#5a3f18" />
              </>
            ) : (
              <>
                <stop offset="0" style={{ stopColor: "var(--surface)" }} />
                <stop offset="1" style={{ stopColor: "var(--surface-frame)" }} />
              </>
            )}
          </linearGradient>
        </defs>
        <path d={framePath(width, height, radius, spike)} fill={`url(#${id}g)`} />
        <path d={inset(border)} fill={`url(#${id}f)`} />
        <path d={inset(border + 4)} fill="none" style={{ stroke: active ? "#d9b779" : "var(--line)" }} strokeWidth="1.5" />
      </svg>
      <div className="frame__content">{children}</div>
    </div>
  );
}

/** Lengkung mihrab: x, y, lebar, tinggi, tinggi lengkung, radius sudut bawah. */
export function archPath(x: number, y: number, w: number, h: number, arch: number, r: number) {
  const right = x + w;
  const bottom = y + h;
  return [
    `M${x} ${bottom - r}`,
    `V${y + arch}`,
    `C${x} ${y + arch * 0.45} ${x + w * 0.3} ${y + arch * 0.2} ${x + w / 2} ${y}`,
    `C${x + w * 0.7} ${y + arch * 0.2} ${right} ${y + arch * 0.45} ${right} ${y + arch}`,
    `V${bottom - r}`,
    `Q${right} ${bottom} ${right - r} ${bottom}`,
    `H${x + r}`,
    `Q${x} ${bottom} ${x} ${bottom - r}`,
    "Z",
  ].join(" ");
}

/** Panel berbentuk mihrab dengan tepi emas dan motif halus di bagian bawah. */
export function Arch({
  width,
  height,
  arch = width * 0.42,
  className,
  children,
}: {
  width: number;
  height: number;
  arch?: number;
  className?: string;
  children: ReactNode;
}) {
  const id = `a${safeId(useId())}`;
  const path = (n: number) => archPath(n, n, width - n * 2, height - n * 2, arch - n * 0.6, Math.max(22 - n, 6));
  return (
    <div className={`arch${className ? ` ${className}` : ""}`} style={{ width, height }}>
      <svg className="arch__bg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2d9a6" />
            <stop offset="0.45" stopColor="#c09a5b" />
            <stop offset="1" stopColor="#7a5726" />
          </linearGradient>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--surface)" }} />
            <stop offset="1" style={{ stopColor: "var(--surface-warm)" }} />
          </linearGradient>
          <pattern id={`${id}p`} width="56" height="56" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#b8924f" strokeWidth="1">
              <rect x="16" y="16" width="24" height="24" />
              <rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)" />
            </g>
          </pattern>
          <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id={`${id}k`}>
            <rect width={width} height={height} fill={`url(#${id}m)`} />
          </mask>
        </defs>
        <path d={path(0)} fill={`url(#${id}g)`} />
        <path d={path(6)} fill={`url(#${id}f)`} />
        <path d={path(6)} fill={`url(#${id}p)`} opacity="0.16" mask={`url(#${id}k)`} />
        <path d={path(14)} fill="none" stroke="#d9bd84" strokeWidth="1.5" />
      </svg>
      <div className="arch__content">{children}</div>
    </div>
  );
}

/** Garis luar mihrab saja, untuk layar gelap saat sholat berlangsung. */
export function ArchOutline({ width, height, arch, className }: { width: number; height: number; arch: number; className?: string }) {
  const id = `o${safeId(useId())}`;
  const path = (n: number) => archPath(n, n, width - n * 2, height - n * 2, arch - n * 0.6, Math.max(22 - n, 6));
  return (
    <svg className={className} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9cf98" />
          <stop offset="1" stopColor="#8c6a35" />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9a66b" stopOpacity="0.1" />
          <stop offset="1" stopColor="#c9a66b" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path(2)} fill={`url(#${id}f)`} stroke={`url(#${id}g)`} strokeWidth="3" />
      <path d={path(16)} fill="none" stroke="#c9a66b" strokeOpacity="0.45" strokeWidth="1.5" />
    </svg>
  );
}

/** Medalion bintang delapan; `arab` berupa satu kata Arab di tengahnya. */
export function Medallion({ size, arab, children }: { size: number; arab?: string; children?: ReactNode }) {
  const id = `m${safeId(useId())}`;
  return (
    <span className="medallion" style={{ width: size, height: size, display: "block" }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2d9a6" />
            <stop offset="0.5" stopColor="#b8924f" />
            <stop offset="1" stopColor="#7a5726" />
          </linearGradient>
        </defs>
        <g fill={`url(#${id}g)`}>
          <rect x="17" y="17" width="66" height="66" rx="3" />
          <rect x="17" y="17" width="66" height="66" rx="3" transform="rotate(45 50 50)" />
        </g>
        <circle cx="50" cy="50" r="33" style={{ fill: "var(--surface-cream)" }} />
        <circle cx="50" cy="50" r="29" fill="none" stroke="#c9a66b" strokeWidth="1.2" />
      </svg>
      {arab && (
        <span
          className="medallion__arab"
          lang="ar"
          dir="rtl"
          style={{ fontSize: size * (arab.length > 5 ? 0.21 : 0.27), paddingBottom: size * 0.05 }}
        >
          {arab}
        </span>
      )}
      {children}
    </span>
  );
}

export { countdownLabel };

/** Sisa hari; hari ini dan besok diberi isi emas agar menonjol. */
export function SisaPill({ days }: { days: number }) {
  return <span className={`sisa-pill${days <= 1 ? " is-soon" : ""}`}>{countdownLabel(days)}</span>;
}

/** Label jenis berhuruf kapital dengan garis emas di samping. */
export function KgJenis({ children, start, className }: { children: ReactNode; start?: boolean; className?: string }) {
  return (
    <div className={`kg-jenis${start ? " kg-jenis--start" : ""}${className ? ` ${className}` : ""}`}>
      <span>{children}</span>
    </div>
  );
}

/** Baris keterangan: ikon (atau foto) dalam lingkaran, label kecil, dan nilai. */
export function KgFact({
  icon: Icon,
  photo,
  label,
  kind,
  extra,
  children,
}: {
  icon: LucideIcon;
  photo?: string | null;
  label: string;
  /** Penanda kolom (mis. "tanggal") untuk tata letak baris fakta di layout mihrab. */
  kind?: string;
  /** Tambahan di samping label, mis. pil sisa hari. */
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`kg-fact${kind ? ` kg-fact--${kind}` : ""}`}>
      <span className={`kg-icon${photo ? " kg-icon--photo" : ""}`}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- Foto unggahan pengurus.
          <img src={photo} alt="" />
        ) : (
          <Icon strokeWidth={2} aria-hidden="true" />
        )}
      </span>
      <div className="kg-fact__text">
        <span className="kg-fact__label">
          {label}
          {extra}
        </span>
        <span className="kg-fact__value clamp-2">{children}</span>
      </div>
    </div>
  );
}

/** Teks satu baris yang mengecil sampai muat (mis. nama masjid, nominal besar). */
export function FitText({
  text,
  max,
  min,
  className,
  as: Tag = "span",
}: {
  text: string;
  max: number;
  min: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let active = true;
    const range = document.createRange();
    const overflows = () => {
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width > el.getBoundingClientRect().width;
    };
    const fit = () => {
      if (!active) return;
      let size = max;
      el.style.fontSize = `${size}px`;
      while (size > min && overflows()) {
        size -= 2;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const fonts = document.fonts;
    fonts?.ready.then(fit);
    fonts?.addEventListener("loadingdone", fit);
    return () => {
      active = false;
      fonts?.removeEventListener("loadingdone", fit);
    };
  }, [text, max, min]);
  return (
    <Tag ref={ref} className={className} title={text}>
      {text}
    </Tag>
  );
}

/** Judul slide di tengah, dengan subjudul opsional. */
export function SlideTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <>
      <h2 className="slide-title">{title}</h2>
      {subtitle && <p className="slide-subtitle">{subtitle}</p>}
    </>
  );
}
