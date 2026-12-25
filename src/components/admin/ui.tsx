"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ChevronLeft, ImagePlus, Search, X } from "lucide-react";
import { initials } from "@/components/display/ui";
import { uploadImage, type ImageKind } from "./api";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./classes";


export function Button({
  variant = "primary",
  size = "md",
  icon = false,
  block = false,
  loading,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Tombol persegi berisi ikon saja; wajib diberi aria-label. */
  icon?: boolean;
  block?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      aria-busy={loading || undefined}
      className={`${buttonClass({ variant, size, icon, block })} ${className}`}
    >
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Kartu krem datar berbingkai emas; `title` memberi judul berbelah ketupat. */
export function Card({
  title,
  aside,
  note,
  children,
  className = "",
  labelledBy,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  const id = useId();
  const titleId = labelledBy ?? (title ? id : undefined);
  return (
    <section className={`card ${className}`} aria-labelledby={titleId}>
      {title && <CardHead id={id} title={title} aside={aside} />}
      {note && <p className="card__note">{note}</p>}
      {children}
    </section>
  );
}

export function CardHead({ title, aside, id }: { title: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="card__head">
      <h2 id={id} className="card__title">
        {title}
      </h2>
      {aside && <div className="card__aside">{aside}</div>}
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <header className="top">
      <div className="min-w-0">
        <h1 id="judul-halaman" tabIndex={-1}>
          {title}
        </h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="top__actions">{action}</div>}
    </header>
  );
}

/** Tautan kembali di atas kanvas navy. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="back-link">
      <ChevronLeft className="size-4" aria-hidden="true" /> {children}
    </Link>
  );
}

export function Field({
  label,
  help,
  error,
  full,
  className = "",
  children,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  full?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`field ${full ? "field--full" : ""} ${className}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="error">{error}</span>}
      {help && <span className="hint">{help}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`} />;
}

const groupDigits = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * Isian rupiah dengan pemisah ribuan titik saat mengetik ("1500000" tampil "1.500.000"). `value` dan `onChange`
 * memakai angka polos tanpa titik; posisi kursor dijaga agar tidak melompat ke akhir saat titik bertambah.
 */
export function MoneyInput({
  value,
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (digits: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  /** Jumlah digit di kiri kursor sesudah ketikan terakhir, untuk mengembalikan kursor setelah titik diatur ulang. */
  const caret = useRef<number | null>(null);
  const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const shown = groupDigits(digits);
  useLayoutEffect(() => {
    const el = ref.current;
    if (caret.current === null || !el || document.activeElement !== el) return;
    let left = caret.current;
    caret.current = null;
    let pos = 0;
    while (pos < shown.length && left > 0) {
      if (/\d/.test(shown[pos])) left--;
      pos++;
    }
    el.setSelectionRange(pos, pos);
  });
  return (
    <input
      {...props}
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={shown}
      onChange={(e) => {
        const raw = e.target.value;
        caret.current = raw.slice(0, e.target.selectionStart ?? raw.length).replace(/\D/g, "").length;
        onChange(raw.replace(/\D/g, ""));
      }}
      className={`input tabular-nums ${props.className ?? ""}`}
    />
  );
}

export function FormError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="notice notice--danger">
      {message}
    </p>
  ) : null;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`input ${props.className ?? ""}`} />;
}

type SelectOption = { value: string; label: string; group?: string };

/**
 * Select dengan kotak cari di atasnya untuk pilihan yang panjang. Mengetik menyaring pilihan (nama, kode, kelompok);
 * bila pilihan saat ini tidak cocok, pilihan cocok pertama langsung dipilih. Pilihan bernilai kosong selalu ada.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder = "Ketik untuk mencari…",
  ...props
}: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (o: SelectOption) => words.every((w) => `${o.label} ${o.group ?? ""}`.toLowerCase().includes(w));
  const matches = words.length ? options.filter((o) => o.value !== "" && hit(o)) : options;
  const shown = words.length ? options.filter((o) => o.value === "" || o.value === value || hit(o)) : options;
  const label = props["aria-label"] ?? "pilihan";
  return (
    <span className="search-select">
      <span className="search-box">
        <Search className="size-4" strokeWidth={1.8} aria-hidden="true" />
        <input
          type="search"
          className="input"
          value={q}
          placeholder={placeholder}
          aria-label={`Cari ${label}`}
          onChange={(e) => {
            const next = e.target.value;
            setQ(next);
            const nextWords = next.toLowerCase().split(/\s+/).filter(Boolean);
            const first = options.find(
              (o) => o.value !== "" && nextWords.every((w) => `${o.label} ${o.group ?? ""}`.toLowerCase().includes(w)),
            );
            const current = options.find((o) => o.value === value);
            const currentHit = current && current.value !== "" && nextWords.every((w) => `${current.label} ${current.group ?? ""}`.toLowerCase().includes(w));
            if (nextWords.length && first && !currentHit) onChange(first.value);
          }}
          // Enter di kotak cari tidak mengirim form.
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
        />
      </span>
      <Select {...props} value={value} onChange={(e) => onChange(e.target.value)} options={shown} />
      {words.length > 0 && (
        <span className="hint" role="status">
          {matches.length ? `${matches.length} pilihan cocok` : "Tidak ada pilihan yang cocok"}
        </span>
      )}
    </span>
  );
}

/** Pilihan dengan `group` yang sama dan berurutan dibungkus satu `<optgroup>`; tanpa `group` tampil di luar kelompok. */
export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[] }) {
  const blocks: { group?: string; options: SelectOption[] }[] = [];
  for (const o of options) {
    const last = blocks[blocks.length - 1];
    if (last && last.group === o.group) last.options.push(o);
    else blocks.push({ group: o.group, options: [o] });
  }
  const render = (list: SelectOption[]) =>
    list.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ));
  return (
    <select {...props} className={`input ${props.className ?? ""}`}>
      {blocks.map((b, i) =>
        b.group ? (
          <optgroup key={`${b.group}-${i}`} label={b.group}>
            {render(b.options)}
          </optgroup>
        ) : (
          <Fragment key={`_${i}`}>{render(b.options)}</Fragment>
        ),
      )}
    </select>
  );
}

