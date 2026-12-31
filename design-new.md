# DESIGN.md: Panel Pengelola TV Masjid

Spesifikasi desain lengkap untuk UI panel admin di
[panel-tv-masjid.vercel.app/design/admin-dashboard/](https://panel-tv-masjid.vercel.app/design/admin-dashboard/),
ditambah layar TV dari [panel-tv-masjid.vercel.app](https://panel-tv-masjid.vercel.app/) (bagian 20).
Tujuannya agar tampilan ini bisa dibuat ulang di project lain dengan hasil yang sama persis.

- Sumber kebenaran: [`dashboard.css`](./dashboard.css), [`index.html`](./index.html), [`lib.js`](./lib.js) (ikon, medalion), [`fields.js`](./fields.js) (markup form), [`pages.js`](./pages.js) (komposisi halaman), [`dashboard.js`](./dashboard.js) (perilaku). Versi yang didokumentasikan: commit `9c174dd`.
- Semua angka di dokumen ini diambil langsung dari kode, bukan perkiraan dari screenshot.
- Screenshot referensi ada di [`screenshots/`](./screenshots/): desktop 1440 px (full page), state khusus, dan mobile 390×844.

![Beranda desktop](screenshots/desktop-01-beranda.jpg)

---

## Daftar isi

1. [Karakter visual](#1-karakter-visual)
2. [Warna](#2-warna)
3. [Gradien](#3-gradien)
4. [Motif latar](#4-motif-latar)
5. [Tipografi](#5-tipografi)
6. [Spasi, radius, border](#6-spasi-radius-border)
7. [Elevasi dan z-index](#7-elevasi-dan-z-index)
8. [Motion](#8-motion)
9. [Ikon](#9-ikon)
10. [Ornamen](#10-ornamen)
11. [Kerangka layout (shell)](#11-kerangka-layout-shell)
12. [Responsif](#12-responsif)
13. [Komponen](#13-komponen)
14. [Pola interaksi](#14-pola-interaksi)
15. [Aksesibilitas](#15-aksesibilitas)
16. [Komposisi per halaman](#16-komposisi-per-halaman)
17. [Microcopy](#17-microcopy)
18. [Do dan don't](#18-do-dan-dont)
19. [Panduan porting](#19-panduan-porting)
20. [Layar TV](#20-layar-tv)

---

## 1. Karakter visual

**"Kanvas navy, kartu krem datar, aksen emas."** Panel meniru bahasa visual layar TV masjid: biru navy dari running text, emas dari bingkai dan badge sholat, serta ornamen geometri Islam yang digambar ulang dengan SVG/CSS.

| Lapisan | Perlakuan |
|---|---|
| Kanvas konten (`.main`) | Gradien navy `#0a2a66 → #071d4a` + motif bintang emas tipis (opacity stroke 0.05) |
| Sidebar | Gradien krem `#fffdf8 → #fbf3e2` (alpha 0.95), garis kanan 1px `#e6d3ad` |
| Kontainer (kartu) | Krem datar `#fbf3e2`, border 2px `#d9bd84`, radius 22, **tanpa shadow** |
| Kontrol yang bisa diedit | Putih `#fff` di atas krem, sehingga field langsung terlihat |
| Aksen / status aktif | Gradien emas `#a87d3f → #5a3f18`, teks putih |

Prinsip:

1. **Datar.** Tidak ada `box-shadow` pada kartu, tombol, atau input. Shadow hanya untuk lapisan yang mengambang: drawer, toast, dan knob switch.
2. **Garis, bukan ruang kosong.** Pemisah memakai garis 1px (grid line di Beranda), garis putus-putus antar-baris, dan border. Kerapatan konten dijaga; hindari celah lebar.
3. **Satu aksen: emas.** Hijau dan merah hanya untuk makna uang masuk/keluar dan status (live, error, hapus).
4. **Putih = bisa diedit, krem = wadah, navy = kanvas.**
5. **Ornamen samar.** Motif di area gelap memakai opacity 0.035–0.05. Ornamen utama berupa belah ketupat 9px di depan judul kartu.
6. **Meniru TV.** Menu aktif seperti badge sholat yang sedang berlangsung, save bar seperti bar running text, banner saldo seperti banner total di slide keuangan.

---

## 2. Warna

### 2.1 Token (`:root`)

| Token | Hex | Peran |
|---|---|---|
| `--bg` | `#f6f9fc` | Latar `body` (terlihat samar di balik sidebar) |
| `--ink` | `#2a3140` | Teks utama, latar toast |
| `--ink-soft` | `#4a5568` | Label form, teks menu, teks sekunder kuat |
| `--muted` | `#5f6673` | Hint, catatan, sub-teks, label stat |
| `--gold-light` | `#f2d9a6` | Teks/ikon emas di atas gelap (navy, emas tua) |
| `--gold` | `#b8924f` | Ikon, belah ketupat, label grup menu, border fokus |
| `--gold-dark` | `#7a5726` | Teks tombol default, link, nama opsi terpilih |
| `--gold-deep` | `#5a3f18` | Ujung gelap gradien emas |
| `--line` | `#e6d3ad` | Garis halus: pemisah baris, border chip/kartu dalam |
| `--line-strong` | `#d9bd84` | Border kartu, tombol, input; warna grid line |
| `--cream` | `#fffdf8` | Latar tombol default, sheet, awal gradien drawer |
| `--cream-2` | `#fbf3e2` | Latar kartu, sel board, bottom nav |
| `--navy` | `#0e3a8a` | Awal gradien ticker dan save bar |
| `--navy-dark` | `#0a2a66` | Awal gradien kanvas, akhir gradien ticker/save bar |
| `--navy-deep` | `#071d4a` | Akhir gradien kanvas, scrim sheet |
| `--on-navy` | `#c9d5ee` | Deskripsi halaman dan hint yang langsung di atas navy |
| `--green` | `#2f7d5b` | Pemasukan, indikator "Langsung" |
| `--red` | `#b4533c` | Pengeluaran, hapus, error, tanda wajib |

### 2.2 Warna literal (dipakai langsung di komponen)

| Hex / rgba | Dipakai di |
|---|---|
| `#ffffff` | Input, stepper, chip, opsi layout, prayer card, event, person, `code` |
| `#8a6630` | Border tombol primary, chip dan item sheet aktif |
| `#8c6a35` | Ujung gradien dan titik bulat `.rule`, ujung bawah gradien jam |
| `#c9a66b` | Bingkai preview (6px), ticker (5px), save bar (4px), border `.btn--gold`, separator ticker |
| `#f6e3bb` | Awal gradien `.btn--gold`; teks label di atas emas tua (datebox, stat gelap, banner) |
| `#3d2a0e` | Teks `.btn--gold` |
| `#f8eed8` | Hover sel stat / tile rotasi |
| `#f5e8cc` | Active (ditekan) sel stat / tile rotasi |
| `#e5dcc8` | Track switch saat mati |
| `#a8a29e` | Placeholder input |
| `#fff8f5` / `#efcfc5` | Latar / border `.btn--danger` |
| `#eef0f3` | Latar pill "Sudah lewat" |
| `#f3ead8` | Latar placeholder foto |
| `#0b1220` | Latar preview sebelum iframe termuat |
| `#e2c48a → #a87d3f` | Isi batang persentase ZISWAF |
| `rgba(184,146,79,.1)` | Hover link menu |
| `rgba(184,146,79,.14)` | Latar pill default, datebox rutin |
| `rgba(184,146,79,.16)` | Latar tag "Prototipe", track batang, stepper button active |
| `rgba(184,146,79,.2)` | Ring fokus input (4px); pill bnav saat sheet terbuka |
| `rgba(184,146,79,.6)` | Outline `:focus-visible` (3px) |
| `rgba(242,217,166,.5)` | Outline dalam menu aktif; border dalam banner |
| `rgba(42,49,64,.35)` | Scrim drawer |
| `rgba(7,29,74,.45)` | Scrim sheet mobile |

### 2.3 Kontras (WCAG, dihitung)

| Pasangan | Rasio | Catatan |
|---|---|---|
| ink / cream-2 | 11.80 | Teks utama |
| ink-soft / cream-2 | 6.82 | Label |
| muted / cream-2 | 5.23 | Hint |
| muted / putih | 5.78 | Hint di dalam kartu putih |
| gold-dark / cream | 6.42 | Teks tombol |
| putih / navy-dark | 13.67 | Judul halaman |
| on-navy / navy-dark | 9.27 | Deskripsi halaman |
| gold-light / navy | 7.66 | Sub-teks save bar |
| `#3d2a0e` / `#c9a66b` | 5.96 | Tombol emas |
| red / `#fff8f5` | 4.71 | Tombol hapus |
| green / cream-2 | 4.52 | Total pemasukan |
| putih / `#a87d3f` | 3.70 | Ujung terang gradien emas, hanya aman untuk teks tebal ≥15px |
| gold / cream-2 | 2.62 | **Hanya untuk ikon dan ornamen.** Label grup menu memakai warna ini (11px). Saat porting, pertimbangkan `--gold-dark` |
| `#f6e3bb` / `#a87d3f` | 2.93 | Label kecil di stat gelap; sama, pertimbangkan `--gold-light` + bold |

### 2.4 Tema aplikasi

Admin memilih tema aplikasi di **Pengaturan › Tampilan aplikasi** (setelan `panel.theme`, izin `settings`). Tema berlaku
untuk semua pengguna di panel pengurus, halaman login, portal, dan simulasi; layar TV punya tema sendiri (bagian 20.2).
Hanya warna kanvas yang berganti: kartu krem, emas, hijau/merah, huruf, dan pita pratinjau teks berjalan (warna TV Klasik)
tetap sama.

| Tema | `--navy` (save bar) | `--navy-dark` → `--navy-deep` (kanvas) | `--on-navy` | putih / `--navy-dark` | `--on-navy` / `--navy-dark` |
|---|---|---|---|---|---|
| Navy (bawaan) | `#0e3a8a` | `#0a2a66` → `#071d4a` | `#c9d5ee` | 13.67 | 9.27 |
| Zamrud | `#0f5c45` | `#0a4535` → `#052a20` | `#c4e3d5` | 10.96 | 7.98 |
| Malam | `#1b2d52` | `#111c35` → `#080e1d` | `#bcc7dc` | 16.92 | 9.94 |
| Marun | `#7a1f2b` | `#5c1721` → `#380c13` | `#f0d3d7` | 13.13 | 9.38 |

Nilai tema dipasang sebagai variabel inline pada akar `.adm` (`PanelRoot`, `src/lib/panel-theme.ts`), sekaligus token
Tailwind `--color-navy*` dan `--color-on-navy`, sehingga semua komponen yang memakai token ikut berganti. Jangan menulis
warna navy literal di komponen panel. Pilihan memakai kartu `.opt` 4 kolom (2 kolom di ≤640px) dengan sketsa panel 160×90.
Tema langsung terpasang lalu disimpan; bila gagal, kembali ke tema tersimpan. Pilihan lewat klik memakai crossfade View
Transitions 240ms; lewat tombol panah dan saat `prefers-reduced-motion` langsung berganti tanpa animasi. Tes
`tests/lib.test.ts` memastikan setiap tema memenuhi kontras AA.

---

## 3. Gradien

```css
--gold-grad: linear-gradient(90deg, #a87d3f 0%, #5a3f18 100%);           /* primary, menu aktif, chip aktif, switch on */
/* Banner dan stat gelap (135deg), datebox (160deg) */
linear-gradient(135deg, #a87d3f 0%, #5a3f18 100%);
linear-gradient(160deg, #a87d3f 0%, #5a3f18 100%);
/* Avatar */
linear-gradient(160deg, #c9a66b 0%, #7a5726 100%);
/* Tombol emas terang (save bar) */
linear-gradient(180deg, #f6e3bb 0%, #c9a66b 100%);
/* Kanvas konten */
linear-gradient(180deg, var(--navy-dark) 0%, var(--navy-deep) 100%);
/* Ticker dan save bar */
linear-gradient(180deg, var(--navy) 0%, var(--navy-dark) 100%);
/* Sidebar */
linear-gradient(180deg, rgba(255,253,248,.95), rgba(251,243,226,.95));
/* Drawer */
linear-gradient(180deg, var(--cream) 0%, var(--cream-2) 100%);
/* Teks bergradien: nama masjid (90deg) dan jam (180deg) */
linear-gradient(90deg, #6f5022 0%, #b8924f 70%, #c9a66b 100%);
linear-gradient(180deg, #c9a66b 0%, #8c6a35 100%);
/* Garis emas */
linear-gradient(90deg, #8c6a35, #c9a66b 50%, #8c6a35);
```

Teks bergradien memakai `background-clip: text; -webkit-background-clip: text; color: transparent;`.

---

## 4. Motif latar

Tiga pola SVG ubin, semuanya garis (tanpa isi), stroke 1.2.

**Kisi bintang (120×120)**: persegi 50×50 di tengah, persegi yang sama diputar 45°, empat garis penghubung ke tepi ubin, dan lingkaran r=10 di tengah.

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120">
  <g fill="none" stroke="#b9cbe0" stroke-opacity="0.45" stroke-width="1.2">
    <rect x="35" y="35" width="50" height="50"/>
    <rect x="35" y="35" width="50" height="50" transform="rotate(45 60 60)"/>
    <path d="M0 60H25M95 60H120M60 0V25M60 95V120"/>
    <circle cx="60" cy="60" r="10"/>
  </g>
</svg>
```

| Variabel | Ubin | Stroke | Opacity | Dipakai di |
|---|---|---|---|---|
| `--pattern` | 120 | `#b9cbe0` | 0.45 | `body` (latar terang) |
| `--pattern-navy` | 120 | `#c9a66b` | 0.05 | `.main` (kanvas navy) |
| `--pattern-gold` | 64 (hanya dua persegi 28×28 di (18,18), tanpa garis dan lingkaran) | `#f2d9a6` | 0.035 | Banner dan stat gelap |

Data URI siap pakai:

```css
--pattern: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cg fill='none' stroke='%23b9cbe0' stroke-opacity='0.45' stroke-width='1.2'%3E%3Crect x='35' y='35' width='50' height='50'/%3E%3Crect x='35' y='35' width='50' height='50' transform='rotate(45 60 60)'/%3E%3Cpath d='M0 60H25M95 60H120M60 0V25M60 95V120'/%3E%3Ccircle cx='60' cy='60' r='10'/%3E%3C/g%3E%3C/svg%3E");
--pattern-gold: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cg fill='none' stroke='%23f2d9a6' stroke-opacity='0.035' stroke-width='1.2'%3E%3Crect x='18' y='18' width='28' height='28'/%3E%3Crect x='18' y='18' width='28' height='28' transform='rotate(45 32 32)'/%3E%3C/g%3E%3C/svg%3E");
--pattern-navy: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cg fill='none' stroke='%23c9a66b' stroke-opacity='0.05' stroke-width='1.2'%3E%3Crect x='35' y='35' width='50' height='50'/%3E%3Crect x='35' y='35' width='50' height='50' transform='rotate(45 60 60)'/%3E%3Cpath d='M0 60H25M95 60H120M60 0V25M60 95V120'/%3E%3Ccircle cx='60' cy='60' r='10'/%3E%3C/g%3E%3C/svg%3E");
```

`body` dan `.main` memakai `background-attachment: fixed`, jadi motif diam saat konten di-scroll.

---

## 5. Tipografi

### 5.1 Keluarga huruf

| Peran | Font | Bobot yang dimuat | Paket |
|---|---|---|---|
| Body (`--font-body`) | **El Messiri**, fallback `system-ui, sans-serif` | 400, 600, 700 | `@fontsource/el-messiri` |
| Display (`--font-display`) | **Reem Kufi**, fallback El Messiri, `system-ui` | 500, 600 | `@fontsource/reem-kufi` |
| Arab | **Amiri**, fallback `serif` | 400 (bold disintesis browser) | `@fontsource/amiri` |

```js
import '@fontsource/amiri/400.css';
import '@fontsource/el-messiri/400.css';
import '@fontsource/el-messiri/600.css';
import '@fontsource/el-messiri/700.css';
import '@fontsource/reem-kufi/500.css';
import '@fontsource/reem-kufi/600.css';
```

Base: `body { font-size: 16px; line-height: 1.5; color: var(--ink); -webkit-font-smoothing: antialiased; }`. `button, input, select, textarea { font: inherit; }`. Angka (jam, uang, stepper, stat) selalu `font-variant-numeric: tabular-nums`.

### 5.2 Skala

| Elemen | Font | Ukuran / bobot / line-height | Warna |
|---|---|---|---|
| Judul halaman `.top h1` | Display | 34 / 600 / 1.2 (28 di ≤640px) | `#fff` |
| Deskripsi halaman `.top p` | Body | 16 / 400, `max-width: 64ch` | `--on-navy` |
| Nilai banner `.banner__value` | Display | 40 / 600 / 1.15 (32 di ≤640px) | `#fff` |
| Jam sidebar `.clock__time` | Display | 36 / 500 / 1.05 | gradien emas vertikal |
| Nilai stat `.stat__value` | Display | 26 / 600 / 1.2 (bento 34, saldo bento 40) | inherit |
| Angka datebox | Display | 30 / 600 / 1 | `#fff` |
| Judul drawer | Display | 22 / 600 | ink |
| Rincian banner `strong` | Display | 22 / 600 | `#fff` |
| Inisial avatar | Display | 22 / 600 | `#fff` |
| Judul kartu `.card__title` | Display | 21 / 600 / 1.3 | ink |
| Judul event, nama sholat, total ledger | Display | 20 / 600 | ink / hijau / merah |
| Nama masjid `.brand__name` | Display | 18 / 600 / 1.2, maksimal 2 baris | gradien emas horizontal |
| Judul sheet | Display | 18 / 600 | ink |
| Teks Arab di prayer card | Amiri | 22 / 700 / 1.3 | `--gold` |
| Teks ticker | Body | 20 / 400 | `#fff` |
| Input stepper | Body | 18 / 700 | ink |
| Input | Body | 16 | ink |
| Tombol | Body | 15 / 600 / 1.2 (sm: 14) | `--gold-dark` |
| Label form `.label` | Body | 14 / 600 | `--ink-soft` |
| Catatan kartu, `.muted`, chip, meta event | Body | 14 | `--muted` |
| Hint `.hint`, label stat, pill, sub-teks | Body | 13 / line-height 1.45 | `--muted` |
| Label bnav | Body | 12 / 600 (item sheet 12.5) | `--muted` |
| Jenis event | Body | 12 / 700, uppercase, `letter-spacing: .1em` | `--gold` |
| Section label, bulan datebox, label rincian banner | Body | 12 / 700, uppercase, `.12em` | muted / `#f6e3bb` / gold-light |
| Grup menu `.nav__group` | Body | 11 / 700, uppercase, `.14em` | `--gold` |
| Tag "Prototipe" | Body | 11 / 700, uppercase, `.06em` | `--gold-dark` |

---

## 6. Spasi, radius, border

### 6.1 Spasi

| Konteks | Nilai |
|---|---|
| Padding kanvas `.main` | `30px 40px 150px` (bawah 150 agar tidak tertutup save bar). Mobile: `22px 16px calc(150px + 68px)` |
| Header halaman `.top` | `margin-bottom: 26px`, gap `16px 24px`, tombol aksi gap 10 |
| Antar-kartu (`.page`, `.stack`, `.grid-2`, `.split`) | 22 |
| Padding kartu | `22px 24px` |
| Head kartu | `margin-bottom: 16px`, gap `10px 12px` |
| Catatan kartu | `margin: -6px 0 16px` |
| Form grid | 2 kolom, gap 16; field gap 6 |
| Sel board / stat | `18px 22px` / `16px 22px` (≤640px: horizontal 16) |
| Sidebar | padding `20px 16px 18px`, gap 14; menu gap 2 |
| Link menu | min-height 40, padding `0 14px`, gap ikon 12 |
| Grid opsi layout, grid sholat | gap 14 |
| Grid pengurus | gap 16, kolom `auto-fill minmax(260px, 1fr)` |
| Chips | gap 8 |
| Baris event | padding 14, gap 16, jarak antar-event 10 |
| Baris daftar (`.num-row`, `.trow`) | padding vertikal 12; `.lrow` 8; `.hrow` 10 |
| Drawer | head/foot `18px 24px`, body `22px 24px` gap 16 |
| Save bar | `14px 24px` |
| Toast | `12px 18px`, gap 14 |

### 6.2 Radius

| Radius | Elemen |
|---|---|
| 999 | Pill, chip, tag, switch, pill ikon bnav, track batang |
| 24 | Banner, sudut atas save bar |
| 22 | Kartu, board, ticker, sudut atas sheet |
| 18 | Preview, prayer card, event, person |
| 17 | Border dalam banner (`inset: 8px`) |
| 16 | Opsi layout, datebox, empty state, foto |
| 14 | Link menu, item bnav dan sheet, toast |
| 12 | Tombol, input, stepper |
| 10 | Tombol sm, gambar thumbnail opsi, tombol toast, skip link |
| 8 | `code` alamat TV |
| 3 | Belah ketupat nomor urut |

### 6.3 Border

| Tebal | Warna | Elemen |
|---|---|---|
| 6px | `#c9a66b` | Bingkai preview TV |
| 5px | `#c9a66b` | Ticker |
| 4px | `#c9a66b` | Save bar (tanpa sisi bawah) |
| 2px | `--line-strong` | Kartu, board, opsi layout, sisi kiri drawer, sheet, sisi atas bnav |
| 1.5px | `--line-strong` | Tombol, input, stepper, item sheet |
| 1.5px | `--line` | Chip, prayer card, event, person, foto; empty state (dashed) |
| 1px | `--line-strong` | Grid line board (lewat `gap: 1px`), garis atas daftar rotasi |
| 1px | `--line` | Sisi kanan sidebar, pemisah head/foot drawer, baris rotasi |
| 1px dashed | `--line` | Pemisah baris `.num-row`, `.lrow`, `.trow`, `.hrow` (baris terakhir tanpa garis) |

---

## 7. Elevasi dan z-index

Hanya tiga shadow di seluruh UI:

```css
.drawer  { box-shadow: -20px 0 40px rgba(42, 49, 64, 0.18); }
.toast   { box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25); }
.switch input::after { box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2); } /* knob */
```

Kedalaman lain dibuat lewat warna (krem di atas navy, putih di atas krem) dan border.

| z-index | Lapisan |
|---|---|
| 100 | Skip link |
| 60 | Toast |
| 50 | Drawer |
| 49 | Scrim drawer |
| 46 | Bottom nav (mobile) |
| 45 | Sheet "Lainnya" |
| 44 | Scrim sheet |
| 40 | Save bar |

---

## 8. Motion

```css
--ease-out:    cubic-bezier(0.23, 1, 0.32, 1);  /* tekan, muncul, toast */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);  /* drawer, sheet, save bar */
```

| Interaksi | Properti | Durasi | Easing |
|---|---|---|---|
| Tekan tombol | `scale(.97)` | 160ms | ease-out |
| Tekan chip / item sheet / opsi / ikon bnav | `scale(.97)` / `.97` / `.98` / `.94` | 160ms | ease-out |
| Tekan baris tautan (`a.item`, `a.event`) / menu samping | `scale(.985)` / `.98` | 160ms | ease-out |
| Hover warna (menu, border tombol, stat) | background, border, color | 150ms | ease |
| Fokus input | border-color, box-shadow | 150ms | ease |
| Pindah halaman `.page--enter` | dari `opacity:0; translateY(4px)` | 200ms | ease-out |
| Drawer masuk / keluar | `translateX(100%) → 0` | 340ms / 240ms | ease-drawer |
| Scrim drawer | opacity | 240ms | ease |
| Dialog konfirmasi masuk / keluar | opacity + `scale(.96) → 1` | 200ms / 150ms | ease-out |
| Sheet masuk / keluar | `translateY(100%) → 0` | 280ms / 200ms | ease-drawer |
| Scrim sheet | opacity | 200ms | ease |
| Save bar | `translateY(110%) → 0` | 300ms | ease-drawer |
| Toast | opacity + `translate(-50%, 8px) → (-50%, 0)` | 200ms | ease-out |
| Switch | lapisan gradien emas `::before` opacity 200ms ease, knob `translateX(22px)` 200ms | | ease-out |
| Centang opsi | opacity 150ms, `scale(.6) → 1` 200ms | | ease-out |
| Lebar batang persen | width | 300ms | ease-out |
| Spinner | rotate 360° | 700ms | linear, infinite |
| Titik "Langsung" | ring `::after` `scale(1) → scale(3)`, opacity `.5 → 0` | 2s | ease-out, infinite |
| Ticker | `translateX(-50%)`, isi digandakan | `max(16, jumlahKarakter/5)` detik | linear, infinite |

Aturan:

- Keluar selalu lebih cepat dari masuk (drawer 340/240, sheet 280/200).
- Untuk drawer dan sheet, `visibility` menunggu animasi keluar selesai: `transition: transform 240ms var(--ease-drawer), visibility 0s linear 240ms;` saat tertutup, dan `visibility 0s` saat terbuka.
- Drawer dan dialog konfirmasi di panel memakai `<dialog>` bawaan: masuk lewat keyframe, keluar lewat `transition: transform 240ms var(--ease-drawer), display 240ms allow-discrete, overlay 240ms allow-discrete;` agar dialog tetap tampil sampai animasi keluar selesai. Isi drawer yang terakhir dibiarkan tampil selama animasi keluar.
- Aksi yang dipicu keyboard tidak dianimasikan (mis. tautan "Lewati ke konten" langsung muncul saat Tab).
- Gradien tidak bisa ditransisikan; pudarkan lapisan gradien (`::before`) dengan opacity.
- Animasi yang berulang terus (titik live) hanya memakai `transform` dan `opacity`, bukan `box-shadow`.
- Animasi masuk halaman hanya saat berpindah halaman, bukan saat render ulang setelah tambah atau hapus baris.
- Hover hanya di `@media (hover: hover) and (pointer: fine)`.
- `prefers-reduced-motion: reduce`: semua animasi dan transisi menjadi 1ms; ticker dan titik live dimatikan total.

---

## 9. Ikon

Ikon garis 24×24, `fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`, `aria-hidden="true"`, class `.ic` (`flex-shrink: 0`). Ukuran render: 20 di menu, 22 di bnav dan sheet, 18 default di tombol, 16 di tombol kecil dan label stat. Warna mengikuti `currentColor`; di menu dan sheet ikon diberi `--gold`.

```js
const icon = (name, size = 18) =>
  `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const ICONS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  text: '<path d="M4 6h16M4 12h10M4 18h13"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .7 3.2 2.6 3.6 6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1.2"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  mosque: '<path d="M5 21V12a7 7 0 0 1 14 0v9"/><path d="M2 21h20M12 5V2"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  tv: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2a1.7 1.7 0 0 1 1.3-2.8H17a4 4 0 0 0 4-4c0-4.6-4-8.3-9-8.3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
};
```

Tutup (×) memakai path `M6 6l12 12M18 6 6 18`. Ikon unduh memakai `M12 4v11M7 10l5 5 5-5M5 20h14`. Panah bawah di `select` adalah SVG `M6 9l6 6 6-6` dengan stroke `#7a5726` lebar 2, ukuran 16, di `right 14px center`.

---

## 10. Ornamen

### 10.1 Belah ketupat (penanda utama)

Persegi diputar 45°. Dipakai di depan judul kartu, sebagai penanda halaman belum tersimpan, dan sebagai bingkai nomor urut.

```css
.card__title::before { content: ''; flex-shrink: 0; width: 9px; height: 9px; background: var(--gold); transform: rotate(45deg); }
.nav__dot  { width: 8px; height: 8px; background: var(--gold); transform: rotate(45deg); }  /* bnav: 7px */
.rot__no   { position: relative; display: grid; place-items: center; width: 28px; height: 28px; font-size: 13px; font-weight: 700; color: var(--gold-dark); }
.rot__no::before { content: ''; position: absolute; inset: 4px; border: 1.5px solid var(--gold); border-radius: 3px; transform: rotate(45deg); }
```

### 10.2 Garis emas berujung bulat (`.rule`)

```css
.rule { position: relative; height: 2px; margin: 0 6px; background: linear-gradient(90deg, #8c6a35, #c9a66b 50%, #8c6a35); }
.rule::before, .rule::after { content: ''; position: absolute; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: #8c6a35; }
.rule::before { left: -4px; }
.rule::after { right: -4px; }
```

### 10.3 Logo (brand mark) 52×52

Di project ini brand memakai **logo masjid asli**, bukan brand mark prototipe: gambar `settings.mosque.logo`
(unggahan di Pengaturan) atau `/masjid/logo.png` bila belum diunggah, lewat komponen `MosqueLogo`.
Kotaknya putih 52×52 (40×40 di header ≤1024px), padding 4px, radius 12, cincin 1px `--line`, `object-fit: contain`
(kelas `.brand__logo`). Logo yang sama dipakai di sidebar panel, halaman login, dan portal `/`. Layar TV tidak menampilkan logo; kopnya hanya nama masjid.

Brand mark prototipe di bawah ini hanya sebagai referensi bentuk medalion: bintang delapan dari dua persegi emas
bergradien, cakram krem, cincin tipis, dan siluet kubah.

```html
<svg class="brand__mark" viewBox="0 0 100 100" aria-hidden="true">
  <defs>
    <linearGradient id="brand-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f2d9a6" /><stop offset="0.5" stop-color="#b8924f" /><stop offset="1" stop-color="#7a5726" />
    </linearGradient>
  </defs>
  <g fill="url(#brand-gold)">
    <rect x="17" y="17" width="66" height="66" rx="3" />
    <rect x="17" y="17" width="66" height="66" rx="3" transform="rotate(45 50 50)" />
  </g>
  <circle cx="50" cy="50" r="33" fill="#fffaf0" />
  <circle cx="50" cy="50" r="29" fill="none" stroke="#c9a66b" stroke-width="1.2" />
  <path d="M34 66V54a16 16 0 0 1 32 0v12zM50 30v8M30 66h40" fill="none" stroke="#7a5726" stroke-width="3" stroke-linecap="round" />
</svg>
```

### 10.4 Medalion bintang (banner) 64×64

Bentuk sama dengan logo, isi emas polos `#e9cf98`, dan kata Arab di tengah (Amiri 700, `#7a5726`, 22px; 17px bila lebih dari 5 huruf). Kas memakai الرصيد, ZISWAF memakai المجموع.

```html
<svg class="banner__mark" viewBox="0 0 100 100" aria-hidden="true">
  <g fill="#e9cf98"><rect x="17" y="17" width="66" height="66" rx="3"/><rect x="17" y="17" width="66" height="66" rx="3" transform="rotate(45 50 50)"/></g>
  <circle cx="50" cy="50" r="33" fill="#fffaf0"/><circle cx="50" cy="50" r="29" fill="none" stroke="#c9a66b" stroke-width="1.2"/>
  <text x="50" y="57" text-anchor="middle" font-family="Amiri, serif" font-size="17" font-weight="700" fill="#7a5726">الرصيد</text>
</svg>
```

### 10.5 Bentuk lain

- **Avatar heksagon**: `clip-path: polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)`, 64×64.
- **Bingkai dalam banner**: `::before` dengan `inset: 8px; border: 1.5px solid rgba(242,217,166,.5); border-radius: 17px`.
- **Outline dalam menu aktif**: `outline: 1.5px solid rgba(242,217,166,.5); outline-offset: -5px`.

---

## 11. Kerangka layout (shell)

```
┌───────────────┬──────────────────────────────────────────────┐
│ SIDEBAR 288px │ MAIN (navy + motif)                          │
│ brand         │ ┌ .top ──────────────────────────────────┐   │
│ ───●──────●── │ │ h1 + deskripsi        [Unduh] [Simpan] │   │
│ tanggal/hijri │ └────────────────────────────────────────┘   │
│ JAM           │ #page  (.page, gap 22: kartu / board / grid) │
│ UMUM          │                                              │
│  menu…        │                                              │
│ KONTEN …      │                                              │
│ [Buka layar]  │ ╭ SAVE BAR (fixed, muncul bila ada edit) ──╮ │
└───────────────┴──────────────────────────────────────────────┘
```

```css
.app  { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); min-height: 100vh; }  /* --side: 288px */
.side { position: sticky; top: 0; display: flex; flex-direction: column; gap: 14px; height: 100vh; overflow-y: auto;
        padding: 20px 16px 18px; border-right: 1px solid var(--line);
        background: linear-gradient(180deg, rgba(255,253,248,.95), rgba(251,243,226,.95)); }
.side__tv { margin-top: auto; }  /* tombol "Buka layar TV" menempel di bawah */
.main { min-width: 0; padding: 30px 40px 150px;
        background: var(--pattern-navy), linear-gradient(180deg, var(--navy-dark) 0%, var(--navy-deep) 100%);
        background-attachment: fixed; }
.top  { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 24px; margin-bottom: 26px; }
```

### 11.1 Isi sidebar (urutan)

1. **Brand**: logo 52px + nama masjid (gradien emas, 2 baris) + sub "Panel Pengelola TV" 13px muted + tag `PROTOTIPE`.
2. **Rule** emas.
3. **Jam**: tanggal Masehi ("Senin, 30 November 2026"), tanggal Hijriah ("20 Jumadil Akhir 1448"), keduanya 13px ink-soft, lalu jam `HH:MM:SS` 36px. Diperbarui tiap detik, memakai zona waktu masjid.
4. **Menu** dengan label grup: UMUM (Beranda, Tampilan Slide, Tema Layar, Jadwal Sholat), KONTEN (Kegiatan, Teks Berjalan, Hari Besar, Pengurus), KEUANGAN (Kas Masjid, ZISWAF, Donatur), PENGATURAN (Profil Masjid).
5. **Tombol** `.btn.btn--block` "Buka layar TV" (ikon tv) di dasar sidebar.

### 11.2 Link menu

```css
.nav__group { margin: 8px 10px 2px; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--gold); }
.nav__link  { display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 14px; border-radius: 14px;
              font-weight: 600; text-decoration: none; color: var(--ink-soft); transition: background-color 150ms ease, color 150ms ease; }
.nav__link .ic { color: var(--gold); }
.nav__link:hover { background: rgba(184,146,79,.1); color: var(--ink); }            /* hanya pointer halus */
.nav__link[aria-current='page'] { background: var(--gold-grad); color: #fff;
              outline: 1.5px solid rgba(242,217,166,.5); outline-offset: -5px; }
.nav__link[aria-current='page'] .ic { color: var(--gold-light); }
.nav__dot { margin-left: auto; opacity: 0; transition: opacity 150ms ease; }          /* + gaya belah ketupat */
.nav__link.is-dirty .nav__dot { opacity: 1; }
.nav__link[aria-current='page'] .nav__dot { background: var(--gold-light); }
```

### 11.3 Header halaman

- `h1`: Display 34/600 putih, `tabindex="-1"` dan `outline: none` (menerima fokus setelah pindah halaman).
- `p`: `--on-navy`, `max-width: 64ch`, `margin-top: 4px`.
- Aksi kanan: `.btn` "Unduh JSON" (ikon unduh, krem) dan `.btn.btn--primary` "Simpan" (disabled bila tidak ada perubahan).
- Disabled primary di atas navy tidak memudar, tetapi menjadi outline kalem:

```css
.top .btn--primary:disabled { border-color: rgba(242,217,166,.35); background: rgba(255,255,255,.06); color: rgba(242,217,166,.75); opacity: 1; }
```

### 11.4 Pembagian kolom halaman

```css
.page   { display: flex; flex-direction: column; gap: 22px; }
.stack  { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; align-items: start; }
.split  { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 22px; align-items: start; }
.split--sticky > aside { position: sticky; top: 24px; }                  /* pratinjau ikut saat scroll */
.split--tema { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); }
.inline { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
```

Catatan yang langsung di atas navy (di luar kartu) berwarna `--on-navy`, link-nya `--gold-light`:

```css
.page > .hint { color: var(--on-navy); }
.page > .hint a { color: var(--gold-light); }
```

---

## 12. Responsif

| Breakpoint | Perubahan |
|---|---|
| > 1280px | Layout penuh seperti screenshot desktop |
| ≤ 1280px | `.split` menjadi 1 kolom, pratinjau (aside) pindah ke atas (`order: -1`, tidak sticky). `.split--tema` tetap 2 kolom dan sticky. Grid sholat 3 kolom. Semua varian board ditumpuk 3 kolom: `'saldo saldo saldo' 'keg hb teks' 'tv tv tv' 'url url url' 'rot rot rot' 'note note note'` |
| ≤ 1024px | **Mode mobile/tablet.** `--side: 0`, `--bnav-h: 68px`. Sidebar menjadi header tipis (hanya brand, logo 40px); rule, jam, menu, dan tombol TV disembunyikan. Bottom nav dan sheet "Lainnya" aktif. `.grid-2`, `.form-grid`, `.corr-grid` menjadi 1 kolom. Opsi layout 2 kolom. `.split--tema` 1 kolom (tema dulu, lalu pratinjau). Grid jam manual 2 kolom. Save bar `left/right: 12px` di atas bnav. Toast di `bnav + 16px`. Baris hari besar ditumpuk |
| ≤ 640px | h1 28px. Grid sholat 2 kolom. Board 1 kolom: `'saldo' 'keg' 'hb' 'teks' 'tv' 'url' 'rot' 'note'`. Padding sel 16. Event: datebox 64px, aksi pindah ke baris bawah. Baris ledger: nama di baris sendiri. Banner: rincian tanpa garis kiri, nilai 32px |
| `pointer: coarse` | Tombol sm dan chip min-height 44px; tombol ikon sm 44×44 |

Header mobile:

```css
@media (max-width: 1024px) {
  .app  { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .side { position: static; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 10px 14px; height: auto;
          padding: 12px 16px; border-right: 0; border-bottom: 1px solid var(--line); }
  .brand__mark { width: 40px; height: 40px; }
  .rule, .clock, .side__tv, .nav { display: none; }
  .main { padding: 22px 16px calc(150px + var(--bnav-h)); }
}
```

| Mobile Beranda | Sheet "Lainnya" | Drawer di mobile |
|---|---|---|
| ![](screenshots/mobile-01-beranda.jpg) | ![](screenshots/mobile-02-lainnya.jpg) | ![](screenshots/mobile-05-drawer.jpg) |

---

## 13. Komponen

### 13.1 Tombol `.btn`

```css
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 18px;
       border: 1.5px solid var(--line-strong); border-radius: 12px; background: var(--cream);
       font-size: 15px; font-weight: 600; line-height: 1.2; text-decoration: none; color: var(--gold-dark); cursor: pointer;
       transition: transform 160ms var(--ease-out), background-color 150ms ease, border-color 150ms ease, opacity 150ms ease; }
.btn:active:not(:disabled) { transform: scale(0.97); }
.btn:hover:not(:disabled) { border-color: var(--gold); }        /* hanya pointer halus */
.btn:disabled { opacity: .45; cursor: not-allowed; }
```

| Varian | Latar | Border | Teks | Dipakai untuk |
|---|---|---|---|---|
| default | `--cream` | `--line-strong` | `--gold-dark` | Unduh JSON, Ubah, Tambah baris, Batal |
| `--primary` | `--gold-grad` | `#8a6630` | `#fff` | Simpan, Tambah kegiatan, Simpan kegiatan |
| `--ghost` | transparan | transparan | `--gold-dark` | Lihat, Pratinjau, tutup (×) |
| `--danger` | `#fff8f5` | `#efcfc5` | `--red` | Hapus (ikon tempat sampah) |
| `--gold` | `#f6e3bb → #c9a66b` (180°) | `#c9a66b` | `#3d2a0e` | "Simpan perubahan" di save bar navy |
| `--on-dark` | transparan | `rgba(255,255,255,.35)` | `#fff` | "Batalkan" di save bar |

| Ukuran | Tinggi | Padding | Radius | Font |
|---|---|---|---|---|
| default | 44 | `0 18px` | 12 | 15 |
| `--sm` | 36 (44 di layar sentuh) | `0 12px` | 10 | 14 |
| `--icon` | 44×44 | 0 | 12 | |
| `--sm.--icon` | 36×36 (44 di layar sentuh) | 0 | 10 | |
| `--block` | lebar 100% | | | |

**Loading:** tombol berisi `<span class="spinner">` tersembunyi. Class `.is-loading` menampilkannya (16×16, border 2px `currentColor`, sisi atas transparan, berputar 700ms). Teks tetap terlihat.

### 13.2 Kartu `.card`

```html
<section class="card">
  <div class="card__head"><h2 class="card__title">Judul</h2><!-- aside opsional: .muted, .live, .btn --sm --></div>
  <p class="card__note">Catatan opsional.</p>
  <!-- isi -->
</section>
```

```css
.card { min-width: 0; padding: 22px 24px; border: 2px solid var(--line-strong); border-radius: 22px; background: var(--cream-2); }
.card__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 12px; margin-bottom: 16px; }
.card__title { display: flex; align-items: center; gap: 10px; font-family: var(--font-display); font-size: 21px; font-weight: 600; line-height: 1.3; }
.card__note { margin: -6px 0 16px; font-size: 14px; color: var(--muted); }
.hint { font-size: 13px; line-height: 1.45; color: var(--muted); }
.hint--gap { margin-top: 12px; }
.muted { font-size: 14px; color: var(--muted); }
.empty { padding: 26px 16px; border: 1.5px dashed var(--line); border-radius: 16px; text-align: center; color: var(--muted); }
```

Aside di kanan head bisa berupa: teks `.muted` ("2 item", "8 slide · ± 1 menit 36 detik"), indikator `.live`, tombol `.btn--sm`/`.btn--ghost`, atau tombol primary.

### 13.3 Board grid-line (Beranda)

Satu panel yang dibagi garis 1px. Garis berasal dari warna latar panel yang terlihat lewat `gap: 1px`, bukan dari border tiap sel.

```css
.board { --cols: minmax(0,1.4fr) repeat(3, minmax(0,1fr));
         --areas: 'saldo keg hb teks' 'tv tv rot rot' 'url url note note';
         display: grid; grid-template-columns: var(--cols); grid-template-areas: var(--areas);
         gap: 1px; overflow: hidden; border: 2px solid var(--line-strong); border-radius: 22px; background: var(--line-strong); }
.board__cell { min-width: 0; margin: 0; padding: 18px 22px; background: var(--cream-2); }
.board__foot { display: flex; align-items: center; padding-block: 12px; }
.stats { display: contents; }   /* tile stat langsung jadi anak grid */
```

Empat varian. Markup sama, hanya `--cols` dan `--areas` yang berubah (pratinjau: `?beranda=panel|layar|tiga|bento`, default `panel`):

| Varian | `--cols` | `--areas` |
|---|---|---|
| `panel` (live) | `1.4fr 1fr 1fr 1fr` | `'saldo keg hb teks' 'tv tv rot rot' 'url url note note'` |
| `layar` | `2.2fr 1fr` | `'tv saldo' 'tv keg' 'tv hb' 'tv teks' 'rot rot' 'url note'`; rotasi jadi satu baris tile yang bisa di-scroll horizontal |
| `tiga` | `.85fr 1.9fr 1.25fr` | `'saldo tv rot' 'keg tv rot' 'hb tv rot' 'teks tv rot' 'url url note'`; baris rotasi satu baris, tombol Lihat hanya ikon |
| `bento` | `1fr 1fr 2.4fr` | `'saldo saldo tv' 'keg hb tv' 'teks teks tv' 'rot rot rot' 'url url note'`; angka 34px (saldo 40px), rotasi 2 kolom |

### 13.4 Tile stat `.stat`

Link (`<a href="#halaman">`) di dalam board.

```html
<a class="stat stat--kegiatan" href="#kegiatan">
  <span class="stat__label"><svg class="ic">…</svg> Kegiatan</span>
  <b class="stat__value">2</b>
  <small>Tips Mengatasi Masalah…</small>
</a>
```

```css
.stat { display: flex; flex-direction: column; justify-content: center; gap: 2px; min-width: 0; padding: 16px 22px;
        background: var(--cream-2); text-decoration: none; color: inherit; transition: background-color 150ms ease, filter 150ms ease; }
.stat:not(.stat--dark):hover { background: #f8eed8; }
.stat:not(.stat--dark):active { background: #f5e8cc; }
.stat__label { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--muted); }
.stat__label .ic { color: var(--gold); }
.stat__value { font-family: var(--font-display); font-size: 26px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
.stat__value, .stat small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.stat small { font-size: 13px; color: var(--muted); }
/* Varian gelap untuk angka utama (Total saldo) */
.stat--dark { background: var(--pattern-gold), linear-gradient(135deg, #a87d3f 0%, #5a3f18 100%); color: #fff; }
.stat--dark .stat__label, .stat--dark small { color: #f6e3bb; }
.stat--dark .stat__label .ic { color: var(--gold-light); }
.stat--dark:hover { filter: brightness(1.08); }
.stat--dark:active { filter: brightness(.94); }
```

### 13.5 Daftar bernomor `.rot` (urutan slide)

Baris membentang dari tepi ke tepi sel (margin negatif) agar garisnya menyambung dengan grid line board.

```css
.rot { display: grid; flex: 1; grid-auto-rows: minmax(48px, 1fr); margin: 0 -22px -18px; padding: 0;
       border-top: 1px solid var(--line-strong); list-style: none; }
.rot li { display: grid; grid-template-columns: 30px minmax(0,1fr) auto; align-items: center; gap: 12px;
          padding: 3px 16px 3px 22px; border-bottom: 1px solid var(--line); }
.rot li:last-child { border-bottom: 0; }
.rot__text { display: flex; flex-direction: column; min-width: 0; }
.rot__text b { font-weight: 600; }
.rot__text small { font-size: 13px; color: var(--muted); }
.rot__text b, .rot__text small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
```

Isi baris: `.rot__no` (angka dalam belah ketupat), nama + detail, tombol `btn--sm btn--ghost` "👁 Lihat".

### 13.6 Field form

```html
<div class="field">
  <label class="label" for="f-x">Judul <span class="req" aria-hidden="true">*</span></label>
  <input class="input" id="f-x" placeholder="…">
  <span class="error" hidden>Judul wajib diisi.</span>
  <span class="hint">Teks bantuan.</span>
</div>
```

```css
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.field--full { grid-column: 1 / -1; }
.label { font-size: 14px; font-weight: 600; color: var(--ink-soft); }
.label .req { color: var(--red); }
.input { width: 100%; min-width: 0; height: 44px; padding: 0 14px; border: 1.5px solid var(--line-strong); border-radius: 12px;
         background: #fff; font-size: 16px; color: var(--ink); transition: border-color 150ms ease, box-shadow 150ms ease; }
.input::placeholder { color: #a8a29e; }
.input:focus { border-color: var(--gold); box-shadow: 0 0 0 4px rgba(184,146,79,.2); outline: none; }
.input[aria-invalid='true'] { border-color: var(--red); }
textarea.input { height: auto; min-height: 76px; padding: 10px 14px; line-height: 1.5; resize: vertical; }
select.input { padding-right: 40px; appearance: none;
  background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237a5726' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center / 16px; }
.error { font-size: 13px; font-weight: 600; color: var(--red); }
```

Font input 16px sengaja dipakai agar iOS tidak zoom saat field difokus.

### 13.7 Input rupiah `.prefix`

Prefiks "Rp" tetap di kiri, angka rata kanan seperti buku kas. Pengguna mengetik digit polos (`inputmode="numeric"`), lalu angka dikelompokkan ulang (`1.250.000`) saat field kehilangan fokus.

```css
.prefix { position: relative; min-width: 0; }
.prefix__sym { position: absolute; top: 50%; left: 14px; font-weight: 600; color: var(--muted); pointer-events: none; transform: translateY(-50%); }
.prefix .input { padding-left: 42px; font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; }
```

Format tampilan nominal: `Rp. 172.803.334` (titik setelah Rp, pemisah ribuan titik, locale `id-ID`, tanpa desimal; negatif `-Rp. …`).

### 13.8 Stepper

```html
<div class="stepper">
  <button type="button" class="stepper__btn" aria-label="Kurangi durasi slide">−</button>
  <input class="stepper__input" type="number" inputmode="numeric" min="5" max="120" step="1" value="12" aria-label="durasi slide">
  <button type="button" class="stepper__btn" aria-label="Tambah durasi slide">+</button>
</div>
```

```css
.stepper { display: inline-flex; align-items: center; height: 44px; overflow: hidden; border: 1.5px solid var(--line-strong);
           border-radius: 12px; background: #fff; transition: border-color 150ms ease, box-shadow 150ms ease; }
.stepper:focus-within { border-color: var(--gold); box-shadow: 0 0 0 4px rgba(184,146,79,.2); }
.stepper__btn { display: grid; place-items: center; width: 42px; height: 100%; border: 0; background: transparent;
                font-size: 20px; font-weight: 700; color: var(--gold-dark); cursor: pointer; transition: background-color 150ms ease; }
.stepper__btn:active { background: rgba(184,146,79,.16); }
.stepper__input { width: 58px; height: 100%; border: 0; background: transparent; font-size: 18px; font-weight: 700;
                  font-variant-numeric: tabular-nums; text-align: center; color: var(--ink); appearance: textfield; }
.stepper__input::-webkit-outer-spin-button, .stepper__input::-webkit-inner-spin-button { margin: 0; -webkit-appearance: none; }
.stepper.is-disabled { opacity: .45; }
.unit { font-size: 14px; color: var(--muted); }
```

Nilai selalu di-clamp ke `min`/`max` saat tombol ditekan atau input berubah.

### 13.9 Baris angka `.num-row`

Label + hint di kiri, stepper + satuan di kanan, garis putus-putus di bawah.

```css
.num-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px;
           padding: 12px 0; border-bottom: 1px dashed var(--line); }
.num-row:last-child { border-bottom: 0; }
.num-row__label { display: flex; flex-direction: column; min-width: 0; }
.num-row__label b { font-weight: 600; }
.num-row__label small { font-size: 13px; color: var(--muted); }
```

### 13.10 Switch

`<label class="switch">` membungkus teks dan `<input type="checkbox" role="switch">`, jadi seluruh baris bisa diklik.

```css
.switch { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; padding: 6px 0; cursor: pointer; }
.switch__text { display: flex; flex-direction: column; }
.switch__text b { font-weight: 600; }
.switch__text small { font-size: 13px; color: var(--muted); }
.switch input { position: relative; flex-shrink: 0; width: 52px; height: 30px; margin: 0; border-radius: 999px;
                background: #e5dcc8; cursor: pointer; appearance: none; transition: background-color 200ms ease; }
.switch input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%;
                       background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.2); transition: transform 200ms var(--ease-out); }
.switch input:checked { background: var(--gold-grad); }
.switch input:checked::after { transform: translateX(22px); }
```

### 13.11 Pill, chip, tag

```css
.pill { display: inline-flex; align-items: center; padding: 2px 12px; border-radius: 999px; background: rgba(184,146,79,.14);
        font-size: 13px; font-weight: 700; white-space: nowrap; color: var(--gold-dark); }
.pill.is-soon { background: var(--gold-grad); color: #fff; }       /* hari ini / besok */
.pill.is-past { background: #eef0f3; color: var(--muted); }        /* sudah lewat / belum diisi */

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { min-height: 38px; padding: 0 14px; border: 1.5px solid var(--line); border-radius: 999px; background: #fff;
        font-size: 14px; font-weight: 600; color: var(--ink-soft); cursor: pointer;
        transition: transform 160ms var(--ease-out), background-color 150ms ease, color 150ms ease; }
.chip:active { transform: scale(.97); }
.chip[aria-pressed='true'] { border-color: #8a6630; background: var(--gold-grad); color: #fff; }

.tag { padding: 1px 8px; border-radius: 999px; background: rgba(184,146,79,.16); font-size: 11px; font-weight: 700;
       letter-spacing: .06em; text-transform: uppercase; color: var(--gold-dark); }
```

Chip berperan sebagai toggle (`aria-pressed`) untuk memilih slide di pratinjau, dan sebagai tombol "tambah cepat" (ikon plus 14px + teks).

### 13.12 Datebox

Kotak 72×72 untuk tanggal kegiatan.

```css
.datebox { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 72px; height: 72px;
           flex-shrink: 0; border-radius: 16px; background: linear-gradient(160deg, #a87d3f 0%, #5a3f18 100%); color: #fff; }
.datebox b { font-family: var(--font-display); font-size: 30px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
.datebox span { margin-top: 3px; font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #f6e3bb; }
.datebox--rutin { background: rgba(184,146,79,.14); color: var(--gold-dark); }   /* tanpa tanggal: ikon kalender + "Rutin" */
.datebox--rutin span { color: var(--gold-dark); }
```

Bulan disingkat 3 huruf: Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des.

### 13.13 Bingkai pratinjau TV dan indikator live

```css
.preview { position: relative; overflow: hidden; aspect-ratio: 16 / 9; border: 6px solid #c9a66b; border-radius: 18px; background: #0b1220; }
.preview iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.preview + .chips, .preview + .hint { margin-top: 14px; }

.live { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; color: var(--green); }
.live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--green); }
.live i::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: inherit; animation: ping 2s var(--ease-out) infinite; }
@keyframes ping { from { opacity: .5; transform: scale(1); } to { opacity: 0; transform: scale(3); } }

.tv-url { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-size: 14px; color: var(--muted); }
.tv-url code { padding: 4px 10px; border-radius: 8px; background: #fff; font-size: 14px; color: var(--ink); }
```

### 13.14 Pemilih opsi `.opt` (layout dan tema)

Radio card: radio asli disembunyikan (`.sr-only`), seluruh label bisa diklik, thumbnail SVG di atas, nama bernomor, deskripsi, dan centang bulat di pojok.

```html
<fieldset class="opts">
  <legend class="sr-only">Layout slide Kegiatan</legend>
  <label class="opt">
    <input class="sr-only" type="radio" name="tampilanKegiatan" value="poster" checked>
    <svg viewBox="0 0 160 90">…thumbnail…</svg>
    <span class="opt__name">1. Poster</span>
    <span class="opt__desc">Poster unggahan atau poster otomatis, detail di kanan</span>
    <span class="opt__check" aria-hidden="true"><svg class="ic">check 16</svg></span>
  </label>
</fieldset>
```

```css
.opts { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 14px; min-width: 0; margin: 0; padding: 0; border: 0; }
.opts--2 { grid-template-columns: repeat(2, minmax(0,1fr)); }        /* halaman tema */
.opt { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 10px 10px 12px;
       border: 2px solid var(--line-strong); border-radius: 16px; background: #fff; cursor: pointer;
       transition: border-color 150ms ease, transform 160ms var(--ease-out); }
.opt:hover { border-color: var(--gold); }
.opt:active { transform: scale(.98); }
.opt svg { display: block; width: 100%; height: auto; border-radius: 10px; }
.opt__name { font-weight: 700; line-height: 1.3; }
.opt__desc { font-size: 13px; line-height: 1.4; color: var(--muted); }
.opt:has(input:checked) { border-color: var(--gold-dark); }
.opt:has(input:checked) .opt__name { color: var(--gold-dark); }
.opt:has(input:focus-visible) { outline: 3px solid rgba(184,146,79,.6); outline-offset: 2px; }
.opt__check { position: absolute; top: 16px; right: 16px; display: grid; place-items: center; width: 26px; height: 26px;
              border-radius: 50%; background: var(--gold-grad); color: #fff; opacity: 0; transform: scale(.6);
              transition: opacity 150ms ease, transform 200ms var(--ease-out); }
.opt:has(input:checked) .opt__check { opacity: 1; transform: none; }
```

**Thumbnail** adalah gambar skematik SVG 160×90 dengan palet tetap: latar `#f6f1e6`, kartu `#fff`, garis `#e6d3ad`, emas `#c9a66b`, bar lembut `#efe3c8`, emas tua `#8a6630`, emas muda `#f2d9a6`, tinta `#7a5726`, hijau `#2f7d5b`, merah `#b4533c`. Bentuk dasarnya kotak radius 3 dengan stroke 1, bar teks setinggi 3 (rx 1.5), lengkung mihrab, bintang kecil, dan donat. Thumbnail tema menggambar mini-layar memakai warna tema itu (bg, surface, ink, heading, brand, motif).

### 13.15 Kartu sholat `.prayer-card`

```css
.prayer-grid { display: grid; grid-template-columns: repeat(5, minmax(0,1fr)); gap: 14px; }
.prayer-card { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; padding: 16px 8px 14px;
               border: 1.5px solid var(--line); border-radius: 18px; background: #fff; text-align: center; }
.prayer-card__ar { font-family: Amiri, serif; font-size: 22px; font-weight: 700; line-height: 1.3; color: var(--gold); }  /* lang="ar" dir="rtl" */
.prayer-card__name { margin-bottom: 4px; font-family: var(--font-display); font-size: 20px; font-weight: 600; line-height: 1.1; }
```

Isi: الفجر Subuh, الظهر Dzuhur, العصر Ashar, المغرب Maghrib, العشاء Isya. Masing-masing berisi stepper dan satuan "menit".

### 13.16 Baris event `.event`

```css
.event { display: grid; grid-template-columns: 72px minmax(0,1fr) auto; align-items: center; gap: 16px; padding: 14px;
         border: 1.5px solid var(--line); border-radius: 18px; background: #fff; }
.event + .event { margin-top: 10px; }
.event.is-past { opacity: .62; }
.event__text { display: flex; flex-direction: column; min-width: 0; }
.event__jenis { font-size: 12px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--gold); }
.event__judul { font-family: var(--font-display); font-size: 20px; font-weight: 600; line-height: 1.3; }
.event__meta { overflow: hidden; font-size: 14px; white-space: nowrap; text-overflow: ellipsis; color: var(--muted); }
.event__side { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }    /* pill sisa hari + aksi */
.event__actions { display: flex; gap: 6px; }
.section-label { margin: 22px 0 10px; font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
```

Meta digabung dengan `·`: pembicara · tanggal panjang · waktu · tempat.

### 13.17 Baris daftar yang bisa diedit

| Class | Kolom | Isi |
|---|---|---|
| `.lrow` (ledger) | `1fr minmax(150px,210px) 36px` | nama, input rupiah, tombol hapus; opsional batang persen + angka persen |
| `.trow` (teks berjalan) | `30px 1fr auto`, `align-items: start` | nomor belah ketupat, textarea 2 baris, naik/turun/hapus |
| `.hrow` (hari besar) | `1.3fr 180px 1fr 36px`, `align-items: end` | nama, tanggal (`type=date`), meta (Hijriah + pill sisa hari), hapus |

Semua baris dipisah `1px dashed var(--line)`, dan baris terakhir tanpa garis. Label kolom hanya terlihat di baris pertama; baris lain memakai label `.sr-only`.

```css
.lrow__bar { grid-column: 1 / -2; height: 6px; overflow: hidden; border-radius: 999px; background: rgba(184,146,79,.16); }
.lrow__bar span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #e2c48a, #a87d3f); transition: width 300ms var(--ease-out); }
.lrow__pct { font-size: 13px; font-weight: 700; color: var(--gold-dark); }   /* "<1%" bila 0 < x < 1 */
```

Aksi baris: tombol ikon sm `up`/`down` (disabled di ujung daftar) dan `btn--danger` `trash`. Tombol tambah: `.btn.add-row` (`margin-top: 14px`) dengan ikon plus, misalnya "+ Tambah baris".

`.yt-row` (link YouTube di Pengaturan › Live TV) memakai kotak putih seperti `.item`: kolom `168px 1fr auto` berisi sampul 16:9 bernomor (gambar YouTube untuk video; ikon + jenis untuk channel/playlist), field link dan judul opsional beserta baris "Video · Buka di YouTube", lalu naik/turun/hapus bertumpuk. Di ≤640px sampul menjadi 104px dan aksi pindah ke baris bawah. Fokus ikut baris yang dipindah, dan baris baru langsung fokus ke field link.

### 13.18 Ledger (kolom uang)

Kartu dengan ikon arah bulat, judul, dan total di kanan head. Belah ketupat judul disembunyikan karena ikon arah sudah menjadi penanda.

```css
.ledger__head { display: flex; align-items: center; gap: 10px; }
.ledger--masuk .card__title::before, .ledger--keluar .card__title::before { display: none; }
.ledger__total { margin-left: auto; font-family: var(--font-display); font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ledger--masuk .ledger__total { color: var(--green); }
.ledger--keluar .ledger__total { color: var(--red); }
.arrow { display: inline-grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: 50%; color: #fff; }
.arrow--masuk { background: var(--green); }   /* ikon arrowUp 18 */
.arrow--keluar { background: var(--red); }    /* ikon arrowDown 18 */
```

### 13.19 Banner emas

Ringkasan angka besar di atas halaman keuangan.

```html
<section class="banner" aria-label="Total saldo">
  <svg class="banner__mark">…medalion الرصيد…</svg>
  <div class="banner__main"><span class="banner__label">Total saldo</span><b class="banner__value">Rp. 172.803.334</b></div>
  <div class="banner__split">
    <div><span>Kas</span><strong>Rp. 42.803.334</strong></div>
    <div><span>Bank</span><strong>Rp. 130.000.000</strong></div>
  </div>
</section>
```

```css
.banner { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 18px 24px; padding: 24px 30px; border-radius: 24px;
          background: var(--pattern-gold), linear-gradient(135deg, #a87d3f 0%, #5a3f18 100%); color: #fff; }
.banner::before { content: ''; position: absolute; inset: 8px; border: 1.5px solid rgba(242,217,166,.5); border-radius: 17px; pointer-events: none; }
.banner__mark { width: 64px; height: 64px; flex-shrink: 0; }
.banner__main { display: flex; flex: 1; flex-direction: column; min-width: 200px; }
.banner__label { font-size: 15px; color: #f6e3bb; }
.banner__value { font-family: var(--font-display); font-size: 40px; font-weight: 600; line-height: 1.15; font-variant-numeric: tabular-nums; }
.banner__split { display: flex; flex-wrap: wrap; gap: 12px 28px; padding-left: 26px; border-left: 1.5px solid rgba(242,217,166,.4); }
.banner__split div { display: flex; flex-direction: column; }
.banner__split span { font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--gold-light); }
.banner__split strong { font-family: var(--font-display); font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
```

### 13.20 Ticker (pratinjau teks berjalan)

```css
.ticker { display: flex; align-items: center; height: 62px; overflow: hidden; border: 5px solid #c9a66b; border-radius: 22px;
          background: linear-gradient(180deg, var(--navy) 0%, var(--navy-dark) 100%); }
.ticker__window { width: 100%; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); }
.ticker__track { display: flex; width: max-content; animation: ticker var(--dur, 30s) linear infinite; }
.ticker__copy { display: flex; align-items: center; padding-right: 90px; font-size: 20px; white-space: nowrap; color: #fff; }
.ticker__sep { margin: 0 18px; color: #c9a66b; }        /* "•" */
.ticker__hl { font-weight: 600; color: var(--gold-light); }   /* item sorotan (hari besar) */
.ticker__empty { padding: 0 24px; color: rgba(255,255,255,.7); }
@keyframes ticker { to { transform: translateX(-50%); } }
```

Isi `.ticker__copy` ditulis dua kali (salinan kedua `aria-hidden`) agar putarannya mulus.

### 13.21 Kartu orang dan avatar

```css
.people { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.person { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 18px; border: 1.5px solid var(--line); border-radius: 18px; background: #fff; }
.person__top { display: flex; align-items: center; gap: 14px; }
.person__no { font-size: 13px; font-weight: 700; color: var(--muted); }    /* "#1" */
.person__actions { display: flex; gap: 6px; margin-left: auto; }
.avatar { display: grid; place-items: center; width: 64px; height: 64px; flex-shrink: 0; overflow: hidden;
          clip-path: polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%);
          background: linear-gradient(160deg, #c9a66b 0%, #7a5726 100%);
          font-family: var(--font-display); font-size: 22px; font-weight: 600; color: #fff; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
```

Tanpa foto, avatar menampilkan dua inisial. Gelar (H, Hj, Dr, Drs, Ir, Prof, Ust, Ustadz, Ustadzah, KH, Bpk, Ibu, Bapak) dan teks setelah koma tidak dihitung.

### 13.22 Foto

```css
.photo { display: grid; place-items: center; aspect-ratio: 16 / 9; overflow: hidden; border: 1.5px solid var(--line);
         border-radius: 16px; background: #f3ead8; color: var(--muted); }
.photo img { width: 100%; height: 100%; object-fit: cover; }
```

Bila gambar gagal dimuat, `<img data-fallback="Foto tidak ditemukan">` diganti dengan teks fallback-nya.

### 13.23 Drawer (form samping)

![Drawer](screenshots/state-01-drawer.jpg)

```html
<div class="scrim" data-action="close-drawer"></div>
<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" inert>
  <header class="drawer__head"><h2 id="drawer-title">Tambah kegiatan</h2><button class="btn btn--icon btn--ghost" aria-label="Tutup">×</button></header>
  <div class="drawer__body"><!-- .field … --></div>
  <footer class="drawer__foot"><button class="btn">Batal</button><button class="btn btn--primary">Simpan kegiatan</button></footer>
</aside>
```

```css
.scrim { position: fixed; inset: 0; z-index: 49; background: rgba(42,49,64,.35); opacity: 0; pointer-events: none; transition: opacity 240ms ease; }
.scrim.is-open { opacity: 1; pointer-events: auto; }
.drawer { position: fixed; top: 0; right: 0; bottom: 0; z-index: 50; display: flex; flex-direction: column; width: min(520px, 100%);
          border-left: 2px solid var(--line-strong); background: linear-gradient(180deg, var(--cream) 0%, var(--cream-2) 100%);
          box-shadow: -20px 0 40px rgba(42,49,64,.18); transform: translateX(100%); visibility: hidden;
          transition: transform 240ms var(--ease-drawer), visibility 0s linear 240ms; }
.drawer.is-open { transform: none; visibility: visible; transition: transform 340ms var(--ease-drawer), visibility 0s; }
.drawer__head, .drawer__foot { display: flex; align-items: center; gap: 10px; padding: 18px 24px; }
.drawer__head { justify-content: space-between; border-bottom: 1px solid var(--line); }
.drawer__head h2 { font-family: var(--font-display); font-size: 22px; font-weight: 600; }
.drawer__body { display: flex; flex: 1; flex-direction: column; gap: 16px; min-height: 0; overflow-y: auto; padding: 22px 24px; }
.drawer__foot { justify-content: flex-end; border-top: 1px solid var(--line); }
```

Di mobile drawer memenuhi lebar layar (`min(520px, 100%)`).

### 13.24 Save bar

![Save bar](screenshots/state-02-savebar.jpg)

Bar navy berbingkai emas yang muncul dari bawah saat ada perubahan, bentuknya seperti bar running text di TV.

```css
.savebar { position: fixed; right: 24px; bottom: 0; left: calc(var(--side) + 24px); z-index: 40; display: flex; flex-wrap: wrap;
           align-items: center; justify-content: space-between; gap: 12px 20px; padding: 14px 24px;
           border: 4px solid #c9a66b; border-bottom: 0; border-radius: 24px 24px 0 0;
           background: linear-gradient(180deg, var(--navy) 0%, var(--navy-dark) 100%); color: #fff;
           transform: translateY(110%); transition: transform 300ms var(--ease-drawer); }
.savebar.is-visible { transform: none; }
.savebar__text { display: flex; flex-direction: column; min-width: 0; }   /* b: "Ada perubahan yang belum disimpan" */
.savebar__text span { font-size: 14px; color: var(--gold-light); }        /* "Di Jadwal Sholat, Kas Masjid" */
.savebar__actions { display: flex; gap: 10px; }                         /* .btn--on-dark Batalkan + .btn--gold Simpan perubahan */
@media (max-width: 1024px) { .savebar { right: 12px; bottom: var(--bnav-total); left: 12px; } }
```

### 13.25 Toast

![Toast dengan Urungkan](screenshots/state-03-toast-urungkan.jpg)

```css
.toast { position: fixed; bottom: 110px; left: 50%; z-index: 60; display: flex; align-items: center; gap: 14px;
         max-width: min(600px, calc(100vw - 32px)); padding: 12px 18px; border-radius: 14px; background: var(--ink);
         box-shadow: 0 12px 30px rgba(0,0,0,.25); font-weight: 600; color: #fff; opacity: 0; pointer-events: none;
         transform: translate(-50%, 8px); transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out); }
.toast.is-visible { opacity: 1; pointer-events: auto; transform: translate(-50%, 0); }
.toast__btn { flex-shrink: 0; min-height: 36px; padding: 0 12px; border: 1.5px solid rgba(242,217,166,.6); border-radius: 10px;
              background: transparent; font-weight: 700; color: var(--gold-light); cursor: pointer; }
@media (max-width: 1024px) { .toast { bottom: calc(var(--bnav-total) + 16px); } }
```

`role="status" aria-live="polite"`. Toast hilang sendiri setelah 3,5 detik, atau 6 detik bila ada tombol aksi.

### 13.26 Bottom nav dan sheet "Lainnya" (≤1024px)

Empat halaman utama (Beranda, Tampilan, Kegiatan, Kas) + tombol "Lainnya". Halaman lain (Tema Layar, Jadwal Sholat, Teks Berjalan, Hari Besar, Pengurus, ZISWAF, Donatur, Profil Masjid, Layar TV) ada di sheet grid 3×3.

```css
.bnav { position: fixed; right: 0; bottom: 0; left: 0; z-index: 46; display: grid; grid-template-columns: repeat(5, minmax(0,1fr)); gap: 2px;
        height: var(--bnav-total); padding: 6px max(8px, calc((100% - 560px) / 2)) calc(6px + env(safe-area-inset-bottom, 0px));
        border-top: 2px solid var(--line-strong); background: var(--cream-2); }
/* --bnav-total: calc(68px + env(safe-area-inset-bottom, 0px)) */
.bnav__item { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 0; padding: 0;
              border: 0; border-radius: 14px; background: transparent; font-size: 12px; font-weight: 600; line-height: 1.2;
              color: var(--muted); text-decoration: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.bnav__icon { position: relative; display: grid; place-items: center; width: 54px; height: 30px; border-radius: 999px; color: var(--gold);
              transition: background-color 200ms var(--ease-out), color 150ms ease, transform 160ms var(--ease-out); }
.bnav__item:active .bnav__icon { transform: scale(.94); }
.bnav__label { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.bnav__item[aria-current='page'], .bnav__item.is-current { color: var(--gold-dark); }
.bnav__item[aria-current='page'] .bnav__icon, .bnav__item.is-current .bnav__icon { background: var(--gold-grad); color: #fff; }
.bnav__item[aria-expanded='true'] .bnav__icon { background: rgba(184,146,79,.2); color: var(--gold-dark); }   /* sheet terbuka */
.bnav__dot { position: absolute; top: 2px; right: 10px; width: 7px; height: 7px; background: var(--gold); opacity: 0; transform: rotate(45deg); transition: opacity 150ms ease; }
.is-dirty .bnav__dot { opacity: 1; }

.sheet-scrim { position: fixed; inset: 0; z-index: 44; background: rgba(7,29,74,.45); opacity: 0; pointer-events: none; transition: opacity 200ms ease; }
.sheet { position: fixed; right: 0; bottom: var(--bnav-total); left: 0; z-index: 45; max-width: 560px; margin: 0 auto; padding: 12px 16px 16px;
         border: 2px solid var(--line-strong); border-bottom: 0; border-radius: 22px 22px 0 0; background: var(--cream);
         transform: translateY(100%); visibility: hidden; transition: transform 200ms var(--ease-drawer), visibility 0s linear 200ms; }
.sheet.is-open { transform: none; visibility: visible; transition: transform 280ms var(--ease-drawer), visibility 0s; }
.sheet__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }  /* h2 Display 18/600 + tombol × */
.sheet__grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 8px; }
.sheet__item { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 80px;
               padding: 10px 4px; border: 1.5px solid var(--line-strong); border-radius: 14px; background: var(--cream-2);
               font-size: 12.5px; font-weight: 600; line-height: 1.25; text-align: center; color: var(--ink-soft); text-decoration: none; }
.sheet__item .ic { color: var(--gold); }
.sheet__item[aria-current='page'] { border-color: #8a6630; background: var(--gold-grad); color: #fff; }
```

Bila halaman yang terbuka ada di sheet, tombol "Lainnya" memakai `.is-current` (pill emas). Bila salah satu halaman di sheet punya perubahan, tombol "Lainnya" ikut menampilkan belah ketupat.

### 13.27 Skip link dan utilitas

```css
.skip { position: absolute; top: -60px; left: 16px; z-index: 100; padding: 10px 16px; border-radius: 10px; background: var(--ink); color: #fff; transition: top 150ms ease; }
.skip:focus { top: 16px; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
:focus-visible { outline: 3px solid rgba(184,146,79,.6); outline-offset: 2px; }
```

---

## 14. Pola interaksi

1. **Pelacakan perubahan per halaman.** Data yang diedit dibandingkan dengan snapshot terakhir yang tersimpan. Setiap halaman yang berubah ditandai belah ketupat emas di menu (dan di bnav/sheet), dan namanya disebut di save bar ("Di Jadwal Sholat, Kas Masjid"). Tombol "Simpan" di header hanya aktif bila ada perubahan.
2. **Simpan.** Semua tombol simpan menjadi disabled + spinner selama proses (simulasi 650ms), lalu snapshot diperbarui, save bar turun, dan toast muncul.
3. **Batalkan.** Kembalikan ke snapshot, tutup drawer, render ulang, toast "Perubahan dibatalkan."
4. **Hapus dengan urungkan.** Baris langsung terhapus tanpa dialog konfirmasi. Toast `“<nama, maks 56 karakter…>” dihapus.` muncul dengan tombol **Urungkan** selama 6 detik, yang mengembalikan baris ke posisi semula. Fokus pindah ke tombol tambah daftar itu. Nama transaksi kas diawali tanggalnya ("Kam, 17 Des · Listrik PLN Rp 1.850.000"). Di daftar bawaan `CrudPage`, tombol ghost **Pilih** di kepala kartu memunculkan kotak centang `.item__check` di tiap baris (baris terpilih `.is-selected` berbingkai emas) dan bilah `.crud-select` (Pilih semua · "n dipilih" · **Hapus n** · Selesai); hapus banyak memakai satu toast "n data dihapus." dengan satu Urungkan. Tabel `.kas-table` (Kas, Kategori kas) memakai mode yang sama lewat `ListActions.selection`: kotak centang menggantikan nomor baris, baris terpilih berlatar `#fff5df`, dan `.crud-select` ada di bawah saringan (Kas) atau di samping kotak cari (Kategori). Komponen bersama ada di `components/admin/selection.tsx`.
5. **Tambah baris.** Baris kosong ditambahkan di akhir, lalu field pertamanya difokus.
6. **Naik/turun.** Tukar dengan tetangga; fokus mengikuti tombol pada posisi baru.
7. **Drawer untuk entitas kompleks (kegiatan).** Edit dilakukan pada draf, dan data baru berubah saat "Simpan kegiatan". Validasi: judul wajib; bila kosong field ditandai `aria-invalid`, pesan error muncul, dan field difokus. Error hilang begitu pengguna mengetik. Tutup lewat ×, Batal, scrim, atau Escape; fokus kembali ke tombol pembuka. Di `CrudPage` field `required` berlabel bintang merah `.required` dan dicek dengan cara yang sama sebelum dikirim (nominal juga harus lebih dari 0). Tiap baris daftar bawaan punya tombol **Duplikat** (ikon salin) di antara Ubah dan Hapus yang membuka form tambah berisi salinannya; petugas Jum'at bergeser 7 hari dan tarawih 1 hari dengan tema dikosongkan. Form tambah transaksi kas berjudul "Catat pemasukan"/"Catat pengeluaran" (ubah: "Ubah …") dan punya tombol ghost **Simpan & catat lagi** di antara Batal dan Simpan: setelah tersimpan, form tetap terbuka dengan tanggal, jenis, dan kategori yang sama, lalu isian nominal difokus. Daftar bawaan dengan lebih dari 5 data punya kotak cari `.search-box` (ikon kaca pembesar) di atasnya.
8. **Edit sederhana langsung di tempat.** Field biasa langsung menulis ke data saat `input`; nilai turunan (total, persen, inisial, Hijriah, sisa hari, ticker) dihitung ulang setiap kali ada ketikan.
9. **Stepper.** Tombol ± dan ketikan selalu di-clamp ke min/max.
10. **Rupiah.** Ketik digit polos, dikelompokkan ulang saat blur.
11. **Pratinjau langsung.** Iframe menampilkan layar TV asli dengan parameter URL (`?slide=`, `?<jenis>=<layout>`, `?tema=`). Mengubah layout atau tema langsung memuat ulang pratinjau. Chip memilih slide yang dipratinjau.
12. **Routing hash.** `#beranda`, `#tampilan`, …; pindah halaman menutup drawer dan sheet, scroll ke atas, lalu memfokus `h1`.
13. **Navigasi silang.** Catatan di kartu memberi link ke halaman terkait ("Ganti layout", "Ubah lama tayang", "Ubah lokasi", "ganti").
14. **Jaga perubahan.** Peringatan `beforeunload` bila masih ada perubahan yang belum disimpan.
15. **Gambar gagal.** Diganti teks fallback (inisial atau pesan).
16. **Jam hidup.** Sidebar diperbarui tiap detik memakai zona waktu masjid.
17. **Salin alamat.** Tombol "Salin" memakai Clipboard API; bila gagal, toast menampilkan alamat untuk disalin manual.

---

## 15. Aksesibilitas

- Skip link "Lewati ke konten" ke `#page-title`.
- Landmark: `aside` sidebar (`aria-label="Navigasi panel"`), `nav` menu, `main`, `nav` bnav "Menu utama", `section` sheet `aria-labelledby`.
- Halaman aktif ditandai `aria-current="page"` di menu, bnav, dan sheet.
- Drawer `role="dialog" aria-modal="true"`. Saat terbuka, `.app` dan save bar diberi `inert`; drawer tertutup juga `inert`.
- Sheet: tombol "Lainnya" memakai `aria-expanded` dan `aria-controls`. Saat terbuka, `.app` diberi `inert`, fokus pindah ke item aktif, dan Escape menutup sheet.
- Save bar `role="region" aria-label="Perubahan belum disimpan"`, `inert` saat tersembunyi.
- Toast `role="status" aria-live="polite"`.
- Tombol ikon selalu punya `aria-label` yang spesifik ("Hapus Infaq Jumat", "Pindah ke atas", "Lihat Kegiatan di pratinjau").
- Radio card memakai `fieldset` + `legend.sr-only`; fokus keyboard terlihat lewat `:has(input:focus-visible)`.
- Switch memakai `role="switch"` di dalam `label`.
- Target sentuh minimal 44px (`pointer: coarse`).
- Ring fokus emas 3px, offset 2px. Input: ring 4px `rgba(184,146,79,.2)`.
- Teks Arab memakai `lang="ar" dir="rtl"`.

---

## 16. Komposisi per halaman

Semua halaman: header (`h1` + deskripsi + Unduh JSON + Simpan), lalu isi di `.page`.

| # | Halaman (hash) | Struktur | Screenshot |
|---|---|---|---|
| 1 | Beranda `#beranda` | Board `panel`: stat gelap Total saldo, stat Kegiatan, Hari besar, Teks berjalan → sel "Layar TV saat ini" (live, preview, chip slide) + sel "Urutan satu putaran" (daftar `.rot`) → kaki: alamat layar TV + Salin, catatan durasi | [desktop-01](screenshots/desktop-01-beranda.jpg) |
| 2 | Tampilan Slide `#tampilan` | `.split--sticky`: kiri = kartu "Lama tayang tiap slide" (num-row stepper detik + hint "Satu putaran: …") lalu 5 kartu "Slide Kegiatan/Keuangan/ZISWAF/Hari Besar/Donatur" (masing-masing `.opts` 4 kolom + tombol ghost "Pratinjau"); kanan sticky = kartu "Pratinjau" | [desktop-02](screenshots/desktop-02-tampilan.jpg) |
| 3 | Tema Layar `#tema` | `.split--tema`: kartu "Pilih tema" (catatan + `.opts--2`: Klasik, Zamrud, Malam, Marun) dan kartu "Pratinjau" (preview + chip slide + hint) | [desktop-03](screenshots/desktop-03-tema.jpg) |
| 4 | Jadwal Sholat `#jadwal` | Kartu "Jeda adzan ke iqamah" (5 prayer card) → grid-2: "Lama layar waktu sholat" (4 num-row) dan "Alarm iqamah" (switch + num-row + hint) → grid-2: "Imsak & tanggal Hijriah" dan "Koreksi menit jadwal" (2 kolom × 3) → kartu "Jam manual" (switch; bila aktif, grid 4 kolom input `time`) | [desktop-04](screenshots/desktop-04-jadwal.jpg) |
| 5 | Kegiatan `#kegiatan` | Satu kartu "Akan datang" (aside: primary "Tambah kegiatan"; catatan aturan layout + link) berisi daftar `.event`; lalu section label "Sudah lewat · tidak tampil di layar" dan event lewat (opacity .62). Tambah/ubah lewat drawer | [desktop-05](screenshots/desktop-05-kegiatan.jpg) |
| 6 | Teks Berjalan `#teks` | Kartu "Tampilan di layar" (ticker + live "Pratinjau") → kartu "Daftar teks" (`.trow` + "Tambah teks"; aside "N item") | [desktop-06](screenshots/desktop-06-teks.jpg) |
| 7 | Hari Besar `#hari-besar` | Kartu "Daftar hari besar" (aside "Urutkan tanggal") berisi `.hrow`, tombol tambah, dan chip "Tambah cepat:" (Isra Mi'raj, Nisfu Sya'ban, …) | [desktop-07](screenshots/desktop-07-hari-besar.jpg) |
| 8 | Pengurus `#pengurus` | Kartu "Susunan pengurus" (aside "N orang · N halaman di layar") berisi `.people` → `.person` (avatar heksagon, #n, naik/turun/hapus, Nama, Jabatan dengan datalist, Foto) | [desktop-08](screenshots/desktop-08-pengurus.jpg) |
| 9 | Kas Masjid `#keuangan` | Banner "Total saldo" (medalion الرصيد, rincian Kas/Bank) → kartu "Saldo & periode" (form-grid) → grid-2 ledger Pemasukan (hijau) dan Pengeluaran (merah) → hint di atas navy | [desktop-09](screenshots/desktop-09-keuangan.jpg) |
| 10 | ZISWAF `#ziswaf` | Banner "Total dana ZISWAF" (المجموع) → ledger "Rincian dana" dengan batang dan persen → hint | [desktop-10](screenshots/desktop-10-ziswaf.jpg) |
| 11 | Donatur `#donatur` | Kartu "Pengaturan" (switch "Tampilkan nominal donasi") → ledger "Daftar donatur" (nominal opsional) → hint | [desktop-11](screenshots/desktop-11-donatur.jpg) |
| 12 | Profil Masjid `#profil` | Grid-2: "Identitas", "Lokasi & zona waktu" (lat, long, select zona), "Foto beranda" (`.photo` 16:9 + 2 field), "Video (opsional)" | [desktop-12](screenshots/desktop-12-profil.jpg) |

Halaman 4 ada di **Layar TV › Jadwal sholat** (`/admin/jadwal-sholat`, khusus admin): kartu "Sumber jadwal otomatis"
(dua `.opt--source` berikon: Muhammadiyah (KHGT) dan Kemenag RI), "Jeda adzan ke iqamah" (tiap kartu waktu punya stepper
menit dan stepper detik 0–59; jam iqamah di "Jadwal hari ini" memakai JJ:MM:DD bila detiknya tidak nol),
"Jam manual" (switch **Gunakan jam manual**, `.time-grid` 4 kolom/2 kolom di ≤1024px berisi input `time`; tiap kolom
menampilkan "Otomatis JJ:MM" dan tombol **Pakai otomatis**), "Lama layar sholat berlangsung", "Layar adzan dan doa" (catatan
berisi tautan ke halaman Khutbah Jum'at), dan
"Koreksi jadwal otomatis" (stepper nonaktif untuk waktu yang diisi manual). Kolom kanan sticky "Jadwal hari ini" (`.sched`)
menampilkan jam adzan dan iqamah yang akan dipakai TV, termasuk perubahan yang belum disimpan; waktu yang berbeda dari
jadwal sumber berwarna emas dan jam manual diberi tag. Perubahan disimpan lewat save bar (§13.24). Jadwal yang tidak
berurutan ditolak di panel dan server (`outOfOrder`). Alarm iqamah dari prototipe belum dipakai. Sumber kalender Hijriah
(KHGT Muhammadiyah atau Umm al-Qura) dipilih di Pengaturan › Kalender Hijriah dengan `.opt--source` yang sama, diikuti kotak
status KHGT (Tersambung · diperbarui …, tombol **Perbarui sekarang**) dan daftar `.khgt-months` awal bulan tahun berjalan.

Halaman **Layar TV › Khutbah Jum'at** (`/admin/khutbah-jumat`, khusus admin, setelan `prayer.khutbah`) memakai grid dua kolom
yang sama. Kolom kiri: kartu "Lama tampilan" (dua `num-row` berstepper: **Tampilan khutbah** 5–120 menit sejak adzan Jum'at
selesai, dan **Sholat Jum'at berlangsung** 1–60 menit) dan kartu "Tampilan saat khutbah" (empat `.opt--source`: Layar khutbah,
Teks sendiri, Satu slide pilihan, Tampilan biasa; Teks sendiri membuka isian Judul dan Pesan, Satu slide pilihan membuka
select slide). Kolom kanan sticky "Urutan layar Jum'at" (`.sched` dengan keterangan `.sched__note` 12px di bawah nama
baris) menampilkan jam mulai dan selesai Adzan Jum'at, Khutbah, Sholat Jum'at, dan kembali ke tampilan biasa menurut
jadwal Dzuhur hari ini, termasuk perubahan yang belum disimpan. Di bawahnya kartu "Pratinjau" berisi dua tombol (Layar
khutbah, Layar sholat Jum'at; terpilih = varian gold, `aria-pressed`), `DisplayPreview` dengan `?preview=1&fase=khutbah` atau
`fase=sholat-jumat` (pengaturan tersimpan), dan tautan pratinjau ukuran penuh. Perubahan disimpan lewat save bar; halaman ini
hanya menulis `prayer.khutbah` di atas pengaturan sholat terbaru dari server, dan halaman Jadwal sholat sebaliknya tidak
menulis `prayer.khutbah`, sehingga keduanya tidak saling menimpa bila dibuka di dua tab.

Pengaturan › **Jam layar TV** (setelan `clock.offsetSec`, `lib/clock.ts`) ada tepat sebelum Kalender Hijriah: dua kotak `.item`
"Jam server" dan "Jam masjid (tampil di TV)" (Reem Kufi 24px, jam masjid emas tua, berjalan tiap detik; label menjadi "belum
disimpan" saat koreksi diubah), baris status "Koreksi: +1 menit 10 detik", field `time` (step 1 detik) **Setel jam sekarang**
dengan tombol ghost **Pakai jam ini** (selisih terdekat, jadi melewati tengah malam tidak menjadi −23 jam), tombol ghost kecil
−1 menit/−10 detik/+10 detik/+1 menit, tautan ke Jam manual di Jadwal sholat, lalu **Kembali ke jam server** dan **Simpan jam**
(nonaktif bila tidak ada perubahan). Koreksi paling jauh ±12 jam. Jam masjid = jam server + koreksi dipakai `serverTime` layar
TV, beranda, jam bilah samping, serta batas waktu "Tampilkan sekarang" dan mulai adzan manual di Remote.

Di aplikasi ini halaman 2 menjadi **Layar TV › Layout slide** (`/admin/layout-slide`, per TV, lihat bagian 20.9); lama tayang
tetap diatur per modul di **Urutan tampilan**. Di ≥1280px kolom slide dan kolom pratinjau (sticky) sama lebar. Di bawah pratinjau
ada tautan "Buka pratinjau ukuran penuh (tab baru)", dan bila modul slide itu belum punya data (`contentAvailability`) muncul
`.notice` "Belum ada … Slide ini dilewati di TV sampai datanya ada" dengan tautan ke halaman pengisinya. Pratinjau satu slide
(`?preview=1&modul=…`) selalu menampilkan slide itu, juga saat waktu adzan/iqamah/sholat atau pengumuman darurat; pratinjau
tanpa `modul` (Remote) tetap mengikuti fase layar sebenarnya.

Beranda di <768px: Jadwal sholat hari ini dan Layar TV tampil langsung di bawah ringkasan dan pintasan, sebelum arus kas;
hari besar, ZISWAF, dan konten layar tetap di akhir. Nama kategori dan keterangan transaksi di Beranda turun ke baris berikutnya
(paling banyak dua baris untuk keterangan), tidak dipotong. Daftar `CrudPage` yang kosong menampilkan satu kalimat `emptyHelp`
13px di bawah "Belum ada data": gunanya data itu dan di slide mana ia tampil.

Daftar transaksi di halaman Kas (`/admin/kas`, kartu "Transaksi kas", `KasTable`) berupa buku kas, bawaan per pekan Senin–Ahad
(`lib/finance-week.ts`). Baris `.kas-toolbar` berisi select tampilan `.kas-mode` (Per pekan · Per bulan · Semua transaksi) dan
pemilih periode `.kas-week` (tombol panah ghost 36px + select berlabel bulan singkat, mis.
"14–20 Des 2026 (pekan ini) · 2 transaksi" atau "Desember 2026 (bulan ini) · 4 transaksi"; tidak tampil untuk Semua transaksi).
Di bawahnya bilah `.kas-filter` (`role="search"`): kotak cari berikon (keterangan, donatur, kategori, kode, pembuat, nominal dengan
atau tanpa titik), select jenis, select kategori berkelompok, dan tombol ghost "Hapus filter" saat ada filter; lalu baris status
"Menampilkan 1 dari 5 transaksi pada …". Saat disaring, kotak pemasukan/pengeluaran dan `tfoot` ("Jumlah hasil filter") menjumlah
baris yang tampil, sedangkan saldo awal/akhir tetap untuk seluruh periode. Lalu empat kotak `.item` (saldo awal, pemasukan hijau,
pengeluaran bata, saldo akhir),
lalu tabel `.kas-table` di dalam `.table-scroll` (bingkai putih radius 16, geser horizontal, bisa difokus). Kolom mengikuti
master data keuangan tanpa kolom Lembaga: No · Kode (kode akun kategori) · Tanggal · Kategori · Keterangan · Donatur · Pemasukan · Pengeluaran · Saldo ·
Nama Pembuat · Tanggal Dibuat · Nama Pengubah · Tanggal Diubah · Aksi. Kepala kolom 12px kapital `--muted` di atas `--cream-2`;
angka rata kanan Reem Kufi 16px; baris pertama "Saldo awal pekan" `#faf6ee`; `tfoot` "Jumlah pekan ini". Kolom Aksi menempel di
kanan (`position: sticky`, bayangan kiri tipis); di ≤640px tombolnya ditumpuk. Nol ditulis "Rp 0" tanpa tanda.
Di ≤640px tabel dan petunjuk gesernya (`.kas-table-only`) diganti daftar kartu `.kas-cards`: tiap `.kas-card` putih radius 16
berisi nomor · tanggal · kode (12px `--muted`), kategori tebal, keterangan · donatur, pembuat/pengubah 12px, dan di kanan nominal
Reem Kufi 16px hijau/bata, "Saldo …" 12px, serta tombol ubah/hapus. Isian "Nominal (Rp)" di form memakai `MoneyInput`
(pemisah ribuan titik saat mengetik, mis. "1.500.000"). Pilihan kategori (form dan filter) memakai `categoryOptions`
(`lib/finance-categories.ts`) dalam `<optgroup>`: ZISWAF · Akun master keuangan (berkode, urut kode) · Lainnya; label memuat kode
akun, mis. "Sewa Ruang · 49020". Di form transaksi, select kategori memakai `SearchSelect`: kotak cari di atas select menyaring
pilihan (nama, kode, kelompok) dan langsung memilih yang cocok pertama. Menutup form `CrudPage` yang isinya sudah diubah (Batal, tombol tutup,
klik di luar, Escape) memunculkan `useConfirm` "Buang perubahan?"; form yang belum diubah langsung tertutup.

Halaman Kategori kas (`/admin/kas/kategori`, `CategoryTable`) memakai tabel `.kas-table` yang sama, satu per jenis
("Kategori pendapatan · 9", "Kategori biaya · 16" sebagai `.section-label`), dengan kolom seperti sheet kategori di master data
tanpa Lembaga, dengan Kode dan Nama di depan agar terbaca di layar sempit: No · Kode · Nama · Name · Master Kategori · ZISWAF ·
Aktif · Nama Pembuat · Tanggal Dibuat · Nama Pengubah · Tanggal Diubah · Aksi. Nama tebal; kategori nonaktif memakai pill `past`; sel kosong "—" `--muted`.
Kategori saldo awal memberi keterangan kecil "Saldo awal" `--muted` di bawah namanya. Di ≤640px kedua tabel diganti `.kas-cards`
yang sama dengan Kas: nomor · kode (12px `--muted`), nama tebal, nama Inggris, lalu master kategori · ZISWAF · "Saldo awal"
12px, pill Nonaktif bila perlu, dan tombol ubah/duplikat/hapus berjajar di kanan. Di buku kas, transaksi berkategori saldo awal
tampil dengan nominal `--muted` dan keterangan "masuk saldo awal" di kolom Pemasukan; nilainya sudah ada di saldo awal periode,
jadi saldo berjalan baris itu tidak berubah.

State dan mobile: [drawer](screenshots/state-01-drawer.jpg), [save bar](screenshots/state-02-savebar.jpg), [toast urungkan](screenshots/state-03-toast-urungkan.jpg), [mobile beranda](screenshots/mobile-01-beranda.jpg), [sheet lainnya](screenshots/mobile-02-lainnya.jpg), [mobile tema](screenshots/mobile-03-tema.jpg), [mobile kas](screenshots/mobile-04-keuangan.jpg), [mobile drawer](screenshots/mobile-05-drawer.jpg).

| Tema Layar | Kas Masjid |
|---|---|
| ![](screenshots/desktop-03-tema.jpg) | ![](screenshots/desktop-09-keuangan.jpg) |

---

## 17. Microcopy

- Bahasa Indonesia, kalimat pendek, kalimat aktif. Deskripsi halaman menjelaskan apa yang tampil di layar, bukan cara kerja sistem.
- Judul kartu berupa frasa benda: "Saldo & periode", "Jeda adzan ke iqamah", "Urutan satu putaran".
- Label tombol berupa kata kerja: "Simpan", "Unduh JSON", "Tambah kegiatan", "Urutkan tanggal", "Salin", "Lihat", "Ubah", "Batal", "Batalkan", "Urungkan".
- Catatan aturan menyebut angka konkret: "Layar menampilkan 5 nominal terbesar dari tiap kolom", "4 orang per halaman", "paling lambat 5 menit kemudian".
- Sisa hari: "Hari ini", "Besok", "N hari lagi", "Sudah lewat".
- Empty state berisi satu kalimat ditambah ajakan: "Belum ada kegiatan mendatang. Tambahkan kajian atau acara agar tampil di layar."
- Toast berisi kalimat lengkap yang diakhiri titik: "Kegiatan ditambahkan.", "Alamat layar TV disalin."
- Istilah: "Jum'at" (dengan apostrof), "Hijriah", "Isra Mi'raj", tanggal panjang "Senin, 30 November 2026", Hijriah "20 Jumadil Akhir 1448".

---

## 18. Do dan don't

**Do**

- Kartu krem datar dengan border 2px; field putih di dalamnya.
- Pisahkan isi dengan garis (grid line 1px, garis putus-putus antar-baris), bukan jarak lebar.
- Pakai gradien emas hanya untuk satu hal paling penting per area: tombol utama, menu aktif, chip/opsi terpilih, satu stat gelap.
- Teks di atas navy hanya putih, `--on-navy`, atau `--gold-light`.
- Belah ketupat 9px di depan setiap judul kartu (kecuali ledger yang punya ikon arah).
- Angka uang dan waktu dengan `tabular-nums` dan font display.
- Keluar lebih cepat dari masuk; hover hanya untuk pointer halus.

**Don't**

- Jangan pakai `box-shadow` pada kartu, tombol, atau input.
- Jangan pakai kartu putih polos di atas navy; wadah selalu `--cream-2`.
- Jangan naikkan opacity motif. Di area gelap batasnya 0.05.
- Jangan pakai warna emas `--gold` untuk teks kecil penting (kontras 2.62 di atas krem); pakai `--gold-dark`.
- Jangan pakai hijau/merah untuk dekorasi; keduanya hanya bermakna masuk/keluar, live, atau hapus/error.
- Jangan pakai dialog konfirmasi untuk hapus; pakai toast "Urungkan".
- Jangan menyalin logo atau aset pihak lain; ornamen dibuat ulang dengan SVG/CSS.

---

## 19. Panduan porting

### 19.1 Langkah minimum (CSS biasa)

1. Install font: `npm i @fontsource/el-messiri @fontsource/reem-kufi @fontsource/amiri`, lalu import 6 file bobot di [§5.1](#51-keluarga-huruf).
2. Salin blok `:root` di bawah ini, lalu bagian *Shell*, *Buttons*, *Card*, *Form controls*, dan *Drawer/Save bar/Toast* dari [`dashboard.css`](./dashboard.css). Komponen lain diambil sesuai kebutuhan; setiap bagian di file itu diberi judul komentar `/* ---------- Nama ---------- */`.
3. Salin `icon()` + `ICONS` ([§9](#9-ikon)) dan SVG logo/medalion ([§10](#10-ornamen)).
4. Pertahankan blok `@media (max-width: 1280px | 1024px | 640px)`, `(pointer: coarse)`, dan `(prefers-reduced-motion)` di akhir file.

```css
:root {
  --bg: #f6f9fc; --ink: #2a3140; --ink-soft: #4a5568; --muted: #5f6673;
  --gold-light: #f2d9a6; --gold: #b8924f; --gold-dark: #7a5726; --gold-deep: #5a3f18;
  --line: #e6d3ad; --line-strong: #d9bd84; --cream: #fffdf8; --cream-2: #fbf3e2;
  --navy: #0e3a8a; --navy-dark: #0a2a66; --navy-deep: #071d4a; --on-navy: #c9d5ee;
  --green: #2f7d5b; --red: #b4533c;
  --side: 288px;
  --font-body: 'El Messiri', system-ui, sans-serif;
  --font-display: 'Reem Kufi', 'El Messiri', system-ui, sans-serif;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --gold-grad: linear-gradient(90deg, #a87d3f 0%, #5a3f18 100%);
  /* --pattern, --pattern-gold, --pattern-navy: lihat §4 */
}
```

### 19.2 Lapisan token semantik (disarankan untuk project baru)

Agar mudah diganti tema, bungkus token primitif di atas dengan nama berdasarkan peran:

| Semantik | Nilai | Komponen yang memakai |
|---|---|---|
| `--color-canvas` | gradien `navy-dark → navy-deep` + `--pattern-navy` | `.main` |
| `--color-on-canvas` / `--color-on-canvas-muted` | `#fff` / `--on-navy` | judul dan hint halaman |
| `--color-surface` | `--cream-2` | kartu, sel board, bnav |
| `--color-surface-raised` | `--cream` | tombol default, sheet |
| `--color-field` | `#fff` | input, chip, opsi, kartu dalam |
| `--color-border` / `--color-border-subtle` | `--line-strong` / `--line` | border kartu / garis baris |
| `--color-text` / `--color-text-secondary` / `--color-text-muted` | `--ink` / `--ink-soft` / `--muted` | teks |
| `--color-accent` / `--color-accent-text` | `--gold-grad` / `--gold-dark` | primary, aktif / link, teks tombol |
| `--color-ornament` | `--gold` | ikon, belah ketupat |
| `--color-positive` / `--color-negative` | `--green` / `--red` | pemasukan / pengeluaran, hapus |
| `--focus-ring` | `0 0 0 4px rgba(184,146,79,.2)` | input, stepper |
| `--radius-card` / `--radius-control` / `--radius-pill` | 22 / 12 / 999 | |

### 19.3 Tailwind CSS v4 (`@theme`)

```css
@import "tailwindcss";

@theme {
  --color-bg: #f6f9fc;
  --color-ink: #2a3140;
  --color-ink-soft: #4a5568;
  --color-muted: #5f6673;
  --color-gold-light: #f2d9a6;
  --color-gold: #b8924f;
  --color-gold-dark: #7a5726;
  --color-gold-deep: #5a3f18;
  --color-line: #e6d3ad;
  --color-line-strong: #d9bd84;
  --color-cream: #fffdf8;
  --color-cream-2: #fbf3e2;
  --color-navy: #0e3a8a;
  --color-navy-dark: #0a2a66;
  --color-navy-deep: #071d4a;
  --color-on-navy: #c9d5ee;
  --color-positive: #2f7d5b;
  --color-negative: #b4533c;

  --font-body: 'El Messiri', system-ui, sans-serif;
  --font-display: 'Reem Kufi', 'El Messiri', system-ui, sans-serif;
  --font-arabic: Amiri, serif;

  --radius-control-sm: 10px;
  --radius-control: 12px;
  --radius-tile: 16px;
  --radius-item: 18px;
  --radius-card: 22px;
  --radius-banner: 24px;

  --ease-out-soft: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}
```

Contoh kelas yang setara:

```html
<!-- Kartu -->
<section class="min-w-0 rounded-card border-2 border-line-strong bg-cream-2 px-6 py-[22px]">
  <h2 class="flex items-center gap-2.5 font-display text-[21px] font-semibold leading-[1.3]
             before:size-[9px] before:shrink-0 before:rotate-45 before:bg-gold before:content-['']">Judul</h2>
</section>

<!-- Tombol primary -->
<button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border-[1.5px] border-[#8a6630]
               bg-[linear-gradient(90deg,#a87d3f,#5a3f18)] px-[18px] text-[15px] font-semibold leading-[1.2] text-white
               transition-transform duration-160 ease-out-soft active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-45">Simpan</button>

<!-- Input -->
<input class="h-11 w-full min-w-0 rounded-control border-[1.5px] border-line-strong bg-white px-3.5 text-base text-ink
              placeholder:text-[#a8a29e] focus:border-gold focus:shadow-[0_0_0_4px_rgba(184,146,79,.2)] focus:outline-none">
```

### 19.4 Pemetaan ke komponen (React/Vue/Svelte)

| Komponen | Props utama | Sumber CSS |
|---|---|---|
| `AppShell` | `nav`, `brand`, `children` | §11 |
| `PageHeader` | `title`, `description`, `actions` | §11.3 |
| `Button` | `variant: default\|primary\|ghost\|danger\|gold\|onDark`, `size: md\|sm`, `icon`, `block`, `loading` | §13.1 |
| `Card` | `title`, `aside`, `note`, `className` | §13.2 |
| `Board` + `BoardCell` + `Stat` | `layout: panel\|layar\|tiga\|bento`, `dark` | §13.3–13.4 |
| `NumberedList` | `items[{name, detail, action}]` | §13.5 |
| `Field` / `Input` / `Select` / `Textarea` | `label`, `hint`, `error`, `required`, `full` | §13.6 |
| `RupiahInput` | `value: number`, `optional` | §13.7 |
| `Stepper` + `NumRow` | `min`, `max`, `unit`, `label`, `hint`, `disabled` | §13.8–13.9 |
| `Switch` | `label`, `hint`, `checked` | §13.10 |
| `Pill` / `Chip` / `Tag` | `tone: default\|soon\|past`, `pressed` | §13.11 |
| `DateBox` | `date \| null` | §13.12 |
| `TvPreview` + `LiveDot` | `src` | §13.13 |
| `OptionCards` | `options[{value, name, desc, thumb}]`, `columns: 2\|4` | §13.14 |
| `EditableList` (`lrow`/`trow`/`hrow`) | `onAdd`, `onRemove` (+ undo), `onMove` | §13.17 |
| `Ledger` | `title`, `direction: in\|out`, `bars` | §13.18 |
| `TotalBanner` | `label`, `value`, `arabic`, `split[]` | §13.19 |
| `Ticker` | `items[{text, highlight}]` | §13.20 |
| `PersonCard` + `HexAvatar` | `name`, `photo` | §13.21 |
| `Drawer` | `open`, `title`, `footer`, `onClose` | §13.23 |
| `SaveBar` | `dirtyPages[]`, `onSave`, `onRevert` | §13.24 |
| `Toast` | `message`, `action?{label, run}`, durasi 3500/6000 | §13.25 |
| `BottomNav` + `MoreSheet` | `tabs` (4) + `more` (sisa) | §13.26 |

### 19.5 Checklist kemiripan

- [ ] Tiga font termuat (cek teks judul berbentuk Reem Kufi, bukan sans fallback).
- [ ] Kanvas navy bergradien dengan motif emas hampir tak terlihat; sidebar krem.
- [ ] Kartu `#fbf3e2`, border 2px `#d9bd84`, radius 22, tanpa shadow.
- [ ] Belah ketupat 9px di depan judul kartu.
- [ ] Menu aktif bergradien emas dengan outline dalam tipis.
- [ ] Field putih tinggi 44, radius 12, ring fokus emas 4px.
- [ ] Save bar navy berbingkai emas 4px, naik dari bawah saat ada edit.
- [ ] Hapus memunculkan toast gelap dengan "Urungkan".
- [ ] ≤1024px: header tipis + bottom nav 5 item + sheet 3×3.
- [ ] Bandingkan berdampingan dengan screenshot di [`screenshots/`](./screenshots/) pada lebar 1440 dan 390.

---

## 20. Layar TV

Layar `/display/1`–`/display/4` mengikuti prototipe [panel-tv-masjid.vercel.app](https://panel-tv-masjid.vercel.app/)
(bundel `main-6n52B22U.js` dan `main-CMBc1R1D.css`). CSS-nya diporting ke [`src/app/tv.css`](src/app/tv.css) dan
dibatasi di bawah kelas `.tv`, jadi tidak bentrok dengan panel (`.adm`) maupun utilitas Tailwind.

### 20.1 Kanvas dan skala

- Panggung didesain **1920×1080** (`.stage`) dan selalu mengisi layar penuh. Rasio panggung mengikuti layar
  (`fitCanvas` di `src/components/display/canvas.ts`): tinggi tetap 1080 di layar yang lebih lebar dari 16:9, lebar
  tetap 1920 di layar yang lebih tinggi (mis. 16:10 menjadi 1920×1200), lalu diskalakan dengan
  `transform: translate(-50%, -50%) scale(…)` di tengah `.viewport`. Huruf tidak pernah melar. Di layar 16:9 hasilnya
  sama persis dengan desain.
- Ruang tambahan tersedia sebagai `--extra-w`/`--extra-h` (0 di 16:9) dan dibagi rata: kop dan ticker tetap menempel
  ke tepi; celah kolom jadwal sholat melebar; `.content` membesar, dan modul yang tingginya mengikuti isi turun separuh
  ruang tambahan agar tetap di tengah; foto dan baris jadwal Beranda ikut turun. Rasio yang diisi penuh 4:3 sampai
  2,4:1 (ultrawide 2560×1080/3440×1440); di luar itu sisa layar memakai warna `--bg` tema. Kursor disembunyikan.
- Tombol **OK** remote (Enter, `Select`/`Accept`, keyCode 13/23) membuat halaman layar penuh (`FullscreenHint` di
  `src/components/display/FullscreenHint.tsx`). Selama layar belum penuh (bukan fullscreen, F11, atau kiosk),
  petunjuk pil emas `.fs-hint` "Tekan OK pada remote untuk layar penuh" (tinggi 74px) muncul 8 detik di tengah pita
  ticker (`bottom: 9px`), saat halaman dibuka dan setiap kali remote atau mouse dipakai. Pil sengaja menutupi ticker,
  bukan jadwal sholat atau jam. Petunjuk bisa diklik, masuk
  300ms ease-out, keluar 200ms, dan tidak tampil di pratinjau panel (iframe). Selama petunjuk ini tampil,
  `.sound-tap` disembunyikan karena tekan OK yang sama juga menyalakan suara video.
- Latar `--bg` polos ditambah **motif kisi bintang** (`<Pattern />`, sel 120×120: dua persegi 50×50 diputar 45°,
  lingkaran r10, empat garis penghubung), warna `--motif`, opasitas `--motif-opacity`.
- Semua ukuran di bawah dalam piksel panggung.

### 20.2 Tema

Tema dipilih per layar di menu **Urutan tampilan** dan dipasang sebagai `data-tema` pada `.tv`.
Pilihan `bawaan` di database memakai palet Klasik.

| Token | Klasik | Zamrud | Malam | Marun |
|---|---|---|---|---|
| `--bg` | `#f6f9fc` | `#e8f2eb` | `#0b1a33` | `#f5ebe1` |
| `--ink` | `#2a3140` | `#22322b` | `#f3ead6` | `#3a2627` |
| `--ink-soft` | `#4a5568` | `#3f5249` | `#d9cfb8` | `#5a4243` |
| `--muted` | `#6b7280` | `#5f6e66` | `#a3adc0` | `#6f605e` |
| `--heading` (judul slide) | `#2a3140` | `#0f5c45` | `#e8cf9b` | `#7a1f2b` |
| `--gold-text` | `#7a5726` | `#7a5726` | `#e2c58f` | `#7a5726` |
| `--brand` → `--brand-dark` (ticker) | `#0e3a8a` → `#0a2a66` | `#0f5c45` → `#0a4232` | `#142c57` → `#0a1a38` | `#7a1f2b` → `#561520` |
| `--surface` / `--surface-frame` | `#fff` / `#fbf6ec` | `#fff` / `#f1f6ef` | `#13284d` / `#102347` | `#fff` / `#fbf1e7` |
| `--surface-warm-0` → `--surface-warm` (kartu) | `#fffdf8` → `#fbf3e2` | `#fbfdf8` → `#f1f4e6` | `#142a52` → `#182f59` | `#fffdf9` → `#f9eddf` |
| `--line` | `#e6d3ad` | `#d9d3ad` | `#3a5583` | `#e8d5b5` |
| `--pos` / `--neg` | `#2f7d5b` / `#b4533c` | `#28704f` / `#a3452f` | `#6fd0a4` / `#f29a80` | `#28704f` / `#a3452f` |
| `--motif` (opasitas) | `#b9cbe0` (0.35) | `#a5cbb6` (0.35) | `#2a4777` (0.5) | `#d8bba8` (0.35) |

Emas tetap di semua tema: bingkai `#f2d9a6 → #c09a5b → #7a5726`, isi aktif `#a87d3f → #5a3f18`,
garis `#8c6a35 / #c9a66b`, teks emas di atas isi gelap `#f6e3bb`, sorotan ticker `#f6d77d`.
Nama masjid memakai gradien `--name-1 → --name-2 → --name-3`; angka jam dan hitung mundur Iqamah memakai `.gold-text`
(`--gold-grad-1 → --gold-grad-2`, vertikal).

### 20.3 Tipografi

| Peran | Huruf | Contoh |
|---|---|---|
| Teks isi | El Messiri (`--font-tv-body`) 400–700 | tanggal, keterangan, ticker |
| Display | Reem Kufi (`--font-tv-display`) 400–600 | nama masjid, jam, nama sholat, judul slide, nominal |
| Arab | Amiri 700 (`--font-amiri`) | medalion, doa, hadits, nama hari besar |

Ukuran utama: nama masjid 68 (beranda) / 58 (kop), mengecil sampai 38 agar muat satu baris (`FitText`);
jam 112 (beranda) / 94 (sidebar); judul slide 54; ticker 42; hitung mundur Iqamah 260; nominal saldo 76.
Semua angka memakai `font-variant-numeric: tabular-nums`.

### 20.4 Tata letak

**Beranda** (modul `beranda`, juga tampilan cadangan bila tidak ada modul aktif):

- Foto masjid setinggi 700 di atas, memudar ke `--bg` di 320px terbawah; nama masjid di kiri bawah foto (kiri 90).
- `.divider` emas di y=702 (kiri/kanan 86): garis 2px `#8c6a35 → #c9a66b → #8c6a35` dengan titik 10px di ujung.
- Blok jam sebaris di y=722: dua baris tanggal (Masehi, Hijriah) rata kanan 28px, jam 112px.
- Tujuh bingkai sholat (Imsak sampai Isya) di y=846, masing-masing 238×132 (262×132 bila enam).
- Chip status (simulasi, offline, jadwal lokal) di kanan atas. Saat offline, cuaca disembunyikan karena salinannya bisa berjam-jam basi.

**Modul lain:**

- Kop `.topbar` di y=26, tinggi 80, kiri/kanan 90: nama masjid 58 (mengecil, tanpa logo),
  lalu di kanan chip status, cuaca (ikon 42 + suhu 34 + label 20), dan nama layar ("TV 1") dipisah garis.
- `.layout__divider` di y=112.
- `.sidebar` kiri 70, atas 142, lebar 360: tanggal 25px, jam 94px, lalu enam bingkai sholat 330×92 (Subuh sampai Isya, tanpa Imsak).
- `.content` dengan inset `146px 86px 112px 470px` (area 1364×822).
- Ticker selalu di bawah.

### 20.5 Ornamen

| Komponen | Bentuk |
|---|---|
| `Frame` | Persegi dengan taji runcing di tengah sisi kiri-kanan. Lapisan: tepi emas bergradien, isi (krem `--surface → --surface-frame` atau aktif `#a87d3f → #5a3f18`), garis dalam 1.5px (`--line` atau `#d9b779`). Bayangan `0 4px 8px #7a57262e`. Parameter: radius, spike, border. |
| `Arch` | Panel mihrab: lengkung atas, sudut bawah membulat. Tepi emas 6px, isi `--surface → --surface-warm`, motif bintang 16% yang memudar dari tengah ke bawah, garis dalam `#d9bd84`. |
| `ArchOutline` | Garis luar mihrab saja (3px `#e9cf98 → #8c6a35`) untuk layar gelap. |
| `Medallion` | Bintang delapan emas, cakram `--surface-cream`, cincin `#c9a66b`, kata Arab Amiri di tengah (27% ukuran, 21% bila lebih dari 5 huruf). |
| `.ornament-rule` | Garis 150×2 memudar di ujung dengan belah ketupat 12px di tengah. |
| `.kg-jenis` | Label kapital 30px `--gold`, letter-spacing 0.08em, garis memudar 56px di kiri-kanan. |
| `.sisa-pill` | Pil `#b8924f24` teks `--gold-text`; "Hari ini"/"Besok" berisi emas tua dengan teks putih. |
| Kartu krem | `--surface-warm-0 → --surface-warm`, border 2px `#d9bd84`, cincin dalam 1.5px `--line`, radius 22, bayangan `0 10px 24px #7a572624` (`.tv-card`, `.fin-list`, `.hb-card`, `.don-row`, `.kg-row`). |

### 20.6 Jam dan jadwal sholat

- Setiap bingkai menampilkan nama dan jam sholat (52px di baris, 46px di kolom). Tidak ada hitung mundur di bingkai;
  jam berdetik di atasnya sudah cukup.
- Waktu berikutnya diisi emas tua dengan nama `#f6e3bb` dan jam putih. Setelah waktu terakhir hari ini, yang disorot
  adalah waktu pertama esok hari dengan jam esok hari.
- Nama sholat Dzuhur berganti "Jum'at" pada hari Jum'at.
- Pembaca layar mendapat keterangan "waktu sholat berikutnya" pada bingkai yang disorot.

### 20.7 Ticker

Pita bawah kiri/kanan 62, tinggi 92: gradien `--brand → --brand-dark`, border 7px `#c9a66b` tanpa sisi bawah,
radius 36 di sudut atas, bayangan `0 -4px 16px`. Teks 42px `--on-brand`, pemisah "•" emas, tepi kiri-kanan dimasker
memudar 4%. Isi: pengumuman bertanda "Teks berjalan" (atau tiga kalimat bawaan), ditambah hari besar terdekat
berwarna `#f6d77d`. Kecepatan `max(20, jumlah huruf × 0.22)` detik per putaran.

### 20.8 Modul

| Modul | Tampilan |
|---|---|
| Beranda | Bagian 20.4. |
| Live TV / kamera masjid | Judul slide + bingkai video 16:9 lebar 1240, border 12px `#c9a66b`, radius 28. Lencana LIVE bata dan lokasi di kanan atas (kiri atas video terisi judul kanal YouTube). Judul slide memakai judul link YouTube bila diisi di Pengaturan; link tanpa judul tampil sebagai "Live Ka'bah Masjidil Haram" dengan lencana, link berjudul tanpa lencana. Pemberitahuan (belum ada link, pratinjau, menyambung) memakai latar gelap `#13213d → #070c17` dengan ikon dalam lingkaran emas. |
| Slide poster | Keterangan poster sebagai judul slide (mengecil sampai 34px agar satu baris; "Poster Kegiatan" bila kosong), bingkai 16:9 lebar 1180 dengan border 12px `#c9a66b` dan radius 28 seperti bingkai video. Gambar utuh (`contain`); sisa ruang diisi versi buram 45% dari gambar yang sama di atas `--surface-warm`. Di bawahnya belah ketupat 12px per poster, yang aktif berisi emas. |
| Jadwal kajian | Bawaan **undangan** (`.kg-inv`): kolom 400 berisi kotak tanggal emas (sisa hari, hari, tanggal 190px, bulan, tanggal Hijriah) atau banner kajian, lalu label jenis, judul 60px, jadwal rutin, dan fakta (pemateri dengan foto, waktu, tempat). Tiga kajian terdekat, satu per halaman. Layout lain di bagian 20.9. |
| Petugas Jumat | Undangan dengan tanggal Jum'at, tema khutbah sebagai judul, khatib/imam/muazin berlabel, dan dua Jum'at berikutnya. |
| Laporan kas | Bawaan **ringkasan**: judul + periode, banner `Frame` aktif 1240×190 dengan medalion الرصيد, saldo 76px, masuk/keluar bulan ini; dua kolom pemasukan/pengeluaran per kategori (lima teratas) dengan panah hijau/bata dan garis putus-putus. Semua layout kas memakai satu periode: rincian hanya dari bulan yang tertulis di judul (`reportRows` di `lib/finance-summary.ts`; bila belum berkategori, transaksi terakhir bulan itu), dan kolom kosong bertuliskan "Belum ada pemasukan bulan ini" / "Belum ada pengeluaran bulan ini". Hanya saldo yang mencakup semua bulan, berlabel "Saldo kas saat ini". Subjudul (dan periode Papan laporan) berbunyi "Periode Desember 2026 · Saldo awal Rp …" dengan saldo awal = saldo − pemasukan + pengeluaran bulan ini, agar saldo bisa dicocokkan dengan masuk/keluar. |
| Donatur & ZISWAF | Halaman 1 **Laporan ZISWAF**, bawaan **ringkasan**: total tahun ini di banner 1180×200 (medalion المجموع, total tersalurkan), lalu kisi 2×2 bingkai 578×168 berisi medalion زكاة/إنفاق/صدقة/وقف, persentase, nominal, dan rel persentase. Halaman berikutnya **Terima Kasih Para Donatur**, bawaan **daftar**: dua kolom kartu 610px dengan medalion huruf awal tanpa sapaan/gelar (عبد الله untuk Hamba Allah), nama, dan nominal; paling banyak dua halaman. |
| Hari besar Islam | Bawaan **sorotan**: emas 1240×392 (sisa hari 200px, nama 64px, nama Arab, tanggal Masehi dan Hijriah), label "Berikutnya", empat kartu krem 295px. |
| Pengurus | Empat bingkai heksagon 300×344 per halaman (foto atau inisial di atas emas), nama bergradien emas (46/40/34 menurut panjang), gelar setelah koma, jabatan. |
| Ayat / hadits | `Arch` 1180×812 dengan medalion آية atau حديث, teks Arab Amiri 70/58/48, terjemahan 34/30/26, sumber emas. |
| QRIS donasi | Undangan dengan kotak QR putih 500px, tiga langkah bernomor dalam lingkaran emas, dan nomor rekening 56px. |
| Pengumuman | Judul + satu kartu krem besar dan hingga dua kartu kecil. |
| Ramadhan & hari raya | Kartu emas utama (puasa hari ke-n dengan Imsak/Berbuka 84px, atau sholat Ied) dan kartu krem pendamping (tarawih malam ini, sholat Ied, petugas berikutnya). |

Modul berhalaman (kajian, donatur, pengurus, slide) memperpanjang durasinya sesuai jumlah halaman agar semua halaman tampil.

### 20.9 Layout per slide

Setiap jenis slide punya tiga atau empat layout. Pilihan disimpan **per layar TV** (kolom `displays.layouts`, JSONB) dan
diatur di panel pengurus, halaman **Layout slide** (`/admin/layout-slide`, izin `playlist`: admin, konten, operator). Nilai
yang tidak dikenal kembali ke bawaan (`normalizeLayouts` di `src/lib/layouts.ts`). Layout kajian, kas, ZISWAF, donatur, dan
hari besar mengikuti struktur dan ukuran prototipe; layout lain dirancang dengan bahasa visual yang sama (`Arch`, `Frame`,
medalion, kartu krem, ubin emas aktif).

| Slide | Layout (bawaan pertama) |
|---|---|
| Beranda | **Foto masjid** (bagian 20.4). **Jam besar**: tanpa foto; nama masjid 72px di tengah atas, garis emas, chip status, tanggal Masehi • Hijriah 36px, jam 300px emas, lalu tujuh bingkai sholat sebaris. **Mihrab**: foto masjid di lengkung 700×910 bertepi emas di kiri; di kanan nama masjid, chip, jam 132px, dan tujuh bingkai sholat 452×100 dalam dua kolom (Isya di tengah). |
| Live TV & kamera | **Bingkai** (bagian 20.8). **Lebar penuh**: video 16:9 selebar panel (1364) tanpa judul. **Mihrab**: bingkai 1180×814 dipotong bentuk lengkung (`clip-path`) bertepi emas 12px, judul emas di puncak lengkung, video di bawahnya mulai y=150. Berlaku juga untuk siaran kamera masjid. |
| Poster | **Bingkai** (bagian 20.8). **Layar penuh**: poster memenuhi panel dengan tepi emas 12px; keterangan dan belah ketupat di pita gelap bawah. **Poster + keterangan**: kartu bertepi gradien emas seperti kajian Poster; poster di kiri, di kanan "Poster n dari m", keterangan 50px, dan poster berikutnya (gambar kecil + keterangan). |
| Jadwal kajian | **Undangan** (bagian 20.8). **Mihrab**: `Arch` 1180×812 (lengkung 230) dengan medalion علم/قرآن/ذكر menurut judul, label jenis, judul 58px, "Bersama" + pemateri emas 40px, lalu baris fakta tanggal (dengan pil sisa hari), waktu, tempat. **Poster**: kartu bertepi gradien emas 26px, radius 46, kolom 1.5fr/1fr: banner kajian (atau poster otomatis: jenis, judul kapital 54px, pemateri, ikon kalender dan masjid) dan daftar rincian 34px. **Agenda**: hingga empat kajian terdekat dalam satu slide (`.kg-row`). Layout selain agenda menampilkan tiga kajian, satu per halaman. |
| Petugas Jum'at | **Undangan** (bagian 20.8). **Mihrab**: seperti kajian Mihrab dengan medalion جمعة, tema khutbah sebagai judul, khatib emas, dan fakta tanggal, imam, muazin. **Agenda**: hingga empat Jum'at (`.kg-row`), judul "Khatib: …", imam dan muazin di bawahnya. |
| Jadwal kajian | **Undangan** (bagian 20.8). **Mihrab**: `Arch` 1180×812 (lengkung 230) dengan medalion علم/قرآن/ذكر menurut judul, label jenis, judul 58px, "Bersama" + pemateri emas 40px, lalu baris fakta tanggal (dengan pil sisa hari), waktu, tempat. **Poster**: kartu bertepi gradien emas 26px, radius 46, kolom 1.5fr/1fr: banner kajian (atau poster otomatis: jenis, judul kapital 54px, pemateri, ikon kalender dan masjid) dan daftar rincian 34px. **Agenda**: hingga empat kajian terdekat dalam satu slide (`.kg-row`). Layout selain agenda menampilkan tiga kajian, satu per halaman. |
| Laporan kas | **Ringkasan** (bagian 20.8). **Arus kas**: ubin Pemasukan − Pengeluaran = Surplus/Defisit (ubin hasil emas tua), dua kolom rincian dengan rel hijau/bata, pita emas berisi jumlah donatur bulan ini dan saldo. **Mihrab**: tiga lengkung 330×420 / 450×480 / 330×420 (دخل pemasukan, الرصيد saldo, نفقة pengeluaran), di bawahnya ubin selisih bulan ini dan jumlah donatur. **Papan laporan**: lembar krem berbingkai ganda, dua kolom buku kas dengan garis titik dan jumlah bergaris ganda, pita emas selisih bulan ini dan saldo. Data panel tidak memisahkan kas dan bank, jadi lengkung dan pita prototipe "Kas/Bank" diganti pemasukan/pengeluaran dan selisih. |
| ZISWAF | **Ringkasan** (bagian 20.8). **Mihrab**: empat lengkung 326×540 dengan medalion 168px, nama, dan nominal. **Proporsi**: batang 1180×128 terurut terbesar, rel emas tumbuh 0.9s, persentase; subjudul memuat total. **Diagram**: donat 520px (`#c09a5b`, `#1f6b5c`, `#24508f`, `#8e3b46`, `#6b8e4e`) dengan المجموع dan total di tengah, keterangan 700px. |
| Donatur | **Daftar** (8 per halaman). **Ringkasan** (6): banner total donasi 1180×188 dengan doa Arab, kartu 578×140. **Mihrab** (4): lengkung 326×540 dengan medalion huruf awal 150px. **Prasasti** (8): `Frame` 1364×718 berisi جَزَاكُمُ اللهُ خَيْرًا, "Jazakumullahu khairan", dan dua kolom nama. Halaman dibagi seimbang (8 donatur dengan batas 6 menjadi 4 + 4). |
| Pengurus | **Heksagon** (bagian 20.8, 4 per halaman). **Kartu**: kartu krem 610×138 dua kolom (8 per halaman) dengan foto bulat bertepi emas atau inisial, nama, gelar, dan jabatan emas. **Bagan**: pengurus pertama di urutan dalam `Frame` aktif 900×150, garis emas ke kartu 290×196 di bawahnya (hingga 8, empat per baris); pengurus pertama tampil di setiap halaman. |
| Ramadhan & hari raya | **Sorotan** (bagian 20.8). **Mihrab**: `Arch` dengan medalion رمضان, "Hari ke-n", imsak dan berbuka 110px, sisa waktu berbuka, dan fakta tarawih, penceramah, sholat Ied. **Jadwal**: tiga `Frame` 420×340 (imsak, berbuka aktif, tarawih) dengan medalion إمساك/إفطار/تراويح, sisa waktu berbuka, dan pita sholat Ied. Kedua layout dipakai selama ada hari puasa; di luar itu tampil Sorotan. |
| Ayat / hadits | **Mihrab** (bagian 20.8). **Bingkai**: `Frame` 1300×780 dengan medalion آية/حديث, teks Arab, garis hias, terjemahan, dan sumber. **Mushaf**: dua halaman krem dalam sampul emas 1320×780, terjemahan dan sumber di halaman kiri, teks Arab 60/50/42px di halaman kanan. |
| QRIS donasi | **Undangan** (bagian 20.8). **Fokus QR**: judul, catatan, kotak QR putih 500px, lalu pita emas berisi bank, nomor rekening 44px, dan atas nama. **Mihrab**: `Arch` dengan medalion صدقة, kotak QR 380px, catatan, dan fakta rekening. Tanpa nomor rekening, kedua layout menampilkan tiga langkah membayar sebaris. |
| Pengumuman | **Sorotan** (bagian 20.8). **Daftar**: hingga lima kartu krem bernomor bulat emas (huruf lebih besar bila tiga atau kurang). **Papan**: satu pengumuman per halaman di papan krem 1300×780; judul emas 60px, isi 58/48/40px menurut panjang, belah ketupat penanda halaman. Durasi modul dikalikan jumlah pengumuman. |
| Hari besar Islam | **Sorotan** (bagian 20.8). **Daftar**: lima baris, yang terdekat emas tua, kotak tanggal, nama + nama Arab, tanggal Masehi • Hijriah, pil sisa hari. **Linimasa**: garis emas mendatar, lima kartu bergantian atas/bawah, simpul medalion untuk yang terdekat. **Mihrab**: empat lengkung 300×640, medalion berisi tanggal Hijriah dalam angka Arab. |

Kartu pilihan di panel memakai `.opt` (bagian 13) dengan sketsa SVG 160×90 per layout (`layoutThumbs.ts`), empat kolom
untuk semua jenis slide agar ukuran sketsa sama (dua kolom di ≤640px). Pilihan langsung tercentang (optimistis), disimpan berurutan per jenis slide, dan dimuat ulang dari
server bila gagal. Pratinjau di samping menahan slide yang dipilih lewat `?preview=1&modul=…` (TV tidak terpengaruh).
Di bawah 1280px kolom pratinjau berada jauh di atas daftar slide, jadi pratinjau tampil di dalam kartu slide yang dipilih
(di bawah kepala kartu) dan digulir ke layar bila perlu setelah **Pratinjau** atau pilihan layout ditekan; kartu atas berganti
judul menjadi "Layar TV" dan hanya berisi pilihan TV dan tombol salin. Satu pratinjau saja yang dimuat pada satu waktu;
slide tanpa data menampilkan "Belum ada data untuk slide ini". Tombol **Pakai layout ini di semua TV** menyalin semua
pilihan ke layar lain. Mode demo menerima `?layout=kajian:mihrab,kas:arus`.

### 20.10 Layar sholat

- **Adzan**: latar `--bg` + motif + cahaya radial, garis emas atas/bawah (y=44 dari tepi, kiri/kanan 175). Jam adzan 150px emas
  dan `Frame` aktif 900×240 bertuliskan "Adzan Maghrib" 120px putih.
- **Doa setelah adzan**: `Frame` 760×150 "Doa Setelah Adzan" 64px, doa Arab 64px Amiri (`line-height 1.9`),
  terjemahan 30px, dan jam iqamah.
- **Iqamah**: `Frame` 900×200 "Menuju Iqamah …", hitung mundur 260px emas; sepuluh detik terakhir berubah merah
  `#dc4a3d → #9b1c1c` dan berdenyut.
- **Sholat/khutbah berlangsung** (`.overlay--dark`): latar radial `#13213d → #070c17`, motif emas 7%, bar atas berisi nama masjid
  36px `#b8924f` dan jam 44px `#94a3b8`, garis atas di y=112, `ArchOutline` 1300×820, nama sholat Arab 84px `#e2c58f`,
  judul 76px, hadits shaf (atau hadits diam saat khutbah) 50px, dan dua chip bergaris emas.
  Hari Jum'at, layar gelap ini tampil dua kali berurutan sesuai halaman Khutbah Jum'at: bagian khutbah ("خطبة الجمعة",
  "Khutbah Jum'at Sedang Berlangsung", hadits diam, chip "Diam dan dengarkan khutbah"), lalu bagian sholat ("صلاة الجمعة",
  "Sholat Jum'at Sedang Berlangsung", hadits shaf, chip shaf). Pilihan tampilan khutbah hanya mengganti bagian khutbah:
  **Teks sendiri** memakai layar gelap yang sama tetapi hanya berisi judul pengurus (`FitText` 76px) dan pesan
  `.sholat__pesan` 36px `#d5deea` di bawah `OrnamentRule`, tanpa nama Arab, hadits, dan chip; **Satu slide pilihan** dan
  **Tampilan biasa** tidak memakai overlay, melainkan tata letak konten biasa dengan jam, jadwal, dan ticker (Live Ka'bah
  dibisukan).

### 20.11 Pengumuman darurat

Menggantikan panel konten di tata letak modul (jam, jadwal, dan ticker tetap terlihat): kartu krem dengan ikon segitiga
dalam lingkaran bata 76px, label "Pengumuman Penting" 40px `--neg`, dan teks 60px (maksimal enam baris).
Di Remote, tombol yang langsung mengubah layar yang sedang tayang (Tampilkan pengumuman darurat, Mulai adzan, Muat ulang)
membuka `useConfirm` lebih dulu; dialog darurat mengutip teks pesannya.

### 20.12 Motion

- Panel konten dan beranda masuk `fade-in` 0.7s (naik 12px). Pergantian halaman dalam modul memakai 0.6s.
- Rel persentase ZISWAF, batang proporsi, dan rel rincian arus kas tumbuh 0.9s `cubic-bezier(0.23, 1, 0.32, 1)`.
- Ticker bergeser linear tanpa jeda (dua salinan, geser -50%).
- `prefers-reduced-motion: reduce` mematikan semua animasi di atas.

### 20.13 Implementasi

| Bagian | File |
|---|---|
| CSS | `src/app/tv.css` (diimpor oleh `DisplayApp`) |
| Huruf | `src/components/display/fonts.ts` |
| Kanvas dan tema | `Stage.tsx` |
| Beranda, kop, sidebar, jam, bingkai sholat | `Chrome.tsx` |
| Ornamen (`Pattern`, `Frame`, `Arch`, `ArchOutline`, `Medallion`, `FitText`, `KgFact`, `SisaPill`) | `ornaments.tsx` |
| Rotasi playlist | `MainPanel.tsx` (`usePlaylist`, `ModuleView`) |
| Modul | `Modules.tsx`, `KasPanel.tsx`, `DonaturPanel.tsx`, `HariBesarPanel.tsx`, `PengurusPanel.tsx`, `RamadhanPanel.tsx`, `CameraPanel.tsx` |
| Pilihan layout per slide | `src/lib/layouts.ts`, panel: `src/app/admin/(panel)/layout-slide/page.tsx`, `LayoutOptions.tsx`, `layoutThumbs.ts` |
| Layar sholat dan darurat | `PrayerOverlay.tsx` |
| Ticker | `Ticker.tsx` |

### 20.14 Checklist kemiripan

- [ ] El Messiri, Reem Kufi, dan Amiri termuat (jam dan nama masjid berbentuk Reem Kufi).
- [ ] Motif kisi bintang samar di seluruh latar; garis emas berujung titik di bawah kop.
- [ ] Bingkai sholat bertaji berisi nama dan jam; waktu berikutnya emas tua tanpa hitung mundur.
- [ ] Ticker biru berbingkai emas 7px dengan sudut atas membulat.
- [ ] Banner saldo/ZISWAF memakai `Frame` aktif dan medalion Arab.
- [ ] Semua layout slide (bagian 20.9) muat di panel 1364×822 (beranda di 1920×1080) tanpa terpotong, juga di tema Malam.
- [ ] Layar sholat berlangsung gelap dengan lengkung mihrab.
- [ ] Bandingkan di 1920×1080 dengan prototipe, termasuk `?tema=malam`.
