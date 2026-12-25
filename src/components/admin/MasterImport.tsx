"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { api } from "./api";
import { useAdminUser } from "./AdminUser";
import { Button, Card, Notice, Pill } from "./ui";
import { matchCategory } from "@/lib/finance-import";
import { parseFinanceMaster, type FinanceMaster, type MasterBank, type MasterCategory } from "@/lib/finance-master";
import { can } from "@/lib/permissions";
import { MAX_FILE_BYTES, readSpreadsheet, SpreadsheetError } from "@/lib/spreadsheet";
import type { FinanceCategory, Settings } from "@/lib/types";

type Loaded = { filename: string; master: FinanceMaster; qris: Settings["qris"] | null };

/** Kategori yang sudah ada tetapi kode, kelompok, nama Inggris, atau pembuat/pengubahnya masih kosong dan ada di file. */
const lacksMeta = (have: FinanceCategory, file: MasterCategory) =>
  (!have.code && !!file.code) ||
  (!have.groupName && !!file.group) ||
  (!have.nameEn && !!file.nameEn) ||
  (!have.createdBy && !have.createdAt && !!(file.createdBy || file.createdAt)) ||
  (!have.updatedBy && !have.updatedAt && !!(file.updatedBy || file.updatedAt));

const sameBank = (a: MasterBank, q: Settings["qris"]) =>
  a.accountNo.replace(/\D/g, "") === q.accountNo.replace(/\D/g, "") && a.bankName.trim().toLowerCase() === q.bankName.trim().toLowerCase();

