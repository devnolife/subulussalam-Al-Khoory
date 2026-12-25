/**
 * Nama kelas tombol panel (design-new.md §13.1). Modul ini tanpa "use client" agar bisa dipakai
 * komponen server, mis. untuk <Link> yang tampil sebagai tombol.
 * `ghost` = tombol krem bergaris (default di desain), `quiet` = tanpa latar dan garis.
 */
export type ButtonVariant = "primary" | "ghost" | "quiet" | "danger" | "gold" | "onDark";
export type ButtonSize = "md" | "sm";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "btn--primary",
  ghost: "",
  quiet: "btn--ghost",
  danger: "btn--danger",
  gold: "btn--gold",
  onDark: "btn--on-dark",
};

export function buttonClass({
  variant = "ghost",
  size = "md",
  icon = false,
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; icon?: boolean; block?: boolean } = {}): string {
  return ["btn", VARIANT_CLASS[variant], size === "sm" && "btn--sm", icon && "btn--icon", block && "btn--block"].filter(Boolean).join(" ");
}
