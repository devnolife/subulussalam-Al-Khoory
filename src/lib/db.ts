import { Pool, type QueryResultRow } from "pg";
import bcrypt from "bcryptjs";
import initialData from "../../db/data-awal.json";
import { newAccessKey } from "./access-key";
import { isOpeningName } from "./finance-categories";
import { importSnapshot, type Snapshot } from "./snapshot";
import { DEFAULT_DISPLAY_THEME, DISPLAY_IDS, DISPLAY_THEMES, MODULE_TYPES } from "./types";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value JSONB NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS playlist_items (
  id SERIAL PRIMARY KEY, type TEXT NOT NULL, duration_sec INT NOT NULL DEFAULT 20,
  sort INT NOT NULL DEFAULT 0, enabled BOOLEAN NOT NULL DEFAULT TRUE, pinned BOOLEAN NOT NULL DEFAULT FALSE);
CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL,
  show_ticker BOOLEAN NOT NULL DEFAULT TRUE, show_panel BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE, ends_at DATE, sort INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS kajian (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL, speaker TEXT NOT NULL DEFAULT '', schedule TEXT NOT NULL DEFAULT '',
  time TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT TRUE, sort INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS jumat (
  id SERIAL PRIMARY KEY, date DATE NOT NULL, khatib TEXT NOT NULL DEFAULT '', imam TEXT NOT NULL DEFAULT '',
  muadzin TEXT NOT NULL DEFAULT '', theme TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS finance (
  id SERIAL PRIMARY KEY, date DATE NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('in','out')),
  amount BIGINT NOT NULL, description TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS verses (
  id SERIAL PRIMARY KEY, arabic TEXT NOT NULL, translation TEXT NOT NULL, source TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE);
CREATE TABLE IF NOT EXISTS slides (
  id SERIAL PRIMARY KEY, image TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT TRUE,
  sort INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS prayer_cache (date DATE PRIMARY KEY, times JSONB NOT NULL, fetched_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS prayer_cache_khgt (date DATE PRIMARY KEY, times JSONB NOT NULL, fetched_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','bendahara','konten','operator')), active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_login_at TIMESTAMPTZ);
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE CASCADE;
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY, at TIMESTAMPTZ NOT NULL DEFAULT now(), user_id INT REFERENCES users(id) ON DELETE SET NULL,
  username TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS audit_log_at_idx ON audit_log (at DESC);
CREATE TABLE IF NOT EXISTS finance_categories (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('in','out')),
  ziswaf TEXT CHECK (ziswaf IN ('zakat','infaq','sedekah','wakaf')), active BOOLEAN NOT NULL DEFAULT TRUE,
  sort INT NOT NULL DEFAULT 0);
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS code TEXT NOT NULL DEFAULT '';
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS group_name TEXT NOT NULL DEFAULT '';
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS name_en TEXT NOT NULL DEFAULT '';
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS created_by TEXT NOT NULL DEFAULT '';
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS updated_by TEXT NOT NULL DEFAULT '';
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
ALTER TABLE finance_categories ADD COLUMN IF NOT EXISTS opening BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE finance ADD COLUMN IF NOT EXISTS category_id INT REFERENCES finance_categories(id) ON DELETE SET NULL;
ALTER TABLE finance ADD COLUMN IF NOT EXISTS donor TEXT NOT NULL DEFAULT '';
ALTER TABLE finance ADD COLUMN IF NOT EXISTS show_donor BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE finance ADD COLUMN IF NOT EXISTS external_ref TEXT;
ALTER TABLE finance ADD COLUMN IF NOT EXISTS created_by TEXT NOT NULL DEFAULT '';
ALTER TABLE finance ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;
ALTER TABLE finance ADD COLUMN IF NOT EXISTS updated_by TEXT NOT NULL DEFAULT '';
ALTER TABLE finance ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS finance_external_ref_key ON finance (external_ref);
CREATE INDEX IF NOT EXISTS finance_date_idx ON finance (date DESC, id DESC);
CREATE TABLE IF NOT EXISTS speakers (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, profile TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE, sort INT NOT NULL DEFAULT 0);
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS speaker_id INT REFERENCES speakers(id) ON DELETE SET NULL;
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS recurrence TEXT NOT NULL DEFAULT 'text' CHECK (recurrence IN ('weekly','once','text'));
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS day_of_week INT CHECK (day_of_week BETWEEN 0 AND 6);
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS start_time TEXT NOT NULL DEFAULT '';
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS end_time TEXT NOT NULL DEFAULT '';
ALTER TABLE kajian ADD COLUMN IF NOT EXISTS banner TEXT NOT NULL DEFAULT '';
ALTER TABLE jumat ADD COLUMN IF NOT EXISTS khatib_speaker_id INT REFERENCES speakers(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS board_members (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, position TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE, sort INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS tarawih (
  id SERIAL PRIMARY KEY, date DATE NOT NULL, imam TEXT NOT NULL DEFAULT '', speaker TEXT NOT NULL DEFAULT '',
  speaker_id INT REFERENCES speakers(id) ON DELETE SET NULL, theme TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS ied (
  id SERIAL PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('fitri','adha')), date DATE NOT NULL,
  time TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', khatib TEXT NOT NULL DEFAULT '',
  imam TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS displays (
  id INT PRIMARY KEY, name TEXT NOT NULL DEFAULT '',
  camera_mode TEXT NOT NULL DEFAULT 'replace' CHECK (camera_mode IN ('replace','focus','off')),
  sound BOOLEAN NOT NULL DEFAULT TRUE, access_key TEXT NOT NULL, override_type TEXT, override_until BIGINT);
ALTER TABLE displays ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT '${DEFAULT_DISPLAY_THEME}'
  CHECK (theme IN (${DISPLAY_THEMES.map((theme) => `'${theme}'`).join(", ")}));
ALTER TABLE displays ADD COLUMN IF NOT EXISTS layouts JSONB NOT NULL DEFAULT '{}';
ALTER TABLE playlist_items ADD COLUMN IF NOT EXISTS display_id INT NOT NULL DEFAULT 1;
ALTER TABLE playlist_items DROP CONSTRAINT IF EXISTS playlist_items_type_key;
CREATE UNIQUE INDEX IF NOT EXISTS playlist_items_display_type_key ON playlist_items (display_id, type);
`;

const SEED_PLAYLIST: [string, number][] = [
  ["beranda", 20],
  ["kabah", 60],
  ["slides", 10],
  ["kajian", 15],
  ["jumat", 15],
  ["ayat", 20],
  ["kas", 15],
  ["qris", 15],
  ["pengumuman", 15],
  ["haribesar", 15],
  ["donatur", 15],
  ["pengurus", 15],
  ["ramadhan", 20],
];

/** Kategori awal; pengurus bisa mengubah, menonaktifkan, atau menambah sendiri. */
const SEED_CATEGORIES: [string, "in" | "out", string | null][] = [
  ["Kotak amal Jumat", "in", "infaq"],
  ["Infaq umum", "in", "infaq"],
  ["Sedekah", "in", "sedekah"],
  ["Zakat mal", "in", "zakat"],
  ["Zakat fitrah", "in", "zakat"],
  ["Wakaf", "in", "wakaf"],
  ["Donasi kegiatan", "in", null],
  ["Pemasukan lain", "in", null],
  ["Listrik, air & internet", "out", null],
  ["Kebersihan & perawatan", "out", null],
  ["Kegiatan dakwah", "out", null],
  ["Honor petugas", "out", null],
  ["Penyaluran zakat", "out", "zakat"],
  ["Santunan & sedekah", "out", "sedekah"],
  ["Pembangunan (wakaf)", "out", "wakaf"],
  ["Pengeluaran lain", "out", null],
];

const SEED_VERSES: [string, string, string][] = [
  [
    "إِنَّمَا يَعْمُرُ مَسَاجِدَ اللَّهِ مَنْ آمَنَ بِاللَّهِ وَالْيَوْمِ الْآخِرِ",
    "Hanyalah yang memakmurkan masjid-masjid Allah ialah orang-orang yang beriman kepada Allah dan hari kemudian.",
    "QS. At-Taubah: 18",
  ],
  [
    "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    "Maka sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.",
    "QS. Al-Insyirah: 5–6",
  ],
  [
    "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ",
    "Dan dirikanlah shalat, tunaikanlah zakat, dan rukuklah beserta orang-orang yang rukuk.",
    "QS. Al-Baqarah: 43",
  ],
  [
    "طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ",
    "Menuntut ilmu itu wajib atas setiap muslim.",
    "HR. Ibnu Majah",
  ],
  [
    "خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ",
    "Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.",
    "HR. Ahmad & Ath-Thabrani",
  ],
];

/**
 * Konten awal dari data masjid di portal maslam.id (diambil 28 November 2026); gambarnya ada di public/masjid.
 * Poster petugas Jum'at 24 Juli 2026 disimpan nonaktif karena tanggalnya sudah lewat.
 */
const SEED_SLIDES: [image: string, caption: string, active: boolean][] = [
  ["/masjid/slide/masjid-subulussalam-al-khoory.jpg", "Masjid Subulussalam Al-Khoory", true],
  ["/masjid/slide/kultum-rutin.jpg", "Kultum Rutin", true],
  ["/masjid/slide/khatib-jumat-2026-07-24.jpg", "Khatib Jum'at", false],
  ["/masjid/slide/gambar-masjid.jpg", "Gambar Masjid", true],
];

const SEED_BOARD: [name: string, position: string][] = [
  ["Dr. Muktashim Billah, Lc., M.H.", "Ketua"],
  ["Mursalim, S.Pd.", ""],
];

const SEED_ANNOUNCEMENTS: [title: string, body: string, showPanel: boolean][] = [
  ["Kegiatan Rutin", "Hadirilah Kultum Setiap Shalat Duhur", true],
  ["Media Sosial", "Instagram @masjid_subulussalam_alkhoory · TikTok @mesjid.subulussalam", false],
];

type G = typeof globalThis & { __pgPool?: Pool; __schemaReady?: Promise<void> };
const g = globalThis as G;

function pool(): Pool {
  if (!g.__pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL belum diatur (lihat .env.example)");
    g.__pgPool = new Pool({ connectionString, max: 10 });
  }
  return g.__pgPool;
}

/**
 * Empat layar TV, masing-masing dengan urutan tampilan sendiri. Layar baru (mis. TV 4 di database lama) menyalin urutan TV 1,
 * dan "tampilkan sekarang" versi lama (satu untuk semua layar) dipindah ke TV 1.
 */
async function initDisplays(p: Pool): Promise<void> {
  for (const id of DISPLAY_IDS) {
    // Satu pernyataan agar layar baru dan salinan urutannya tersimpan bersamaan.
    await p.query(
      `WITH created AS (
         INSERT INTO displays (id, name, access_key) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING RETURNING id)
       INSERT INTO playlist_items (display_id, type, duration_sec, sort, enabled, pinned)
       SELECT c.id, pi.type, pi.duration_sec, pi.sort, pi.enabled, pi.pinned
       FROM created c JOIN playlist_items pi ON pi.display_id = 1 WHERE c.id <> 1
       ON CONFLICT (display_id, type) DO NOTHING`,
      [id, `TV ${id}`, newAccessKey()],
    );
  }
  await p.query(
    `INSERT INTO playlist_items (display_id, type, duration_sec, sort)
     SELECT d.id, s.type, s.dur, s.ord - 1
     FROM displays d CROSS JOIN unnest($1::text[], $2::int[]) WITH ORDINALITY AS s(type, dur, ord)
     ON CONFLICT (display_id, type) DO NOTHING`,
    [SEED_PLAYLIST.map(([type]) => type), SEED_PLAYLIST.map(([, dur]) => dur)],
  );
  const legacy = await p.query<{ value: { type?: unknown; until?: unknown } | null }>(
    "SELECT value FROM settings WHERE key = 'override'",
  );
  if (legacy.rowCount) {
    const { type, until } = legacy.rows[0].value ?? {};
    const untilMs = typeof until === "number" ? until : null;
    if (typeof type === "string" && (MODULE_TYPES as readonly string[]).includes(type) && (!untilMs || untilMs > Date.now())) {
      await p.query("UPDATE displays SET override_type = $1, override_until = $2 WHERE id = 1", [type, untilMs]);
    }
    await p.query("DELETE FROM settings WHERE key = 'override'");
  }
}

/**
 * Isi tabel sekali saja per database dan hanya bila tabelnya masih kosong; kolom `sort` mengikuti urutan baris.
 * Penanda `seed:<nama>` mencegah data dibuat ulang setelah pengurus menghapus semuanya.
 */
async function seedOnce(p: Pool, name: string, table: string, columns: string[], rows: unknown[][]): Promise<void> {
  const flag = `seed:${name}`;
  const done = await p.query("SELECT 1 FROM settings WHERE key = $1", [flag]);
  if (done.rowCount) return;
  const existing = await p.query(`SELECT 1 FROM ${table} LIMIT 1`);
  if (!existing.rowCount && rows.length) {
    const cols = [...columns, "sort"];
    const values = rows.map((_, r) => `(${cols.map((_, c) => `$${r * cols.length + c + 1}`).join(", ")})`);
    await p.query(`INSERT INTO ${table} (${cols.join(", ")}) VALUES ${values.join(", ")}`, rows.flatMap((row, i) => [...row, i]));
  }
  await p.query("INSERT INTO settings (key, value) VALUES ($1, 'true') ON CONFLICT (key) DO NOTHING", [flag]);
}

async function runTransaction<R>(p: Pool, fn: (q: TxQuery) => Promise<R>): Promise<R> {
  const client = await p.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(async (sql, params = []) => (await client.query(sql, params)).rows);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** Hash bcrypt dari ADMIN_INITIAL_PIN, password awal akun yang dibuat saat inisialisasi atau impor data awal. */
export async function initialPasswordHash(): Promise<string> {
  const pin = process.env.ADMIN_INITIAL_PIN;
  if (!pin || pin.trim().length < 6 || pin.length > 64) {
    throw new Error("ADMIN_INITIAL_PIN wajib diatur (6–64 karakter) saat inisialisasi database");
  }
  return bcrypt.hash(pin.trim(), 10);
}

/**
 * Database yang belum punya pengaturan maupun pengguna diisi dari db/data-awal.json dalam satu transaksi,
 * dengan ADMIN_INITIAL_PIN sebagai password awal semua akunnya. Database yang sudah dipakai tidak disentuh.
 */
async function importInitialData(p: Pool): Promise<void> {
  const { rows } = await p.query<{ fresh: boolean }>(
    "SELECT NOT EXISTS (SELECT 1 FROM settings) AND NOT EXISTS (SELECT 1 FROM users) AS fresh",
  );
  if (!rows[0].fresh) return;
  const hash = await initialPasswordHash();
  await runTransaction(p, (q) => importSnapshot(q, initialData as Snapshot, hash));
}

/**
 * Transaksi kas yang dicatat sebelum ada kolom pembuat/pengubah diisi dari Riwayat aktivitas (catatan "create"
 * pertama dan "update" terakhir per transaksi). Hanya baris yang masih kosong; baris tanpa riwayat tetap kosong.
 */
async function backfillFinanceStamps(p: Pool): Promise<void> {
  const who = "COALESCE(NULLIF(u.name, ''), NULLIF(a.username, ''), '')";
  await p.query(
    `UPDATE finance f SET created_by = s.who, created_at = s.at
     FROM (SELECT DISTINCT ON (a.target) a.target, a.at, ${who} AS who
           FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
           WHERE a.action = 'create' AND a.target LIKE 'finance:%' ORDER BY a.target, a.at) s
     WHERE s.target = 'finance:' || f.id AND f.created_at IS NULL`,
  );
  await p.query(
    `UPDATE finance f SET updated_by = s.who, updated_at = s.at
     FROM (SELECT DISTINCT ON (a.target) a.target, a.at, ${who} AS who
           FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
           WHERE a.action = 'update' AND a.target LIKE 'finance:%' ORDER BY a.target, a.at DESC) s
     WHERE s.target = 'finance:' || f.id AND f.updated_at IS NULL`,
  );
}

/**
 * Sekali per database: kategori pemasukan bernama "Saldo awal …" (mis. "Saldo Awal Masjid" dari master data) ditandai
 * sebagai saldo awal. Sesudahnya tanda ini hanya diubah pengurus lewat form kategori.
 */
async function markOpeningCategories(p: Pool): Promise<void> {
  const flag = "migrate:financeOpeningCategories";
  const done = await p.query("SELECT 1 FROM settings WHERE key = $1", [flag]);
  if (done.rowCount) return;
  const { rows } = await p.query<{ id: number; kind: "in" | "out"; name: string }>("SELECT id, kind, name FROM finance_categories");
  const ids = rows.filter((c) => isOpeningName(c.kind, c.name)).map((c) => c.id);
  if (ids.length) await p.query("UPDATE finance_categories SET opening = TRUE WHERE id = ANY($1::int[])", [ids]);
  await p.query("INSERT INTO settings (key, value) VALUES ($1, 'true') ON CONFLICT (key) DO NOTHING", [flag]);
}

async function init(): Promise<void> {
  const p = pool();
  await p.query(SCHEMA);
  await importInitialData(p);
  await initDisplays(p);
  await backfillFinanceStamps(p);
  const { rows } = await p.query("SELECT count(*)::int AS n FROM verses");
  if (rows[0].n === 0) {
    for (const [arabic, translation, source] of SEED_VERSES) {
      await p.query("INSERT INTO verses (arabic, translation, source) VALUES ($1,$2,$3)", [arabic, translation, source]);
    }
  }
  await seedOnce(p, "financeCategories", "finance_categories", ["name", "kind", "ziswaf"], SEED_CATEGORIES);
  await markOpeningCategories(p);
  await seedOnce(p, "slides", "slides", ["image", "caption", "active"], SEED_SLIDES);
  await seedOnce(p, "boardMembers", "board_members", ["name", "position"], SEED_BOARD);
  await seedOnce(p, "announcements", "announcements", ["title", "body", "show_panel"], SEED_ANNOUNCEMENTS);
  const existingUser = await p.query("SELECT 1 FROM users LIMIT 1");
  if (!existingUser.rowCount) {
    // Instalasi lama memakai satu kode unik: hash-nya dipakai ulang sebagai password akun "admin".
    const legacy = await p.query<{ value: unknown }>("SELECT value FROM settings WHERE key = 'pinHash'");
    const legacyHash = legacy.rows[0]?.value;
    const hash = typeof legacyHash === "string" ? legacyHash : await initialPasswordHash();
    await p.query(
      "INSERT INTO users (username, name, password_hash, role) VALUES ('admin', 'Administrator', $1, 'admin') ON CONFLICT (username) DO NOTHING",
      [hash],
    );
  }
  // Sesi dari sistem kode unik lama tidak terikat pengguna: semua perangkat login ulang sekali.
  await p.query("DELETE FROM sessions WHERE user_id IS NULL OR expires_at < now()");
  await p.query("DELETE FROM audit_log WHERE at < now() - interval '1 year'");
}

/** Skema dibuat otomatis (idempotent) pada akses pertama. */
export function ready(): Promise<void> {
  if (!g.__schemaReady) {
    g.__schemaReady = init().catch((e) => {
      g.__schemaReady = undefined;
      throw e;
    });
  }
  return g.__schemaReady;
}

export async function query<T extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const res = await pool().query<T>(sql, params);
  return res.rows;
}

export type TxQuery = <T extends QueryResultRow = QueryResultRow>(sql: string, params?: unknown[]) => Promise<T[]>;

/** Jalankan beberapa query sebagai satu transaksi; dibatalkan seluruhnya bila ada yang gagal. */
export async function transaction<R>(fn: (q: TxQuery) => Promise<R>): Promise<R> {
  await ready();
  return runTransaction(pool(), fn);
}

/** Tutup koneksi database agar skrip baris perintah bisa selesai. */
export async function closePool(): Promise<void> {
  const p = g.__pgPool;
  g.__pgPool = undefined;
  g.__schemaReady = undefined;
  await p?.end();
}
