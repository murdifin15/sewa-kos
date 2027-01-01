# StyleGuide: Sewa Kos

## 1. Konsep

**Lapang.** Diubah 1 Januari 2027 setelah tiga contoh dibandingkan: latar putih, banyak ruang kosong, foto besar, dan tiap kamar kosong ditampilkan satu baris lengkap dengan foto, fasilitas, harga, dan tombol Pesan. Versi sebelumnya (denah besar, lalu ilustrasi) terasa seperti game dan kartun.

Halaman penghuni dan pemilik memakai menu samping (di HP menjadi baris di atas), dan data berbentuk daftar ditampilkan sebagai tabel.

## 2. Warna

| Nama | Kode | Dipakai untuk |
|---|---|---|
| Tinta | `#171412` | Teks |
| Cokelat | `#2F1A10` | Tombol utama, tautan, bagian kaki |
| Krem | `#F4F1EC` | Kartu dan panel |
| Abu | `#6F675F` | Teks pendamping |
| Garis | `#EAE6E0` | Pemisah |
| Daun | `#DFE6D5` | Kamar tersedia atau lunas di denah |
| Bata | `#A93A29` | **Terlambat**, keluhan baru, pesan gagal |

Latar halaman putih. Status selalu ditulis dengan kata. Warna bukan satu-satunya pembeda.

## 3. Huruf

Satu keluarga saja: **Plus Jakarta Sans**, dibuat untuk kota Jakarta, jelas di HP, dan berlisensi OFL. Dipasang lewat paket `@fontsource-variable`.

| Peran | Ukuran | Tebal |
|---|---|---|
| Nama kos | 2rem | 800 |
| Judul bagian | 1,375rem | 700 |
| Nomor kamar di pelat | 1,25rem | 800 |
| Isi | 1rem | 400 |
| Keterangan | 0,875rem | 400 |
| Jumlah tagihan | 2,25rem | 800 |

Angka uang memakai lebar angka yang sama, supaya rata saat dibandingkan (diperiksa saat membangun). Judul dan label ditulis dengan huruf biasa, bukan huruf kapital semua.

## 4. Tata letak

Teks rata kiri. Lebar isi paling besar 1120 px. Di HP semua kolom menjadi satu.

**Beranda (laptop)**

```
┌ Pondok Kenari          Kamar Fasilitas Lokasi Masuk (Pesan kamar) ┐
│ Judul, tombol, tiga angka   │  foto kamar besar                   │
│ [foto gedung]  [foto teras]  │ fasilitas bersama                  │
│                    Kamar tersedia                                 │
│        Semua kamar | Standar | Nyaman                             │
│ [foto] nama kamar          fasilitas        harga (Pesan)         │
│ Denah semua kamar (dibuka bila perlu)                             │
│ (1 Pilih kamar)   (2 Bayar uang muka)   (3 Terima akunmu)         │
│ Aturan kos                   │ Lokasi                             │
├───────────────────────────────────────────────────────────────────┤
│ bagian kaki                                                       │
└───────────────────────────────────────────────────────────────────┘
```

Rincian kamar muncul sebagai laci di sisi kanan (di HP: lembar dari bawah), berisi foto, harga, fasilitas, dan denah lantainya.

**Penghuni dan pemilik**

```
┌ menu atas ────────────────────────────────┐
│ Menu     │ judul                          │
│ samping  │ ringkasan, tabel, atau kuitansi│
└───────────────────────────────────────────┘
```

## 5. Unsur khas

- **Foto:** foto contoh dari Unsplash (sumbernya di `frontend/src/foto/SUMBER.md`), selalu disebut "foto contoh". Bisa diganti foto kos sendiri.
- **Tombol:** berujung bulat penuh. Foto dan kartu bersudut 16 px.
- **Denah:** garis tipis, status ditulis dengan kata. Tiap kamar adalah tautan yang bisa dipilih dengan keyboard.
- **Kuitansi:** lembar putih dengan garis sobek, dan cap "Lunas" setelah dibayar.

## 6. Gerak

Satu gerak yang menonjol: **cap "Lunas"** menempel di kuitansi setelah pembayaran. Selain itu, gerak hanya menjawab tindakan, misalnya lembar rincian naik saat kamar diketuk. Semua gerak dimatikan bila perangkat meminta gerak dikurangi.

## 7. Kata-kata

| Saat | Tulisan |
|---|---|
| Tombol | "Pesan kamar", "Bayar", "Anggap sudah bayar", "Lapor kerusakan", "Terima pesanan", "Catat meteran" |
| Coba | "Coba sebagai pemilik", "Coba sebagai penghuni" |
| Peringatan isian | "Ini contoh. Jangan isi data asli." |
| Kosong | "Belum ada keluhan. Kalau ada yang rusak, laporkan di sini." |
| Gagal | "Kamar ini baru saja dipesan orang lain. Pilih kamar yang masih tersedia." |

Nama tindakan sama dari tombol sampai pesan berhasilnya.

## 8. Yang sengaja dihindari

| Pilihan | Diganti dengan | Alasan |
|---|---|---|
| Denah sebagai seluruh halaman | Daftar kamar berfoto, denah sebagai penunjuk letak | Terasa seperti game |
| Gambar buatan sebagai pengganti foto | Foto asli berlisensi bebas | Terlihat seperti kartun |
| Foto dari situs acuan | Foto Unsplash | Bukan milik kita |
