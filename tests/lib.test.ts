import { afterEach, describe, expect, it, vi } from "vitest";
import { activeItems } from "../src/lib/playlist";
import { parseYouTube, youtubeEmbedUrl } from "../src/lib/youtube";
import { parsePlayerPage, youtubeStatus } from "../src/lib/youtube-status";
import { DEFAULT_KABAH_LINKS, kabahForDisplay, kabahSources, normalizeKabah } from "../src/lib/kabah";
import { formatHijri, hijriCalendar, hijriParts, hijriStartShift } from "../src/lib/hijri";
import { khgtFromStored, khgtStaleYears, khgtYears, parseKhgtCalendar } from "../src/lib/khgt";
import { parseKhgtPrayer } from "../src/lib/prayer/service";
import { computeOfflineTimes } from "../src/lib/prayer/offline";
import { normalizeHiddenDays, upcomingIslamicDays } from "../src/lib/islamic-days";
import { addDays, witaToMs } from "../src/lib/time";
import { clockNow, formatOffset, offsetForTime } from "../src/lib/clock";
import { MODULE_TYPES, type ModuleType, type PlaylistItem } from "../src/lib/types";
import { initials } from "../src/components/display/ui";
import { fitCanvas } from "../src/components/display/canvas";
import { mediaUrls } from "../src/components/display/offline";
import { reportRows } from "../src/lib/finance-summary";
import type { FinanceRecent, FinanceSummary } from "../src/lib/types";
import { isAnnouncementLive, tickerItems } from "../src/lib/ticker";
import { PANEL_THEMES, PANEL_THEME_OPTIONS } from "../src/lib/panel-theme";
import {
  DEFAULT_SLIDE_LAYOUTS,
  LAYOUT_SLOTS,
  MODULE_LAYOUT_SLOTS,
  balancedPages,
  normalizeLayouts,
  parseLayoutParam,
} from "../src/lib/layouts";

const items: PlaylistItem[] = MODULE_TYPES.map((type, i) => ({
  id: i + 1,
  type,
  durationSec: 20,
  sort: i,
  enabled: true,
  pinned: false,
}));
const all = Object.fromEntries(MODULE_TYPES.map((t) => [t, true])) as Record<ModuleType, boolean>;
const noOverride = { type: null, until: null };
const types = (list: PlaylistItem[]) => list.map((i) => i.type);

describe("activeItems", () => {
  it("melewati modul nonaktif dan modul tanpa konten", () => {
    const list = items.map((i) => (i.type === "kas" ? { ...i, enabled: false } : i));
    const res = activeItems(list, { ...all, qris: false }, noOverride, 0);
    expect(types(res)).not.toContain("kas");
    expect(types(res)).not.toContain("qris");
    expect(res).toHaveLength(MODULE_TYPES.length - 2);
  });

  it("mengikuti urutan sort", () => {
    const list = items.map((i) => (i.type === "ayat" ? { ...i, sort: -1 } : i));
    expect(activeItems(list, all, noOverride, 0)[0].type).toBe("ayat");
  });

  it("hanya memutar item yang di-pin", () => {
    const list = items.map((i) => (i.type === "kabah" || i.type === "jumat" ? { ...i, pinned: true } : i));
    expect(types(activeItems(list, all, noOverride, 0))).toEqual(["kabah", "jumat"]);
  });

  it("override admin menang sampai kedaluwarsa, walau modul nonaktif", () => {
    const list = items.map((i) => (i.type === "qris" ? { ...i, enabled: false } : i));
    const override = { type: "qris" as const, until: 1000 };
    expect(types(activeItems(list, all, override, 999))).toEqual(["qris"]);
    expect(types(activeItems(list, all, override, 1000))).not.toContain("qris");
  });

  it("mode kamera 'tampilkan terus' hanya memutar slot Ka'bah, tetapi override tetap menang", () => {
    const list = items.map((i) => (i.type === "kabah" ? { ...i, enabled: false } : i));
    expect(types(activeItems(list, all, noOverride, 0, true))).toEqual(["kabah"]);
    expect(types(activeItems(list, all, { type: "kas", until: null }, 0, true))).toEqual(["kas"]);
  });
});

