"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Copy, ListChecks, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type ImageKind } from "./api";
import { commitDelete, isPendingDelete, onDeleteRestored, scheduleDelete, undoDelete } from "./pendingDelete";
import {
  BackLink,
  Button,
  Card,
  EmptyState,
  Field,
  FormError,
  ImageField,
  MoneyInput,
  PageHeader,
  SearchSelect,
  Select,
  Sheet,
  Skeleton,
  TextArea,
  TextInput,
  Toggle,
  useConfirm,
} from "./ui";

export type Option = { value: string; label: string; group?: string };
type Row = { id: number } & Record<string, unknown>;
/** Data resource lain yang dimuat sekali (mis. kategori untuk pilihan select). */
export type Lookups = Record<string, Row[]>;

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "arabic" | "date" | "time" | "number" | "money" | "bool" | "select" | "image";
  options?: Option[] | ((record: Record<string, unknown>, lookups: Lookups) => Option[]);
  /** Field hanya tampil bila bernilai true untuk data yang sedang diisi. */
  show?: (record: Record<string, unknown>) => boolean;
  placeholder?: string;
  help?: string;
  /** Jenis kompresi untuk field gambar (default poster). */
  imageKind?: ImageKind;
  /** Wajib diisi; dicek di form sebelum dikirim (nominal juga harus lebih dari 0). */
  required?: boolean;
  /** Select dengan kotak cari, untuk pilihan yang panjang (mis. kategori kas). */
  searchable?: boolean;
};

/** Lama toast "Urungkan" setelah hapus; DELETE baru dikirim setelah toast hilang. */
const UNDO_MS = 6000;
/** Kotak cari daftar bawaan muncul bila datanya lebih dari ini. */
const SEARCH_MIN = 5;

const LABEL_KEYS = ["title", "name", "caption", "source", "description", "body"];

/** Nama baris untuk toast dan label tombol, mis. judul pengumuman atau nama pengurus. */
function defaultLabel(item: Row): string {
  for (const key of LABEL_KEYS) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "Data";
}

const shorten = (text: string) => (text.length > 56 ? `${text.slice(0, 56).trimEnd()}…` : text);

/** Isi form yang dibandingkan untuk mendeteksi perubahan; angka dan teks angka dianggap sama (4356800 = "4356800"). */
const snapshot = (fields: FieldDef[], values: Record<string, unknown>) =>
  JSON.stringify(fields.map((f) => (values[f.name] === null || values[f.name] === undefined ? "" : String(values[f.name]))));

