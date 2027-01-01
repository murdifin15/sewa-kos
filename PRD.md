# PRD: Sewa Kos

Status: disetujui, sedang dibangun. Kemajuannya di `Tasks.md`.

## 1. Ringkasan

Sewa Kos adalah sistem untuk **satu tempat kos**: pencari kos melihat kamar dan memesan, penghuni membayar dan melapor, pemilik mengelola semuanya dari satu tempat.

Ini **proyek contoh** untuk portofolio, bukan untuk dijual atau dipakai usaha sungguhan. Sistemnya sungguhan (login, database, server), tetapi datanya karangan. Pembayaran dan pesan WhatsApp disimulasikan.

Nama kos contoh: **Kos Pondok Kenari** (karangan, boleh diganti).

## 2. Tujuan

- Memperlihatkan satu alur utuh: cari kamar, pesan, tagihan, bayar, lapor kerusakan.
- Menjadi contoh kemampuan frontend, backend, dan database.
- Bisa dicoba pengunjung dalam beberapa menit tanpa mendaftar.
- Nyaman di HP.

## 3. Pengguna

| Peran | Masuk? | Keperluan |
|---|---|---|
| Pencari kos | Tidak | Melihat kamar, memesan |
| Penghuni | Ya | Melihat tagihan, membayar, melapor |
| Pemilik | Ya | Menerima pesanan, mengatur tagihan, menangani keluhan, memantau |

Pengunjung portofolio memakai tombol **"Coba sebagai pemilik"** atau **"Coba sebagai penghuni"**, tanpa mengetik sandi.

## 4. Alur dan fitur

Mengikuti alur video acuan.

### 4.1 Cari dan cek kamar (pencari)
- Denah tiap lantai. Tiap kamar berstatus **Tersedia**, **Dipesan**, atau **Terisi**.
- Rincian kamar: tipe, harga per bulan, ukuran, fasilitas, foto contoh, dan denah lantainya.
- Fasilitas bersama, aturan kos, dan lokasi (karangan).

Data awal: 12 kamar di 2 lantai, dua tipe.

| Tipe | Harga per bulan |
|---|---|
| Standar (kipas, kamar mandi luar) | Rp700.000 |
| Nyaman (AC, kamar mandi dalam) | Rp1.200.000 |

### 4.2 Booking dengan uang muka
1. Pencari memilih kamar dan tanggal masuk. Isian nama dan nomor sudah diisi data karangan.
2. Membayar uang muka Rp300.000 (simulasi). Kamar menjadi **Dipesan**.
3. Pemilik menerima atau menolak. Bila ditolak, uang muka ditandai dikembalikan dan kamar **Tersedia** lagi.
4. Bila diterima, terbit **kontrak digital** dan akun penghuni (nama pengguna dan PIN, tampil di layar).
5. Penghuni menyetujui kontrak. Kamar menjadi **Terisi**.

Satu kamar hanya boleh punya satu pesanan aktif. Aturan ini dijaga di database, bukan hanya di tampilan.

Batasan tambahan: tanggal masuk paling jauh 60 hari dari hari ini. Satu pengunjung paling banyak lima kali mengirim pesanan per 15 menit. PIN penghuni 6 angka dan hanya ditampilkan sekali; selama kontrak belum disetujui, pemilik bisa membuat PIN baru.

Kontrak ini persetujuan di layar, bukan tanda tangan elektronik yang mengikat hukum.

### 4.3 Tagihan bulanan
- Jatuh tempo mengikuti tanggal masuk (tanggal 29 sampai 31 dianggap tanggal 28).
- Tagihan terbit 7 hari sebelum jatuh tempo: sewa ditambah listrik.
- Listrik: pemilik mencatat angka meteran, lalu sistem menghitung selisih dikali Rp1.500 per kWh (angka contoh). Bila meteran belum dicatat, tagihan menunggu.
- Uang muka memotong tagihan pertama.
- Status: **Belum dibayar**, **Lunas**, **Terlambat**.
- Tagihan baru ada setelah kontrak disetujui. Tagihan pertama jatuh tempo di bulan masuk dan belum memakai listrik; angka meterannya menjadi angka awal.
- Selisih meteran sebulan paling banyak 1.000 kWh, supaya salah ketik tertahan.
- Tagihan dan pengingat diterbitkan saat halaman tagihan dibuka (aman diulang). Tugas harian di tahap 10 memanggil hal yang sama. Tagihan tidak pernah dibuat mundur.

