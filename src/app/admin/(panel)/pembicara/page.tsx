"use client";

import { CrudPage } from "@/components/admin/CrudPage";
import { HexAvatar, Pill } from "@/components/admin/ui";
import type { Speaker } from "@/lib/types";

export default function PembicaraAdmin() {
  return (
    <CrudPage<Speaker>
      resource="speakers"
      title="Pembicara"
      description="Ustadz, khatib, dan pemateri. Pilih dari daftar ini saat mengisi kajian, petugas Jumat, atau tarawih agar foto tampil di layar."
      listTitle="Daftar pembicara"
      addLabel="Tambah pembicara"
      emptyHelp="Daftar ustadz, khatib, dan pemateri. Setelah diisi, pilih namanya saat mengisi kajian, petugas Jum'at, atau tarawih agar foto dan namanya tampil di TV."
      defaults={() => ({ name: "", profile: "", photo: "", active: true, sort: 0 })}
      fields={[
        { name: "name", label: "Nama", type: "text", required: true, placeholder: "Ustadz ..." },
        {
          name: "profile",
          label: "Profil singkat (opsional)",
          type: "text",
          placeholder: "Pengajar tafsir, alumni ...",
          help: "Satu baris, tampil di bawah nama. Jangan isi nomor telepon.",
        },
        { name: "photo", label: "Foto (opsional)", type: "image", imageKind: "photo", help: "Foto wajah tegak, akan dipotong persegi." },
        { name: "active", label: "Aktif", type: "bool" },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      renderItem={(s) => (
        <div className="flex items-center gap-3.5">
          <HexAvatar name={s.name} photo={s.photo || null} />
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-snug font-semibold">{s.name}</p>
            {s.profile && <p className="truncate text-sm text-ink-muted">{s.profile}</p>}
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
