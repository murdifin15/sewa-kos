CREATE TYPE "public"."jenis_keluhan" AS ENUM('listrik', 'air', 'ac', 'perabot', 'lainnya');--> statement-breakpoint
CREATE TYPE "public"."peran" AS ENUM('pemilik', 'penghuni');--> statement-breakpoint
CREATE TYPE "public"."status_keluhan" AS ENUM('baru', 'dikerjakan', 'selesai');--> statement-breakpoint
CREATE TYPE "public"."status_pesanan" AS ENUM('baru', 'diterima', 'ditolak', 'jadi');--> statement-breakpoint
CREATE TYPE "public"."status_tagihan" AS ENUM('belum', 'lunas');--> statement-breakpoint
CREATE TABLE "hunian" (
	"id" serial PRIMARY KEY NOT NULL,
	"kamar_id" integer NOT NULL,
	"pengguna_id" integer NOT NULL,
	"pesanan_id" integer,
	"tanggal_masuk" date NOT NULL,
	"tanggal_keluar" date,
	"harga_sewa" integer NOT NULL,
	"uang_muka" integer DEFAULT 0 NOT NULL,
	"kontrak_disetujui_pada" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "kamar" (
	"id" serial PRIMARY KEY NOT NULL,
	"nomor" text NOT NULL,
	"lantai" integer NOT NULL,
	"tipe_id" integer NOT NULL,
	CONSTRAINT "kamar_nomor_unique" UNIQUE("nomor")
);
--> statement-breakpoint
CREATE TABLE "keluhan" (
	"id" serial PRIMARY KEY NOT NULL,
	"hunian_id" integer NOT NULL,
	"jenis" "jenis_keluhan" NOT NULL,
	"keterangan" text NOT NULL,
	"status" "status_keluhan" DEFAULT 'baru' NOT NULL,
	"teknisi" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meteran" (
	"id" serial PRIMARY KEY NOT NULL,
	"kamar_id" integer NOT NULL,
	"bulan" date NOT NULL,
	"angka" integer NOT NULL,
	CONSTRAINT "meteran_kamar_bulan" UNIQUE("kamar_id","bulan")
);
--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama_pengguna" text NOT NULL,
	"nama" text NOT NULL,
	"peran" "peran" NOT NULL,
	"sandi_acak" text NOT NULL,
	CONSTRAINT "pengguna_nama_pengguna_unique" UNIQUE("nama_pengguna")
);
--> statement-breakpoint
CREATE TABLE "pengingat" (
	"id" serial PRIMARY KEY NOT NULL,
	"tagihan_id" integer NOT NULL,
	"pesan" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pengingat_tagihan_id_unique" UNIQUE("tagihan_id")
);
--> statement-breakpoint
CREATE TABLE "pesanan" (
	"id" serial PRIMARY KEY NOT NULL,
	"kamar_id" integer NOT NULL,
	"nama" text NOT NULL,
	"telepon" text NOT NULL,
	"tanggal_masuk" date NOT NULL,
	"uang_muka" integer NOT NULL,
	"status" "status_pesanan" DEFAULT 'baru' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesi" (
	"id" text PRIMARY KEY NOT NULL,
	"pengguna_id" integer NOT NULL,
	"kedaluwarsa" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tagihan" (
	"id" serial PRIMARY KEY NOT NULL,
	"hunian_id" integer NOT NULL,
	"periode" date NOT NULL,
	"sewa" integer NOT NULL,
	"kwh" integer NOT NULL,
	"listrik" integer NOT NULL,
	"potongan_uang_muka" integer DEFAULT 0 NOT NULL,
	"total" integer NOT NULL,
	"jatuh_tempo" date NOT NULL,
	"status" "status_tagihan" DEFAULT 'belum' NOT NULL,
	"dibayar_pada" timestamp with time zone,
	"cara_bayar" text,
	CONSTRAINT "tagihan_hunian_periode" UNIQUE("hunian_id","periode")
);
--> statement-breakpoint
CREATE TABLE "tipe_kamar" (
	"id" serial PRIMARY KEY NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"harga" integer NOT NULL,
	"ukuran" text NOT NULL,
	"fasilitas" jsonb NOT NULL,
	CONSTRAINT "tipe_kamar_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
ALTER TABLE "hunian" ADD CONSTRAINT "hunian_kamar_id_kamar_id_fk" FOREIGN KEY ("kamar_id") REFERENCES "public"."kamar"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunian" ADD CONSTRAINT "hunian_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunian" ADD CONSTRAINT "hunian_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kamar" ADD CONSTRAINT "kamar_tipe_id_tipe_kamar_id_fk" FOREIGN KEY ("tipe_id") REFERENCES "public"."tipe_kamar"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keluhan" ADD CONSTRAINT "keluhan_hunian_id_hunian_id_fk" FOREIGN KEY ("hunian_id") REFERENCES "public"."hunian"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meteran" ADD CONSTRAINT "meteran_kamar_id_kamar_id_fk" FOREIGN KEY ("kamar_id") REFERENCES "public"."kamar"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengingat" ADD CONSTRAINT "pengingat_tagihan_id_tagihan_id_fk" FOREIGN KEY ("tagihan_id") REFERENCES "public"."tagihan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesanan" ADD CONSTRAINT "pesanan_kamar_id_kamar_id_fk" FOREIGN KEY ("kamar_id") REFERENCES "public"."kamar"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tagihan" ADD CONSTRAINT "tagihan_hunian_id_hunian_id_fk" FOREIGN KEY ("hunian_id") REFERENCES "public"."hunian"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hunian_aktif_per_kamar" ON "hunian" USING btree ("kamar_id") WHERE "hunian"."tanggal_keluar" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "pesanan_aktif_per_kamar" ON "pesanan" USING btree ("kamar_id") WHERE "pesanan"."status" in ('baru','diterima');