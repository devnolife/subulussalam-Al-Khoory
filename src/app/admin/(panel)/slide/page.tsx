"use client";

import { CrudPage } from "@/components/admin/CrudPage";
import { Pill } from "@/components/admin/ui";
import type { Slide } from "@/lib/types";

export default function SlideAdmin() {
  return (
    <CrudPage<Slide>
      resource="slides"
      itemLabel={(s) => s.caption || "Poster"}
      title="Slide Poster"
      description="Poster kegiatan. Gambar dikompres otomatis; rasio 16:9 paling pas di layar."
      listTitle="Daftar poster"
      addLabel="Tambah poster"
      emptyHelp="Gambar kegiatan tampil di slide Poster. Ukuran terbaik 16:9, misalnya 1920×1080 piksel."
      defaults={() => ({ image: "", caption: "", active: true, sort: 0 })}
      fields={[
        { name: "image", label: "Gambar poster", type: "image", required: true },
        { name: "caption", label: "Keterangan (opsional)", type: "text" },
        { name: "active", label: "Aktif", type: "bool" },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      renderItem={(s) => (
        <div className="flex gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.image} alt="" className="h-16 w-28 shrink-0 rounded-[10px] border-[1.5px] border-sand bg-[#f3ead8] object-cover" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold">{s.caption || "Tanpa keterangan"}</p>
            {!s.active && (
              <Pill tone="past" className="mt-1">
                Nonaktif
              </Pill>
            )}
          </div>
        </div>
      )}
    />
  );
}
