# Panduan desain

Layar TV masjid (`/display`, 1920×1080, dibaca dari jauh) dan panel pengurus responsif (`/admin`, dari HP sampai laptop) memakai satu bahasa visual: **navy, krem, dan emas dengan ornamen Islami** dari prototipe [panel-tv-masjid.vercel.app](https://panel-tv-masjid.vercel.app/). Spesifikasi lengkapnya ada di [design-new.md](design-new.md); dokumen ini merangkum aturan yang paling sering dipakai.

## Prinsip

1. **Emas untuk yang terpenting.** Isi emas tua (`#a87d3f → #5a3f18`) hanya untuk satu hal per area: waktu sholat berikutnya, banner saldo/ZISWAF, hari besar terdekat, tanggal kajian, tombol utama atau menu aktif di panel.
2. **Ornamen punya bentuk tetap.** Bingkai bertaji (`Frame`), lengkung mihrab (`Arch`), medalion bintang delapan dengan kata Arab, garis emas berujung titik, dan motif kisi bintang samar. Jangan menambah bentuk hiasan baru.
3. **Krem = wadah, putih = bisa diedit (panel), navy = kanvas/pita.** Di TV, kartu krem bergradien halus berbingkai pasir `#d9bd84`.
4. **Hijau dan bata hanya untuk uang masuk/keluar dan status.** Selalu sertakan tanda +/−, panah, atau teks.
5. **Tulis informasi sekali.** Hindari label pengantar ganda, lencana untuk metadata biasa, dan kartu di dalam kartu.

## Layar TV

- Kanvas didesain 1920×1080 dan mengisi layar penuh di rasio apa pun (16:10, 4:3, ultrawide) tanpa huruf melar; CSS di `src/app/tv.css`, dibatasi di bawah `.tv`. Tata letak, ukuran, dan semua modul ada di [design-new.md bagian 20](design-new.md#20-layar-tv).
- Dua tata letak: **Beranda** (foto masjid, jam besar, tujuh waktu sholat sebaris) dan **modul** (kop berisi nama masjid tanpa logo, jam serta enam waktu sholat di kiri, konten di kanan). Ticker biru berbingkai emas selalu di bawah.
- Empat tema (Klasik, Zamrud, Malam, Marun) lewat `data-tema`; `bawaan` di database sama dengan Klasik. Emas tidak berubah antar tema.
- Setiap jenis slide (termasuk beranda) punya tiga atau empat layout yang dipilih per TV (`display.layouts`, daftar di `lib/layouts.ts`, spesifikasi di design-new.md bagian 20.9). Komponen modul membaca layout dari `state.display.layouts`; layout baru perlu sketsa di `components/admin/layoutThumbs.ts`.
- Huruf: El Messiri (teks), Reem Kufi (judul, jam, angka), Amiri (Arab), dimuat di `components/display/fonts.ts`. Angka memakai `tabular-nums`.
- Layar adzan, doa, dan iqamah terang dengan bingkai emas besar; saat sholat atau khutbah berlangsung layar gelap dan tenang dengan lengkung mihrab.

## Hierarki visual

- Halaman publik (portal `/`, simulasi `/demo`) dan login mengikuti bahasa visual panel dengan kepala bersama `PortalHeader`. Portal berisi satu kartu krem: foto masjid dari `public/masjid/slide` dengan nama dan alamat di atas lapisan navy, lalu pilihan TV 1–3 sebagai kotak putih.
- Logo masjid asli (`settings.mosque.logo`, atau `/masjid/logo.png`) tampil dalam kotak putih lewat `MosqueLogo` di sidebar panel, login, dan portal. Layar TV tidak menampilkan logo.

## Panel pengurus

Panel `/admin` (termasuk login, portal, dan simulasi) memakai bahasa visual sendiri: **kanvas navy, kartu krem datar, aksen emas**. Spesifikasi lengkap ada di [design-new.md](design-new.md). Kelas komponennya (`.card`, `.btn`, `.input`, `.switch`, `.stat`, `.banner`, `.drawer`, dll.) ada di `src/app/admin.css` di bawah kelas akar `.adm`, sehingga tidak menyentuh layar TV. Komponen React-nya ada di `components/admin/ui.tsx`; nama kelas tombol untuk `<Link>` di komponen server ada di `components/admin/classes.ts`.

- Gradien emas hanya untuk satu hal terpenting per area: tombol utama, menu aktif, pilihan terpilih, dan satu angka utama (stat gelap atau banner saldo).
- Putih berarti bisa diedit, krem berarti wadah, navy berarti kanvas. Teks yang langsung di atas navy hanya putih, `on-navy`, atau `gold-light`.
- Hijau (`positive`) dan merah (`negative`) hanya untuk uang masuk/keluar, status terhubung/terputus, serta hapus/error. Selalu sertakan tanda +/−, ikon panah, atau teks.
- Huruf: El Messiri untuk teks dan Reem Kufi untuk judul serta angka (`components/admin/fonts.ts`, hanya dimuat di panel). Amiri untuk teks Arab.
- Rancang mulai dari HP (360 px). Sampai 1024 px, bilah samping menjadi header tipis dan menu ada di navigasi bawah (`AdminNav`: empat tab utama dan sheet "Lainnya"). Di atas 1024 px, bilah samping krem 288 px (`AdminSidebar`, isi dari `components/admin/menu.ts`) berisi brand, jam masjid, dan menu.
- Halaman yang menyimpan banyak pengaturan sekaligus (Jadwal sholat) memakai save bar navy di bawah (`.savebar`) yang muncul saat ada perubahan, dengan Batalkan dan Simpan perubahan.
- Form tambah/ubah tampil sebagai drawer di kanan (`Sheet`), dengan tombol Batal dan Simpan di kakinya. Hapus tidak memakai dialog konfirmasi: `CrudPage` menyembunyikan baris dan menampilkan toast "Urungkan" 6 detik (`components/admin/pendingDelete.ts`); DELETE baru dikirim setelah toast hilang. Konfirmasi lain (mengambil alih siaran kamera, membuat kunci layar baru) memakai `useConfirm` dari `components/admin/ui.tsx`, bukan `window.confirm`.
- Tema aplikasi (Navy, Zamrud, Malam, Marun) hanya mengganti warna kanvas lewat variabel di akar `.adm` (`PanelRoot`, `lib/panel-theme.ts`, design-new.md bagian 2.4). Komponen panel memakai token `--navy*`/`--on-navy` (atau kelas Tailwind `bg-navy-*`, `text-on-navy`), bukan warna navy literal.
- Pilihan bergambar (tema layar, tema aplikasi, layout slide) memakai kartu `.opt` di dalam `fieldset` (`ThemeOptions`, `LayoutOptions`), bukan dropdown. Pratinjau teks berjalan di halaman Pengumuman (`TickerPreview`) memakai `lib/ticker.ts` yang sama dengan layar TV. Grafik arus kas selalu punya legenda teks dan tiap batang punya teks untuk pembaca layar.
- Target sentuh minimal 44 px. Panel juga dipakai dengan mouse, jadi tulis "Pilih", bukan "Ketuk".

## Saat menambah UI

- Pilih warna dari token di design-new.md (bagian 2 untuk panel, 20.2 untuk TV); jangan menambah warna baru tanpa peran yang jelas.
- Teks biasa ≥ 4,5:1 terhadap latarnya, teks besar ≥ 3:1. Warna tidak boleh menjadi satu-satunya penanda
  (sertakan tanda +/−, ikon, atau label).
- Kolom isian selalu punya label yang terlihat, bukan hanya placeholder.
- Gerak tetap halus dan menghormati `prefers-reduced-motion` (sudah diatur di `admin.css` dan `tv.css`).
