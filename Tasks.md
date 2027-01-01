# Tasks: Sewa Kos

**Sekarang: tahap 1 sampai 11 selesai. Tahap 13 (tampilan berfoto) selesai dan tayang.**

Tugas dicentang hanya bila sudah terbukti. Tiap tahap ditutup dengan penjelasan singkat apa yang dibuat dan kenapa.

## Tahap 1. Siapkan proyek
- [x] Abaikan folder `/Web/` di git Karyaria, supaya kode ini tidak ikut ke repo Karyaria
- [x] Susunan `backend/` (Node.js dengan Express 5) dan `frontend/` (React), dengan TypeScript dan Vitest
- [x] `npm run dev`, `cek`, `test`, dan `build` berjalan

## Tahap 2. Uji tayang paling awal (perlu akunmu dan izinmu)
- [x] Buat repo `sewa-kos` di GitHub (publik, https://github.com/murdifin15/sewa-kos)
- [x] Kamu membuat akun Neon dan menyambungkannya ke proyek Vercel (database `sewa-kos-db`, Singapore, paket Free)
- [x] Halaman kecil dan satu alamat API yang membaca database, tayang di Vercel (https://sewa-kos-nine.vercel.app)

## Tahap 3. Database dan data contoh
- [x] Skema dan migrasi semua tabel
- [x] Data contoh karangan: 12 kamar, penghuni, tagihan, keluhan
- [x] Jalan di laptop dengan PGlite

## Tahap 4. Etalase untuk pencari kos
- [x] Denah dua lantai dengan status dari database
- [x] Rincian kamar, fasilitas, aturan, dan lokasi
- [x] Tangkapan layar HP dan laptop, lalu kritik hasilnya
- [x] **Kamu melihatnya sebelum lanjut** (disetujui 1 Januari 2027)

## Tahap 5. Masuk dan peran
- [x] Masuk, keluar, dan tombol "Coba sebagai" (percobaan masuk dibatasi lima kali per 15 menit)
- [x] Server menolak peran yang salah, dibuktikan dengan uji

## Tahap 6. Booking
- [x] Pesan kamar dan uang muka (simulasi)
- [x] Pemilik menerima atau menolak
- [x] Kontrak digital dan akun penghuni
- [x] Dua pesanan untuk kamar yang sama: hanya satu berhasil (diuji)

## Tahap 7. Tagihan dan pembayaran
- [x] Catat meteran dan hitung listrik
- [x] Tagihan terbit, jatuh tempo, dan terlambat, dengan uji tanggal
- [x] Pengingat H-3 dan isi pesan WhatsApp (tidak dikirim)
- [x] Bayar (simulasi), kuitansi, dan cap "Lunas"

## Tahap 8. Keluhan
- [x] Penghuni melapor, pemilik mengubah status
- [x] Penghuni hanya melihat keluhannya sendiri (diuji)

## Tahap 9. Pantauan pemilik
- [x] Denah status tagihan, daftar perlu ditindak, pemasukan, kamar terisi

## Tahap 10. Tugas harian
- [x] Sekali sehari: terbitkan tagihan dan pengingat, kembalikan data contoh (terbukti lewat tombol Run di Vercel, 1 Januari 2027)
- [x] Data contoh yang dikembalikan selalu memuat satu tagihan terlambat dan satu yang hampir jatuh tempo
- [x] Alamat tugas harian hanya bisa dipanggil Vercel

## Tahap 11. Uji dan rilis (masing-masing menunggu izinmu)
- [x] Seluruh alur dijalani di situs tayang, dari HP dan laptop (catat meteran diuji di laptop saja, karena belum ada yang jatuh waktu di situs)
- [x] README dan lisensi
- [x] Tambahkan karya web `sewa-kos` di Karyaria, lalu push

## Tahap 12. Tampilan bergaya website
- [x] Beranda: menu atas, gambar gedung, tipe kamar, tabel kamar kosong, denah kecil, bagian kaki
- [x] Halaman masuk, pesan, dan penghuni mengikuti kerangka yang sama
- [x] Halaman pemilik: menu samping dan tabel
- [x] Diperiksa di ukuran laptop dan HP
- Digantikan tahap 13 sebelum ditayangkan.

## Tahap 13. Tampilan berfoto (Lapang)
Menggantikan tampilan tahap 12 yang belum ditayangkan.
- [x] Foto contoh disiapkan dan dicatat sumbernya
- [x] Beranda: foto besar, daftar kamar berfoto dengan pilihan tipe, cara memesan, aturan dan lokasi
- [x] Rincian kamar: foto dan denah lantainya
- [x] Halaman lain memakai warna dan tombol yang sama
- [x] Diperiksa di ukuran laptop dan HP
- [x] Ditayangkan setelah kamu setuju

