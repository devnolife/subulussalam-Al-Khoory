"use client";

import { useEffect, useRef, useState } from "react";
import type { DisplayId, ModuleType } from "@/lib/types";

/**
 * Pratinjau layar TV (1920×1080) diskalakan ke lebar kontainer.
 * `module` menahan satu modul di pratinjau saja (TV tidak terpengaruh); `focus` memilih bagiannya, mis. "donatur".
 */
export function DisplayPreview({ tv = 1, module, focus }: { tv?: DisplayId; module?: ModuleType; focus?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1920));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const params = new URLSearchParams({ preview: "1" });
  if (module) params.set("modul", module);
  if (focus) params.set("fokus", focus);
  const src = `/display/${tv}?${params}`;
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
