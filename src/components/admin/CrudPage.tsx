"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type ImageKind } from "./api";
import { commitDelete, isPendingDelete, onDeleteRestored, scheduleDelete, undoDelete } from "./pendingDelete";
import { BackLink, Button, Card, EmptyState, Field, FormError, ImageField, PageHeader, Select, Sheet, Skeleton, TextArea, TextInput, Toggle } from "./ui";

export type Option = { value: string; label: string };
type Row = { id: number } & Record<string, unknown>;
/** Data resource lain yang dimuat sekali (mis. kategori untuk pilihan select). */
export type Lookups = Record<string, Row[]>;

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "arabic" | "date" | "time" | "number" | "bool" | "select" | "image";
  options?: Option[] | ((record: Record<string, unknown>, lookups: Lookups) => Option[]);
  /** Field hanya tampil bila bernilai true untuk data yang sedang diisi. */
  show?: (record: Record<string, unknown>) => boolean;
  placeholder?: string;
  help?: string;
  /** Jenis kompresi untuk field gambar (default poster). */
  imageKind?: ImageKind;
};

/** Lama toast "Urungkan" setelah hapus; DELETE baru dikirim setelah toast hilang. */
const UNDO_MS = 6000;

const LABEL_KEYS = ["title", "name", "caption", "source", "description", "body"];

/** Nama baris untuk toast dan label tombol, mis. judul pengumuman atau nama pengurus. */
function defaultLabel(item: Row): string {
  for (const key of LABEL_KEYS) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "Data";
}

const shorten = (text: string) => (text.length > 40 ? `${text.slice(0, 40).trimEnd()}…` : text);

