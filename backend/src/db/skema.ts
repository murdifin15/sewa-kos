// Bentuk semua tabel. Uang disimpan sebagai rupiah bulat.
// Setelah mengubah file ini, jalankan: npm run migrasi -w backend
import { sql } from "drizzle-orm";
import {
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const peran = pgEnum("peran", ["pemilik", "penghuni"]);
export const statusPesanan = pgEnum("status_pesanan", ["baru", "diterima", "ditolak", "jadi"]);
export const statusTagihan = pgEnum("status_tagihan", ["belum", "lunas"]);
export const jenisKeluhan = pgEnum("jenis_keluhan", ["listrik", "air", "ac", "perabot", "lainnya"]);
export const statusKeluhan = pgEnum("status_keluhan", ["baru", "dikerjakan", "selesai"]);

export const tipeKamar = pgTable("tipe_kamar", {
  id: serial("id").primaryKey(),
  kode: text("kode").notNull().unique(),
  nama: text("nama").notNull(),
  harga: integer("harga").notNull(),
  ukuran: text("ukuran").notNull(),
  fasilitas: jsonb("fasilitas").$type<string[]>().notNull(),
});

export const kamar = pgTable("kamar", {
  id: serial("id").primaryKey(),
  nomor: text("nomor").notNull().unique(),
  lantai: integer("lantai").notNull(),
  tipeId: integer("tipe_id").notNull().references(() => tipeKamar.id),
});

export const pengguna = pgTable("pengguna", {
  id: serial("id").primaryKey(),
  namaPengguna: text("nama_pengguna").notNull().unique(),
  nama: text("nama").notNull(),
  peran: peran("peran").notNull(),
  sandiAcak: text("sandi_acak").notNull(),
});

export const sesi = pgTable("sesi", {
  id: text("id").primaryKey(), // hasil acak dari token, bukan tokennya
  penggunaId: integer("pengguna_id").notNull().references(() => pengguna.id, { onDelete: "cascade" }),
  kedaluwarsa: timestamp("kedaluwarsa", { withTimezone: true }).notNull(),
});

// Penghitung percobaan masuk. Disimpan di database karena ingatan server di Vercel tidak bertahan.
export const percobaanMasuk = pgTable("percobaan_masuk", {
  kunci: text("kunci").primaryKey(), // hasil acak dari alamat pengunjung dan nama pengguna
  jumlah: integer("jumlah").notNull(),
  sampai: timestamp("sampai", { withTimezone: true }).notNull(),
});

export const pesanan = pgTable(
  "pesanan",
  {
    id: serial("id").primaryKey(),
    kamarId: integer("kamar_id").notNull().references(() => kamar.id),
    nama: text("nama").notNull(),
    telepon: text("telepon").notNull(),
    tanggalMasuk: date("tanggal_masuk").notNull(),
    uangMuka: integer("uang_muka").notNull(),
    status: statusPesanan("status").notNull().default("baru"),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
  },
  // Satu kamar hanya boleh punya satu pesanan aktif, dijaga oleh database.
  (t) => [uniqueIndex("pesanan_aktif_per_kamar").on(t.kamarId).where(sql`${t.status} in ('baru','diterima')`)],
);

export const hunian = pgTable(
  "hunian",
  {
    id: serial("id").primaryKey(),
    kamarId: integer("kamar_id").notNull().references(() => kamar.id),
    penggunaId: integer("pengguna_id").notNull().references(() => pengguna.id),
    pesananId: integer("pesanan_id").references(() => pesanan.id),
    tanggalMasuk: date("tanggal_masuk").notNull(),
    tanggalKeluar: date("tanggal_keluar"),
    hargaSewa: integer("harga_sewa").notNull(),
    uangMuka: integer("uang_muka").notNull().default(0),
    kontrakDisetujuiPada: timestamp("kontrak_disetujui_pada", { withTimezone: true }),
  },
  (t) => [uniqueIndex("hunian_aktif_per_kamar").on(t.kamarId).where(sql`${t.tanggalKeluar} is null`)],
);

export const meteran = pgTable(
  "meteran",
  {
    id: serial("id").primaryKey(),
    kamarId: integer("kamar_id").notNull().references(() => kamar.id),
    bulan: date("bulan").notNull(), // selalu tanggal 1
    angka: integer("angka").notNull(),
  },
  (t) => [unique("meteran_kamar_bulan").on(t.kamarId, t.bulan)],
);

export const tagihan = pgTable(
  "tagihan",
  {
    id: serial("id").primaryKey(),
    hunianId: integer("hunian_id").notNull().references(() => hunian.id),
    periode: date("periode").notNull(), // tanggal 1 dari bulan yang ditagih
    sewa: integer("sewa").notNull(),
    kwh: integer("kwh").notNull(),
    listrik: integer("listrik").notNull(),
    potonganUangMuka: integer("potongan_uang_muka").notNull().default(0),
    total: integer("total").notNull(),
    jatuhTempo: date("jatuh_tempo").notNull(),
    status: statusTagihan("status").notNull().default("belum"),
    dibayarPada: timestamp("dibayar_pada", { withTimezone: true }),
    caraBayar: text("cara_bayar"),
  },
  (t) => [unique("tagihan_hunian_periode").on(t.hunianId, t.periode)],
);

export const pengingat = pgTable("pengingat", {
  id: serial("id").primaryKey(),
  tagihanId: integer("tagihan_id").notNull().unique().references(() => tagihan.id),
  pesan: text("pesan").notNull(),
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
});

export const keluhan = pgTable("keluhan", {
  id: serial("id").primaryKey(),
  hunianId: integer("hunian_id").notNull().references(() => hunian.id),
  jenis: jenisKeluhan("jenis").notNull(),
  keterangan: text("keterangan").notNull(),
  status: statusKeluhan("status").notNull().default("baru"),
  teknisi: text("teknisi"),
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
});