/** Saklar: seluruh baris bisa diklik (label membungkus teks dan checkbox ber-role switch). */
export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="switch">
      <span className="switch__text">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** Angka dengan tombol −/+; nilai selalu dijaga di antara min dan max. */
export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Nama nilai untuk pembaca layar, mis. "jeda iqamah Subuh". */
  label: string;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const current = Number.isFinite(value) ? value : min;
  const bump = (delta: number) => {
    setDraft(null);
    onChange(clamp(current + delta));
  };
  return (
    <div className={`stepper ${disabled ? "is-disabled" : ""}`}>
      <button
        type="button"
        className="stepper__btn"
        aria-label={`Kurangi ${label}`}
        disabled={disabled || current <= min}
        onClick={() => bump(-step)}
      >
        −
      </button>
      <input
        className="stepper__input"
        type="number"
        inputMode={min < 0 ? "text" : "numeric"}
        min={min}
        max={max}
        step={step}
        value={draft ?? String(current)}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          const n = Number(raw);
          if (raw.trim() !== "" && Number.isFinite(n) && n >= min && n <= max) onChange(Math.round(n));
        }}
        onBlur={() => {
          if (draft === null) return;
          const n = Number(draft);
          onChange(draft.trim() === "" || !Number.isFinite(n) ? current : clamp(n));
          setDraft(null);
        }}
      />
      <button
        type="button"
        className="stepper__btn"
        aria-label={`Tambah ${label}`}
        disabled={disabled || current >= max}
        onClick={() => bump(step)}
      >
        +
      </button>
    </div>
  );
}

/** Baris label + kontrol angka di kanan, dipisah garis putus-putus. */
export function NumRow({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="num-row">
      <span className="num-row__label">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <span className="inline-row">{children}</span>
    </div>
  );
}

type PillTone = "default" | "soon" | "past" | "danger" | "positive";
const PILL_TONE: Record<PillTone, string> = { default: "", soon: "is-soon", past: "is-past", danger: "is-danger", positive: "is-positive" };

export function Pill({ tone = "default", className = "", children }: { tone?: PillTone; className?: string; children: ReactNode }) {
  return <span className={`pill ${PILL_TONE[tone]} ${className}`}>{children}</span>;
}

type LiveTone = "on" | "off" | "idle" | "warn";
const LIVE_TONE: Record<LiveTone, string> = { on: "", off: "is-off", idle: "is-idle", warn: "is-warn" };

