"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, History, LogOut, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "./api";
import { useAdminUser } from "./AdminUser";
import { Button, Card, Field, HexAvatar, TextInput } from "./ui";
import { can, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/permissions";

/** Info akun yang sedang login, ganti password sendiri, dan keluar. */
export function AccountSection() {
  const user = useAdminUser();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const mismatch = confirm.length > 0 && confirm !== password;

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/auth/password", { method: "PUT", body: { current, password } });
      setCurrent("");
      setPassword("");
      setConfirm("");
      toast.success("Password berhasil diganti. Perangkat lain otomatis keluar.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <Card title="Akun saya">
      <div className="flex items-center gap-3.5">
        <HexAvatar name={user.name || user.username} photo={null} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-semibold">{user.name || user.username}</p>
          <p className="text-sm text-ink-muted">
            @{user.username} · <span className="font-bold text-gold-dark">{ROLE_LABELS[user.role]}</span>
          </p>
        </div>
      </div>
      <p className="hint mt-2">{ROLE_DESCRIPTIONS[user.role]}</p>
      <Button variant="ghost" size="sm" onClick={logout} className="mt-3">
        <LogOut className="size-4" strokeWidth={1.8} aria-hidden="true" /> Keluar
      </Button>
      <details className="group item mt-4 p-0">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
          Ganti password saya
          <ChevronRight className="size-5 text-gold-dark transition-transform group-open:rotate-90" strokeWidth={1.8} aria-hidden="true" />
        </summary>
        <form onSubmit={changePassword} className="flex flex-col gap-4 border-t border-sand p-4">
          <Field label="Password saat ini">
            <TextInput type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
          </Field>
          <Field label="Password baru" help="Minimal 8 karakter. Perangkat lain yang memakai akun ini akan otomatis keluar.">
            <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label="Ulangi password baru" error={mismatch ? "Password baru tidak sama" : undefined}>
            <TextInput
              type="password"
              value={confirm}
              aria-invalid={mismatch || undefined}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
          </Field>
          <Button type="submit" block disabled={!current || password.length < 8 || confirm !== password} loading={saving}>
            Ganti password
          </Button>
        </form>
      </details>
    </Card>
  );
}

const ADMIN_LINKS = [
  { href: "/admin/pengguna", label: "Pengguna", desc: "Akun pengurus, peran, dan reset password", icon: UsersRound },
  { href: "/admin/riwayat", label: "Riwayat aktivitas", desc: "Siapa mengubah apa dan kapan", icon: History },
] as const;

export function AdminLinks() {
  const { role } = useAdminUser();
  if (!can(role, "users")) return null;
  return (
    <Card title="Administrasi">
      <ul className="flex flex-col gap-2.5">
        {ADMIN_LINKS.map(({ href, label, desc, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="item flex items-center gap-3 transition-colors">
              <Icon className="size-[22px] shrink-0 text-ornament" strokeWidth={1.8} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{label}</span>
                <span className="block text-[13px] text-ink-muted">{desc}</span>
              </span>
              <ChevronRight className="size-5 text-gold-dark" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}