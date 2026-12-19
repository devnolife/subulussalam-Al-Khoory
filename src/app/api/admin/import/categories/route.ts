import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, handleError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { isOpeningName } from "@/lib/finance-categories";
import { categoryKey } from "@/lib/finance-import";
import { publish } from "@/lib/realtime";

const text = (max: number) => z.string().trim().max(max).default("");
const stamp = z.iso.datetime({ offset: true }).nullable().default(null);

const Body = z.object({
  filename: z.string().max(120).default(""),
  categories: z
    .array(
      z.object({
        kind: z.enum(["in", "out"]),
        name: z.string().trim().min(1).max(80),
        active: z.boolean().default(true),
        code: text(30),
        group: text(80),
        nameEn: text(80),
        createdBy: text(120),
        createdAt: stamp,
        updatedBy: text(120),
        updatedAt: stamp,
      }),
    )
    .min(1, "Tidak ada kategori untuk diimpor")
    .max(500, "Maksimal 500 kategori sekali impor"),
});

/** Kolom master data yang diisi dari file hanya bila masih kosong di kategori yang sudah ada. */
const FILL = `code = CASE WHEN code = '' THEN $2 ELSE code END,
  group_name = CASE WHEN group_name = '' THEN $3 ELSE group_name END,
  name_en = CASE WHEN name_en = '' THEN $4 ELSE name_en END,
  created_by = CASE WHEN created_by = '' AND created_at IS NULL THEN $5 ELSE created_by END,
  created_at = CASE WHEN created_by = '' AND created_at IS NULL THEN $6::timestamptz ELSE created_at END,
  updated_by = CASE WHEN updated_by = '' AND updated_at IS NULL THEN $7 ELSE updated_by END,
  updated_at = CASE WHEN updated_by = '' AND updated_at IS NULL THEN $8::timestamptz ELSE updated_at END`;
const CHANGED = `code IS DISTINCT FROM (CASE WHEN code = '' THEN $2 ELSE code END)
  OR group_name IS DISTINCT FROM (CASE WHEN group_name = '' THEN $3 ELSE group_name END)
  OR name_en IS DISTINCT FROM (CASE WHEN name_en = '' THEN $4 ELSE name_en END)
  OR (created_by = '' AND created_at IS NULL AND ($5 <> '' OR $6::timestamptz IS NOT NULL))
  OR (updated_by = '' AND updated_at IS NULL AND ($7 <> '' OR $8::timestamptz IS NOT NULL))`;

/**
 * POST /api/admin/import/categories: tambahkan kategori kas dari master data (mis. Excel Maslam).
 * Kategori yang sudah ada (nama sama per jenis, tanpa membedakan huruf besar) tidak diubah, kecuali kode, kelompok,
 * nama Inggris, dan pembuat/pengubah yang masih kosong dilengkapi dari file. Kategori baru ditaruh di akhir urutan
 * sesuai urutan file, tanpa tanda ZISWAF, dengan pembuat dari file (atau pengimpor bila kosong).
 */
export async function POST(request: Request) {
  const user = await authorize("finance");
  if (user instanceof NextResponse) return user;
  try {
    const body = Body.parse(await request.json());
    const by = user.name || user.username;
    const result = await transaction(async (q) => {
      const existing = await q<{ id: number; kind: "in" | "out"; name: string }>("SELECT id, kind, name FROM finance_categories ORDER BY active DESC, id");
      // Sama dengan matchCategory di panel: kategori aktif diutamakan bila ada nama kembar.
      const ids = new Map<string, number>();
      for (const c of existing) if (!ids.has(categoryKey(c.kind, c.name))) ids.set(categoryKey(c.kind, c.name), c.id);
      const [{ max }] = await q<{ max: number | null }>("SELECT max(sort) AS max FROM finance_categories");
      let sort = (max ?? -1) + 1;
      let inserted = 0;
      let completed = 0;
      const seen = new Set<string>();
      for (const c of body.categories) {
        const key = categoryKey(c.kind, c.name);
        if (seen.has(key)) continue;
        seen.add(key);
        const meta = [c.code, c.group, c.nameEn, c.createdBy, c.createdAt, c.updatedBy, c.updatedAt];
        const id = ids.get(key);
        if (id !== undefined) {
          const changed = await q(`UPDATE finance_categories SET ${FILL} WHERE id = $1 AND (${CHANGED}) RETURNING id`, [id, ...meta]);
          completed += changed.length;
          continue;
        }
        const fromFile = !!(c.createdBy || c.createdAt);
        await q(
          `INSERT INTO finance_categories (name, kind, active, sort, code, group_name, name_en, created_by, created_at, updated_by, updated_at, opening)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            c.name,
            c.kind,
            c.active,
            sort++,
            c.code,
            c.group,
            c.nameEn,
            fromFile ? c.createdBy : by,
            fromFile ? c.createdAt : new Date(),
            c.updatedBy,
            c.updatedAt,
            isOpeningName(c.kind, c.name),
          ],
        );
        inserted++;
      }
      return { inserted, existing: seen.size - inserted, completed };
    });
    if (result.inserted || result.completed) publish({ type: "update", topics: ["finance_categories"] });
    const detail = [
      body.filename,
      `${result.inserted} kategori baru`,
      result.existing && `${result.existing} sudah ada`,
      result.completed && `${result.completed} dilengkapi`,
    ]
      .filter(Boolean)
      .join(" · ");
    await audit(user, "import", "finance_categories", detail);
    return NextResponse.json(result);
  } catch (e) {
    return handleError(e);
  }
}
