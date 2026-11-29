import { writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { exportSnapshot } from "../src/lib/snapshot";

/** Simpan isi database DATABASE_URL ke db/data-awal.json (tanpa sesi, hash password, dan kunci layar). */
async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur (lihat .env.example)");
  const pool = new Pool({ connectionString });
  try {
    const snapshot = await exportSnapshot(async (sql, params = []) => (await pool.query(sql, params)).rows);
    await writeFile(path.join(process.cwd(), "db", "data-awal.json"), `${JSON.stringify(snapshot, null, 2)}\n`);
    const counts = Object.entries(snapshot.tables).map(([table, rows]) => `${table} ${rows.length}`);
    console.log(`Tersimpan di db/data-awal.json: ${counts.join(", ")}`);
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
