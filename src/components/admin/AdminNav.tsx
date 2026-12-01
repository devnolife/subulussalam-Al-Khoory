"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LayoutGrid, X } from "lucide-react";
import { activeHref } from "@/lib/nav";
import { useAdminUser } from "./AdminUser";
import { HOME_HREF, PANEL_APP_ID, bottomTabsFor, menuFor } from "./menu";
import { Button } from "./ui";

/**
 * Navigasi bawah untuk HP dan tablet (≤1024px): empat halaman utama + tombol "Lainnya"
 * yang membuka sheet berisi menu sisanya (design-new.md §13.26).
 */
export function AdminNav() {
  const pathname = usePathname();
  const { role } = useAdminUser();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const sheetId = useId();
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  const tabs = bottomTabsFor(role);
  const tabHrefs = new Set(tabs.map((t) => t.href));
  const groups = menuFor(role)
    .map((g) => ({ ...g, items: g.items.filter((i) => !tabHrefs.has(i.href)) }))
    .filter((g) => g.items.length > 0);
  const all = [...tabs.map((t) => t.href), ...groups.flatMap((g) => g.items.map((i) => i.href))];
  const active = activeHref(pathname, all, [HOME_HREF]);
  const moreCurrent = !!active && !tabHrefs.has(active);

  // Pindah halaman menutup sheet.
  if (open && openedAt !== pathname) setOpen(false);

  /** Tutup sheet dan kembalikan fokus ke tombol "Lainnya" agar fokus tidak jatuh ke <body>. */
  const close = () => {
    setOpen(false);
    moreRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const app = document.getElementById(PANEL_APP_ID);
    // Sheet hanya ada di layar ≤1024px; bila layar melebar (mis. tablet diputar), tutup agar panel tidak tetap inert.
    const narrow = window.matchMedia("(max-width: 1024px)");
    if (!narrow.matches) return;
    app?.setAttribute("inert", "");
    const target = sheetRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? sheetRef.current?.querySelector<HTMLElement>("a");
    target?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
      }
    };
    const onResize = (e: MediaQueryListEvent) => {
      if (!e.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    narrow.addEventListener("change", onResize);
    return () => {
      app?.removeAttribute("inert");
      document.removeEventListener("keydown", onKey);
      narrow.removeEventListener("change", onResize);
    };
  }, [open]);

  const toggle = () => {
    setOpenedAt(pathname);
    setOpen((v) => !v);
  };

  return (
    <>
      {groups.length > 0 && (
        <>
          <div className={`sheet-scrim ${open ? "is-open" : ""}`} onClick={close} aria-hidden="true" />
          <section
            ref={sheetRef}
            id={sheetId}
            className={`sheet ${open ? "is-open" : ""}`}
            aria-labelledby={titleId}
            inert={!open}
          >
            <header className="sheet__head">
              <h2 id={titleId}>Menu lainnya</h2>
              <Button variant="quiet" icon onClick={close} aria-label="Tutup menu lainnya">
                <X className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </Button>
            </header>
            <nav aria-label="Menu lainnya">
              {groups.map((group, index) => (
                <div key={group.label ?? index}>
                  {group.label && <p className="sheet__group">{group.label}</p>}
                  <div className="sheet__grid">
                    {group.items.map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="sheet__item" onClick={() => setOpen(false)}>
                        <Icon className="ic size-[22px]" strokeWidth={1.8} aria-hidden="true" />
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </section>
        </>
      )}
      <nav aria-label="Menu utama" className="bnav">
        {tabs.map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="bnav__item">
            <span className="bnav__icon">
              <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="bnav__label">{short}</span>
          </Link>
        ))}
        {groups.length > 0 && (
          <button
            ref={moreRef}
            type="button"
            className={`bnav__item ${moreCurrent ? "is-current" : ""}`}
            aria-expanded={open}
            aria-controls={sheetId}
            onClick={toggle}
          >
            <span className="bnav__icon">
              <LayoutGrid className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="bnav__label">Lainnya</span>
          </button>
        )}
      </nav>
    </>
  );
}
