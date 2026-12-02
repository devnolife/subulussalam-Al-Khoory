"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { LAYOUT_OPTIONS, SLIDE_LAYOUTS, type LayoutSlot } from "@/lib/layouts";
import { layoutThumb } from "./layoutThumbs";

/** Empat pilihan layout satu jenis slide sebagai kartu bergambar (design-new.md §20.9). */
export function LayoutOptions({
  slot,
  legend,
  value,
  onChange,
}: {
  slot: LayoutSlot;
  legend: string;
  value: string;
  onChange: (layout: string) => void;
}) {
  const name = useId();
  const options = LAYOUT_OPTIONS[slot] as Record<string, { name: string; desc: string }>;
  return (
    <fieldset className="opt-field">
      <legend className="sr-only">{legend}</legend>
      <div className="opts opts--layout">
        {(SLIDE_LAYOUTS[slot] as readonly string[]).map((layout, i) => (
          <label key={layout} className="opt">
            <input
              className="sr-only"
              type="radio"
              name={name}
              value={layout}
              checked={value === layout}
              onChange={() => onChange(layout)}
            />
            <svg
              viewBox="0 0 160 90"
              aria-hidden="true"
              // Sketsa dibangun dari angka dan warna tetap di layoutThumbs, bukan dari masukan pengguna.
              dangerouslySetInnerHTML={{ __html: layoutThumb(slot, layout as never) }}
            />
            <span className="opt__name">
              {i + 1}. {options[layout].name}
            </span>
            <span className="opt__desc">{options[layout].desc}</span>
            <span className="opt__check" aria-hidden="true">
              <Check className="size-4" strokeWidth={2.4} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
