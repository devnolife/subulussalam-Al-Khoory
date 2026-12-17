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

async function tableColumns(q: TxQuery, table: SnapshotTable): Promise<Set<string>> {
  const existing = await q<{ column_name: string }>(
    "SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1",
    [table],
  );
  return new Set(existing.map((c) => c.column_name));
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
    const known = await tableColumns(q, table);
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

/** Kolom yang menunjuk tabel lain; nilainya diganti dengan id baris yang sama di database tujuan. */
const REFERENCES: Partial<Record<SnapshotTable, Record<string, SnapshotTable>>> = {
  finance: { category_id: "finance_categories" },
  kajian: { speaker_id: "speakers" },
  jumat: { khatib_speaker_id: "speakers" },
  tarawih: { speaker_id: "speakers" },
  audit_log: { user_id: "users" },
};
/** Penanda baris yang sama. Tabel lain dicocokkan dari seluruh isinya kecuali kolom di IGNORED_WHEN_MATCHING. */
const MATCH_BY: Partial<Record<SnapshotTable, string[]>> = {
  settings: ["key"],
  users: ["username"],
  displays: ["id"],
  playlist_items: ["display_id", "type"],
  prayer_cache: ["date"],
};
/** Kolom urutan, status, dan jejak pembuat/pengubah tidak menentukan apakah dua baris adalah data yang sama. */
const IGNORED_WHEN_MATCHING = ["sort", "active", "created_by", "created_at", "updated_by", "updated_at"];

/**
 * Tambahkan baris snapshot yang belum ada ke database yang sudah dipakai, tanpa mengubah atau menghapus baris yang ada.
 * Baris baru mendapat id dari database tujuan; akun baru memakai `passwordHash` dan TV baru mendapat kunci baru.
 * Mengembalikan jumlah baris yang ditambahkan per tabel (tabel tanpa tambahan tidak dicantumkan).
 */
export async function mergeSnapshot(
  q: TxQuery,
  snapshot: Snapshot,
  passwordHash: string,
): Promise<Partial<Record<SnapshotTable, number>>> {
  const added: Partial<Record<SnapshotTable, number>> = {};
  const idMaps = new Map<SnapshotTable, Map<unknown, number>>();
  for (const table of SNAPSHOT_TABLES) {
    const rows = snapshot.tables[table] ?? [];
    if (!rows.length) continue;
    const known = await tableColumns(q, table);
    const hasId = known.has("id");
    const keepId = MATCH_BY[table]?.includes("id") ?? false;
    const references = REFERENCES[table] ?? {};
    const idMap = new Map<unknown, number>();
    idMaps.set(table, idMap);
    // Baris tujuan yang sudah dipakai sebagai pasangan, agar baris kembar di snapshot tetap ditambahkan semuanya.
    const paired: number[] = [];
    for (const source of rows) {
      const row: Row = {};
      for (const [column, value] of Object.entries(source)) {
        if (!known.has(column) || (column === "id" && !keepId)) continue;
        const target = references[column];
        row[column] = target && value !== null ? (idMaps.get(target)?.get(value) ?? null) : value;
      }
      const matchBy = MATCH_BY[table] ?? Object.keys(row).filter((column) => !IGNORED_WHEN_MATCHING.includes(column));
      if (table === "users") row.password_hash = passwordHash;
      if (table === "displays") row.access_key = newAccessKey();
      const json = JSON.stringify(row);
      const [found] = await q<{ id: string | number }>(
        `SELECT ${hasId ? "t.id" : "0 AS id"} FROM ${table} t, jsonb_populate_record(NULL::${table}, $1::jsonb) r
         WHERE (${matchBy.map((c) => `t."${c}"`).join(", ")}) IS NOT DISTINCT FROM (${matchBy.map((c) => `r."${c}"`).join(", ")})
         ${hasId ? "AND t.id <> ALL($2::bigint[])" : ""} LIMIT 1`,
        hasId ? [json, paired] : [json],
      );
      let id = found?.id;
      if (found === undefined) {
        const columns = Object.keys(row).map((c) => `"${c}"`).join(", ");
        const [inserted] = await q<{ id: string | number }>(
          `INSERT INTO ${table} (${columns}) SELECT ${columns} FROM jsonb_populate_record(NULL::${table}, $1::jsonb)
           ON CONFLICT DO NOTHING RETURNING ${hasId ? "id" : "0 AS id"}`,
          [json],
        );
        if (inserted) added[table] = (added[table] ?? 0) + 1;
        id = inserted?.id;
      }
      if (hasId && id !== undefined) {
        paired.push(Number(id));
        idMap.set(source.id, Number(id));
      }
    }
  }
  return added;
}
