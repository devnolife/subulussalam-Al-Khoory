import { afterEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import bcrypt from "bcryptjs";
import initialData from "../db/data-awal.json";
import { closePool, query, ready, transaction } from "../src/lib/db";
import { exportSnapshot, mergeSnapshot, type Snapshot } from "../src/lib/snapshot";

const PIN = "sandi-server-uji";
const snapshot = initialData as Snapshot;
// Database lama: dibuat sebelum ada data awal, sehingga yang terisi hanya seed bawaan dan akun admin.
const OLD_SERVER = "CREATE TABLE settings (key TEXT PRIMARY KEY, value JSONB NOT NULL); INSERT INTO settings VALUES ('seed:slides', 'true');";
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
  await closePool();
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
    await startServer(OLD_SERVER);
    expect((await query<{ username: string }>("SELECT username FROM users")).map((u) => u.username)).toEqual(["admin"]);
    expect(await count("audit_log")).toBe(0);
    expect(await count("slides")).toBe(0);
  });

  it("menambahkan data yang belum ada ke database yang sudah dipakai tanpa mengubah datanya", async () => {
    await startServer(OLD_SERVER);
    // Perubahan pengurus di server: password admin diganti dan urutan serta status pengurus diubah.
    await query("UPDATE users SET password_hash = $1 WHERE username = 'admin'", [await bcrypt.hash("sandi-admin-server", 4)]);
    await query("UPDATE board_members SET active = FALSE, sort = 9 WHERE id = 1");
    const keysBefore = await query("SELECT id, access_key FROM displays ORDER BY id");

    const hash = await bcrypt.hash(PIN, 4);
    const added = await transaction((q) => mergeSnapshot(q, snapshot, hash));
    const snapshotUsers = snapshot.tables.users ?? [];
    expect(added).toEqual({
      users: snapshotUsers.length - 1,
      slides: snapshot.tables.slides?.length,
      audit_log: snapshot.tables.audit_log?.length,
      prayer_cache: snapshot.tables.prayer_cache?.length,
    });

    const users = await query<{ username: string; password_hash: string }>("SELECT username, password_hash FROM users ORDER BY id");
    expect(users.map((u) => u.username).sort()).toEqual(snapshotUsers.map((u) => String(u.username)).sort());
    for (const user of users) {
      expect(await bcrypt.compare(user.username === "admin" ? "sandi-admin-server" : PIN, user.password_hash)).toBe(true);
    }
    expect(await query("SELECT id, access_key FROM displays ORDER BY id")).toEqual(keysBefore);
    expect(await count("board_members")).toBe(snapshot.tables.board_members?.length);
    const [audit] = await query<{ mismatched: number }>(
      "SELECT count(*)::int AS mismatched FROM audit_log a LEFT JOIN users u ON u.id = a.user_id WHERE u.username IS DISTINCT FROM a.username",
    );
    expect(audit.mismatched).toBe(0);

    expect(await transaction((q) => mergeSnapshot(q, snapshot, hash))).toEqual({});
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
