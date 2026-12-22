"use client";

import { useState } from "react";
import { useMosqueName } from "@/components/admin/AdminUser";
import { CrudPage, type Lookups } from "@/components/admin/CrudPage";
import { DateBox } from "@/components/admin/DateBox";
import { ExportButton, ShareButton, ToolBar } from "@/components/admin/share";
import { linkSpeaker, speakerName, speakerOptions } from "@/components/admin/speakers";
import { jumatText } from "@/lib/share";
import { addDays, formatDateStr, witaDateStr, witaParts } from "@/lib/time";
import type { Jumat } from "@/lib/types";

function nextFriday(): string {
  const now = Date.now();
  const diff = (5 - witaParts(now).weekday + 7) % 7;
  return addDays(witaDateStr(now), diff);
}

function JumatTools({ items, lookups, today }: { items: Jumat[]; lookups: Lookups; today: string }) {
  const mosque = useMosqueName();
  const named = items.map((j) => ({ ...j, khatib: speakerName(lookups, j.khatibSpeakerId, j.khatib) }));
  return (
    <ToolBar>
      <ShareButton text={jumatText(named, today, mosque)} emptyMessage="Belum ada jadwal Jum'at mendatang">
        Bagikan petugas terdekat
      </ShareButton>
      <ExportButton resource="jumat" />
    </ToolBar>
  );
}

export default function JumatAdmin() {
  const [today] = useState(() => witaDateStr(Date.now()));
  return (
    <CrudPage<Jumat>
      resource="jumat"
      itemLabel={(j) => `Petugas Jum'at ${formatDateStr(j.date)}`}
      title="Petugas Jum'at"
      description="Khatib, imam, dan muadzin. Hanya jadwal mendatang yang tampil di layar."
      listTitle="Jadwal petugas"
      addLabel="Tambah jadwal"
      emptyHelp="Khatib, imam, dan muadzin tampil di slide Petugas Jum'at. Setelah satu jadwal diisi, tombol Duplikat membuat jadwal sepekan berikutnya."
      lookups={["speakers"]}
      defaults={() => ({ date: nextFriday(), khatibSpeakerId: "", khatib: "", imam: "", muadzin: "", theme: "" })}
      // Petugas sering sama: salinan jatuh pada Jum'at sepekan kemudian, tema khutbah dikosongkan.
      duplicate={(j) => ({
        date: addDays(j.date, 7),
        khatibSpeakerId: j.khatibSpeakerId ?? "",
        khatib: j.khatib,
        imam: j.imam,
        muadzin: j.muadzin,
        theme: "",
      })}
      fields={[
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "khatibSpeakerId",
          label: "Khatib",
          type: "select",
          options: speakerOptions("khatibSpeakerId"),
          help: "Pilih dari daftar Pembicara agar foto khatib tampil di layar.",
        },
        { name: "khatib", label: "Nama khatib", type: "text", show: (r) => !r.khatibSpeakerId },
        { name: "imam", label: "Imam", type: "text" },
        { name: "muadzin", label: "Muadzin", type: "text" },
        { name: "theme", label: "Tema khutbah (opsional)", type: "text" },
      ]}
      prepare={(p, lookups) => linkSpeaker(p, lookups, "khatibSpeakerId", "khatib")}
      header={(items, lookups) => <JumatTools items={items} lookups={lookups} today={today} />}
      renderLead={(j) => <DateBox date={j.date} />}
      isPast={(j) => j.date < today}
      renderItem={(j, lookups) => (
        <div className="event__text">
          <p className="event__jenis">{formatDateStr(j.date)}</p>
          <p className="event__judul text-lg">Khatib: {speakerName(lookups, j.khatibSpeakerId, j.khatib) || "-"}</p>
          <p className="event__meta">
            Imam: {j.imam || "-"} · Muadzin: {j.muadzin || "-"}
            {j.theme ? ` · ${j.theme}` : ""}
          </p>
        </div>
      )}
    />
  );
}
