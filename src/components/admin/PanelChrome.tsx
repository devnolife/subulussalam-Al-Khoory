"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { Toaster } from "sonner";

const icon = (Glyph: typeof Info) => <Glyph className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />;

/** Toast gelap di bawah tengah (design-new.md §13.25); di HP berada di atas navigasi bawah. */
export function PanelToaster() {
  return (
    <Toaster
      position="bottom-center"
      offset={{ bottom: 110 }}
      mobileOffset={{ bottom: 84, left: 16, right: 16 }}
      style={{ "--width": "min(600px, calc(100vw - 32px))" } as React.CSSProperties}
      icons={{ success: icon(CircleCheck), error: icon(CircleAlert), info: icon(Info), warning: icon(TriangleAlert) }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "toast",
          error: "toast--error",
          icon: "toast__icon",
          description: "toast__desc",
          actionButton: "toast__btn",
          cancelButton: "toast__btn",
        },
      }}
    />
  );
}

/** Animasi masuk halaman hanya saat berpindah halaman, bukan saat render ulang. */
export function PageEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="page--enter">
      {children}
    </div>
  );
}