/** Halaman daftar + form tambah/ubah/hapus yang dipakai semua modul konten. */
export function CrudPage<T extends Row>({
  resource,
  title,
  description,
  listTitle,
  addLabel = "Tambah",
  layout = "grid",
  back,
  fields,
  defaults,
  renderItem,
  renderLead,
  isPast,
  header,
  lookups,
  prepare,
  itemLabel = defaultLabel,
}: {
  resource: string;
  title: string;
  description?: string;
  /** Judul kartu daftar, mis. "Daftar pengumuman". */
  listTitle?: string;
  /** Label tombol tambah di kepala kartu daftar. */
  addLabel?: string;
  /** `grid` = kotak berdampingan, `list` = baris bertumpuk (mis. transaksi kas). */
  layout?: "grid" | "list";
  /** Tautan kembali di atas judul halaman. */
  back?: { href: string; label: string };
  fields: FieldDef[];
  defaults: () => Record<string, unknown>;
  renderItem: (item: T, lookups: Lookups) => ReactNode;
  /** Kolom kiri tiap baris, mis. kotak tanggal (`DateBox`). */
  renderLead?: (item: T) => ReactNode;
  /** Data yang sudah lewat dipindah ke bagian "Sudah lewat" di bawah dan dibuat redup (design-new.md §13.16). */
  isPast?: (item: T) => boolean;
  header?: (items: T[], lookups: Lookups) => ReactNode;
  /** Resource lain yang perlu dimuat, tersedia di `lookups[nama]`. */
  lookups?: string[];
  /** Merapikan data sebelum disimpan. */
  prepare?: (payload: Record<string, unknown>, lookups: Lookups) => Record<string, unknown>;
  /** Nama baris untuk toast hapus dan label tombol; bawaan memakai judul/nama/keterangan. */
  itemLabel?: (item: T) => string;
}) {
  const [items, setItems] = useState<T[] | null>(null);
  const [lookupData, setLookupData] = useState<Lookups>({});
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const lookupKey = (lookups ?? []).join(",");
  const addId = useId();
  // Baris yang sedang menunggu "Urungkan" tidak ditampilkan walau masih ada di server.
  const visible = useCallback((list: T[]) => list.filter((i) => !isPendingDelete(resource, i.id)), [resource]);

  const load = useCallback(async () => {
    try {
      setItems(visible(await api<T[]>(`/api/admin/${resource}`)));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [resource, visible]);

  useEffect(
    () =>
      onDeleteRestored((p) => {
        if (p.resource !== resource) return;
        setItems((list) => {
          if (!list || list.some((i) => i.id === p.id)) return list;
          const next = [...list];
          next.splice(Math.min(p.index, next.length), 0, p.item as T);
          return next;
        });
      }),
    [resource],
  );

  useEffect(() => {
    let alive = true;
    const names = lookupKey ? lookupKey.split(",") : [];
    Promise.all([api<T[]>(`/api/admin/${resource}`), Promise.all(names.map((n) => api<Row[]>(`/api/admin/${n}`)))])
      .then(([d, extra]) => {
        if (!alive) return;
        setItems(visible(d));
        setLookupData(Object.fromEntries(names.map((n, i) => [n, extra[i]])));
      })
      .catch((e: Error) => toast.error(e.message));
    return () => {
      alive = false;
    };
  }, [resource, lookupKey, visible]);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setSaveError("");
    try {
      const { id, ...body } = editing;
      const raw = Object.fromEntries(fields.map((f) => [f.name, body[f.name]]));
      const payload = prepare ? prepare(raw, lookupData) : raw;
      if (id) await api(`/api/admin/${resource}/${id}`, { method: "PUT", body: payload });
      else await api(`/api/admin/${resource}`, { method: "POST", body: payload });
      toast.success("Tersimpan & tampil di layar");
      setEditing(null);
      load();
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  // Tanpa dialog konfirmasi: baris langsung hilang dan bisa dikembalikan lewat toast "Urungkan".
  const remove = (item: T) => {
    const index = Math.max(0, items?.findIndex((i) => i.id === item.id) ?? 0);
    setItems((list) => list?.filter((i) => i.id !== item.id) ?? list);
    const key = scheduleDelete({ resource, id: item.id, item, index });
    const name = shorten(itemLabel(item));
    const commit = () => commitDelete(key).catch((e: Error) => toast.error(`“${name}” gagal dihapus. ${e.message}`));
    toast(`“${name}” dihapus.`, {
      duration: UNDO_MS,
      action: { label: "Urungkan", onClick: () => undoDelete(key) },
      onAutoClose: commit,
      onDismiss: commit,
    });
    document.getElementById(addId)?.focus();
  };

  const set = (name: string, value: unknown) => setEditing((e) => (e ? { ...e, [name]: value } : e));
  const edit = (values: Record<string, unknown>) => {
    setSaveError("");
    setEditing(values);
  };

  const formId = useId();
  const count = items?.length ?? 0;
  const listClass = layout === "list" ? "grid gap-2.5" : "grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3";
  const upcoming = items && isPast ? items.filter((i) => !isPast(i)) : (items ?? []);
  const past = items && isPast ? items.filter(isPast) : [];

  const row = (item: T, pastRow: boolean) => {
    const name = shorten(itemLabel(item));
    return (
      <li
        key={item.id}
        className={`item flex h-full gap-3 ${renderLead ? "items-center" : "items-start"}${pastRow ? " is-past" : ""}`}
      >
        {renderLead?.(item)}
        <div className="min-w-0 flex-1">{renderItem(item, lookupData)}</div>
        <div className="item__actions flex shrink-0 gap-1.5">
          <Button variant="ghost" size="sm" icon onClick={() => edit({ ...item })} aria-label={`Ubah ${name}`} title="Ubah">
            <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </Button>
          <Button variant="danger" size="sm" icon onClick={() => remove(item)} aria-label={`Hapus ${name}`} title="Hapus">
            <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </Button>
        </div>
      </li>
    );
  };

  return (
    <div>
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <PageHeader title={title} description={description} />
      <div className="page">
        {items && header?.(items, lookupData)}
        <Card
          title={listTitle ?? title}
          aside={
            <>
              {items && <span className="muted">{count} item</span>}
              <Button id={addId} onClick={() => edit(defaults())}>
                <Plus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> {addLabel}
              </Button>
            </>
          }
        >
          {!items ? (
            <div className={listClass}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState>Belum ada data. Pilih &ldquo;{addLabel}&rdquo; untuk mulai.</EmptyState>
          ) : (
            <>
              {upcoming.length > 0 ? (
                <ul className={listClass}>{upcoming.map((item) => row(item, false))}</ul>
              ) : (
                <EmptyState>Belum ada jadwal mendatang. Pilih &ldquo;{addLabel}&rdquo; untuk menambah.</EmptyState>
              )}
              {past.length > 0 && (
                <>
                  <h3 className="section-label">Sudah lewat · tidak tampil di layar</h3>
                  <ul className={listClass}>{past.map((item) => row(item, true))}</ul>
                </>
              )}
            </>
          )}
        </Card>
      </div>

      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Ubah ${title}` : `Tambah ${title}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit" form={formId} loading={saving}>
              Simpan
            </Button>
          </>
        }
      >
        {editing && (
          <form
            id={formId}
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {fields
              .filter((f) => !f.show || f.show(editing))
              .map((f) => {
                const v = editing[f.name];
                if (f.type === "bool") {
                  return <Toggle key={f.name} label={f.label} hint={f.help} checked={!!v} onChange={(val) => set(f.name, val)} />;
                }
                const options = typeof f.options === "function" ? f.options(editing, lookupData) : (f.options ?? []);
                return (
                  <Field key={f.name} label={f.label} help={f.help}>
                    {f.type === "textarea" || f.type === "arabic" ? (
                      <TextArea
                        name={f.name}
                        value={String(v ?? "")}
                        onChange={(e) => set(f.name, e.target.value)}
                        placeholder={f.placeholder}
                        dir={f.type === "arabic" ? "rtl" : undefined}
                        lang={f.type === "arabic" ? "ar" : undefined}
                        className={f.type === "arabic" ? "font-arabic text-2xl leading-loose" : ""}
                        rows={f.type === "arabic" ? 4 : 3}
                      />
                    ) : f.type === "select" ? (
                      <Select name={f.name} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} options={options} />
                    ) : f.type === "image" ? (
                      <ImageField value={(v as string) || null} onChange={(url) => set(f.name, url ?? "")} kind={f.imageKind} />
                    ) : (
                      <TextInput
                        name={f.name}
                        type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : "text"}
                        inputMode={f.type === "number" ? "numeric" : undefined}
                        value={String(v ?? "")}
                        onChange={(e) =>
                          set(f.name, f.type === "number" ? e.target.value.replace(/[^\d-]/g, "") : e.target.value)
                        }
                        placeholder={f.placeholder}
                      />
                    )}
                  </Field>
                );
              })}
            <FormError message={saveError} />
          </form>
        )}
      </Sheet>
    </div>
  );
}