function CategoryList({
  title,
  items,
  isNew,
  isIncomplete,
}: {
  title: string;
  items: MasterCategory[];
  isNew: (c: MasterCategory) => boolean;
  isIncomplete: (c: MasterCategory) => boolean;
}) {
  if (!items.length) return null;
  return (
    <section>
      <h3 className="section-label">{title}</h3>
      <ul className="rows rows--tight">
        {items.map((c) => (
          <li key={c.name} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate font-semibold">
              {c.name}
              {!c.active && <span className="font-normal text-ink-muted"> · nonaktif</span>}
            </span>
            {isNew(c) ? (
              <Pill tone="soon">Baru</Pill>
            ) : isIncomplete(c) ? (
              <Pill>Dilengkapi</Pill>
            ) : (
              <Pill tone="past">Sudah ada</Pill>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Impor file "Master Data Keuangan" (Excel dari Maslam): kategori pendapatan dan biaya ditambahkan ke kategori kas, dan
 * rekening bank donasi bisa dipasang di slide QRIS (khusus admin). Kategori yang sudah ada tidak diubah; hanya kode,
 * kelompok, nama Inggris, dan pembuat/pengubah yang masih kosong dilengkapi dari file.
 */
export function MasterImport({ categories, onImported }: { categories: FinanceCategory[]; onImported: () => void }) {
  const user = useAdminUser();
  const canSettings = can(user.role, "settings");
  const fileRef = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState<"read" | "import" | "bank" | null>(null);

  const pick = async (file?: File) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return toast.error("Ukuran file maksimal 5 MB");
    setBusy("read");
    try {
      const master = parseFinanceMaster(readSpreadsheet(file.name, new Uint8Array(await file.arrayBuffer())));
      if (!master.categories.length && !master.bank) {
        toast.error("File ini tidak berisi sheet Kategori Pendapatan, Kategori Biaya, atau Kas Bank.");
        return;
      }
      const qris = canSettings && master.bank ? (await api<Settings>("/api/admin/settings")).qris : null;
      setLoaded({ filename: file.name, master, qris });
    } catch (e) {
      toast.error(e instanceof SpreadsheetError ? e.message : "File tidak bisa dibaca. Gunakan file Excel (.xlsx) master data keuangan.");
    } finally {
      setBusy(null);
    }
  };

  const isNew = (c: MasterCategory) => !matchCategory(c, categories);
  const isIncomplete = (c: MasterCategory) => {
    const have = matchCategory(c, categories);
    return !!have && lacksMeta(have, c);
  };
  const fresh = loaded?.master.categories.filter(isNew) ?? [];
  const incomplete = loaded?.master.categories.filter(isIncomplete) ?? [];
  const pending = fresh.length + incomplete.length;

  const importCategories = async () => {
    if (!loaded || !pending) return;
    setBusy("import");
    try {
      const res = await api<{ inserted: number; existing: number; completed: number }>("/api/admin/import/categories", {
        method: "POST",
        body: { filename: loaded.filename, categories: loaded.master.categories },
      });
      const parts = [
        res.inserted && `${res.inserted} kategori ditambahkan`,
        res.completed && `${res.completed} kategori dilengkapi`,
      ].filter(Boolean);
      toast.success(parts.length ? parts.join(", ") : "Semua kategori sudah lengkap");
      setLoaded(null);
      onImported();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const useBank = async () => {
    const bank = loaded?.master.bank;
    if (!bank || !loaded) return;
    setBusy("bank");
    try {
      const current = (await api<Settings>("/api/admin/settings")).qris;
      const saved = await api<Settings>("/api/admin/settings", { method: "PUT", body: { qris: { ...current, ...bank } } });
      setLoaded({ ...loaded, qris: saved.qris });
      toast.success("Rekening donasi dipasang di slide QRIS");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const master = loaded?.master;
  const bank = master?.bank;
  const qris = loaded?.qris;
  const bankInUse = !!(bank && qris && sameBank(bank, qris));
  const otherBank = !!(bank && qris && !bankInUse && qris.accountNo.trim());

  return (
    <Card
      title="Impor master data keuangan"
      note="Ambil kategori pendapatan dan biaya dari file Excel Master Data Keuangan (Maslam), lengkap dengan kode, kelompok, dan pembuatnya. Kolom Lembaga tidak diambil, dan kategori yang sudah ada tidak diubah."
    >
      <input ref={fileRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {!loaded || !master ? (
        <Button variant="ghost" loading={busy === "read"} onClick={() => fileRef.current?.click()}>
          {busy !== "read" && <FileSpreadsheet className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />} Pilih file Excel
        </Button>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-soft">
            <b>{loaded.filename}</b> · {master.categories.length} kategori: <b>{fresh.length} baru</b>, {master.categories.length - fresh.length}{" "}
            sudah ada{incomplete.length > 0 && <> ({incomplete.length} dilengkapi kode dan pembuatnya)</>}.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <CategoryList
              title="Kategori pendapatan"
              items={master.categories.filter((c) => c.kind === "in")}
              isNew={isNew}
              isIncomplete={isIncomplete}
            />
            <CategoryList
              title="Kategori biaya"
              items={master.categories.filter((c) => c.kind === "out")}
              isNew={isNew}
              isIncomplete={isIncomplete}
            />
          </div>
          {fresh.length > 0 && (
            <p className="hint">
              Kategori baru belum bertanda ZISWAF. Tandai lewat tombol ubah di daftar bila termasuk zakat, infaq, sedekah, atau wakaf.
            </p>
          )}

          {bank && (
            <div className="item flex flex-col gap-2.5">
              <p className="text-sm">
                <span className="block text-[13px] font-semibold text-ink-muted">Rekening donasi di file</span>
                <b>{bank.bankName}</b> · <span className="tabular-nums">{bank.accountNo}</span>
                {bank.accountName && <> · a.n. {bank.accountName}</>}
              </p>
              {!canSettings ? (
                <p className="hint">Hanya admin yang bisa memasangnya di Pengaturan › QRIS &amp; Rekening Donasi.</p>
              ) : bankInUse ? (
                <p className="text-sm font-semibold text-positive">Sudah dipakai di slide QRIS.</p>
              ) : (
                <>
                  {otherBank && qris && (
                    <p className="hint">
                      Slide QRIS sekarang memakai {qris.bankName || "rekening"} {qris.accountNo}. Tombol di bawah menggantinya.
                    </p>
                  )}
                  <div>
                    <Button variant="ghost" size="sm" loading={busy === "bank"} onClick={useBank}>
                      {otherBank ? "Ganti rekening di slide QRIS" : "Pakai di slide QRIS"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {master.skipped.length > 0 && (
            <Notice>
              Tidak diimpor karena belum ada fiturnya di aplikasi:{" "}
              {master.skipped.map((s) => `${s.sheet} (${s.rows ? `${s.rows} baris` : "kosong"})`).join(", ")}.
            </Notice>
          )}

          <div className="flex flex-wrap gap-2.5 max-sm:*:flex-1">
            <Button loading={busy === "import"} disabled={!pending} onClick={importCategories}>
              {fresh.length
                ? `Impor ${fresh.length} kategori baru`
                : incomplete.length
                  ? `Lengkapi ${incomplete.length} kategori`
                  : "Semua kategori sudah ada"}
            </Button>
            <Button variant="ghost" onClick={() => setLoaded(null)}>
              {pending ? "Batal" : "Tutup"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
