import { CalendarDays } from "lucide-react";
import { shortMonthLabel } from "@/lib/time";

/** Kotak tanggal emas (design-new.md §13.12); kegiatan tanpa tanggal tampil sebagai "Rutin". */
export function DateBox({ date }: { date: string | null }) {
  if (!date) {
    return (
      <span className="datebox datebox--rutin">
        <CalendarDays className="size-6" strokeWidth={1.8} aria-hidden="true" />
        <span>Rutin</span>
      </span>
    );
  }
  return (
    <time dateTime={date} className="datebox">
      <b>{Number(date.slice(8, 10))}</b>
      <span>{shortMonthLabel(date)}</span>
    </time>
  );
}
