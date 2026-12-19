import { describe, expect, it } from "vitest";
import {
  financeWindowStart,
  HIDDEN_DONOR,
  monthlySeries,
  monthlySeriesStart,
  summarizeFinance,
  type FinanceRow,
} from "../src/lib/finance-summary";
import { categoryOptions } from "../src/lib/finance-categories";
import {
  financePeriods,
  financeWeeks,
  periodEnd,
  periodLabel,
  periodStart,
  rangeLedger,
  switchPeriod,
  weekLabel,
  weekLedger,
  weekStart,
} from "../src/lib/finance-week";
import type { FinanceCategory } from "../src/lib/types";

let nextId = 1;
const row = (r: Partial<FinanceRow> & Pick<FinanceRow, "date" | "kind" | "amount">): FinanceRow => ({
  id: nextId++,
  donor: "",
  showDonor: false,
  category: null,
  ziswaf: null,
  ...r,
});

const TODAY = "2026-03-15";

describe("ringkasan kas", () => {
  it("menjumlah pemasukan dan pengeluaran bulan ini saja", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-01", kind: "in", amount: 100 }),
        row({ date: "2026-03-10", kind: "out", amount: 40 }),
        row({ date: "2026-02-28", kind: "in", amount: 999 }),
      ],
      TODAY,
    );
    expect(s.monthIn).toBe(100);
    expect(s.monthOut).toBe(40);
    expect(s.year).toBe(2026);
  });

  it("tidak menghitung pemasukan saldo awal sebagai pemasukan bulan ini atau rincian kategori", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-01", kind: "in", amount: 8_000, category: "Saldo Awal Masjid", opening: true }),
        row({ date: "2026-03-02", kind: "in", amount: 100, category: "Kotak amal" }),
      ],
      TODAY,
    );
    expect(s.monthIn).toBe(100);
    expect(s.categories).toEqual([{ name: "Kotak amal", kind: "in", amount: 100 }]);
  });

  it("merinci kategori bulan ini, terbesar dulu, dan memisahkan jenis", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-02", kind: "in", amount: 300, category: "Kotak amal" }),
        row({ date: "2026-03-09", kind: "in", amount: 200, category: "Kotak amal" }),
        row({ date: "2026-03-05", kind: "out", amount: 700, category: "Listrik" }),
        row({ date: "2026-03-06", kind: "in", amount: 50 }),
        row({ date: "2026-02-20", kind: "out", amount: 5000, category: "Listrik" }),
      ],
      TODAY,
    );
    expect(s.categories).toEqual([
      { name: "Listrik", kind: "out", amount: 700 },
      { name: "Kotak amal", kind: "in", amount: 500 },
      { name: "Tanpa kategori", kind: "in", amount: 50 },
    ]);
  });

  it("tidak membuat rincian bila semua transaksi tanpa kategori", () => {
    const s = summarizeFinance([row({ date: "2026-03-02", kind: "in", amount: 300 })], TODAY);
    expect(s.categories).toEqual([]);
  });

  it("merekap ZISWAF per jenis: pemasukan = penerimaan, pengeluaran = penyaluran", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-03", kind: "in", amount: 1000, ziswaf: "zakat", category: "Zakat mal" }),
        row({ date: "2026-03-04", kind: "out", amount: 400, ziswaf: "zakat", category: "Penyaluran zakat" }),
        row({ date: "2026-01-10", kind: "in", amount: 500, ziswaf: "zakat", category: "Zakat mal" }),
        row({ date: "2025-12-31", kind: "in", amount: 9999, ziswaf: "zakat", category: "Zakat mal" }),
        row({ date: "2026-02-01", kind: "in", amount: 70, ziswaf: "wakaf", category: "Wakaf" }),
      ],
      TODAY,
    );
    const by = Object.fromEntries(s.ziswaf.map((z) => [z.kind, z]));
    expect(by.zakat).toEqual({ kind: "zakat", monthIn: 1000, monthOut: 400, yearIn: 1500, yearOut: 400 });
    expect(by.wakaf).toEqual({ kind: "wakaf", monthIn: 0, monthOut: 0, yearIn: 70, yearOut: 0 });
    expect(by.infaq.yearIn).toBe(0);
    expect(s.ziswaf.map((z) => z.kind)).toEqual(["zakat", "infaq", "sedekah", "wakaf"]);
  });

  it("menyembunyikan nama donatur yang tidak bersedia tampil", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-10", kind: "in", amount: 100, donor: "Bapak Ahmad", showDonor: true }),
        row({ date: "2026-03-12", kind: "in", amount: 200, donor: "Ibu Rahasia", showDonor: false }),
      ],
      TODAY,
    );
    expect(s.donors.map((d) => d.name)).toEqual([HIDDEN_DONOR, "Bapak Ahmad"]);
    expect(JSON.stringify(s)).not.toContain("Rahasia");
  });

  it("hanya memuat donatur pemasukan bernama dalam 60 hari terakhir, terbaru dulu, maksimal 8", () => {
    const rows = [
      row({ date: "2026-03-14", kind: "out", amount: 10, donor: "Bukan donatur", showDonor: true }),
      row({ date: "2026-03-14", kind: "in", amount: 10, donor: "   ", showDonor: true }),
      row({ date: "2026-01-10", kind: "in", amount: 10, donor: "Terlalu lama", showDonor: true }),
      row({ date: "2026-03-20", kind: "in", amount: 10, donor: "Tanggal depan", showDonor: true }),
      ...Array.from({ length: 9 }, (_, i) =>
        row({ date: `2026-03-${String(i + 1).padStart(2, "0")}`, kind: "in", amount: 10, donor: `Donatur ${i + 1}`, showDonor: true }),
      ),
    ];
    const names = summarizeFinance(rows, TODAY).donors.map((d) => d.name);
    expect(names).toHaveLength(8);
    expect(names[0]).toBe("Donatur 9");
    expect(names).not.toContain("Donatur 1");
    expect(names.join()).not.toMatch(/Bukan donatur|Terlalu lama|Tanggal depan/);
  });

  it("menghitung donatur berbeda bulan ini tanpa peduli huruf besar", () => {
    const s = summarizeFinance(
      [
        row({ date: "2026-03-01", kind: "in", amount: 10, donor: "Ahmad" }),
        row({ date: "2026-03-08", kind: "in", amount: 10, donor: " ahmad " }),
        row({ date: "2026-03-09", kind: "in", amount: 10, donor: "Fatimah" }),
        row({ date: "2026-02-27", kind: "in", amount: 10, donor: "Bulan lalu" }),
      ],
      TODAY,
    );
    expect(s.monthDonors).toBe(2);
  });

  it("memuat data sejak awal tahun atau 60 hari lalu, mana yang lebih dulu", () => {
    expect(financeWindowStart("2026-08-20")).toBe("2026-01-01");
    expect(financeWindowStart("2026-01-15")).toBe("2025-11-16");
  });
});

