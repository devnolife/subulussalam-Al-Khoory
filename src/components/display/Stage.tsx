"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DEFAULT_DISPLAY_THEME, type DisplayTheme } from "@/lib/types";

const W = 1920;
const H = 1080;

/** Kanvas tetap 1920×1080 yang diskalakan ke ukuran layar, agar tata letak konsisten di TV apa pun. */
export function Stage({ children, theme = DEFAULT_DISPLAY_THEME }: { children: ReactNode; theme?: DisplayTheme }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div data-tv-theme={theme} className="fixed inset-0 flex cursor-none items-center justify-center overflow-hidden">
      <div
        className="relative shrink-0 overflow-hidden"
        style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "center" }}
      >
        {children}
      </div>
    </div>
  );
}