describe("fitCanvas", () => {
  it("mengisi layar penuh: 16:9 tetap 1920x1080, layar lebih tinggi atau lebih lebar menambah ruang kanvas", () => {
    expect(fitCanvas(1920, 1080)).toEqual({ width: 1920, height: 1080, scale: 1 });
    expect(fitCanvas(1440, 900)).toEqual({ width: 1920, height: 1200, scale: 0.75 });
    expect(fitCanvas(1024, 768)).toEqual({ width: 1920, height: 1440, scale: 1024 / 1920 });
    expect(fitCanvas(2560, 1080)).toEqual({ width: 2560, height: 1080, scale: 1 });
  });

  it("berhenti di 4:3 dan 2,4:1 agar tata letak tetap proporsional", () => {
    const tall = fitCanvas(1280, 1024);
    expect([tall.width, tall.height]).toEqual([1920, 1440]);
    expect(tall.scale).toBeCloseTo(1280 / 1920);
    const wide = fitCanvas(3840, 1080);
    expect([wide.width, wide.height]).toEqual([2592, 1080]);
    expect(wide.scale).toBe(1);
  });
});

describe("parseYouTube", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "embed/dQw4w9WgXcQ?"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "embed/dQw4w9WgXcQ?"],
    ["https://www.youtube.com/live/dQw4w9WgXcQ", "embed/dQw4w9WgXcQ?"],
    ["dQw4w9WgXcQ", "embed/dQw4w9WgXcQ?"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", "embed/dQw4w9WgXcQ?"],
    ["https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", "videoseries?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG"],
    ["https://www.youtube.com/embed/videoseries?si=abc&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", "videoseries?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG"],
    ["https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "embed/dQw4w9WgXcQ?"],
  ])("%s", (input, expected) => {
    const url = youtubeEmbedUrl(input);
    expect(url).toContain(expected);
    expect(url).toContain("mute=1");
  });

  it("mengenali link channel lewat halaman /live-nya, tanpa embed live_stream yang sudah tidak didukung YouTube", () => {
    expect(parseYouTube("https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live")).toMatchObject({
      kind: "channel",
      id: "UCos52azQNBgW63_9uDJoPDA",
      page: "https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live",
      embed: null,
    });
    expect(parseYouTube("https://www.youtube.com/embed/live_stream?channel=UCos52azQNBgW63_9uDJoPDA")).toMatchObject({
      kind: "channel",
      id: "UCos52azQNBgW63_9uDJoPDA",
    });
    expect(parseYouTube("https://www.youtube.com/@SaudiQuranTv/live")).toMatchObject({
      kind: "channel",
      id: "@SaudiQuranTv",
      page: "https://www.youtube.com/@SaudiQuranTv/live",
    });
  });

  it("menolak link yang tidak dikenali", () => {
    expect(parseYouTube("")).toBeNull();
    expect(parseYouTube("https://example.com")).toBeNull();
    expect(parseYouTube("https://vimeo.com/123456789")).toBeNull();
  });
});

