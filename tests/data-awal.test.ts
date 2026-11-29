import { afterEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import bcrypt from "bcryptjs";
import type { Pool } from "pg";
import initialData from "../db/data-awal.json";
import { query, ready } from "../src/lib/db";
import { exportSnapshot, type Snapshot } from "../src/lib/snapshot";

const PIN = "sandi-server-uji";
const snapshot = initialData as Snapshot;
const g = globalThis as typeof globalThis & { __pgPool?: Pool; __schemaReady?: Promise<void> };
let server: PGLiteSocketServer | null = null;

/** PostgreSQL baru (PGlite lewat socket) seperti database server yang baru dipasang, lalu jalankan inisialisasi aplikasi. */
async function startServer(setup = "") {
  const db = await PGlite.create();
  if (setup) await db.exec(setup);
  server = new PGLiteSocketServer({ db, port: 0, maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres@${server.getServerConn()}/postgres`;
  process.env.ADMIN_INITIAL_PIN = PIN;
  await ready();
}

const count = async (table: string) => (await query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`))[0].n;

afterEach(async () => {
  // db.ts menyimpan pool dan status skema di globalThis; kosongkan agar tiap tes memakai database sendiri.
  await g.__pgPool?.end();
  g.__pgPool = undefined;
  g.__schemaReady = undefined;
  await server?.stop();
  await server?.db.close();
  server = null;
});

describe("data awal masjid", { timeout: 60_000 }, () => {
  it("mengisi database baru tanpa digandakan seed bawaan, dengan password awal dan kunci layar dari server", async () => {
    await startServer();
    for (const table of ["slides", "board_members", "announcements", "finance_categories"] as const) {
      expect(await count(table)).toBe(snapshot.tables[table]?.length);
    }
    const users = await query<{ username: string; password_hash: string }>("SELECT username, password_hash FROM users ORDER BY id");
    expect(users.map((u) => u.username)).toEqual(snapshot.tables.users?.map((u) => u.username));
    for (const user of users) expect(await bcrypt.compare(PIN, user.password_hash)).toBe(true);
    const keys = (await query<{ access_key: string }>("SELECT access_key FROM displays")).map((d) => d.access_key);
    expect(keys.every((key) => key.length === 8)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);

    const maxSlideId = Math.max(...(snapshot.tables.slides ?? []).map((s) => Number(s.id)));
    const [slide] = await query<{ id: number }>("INSERT INTO slides (image) VALUES ('/uji.jpg') RETURNING id");
    expect(slide.id).toBe(maxSlideId + 1);
  });

  it("tidak menimpa database yang sudah dipakai", async () => {
    await startServer("CREATE TABLE settings (key TEXT PRIMARY KEY, value JSONB NOT NULL); INSERT INTO settings VALUES ('seed:slides', 'true');");
    expect((await query<{ username: string }>("SELECT username FROM users")).map((u) => u.username)).toEqual(["admin"]);
    expect(await count("audit_log")).toBe(0);
    expect(await count("slides")).toBe(0);
  });

  it("ekspor tidak membawa sesi, hash password, kunci layar, maupun pinHash", async () => {
    await startServer();
    await query("INSERT INTO sessions (token, user_id, expires_at) VALUES ('token-rahasia', 1, now() + interval '1 day')");
    await query(`INSERT INTO settings (key, value) VALUES ('pinHash', '"hash-lama"')`);
    const exported = await exportSnapshot(query);
    const text = JSON.stringify(exported);
    for (const secret of ["token-rahasia", "hash-lama", "password_hash", "access_key"]) expect(text).not.toContain(secret);
    expect(exported.tables.users?.length).toBe(snapshot.tables.users?.length);
    expect(exported.tables.slides).toEqual(snapshot.tables.slides);
  });
});
