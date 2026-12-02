import { El_Messiri, Reem_Kufi } from "next/font/google";

// Huruf layar TV (design-new.md bagian 20.2). Amiri untuk teks Arab sudah dimuat di layout akar.
const body = El_Messiri({ variable: "--font-tv-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const display = Reem_Kufi({ variable: "--font-tv-display", subsets: ["latin"], weight: ["400", "500", "600"] });

export const tvFonts = `${body.variable} ${display.variable}`;