describe("parsePlayerPage", () => {
  const page = (details: string, status = "OK", embed = true) =>
    `var ytInitialPlayerResponse = {"playabilityStatus":{"status":"${status}","playableInEmbed":${embed}},"videoDetails":{"videoId":"IsJTAdC3-Jw","title":"Makkah \\u0026 Live",${details}}};`;

  it("mengambil ID siaran yang sedang live dari halaman channel", () => {
    expect(parsePlayerPage(page('"isLive":true'), "channel")).toEqual({ status: "ok", videoId: "IsJTAdC3-Jw", title: "Makkah & Live" });
  });

  it("menandai channel yang belum live dan video yang tidak bisa diputar", () => {
    expect(parsePlayerPage(page('"isUpcoming":true,"isLive":true'), "channel").status).toBe("offline");
    expect(parsePlayerPage("<html>channel tanpa siaran</html>", "channel").status).toBe("offline");
    expect(parsePlayerPage(page('"isLive":false', "UNPLAYABLE"), "video").status).toBe("unavailable");
    expect(parsePlayerPage(page('"isLive":false', "OK", false), "video").status).toBe("unavailable");
    expect(parsePlayerPage(page('"isLive":false'), "video").status).toBe("ok");
  });
});

describe("youtubeStatus", () => {
  afterEach(() => vi.restoreAllMocks());

  it("tetap memakai siaran yang tadi live bila pemeriksaan ulang gagal karena gangguan jaringan", async () => {
    const link = parseYouTube("https://www.youtube.com/@CacheUji/live")!;
    const live = '"playabilityStatus":{"status":"OK"},"videoDetails":{"videoId":"IsJTAdC3-Jw","title":"Live","isLive":true}';
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(live)).mockRejectedValue(new Error("timeout"));
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    expect((await youtubeStatus(link)).videoId).toBe("IsJTAdC3-Jw");
    now += 11 * 60_000;
    expect((await youtubeStatus(link)).status).toBe("ok");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 0));
    expect(await youtubeStatus(link)).toMatchObject({ status: "ok", videoId: "IsJTAdC3-Jw" });
  });
});

