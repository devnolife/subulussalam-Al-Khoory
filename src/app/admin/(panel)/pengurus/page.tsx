"use client";

import { CrudPage } from "@/components/admin/CrudPage";
import { ExportButton, ToolBar } from "@/components/admin/share";
import { HexAvatar, Pill } from "@/components/admin/ui";
import type { BoardMember } from "@/lib/types";

export default function PengurusAdmin() {
  return (
    <CrudPage<BoardMember>
      resource="board_members"
      title="Pengurus Masjid"
      description="Susunan pengurus untuk modul layar “Pengurus Masjid”. Urutan kecil tampil lebih dulu."
      listTitle="Susunan pengurus"
      addLabel="Tambah pengurus"
      emptyHelp="Nama, jabatan, dan foto pengurus tampil di slide Pengurus Masjid. Tanpa foto, layar menampilkan inisial nama."
      defaults={() => ({ name: "", position: "", photo: "", active: true, sort: 0 })}
      fields={[
        { name: "name", label: "Nama", type: "text", required: true },
        { name: "position", label: "Jabatan", type: "text", placeholder: "Ketua / Sekretaris / Bendahara" },
        { name: "photo", label: "Foto (opsional)", type: "image", imageKind: "photo", help: "Tanpa foto, layar menampilkan inisial nama." },
        { name: "active", label: "Tampil di layar", type: "bool" },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      header={() => (
        <ToolBar>
          <ExportButton resource="board_members" />
        </ToolBar>
      )}
      renderItem={(m) => (
        <div className="flex items-center gap-3.5">
          <HexAvatar name={m.name} photo={m.photo || null} />
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-snug font-semibold">{m.name}</p>
            {m.position && <p className="truncate text-sm font-semibold text-gold-dark">{m.position}</p>}
            {!m.active && (
              <Pill tone="past" className="mt-1">
                Disembunyikan
              </Pill>
            )}
          </div>
        </div>
      )}
    />
  );
}
