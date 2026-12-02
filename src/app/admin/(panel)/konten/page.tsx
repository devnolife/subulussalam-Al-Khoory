import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CONTENT_MENU, FINANCE_MENU, canOpen, type MenuItem } from "@/components/admin/menu";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { currentUser } from "@/lib/auth";

const SECTIONS = [
  { title: "Konten layar", items: CONTENT_MENU },
  { title: "Keuangan", items: FINANCE_MENU },
];

function MenuGrid({ items }: { items: MenuItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(({ href, label, desc, icon: Icon }) => (
        <li key={href}>
          <Link href={href} className="item flex h-full items-center gap-3.5 transition-colors">
            <Icon className="size-[22px] shrink-0 text-ornament" strokeWidth={1.8} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{label}</span>
              <span className="mt-0.5 block text-sm leading-snug text-ink-muted">{desc}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-gold-dark" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function KontenPage() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  const sections = SECTIONS.map((s) => ({ ...s, items: s.items.filter((i) => canOpen(user.role, i.href)) })).filter((s) => s.items.length > 0);
  return (
    <div>
      <PageHeader title="Konten" description="Semua isi yang tampil di layar TV, dikelompokkan per jenis." />
      {sections.length === 0 ? (
        <EmptyState className="border-gold-light/35 text-on-navy">Tidak ada menu konten untuk peran akun Anda.</EmptyState>
      ) : (
        <div className="page">
          {sections.map((s) => (
            <Card key={s.title} title={s.title}>
              <MenuGrid items={s.items} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}