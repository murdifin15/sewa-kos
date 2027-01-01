# Sewa Kos

Contoh sistem sewa untuk satu tempat kos: pencari kos memilih kamar dari daftar berfoto lalu memesan, penghuni membayar tagihan dan melapor kerusakan, pemilik memantau semuanya. **Ini proyek contoh.** Kosnya karangan, datanya karangan, dan tidak ada uang atau pesan WhatsApp yang benar-benar dikirim.

**Coba: https://sewa-kos-nine.vercel.app**

Di halaman **Masuk** ada tombol **Coba sebagai pemilik** dan **Coba sebagai penghuni**, jadi tidak perlu mendaftar. Data dikembalikan ke awal tiap malam (sekitar pukul 00.00 WIB).

Rencananya ada di [PRD.md](PRD.md), tampilannya di [StyleGuide.md](StyleGuide.md), dan daftar pekerjaannya di [Tasks.md](Tasks.md).

## Yang bisa dilakukan

| Siapa | Bisa apa |
|---|---|
| Pencari kos | Melihat kamar kosong beserta foto dan letaknya di denah, memesan, membayar uang muka (simulasi) |
| Penghuni | Menyetujui kontrak, melihat tagihan sewa dan listrik, membayar (simulasi), melapor kerusakan |
| Pemilik | Menerima atau menolak pesanan, mencatat meteran, menangani keluhan, melihat status tagihan di denah |

## Teknologi

| Bagian | Dipakai |
|---|---|
| Frontend | React, React Router, Vite, CSS Modules |
| Backend | Node.js dengan Express 5, Zod |
| Database | PostgreSQL lewat Drizzle: PGlite di laptop, Neon saat tayang |
| Tayang | Vercel, dengan jadwal harian (Vercel Cron) |
| Bahasa | TypeScript di dua sisi |

## Menjalankan di laptop

Butuh Node.js 24.

```sh
npm install
npm run dev
```

Buka http://localhost:5700. Database dibuat sendiri di `backend/.data` dan langsung berisi data contoh, jadi tidak perlu memasang PostgreSQL.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan backend (port 4800) dan frontend (port 5700) |
| `npm run cek` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan pengujian |
| `npm run build` | Membuat hasil jadi |

## Susunan folder

```
api/         pintu masuk di Vercel
backend/
  src/aturan/  hitungan tagihan, tanggal, dan status
  src/data/    membaca dan menulis database
  src/rute/    alamat API
  src/db/      skema, sambungan, dan data contoh
  drizzle/     migrasi database
frontend/
  src/halaman/   satu file per halaman
  src/komponen/  denah, kuitansi, dan bagian lain
  src/foto/      foto contoh dari Unsplash (sumbernya di SUMBER.md)
```

## Menayangkan

Unggahan ke cabang `main` langsung tayang di Vercel. Proyek Vercel-nya memerlukan:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | Diisi otomatis saat database Neon disambungkan |
| `CRON_SECRET` | Teks acak minimal 16 karakter, untuk mengunci tugas harian |

## Keamanan

- Kata sandi dan PIN disimpan dalam bentuk acak (scrypt), dan percobaan masuk dibatasi.
- Tiap alamat API memeriksa peran: penghuni hanya melihat datanya sendiri.
- Tombol "Coba sebagai pemilik" membuka sisi pemilik untuk siapa saja. Itu disengaja karena ini contoh, dan alasan data dikembalikan tiap malam. Untuk kos sungguhan, tombol ini harus dibuang.

## Lisensi

[MIT](LICENSE). Huruf Plus Jakarta Sans berlisensi OFL.