### 4.4 Pengingat
- Tiga hari sebelum jatuh tempo, sistem membuat pengingat untuk penghuni yang belum lunas.
- Pengingat tampil di halaman penghuni, dan isi pesan WhatsApp-nya tampil di halaman pemilik. **Tidak ada pesan yang benar-benar dikirim.**

### 4.5 Bayar (simulasi)
- Penghuni memilih QRIS, transfer, atau dompet digital.
- Yang tampil gambar bertanda **CONTOH**, bukan kode yang bisa dipindai. Tidak ada nomor rekening.
- Tombol "Anggap sudah bayar" menandai tagihan lunas dan membuat kuitansi.

### 4.6 Lapor kerusakan
- Penghuni memilih jenis (listrik, air, AC, perabot, lainnya) dan menulis keterangan singkat.
- Pemilik mengisi nama teknisi dan mengubah status: **Baru**, **Dikerjakan**, **Selesai**.
- Status hanya bisa maju. Keterangan paling panjang 200 huruf, dan satu penghuni paling banyak punya lima laporan yang belum selesai.

### 4.7 Pantauan pemilik
- Denah dengan status kamar dan tagihan.
- Daftar yang perlu ditindak: pesanan baru, tagihan terlambat, keluhan baru.
- Pemasukan bulan ini dan jumlah kamar terisi.
- Pemasukan = tagihan yang dibayar bulan itu, ditambah uang muka pesanan bulan itu yang tidak ditolak.
- Meteran yang belum dicatat ikut di daftar tindakan bila tagihannya sudah waktunya terbit.

## 5. Layar

| Alamat | Untuk | Isi |
|---|---|---|
| `/` | Semua | Daftar kamar tersedia berfoto, denah, fasilitas, cara memesan, aturan, lokasi |
| `/kamar/:nomor` | Semua | Rincian dan tombol pesan |
| `/pesan/:nomor` | Pencari | Booking dan uang muka |
| `/masuk` | Semua | Masuk, dan tombol coba |
| `/penghuni` | Penghuni | Tagihan, bayar, kontrak, keluhan |
| `/pemilik` | Pemilik | Pantauan: pemasukan, perlu ditindak, denah status tagihan |
| `/pemilik/pesanan`, `/keluhan`, `/tagihan` | Pemilik | Pesanan; keluhan; meteran, tagihan, dan pengingat |

## 6. Data

`tipe_kamar`, `kamar`, `pengguna`, `sesi`, `percobaan_masuk`, `pesanan`, `hunian` (kontrak), `meteran`, `tagihan`, `pengingat`, `keluhan`.

Uang disimpan sebagai bilangan bulat rupiah. Tanggal dihitung menurut waktu Jakarta.

## 7. Keamanan dan data contoh

- Sandi dan PIN disimpan sebagai hasil acak satu arah (`scrypt`), tidak pernah apa adanya.
- Sesi memakai cookie yang tidak bisa dibaca JavaScript, hanya lewat HTTPS.
- Peran diperiksa **di server** pada tiap permintaan. Penghuni hanya bisa melihat datanya sendiri.
- Semua masukan diperiksa dan dibatasi panjangnya. Percobaan masuk dibatasi.
- Tidak ada pendaftaran dengan email, dan tidak ada unggah file.
- Karena pengunjung bisa mencoba sebagai pemilik, **data contoh dikembalikan ke awal setiap hari**.
- Pengembalian dijalankan Vercel Cron sekitar pukul 00.00 WIB (di paket gratis, kapan saja dalam jam itu). Alamatnya hanya menerima permintaan yang membawa `CRON_SECRET`.
- Jatuh tempo data contoh dihitung dari hari pengembalian, supaya selalu ada satu tagihan terlambat dan satu yang hampir jatuh tempo.
- Di tiap halaman ada tulisan bahwa ini contoh, dan di tiap isian ada peringatan untuk tidak memasukkan data asli.

## 8. Di luar lingkup

- Banyak tempat kos atau banyak pemilik.
- Pembayaran dan pesan WhatsApp sungguhan.
- Unggah foto, bukti transfer, atau dokumen identitas.
- Aplikasi APK.

