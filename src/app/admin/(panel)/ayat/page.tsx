"use client";

import { CrudPage } from "@/components/admin/CrudPage";
import { Pill } from "@/components/admin/ui";
import type { Verse } from "@/lib/types";

export default function AyatAdmin() {
  return (
    <CrudPage<Verse>
      resource="verses"
      title="Ayat & Hadits"
      description="Satu ayat/hadits ditampilkan bergiliran setiap hari."
      listTitle="Daftar ayat dan hadits"
      addLabel="Tambah ayat"
      emptyHelp="Ayat Al-Qur'an atau hadis tampil bergantian di slide Ayat / Hadis sebagai renungan harian."
      defaults={() => ({ arabic: "", translation: "", source: "", active: true })}
      fields={[
        { name: "arabic", label: "Teks Arab", type: "arabic", required: true },
        { name: "translation", label: "Terjemahan", type: "textarea", required: true },
        { name: "source", label: "Sumber", type: "text", placeholder: "QS. Al-Baqarah: 153 / HR. Bukhari" },
        { name: "active", label: "Aktif", type: "bool" },
      ]}
      renderItem={(v) => (
        <>
          <p dir="rtl" lang="ar" className="line-clamp-2 font-arabic text-[22px] leading-loose font-bold text-gold-dark">
            {v.arabic}
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{v.translation}</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            {v.source && <span className="text-[13px] font-bold text-gold-dark">{v.source}</span>}
            {!v.active && <Pill tone="past">Nonaktif</Pill>}
          </p>
        </>
      )}
    />
  );
}
