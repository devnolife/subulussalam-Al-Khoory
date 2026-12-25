import Link from "next/link";
import { ArrowLeft, PanelsTopLeft } from "lucide-react";
import { buttonClass } from "@/components/admin/classes";

/**
 * Kepala halaman publik (portal, login, simulasi) di atas kanvas navy panel. Harus berada di dalam `.adm`.
 * `lazyLogo` untuk halaman 404: berkasnya ikut terkirim ke setiap rute, dan logo tanpa lazy akan di-preload di semua
 * halaman, termasuk layar TV.
 */
export function PortalHeader({
  link = { href: "/", label: "Beranda" },
  lazyLogo = false,
}: {
  link?: { href: string; label: string } | null;
  lazyLogo?: boolean;
}) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b border-gold-light/25 py-4">
      <div className="flex min-w-0 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- Logo kampus statis. */}
        <img
          src="/masjid/logo.png"
          alt=""
          loading={lazyLogo ? "lazy" : undefined}
          className="size-11 shrink-0 rounded-xl bg-white object-contain p-1.5"
        />
        <p className="text-sm leading-snug font-semibold text-on-navy">Universitas Muhammadiyah Makassar</p>
      </div>
      {link && (
        <Link href={link.href} className={`${buttonClass({ variant: "onDark", size: "sm" })} shrink-0 whitespace-nowrap`}>
          {link.href === "/" ? (
            <ArrowLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <PanelsTopLeft className="size-4 text-gold-light" strokeWidth={1.8} aria-hidden="true" />
          )}
          {link.label}
        </Link>
      )}
    </header>
  );
}
