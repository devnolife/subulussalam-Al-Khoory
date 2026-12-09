import { El_Messiri, Reem_Kufi } from "next/font/google";

/**
 * Huruf panel pengurus (design-new.md §5) dan layar TV (§20.3) dalam satu modul. Keduanya memakai keluarga yang sama,
 * jadi satu berkas CSS huruf melayani semua halaman, termasuk not-found.tsx yang ikut terkirim ke setiap rute.
 * Amiri untuk teks Arab dimuat di layout akar.
 */
const body = El_Messiri({ variable: "--font-messiri", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const display = Reem_Kufi({ variable: "--font-reem", subsets: ["latin"], weight: ["400", "500", "600"] });

export const brandFonts = `${body.variable} ${display.variable}`;
