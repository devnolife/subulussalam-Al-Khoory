"use client";

import { useEffect, useRef, useState } from "react";
import type { JumatPreview } from "@/components/display/screen";
import type { DisplayId, ModuleType } from "@/lib/types";

/** Alamat layar TV mode pratinjau; dipakai juga untuk tautan "buka layar penuh". */
export function displayPreviewUrl(tv: DisplayId, opts: { module?: ModuleType; focus?: string; jumat?: JumatPreview } = {}): string {
  const params = new URLSearchParams({ preview: "1" });
  if (opts.module) params.set("modul", opts.module);
  if (opts.focus) params.set("fokus", opts.focus);
  if (opts.jumat) params.set("fase", opts.jumat);
  return `/display/${tv}?${params}`;
}

/**
 * Pratinjau layar TV (1920×1080) diskalakan ke lebar kontainer.
 * `module` menahan satu modul di pratinjau saja (TV tidak terpengaruh); `focus` memilih bagiannya, mis. "donatur".
 * `jumat` menampilkan layar khutbah atau sholat Jum'at dengan pengaturan tersimpan.
 */
export function DisplayPreview({
  tv = 1,
  module,
  focus,
  jumat,
}: {
  tv?: DisplayId;
  module?: ModuleType;
  focus?: string;
  jumat?: JumatPreview;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1920));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const src = displayPreviewUrl(tv, { module, focus, jumat });
  return (
    <div ref={ref} className="preview w-full">
      {scale > 0 && (
        <iframe
          key={src}
          src={src}
          title={`Pratinjau layar TV ${tv}`}
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          style={{ width: 1920, height: 1080, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}
