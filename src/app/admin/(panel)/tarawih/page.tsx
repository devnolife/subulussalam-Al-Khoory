"use client";

import { useState } from "react";
import { CrudPage } from "@/components/admin/CrudPage";
import { DateBox } from "@/components/admin/DateBox";
import { ExportButton, ToolBar } from "@/components/admin/share";
import { linkSpeaker, speakerName, speakerOptions } from "@/components/admin/speakers";
import { WEEKDAYS, weekdayOf } from "@/lib/kajian";
import { addDays, formatDateStr, witaDateStr } from "@/lib/time";
import type { Tarawih } from "@/lib/types";

export default function TarawihAdmin() {
  const [today] = useState(() => witaDateStr(Date.now()));
  return (
    <CrudPage<Tarawih>
      resource="tarawih"
      itemLabel={(t) => `Tarawih ${formatDateStr(t.date)}`}
      title="Petugas Tarawih"
      description="Imam dan penceramah tiap malam Ramadhan. Tanggal diisi hari ketika tarawih dikerjakan pada malamnya."
      listTitle="Jadwal petugas"
      addLabel="Tambah jadwal"
      emptyHelp="Imam dan penceramah tiap malam tampil di slide Ramadhan & Hari Raya. Setelah satu jadwal diisi, tombol Duplikat membuat jadwal malam berikutnya."
      lookups={["speakers"]}
      defaults={() => ({ date: today, imam: "", speakerId: "", speaker: "", theme: "" })}
      // Salinan untuk malam berikutnya, tema ceramah dikosongkan.
      duplicate={(t) => ({ date: addDays(t.date, 1), imam: t.imam, speakerId: t.speakerId ?? "", speaker: t.speaker, theme: "" })}
      fields={[
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "imam", label: "Imam", type: "text" },
        { name: "speakerId", label: "Penceramah", type: "select", options: speakerOptions("speakerId") },
        { name: "speaker", label: "Nama penceramah", type: "text", show: (r) => !r.speakerId, placeholder: "Ustadz ..." },
        { name: "theme", label: "Tema ceramah (opsional)", type: "text" },
      ]}
      prepare={(p, lookups) => linkSpeaker(p, lookups, "speakerId", "speaker")}
      header={() => (
        <ToolBar>
          <ExportButton resource="tarawih" />
        </ToolBar>
      )}
      renderLead={(t) => <DateBox date={t.date} />}
      isPast={(t) => t.date < today}
      renderItem={(t, lookups) => {
        const speaker = speakerName(lookups, t.speakerId, t.speaker);
        return (
          <div className="event__text">
            <p className="event__jenis">
              {WEEKDAYS[weekdayOf(t.date)]}, {formatDateStr(t.date)}
            </p>
            <p className="event__judul text-lg">Imam: {t.imam || "-"}</p>
            <p className="event__meta">
              Ceramah: {speaker || "-"}
              {t.theme ? ` · ${t.theme}` : ""}
            </p>
          </div>
        );
      }}
    />
  );
}
