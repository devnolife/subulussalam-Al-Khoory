import { connection } from "next/server";
import type { ReactNode } from "react";
import { PanelThemeProvider } from "@/components/admin/PanelTheme";
import { getPanelTheme } from "@/lib/settings";

/** Halaman login memakai tema aplikasi yang dipilih pengurus. */
export default async function LoginLayout({ children }: { children: ReactNode }) {
  await connection();
  return <PanelThemeProvider initial={await getPanelTheme()}>{children}</PanelThemeProvider>;
}