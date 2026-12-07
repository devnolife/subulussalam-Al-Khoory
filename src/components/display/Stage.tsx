"use client";

import { useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { DESIGN_HEIGHT, DESIGN_WIDTH, fitCanvas, type Canvas } from "./canvas";
import { brandFonts } from "@/components/fonts";
import { FullscreenHint } from "./FullscreenHint";

/** Kanvas yang diskalakan ke ukuran layar, agar tata letak konsisten di TV apa pun. */
export function Stage({ children, tema = "klasik" }: { children: ReactNode; tema?: TvTema }) {
  const [canvas, setCanvas] = useState<Canvas>({ width: DESIGN_WIDTH, height: DESIGN_HEIGHT, scale: 1 });
  useLayoutEffect(() => {
    const fit = () => setCanvas(fitCanvas(window.innerWidth, window.innerHeight));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const style = {
    width: canvas.width,
    height: canvas.height,
    transform: `translate(-50%, -50%) scale(${canvas.scale})`,
    // Tambahan ruang dibanding desain 1920×1080, dipakai tv.css untuk membagi ruang ke kolom dan panel.
    "--extra-w": `${canvas.width - DESIGN_WIDTH}px`,
    "--extra-h": `${canvas.height - DESIGN_HEIGHT}px`,
  } as CSSProperties;
  return (
    <div className={`tv ${brandFonts}`} data-tema={tema}>
      <div className="viewport">
        <div className="stage" style={style}>
          {children}
          <FullscreenHint />
        </div>
      </div>
    </div>
  );
}

export type TvTema = "klasik" | "zamrud" | "malam" | "marun";