/** Aksi baris untuk `renderList`, sama dengan tombol ubah/hapus di daftar bawaan. */
export type ListActions<T> = {
  lookups: Lookups;
  edit: (item: T) => void;
  /** Hapus dengan toast "Urungkan". */
  remove: (item: T) => void;
  /** Nama baris yang sudah dipendekkan, untuk label tombol. */
  label: (item: T) => string;
};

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
  renderList,
  renderLead,
  isPast,
  header,
  lookups,
  prepare,
  itemLabel = defaultLabel,
  formTitle,
  saveAgain,
  duplicate,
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
  renderItem?: (item: T, lookups: Lookups) => ReactNode;
  /** Pengganti seluruh daftar bawaan (mis. tabel transaksi kas per pekan); dipakai bila ada data. */
  renderList?: (items: T[], actions: ListActions<T>) => ReactNode;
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
  /** Judul form; bawaan "Tambah …" atau "Ubah …" diikuti `title`. */
  formTitle?: (record: Record<string, unknown>, isNew: boolean) => string;
  /** Tombol tambahan di form tambah: simpan lalu buka form baru berisi `next(data yang baru disimpan)`. */
  saveAgain?: { label: string; next: (saved: Record<string, unknown>) => Record<string, unknown>; focus?: string };
  /** Isi form saat menduplikat baris; bawaan menyalin semua field. */
  duplicate?: (item: T) => Record<string, unknown>;
}) {
  const [items, setItems] = useState<T[] | null>(null);
  const [lookupData, setLookupData] = useState<Lookups>({});
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  /** Isi form saat dibuka (lihat `snapshot`), pembanding untuk peringatan perubahan yang belum disimpan. */
  const [initial, setInitial] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [ask, confirmDialog] = useConfirm();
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

  /** Field wajib yang tampil tetapi kosong (atau nominal 0), dengan pesannya. */
  const validate = (values: Record<string, unknown>) => {
    const errors: Record<string, string> = {};
    for (const f of fields) {
      if (!f.required || (f.show && !f.show(values))) continue;
      const v = values[f.name];
      const text = v === null || v === undefined ? "" : String(v).trim();
      if (!text) errors[f.name] = f.type === "image" ? `${f.label} wajib diunggah` : `${f.label} wajib diisi`;
      else if (f.type === "money" && !(Number(text) > 0)) errors[f.name] = `${f.label} harus lebih dari 0`;
    }
    return errors;
  };

  const save = async (again = false) => {
    if (!editing) return;
    const errors = validate(editing);
    setFieldErrors(errors);
    const firstInvalid = fields.find((f) => errors[f.name]);
    if (firstInvalid) {
      setSaveError("");
      document.querySelector<HTMLElement>(`#${CSS.escape(formId)} [name="${firstInvalid.name}"]`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const { id, ...body } = editing;
      const raw = Object.fromEntries(fields.map((f) => [f.name, body[f.name]]));
      const payload = prepare ? prepare(raw, lookupData) : raw;
      if (id) await api(`/api/admin/${resource}/${id}`, { method: "PUT", body: payload });
      else await api(`/api/admin/${resource}`, { method: "POST", body: payload });
      toast.success(again ? "Tersimpan. Lanjut catat berikutnya." : "Tersimpan & tampil di layar");
      if (again && saveAgain) {
        edit(saveAgain.next(payload));
        // Fokus ke isian pertama yang kosong agar bisa langsung mengetik data berikutnya.
        requestAnimationFrame(() => {
          const next = saveAgain.focus ?? fields.find((f) => f.type !== "bool")?.name;
          if (next) document.querySelector<HTMLElement>(`#${CSS.escape(formId)} [name="${next}"]`)?.focus();
        });
      } else setEditing(null);
      load();
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  /** Jadwalkan hapus beberapa baris sekaligus dengan satu toast "Urungkan". */
  const removeMany = (list: T[]) => {
    if (!list.length || !items) return;
    const ids = new Set(list.map((i) => i.id));
    const keys = list.map((item) => scheduleDelete({ resource, id: item.id, item, index: Math.max(0, items.findIndex((i) => i.id === item.id)) }));
    setItems((all) => all?.filter((i) => !ids.has(i.id)) ?? all);
    const name = list.length === 1 ? `“${shorten(itemLabel(list[0]))}”` : `${list.length} data`;
    let done = false;
    const commit = () => {
      if (done) return;
      done = true;
      Promise.allSettled(keys.map(commitDelete)).then((results) => {
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed) toast.error(`${failed} data gagal dihapus dan dikembalikan ke daftar.`);
      });
    };
    toast(`${name} dihapus.`, {
      duration: UNDO_MS,
      action: {
        label: "Urungkan",
        onClick: () => {
          done = true;
          keys.forEach(undoDelete);
        },
      },
      onAutoClose: commit,
      onDismiss: commit,
    });
    document.getElementById(addId)?.focus();
  };
  // Tanpa dialog konfirmasi: baris langsung hilang dan bisa dikembalikan lewat toast "Urungkan".
  const remove = (item: T) => removeMany([item]);

  const set = (name: string, value: unknown) => {
    setEditing((e) => (e ? { ...e, [name]: value } : e));
    setFieldErrors((errors) => {
      if (!errors[name]) return errors;
      const rest = { ...errors };
      delete rest[name];
      return rest;
    });
  };
  const edit = (values: Record<string, unknown>) => {
    setSaveError("");
    setFieldErrors({});
    setInitial(snapshot(fields, values));
    setEditing(values);
  };
  /** Salinan baris sebagai data baru (tanpa id dan riwayat), dibuka di form tambah. */
  const copy = (item: T) => {
    const values = duplicate ? duplicate(item) : Object.fromEntries(fields.map((f) => [f.name, item[f.name]]));
    edit({ ...values, id: undefined });
  };
  const dirty = !!editing && snapshot(fields, editing) !== initial;
  // Menutup form (Batal, tombol tutup, klik di luar, Escape) tidak membuang isian tanpa ditanya dulu.
  const close = async () => {
    if (saving) return;
    if (dirty) {
      const discard = await ask({
        title: "Buang perubahan?",
        message: "Isian yang belum disimpan akan hilang.",
        confirmLabel: "Buang perubahan",
      });
      if (!discard) return;
    }
    setEditing(null);
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const formId = useId();
  const count = items?.length ?? 0;
  const listClass = layout === "list" ? "grid gap-2.5" : "grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3";
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (item: T) => {
    if (!words.length) return true;
    const text = [itemLabel(item), ...fields.map((f) => item[f.name])]
      .filter((v) => typeof v === "string" || typeof v === "number")
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const shown = (items ?? []).filter(matches);
  const upcoming = isPast ? shown.filter((i) => !isPast(i)) : shown;
  const past = isPast ? shown.filter(isPast) : [];
  // Fitur daftar bawaan; halaman dengan `renderList` (kas, kategori) punya tabel dan pencariannya sendiri.
  const defaultList = !renderList;
  const showSearch = defaultList && count > SEARCH_MIN;
  const selectedItems = (items ?? []).filter((i) => selected.has(i.id));
  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
  };

  const row = (item: T, pastRow: boolean) => {
    const name = shorten(itemLabel(item));
    const checked = selected.has(item.id);
    return (
      <li
        key={item.id}
        className={`item flex h-full gap-3 ${renderLead ? "items-center" : "items-start"}${pastRow ? " is-past" : ""}${checked ? " is-selected" : ""}`}
      >
        {selecting && (
          <input
            type="checkbox"
            className="item__check"
            checked={checked}
            onChange={() => toggle(item.id)}
            aria-label={`Pilih ${name}`}
          />
        )}
        {renderLead?.(item)}
        <div className="min-w-0 flex-1">{renderItem?.(item, lookupData)}</div>
        {!selecting && (
          <div className="item__actions flex shrink-0 gap-1.5">
            <Button variant="ghost" size="sm" icon onClick={() => edit({ ...item })} aria-label={`Ubah ${name}`} title="Ubah">
              <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="sm" icon onClick={() => copy(item)} aria-label={`Duplikat ${name}`} title="Duplikat">
              <Copy className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Button>
            <Button variant="danger" size="sm" icon onClick={() => remove(item)} aria-label={`Hapus ${name}`} title="Hapus">
              <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Button>
          </div>
        )}
      </li>
    );
  };

  const isNew = !editing?.id;
  const sheetTitle = editing ? (formTitle ? formTitle(editing, isNew) : `${isNew ? "Tambah" : "Ubah"} ${title}`) : "";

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
              {defaultList && count > 1 && !selecting && (
                <Button variant="ghost" onClick={() => setSelecting(true)}>
                  <ListChecks className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Pilih
                </Button>
              )}
              <Button id={addId} onClick={() => edit(defaults())}>
                <Plus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> {addLabel}
              </Button>
            </>
          }
        >
          {(showSearch || selecting) && (
            <div className="crud-tools">
              {showSearch && (
                <label className="search-box">
                  <Search className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  <TextInput
                    type="search"
                    aria-label={`Cari di ${listTitle ?? title}`}
                    placeholder="Cari…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              )}
              {selecting && (
                <div className="crud-select" role="region" aria-label="Pilihan data">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSelected(selected.size === shown.length && shown.length > 0 ? new Set() : new Set(shown.map((i) => i.id)))
                    }
                  >
                    {selected.size === shown.length && shown.length > 0 ? "Lepas semua" : "Pilih semua"}
                  </Button>
                  <span className="muted" role="status">
                    {selected.size} dipilih
                  </span>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={!selected.size}
                    onClick={() => {
                      removeMany(selectedItems);
                      stopSelecting();
                    }}
                  >
                    <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" /> Hapus {selected.size || ""}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={stopSelecting}>
                    Selesai
                  </Button>
                </div>
              )}
            </div>
          )}
          {!items ? (
            <div className={listClass}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState>Belum ada data. Pilih &ldquo;{addLabel}&rdquo; untuk mulai.</EmptyState>
          ) : renderList ? (
            renderList(items, {
              lookups: lookupData,
              edit: (item) => edit({ ...item }),
              remove,
              label: (item) => shorten(itemLabel(item)),
            })
          ) : shown.length === 0 ? (
            <EmptyState>Tidak ada data yang cocok dengan &ldquo;{search.trim()}&rdquo;.</EmptyState>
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
        onClose={close}
        title={sheetTitle}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Batal
            </Button>
            {saveAgain && isNew && (
              <Button variant="ghost" loading={saving} onClick={() => save(true)}>
                {saveAgain.label}
              </Button>
            )}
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
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {fields
              .filter((f) => !f.show || f.show(editing))
              .map((f) => {
                const v = editing[f.name];
                const error = fieldErrors[f.name];
                const invalid = error ? { "aria-invalid": true as const } : {};
                if (f.type === "bool") {
                  return <Toggle key={f.name} label={f.label} hint={f.help} checked={!!v} onChange={(val) => set(f.name, val)} />;
                }
                const options = typeof f.options === "function" ? f.options(editing, lookupData) : (f.options ?? []);
                const label = f.required ? (
                  <>
                    {f.label} <span className="required" aria-hidden="true">*</span>
                  </>
                ) : (
                  f.label
                );
                return (
                  <Field key={f.name} label={label} help={f.help} error={error}>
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
                        required={f.required}
                        {...invalid}
                      />
                    ) : f.type === "select" ? (
                      f.searchable ? (
                        <SearchSelect
                          name={f.name}
                          aria-label={f.label}
                          value={String(v ?? "")}
                          onChange={(value) => set(f.name, value)}
                          options={options}
                          {...invalid}
                        />
                      ) : (
                        <Select name={f.name} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} options={options} {...invalid} />
                      )
                    ) : f.type === "money" ? (
                      <MoneyInput
                        name={f.name}
                        value={String(v ?? "")}
                        onChange={(digits) => set(f.name, digits)}
                        placeholder={f.placeholder}
                        required={f.required}
                        {...invalid}
                      />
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
                        required={f.required}
                        {...invalid}
                      />
                    )}
                  </Field>
                );
              })}
            <FormError message={saveError} />
          </form>
        )}
      </Sheet>
      {confirmDialog}
    </div>
  );
}
