import { newAccessKey } from "./access-key";
import type { TxQuery } from "./db";

/**
 * Tabel yang ikut di db/data-awal.json, diurutkan mengikuti foreign key.
 * Tabel sessions sengaja tidak ikut karena tokennya bisa dipakai untuk masuk tanpa password.
 */
export const SNAPSHOT_TABLES = [
  "settings",
  "users",
  "finance_categories",
  "finance",
  "speakers",
  "kajian",
  "jumat",
  "tarawih",
  "ied",
  "announcements",
  "verses",
  "slides",
  "board_members",
  "displays",
  "playlist_items",
  "audit_log",
  "prayer_cache",
] as const;

export type SnapshotTable = (typeof SNAPSHOT_TABLES)[number];
type Row = Record<string, unknown>;
export type Snapshot = { exportedAt: string; tables: Partial<Record<SnapshotTable, Row[]>> };

/** Kredensial tidak diekspor: server membuat kunci layar sendiri dan memakai ADMIN_INITIAL_PIN sebagai password awal. */
const SECRET_COLUMNS: Partial<Record<SnapshotTable, string[]>> = { users: ["password_hash"], displays: ["access_key"] };
/** Hash kode unik dari versi lama. */
const SECRET_SETTINGS = ["pinHash"];
const ORDER_BY: Partial<Record<SnapshotTable, string>> = { settings: "key", prayer_cache: "date" };

export async function exportSnapshot(q: TxQuery): Promise<Snapshot> {
  const tables: Snapshot["tables"] = {};
  for (const table of SNAPSHOT_TABLES) {
    const [{ rows }] = await q<{ rows: Row[] }>(
      `SELECT coalesce(json_agg(t ORDER BY t.${ORDER_BY[table] ?? "id"}), '[]') AS rows FROM ${table} t`,
    );
    const omit = SECRET_COLUMNS[table] ?? [];
    tables[table] = rows
      .filter((row) => table !== "settings" || !SECRET_SETTINGS.includes(String(row.key)))
      .map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => !omit.includes(column))));
  }
  return { exportedAt: new Date().toISOString(), tables };
}

/**
 * Isi database kosong dari snapshot dengan id aslinya, lalu lanjutkan urutan id setelah id terbesar.
 * Panggil di dalam transaksi agar impor yang gagal tidak meninggalkan data setengah jadi.
 */
export async function importSnapshot(q: TxQuery, snapshot: Snapshot, passwordHash: string): Promise<void> {
  for (const table of SNAPSHOT_TABLES) {
    const rows = (snapshot.tables[table] ?? []).map((row) => {
      if (table === "users") return { ...row, password_hash: passwordHash };
      if (table === "displays") return { ...row, access_key: newAccessKey() };
      return row;
    });
    if (!rows.length) continue;
    const existing = await q<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1",
      [table],
    );
    const known = new Set(existing.map((c) => c.column_name));
    // Kolom yang sudah tidak ada di skema dilewati; kolom baru memakai nilai bawaannya.
    const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]
      .filter((column) => known.has(column))
      .map((column) => `"${column}"`)
      .join(", ");
    if (!columns) continue;
    await q(`INSERT INTO ${table} (${columns}) SELECT ${columns} FROM jsonb_populate_recordset(NULL::${table}, $1::jsonb)`, [
      JSON.stringify(rows),
    ]);
    if (known.has("id")) {
      await q(
        `SELECT setval(s, (SELECT max(id) FROM ${table})) FROM pg_get_serial_sequence('${table}', 'id') AS s WHERE s IS NOT NULL`,
      );
    }
  }
}
