import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, MapPin, MonitorPlay, Tv } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PanelRoot } from "@/components/admin/PanelTheme";
import { getPanelTheme } from "@/lib/settings";
import { MosqueLogo } from "@/components/MosqueLogo";
import { DISPLAY_IDS } from "@/lib/types";

/** Satu pilihan layar: kotak putih berikon emas di dalam kartu krem. */
function ScreenLink({ href, title, icon: Icon }: { href: string; title: string; icon: typeof Tv }) {
  return (
    <Link href={href} className="item flex min-h-16 items-center gap-3.5 transition-colors">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ornament/15 text-gold-dark" aria-hidden="true">
        <Icon className="size-[22px]" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1 font-display text-xl font-semibold tabular-nums">{title}</span>
      <ArrowRight className="size-5 shrink-0 text-gold-dark" strokeWidth={1.8} aria-hidden="true" />
    </Link>
  );
}

export default async function Home() {
  await connection();
  const demo = process.env.DEMO_MODE === "1";
  const theme = await getPanelTheme();
  return (
    <PanelRoot theme={theme}>
      <div className="main flex min-h-dvh flex-col px-4 pt-0 pb-10 sm:px-8">
        <PortalHeader link={demo ? null : { href: "/admin", label: "Panel pengurus" }} />
        <main className="mx-auto my-auto w-full max-w-6xl py-6 md:py-10">
          <div className="grid overflow-hidden rounded-[24px] border-2 border-sand-strong bg-cream-2 text-ink lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="relative isolate min-h-[22rem] overflow-hidden bg-navy-dark sm:min-h-[26rem] lg:min-h-[34rem]">
              <Image
                src="/masjid/slide/masjid-subulussalam-al-khoory.jpg"
                alt="Kubah biru Masjid Subulussalam Al-Khoory di tengah kampus"
                fill
                sizes="(min-width: 1152px) 640px, (min-width: 1024px) 56vw, 100vw"
                loading="eager"
                className="-z-10 object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-deep via-navy-deep/85 to-transparent px-6 pt-24 pb-7 text-white sm:px-9 sm:pb-9">
                <h1 className="max-w-[16ch] font-display text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.08] font-semibold text-balance">
                  Masjid Subulussalam <span className="whitespace-nowrap">Al-Khoory</span>
                </h1>
                <p className="mt-3 flex items-center gap-2 text-sm leading-snug text-gold-light sm:text-base">
                  <MapPin className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  Jl. Sultan Alauddin No. 259, Makassar
                </p>
              </div>
            </div>

            <section aria-labelledby="pilih-layar" className="flex flex-col justify-center px-5 py-7 sm:px-9 sm:py-9">
              <MosqueLogo className="brand__logo mb-3 size-14" />
              <h2 id="pilih-layar" className="font-display text-[28px] leading-tight font-semibold">
                {demo ? "Simulasi layar" : "Pilih layar TV"}
              </h2>
              <p className="hint mt-1.5 text-sm">
                {demo
                  ? "Simulasi memakai data contoh. Panel pengurus tidak tersedia."
                  : "Buka di browser TV, lalu jadikan layar penuh (F11) atau mode kiosk."}
              </p>
              <div className="rule mt-5" aria-hidden="true" />
              {demo ? (
                <nav aria-label="Simulasi" className="mt-6 flex flex-col gap-2.5">
                  <ScreenLink href="/demo" title="Simulasi layar" icon={MonitorPlay} />
                  <ScreenLink href="/display?demo=1&module=kabah" title="Layar TV penuh" icon={Tv} />
                </nav>
              ) : (
                <nav aria-label="Pilih layar TV" className="mt-6 flex flex-col gap-2.5">
                  {DISPLAY_IDS.map((id) => (
                    <ScreenLink key={id} href={`/display/${id}`} title={`TV ${id}`} icon={Tv} />
                  ))}
                </nav>
              )}
            </section>
          </div>
        </main>
      </div>
    </PanelRoot>
  );
}