## 9. Rekomendasi Stack

Ringkasnya: **backend Node.js dengan Express 5**, database PostgreSQL, frontend React.

| Bagian | Pilihan | Alasan |
|---|---|---|
| Frontend | React, Vite, TypeScript, React Router | Sama dengan Karyaria, jadi yang kamu pelajari terpakai lagi |
| Backend | **Node.js 24 dengan Express 5**, ditulis dalam TypeScript; masukan diperiksa Zod | Satu bahasa dengan frontend; Vercel bisa menjalankannya sebagai satu fungsi |
| Database | PostgreSQL di Neon | Paket gratis tanpa kartu kredit; data saling berhubungan cocok dengan SQL |
| Penghubung database | Drizzle | Salah nama kolom ketahuan sebelum dijalankan, dan bentuknya tetap dekat dengan SQL |
| Database di laptop | PGlite | PostgreSQL yang jalan di dalam Node, tanpa memasang program |
| Uji | Vitest | Sudah dipakai di proyek lain |
| Tayang | Vercel (paket Hobby) | Gratis untuk pemakaian pribadi |

**Alternatif:** FastAPI (Python) juga mampu, tetapi menambah bahasa kedua, dan kelebihannya untuk AI tidak terpakai di sini. Supabase (database sekaligus login jadi; proyek gratisnya bisa dihentikan sementara bila lama tidak dipakai, kurang cocok untuk portofolio). Next.js (frontend dan backend satu kerangka; perlu dipelajari dari awal).

**Batas yang perlu diingat**
- Paket Hobby Vercel hanya untuk pemakaian pribadi atau nonkomersial. Bila suatu saat dipakai usaha kos sungguhan, hostingnya harus diganti atau berbayar.
- Tugas terjadwal di Hobby paling sering sekali sehari, dan jamnya tidak tepat.
- Neon gratis: 1 GB penyimpanan dan 100 CU-jam per bulan, cukup untuk contoh. Database tidur saat tidak dipakai, sehingga permintaan pertama sedikit lebih lambat.

## 10. Susunan teknis

```
Sewa kos/
  PRD.md  StyleGuide.md  Tasks.md
  backend/          Node.js dengan Express 5
    src/
      aturan/       tagihan, status kamar, pengingat (tanpa database, bisa diuji)
      db/           skema, migrasi, data contoh
      data/         pertanyaan ke database
      rute/         alamat API per peran, dan pemeriksaan sesi
      app.ts        menyatukan semuanya
    test/
  frontend/
    src/
      halaman/  komponen/  gaya/
  api/              pintu masuk fungsi Vercel
  vercel.json
```

Repo sendiri bernama `sewa-kos`, dengan proyek Vercel sendiri. Di Karyaria tampil sebagai karya web (`backend/karya/sewa-kos/`): halaman info dengan tautan ke alamatnya.

Susunan Express dan frontend dalam satu proyek Vercel dibuktikan paling awal (Tasks tahap 2).

## 11. Yang perlu kamu lakukan sendiri

- Membuat akun Neon dan menyambungkannya ke Vercel.
- Mengisi kunci rahasia (`CRON_SECRET`, di pengaturan Vercel). Saya tidak mengetik kunci atau sandi untukmu.
- Memberi izin sebelum repo dibuat, dan sebelum commit atau push.

## 12. Dianggap selesai bila

- Seluruh alur bagian 4 bisa dijalani di situs tayang, dari HP dan laptop.
- Pesanan dari HP muncul di halaman pemilik di laptop.
- Penghuni tidak bisa melihat data penghuni lain, dan itu dibuktikan dengan uji.
- Sewa Kos tampil di Karyaria.

## 13. Risiko

| Risiko | Penanganan |
|---|---|
| Express dan frontend tidak jalan bersama di Vercel seperti dugaan | Dicoba dengan halaman kecil sebelum fitur dibuat |
| Pengunjung mengisi tulisan yang tidak pantas | Panjang dibatasi, dan data kembali ke awal tiap hari |
| Proyek terlalu besar sehingga macet di tengah | Tiap tahap menghasilkan sesuatu yang bisa dicoba |
| Dikira kos sungguhan | Tulisan "contoh" di tiap halaman, alamat dan nama karangan |
