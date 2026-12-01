import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { buttonClass } from "@/components/admin/classes";
import { Card } from "@/components/admin/ui";

/** Kartu beranda: judul berbelah ketupat, catatan singkat, dan tautan aksi kecil di kanan. */
export function Panel({
  title,
  meta,
  action,
  aside,
  children,
}: {
  title: string;
  meta?: string;
  action?: { href: string; label: string } | null;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card
      title={title}
      note={meta}
      aside={
        (aside || action) && (
          <>
            {aside}
            {action && (
              <Link href={action.href} className={buttonClass({ size: "sm" })}>
                {action.label}
              </Link>
            )}
          </>
        )
      }
    >
      {children}
    </Card>
  );
}

/** Tile angka di board grid-line (design-new.md §13.4). `dark` untuk satu angka terpenting. */
export function Stat({
  label,
  value,
  note,
  icon: Icon,
  dark,
  valueClassName = "",
  href,
}: {
  label: string;
  value: string;
  note?: string;
  icon?: LucideIcon;
  dark?: boolean;
  valueClassName?: string;
  href?: string | null;
}) {
  const body = (
    <>
      <span className="stat__label">
        {Icon && <Icon className="ic size-4" strokeWidth={1.8} aria-hidden="true" />}
        {label}
      </span>
      <b className={`stat__value ${valueClassName}`} title={value}>
        {value}
      </b>
      {note && <small>{note}</small>}
    </>
  );
  const cls = `stat ${dark ? "stat--dark" : ""}`;
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
