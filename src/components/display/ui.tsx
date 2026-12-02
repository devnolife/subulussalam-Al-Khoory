import { useEffect, useState } from "react";

const HONORIFIC = /^(ustadzah|ustadz|ustazah|ustaz|ust|kh|hj|h|dr|drs|prof|ir)\.?\s+/i;

/** Dua huruf awal nama tanpa gelar, mis. "Ustadz Ahmad Fauzi" → "AF", "Mursalim, S.Pd." → "M". */
export function initials(name: string): string {
  // Gelar akademik ditulis di belakang koma, jadi hanya bagian sebelum koma pertama yang dipakai.
  let rest = name.split(",")[0].trim();
  for (let prev = ""; prev !== rest; ) {
    prev = rest;
    rest = rest.replace(HONORIFIC, "");
  }
  const words = rest.split(/\s+/).filter((w) => /^\p{L}/u.test(w));
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** Halaman yang sedang tampil bila isi modul dibagi beberapa halaman, berganti tiap `perPageSec`. */
export function usePager(pages: number, perPageSec: number): number {
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (pages <= 1) return;
    const iv = setInterval(() => setPage((p) => (p + 1) % pages), perPageSec * 1000);
    return () => clearInterval(iv);
  }, [pages, perPageSec]);
  return page % Math.max(1, pages);
}
