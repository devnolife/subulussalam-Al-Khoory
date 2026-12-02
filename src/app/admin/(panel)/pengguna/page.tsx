"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { useAdminUser } from "@/components/admin/AdminUser";
import { Button, Card, Field, FormError, HexAvatar, PageHeader, Pill, Select, Sheet, Skeleton, TextInput, Toggle } from "@/components/admin/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES, type Role } from "@/lib/permissions";
import type { UserRow } from "@/lib/users";

type Draft = { id?: number; username: string; name: string; role: Role; active: boolean; password: string };

const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: `${ROLE_LABELS[r]} — ${ROLE_DESCRIPTIONS[r]}` }));

const formatTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Belum pernah";

export default function PenggunaPage() {
  const me = useAdminUser();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(() => {
    api<UserRow[]>("/api/admin/users")
      .then(setUsers)
      .catch((e) => toast.error(e.message));
  }, []);

  useEffect(load, [load]);

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const edit = (values: Draft) => {
    setSaveError("");
    setDraft(values);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setSaveError("");
    try {
      if (draft.id) {
        const { name, role, active, password } = draft;
        await api(`/api/admin/users/${draft.id}`, { method: "PUT", body: { name, role, active, ...(password ? { password } : {}) } });
        toast.success(password ? "Akun diperbarui dan password direset" : "Akun diperbarui");
      } else {
        const { username, name, role, password } = draft;
        await api("/api/admin/users", { method: "POST", body: { username, name, role, password } });
        toast.success("Pengguna ditambahkan");
      }
      setDraft(null);
      load();
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const isNew = !!draft && !draft.id;
  const formId = useId();
  const invalid = !!draft && ((isNew && !draft.username.trim()) || (isNew ? draft.password.length < 8 : !!draft.password && draft.password.length < 8));

  return (
    <div>
      <PageHeader title="Pengguna" description="Akun pengurus yang bisa masuk panel ini." />
      <Card
        title="Daftar pengguna"
        aside={
          <>
            {users && <span className="muted">{users.length} akun</span>}
            <Button onClick={() => edit({ username: "", name: "", role: "konten", active: true, password: "" })}>
              <Plus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Tambah pengguna
            </Button>
          </>
        }
      >
        {!users ? (
          <div className="people">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
        ) : (
          <ul className="people">
            {users.map((u, i) => (
              <li key={u.id} className={`person ${u.active ? "" : "opacity-60"}`}>
                <div className="person__top">
                  <HexAvatar name={u.name || u.username} photo={null} />
                  <span className="person__no">#{i + 1}</span>
                  <div className="person__actions">
                    <Button variant="ghost" size="sm" icon onClick={() => edit({ ...u, password: "" })} aria-label={`Ubah ${u.username}`} title="Ubah">
                      <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold">
                    {u.name || u.username}
                    {u.id === me.id && <span className="ml-2 font-body text-[13px] font-semibold text-ink-muted">(Anda)</span>}
                  </p>
                  <p className="text-sm text-ink-muted">@{u.username}</p>
                </div>
                <p className="flex flex-wrap gap-1.5">
                  <Pill>{ROLE_LABELS[u.role]}</Pill>
                  {!u.active && <Pill tone="danger">Nonaktif</Pill>}
                </p>
                <p className="hint">Login terakhir: {formatTime(u.lastLoginAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={isNew ? "Tambah pengguna" : `Ubah @${draft?.username ?? ""}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Batal
            </Button>
            <Button type="submit" form={formId} loading={saving} disabled={invalid}>
              {isNew ? "Tambah pengguna" : "Simpan perubahan"}
            </Button>
          </>
        }
      >
        {draft && (
          <form
            id={formId}
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {isNew && (
              <Field label="Nama pengguna" help="Dipakai untuk login. 3–32 karakter: huruf kecil, angka, titik, minus, atau garis bawah.">
                <TextInput
                  value={draft.username}
                  onChange={(e) => set({ username: e.target.value.toLowerCase() })}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="mis. bendahara"
                />
              </Field>
            )}
            <Field label="Nama lengkap">
              <TextInput value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="mis. Ust. Ahmad" />
            </Field>
            <Field label="Peran">
              <Select value={draft.role} onChange={(e) => set({ role: e.target.value as Role })} options={ROLE_OPTIONS} />
            </Field>
            {!isNew && draft.id !== me.id && (
              <Toggle label="Akun aktif (bisa login)" checked={draft.active} onChange={(active) => set({ active })} />
            )}
            <Field
              label={isNew ? "Password awal" : "Reset password (opsional)"}
              help={
                isNew
                  ? "Minimal 8 karakter. Sampaikan ke pengurus yang bersangkutan, lalu minta diganti lewat Pengaturan."
                  : "Kosongkan bila tidak direset. Bila diisi, akun ini otomatis keluar dari semua perangkat."
              }
            >
              <TextInput type="password" value={draft.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" />
            </Field>
            <FormError message={saveError} />
          </form>
        )}
      </Sheet>
    </div>
  );
}