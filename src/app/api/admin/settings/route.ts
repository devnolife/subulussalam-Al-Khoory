import { NextResponse } from "next/server";
import { z } from "zod";
import { getSettings, setSetting } from "@/lib/settings";
import { authorize, handleError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { publish } from "@/lib/realtime";
import { clearPrayerCache } from "@/lib/prayer/service";
import { FARDH_KEYS, HIJRI_SOURCES, KHUTBAH_MODES, MODULE_TYPES, PRAYER_KEYS, PRAYER_LABELS, PRAYER_SOURCES } from "@/lib/types";
import { DEFAULT_KHUTBAH, JUMAT_SHALAT_MIN_RANGE, KHUTBAH_MIN_RANGE, KHUTBAH_TEXT_MAX, KHUTBAH_TITLE_MAX } from "@/lib/khutbah";
import { HHMM, outOfOrder } from "@/lib/prayer/schedule";
import { PANEL_THEMES } from "@/lib/panel-theme";
import { hijriStartShift } from "@/lib/hijri";
import { CLOCK_MAX_SEC } from "@/lib/clock";
import { refreshKhgtCalendar } from "@/lib/khgt";
import { KABAH_LINK_MAX, KABAH_TITLE_MAX } from "@/lib/kabah";
import { parseYouTube } from "@/lib/youtube";

const minutes = z.coerce.number().int().min(-60).max(60);
const fardhMinutes = z.coerce.number().int().min(0).max(120);
const fardhSeconds = z.coerce.number().int().min(0).max(59).default(0);
const str = (max: number) => z.string().trim().max(max);
const manualTime = z.union([z.literal(""), z.string().regex(HHMM, "Jam manual harus berformat JJ:MM")]);
const emptyTimes = Object.fromEntries(PRAYER_KEYS.map((k) => [k, ""])) as Record<(typeof PRAYER_KEYS)[number], "">;
/** Baris tanpa link diabaikan; link lain harus link YouTube yang bisa diputar layar. */
const kabahLinks = z
  .array(z.object({ url: str(300), title: str(KABAH_TITLE_MAX).default("") }))
  .transform((list) => list.filter((l) => l.url))
  .superRefine((list, ctx) => {
    if (list.length > KABAH_LINK_MAX) ctx.addIssue({ code: "custom", message: `Paling banyak ${KABAH_LINK_MAX} link siaran` });
    list.forEach((l, i) => {
      if (!parseYouTube(l.url)) ctx.addIssue({ code: "custom", message: `Link ke-${i + 1} bukan link YouTube yang dikenali`, path: [i, "url"] });
    });
  });

const schema = z
  .object({
    mosque: z.object({
      name: str(120).min(1),
      subtitle: str(160),
      address: str(200),
      logo: z.string().max(300).nullable(),
    }),
    location: z.object({
      lat: z.coerce.number().min(-90).max(90),
      lng: z.coerce.number().min(-180).max(180),
      kemenagCityId: str(10).regex(/^\d+$/, "ID kota Kemenag harus angka"),
      cityName: str(120),
    }),
    prayer: z.object({
      source: z.enum(PRAYER_SOURCES, { error: "Sumber jadwal tidak dikenal" }).default("muhammadiyah"),
      corrections: z.object(Object.fromEntries(PRAYER_KEYS.map((k) => [k, minutes])) as Record<(typeof PRAYER_KEYS)[number], typeof minutes>),
      iqamahMin: z.object(Object.fromEntries(FARDH_KEYS.map((k) => [k, fardhMinutes])) as Record<(typeof FARDH_KEYS)[number], typeof fardhMinutes>),
      iqamahSec: z
        .object(Object.fromEntries(FARDH_KEYS.map((k) => [k, fardhSeconds])) as Record<(typeof FARDH_KEYS)[number], typeof fardhSeconds>)
        .default({ subuh: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 }),
      shalatMin: z.object(Object.fromEntries(FARDH_KEYS.map((k) => [k, fardhMinutes])) as Record<(typeof FARDH_KEYS)[number], typeof fardhMinutes>),
      adzanSec: z.coerce.number().int().min(30).max(900),
      doaSec: z.coerce.number().int().min(0).max(600).default(60),
      khutbah: z
        .object({
          mode: z.enum(KHUTBAH_MODES, { error: "Pilihan tampilan khutbah tidak dikenal" }),
          title: str(KHUTBAH_TITLE_MAX).default(""),
          text: str(KHUTBAH_TEXT_MAX).default(""),
          module: z.enum(MODULE_TYPES, { error: "Slide untuk khutbah tidak dikenal" }).default("jumat"),
          minutes: z.coerce.number().int().min(KHUTBAH_MIN_RANGE.min).max(KHUTBAH_MIN_RANGE.max).default(DEFAULT_KHUTBAH.minutes),
          shalatMin: z.coerce.number().int().min(JUMAT_SHALAT_MIN_RANGE.min).max(JUMAT_SHALAT_MIN_RANGE.max).default(DEFAULT_KHUTBAH.shalatMin),
        })
        .default(DEFAULT_KHUTBAH)
        .refine((k) => k.mode !== "teks" || k.title.length > 0, { message: "Isi judul untuk tampilan teks saat khutbah", path: ["title"] }),
      manual: z
        .object({
          active: z.boolean(),
          times: z.object(Object.fromEntries(PRAYER_KEYS.map((k) => [k, manualTime])) as Record<(typeof PRAYER_KEYS)[number], typeof manualTime>),
        })
        .default({ active: false, times: emptyTimes })
        .superRefine((m, ctx) => {
          // Jam manual yang dimatikan tidak dipakai layar, jadi tidak menghalangi penyimpanan pengaturan lain.
          if (!m.active) return;
          const bad = outOfOrder(m.times);
          if (bad) {
            ctx.addIssue({
              code: "custom",
              message: `Jam manual ${PRAYER_LABELS[bad[1]]} harus setelah ${PRAYER_LABELS[bad[0]]}`,
            });
          }
        }),
    }),
    hijriSource: z.enum(HIJRI_SOURCES, { error: "Sumber kalender Hijriah tidak dikenal" }),
    hijriOffset: z.coerce.number().int().min(-3).max(3),
    hijriMonths: z
      .array(
        z.object({
          year: z.coerce.number().int().min(1400).max(1600),
          month: z.coerce.number().int().min(1).max(12),
          start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mulai harus YYYY-MM-DD"),
        }),
      )
      .max(36)
      .refine(
        (list) => new Set(list.map((m) => `${m.year}-${m.month}`)).size === list.length,
        "Bulan Hijriah yang sama diisi lebih dari sekali",
      )
      .refine(
        (list) => list.every((m) => hijriStartShift(m) !== null),
        "Ada tanggal awal bulan Hijriah yang selisihnya lebih dari 5 hari dari perhitungan. Periksa bulan dan tahunnya.",
      ),
    kabah: z.object({ links: kabahLinks, sound: z.boolean().default(true) }),
    qris: z.object({
      image: z.string().max(300).nullable(),
      bankName: str(80),
      accountNo: str(60),
      accountName: str(120),
      note: str(200),
    }),
    panel: z.object({ theme: z.enum(PANEL_THEMES, { error: "Tema aplikasi tidak dikenal" }) }),
    clock: z.object({
      offsetSec: z.coerce
        .number()
        .int()
        .min(-CLOCK_MAX_SEC, "Koreksi jam paling jauh 12 jam")
        .max(CLOCK_MAX_SEC, "Koreksi jam paling jauh 12 jam"),
    }),
  })
  .partial();

export async function GET() {
  const user = await authorize(null);
  if (user instanceof NextResponse) return user;
  try {
    return NextResponse.json(await getSettings());
  } catch (e) {
    return handleError(e);
  }
}

const SECTION_LABELS: Record<string, string> = {
  mosque: "identitas masjid",
  location: "lokasi",
  prayer: "jadwal sholat",
  hijriSource: "sumber kalender Hijriah",
  hijriOffset: "koreksi Hijriah",
  hijriMonths: "awal bulan Hijriah",
  kabah: "Live TV",
  qris: "infak & QRIS",
  panel: "tema aplikasi",
  clock: "jam layar TV",
};

export async function PUT(request: Request) {
  const user = await authorize("settings");
  if (user instanceof NextResponse) return user;
  try {
    const data = schema.parse(await request.json());
    const before = await getSettings();
    const changed: string[] = [];
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      await setSetting(key as keyof typeof data, value as never);
      if (JSON.stringify(value) !== JSON.stringify(before[key as keyof typeof before])) changed.push(SECTION_LABELS[key] ?? key);
    }
    // Jadwal tersimpan hanya berlaku untuk lokasi lama (Kemenag per kota, Muhammadiyah per koordinat).
    const loc = data.location;
    if (loc && (loc.kemenagCityId !== before.location.kemenagCityId || loc.lat !== before.location.lat || loc.lng !== before.location.lng)) {
      await clearPrayerCache();
    }
    if (data.hijriSource === "khgt" && before.hijriSource !== "khgt") void refreshKhgtCalendar().catch(() => {});
    publish({ type: "update", topics: ["settings"] });
    if (changed.length) await audit(user, "settings", "pengaturan", `Mengubah ${changed.join(", ")}`);
    return NextResponse.json(await getSettings());
  } catch (e) {
    return handleError(e);
  }
}
