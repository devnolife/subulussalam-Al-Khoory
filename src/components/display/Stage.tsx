"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { tvFonts } from "./fonts";

const W = 1920;
const H = 1080;

export type TvTema = "klasik" | "zamrud" | "malam" | "marun";

/** Kanvas tetap 1920×1080 yang diskalakan ke ukuran layar, agar tata letak konsisten di TV apa pun. */
export function Stage({ children, tema = "klasik" }: { children: ReactNode; tema?: TvTema }) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div className={`tv ${tvFonts}`} data-tema={tema}>
      <div className="viewport">
        <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