describe("grafik kas bulanan", () => {
  it("mengisi bulan kosong dengan 0 dan melintasi pergantian tahun", () => {
    const series = monthlySeries(
      [
        { month: "2025-10", kind: "in", total: 500 },
        { month: "2025-10", kind: "out", total: 200 },
        { month: "2026-02", kind: "in", total: 75 },
        { month: "2025-08", kind: "in", total: 9999 },
      ],
      "2026-02-14",
    );
    expect(series.map((m) => m.month)).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(series[1]).toEqual({ month: "2025-10", short: "Okt", label: "Oktober 2025", in: 500, out: 200 });
    expect(series[0]).toMatchObject({ in: 0, out: 0 });
    expect(series[5]).toMatchObject({ short: "Feb", in: 75, out: 0 });
  });

  it("memuat transaksi sejak awal bulan terlama", () => {
    expect(monthlySeriesStart("2026-02-14")).toBe("2025-09-01");
    expect(monthlySeriesStart("2026-12-31", 3)).toBe("2026-10-01");
  });
});

describe("buku kas per pekan", () => {
  const tx = (id: number, date: string, kind: "in" | "out", amount: number) => ({ id, date, kind, amount });

  it("starts weeks on Monday, across month and year boundaries", () => {
    expect(weekStart("2026-12-14")).toBe("2026-12-14"); // Senin
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Ahad
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
    expect(weekLabel("2026-12-14")).toBe("14–20 Desember 2026");
    expect(weekLabel("2026-11-30")).toBe("30 November – 6 Desember 2026");
    expect(weekLabel("2026-12-28")).toBe("28 Desember 2026 – 3 Januari 2027");
    expect(weekLabel("2026-11-30", true)).toBe("30 Nov – 6 Des 2026");
  });

  it("lists weeks with transactions plus the current week, newest first", () => {
    const weeks = financeWeeks([tx(1, "2026-11-27", "in", 1), tx(2, "2026-11-28", "out", 1), tx(3, "2026-12-02", "in", 1)], "2026-12-15");
    expect(weeks.map((w) => [w.start, w.count, w.current])).toEqual([
      ["2026-12-14", 0, true],
      ["2026-11-30", 1, false],
      ["2026-11-23", 2, false],
    ]);
    expect(financeWeeks([], "2026-12-15", "2026-11-04").map((w) => [w.start, w.count])).toEqual([
      ["2026-12-14", 0],
      ["2026-11-02", 0],
    ]);
  });

  it("carries the balance before the week and runs it through the week in date order", () => {
    const items = [
      tx(5, "2026-12-16", "out", 30000),
      tx(1, "2026-12-01", "in", 100000),
      tx(4, "2026-12-14", "in", 50000),
      tx(6, "2026-12-21", "in", 999000), // pekan berikutnya: tidak ikut
    ];
    const ledger = weekLedger(items, "2026-12-14");
    expect(ledger.opening).toBe(100000);
    expect(ledger.rows.map((r) => [r.no, r.item.id, r.in, r.out, r.balance])).toEqual([
      [1, 4, 50000, 0, 150000],
      [2, 5, 0, 30000, 120000],
    ]);
    expect([ledger.totalIn, ledger.totalOut, ledger.closing]).toEqual([50000, 30000, 120000]);
  });

  it("builds monthly and all-time ledgers", () => {
    expect([periodStart("month", "2026-02-17"), periodEnd("month", "2026-02-01"), periodEnd("month", "2028-02-01")]).toEqual([
      "2026-02-01",
      "2026-02-28",
      "2028-02-29",
    ]);
    expect(periodLabel("month", "2026-12-01")).toBe("Desember 2026");
    const items = [tx(1, "2026-11-30", "in", 100000), tx(2, "2026-12-01", "out", 40000), tx(3, "2026-12-31", "in", 5000)];
    expect(financePeriods(items, "2026-12-16", null, "month").map((p) => [p.start, p.count, p.current])).toEqual([
      ["2026-12-01", 2, true],
      ["2026-11-01", 1, false],
    ]);
    const month = rangeLedger(items, "2026-12-01", periodEnd("month", "2026-12-01"));
    expect([month.opening, month.rows.map((r) => r.item.id), month.closing]).toEqual([100000, [2, 3], 65000]);
    const [all] = financePeriods(items, "2026-12-16", null, "all");
    const ledger = rangeLedger(items, all.start, periodEnd("all", all.start));
    expect([all.count, ledger.opening, ledger.rows.length, ledger.closing]).toEqual([3, 0, 3, 65000]);
  });

  it("adds opening-balance income inside the period to the opening balance instead of income", () => {
    const items: (ReturnType<typeof tx> & { opening?: boolean })[] = [
      { ...tx(1, "2026-12-04", "in", 8000), opening: true },
      tx(2, "2026-12-11", "in", 100),
      tx(3, "2026-12-11", "out", 300),
    ];
    const ledger = rangeLedger(items, "2026-12-01", "2026-12-31", (e) => !!e.opening);
    expect([ledger.opening, ledger.totalIn, ledger.totalOut, ledger.closing]).toEqual([8000, 100, 300, 7800]);
    expect(ledger.rows.map((r) => [r.item.id, r.in, r.balance, !!r.opening])).toEqual([
      [1, 0, 8000, true],
      [2, 100, 8100, false],
      [3, 0, 7800, false],
    ]);
  });

  it("keeps the chosen period when switching views, but not when leaving the all-time view", () => {
    expect(switchPeriod("week", "month", "2026-12-14")).toBe("2026-12-01");
    expect(switchPeriod("month", "week", "2026-12-01")).toBe("2026-11-30");
    expect(switchPeriod("all", "week", periodStart("all", "2026-12-16"))).toBeNull();
    expect(switchPeriod("week", "all", null)).toBeNull();
  });
});

