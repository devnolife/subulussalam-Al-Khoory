import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PanelsTopLeft, Tv } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { buttonClass } from "@/components/admin/classes";
import { brandFonts } from "@/components/fonts";
import { DISPLAY_IDS } from "@/lib/types";

export const metadata: Metadata = { title: "Halaman tidak ditemukan · Masjid Subulussalam Al-Khoory" };

/**
 * Halaman 404 untuk seluruh aplikasi, termasuk alamat TV yang salah ketik (mis. /display/4).
 * Next.js menyertakan berkas ini di setiap rute, jadi tetap komponen server tanpa query database;
 * kanvas memakai warna navy bawaan, bukan tema aplikasi.
 */
export default function NotFound() {
  const demo = process.env.DEMO_MODE === "1";
  return (
    <div className={`adm ${brandFonts}`}>
      <div className="main flex min-h-dvh flex-col px-4 pt-0 pb-10 sm:px-8">
        <PortalHeader link={null} lazyLogo />
        <main className="mx-auto my-auto w-full max-w-xl py-10">
          <section className="card px-6 py-8 text-center sm:px-10" aria-labelledby="judul-404">
            <p className="font-display text-[64px] leading-none font-semibold text-gold-dark tabular-nums" aria-hidden="true">
              404
            </p>
            <h1 id="judul-404" className="mt-3 font-display text-[28px] leading-tight font-semibold">
              Halaman tidak ditemukan
            </h1>
            <p className="hint mx-auto mt-2 max-w-[40ch] text-sm">
              Alamat ini tidak ada atau sudah dipindah. Periksa kembali tautannya, atau pilih tujuan di bawah.
            </p>
            <div className="rule mx-auto mt-6 max-w-60" aria-hidden="true" />
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/" className={buttonClass({ variant: "primary" })}>
                <ArrowLeft className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                Ke beranda
              </Link>
              {!demo && (
                <Link href="/admin" className={buttonClass()}>
                  <PanelsTopLeft className="size-[18px] text-gold-dark" strokeWidth={1.8} aria-hidden="true" />
                  Panel pengurus
                </Link>
              )}
            </div>
            {!demo && (
              <nav aria-label="Layar TV" className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <span className="hint">Layar TV:</span>
                {DISPLAY_IDS.map((id) => (
                  <Link key={id} href={`/display/${id}`} className={buttonClass({ variant: "quiet", size: "sm" })}>
                    <Tv className="size-4 text-gold-dark" strokeWidth={1.8} aria-hidden="true" />
                    TV {id}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
