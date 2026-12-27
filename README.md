# Layar Informasi Masjid

Empat layar TV (`/display/1` sampai `/display/4`) dan panel pengurus `/admin` untuk Masjid Subulussalam Al-Khoory. Tiap layar bisa menampilkan urutan modul yang berbeda, dan satu perangkat berkamera bisa menyiarkan video langsung ke TV menggantikan Live TV untuk sementara. Panel pengurus berupa dasbor masjid yang menyesuaikan layar HP, tablet, maupun laptop; perubahan sampai ke TV melalui SSE.

Demo publik berdata contoh: <https://subulussalam-al-khoory.vercel.app>. Demo berjalan dengan `DEMO_MODE=1` tanpa database, sehingga panel pengurus tidak tersedia di sana.

## Pengembangan lokal

Gunakan Node.js 24 dan PostgreSQL. Salin `.env.example` menjadi `.env`, buat database PostgreSQL, lalu isi `DATABASE_URL` dan `ADMIN_INITIAL_PIN` dengan nilai sendiri. `ADMIN_INITIAL_PIN` menjadi password awal akun `admin` (serta akun lain dari [data awal](#data-awal-masjid)) dan hanya digunakan ketika database pertama kali diinisialisasi; mengganti variabel sesudah itu tidak mengubah password yang sudah tersimpan.

Bila database dipakai bersama proyek lain, buat schema sendiri (misalnya `CREATE SCHEMA masjid_display;`) lalu tambahkan `?options=-c%20search_path%3Dmasjid_display` di akhir `DATABASE_URL`. Tabel aplikasi akan dibuat di schema tersebut.

```sh
npm ci
npm run dev
```

Buka `http://localhost:3000/display` untuk TV 1 (`/display/2`, `/display/3`, dan `/display/4` untuk TV lain) dan `http://localhost:3000/admin` untuk panel pengurus (beranda dasbor; Remote TV di `/admin/remote`). Jalankan `npm test`, `npm run lint`, dan `npm run build` untuk pemeriksaan lokal.

## Data awal masjid

Data uji coba masjid disimpan di `db/data-awal.json` dan ikut ter-push bersama kode. Saat aplikasi pertama kali terhubung ke database yang masih kosong (belum ada pengaturan maupun pengguna), seluruh isinya dimasukkan dalam satu transaksi. Database yang sudah berisi tidak pernah ditimpa, sehingga perubahan pengurus di server tetap aman saat aplikasi diperbarui.

- **Yang ikut**: pengaturan, akun pengguna beserta perannya, slide, pengurus, pengumuman, ayat, kategori dan transaksi kas, pembicara, kajian, petugas Jum'at, tarawih, Ied, nama dan pengaturan tiap TV beserta urutan tampilannya, riwayat aktivitas, serta cache jadwal sholat.
- **Yang tidak ikut**: sesi login, hash password, dan kunci layar TV, karena repositori ini publik. Server membuat kunci layar baru, jadi ambil tautan layar dari menu Tampilan. Semua akun dari data awal, termasuk akun uji `bendahara`, `konten`, dan `operator`, memakai `ADMIN_INITIAL_PIN` server sebagai password awal. Ganti password akun-akun itu dari menu Pengguna, atau nonaktifkan akun uji yang tidak dipakai.
- **Memperbarui**: setelah mengubah data di database lokal, jalankan `npm run data:export` (memakai `DATABASE_URL` dari `.env`), lalu commit dan push `db/data-awal.json`. Database yang masih kosong mengambilnya otomatis; server yang sudah berjalan hanya menerimanya lewat langkah berikut.
- **Server yang sudah berisi**: setelah `git pull` dan `docker compose up -d --build --wait`, jalankan `docker compose run --rm --build tools npm run data:import` untuk melihat jumlah baris yang akan ditambahkan, lalu `docker compose run --rm tools npm run data:import -- --simpan` untuk menyimpannya. Ambil [cadangan](#cadangan) lebih dulu. Perintah ini hanya menambah baris yang belum ada dan tidak mengubah atau menghapus data server. Akun baru memakai `ADMIN_INITIAL_PIN` server dan TV baru mendapat kunci baru. Akun dicocokkan dari nama pengguna, pengaturan dari kuncinya, urutan tampilan dari TV dan modulnya, jadwal sholat dari tanggalnya, dan data lain dari isinya tanpa melihat urutan atau status aktif. Data yang isinya sudah diubah di server dianggap berbeda dan versi laptop ikut ditambahkan, jadi periksa pratinjaunya. Untuk database lokal, gunakan `npm run data:import`.

Isi awalnya diambil dari portal maslam.id masjid ini (28 November 2026). Gambarnya disimpan di `public/masjid/` dan ikut ter-deploy bersama aplikasi.

- **Pengaturan**: nama, alamat, koordinat, logo, dan QRIS (a.n. BE Masjid Subulussalam) menjadi nilai bawaan sampai pengurus menyimpan perubahan di Pengaturan.
- **Konten**: empat slide, dua pengurus, serta pengumuman kultum rutin dan media sosial masjid di teks berjalan. Database lama yang dibuat sebelum ada `db/data-awal.json` juga mendapat konten ini sekali, hanya bila tabelnya masih kosong, dan tidak dibuat lagi setelah dihapus. Poster khatib Jum'at 24 Juli 2026 disimpan sebagai slide nonaktif karena tanggalnya sudah lewat.
- Nomor telepon, email, kategori fasilitas, satuan, dan jatuh tempo dari portal tidak dipakai karena aplikasi ini tidak memiliki fiturnya.

## Simulasi tanpa database

Untuk pengembangan atau preview Vercel, atur `DEMO_MODE=1` di `.env.local` atau di environment variables project Vercel, lalu jalankan/deploy aplikasi dan buka `/demo`. Tidak perlu mengatur `DATABASE_URL` atau password admin untuk simulasi ini.

Pilih panel dan kondisi layar pada halaman tersebut untuk melihat contoh beranda (foto masjid dan jadwal sholat), kegiatan hari ini dan penceramah, petugas Jumat, poster, kas, donatur dan ZISWAF, ayat, donasi, hari besar Islam, pengurus masjid, Ramadhan dan sholat Ied, pengumuman, azan, doa setelah azan, iqamah, sholat, serta pengumuman darurat. Di luar bulan Ramadhan, panel Ramadhan disimulasikan pada hari ke-12 Ramadhan berikutnya pukul 15.00 WITA. API contoh tersedia di `/api/display/state?demo=1`, dan menerima pilihan `module` serta `phase` seperti yang digunakan halaman simulasi.

Semua data hanya contoh; QRIS tidak bisa dipindai, cuaca bukan data aktual, dan jadwal sholat hanya perkiraan. Panel Live TV memutar siaran YouTube asli. Simulasi hanya pratinjau: panel admin, upload, dan realtime antarperangkat tetap memerlukan layanan operasional dan tidak disimulasikan. `/admin` dan `/display` biasa tetap memerlukan database; simulasi tidak menulis ke sana. Jangan mengaktifkan `DEMO_MODE` pada deployment operasional.

Pemilih **Tema layar** di `/demo` juga berlaku untuk tautan layar penuh. Contoh: `/display?demo=1&module=kas&tema=marun` membuka simulasi laporan kas dalam tema Marun tanpa mengubah TV mana pun.

## Deploy VPS

Siapkan domain yang mengarah ke VPS, Docker Compose, Nginx, Certbot dan akses ke port 80/443. Jalankan **satu replika aplikasi**: realtime, status TV, dan siaran kamera saat ini disimpan dalam memori proses dan tidak mendukung beberapa replika.

1. Salin `.env.example` ke `.env`. Isi `POSTGRES_PASSWORD` dengan password acak alfanumerik panjang dan `ADMIN_INITIAL_PIN` dengan password awal yang kuat untuk akun `admin` dan akun lain dari data awal. Jangan membagikan atau mengunggah `.env`. `DATABASE_URL` lokal tidak dipakai oleh Compose.
2. Jalankan `docker compose up -d --build`. PostgreSQL hanya dapat diakses dalam jaringan Docker; aplikasi terikat ke `127.0.0.1:3000`. Pada akses pertama, database yang masih kosong otomatis diisi dari `db/data-awal.json`.
3. Salin `deploy/nginx.conf` ke konfigurasi situs Nginx pada host, ganti `masjid.example.com` dengan domain sebenarnya, aktifkan situs, lalu jalankan `sudo nginx -t` dan muat ulang Nginx.
4. Pasang sertifikat menggunakan `sudo certbot --nginx --redirect -d DOMAIN`, lalu pastikan pembaruan otomatis Certbot aktif. Jangan gunakan panel admin melalui HTTP publik.
5. Buka `https://DOMAIN/admin` di HP atau laptop, lalu buka **tautan layar** dari menu Tampilan (misalnya `https://DOMAIN/display/2?kunci=…`) di browser TV landscape. Tekan **OK** pada remote TV (atau Enter) untuk masuk layar penuh; tombol Kembali/Esc keluar lagi. Bisa juga memakai F11 atau mode kiosk; tampilan mengisi seluruh layar di rasio 16:9, 16:10, 4:3, maupun ultrawide; perangkat TV dan VPS membutuhkan internet untuk pembaruan dan YouTube. Agar suara Live TV langsung menyala tanpa perlu mengetuk layar, jalankan Chrome dengan opsi autoplay, misalnya `chrome --kiosk --autoplay-policy=no-user-gesture-required "https://DOMAIN/display/1?kunci=…"`.

Perubahan pada `POSTGRES_PASSWORD` setelah volume database dibuat tidak otomatis mengganti password di PostgreSQL. Jangan hapus volume database atau upload saat memperbarui aplikasi.

### HTTPS di jaringan lokal (tanpa IP publik)

Gunakan opsi ini jika server di belakang NAT dan TV/HP dapat menjangkau IP LAN-nya. Tetapkan IP tetap atau reservasi DHCP. Contoh untuk IP `192.168.10.5`: tambahkan ke `.env` (selain kedua password di atas, izin file `600`):

```dotenv
COMPOSE_FILE=compose.yaml:compose.lan.yaml
LAN_IP=192.168.10.5
LAN_DOMAIN=masjid.192-168-10-5.sslip.io
```

Nama `sslip.io` hanya menyediakan DNS, bukan tunnel. Jika DNS kampus memblokir jawaban IP privat, buat record A di DNS LAN untuk nama yang sama. Pastikan TCP 443 pada IP itu bebas. Jalankan `docker compose up -d --build --wait`. Caddy melayani HTTPS pada IP LAN, memperbarui sertifikat otomatis, dan menyimpan CA khusus proyek di volume `lan_tls`. Nginx yang sudah ada tetap mengelola port 80. Untuk mengalihkan HTTP ke HTTPS, pasang `deploy/nginx-lan-redirect.conf` sebagai **situs baru**, ganti `masjid.example.com` dengan nilai `LAN_DOMAIN`, lalu jalankan `sudo nginx -t && sudo systemctl reload nginx`.

Salin **hanya sertifikat publik** CA dari server melalui SSH atau media tepercaya:

```sh
install -d -m 700 data/tls
docker compose cp tls:/data/caddy/pki/authorities/local/root.crt data/tls/masjid-lan-ca.crt
openssl x509 -in data/tls/masjid-lan-ca.crt -noout -sha256 -fingerprint
curl --cacert data/tls/masjid-lan-ca.crt https://masjid.192-168-10-5.sslip.io/admin/login -o /dev/null --fail
```

Cocokkan sidik jari lalu pasang CA sebagai tepercaya **hanya di perangkat masjid**. Buka `https://LAN_DOMAIN/admin` untuk pengurus atau `https://LAN_DOMAIN/display/1` untuk TV. Jangan lewati peringatan sertifikat atau mengaktifkan `INSECURE_COOKIE`. Simpan cadangan `.env` dan volume `lan_tls` secara privat, terpisah dari sertifikat publik; kehilangan volume itu mengharuskan pemasangan ulang CA pada tiap perangkat.

**Jika nanti perlu akses internet:** siapkan domain dan rute khusus di gateway publik. Bila TLS berakhir di gateway kampus, pasang sertifikat publik di sana, teruskan permintaan dengan `Host` domain publik ke virtual host Nginx khusus pada server ini, dan izinkan akses ke virtual host itu hanya dari gateway tepercaya. Nonaktifkan buffering untuk SSE di kedua proxy. Jika 80/443 justru diteruskan langsung ke server, ikuti langkah **Deploy VPS** dan bebaskan 443 dari Caddy sebelum mengaktifkan HTTPS Nginx pada IP yang sama. Tidak perlu membuka port aplikasi 3000 atau PostgreSQL 5432 ke internet.

## Layar TV 1 sampai 4

Aplikasi melayani empat layar: `/display/1`, `/display/2`, `/display/3`, dan `/display/4` (`/display` sama dengan TV 1). Di menu **Tampilan**, pilih TV di bagian atas, lalu atur untuk layar itu:

- **Urutan tampilan**: modul yang tampil, urutannya, durasi, dan sematan. Saat aplikasi lama diperbarui, urutan yang sudah ada menjadi milik TV 1 dan disalin ke TV lain. Begitu pula TV 4 di server yang sebelumnya hanya punya TV 1–3: TV 4 dibuat otomatis dengan salinan urutan TV 1, sedangkan nama, tema, layout slide, dan kuncinya memakai bawaan dan diatur sendiri. Modul **Beranda** menampilkan foto masjid, jam besar, dan tujuh waktu sholat sebaris; modul lain tampil di samping jam dan jadwal sholat. Modul baru seperti Beranda ditambahkan ke urutan yang sudah ada dan bisa dinonaktifkan atau dipindah.
- **Nama layar**, misalnya "Ruang utama" atau "Selasar", agar mudah dikenali di Remote.
- **Layout slide** (menu Layar TV › Layout slide, untuk admin, Konten, dan Operator TV): tata letak setiap jenis slide sebagai kartu bergambar (pilihan pertama adalah bawaan).
  - **Beranda**: Foto masjid, Jam besar, atau Mihrab (foto dalam lengkung, jam di kanan).
  - **Live TV & kamera**: Bingkai, Lebar penuh, atau Mihrab. Berlaku juga untuk siaran kamera masjid.
  - **Poster**: Bingkai, Layar penuh, atau Poster + keterangan.
  - **Jadwal kajian**: Undangan, Mihrab, Poster, atau Agenda (hingga empat kajian dalam satu slide; layout lain menampilkan tiga kajian terdekat, satu per slide).
  - **Petugas Jum'at**: Undangan, Mihrab, atau Agenda (hingga empat Jum'at).
  - **Laporan kas**: Ringkasan, Arus kas, Mihrab, atau Papan laporan.
  - **Ayat / hadits**: Mihrab, Bingkai, atau Mushaf.
  - **QRIS donasi**: Undangan, Fokus QR, atau Mihrab.
  - **Pengumuman**: Sorotan, Daftar (hingga lima), atau Papan (satu pengumuman per giliran durasi).
  - **Hari besar Islam**: Sorotan, Daftar, Linimasa, atau Mihrab.
  - **ZISWAF**: Ringkasan, Mihrab, Proporsi, atau Diagram. **Donatur**: Daftar, Ringkasan, Mihrab, atau Prasasti (paling banyak dua halaman donatur per putaran).
  - **Pengurus**: Heksagon (4 per halaman), Kartu (8 per halaman), atau Bagan (pengurus pertama di atas).
  - **Ramadhan & hari raya**: Sorotan, Mihrab, atau Jadwal; Mihrab dan Jadwal dipakai selama ada hari puasa.

  Pilihan disimpan per TV dan langsung berlaku; pratinjau di samping menahan slide yang dipilih tanpa mengubah TV (di HP dan tablet pratinjau muncul di kartu slide yang dipilih, tepat di bawah tombol **Pratinjau**), dan **Pakai layout ini di semua TV** menyalin semua pilihan ke layar lain. Urutan tampilan menunjukkan layout yang sedang dipakai tiap modul.
- **Tema layar** (kartu bergambar): **Klasik** (putih, emas, dan pita biru), **Zamrud** (hijau muda dan zamrud), **Malam** (biru gelap dan emas), atau **Marun** (krem dan merah marun). **Bawaan (Klasik)** sama dengan Klasik. Pilihan disimpan per TV dan langsung terlihat di pratinjau serta layar terkait. Tampilan layar mengikuti [design-new.md](design-new.md#20-layar-tv).
- **Siaran kamera masjid**: *Gantikan Live TV* (bawaan, kamera tampil pada giliran Live TV), *Tampilkan terus selama siaran*, atau *Jangan tampilkan kamera*.
- **Suara video** untuk Live TV dan siaran kamera. Matikan pada TV yang berdekatan agar suara tidak dobel.

Konten, pengaturan masjid, jadwal dan mode sholat, serta pengumuman darurat berlaku sama untuk semua layar. Di Remote, pilih **Semua** atau satu TV sebagai layar tujuan sebelum memakai **Tampilkan sekarang** atau **Muat ulang**. Daftar di bawahnya menunjukkan jumlah perangkat yang sedang membuka tiap TV.

Buka **tautan layar** dari menu Tampilan sekali di browser tiap TV. Kunci (`?kunci=…`) di tautan itu tersimpan di TV dan diperlukan untuk menerima siaran kamera; layar tanpa kunci tetap tampil, tetapi tidak menampilkan kamera. Tekan **Kunci baru** bila tautan tersebar ke perangkat yang tidak semestinya, lalu buka tautan baru di TV tersebut.

### Saat internet atau server putus

Layar TV tetap berjalan tanpa koneksi ke server:

- Data terakhir (jadwal, konten, pengaturan) disimpan di browser TV. Jam terus berdetak, jadwal sholat beserta adzan, doa, iqamah, dan layar sholat tetap berjalan, dan setelah tengah malam jadwal hari baru dihitung lokal di TV (ditandai **jadwal perkiraan**). Tanggal Hijriah dan konten lain tetap tampil dari data terakhir. Layar menampilkan chip **Mode offline**, cuaca disembunyikan, dan giliran Live TV dilewati (juga bila sedang ditahan lewat Remote) karena YouTube butuh internet. Giliran Live TV juga dilewati 5 menit setiap kali YouTube gagal dimuat walau server masih terjangkau, misalnya server di LAN masjid tetapi internet putus.
- Service worker (`public/sw.js`, hanya untuk halaman `/display` dan `/display/1`–`4`) menyimpan halaman layar, berkas aplikasi, huruf, dan semua gambar konten (termasuk poster yang belum tampil). Jadi layar tetap terbuka setelah TV dimuat ulang, mati listrik, atau browser dibuka ulang saat offline. Service worker hanya aktif di build produksi dan hanya di alamat HTTPS (atau `localhost`), seperti pada kedua cara deploy di atas.
- Begitu server terjangkau lagi, layar tersambung ulang sendiri dalam beberapa detik dan memuat data terbaru tanpa perlu disentuh, termasuk setelah proxy sempat membalas error 502–504. Muat ulang harian pukul 02.30 dilewati bila server tidak menjawab.

Syaratnya: buka tautan layar di TV itu minimal sekali saat online. TV yang belum pernah membuka layarnya tidak bisa tampil saat offline. Pada mode **HTTPS di jaringan lokal**, nama `sslip.io` butuh DNS internet; buat record A di DNS LAN (atau router) untuk nama itu agar TV tetap menjangkau server saat internet masjid putus.

## Kamera masjid

Satu HP atau laptop berkamera bisa menyiarkan video langsung ke layar TV, misalnya saat khutbah atau kajian. Buka Remote › **Mulai siaran kamera** (halaman `/admin/kamera`) di perangkat tersebut, nyalakan kamera, pilih kamera dan kualitas gambar, lalu tekan **Mulai siaran ke TV**. Suara hanya dikirim bila **Kirim suara** diaktifkan sebelum siaran dimulai, dan TV hanya membunyikannya bila suara layar itu menyala. Admin, Konten, dan Operator TV bisa memulai siaran; siaran baru dari perangkat lain menggantikan siaran yang sedang berjalan setelah konfirmasi.

- Kamera hanya bisa dibuka lewat **HTTPS** (atau `localhost`). Pasang sertifikat untuk domain server kampus seperti langkah Deploy di atas.
- Biarkan halaman kamera terbuka dan layar perangkat menyala. Siaran berhenti bila halaman ditutup atau pengurus pindah menu, dan berakhir otomatis bila perangkat kamera terputus lebih dari 15 detik. Siaran juga bisa dihentikan dari kartu **Kamera masjid** di Remote.
- Selama adzan, doa, iqamah, sholat, dan pengumuman darurat, TV tetap menampilkan layar sholat atau pengumuman. Bila video kamera gagal tersambung, TV kembali ke Live TV dan mencoba lagi nanti.
- Video dikirim langsung (WebRTC) dari perangkat kamera ke tiap TV, paling banyak 6 layar, sehingga perangkat kamera memerlukan Wi-Fi yang stabil. Server hanya meneruskan sinyal sambungan.
- Bila perangkat kamera dan TV berada di jaringan yang sama, video mengalir langsung di jaringan lokal. Bila jaringan kampus memblokir koneksi antarperangkat (*client isolation*) atau perangkat berada di jaringan berbeda, pasang TURN server, misalnya coturn dengan `use-auth-secret`, lalu isi `TURN_URLS` dan `TURN_SECRET` (atau `TURN_USERNAME` dan `TURN_CREDENTIAL`) di `.env`. Bawaan STUN memakai `stun:stun.l.google.com:19302`; isi `STUN_URLS=` kosong untuk jaringan tanpa internet.

## Akun pengurus dan peran

Panel `/admin` memakai nama pengguna dan password untuk tiap pengurus. Saat aplikasi pertama kali berjalan dibuat akun `admin` (nama "Administrator"):

- Pada database baru, password-nya adalah nilai `ADMIN_INITIAL_PIN`.
- Pada instalasi lama yang sebelumnya memakai satu kode unik, password akun `admin` adalah **kode unik lama** tersebut. Semua perangkat perlu login ulang sekali setelah pembaruan ini.

Setelah login pertama, ganti password di Pengaturan › **Ganti password saya** (minimal 8 karakter). Mengganti password mengeluarkan akun itu dari perangkat lain.

Saat menjalankan `npm run dev`, halaman login memiliki tombol **Masuk cepat (uji coba)** untuk `admin`, `bendahara`, `konten`, dan `operator`. Pilih peran untuk masuk memakai sandi akun tersebut yang sudah diisi atau tersimpan di pengelola sandi peramban. Jika belum tersimpan atau peramban tidak mendukung pemilihan sandi, nama pengguna diisi otomatis; masukkan kata sandinya seperti biasa. Tombol ini tidak membuat akun, tidak melewati pemeriksaan kata sandi, dan tidak tampil dalam build produksi.

Admin menambah pengurus lain di Pengaturan › **Pengguna**, lalu memilih perannya:

| Peran | Akses |
| --- | --- |
| Admin | Semua menu, pengaturan masjid, pengguna, dan riwayat aktivitas |
| Bendahara | Kas dan infak, kategori kas, donatur, dan impor kas dari CSV/Excel |
| Konten | Konten layar (pengumuman, kajian, pembicara, Jumat, tarawih, sholat Ied, hari besar Islam, pengurus, ayat, slide), tampilan tiap layar TV, upload gambar, remote TV, dan kamera masjid |
| Operator TV | Remote TV, kamera masjid, dan tampilan tiap layar TV |

Di halaman Pengguna, admin juga bisa mengubah peran, mereset password, dan menonaktifkan akun; akun yang dinonaktifkan atau direset langsung keluar dari semua perangkat. Akun tidak dihapus agar riwayat tetap utuh. Admin tidak bisa menonaktifkan akunnya sendiri, dan admin aktif terakhir tidak bisa diturunkan perannya atau dinonaktifkan. Setelah 5 kali salah password untuk satu nama pengguna (atau 20 kali dari satu alamat), login dikunci 5 menit.

Pengaturan › **Riwayat aktivitas** (khusus admin) mencatat siapa yang login, keluar, menambah, mengubah, atau menghapus konten dan kas, mengubah pengaturan, mengelola pengguna, mengunduh CSV, mengimpor kas, mengirim perintah remote, mengubah pengaturan layar TV, serta memulai dan menghentikan siaran kamera. Riwayat disimpan satu tahun.

## Beranda panel pengurus

`/admin` adalah beranda panel: ringkasan masjid hari ini, seperti dasbor DKM. Isinya menyesuaikan peran akun dan diperbarui otomatis tiap 5 menit serta saat tanggal berganti.

- **Semua peran**: tanggal Masehi dan Hijriah, jadwal sholat hari ini dengan hitung mundur ke waktu sholat berikutnya, agenda terdekat (kajian, petugas Jum'at, tarawih, dan sholat Ied; Jum'at terdekat selalu tampil dan ditandai "Petugas belum diisi" bila petugasnya belum dicatat), pengumuman aktif, hari besar Islam terdekat, dan peringatan bila pesan darurat sedang tampil di TV. Pintasan muncul di HP dan tablet; di laptop tujuan yang sama tersedia di bilah samping.
- **Admin dan Bendahara**: saldo kas; pemasukan, pengeluaran, dan jumlah donatur bulan ini; grafik arus kas 6 bulan terakhir; kategori terbesar bulan ini; transaksi terakhir; dan rekap ZISWAF.
- **Konten dan Operator TV**: jumlah pengumuman aktif, kajian terjadwal, poster aktif, dan pengurus.
- **Admin, Konten, dan Operator TV**: status tiap TV (terhubung atau terputus, modul yang sedang dikunci) dan siaran kamera, diperbarui tiap 15 detik.
- **Admin**: aktivitas terbaru dari Riwayat aktivitas.

Kendali langsung TV (Tampilkan sekarang, pesan darurat, mode sholat, dan muat ulang) ada di menu **Remote** (`/admin/remote`). Pengumuman darurat, **Mulai adzan**, dan **Muat ulang** meminta konfirmasi dulu karena langsung mengubah layar yang sedang tayang.

Admin dapat mengganti **tema aplikasi** di Pengaturan › **Tampilan aplikasi**: **Navy** (bawaan), **Zamrud**, **Malam**, atau **Marun**. Tema mengubah warna kanvas panel pengurus, halaman login, portal, dan simulasi untuk semua pengguna; kartu krem dan aksen emas tetap. Tema layar TV diatur terpisah per TV di menu Tampilan.

Panel menyesuaikan lebar layar. Di HP dan tablet, empat menu utama ada di bagian bawah dan menu lain dibuka lewat tombol **Lainnya**. Di atas lebar 1024 px, semua menu yang boleh dibuka tampil di bilah samping kiri bersama jam dan tanggal masjid, dan halaman yang padat seperti Beranda, Remote, Tampilan, Kamera, Impor kas, dan Pengaturan memakai dua atau tiga kolom pada layar lebar. Tampilan panel mengikuti [design-new.md](design-new.md).

Menghapus data konten atau kas tidak meminta konfirmasi: baris langsung hilang dan toast **Urungkan** muncul selama 6 detik. Data baru benar-benar dihapus, dan layar TV baru berubah, setelah toast itu hilang. Bila halaman ditutup lebih dulu, penghapusan tetap dijalankan.

Di halaman konten (pengumuman, kajian, pembicara, petugas Jumat dan tarawih, sholat Ied, pengurus, ayat, poster), serta Kas dan Kategori kas:

- **Pilih** di kepala daftar memunculkan kotak centang untuk menghapus beberapa data sekaligus, dengan satu tombol **Urungkan**. Di tabel Kas dan Kategori, kotak centang menggantikan nomor baris; "Pilih semua" hanya memilih baris yang sedang tampil (sesuai periode dan saringan).
- Tombol **Duplikat** pada tiap baris membuka form tambah berisi salinannya. Salinan petugas Jumat otomatis jatuh sepekan kemudian, salinan petugas tarawih pada malam berikutnya, salinan transaksi kas bertanggal hari ini, dan salinan kategori bernama "… (salinan)" tanpa kode.
- Daftar konten dengan lebih dari 5 data punya kotak cari; tabel Kategori kas selalu punya kotak cari (nama, kode, master kategori).
- Isian wajib bertanda bintang merah dan dicek sebelum disimpan.

Menutup form yang isinya sudah diubah menanyakan "Buang perubahan?" lebih dulu.

## Kas, donatur, dan ZISWAF

- Halaman **Kas & Infaq** menampilkan transaksi sebagai **buku kas**, bawaan per pekan (Senin–Ahad); pilih **Per bulan** atau **Semua transaksi** untuk tampilan lain. Pilih periode dari daftar atau geser dengan tombol panah; empat kotak di atas tabel menunjukkan saldo awal, pemasukan, pengeluaran, dan saldo akhir periode. Kotak cari (keterangan, donatur, kategori, kode, nominal) serta saringan jenis dan kategori menyaring baris yang tampil. Kolom tabelnya: No, Kode, Tanggal, Kategori, Keterangan, Donatur, Pemasukan, Pengeluaran, Saldo (saldo berjalan, dimulai dari saldo awal periode), Nama Pembuat, Tanggal Dibuat, Nama Pengubah, Tanggal Diubah, dan Aksi (ubah/hapus, selalu terlihat di kanan walau tabel digeser). Di HP, tabel diganti daftar kartu. Setelah mencatat atau mengubah transaksi, tabel langsung membuka periode transaksi itu.
- Isian nominal otomatis diberi titik ribuan saat diketik. Pilihan kategori dikelompokkan (ZISWAF, akun master keuangan, lainnya) dan bisa dicari dengan mengetik nama atau kodenya. Untuk mencatat banyak kuitansi berturut-turut, pilih **Simpan & catat lagi**: form tetap terbuka dengan tanggal, jenis, dan kategori yang sama.
- Nama dan waktu pembuat serta pengubah terakhir dicatat untuk setiap transaksi yang disimpan dari panel atau diimpor dari CSV/Excel. Transaksi lama diisi sekali dari **Riwayat aktivitas** bila catatannya masih ada (riwayat disimpan setahun); selebihnya tampil "—".
- Tiap transaksi kas bisa diberi **kategori**. Kategori dikelola di Kas › **Kategori kas & ZISWAF** dan dipisah untuk pemasukan dan pengeluaran. Saat pertama kali berjalan, aplikasi membuat sekali daftar kategori umum yang bisa diubah atau dinonaktifkan. Nonaktifkan kategori yang tidak dipakai lagi; menghapusnya membuat transaksi lama menjadi tanpa kategori.
- **Impor master data keuangan** (Kas › Kategori kas & ZISWAF, kartu paling atas): pilih file Excel *Master Data Keuangan* dari Maslam. Sheet **Kategori Pendapatan** dan **Kategori Biaya** menjadi kategori pemasukan dan pengeluaran, lengkap dengan Master Kategori, Kode, Name (Inggris), Is Aktif, serta Nama Pembuat/Pengubah dan tanggalnya (jam di file dibaca sebagai WITA; kolom Lembaga tidak diambil). Pratinjau menandai tiap kategori **Baru**, **Dilengkapi**, atau **Sudah ada** (nama sama tanpa membedakan huruf besar); kategori yang sudah ada tidak diubah kecuali kode, kelompok, nama Inggris, dan pembuat/pengubah yang masih kosong, dan kategori baru ditaruh di akhir urutan tanpa tanda ZISWAF. Daftar kategori tampil sebagai tabel berkolom sama seperti Excel, dipisah pendapatan dan biaya. File ini tidak berisi transaksi; transaksi kas diimpor lewat Kas › **Impor dari CSV/Excel**. File yang sama aman diimpor ulang. Rekening di sheet **Kas Bank** yang ditandai donasi masjid bisa dipasang di slide QRIS dengan satu tombol (khusus admin). Sheet Kategori Pinjaman Warga dan Kreditur dilewati karena fiturnya belum ada.
- Kategori bisa ditandai **zakat, infaq, sedekah, atau wakaf**. Pemasukan pada kategori itu dihitung sebagai penerimaan, pengeluaran sebagai penyaluran.
- Kategori pemasukan bisa ditandai **Kategori saldo awal**, untuk mencatat saldo kas saat mulai memakai aplikasi. Transaksinya menambah saldo, tetapi tidak dihitung sebagai pemasukan di Beranda, Kas, Laporan kas, teks WhatsApp, grafik, maupun layar TV. Di laporan dan buku kas, nilainya masuk ke **saldo awal** periode itu; di CSV jenisnya tertulis "Saldo awal" dan tidak ikut total pemasukan. Kategori bernama "Saldo awal …" (mis. "Saldo Awal Masjid" dari master data) otomatis ditandai.
- Pemasukan bisa mencatat **nama donatur**. Nama hanya tampil di layar TV bila "Tampilkan nama di layar" diaktifkan; jika tidak, layar menulis "Hamba Allah". Nama yang disembunyikan tidak dikirim ke layar.
- Panel **Laporan kas** menampilkan saldo kas saat ini (semua bulan), saldo awal bulan ini di bawah judul, pemasukan dan pengeluaran bulan ini, serta rinciannya: kategori terbesar bulan ini, atau transaksi terakhir bulan ini bila belum berkategori. Jamaah bisa mencocokkan saldo awal + pemasukan − pengeluaran = saldo. Transaksi bulan lain tidak ikut di rincian, sehingga rincian selalu cocok dengan total bulan yang tertulis di judul; bulan tanpa transaksi ditandai "Belum ada pemasukan/pengeluaran bulan ini".
- Panel **Donatur & ZISWAF** menampilkan rekap penerimaan ZISWAF tahun ini per jenis (beserta total yang sudah disalurkan) dan donatur 60 hari terakhir (paling banyak 8), bergantian bila keduanya ada. Panel ini dilewati bila belum ada donatur maupun transaksi ZISWAF tahun ini. Atur urutan dan durasinya di menu Tampilan.

## Kajian, pembicara, pengurus, dan Ramadhan

Semua menu berikut ada di **Konten** dan bisa dikelola admin maupun peran Konten.

- **Pembicara**: daftar ustadz, khatib, dan pemateri dengan profil singkat dan foto (opsional). Jangan isi nomor telepon; profil tampil di layar. Saat mengisi kajian, petugas Jumat, atau tarawih, pilih pembicara dari daftar agar foto dan nama terbarunya tampil di TV, atau pilih "Ketik nama manual". Pembicara yang dinonaktifkan tidak muncul lagi di pilihan, tetapi jadwal lama tetap menampilkannya.
- **Jadwal kajian** punya tiga jenis jadwal:
  - **Rutin setiap pekan**: pilih hari, jam mulai, dan jam selesai (opsional). Setelah jam selesai, layar menampilkan pertemuan pekan berikutnya.
  - **Sekali**: pilih tanggal. Kajian otomatis hilang dari layar setelah tanggalnya lewat, atau setelah jam selesai pada hari itu.
  - **Jadwal bebas**: hari/tanggal ditulis manual seperti sebelumnya. Kajian lama otomatis memakai jenis ini.

  Panel kajian (layout bawaan Undangan) menyorot kajian terdekat seperti undangan: tanggal besar dengan penanda "Hari ini" atau "Besok" (atau banner kajian bila diisi), pemateri beserta fotonya, waktu, dan tempat. Tiga kajian terdekat tampil bergantian, satu per halaman; layout Agenda menampilkan hingga empat kajian sekaligus. Layout diatur di Layar TV › Layout slide.
- **Pengurus**: nama, jabatan, dan foto pengurus untuk panel **Pengurus Masjid**. Tanpa foto, layar menampilkan inisial nama. Lebih dari empat pengurus ditampilkan bergantian per halaman, masing-masing selama durasi yang diatur di menu Tampilan.
- **Petugas tarawih**: imam, penceramah, dan tema ceramah tiap malam. Isi tanggal hari ketika tarawih dikerjakan pada malamnya; nomor malam dihitung dari pengaturan Kalender Hijriah.
- **Sholat Ied**: tanggal, jam, tempat, khatib, dan imam sholat Idul Fitri atau Idul Adha. Tanggal awal yang terisi hanya perkiraan kalender, jadi sesuaikan dengan penetapan pemerintah.

Panel **Ramadhan & Hari Raya** hanya tampil di musimnya: sejak sehari sebelum 1 Ramadhan sampai akhir Ramadhan, pada malam yang sudah ada petugas tarawihnya, dan mulai 30 hari sebelum sholat Ied yang diisi. Isinya waktu imsak dan berbuka beserta hitung mundur berbuka, petugas tarawih malam ini dan berikutnya, serta info sholat Ied. Awal Ramadhan mengikuti pengaturan Kalender Hijriah, jadi isi awal bulan Ramadhan dan Syawal sesuai penetapan.

## Bagikan ke WhatsApp dan ekspor CSV

Tombol **Bagikan ke WhatsApp** menyusun teks siap kirim. Di HP, tombol ini membuka menu bagikan bawaan; di komputer, tombol ini membuka WhatsApp Web. Tombol ada di:

- **Kas**: kartu **Laporan kas** di bagian atas. Pilih periode (bulan ini, bulan lain yang ada transaksinya, atau setahun) untuk melihat pemasukan, pengeluaran, dan saldo akhir. Teks yang dibagikan juga berisi saldo awal dan total per kategori. Nama donatur tidak pernah masuk ke teks yang dibagikan.
- **Jadwal kajian**: kajian pekan ini (hari ini sampai enam hari ke depan) dan kajian dengan jadwal bebas.
- **Petugas Jumat**: petugas Jumat terdekat.
- **Sholat Ied**: tombol **Bagikan** pada tiap sholat Ied.

Tombol **Unduh CSV** ada di halaman Kas (sesuai periode yang dipilih, termasuk nama donatur dan saldo berjalan), Jadwal kajian, Petugas Jumat, Petugas tarawih, dan Pengurus. Tiap peran hanya bisa mengunduh data yang boleh ia kelola, dan setiap unduhan tercatat di Riwayat aktivitas sebagai "Mengunduh CSV". File CSV memakai pemisah koma. Jika Excel menampilkan semua kolom dalam satu kolom, buka lewat **Data › From Text/CSV** dan pilih pemisah koma.

## Impor kas dari CSV/Excel

Kas › **Impor dari CSV/Excel** (admin dan bendahara) memasukkan banyak transaksi sekaligus, misalnya dari buku kas lama, laporan bank, atau ekspor aplikasi keuangan lain.

1. Pilih file **.csv** atau **.xlsx**, atau seret file ke kotak pilih file, paling besar 5 MB dan 5.000 transaksi sekali impor. Belum punya file? Pilih **Unduh templat Excel**: templat berisi sheet Transaksi dengan judul kolom yang langsung dikenali, sheet Petunjuk, dan sheet Kategori berisi nama kategori aktif. Dua baris bertanda CONTOH di templat selalu dilewati saat impor. File .xls berisi tabel HTML (biasa dari ekspor aplikasi web) juga terbaca. File .xls lama dari Excel 97–2003 perlu disimpan ulang sebagai .xlsx atau CSV. Bila file Excel punya beberapa lembar, pilih lembarnya; lembar tersembunyi tidak dibaca.
2. **Cocokkan kolom.** Aplikasi menebak baris judul kolom dan kolom tanggal, nominal, kategori, keterangan, donatur, dan nomor bukti dari judulnya. Periksa dan ubah bila perlu, lalu pilih cara membaca jenis transaksi:
   - kolom pemasukan dan pengeluaran terpisah,
   - kolom jenis (masuk/keluar),
   - satu kolom nominal, minus untuk pengeluaran, atau
   - semua baris pemasukan, atau semua baris pengeluaran.

   Kolom **Debet/Kredit** tidak ditebak karena artinya berbeda: di buku kas debet berarti masuk, di rekening koran bank debet berarti keluar. Pilih kolomnya sendiri. Tanggal angka seperti `05/03/2026` dibaca hari/bulan/tahun kecuali urutannya diubah; tanggal bernama bulan (`5 Maret 2026`) dan sel tanggal Excel juga terbaca. Nominal seperti `1.250.000`, `Rp 1.250.000,-`, dan `Rp -` (nol) terbaca; `(20.000)` dibaca sebagai minus.
3. **Periksa data.** Tiap transaksi mendapat status:
   - **Baru**: akan diimpor.
   - **Sudah pernah diimpor**: dilewati, jadi file yang sama aman diimpor ulang. Transaksi dikenali dari tanggal dan nomor bukti bila kolomnya dipetakan (nomor bukti boleh mulai lagi dari 1 tiap bulan), atau dari tanggal, jenis, nominal, keterangan, kategori, dan donatur. Bila memakai nomor bukti, nominal yang diubah di file tidak memperbarui transaksi yang sudah tersimpan.
   - **Mirip data yang ada**: tanggal, jenis, dan nominalnya sama dengan transaksi yang sudah tercatat, misalnya pernah dicatat manual. Dilewati kecuali **Tetap impor transaksi yang mirip** diaktifkan.
   - **Tidak terbaca**: baris dan alasannya ditampilkan. Perbaiki file, lalu pilih ulang.

   Baris judul laporan, saldo awal, total, dan nominal 0 dilewati otomatis.
4. Tentukan **kategori** untuk tiap nama kategori di file: masukkan ke kategori yang ada (dipilih otomatis bila namanya sama), buat kategori baru, atau tanpa kategori. Kategori baru otomatis ditandai ZISWAF bila namanya mengandung zakat, infaq, sedekah, atau wakaf.
5. **Impor.** Semua transaksi disimpan sekaligus; bila ada kesalahan, tidak ada yang tersimpan. Setiap impor tercatat di Riwayat aktivitas.

Nama donatur hanya dibaca untuk pemasukan. Tanpa kolom "Tampilkan nama" berisi Ya/Tidak, donatur tampil di layar sebagai "Hamba Allah". File dari **Unduh CSV** di halaman Kas bisa diimpor kembali tanpa membuat transaksi ganda. Tidak ada tombol untuk membatalkan impor: periksa contoh transaksi sebelum mengimpor, dan hapus transaksi yang keliru satu per satu di halaman Kas. Transaksi yang sudah dihapus akan masuk lagi bila file yang sama diimpor ulang.

## Cadangan

Ambil cadangan database **dan** gambar upload. Jalankan dari direktori proyek pada saat pengurus tidak sedang mengubah konten:

```sh
set -e
umask 077
install -d -m 700 data/backups
backup=$(mktemp -d "data/backups/$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")
docker compose exec -T db pg_dump -U masjid -d masjid -Fc > "$backup/masjid.dump"
docker compose exec -T app tar -czf - -C /app/data/uploads . > "$backup/uploads.tar.gz"
docker compose exec -T db pg_restore --list < "$backup/masjid.dump" > /dev/null
tar -tzf "$backup/uploads.tar.gz" > /dev/null
```

Direktori `data/` tidak masuk Git atau image Docker. Salin cadangan secara berkala ke penyimpanan lain yang terenkripsi; cadangan di disk server saja tidak melindungi dari kerusakan disk. Uji pemulihan dengan `pg_restore` ke database **kosong yang terpisah**, dan ekstrak arsip gambar ke direktori terpisah, bukan ke volume produksi yang sedang aktif.

## Catatan operasional

- Jadwal sholat otomatis memakai salah satu sumber di menu **Jadwal sholat** › **Sumber jadwal otomatis**: **Muhammadiyah (KHGT)** (bawaan) dari API `https://khgt.muhammadiyah.or.id/prayer` sesuai koordinat masjid di Pengaturan › Lokasi (hisab Majelis Tarjih, Subuh 18°, Imsak = Subuh − 10 menit), atau **Kemenag RI** dari myQuran sesuai ID kota (Subuh 20°). API KHGT hanya melayani tanggal di bulan berjalan, jadi server mengambil sisa hari bulan itu satu per satu lalu menyimpannya; jadwal Kemenag diambil per bulan. Keduanya disimpan di database dan dihapus saat lokasi diubah. Server lama yang sudah mengisi **Koreksi jadwal otomatis** tetap memakai Kemenag setelah pembaruan agar koreksinya tidak terhitung dua kali; tanpa koreksi, sumber berpindah ke Muhammadiyah. Periksa sumber dan koreksi setelah memperbarui. Jika sumber gagal atau tanggal di luar jangkauan API (mis. jadwal besok pada tanggal terakhir bulan), layar memakai perhitungan lokal dengan metode yang sama; hasilnya **perkiraan** (untuk Muhammadiyah selisihnya paling banyak 1 menit di Makassar) dan layar menandainya. Verifikasi dengan jadwal masjid, lalu sesuaikan di menu **Jadwal sholat** (Layar TV › Jadwal sholat, khusus admin):
  - **Jeda adzan ke iqamah** per waktu sholat (menit dan detik), yang menjadi hitung mundur iqamah di TV.
  - **Jam manual**: nyalakan **Gunakan jam manual**, lalu isi jam yang ingin dipakai. Waktu yang dikosongkan tetap otomatis, dan koreksi menit tidak berlaku untuk waktu yang diisi manual. Isian tetap tersimpan saat jam manual dimatikan. Jadwal yang tidak berurutan (mis. Subuh setelah Terbit) ditolak.
  - **Koreksi jadwal otomatis** (± menit), lama layar sholat berlangsung, layar adzan, dan doa setelah adzan.

  Layar Jum'at diatur di halaman sendiri, **Layar TV › Khutbah Jum'at** (khusus admin). Setelah adzan Jum'at, TV menampilkan tampilan khutbah selama **Tampilan khutbah** (bawaan 30 menit), lalu layar gelap "Sholat Jum'at Sedang Berlangsung" selama **Sholat Jum'at berlangsung** (bawaan 12 menit), lalu kembali ke tampilan biasa. Kolom **Urutan layar Jum'at** menampilkan jam mulai dan selesai tiap layar menurut jadwal Dzuhur hari ini, dan kartu **Pratinjau** di bawahnya menampilkan layar khutbah atau layar sholat Jum'at dengan pengaturan tersimpan kapan saja (TV masjid tidak terpengaruh). **Mulai adzan** Dzuhur dari Remote pada hari Jum'at juga mengikuti urutan ini. Server lama yang menyimpan satu lama layar Jum'at memakai lama khutbah yang dihitung darinya, sehingga layar tetap selesai pada waktu yang sama. Pilihan tampilan selama khutbah:
    - **Layar khutbah** (bawaan): layar gelap "Khutbah Jum'at Sedang Berlangsung".
    - **Teks sendiri**: layar gelap yang sama dengan judul dan pesan yang ditulis pengurus.
    - **Satu slide pilihan**: satu slide tampil terus, mis. Imam & Khatib Jumat, atau Live TV yang berisi siaran kamera khatib saat kamera menyala. Bila slide itu belum punya isi, layar menampilkan Beranda.
    - **Tampilan biasa**: tanpa layar khutbah; slide berputar seperti biasa.

    Pada dua pilihan terakhir, suara Live Ka'bah dimatikan selama khutbah; suara siaran kamera masjid tetap mengikuti pengaturannya.

  Kartu **Jadwal hari ini** di halaman itu menampilkan jam adzan dan iqamah yang akan dipakai TV, termasuk perubahan yang belum disimpan. Perubahan baru berlaku setelah **Simpan perubahan** di bar bawah.
- Jam dan tanggal di layar TV mengikuti jam server (WITA). Bila jam server terlambat atau terlalu cepat, admin menyetelnya di Pengaturan › **Jam layar TV**:
  - Ketik jam yang benar di **Setel jam sekarang** lalu pilih **Pakai jam ini**, atau geser dengan tombol ±10 detik dan ±1 menit.
  - Kedua kotak di atasnya membandingkan jam server dengan jam masjid hasil koreksi.
  - Setelah **Simpan jam**, semua layar TV ikut bergeser dalam beberapa detik. Pergeseran ini juga berlaku untuk waktu adzan dan iqamah, beranda panel, jam di bilah samping, serta batas waktu perintah Remote.
  - **Kembali ke jam server** menghapus koreksi. Koreksi paling jauh 12 jam.

  Pengaturan ini menggeser jam, bukan jadwal sholat; untuk mengganti waktu sholat pakai **Jam manual** di atas. Layar yang dimuat ulang saat server tidak terjangkau memakai jam perangkat TV sampai tersambung lagi.
- Tanggal Hijriah mengikuti **KHGT Muhammadiyah** (Kalender Hijriah Global Tunggal, bawaan) atau **Umm al-Qura**, dipilih di Pengaturan › Kalender Hijriah. KHGT tidak menyediakan API kalender, jadi server membaca awal tiap bulan dari halaman `https://khgt.muhammadiyah.or.id/kalendar-hijriah?year=…&mode=hijriah` untuk tahun Hijriah berjalan, sebelum, dan sesudahnya, menyimpannya di database, dan memperbaruinya tiap pekan (atau lewat tombol **Perbarui sekarang**). Bulan yang janggal (lebih dari 5 hari dari Umm al-Qura) dibuang agar perubahan tampilan situs tidak merusak kalender; selama data KHGT belum ada, layar memakai Umm al-Qura. Bila masjid menetapkan awal bulan berbeda, isi **awal bulan** di bagian yang sama; isian ini menggantikan KHGT untuk bulan itu, dan awal bulan KHGT di sekitarnya digeser seperlunya agar setiap bulan tetap 29 atau 30 hari (tanggal tidak tampil dua kali atau terlewat). Akibatnya, mengisi 1 Ramadhan sehari lebih lambat dari KHGT juga menggeser tanggal beberapa bulan sebelumnya sampai bulan 29 hari terdekat, jadi isi penetapan menjelang tanggalnya. Bila awal bulan berikutnya juga diketahui, tanggal dihitung langsung dari awal bulan; di luar itu kalender Umm al-Qura digeser mulai sehari sebelum awal bulan terakhir yang diketahui, paling lama sekitar satu tahun. Koreksi hari hanya dipakai bila tidak ada data awal bulan.
- Panel **Hari Besar Islam** menampilkan hari besar terdekat (1 Muharram, Maulid, Isra Mi'raj, Nisfu Sya'ban, awal Ramadhan, Nuzulul Qur'an, Idul Fitri, Arafah, Idul Adha) beserta hitung mundurnya, mengikuti pengaturan Kalender Hijriah. Pilih hari besar yang tampil di Konten › **Hari besar Islam** (admin dan Konten): tiap hari besar punya sakelar beserta tanggal berikutnya, dan kartu **Urutan di layar** memperlihatkan hari besar yang akan tampil. Pilihan berlaku untuk semua TV (slide dan teks berjalan) serta kartu Hari besar Islam di beranda panel, dan disimpan lewat save bar. Hari besar yang dimatikan dilewati; bila semuanya dimatikan, slide Hari Besar Islam dilewati dan teks berjalan tidak menyebut hari besar. Tanggal Sholat Ied tetap dihitung walau Idul Fitri atau Idul Adha disembunyikan.
- Setelah azan, layar menampilkan doa setelah azan selama waktu yang diatur di Jadwal sholat (bawaan 60 detik, 0 = nonaktif), lalu hitung mundur iqamah. Iqamah tidak dimulai sebelum doa selesai. Doa tidak ditampilkan pada waktu Jumat.
- Giliran Live TV memutar daftar link YouTube di Pengaturan › Live TV (paling banyak 10). Link bisa berupa video, siaran live (`youtube.com/live/…`), `youtu.be`, playlist, atau channel (`youtube.com/@nama`, `…/channel/UC…`). YouTube tidak lagi memutar embed siaran per channel, jadi untuk link channel server membaca halaman `/live` channel itu dan memutar ID video siaran yang sedang berjalan (diperiksa ulang tiap 10 menit); channel yang sedang tidak live dilewati. Panel memeriksa tiap link ke YouTube dan menandai link yang tidak bisa diputar (video dihapus, privat, siaran selesai, atau tidak boleh disematkan) sebelum disimpan. Server perlu akses internet ke `youtube.com` untuk pemeriksaan ini. Link diputar berurutan dari atas: link yang error atau tidak mulai dalam 30 detik dilewati, video biasa yang selesai diganti link berikutnya (kembali ke awal setelah link terakhir), dan siaran langsung terus diputar. Jika semua link gagal, layar menampilkan pesan dan mencoba lagi tiap 5 menit selama panel itu tampil. Judul per link bersifat opsional: link tanpa judul tampil sebagai "Live Ka'bah Masjidil Haram" dengan lencana LIVE, sedangkan link berjudul tampil dengan judul itu tanpa lencana. Bawaannya adalah channel resmi KSA Qur'an TV; data lama berisi URL utama dan cadangan otomatis menjadi daftar dengan urutan yang sama. Siaran pihak ketiga bisa berhenti kapan saja, jadi periksa link lewat tombol **Buka di YouTube**. Pratinjau di panel pengurus tidak memutar video agar hemat kuota.
- Suara Live TV dapat dimatikan di Pengaturan, atau per layar di menu Tampilan, dan selalu berhenti saat azan, doa setelah azan, iqamah, sholat, dan pengumuman darurat. Browser menahan video bersuara sampai ada interaksi; tanpa opsi autoplay di atas, layar menampilkan petunjuk dan suara menyala setelah layar diketuk atau tombol ditekan sekali. Izin ini biasanya bertahan saat halaman dimuat ulang, tetapi perlu diulang setelah browser ditutup.
- Logo dan QRIS bawaan berasal dari data awal. Logo tampil di panel pengurus, halaman login, dan portal; layar TV hanya menampilkan nama masjid. Bila berganti, unggah file aslinya melalui Pengaturan. Periksa konten awal sebelum layar dipakai.
