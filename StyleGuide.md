# StyleGuide: Sewa Kos

## 1. Konsep

**Denah kos sebagai pusat tampilan.** Orang mencari kos ingin tahu kamar mana yang kosong dan di sebelah mana. Pemilik ingin tahu kamar mana yang belum bayar. Keduanya dijawab oleh gambar yang sama: **denah lantai dengan pelat nomor kamar**.

Bahan tampilannya dari benda di rumah kos: pelat nomor di pintu, gantungan kunci, lantai tegel, dan kuitansi.

## 2. Warna

| Nama | Kode | Dipakai untuk |
|---|---|---|
| Dinding | `#EEF3EF` | Latar halaman |
| Tinta | `#17323A` | Teks dan garis denah |
| Tegel | `#0F6B63` | Tombol utama, tautan, kamar **Tersedia** |
| Kuningan | `#C08A2E` | Kamar **Dipesan**, pengingat, gantungan kunci |
| Bata | `#A93A29` | **Terlambat**, keluhan baru, pesan gagal |
| Semen | `#566968` | Kamar **Terisi**, teks pendamping |

Bidang isian dan lembar kuitansi memakai putih.

**Keterbacaan** (hasil hitung kontras): tinta di dinding 12,0; putih di tegel 6,4; putih di bata 6,3; semen di dinding 5,2; tinta di kuningan 4,5. Kuningan **tidak dipakai sebagai warna teks** di latar terang (2,7).

Status selalu ditulis dengan kata, dan kamar terisi diberi arsir. Warna bukan satu-satunya pembeda.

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

Dirancang untuk HP dulu. Teks rata kiri. Lebar isi paling besar 1100 px.

**Beranda (HP)**

```
┌──────────────────────────┐
│ Kos Pondok Kenari  Masuk │
│ Contoh kos, data karangan│
│ Mulai Rp700.000 sebulan  │
│                          │
│ [Lantai 1] [Lantai 2]    │
│ ┌──┬──┬──┐   ┌────────┐  │
│ │01│02│03│   │ dapur  │  │
│ ├──┴──┴──┤   └────────┘  │
│ │ lorong │               │
│ ├──┬──┬──┤   parkir      │
│ │04│05│06│               │
│ └──┴──┴──┘               │
│ Tersedia Dipesan Terisi  │
├──────────────────────────┤
│ Kamar 03, Nyaman         │  lembar ini muncul
│ Rp1.200.000 sebulan      │  saat kamar diketuk
│ [ Pesan kamar ]          │
└──────────────────────────┘
```

Di laptop, rincian kamar berada di samping kanan denah.

**Penghuni: tagihan sebagai kuitansi**

```
┌──────────────────────────┐
│ Kamar 05                 │
│ Tagihan Februari         │
│ Rp1.285.500              │
│ Sewa          1.200.000  │
│ Listrik 57 kWh   85.500  │
│ Jatuh tempo 5 Februari   │
│ [ Bayar ]                │
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┤
│ Keluhan   [ Lapor ]      │
└──────────────────────────┘
```

**Pemilik**

```
┌─────────────────────────────────────────────┐
│ Bulan ini Rp9.400.000    10 dari 12 terisi  │
│ ┌ denah dengan status ─┐ ┌ perlu ditindak ┐ │
│ │ 01  02  03           │ │ 1 pesanan baru │ │
│ │ lorong               │ │ Kamar 02 telat │ │
│ │ 04  05  06           │ │ AC kamar 05    │ │
│ └──────────────────────┘ └────────────────┘ │
└─────────────────────────────────────────────┘
```

Di HP, daftar "perlu ditindak" berada di atas denah.

## 5. Unsur khas

- **Pelat nomor kamar:** persegi bersudut sedikit bulat, angka tebal, dua titik sekrup. Dipakai di denah, rincian, dan kuitansi.
- **Denah:** garis tinta tegas, digambar dengan SVG. Tiap kamar adalah tautan yang bisa dipilih dengan keyboard, dengan keterangan lengkap (nomor, tipe, harga, status) untuk pembaca layar. Tombol lantai menyebut jumlah kamar kosong.
- **Kuitansi:** lembar putih dengan garis sobek, dan cap "Lunas" setelah dibayar.
- **Gambar kamar:** ilustrasi buatan sendiri per tipe, bukan foto orang lain.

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

| Pilihan umum | Diganti dengan | Alasan |
|---|---|---|
| Foto besar di atas, lalu tiga kartu keunggulan | Denah kamar | Pertanyaan pertama pencari kos adalah kamar mana yang kosong |
| Deretan kartu kamar yang seragam | Kamar di posisinya pada denah | Letak kamar adalah informasi |
| Halaman pemilik berisi kotak-kotak angka | Denah yang sama, berisi status tagihan | Langsung terlihat kamar mana yang bermasalah |
| Latar gelap dengan aksen hijau-kuning seperti di video acuan | Warna dinding dan tegel | Videonya acuan alur, bukan tampilan |
