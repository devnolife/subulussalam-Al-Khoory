"use client";

import { useState } from "react";
import { CrudPage } from "@/components/admin/CrudPage";
import { TickerPreview } from "@/components/admin/TickerPreview";
import { Pill } from "@/components/admin/ui";
import { witaDateStr } from "@/lib/time";
import type { Announcement } from "@/lib/types";

export default function PengumumanAdmin() {
  const [today] = useState(() => witaDateStr(Date.now()));
  return (
    <CrudPage<Announcement>
      resource="announcements"
      title="Pengumuman"
      description="Tampil di running text bawah dan/atau sebagai panel."
      listTitle="Daftar pengumuman"
      addLabel="Tambah pengumuman"
      emptyHelp="Pengumuman tampil sebagai teks berjalan di bawah layar TV, sebagai slide panel, atau keduanya."
      header={(items) => <TickerPreview announcements={items} />}
      defaults={() => ({ title: "", body: "", showTicker: true, showPanel: true, active: true, endsAt: "", sort: 0 })}
      fields={[
        { name: "title", label: "Judul (opsional)", type: "text", placeholder: "Contoh: Kerja Bakti" },
        { name: "body", label: "Isi pengumuman", type: "textarea", required: true },
        { name: "showTicker", label: "Tampilkan di running text", type: "bool" },
        { name: "showPanel", label: "Tampilkan sebagai panel", type: "bool" },
        { name: "active", label: "Aktif", type: "bool" },
        { name: "endsAt", label: "Tampil sampai tanggal (opsional)", type: "date", help: "Kosongkan agar tampil terus" },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      renderItem={(a) => {
        const expired = a.endsAt && a.endsAt < today;
        return (
          <>
            {a.title && <p className="font-display text-lg leading-snug font-semibold">{a.title}</p>}
            <p className="line-clamp-3 text-sm text-ink-soft">{a.body}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {!a.active && <Pill tone="past">Nonaktif</Pill>}
              {expired && <Pill tone="danger">Kedaluwarsa</Pill>}
              {a.showTicker && <Pill>Running text</Pill>}
              {a.showPanel && <Pill>Panel</Pill>}
              {a.endsAt && <Pill tone="past">s/d {a.endsAt}</Pill>}
            </div>
          </>
        );
      }}
    />
  );
}