/** Titik status; hanya "on" yang berdenyut. Teks selalu menyertai warna. */
export function LiveDot({ tone = "on", className = "", children }: { tone?: LiveTone; className?: string; children: ReactNode }) {
  return (
    <span className={`live ${LIVE_TONE[tone]} ${className}`}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

export function Notice({ tone = "gold", className = "", children }: { tone?: "gold" | "danger"; className?: string; children: ReactNode }) {
  return <div className={`notice ${tone === "danger" ? "notice--danger" : ""} ${className}`}>{children}</div>;
}

/** Avatar heksagon: foto, atau dua inisial tanpa gelar. */
export function HexAvatar({ name, photo, size = "md" }: { name: string; photo: string | null; size?: "md" | "sm" }) {
  const [broken, setBroken] = useState<string | null>(null);
  const showPhoto = photo && broken !== photo;
  return (
    <span className={`avatar ${size === "sm" ? "avatar--sm" : ""}`} aria-hidden="true">
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- Foto unggahan pengurus.
        <img src={photo} alt="" onError={() => setBroken(photo)} />
      ) : (
        initials(name) || "?"
      )}
    </span>
  );
}

export function ImageField({
  value,
  onChange,
  kind = "poster",
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  kind?: ImageKind;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(file, kind));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };
  return (
    <div className="flex flex-col gap-2.5">
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {value ? (
        <>
          <div className="photo aspect-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="max-h-60 object-contain" />
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => ref.current?.click()} loading={busy}>
              <ImagePlus className="size-4" aria-hidden="true" /> Ganti
            </Button>
            <Button variant="danger" size="sm" onClick={() => onChange(null)}>
              <X className="size-4" aria-hidden="true" /> Hapus gambar
            </Button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className="empty flex min-h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 bg-white text-sm font-semibold transition-[border-color,scale] duration-150 hover:border-ornament enabled:active:scale-[0.99]"
        >
          {busy ? <span className="spinner" aria-hidden="true" /> : <ImagePlus className="size-6 text-ornament" strokeWidth={1.8} aria-hidden="true" />}
          {busy ? "Mengunggah…" : "Pilih gambar dari galeri atau kamera"}
        </button>
      )}
      <FormError message={error} />
    </div>
  );
}

/** Form samping (drawer) di atas halaman: tutup lewat ×, Batal, klik di luar, atau Escape. */
export function Sheet({
  open,
  onClose,
  title,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Isi terakhir saat terbuka tetap dirender selama animasi keluar, karena pemanggil biasanya mengosongkan form saat menutup.
  const [shown, setShown] = useState({ title, footer, children });
  if (open && (shown.title !== title || shown.footer !== footer || shown.children !== children)) {
    setShown({ title, footer, children });
  }
  const view = open ? { title, footer, children } : shown;
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="drawer"
    >
      <header className="drawer__head">
        <h2 id={titleId}>{view.title}</h2>
        <Button variant="quiet" icon onClick={onClose} aria-label="Tutup">
          <X className="size-5" strokeWidth={1.8} aria-hidden="true" />
        </Button>
      </header>
      <div className="drawer__body">{view.children}</div>
      {view.footer && <footer className="drawer__foot">{view.footer}</footer>}
    </dialog>
  );
}

type ConfirmRequest = { title: string; message: ReactNode; confirmLabel: string };

/**
 * Pengganti window.confirm yang mengikuti gaya panel. Render `dialog` sekali di halaman,
 * lalu `await ask({...})` mengembalikan true bila pengguna memilih tombol konfirmasi.
 */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [open, setOpen] = useState(false);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const ask = useCallback(
    (next: ConfirmRequest) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setRequest(next);
        setOpen(true);
      }),
    [],
  );
  const answer = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpen(false);
  }, []);
  return [ask, <ConfirmDialog key="confirm" open={open} request={request} onAnswer={answer} />] as const;
}

function ConfirmDialog({ open, request, onAnswer }: { open: boolean; request: ConfirmRequest | null; onAnswer: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(e) => {
        e.preventDefault();
        onAnswer(false);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onAnswer(false);
      }}
      className="confirm"
    >
      <div className="confirm__body">
        <h2 id={titleId}>{request?.title}</h2>
        <p id={messageId}>{request?.message}</p>
      </div>
      <div className="confirm__actions">
        <Button variant="ghost" onClick={() => onAnswer(false)}>
          Batal
        </Button>
        <Button onClick={() => onAnswer(true)}>{request?.confirmLabel}</Button>
      </div>
    </dialog>
  );
}

export function EmptyState({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`empty ${className}`}>{children}</div>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton motion-safe:animate-pulse ${className}`} aria-hidden="true" />;
}
