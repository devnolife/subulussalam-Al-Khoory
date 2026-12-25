"use client";

import { useId, type ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";

export type SourceOption<T extends string> = { value: T; name: string; desc: ReactNode; icon: LucideIcon };

/** Pilihan sumber data berupa kartu radio berikon (design-new.md §13.14 tanpa gambar), mis. sumber jadwal sholat. */
export function SourceOptions<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: SourceOption<T>[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="opt-field">
      <legend className="sr-only">{legend}</legend>
      <div className="opts opts--2 opts--source">
        {options.map((o) => (
          <label key={o.value} className="opt opt--source">
            <input className="sr-only" type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="opt__icon" aria-hidden="true">
              <o.icon className="size-5" strokeWidth={1.8} />
            </span>
            <span className="opt__name">{o.name}</span>
            <span className="opt__desc">{o.desc}</span>
            <span className="opt__check" aria-hidden="true">
              <Check className="size-4" strokeWidth={2.4} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
