"use client";

import { createContext, useContext, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { DEFAULT_PANEL_THEME, panelThemeVars, type PanelTheme } from "@/lib/panel-theme";
import { brandFonts } from "@/components/fonts";

type PanelThemeState = { theme: PanelTheme; setTheme: (theme: PanelTheme) => void };

const PanelThemeContext = createContext<PanelThemeState>({ theme: DEFAULT_PANEL_THEME, setTheme: () => {} });

/** Tema aplikasi yang sedang dipakai; bisa diganti langsung dari halaman Pengaturan tanpa memuat ulang. */
export function PanelThemeProvider({ initial, children }: { initial: PanelTheme; children: ReactNode }) {
  const [theme, setTheme] = useState(initial);
  // Nilai baru dari server (mis. setelah router.refresh) menggantikan pilihan lokal.
  const [serverTheme, setServerTheme] = useState(initial);
  if (initial !== serverTheme) {
    setServerTheme(initial);
    setTheme(initial);
  }
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <PanelThemeContext.Provider value={value}>{children}</PanelThemeContext.Provider>;
}

export const usePanelTheme = () => useContext(PanelThemeContext);

/**
 * Akar `.adm` beserta huruf panel dan warna kanvas tema. `theme` dipakai di halaman tanpa provider
 * (portal, simulasi); tanpa keduanya dipakai tema bawaan.
 */
export function PanelRoot({ theme, className, children }: { theme?: PanelTheme; className?: string; children: ReactNode }) {
  const fromContext = usePanelTheme().theme;
  const active = theme ?? fromContext;
  return (
    <div
      className={`adm ${brandFonts}${className ? ` ${className}` : ""}`}
      data-panel-tema={active}
      style={panelThemeVars(active) as CSSProperties}
    >
      {children}
    </div>
  );
}