describe("pilihan kategori kas", () => {
  const cat = (c: Partial<FinanceCategory> & Pick<FinanceCategory, "id" | "name" | "kind">): FinanceCategory => ({
    ziswaf: null,
    active: true,
    sort: c.id,
    ...c,
  });
  const categories = [
    cat({ id: 1, name: "Kotak amal Jumat", kind: "in", ziswaf: "infaq", code: "4901012" }),
    cat({ id: 2, name: "Sewa Ruang", kind: "in", code: "49020" }),
    cat({ id: 3, name: "Saldo Awal Masjid", kind: "in", code: "49010" }),
    cat({ id: 4, name: "Pemasukan lain", kind: "in" }),
    cat({ id: 5, name: "Lama", kind: "in", active: false }),
    cat({ id: 6, name: "Tagihan", kind: "out", code: "50020" }),
  ];

  it("groups ZISWAF, coded master accounts by code, then the rest, with codes in labels", () => {
    expect(categoryOptions(categories, { kind: "in" }).map((o) => [o.group, o.label])).toEqual([
      ["ZISWAF", "Kotak amal Jumat (Infaq) · 4901012"],
      ["Akun master keuangan", "Saldo Awal Masjid · 49010"],
      ["Akun master keuangan", "Sewa Ruang · 49020"],
      ["Lainnya", "Pemasukan lain"],
    ]);
  });

  it("keeps requested inactive categories and prefixes groups with the kind when both kinds are listed", () => {
    const options = categoryOptions(categories, { keep: [5] });
    expect(options.find((o) => o.value === "5")).toEqual({ value: "5", label: "Lama (nonaktif)", group: "Pemasukan · Lainnya" });
    expect(options.at(-1)?.group).toBe("Pengeluaran · Akun master keuangan");
  });
});
