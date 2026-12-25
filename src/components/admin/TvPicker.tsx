"use client";

export type TvOption<T extends number> = { value: T; label: string; online?: boolean };

/** Pilihan layar TV berbentuk chip; titik hijau = ada perangkat yang membuka layar itu. */
export function TvPicker<T extends number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: TvOption<T>[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="chips">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={active} onClick={() => onChange(o.value)} className="chip min-w-20">
            {o.online !== undefined && (
              <span
                className={`size-2 shrink-0 rounded-full ring-2 ring-white ${o.online ? "bg-positive" : "bg-[#c3b9a5]"}`}
                aria-hidden="true"
              />
            )}
            <span className="truncate">{o.label}</span>
            {o.online !== undefined && <span className="sr-only">{o.online ? ", terhubung" : ", tidak terhubung"}</span>}
          </button>
        );
      })}
    </div>
  );
}
/** Salin teks; cadangan `execCommand` untuk panel yang dibuka lewat http (Clipboard API butuh https). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
