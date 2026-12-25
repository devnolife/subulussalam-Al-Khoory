import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { clockNow } from "@/lib/clock";
import { hijriCalendar } from "@/lib/hijri";
import { getSettings } from "@/lib/settings";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminUserProvider, RoleGate } from "@/components/admin/AdminUser";
import { PageEnter, PanelToaster } from "@/components/admin/PanelChrome";
import { PanelRoot, PanelThemeProvider } from "@/components/admin/PanelTheme";
import { normalizePanelTheme } from "@/lib/panel-theme";
import { PANEL_APP_ID } from "@/components/admin/menu";

// Header panel di HP berwarna krem, jadi bilah browser ikut krem.
export const viewport: Viewport = { themeColor: "#fffdf8" };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  const settings = await getSettings();
  const calendar = hijriCalendar(settings);
  return (
    <PanelThemeProvider initial={normalizePanelTheme(settings.panel.theme)}>
      <AdminUserProvider user={user} mosqueName={settings.mosque.name} calendar={calendar} hiddenDays={settings.islamicDays.hidden}>
        <PanelRoot>
          <a href="#isi-panel" className="skip">
            Lewati ke konten
          </a>
          <div className="app" id={PANEL_APP_ID}>
            <AdminSidebar
              mosqueName={settings.mosque.name}
              mosqueLogo={settings.mosque.logo}
              calendar={calendar}
              masjidNow={clockNow(settings.clock)}
            />
            <main id="isi-panel" tabIndex={-1} className="main">
              <PageEnter>
                <RoleGate>{children}</RoleGate>
              </PageEnter>
            </main>
          </div>
          <AdminNav />
          <PanelToaster />
        </PanelRoot>
      </AdminUserProvider>
    </PanelThemeProvider>
  );
}