describe("kabah links", () => {
  it("mengubah format lama (utama + cadangan) menjadi daftar dan mengganti link bawaan yang sudah mati", () => {
    const custom = "https://youtu.be/dQw4w9WgXcQ";
    expect(normalizeKabah({ youtubeUrl: custom, backupUrl: "https://www.youtube.com/watch?v=NGJ2z3cIKHI", sound: false })).toEqual({
      links: [{ url: custom, title: "" }, ...DEFAULT_KABAH_LINKS],
      sound: false,
    });
    expect(normalizeKabah({ youtubeUrl: "", backupUrl: "" }).links).toEqual([]);
    expect(normalizeKabah(undefined).links).toEqual(DEFAULT_KABAH_LINKS);
  });

  it("memutar sesuai urutan, membawa judul, dan membuang link kosong, duplikat, atau tidak dikenal", () => {
    const sources = kabahSources({
      links: [
        { url: "bukan url", title: "" },
        { url: "https://youtu.be/NGJ2z3cIKHI", title: "Kajian" },
        { url: "", title: "" },
        { url: "NGJ2z3cIKHI", title: "Duplikat" },
        { url: "https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", title: "" },
      ],
      sound: true,
    });
    expect(sources.map((x) => x.title)).toEqual(["Kajian", ""]);
    expect(sources[0].src).toContain("embed/NGJ2z3cIKHI?");
    expect(sources[1].src).toContain("embed/videoseries?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
  });

  it("memutar channel lewat ID siaran yang sedang live dan melewati channel yang tidak live", () => {
    const kabah = {
      links: [
        { url: "https://www.youtube.com/@SaudiQuranTv/live", title: "" },
        { url: "https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live", title: "Cadangan" },
      ],
      sound: true,
    };
    expect(kabahSources(kabah)).toEqual([]);
    const sources = kabahSources(kabah, { "@SaudiQuranTv": "IsJTAdC3-Jw" });
    expect(sources).toHaveLength(1);
    expect(sources[0].src).toContain("embed/IsJTAdC3-Jw?");
  });

  it("tetap mengirim youtubeUrl dan backupUrl untuk layar TV versi lama", () => {
    const kabah = {
      links: [
        { url: "https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", title: "" },
        { url: "https://www.youtube.com/@SaudiQuranTv/live", title: "" },
        { url: "https://youtu.be/dQw4w9WgXcQ", title: "" },
      ],
      sound: true,
    };
    expect(kabahForDisplay(kabah, { "@SaudiQuranTv": "IsJTAdC3-Jw" })).toMatchObject({
      youtubeUrl: "https://www.youtube.com/watch?v=IsJTAdC3-Jw",
      backupUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });
    expect(kabahForDisplay({ links: [], sound: true }, {})).toMatchObject({ youtubeUrl: "", backupUrl: "" });
  });
});

describe("formatHijri", () => {
  it("memakai tanggal WITA dan mendukung koreksi hari", () => {
    const ms = witaToMs("2026-11-18", "23:30");
    const base = formatHijri(ms);
    expect(base).toMatch(/^\d{1,2} [A-Za-z' ]+ 14\d\d H$/);
    expect(formatHijri(ms, 1)).not.toBe(base);
  });
});

describe("awal bulan Hijriah sesuai penetapan", () => {
  const noon = (date: string) => witaToMs(date, "12:00");
  const ramadhanLater = { offset: 0, months: [{ year: 1447, month: 9, start: "2026-02-19" }] };

  it("tanpa penetapan mengikuti Umm al-Qura", () => {
    expect(formatHijri(noon("2026-02-18"), { offset: 0, months: [] })).toBe("1 Ramadhan 1447 H");
  });

  it("menggeser kalender sehingga tanggal yang diisi menjadi hari pertama", () => {
    expect(formatHijri(noon("2026-02-18"), ramadhanLater)).toBe("29 Sya'ban 1447 H");
    expect(formatHijri(noon("2026-02-19"), ramadhanLater)).toBe("1 Ramadhan 1447 H");
    expect(formatHijri(noon("2026-03-20"), ramadhanLater)).toBe("30 Ramadhan 1447 H");
    expect(formatHijri(noon("2026-03-21"), ramadhanLater)).toBe("1 Syawal 1447 H");
  });

  it("dua awal bulan berurutan menentukan panjang bulan secara pasti", () => {
    const cal = { offset: 0, months: [...ramadhanLater.months, { year: 1447, month: 10, start: "2026-03-20" }] };
    expect(formatHijri(noon("2026-03-18"), cal)).toBe("28 Ramadhan 1447 H");
    expect(formatHijri(noon("2026-03-19"), cal)).toBe("29 Ramadhan 1447 H");
    expect(formatHijri(noon("2026-03-20"), cal)).toBe("1 Syawal 1447 H");
  });

  it("penetapan yang terlalu jauh dari perhitungan ditolak dan diabaikan", () => {
    const wrong = { year: 1447, month: 9, start: "2026-04-30" };
    expect(hijriStartShift(wrong)).toBeNull();
    expect(hijriStartShift(ramadhanLater.months[0])).toBe(-1);
    expect(formatHijri(noon("2026-04-30"), { offset: 0, months: [wrong] })).toBe(formatHijri(noon("2026-04-30")));
  });
});

describe("kalender KHGT Muhammadiyah", () => {
  const noon = (date: string) => witaToMs(date, "12:00");
  const khgt = [
    { year: 1448, month: 6, start: "2026-11-10" },
    { year: 1448, month: 7, start: "2026-12-10" },
    { year: 1448, month: 8, start: "2027-01-09" },
  ];
  const cal = { offset: 0, months: [], khgt };

  it("menghitung tanggal langsung dari awal bulan KHGT, termasuk hari ke-30", () => {
    expect(formatHijri(noon("2026-12-05"))).toBe("25 Jumadil Akhir 1448 H");
    expect(formatHijri(noon("2026-12-05"), cal)).toBe("26 Jumadil Akhir 1448 H");
    expect(formatHijri(noon("2026-12-09"), cal)).toBe("30 Jumadil Akhir 1448 H");
    expect(formatHijri(noon("2026-12-10"), cal)).toBe("1 Rajab 1448 H");
  });

  it("penetapan pengurus menggantikan KHGT untuk bulan yang sama", () => {
    const manual = { offset: 0, months: [{ year: 1448, month: 6, start: "2026-11-11" }], khgt };
    expect(formatHijri(noon("2026-12-05"), manual)).toBe("25 Jumadil Akhir 1448 H");
    expect(formatHijri(noon("2026-12-09"), manual)).toBe("29 Jumadil Akhir 1448 H");
    expect(formatHijri(noon("2026-12-10"), manual)).toBe("1 Rajab 1448 H");
  });

  it("penetapan pengurus yang berbeda sehari dari KHGT tetap menghasilkan tanggal berurutan tanpa ganda atau terlewat", () => {
    // Data KHGT 1448 H yang sebenarnya (khgt.muhammadiyah.or.id).
    const khgt1448 = ["2026-06-16", "2026-07-15", "2026-08-14", "2026-09-12", "2026-10-12", "2026-11-10", "2026-12-10", "2027-01-09", "2027-02-08", "2027-03-09", "2027-04-08", "2027-05-07"].map(
      (start, i) => ({ year: 1448, month: i + 1, start }),
    );
    const cases = [
      { label: "Ramadhan sehari lebih lambat", months: [{ year: 1448, month: 9, start: "2027-02-09" }], first: ["2027-02-09", 9] },
      { label: "Syawal sehari lebih awal", months: [{ year: 1448, month: 10, start: "2027-03-08" }], first: ["2027-03-08", 10] },
    ] as const;
    for (const c of cases) {
      const cal = { offset: 0, months: [...c.months], khgt: khgt1448 };
      expect(hijriParts(noon(c.first[0]), cal), c.label).toMatchObject({ day: 1, month: c.first[1] });
      let prev = hijriParts(noon("2026-07-01"), cal);
      for (let d = "2026-07-02"; d <= "2027-05-30"; d = addDays(d, 1)) {
        const h = hijriParts(noon(d), cal);
        const sameMonth = h.month === prev.month && h.day === prev.day + 1;
        const nextMonth = h.day === 1 && h.month === (prev.month % 12) + 1 && (prev.day === 29 || prev.day === 30);
        expect(sameMonth || nextMonth, `${c.label}: ${d} ${prev.day}/${prev.month} -> ${h.day}/${h.month}`).toBe(true);
        prev = h;
      }
    }
  });

  it("Umm al-Qura mengabaikan data KHGT", () => {
    const settings = { hijriOffset: 0, hijriMonths: [], khgt: { months: khgt, updatedAt: 1 } };
    expect(hijriCalendar({ ...settings, hijriSource: "khgt" }).khgt).toHaveLength(3);
    expect(hijriCalendar({ ...settings, hijriSource: "ummalqura" }).khgt).toEqual([]);
  });

  it("membaca awal bulan dari halaman kalender KHGT", () => {
    const cell = (d: string) => `<div data-bs-toggle="tooltip" data-bs-html="true" data-bs-title="&lt;div&gt;&lt;strong&gt;${d}&lt;/strong&gt;&lt;/div&gt;"><div>${d}</div></div>`;
    const month = (name: string, range: string, first: string) =>
      `<h2 class="fs-32">\n ${name} 1448 H </h2></div><div class="row"><p class="col-lg-8 text-muted mb-0 fs-18">${range}</p><div class="texture"></div>${cell(first)}${cell("x")}`;
    const html = month("Jumadilakhir", "November 2026 - Desember 2026", "10 Nov") + month("Rajab", "Desember 2026 - Januari 2027", "10 Des") + month("Bulan Asing", "Januari 2027 - Februari 2027", "9 Jan");
    expect(parseKhgtCalendar(html)).toEqual([
      { year: 1448, month: 6, start: "2026-11-10" },
      { year: 1448, month: 7, start: "2026-12-10" },
    ]);
  });

  it("menandai tahun yang belum ada atau lebih dari sepekan untuk diambil ulang", () => {
    const now = noon("2026-12-05");
    expect(khgtYears(now)).toEqual([1447, 1448, 1449]);
    const stored = { years: { 1447: { months: [], fetchedAt: now - 8 * 86_400_000 }, 1448: { months: khgt, fetchedAt: now } } };
    expect(khgtStaleYears(stored, now)).toEqual([1447, 1449]);
    expect(khgtFromStored(stored)).toEqual({ months: khgt, updatedAt: now });
    expect(khgtFromStored(null)).toEqual({ months: [], updatedAt: null });
  });
});

describe("jadwal sholat Muhammadiyah (KHGT)", () => {
  const khgtMakassar = { subuh: "04:27", terbit: "05:37", zuhur: "11:54", ashar: "15:20", maghrib: "18:07", isya: "19:22" };

  it("memetakan respons API KHGT dan menambahkan Imsak 10 menit sebelum Subuh", () => {
    expect(parseKhgtPrayer({ times: khgtMakassar })).toEqual({
      imsak: "04:17",
      subuh: "04:27",
      terbit: "05:37",
      dzuhur: "11:54",
      ashar: "15:20",
      maghrib: "18:07",
      isya: "19:22",
    });
    expect(parseKhgtPrayer({ times: { ...khgtMakassar, isya: "..." } })).toBeNull();
    expect(parseKhgtPrayer(null)).toBeNull();
  });

  it("perhitungan offline Muhammadiyah mendekati KHGT (selisih paling banyak 1 menit)", () => {
    const off = computeOfflineTimes("2026-12-05", -5.181821, 119.44111, "muhammadiyah").times;
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const pairs: [string, string][] = [
      [off.subuh, khgtMakassar.subuh],
      [off.terbit, khgtMakassar.terbit],
      [off.dzuhur, khgtMakassar.zuhur],
      [off.ashar, khgtMakassar.ashar],
      [off.maghrib, khgtMakassar.maghrib],
      [off.isya, khgtMakassar.isya],
    ];
    for (const [a, b] of pairs) expect(Math.abs(mins(a) - mins(b))).toBeLessThanOrEqual(1);
  });
});

describe("upcomingIslamicDays", () => {
  const from = witaToMs("2026-02-01", "12:00");

  it("mengurutkan hari besar terdekat beserta hitung mundurnya", () => {
    const list = upcomingIslamicDays(from, 0, 4);
    expect(list.map((e) => [e.key, e.date, e.daysLeft])).toEqual([
      ["nisfu-syaban", "2026-02-03", 2],
      ["ramadhan", "2026-02-18", 17],
      ["nuzulul-quran", "2026-03-06", 33],
      ["idul-fitri", "2026-03-20", 47],
    ]);
  });

  it("melewati hari besar yang disembunyikan pengurus dan berhenti bila semuanya disembunyikan", () => {
    const list = upcomingIslamicDays(from, 0, 4, ["nisfu-syaban", "nuzulul-quran"]);
    expect(list.map((e) => e.key)).toEqual(["ramadhan", "idul-fitri", "arafah", "idul-adha"]);
    expect(upcomingIslamicDays(from, 0, 4, normalizeHiddenDays(["tahun-baru", "maulid", "isra-miraj", "nisfu-syaban", "ramadhan", "nuzulul-quran", "idul-fitri", "arafah", "idul-adha"]))).toEqual([]);
    expect(normalizeHiddenDays(["maulid", "maulid", "bukan-hari-besar", 3])).toEqual(["maulid"]);
  });

  it("mengikuti awal bulan yang ditetapkan pengurus", () => {
    const cal = { offset: 0, months: [{ year: 1447, month: 10, start: "2026-03-21" }] };
    const idulFitri = upcomingIslamicDays(from, cal, 9).find((e) => e.key === "idul-fitri");
    expect(idulFitri?.date).toBe("2026-03-21");
  });

  it("hari ini dihitung sebagai 0 hari", () => {
    const [first] = upcomingIslamicDays(witaToMs("2026-05-27", "08:00"), 0, 1);
    expect(first).toMatchObject({ key: "idul-adha", daysLeft: 0 });
  });
});

describe("initials", () => {
  it("mengabaikan gelar akademik di belakang koma", () => {
    expect(initials("Mursalim, S.Pd.")).toBe("M");
    expect(initials("Ustadz Dr. H. Ibrahim BR, M.Pd")).toBe("IB");
  });
});

describe("tickerItems", () => {
  const ann = (title: string, body: string, showTicker = true) => ({ title, body, showTicker });

  it("memakai pengumuman bertanda running text, lalu hari besar terdekat sebagai sorotan", () => {
    const items = tickerItems([ann("Kerja bakti", "Ahad pagi"), ann("", "Hanya panel", false)], "Masjid A", {
      name: "Isra Mi'raj",
      daysLeft: 3,
    });
    expect(items).toEqual([
      { text: "Kerja bakti: Ahad pagi" },
      { text: "Isra Mi'raj 3 hari lagi", highlight: true },
    ]);
  });

  it("memakai kalimat bawaan bila belum ada pengumuman untuk running text", () => {
    const items = tickerItems([ann("", "Hanya panel", false)], "Masjid A", { name: "Idul Fitri", daysLeft: 0 });
    expect(items[0].text).toBe("Selamat datang di Masjid A");
    expect(items).toHaveLength(4);
    expect(items.at(-1)).toEqual({ text: "Hari ini: Idul Fitri", highlight: true });
  });

  it("hanya menganggap pengumuman aktif yang belum lewat tanggal tampilnya", () => {
    expect(isAnnouncementLive({ active: true, endsAt: null }, "2026-11-30")).toBe(true);
    expect(isAnnouncementLive({ active: true, endsAt: "2026-11-30" }, "2026-11-30")).toBe(true);
    expect(isAnnouncementLive({ active: true, endsAt: "2026-11-29" }, "2026-11-30")).toBe(false);
    expect(isAnnouncementLive({ active: false, endsAt: null }, "2026-11-30")).toBe(false);
  });
});

describe("layout slide", () => {
  it("memakai layout bawaan untuk nilai kosong atau tidak dikenal", () => {
    expect(normalizeLayouts(null)).toEqual(DEFAULT_SLIDE_LAYOUTS);
    expect(normalizeLayouts({ kas: "papan", kajian: "galeri", donatur: 3, lain: "x" })).toEqual({
      ...DEFAULT_SLIDE_LAYOUTS,
      kas: "papan",
    });
  });

  it("membaca parameter demo layout", () => {
    expect(parseLayoutParam("kajian:mihrab, haribesar:linimasa,kas:salah,rusak")).toEqual({
      ...DEFAULT_SLIDE_LAYOUTS,
      kajian: "mihrab",
      haribesar: "linimasa",
    });
    expect(parseLayoutParam(null)).toEqual(DEFAULT_SLIDE_LAYOUTS);
  });

  it("setiap jenis slide berlayout dimiliki tepat satu modul", () => {
    const owners = LAYOUT_SLOTS.map((slot) => MODULE_TYPES.filter((type) => MODULE_LAYOUT_SLOTS[type].includes(slot)));
    expect(owners.every((list) => list.length === 1)).toBe(true);
  });

  it("membagi halaman dengan ukuran seimbang", () => {
    expect(balancedPages([1, 2, 3, 4, 5, 6, 7, 8], 6).map((p) => p.length)).toEqual([4, 4]);
    expect(balancedPages([1, 2, 3, 4, 5, 6, 7, 8, 9], 4).map((p) => p.length)).toEqual([3, 3, 3]);
    expect(balancedPages([1, 2, 3], 8)).toEqual([[1, 2, 3]]);
    expect(balancedPages([], 4)).toEqual([]);
  });
});

describe("tema aplikasi", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = hex
      .slice(1)
      .match(/../g)!
      .map((h) => {
        const c = parseInt(h, 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it("teks di atas kanvas setiap tema memenuhi kontras WCAG AA", () => {
    for (const theme of PANEL_THEMES) {
      const p = PANEL_THEME_OPTIONS[theme].palette;
      // Judul halaman putih, deskripsi on-canvas, dan teks emas muda di save bar.
      expect(contrast("#ffffff", p.dark), theme).toBeGreaterThanOrEqual(7);
      expect(contrast(p.onCanvas, p.dark), theme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.onCanvas, p.deep), theme).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#f2d9a6", p.navy), theme).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("mediaUrls", () => {
  it("collects every content image in nested display data once", () => {
    const state = {
      slides: [{ image: "/uploads/abc-123.webp" }, { image: "/uploads/abc-123.webp" }],
      board: [{ photo: "/uploads/ketua.jpg" }, { photo: null }],
      settings: { qris: { image: "/masjid/qris.jpg" } },
    };
    expect(mediaUrls(state).sort()).toEqual(["/masjid/qris.jpg", "/uploads/abc-123.webp", "/uploads/ketua.jpg"]);
  });

  it("ignores other paths, external links, and path traversal", () => {
    expect(mediaUrls(["/api/display/state", "https://example.com/uploads/a.jpg", "/uploads/../admin", "uploads/a.jpg"])).toEqual([]);
  });
});

describe("reportRows (rincian slide kas)", () => {
  const report = (recent: FinanceRecent[], monthIn = 0): FinanceSummary => ({
    balance: 150000, monthIn, monthOut: 0, month: "2026-12", monthLabel: "Desember 2026", year: 2026,
    recent, categories: [], donors: [], monthDonors: 0, ziswaf: [],
  });
  const tx = (id: number, date: string, kind: "in" | "out", amount: number, description: string): FinanceRecent => ({
    id, date, kind, amount, description, category: null,
  });

  it("does not list transactions from another month under the report month totals", () => {
    const f = report([tx(2, "2026-11-27", "out", 50000, "Listrik"), tx(1, "2026-11-27", "in", 200000, "Infaq")]);
    expect(reportRows(f, "in")).toEqual([]);
    expect(reportRows(f, "out")).toEqual([]);
  });

  it("falls back to uncategorized transactions of the same month only", () => {
    const f = report([tx(3, "2026-12-02", "in", 100000, "Infaq Jumat"), tx(1, "2026-11-27", "in", 70000, "Infaq lama")], 100000);
    expect(reportRows(f, "in")).toEqual([{ name: "Infaq Jumat", amount: 100000 }]);
  });
});

describe("koreksi jam masjid", () => {
  // 23:59:30 WITA.
  const real = witaToMs("2026-12-24", "23:59") + 30_000;

  it("menghitung koreksi ke jam yang diketik, memilih selisih terdekat melewati tengah malam", () => {
    expect(offsetForTime("23:59:30", real)).toBe(0);
    expect(offsetForTime("23:57", real)).toBe(-150);
    expect(offsetForTime("00:01:30", real)).toBe(120);
    expect(offsetForTime("12:00", real)).toBe(-(11 * 3600 + 59 * 60 + 30));
    expect(offsetForTime("24:00", real)).toBeNull();
    expect(offsetForTime("jam", real)).toBeNull();
  });

  it("menggeser jam server dan menuliskan koreksinya", () => {
    expect(clockNow({ offsetSec: 120 }, real)).toBe(real + 120_000);
    expect(clockNow(undefined, real)).toBe(real);
    expect([formatOffset(0), formatOffset(125), formatOffset(-5400)]).toEqual(["tanpa koreksi", "+2 menit 5 detik", "−1 jam 30 menit"]);
  });
});
