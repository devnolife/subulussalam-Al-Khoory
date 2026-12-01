import { El_Messiri, Reem_Kufi } from "next/font/google";

// Huruf panel pengurus (design-new.md §5). Dimuat hanya di halaman panel, bukan di layar TV.
const body = El_Messiri({ variable: "--font-messiri", subsets: ["latin"], weight: ["400", "600", "700"] });
const display = Reem_Kufi({ variable: "--font-reem", subsets: ["latin"], weight: ["500", "600"] });

export const panelFonts = `${body.variable} ${display.variable}`;
