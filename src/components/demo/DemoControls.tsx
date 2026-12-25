"use client";

import { useState } from "react";
import {
  DEFAULT_DISPLAY_THEME, DISPLAY_THEMES, DISPLAY_THEME_LABELS, MODULE_LABELS, MODULE_TYPES,
  type DisplayTheme, type ModuleType,
} from "@/lib/types";
import {
  DEFAULT_SLIDE_LAYOUTS, LAYOUT_OPTIONS, LAYOUT_SLOT_LABELS, MODULE_LAYOUT_SLOTS, SLIDE_LAYOUTS,
  type LayoutSlot, type SlideLayouts,
} from "@/lib/layouts";
import { PortalHeader } from "@/components/PortalHeader";
import { buttonClass } from "@/components/admin/classes";
import { PanelRoot } from "@/components/admin/PanelTheme";
import type { PanelTheme } from "@/lib/panel-theme";
import { Card, LiveDot, PageHeader } from "@/components/admin/ui";

const PHASES = [
  ["normal", "Tampilan normal"],
  ["adzan", "Azan"],
  ["doa", "Doa setelah azan"],
  ["iqamah", "Hitung mundur iqamah"],
  ["shalat", "Layar saat sholat"],
  ["emergency", "Pengumuman darurat"],
] as const;

type Phase = (typeof PHASES)[number][0];

const layoutChoices = (slot: LayoutSlot) =>
  (SLIDE_LAYOUTS[slot] as readonly string[]).map(
    (layout) => [layout, (LAYOUT_OPTIONS[slot] as Record<string, { name: string }>)[layout].name] as const,
  );

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(options[e.currentTarget.selectedIndex][0])}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}

export function DemoControls({ panelTheme }: { panelTheme: PanelTheme }) {
  const [module, setModule] = useState<ModuleType>("kajian");
  const [phase, setPhase] = useState<Phase>("normal");
  const [theme, setTheme] = useState<DisplayTheme>(DEFAULT_DISPLAY_THEME);
  const [layouts, setLayouts] = useState<SlideLayouts>(DEFAULT_SLIDE_LAYOUTS);
  const slots = MODULE_LAYOUT_SLOTS[module];
  const layout = slots.map((slot) => `${slot}:${layouts[slot]}`).join(",");
  const url = `/display?${new URLSearchParams({ demo: "1", module, phase, tema: theme, ...(layout && { layout }) })}`;
  const modules = MODULE_TYPES.map((type) => [type, MODULE_LABELS[type]] as const);
  const themes = DISPLAY_THEMES.map((t) => [t, DISPLAY_THEME_LABELS[t]] as const);

  return (
    <PanelRoot theme={panelTheme}>
      <div className="main flex min-h-dvh flex-col px-4 pt-0 pb-10 sm:px-8">
        <PortalHeader />
        <main className="mx-auto w-full max-w-6xl py-8 lg:py-10">
          <PageHeader title="Simulasi layar masjid" description="Pratinjau ini memakai data contoh dan tidak mengubah TV masjid." />

          <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.8fr)_minmax(19rem,1fr)]">
            <Card title="Pratinjau" aside={<LiveDot>Simulasi</LiveDot>}>
              <div className="preview">
                <iframe title="Pratinjau layar informasi simulasi" src={url} allow="autoplay" className="absolute inset-0 size-full border-0" />
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                <a href={url} target="_blank" rel="noreferrer" className={buttonClass({ size: "sm" })}>
                  Buka layar penuh
                </a>
                <a href="/api/display/state?demo=1" target="_blank" rel="noreferrer" className={buttonClass({ size: "sm" })}>
                  Lihat API data contoh
                </a>
              </div>
            </Card>
            <Card title="Atur simulasi">
              <div className="flex flex-col gap-4">
                <Choice label="Tema layar" options={themes} value={theme} onChange={setTheme} />
                <Choice label="Konten panel" options={modules} value={module} onChange={setModule} />
                {slots.map((slot) => (
                  <Choice
                    key={slot}
                    label={`Layout ${LAYOUT_SLOT_LABELS[slot]}`}
                    options={layoutChoices(slot)}
                    value={layouts[slot] as string}
                    onChange={(value) => setLayouts((l) => ({ ...l, [slot]: value }))}
                  />
                ))}
                <Choice label="Kondisi layar" options={PHASES} value={phase} onChange={setPhase} />
              </div>
            </Card>
          </div>
          <p className="mt-6 max-w-prose text-sm leading-relaxed text-on-navy">
            Jadwal sholat adalah hasil perkiraan, bukan jadwal resmi. QRIS tidak dapat digunakan untuk pembayaran. Live
            Ka&apos;bah memutar siaran YouTube asli dari channel pihak ketiga. Perubahan admin, upload, dan sinkronisasi
            antarperangkat tidak disimulasikan.
          </p>
        </main>
      </div>
    </PanelRoot>
  );
}
