import type { Metadata, Viewport } from "next";
import { Amiri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const arabic = Amiri({ variable: "--font-amiri", subsets: ["arabic", "latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Masjid Subulussalam Al-Khoory",
  description: "Layar informasi Masjid Subulussalam Al-Khoory, Universitas Muhammadiyah Makassar",
};

export const viewport: Viewport = {
  themeColor: "#0b1c29",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${sans.variable} ${arabic.variable} h-full antialiased`}>
      {/* Ekstensi browser (mis. ColorZilla: cz-shortcut-listen) menambah atribut di body sebelum React hydrate. */}
      <body className="min-h-full" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
