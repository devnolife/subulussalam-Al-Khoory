import { describe, expect, it } from "vitest";
import { createDemoState } from "../src/lib/demo";
import { khutbahScreen, khutbahState, showsContent } from "../src/lib/khutbah";
import type { KhutbahMode, ModuleType } from "../src/lib/types";
import { arrangeKajian } from "../src/lib/kajian";
import { contentAvailability, ramadhanFor } from "../src/lib/playlist";
import { prayerPhase } from "../src/lib/prayer/schedule";
import { witaDateStr } from "../src/lib/time";

describe("simulasi data contoh", () => {
  const now = Date.parse("2026-11-22T09:00:00Z");

  it("membuat kegiatan dan jadwal contoh untuk hari WITA yang diminta", () => {
    const state = createDemoState(now, "kajian", "normal");
    expect(state.demo?.phase).toBe("normal");
    expect(state.display.override.type).toBe("kajian");
    expect(state.camera).toBeNull();
    expect(arrangeKajian(state.kajian, now)[0].relative).toBe("Hari ini");
    expect(state.kajian[0].presenter?.name).toContain("contoh");
    expect(state.prayer.today.date).toBe(witaDateStr(now));
    expect(state.prayer.tomorrow.date).toBe("2026-11-23");
    expect(state.prayer.today.source).toBe("offline");
    expect(state.settings.qris.image).toBe("/demo-qris.svg");
  });

  it.each(["adzan", "doa", "iqamah", "shalat"] as const)("memulai simulasi fase %s", (phase) => {
    const state = createDemoState(now, "kajian", phase);
    expect(prayerPhase(now, state.prayer.today, state.settings.prayer, state.settings.manualPrayer).kind).toBe(phase);
  });

  it("simulasi hari Jum'at tetap menampilkan doa dan hitung mundur iqamah", () => {
    const friday = Date.parse("2026-11-20T03:00:00Z");
    for (const phase of ["doa", "iqamah"] as const) {
      const state = createDemoState(friday, "kajian", phase);
      expect(prayerPhase(friday, state.prayer.today, state.settings.prayer, state.settings.manualPrayer).kind).toBe(phase);
    }
  });

  it("menerapkan tema hanya pada pratinjau yang memilihnya", () => {
    const marun = createDemoState(now, "kas", "iqamah", "marun");
    const klasik = createDemoState(now, "kas", "iqamah", "klasik");
    const bawaan = createDemoState(now, "kas", "iqamah");
    expect(marun.display.theme).toBe("marun");
    expect(klasik.display).toEqual({ ...bawaan.display, theme: "klasik" });
    expect(bawaan.display.theme).toBe("bawaan");
    expect(marun.settings).toEqual(bawaan.settings);
  });

  it("membatasi parameter dan menyiapkan pengumuman darurat contoh", () => {
    const state = createDemoState(now, "not-a-module", "emergency");
    expect(state.display.override.type).toBe("kajian");
    expect(state.settings.emergency.active).toBe(true);
    expect(state.settings.emergency.text).toContain("SIMULASI");
    expect(createDemoState(now, null, "invalid").demo?.phase).toBe("normal");
  });

  it("menyimulasikan musim Ramadhan agar modul Ramadhan dan pengurus bisa dicoba kapan saja", () => {
    const state = createDemoState(now, "ramadhan", "normal");
    const view = ramadhanFor(state, now);
    expect(view?.fasting).toMatchObject({ when: "today", day: 12 });
    expect(view?.tonight?.night).toBe(13);
    expect(view?.ied?.kind).toBe("fitri");
    expect(contentAvailability(state, now)).toMatchObject({ ramadhan: true, pengurus: true, kajian: true });
  });

  it("melewati slide Hari Besar Islam hanya bila semua hari besar disembunyikan", () => {
    const state = createDemoState(now, null, "normal");
    expect(contentAvailability(state, now).haribesar).toBe(true);
    state.settings.islamicDays = { hidden: ["maulid", "isra-miraj"] };
    expect(contentAvailability(state, now).haribesar).toBe(true);
    state.settings.islamicDays = { hidden: ["tahun-baru", "maulid", "isra-miraj", "nisfu-syaban", "ramadhan", "nuzulul-quran", "idul-fitri", "arafah", "idul-adha"] };
    expect(contentAvailability(state, now).haribesar).toBe(false);
  });
});

describe("tampilan saat khutbah Jum'at", () => {
  const now = Date.parse("2026-11-22T09:00:00Z");
  const khutbah = (mode: KhutbahMode, module: ModuleType = "kajian") => ({ mode, title: "", text: "", module, minutes: 30, shalatMin: 12 });

  it("hanya berlaku pada bagian khutbah Jum'at", () => {
    const state = createDemoState(now, null, "normal");
    const jumat = { kind: "shalat", prayer: "dzuhur", isJumat: true, khutbah: true, endsAt: now } as const;
    expect(khutbahScreen(jumat, state)?.mode).toBe("khutbah");
    expect(khutbahScreen({ ...jumat, khutbah: false }, state)).toBeNull();
  });

  it("mode slide menahan slide pilihan, atau Beranda bila slide itu kosong, dan mematikan suara Live Ka'bah", () => {
    const state = createDemoState(now, null, "normal");
    const view = khutbahState(state, khutbah("slide"), now);
    expect(view.display.override).toEqual({ type: "kajian", until: null });
    expect(view.settings.kabah.sound).toBe(false);
    expect(khutbahState({ ...state, slides: [] }, khutbah("slide", "slides"), now).display.override.type).toBe("beranda");
  });

  it("tampilan biasa tidak mengubah urutan slide", () => {
    const state = createDemoState(now, null, "normal");
    const view = khutbahState(state, khutbah("biasa"), now);
    expect(view.display).toBe(state.display);
    expect(view.settings.kabah.sound).toBe(false);
    expect(showsContent(khutbah("biasa"))).toBe(true);
    expect(showsContent(khutbah("teks"))).toBe(false);
  });
});
