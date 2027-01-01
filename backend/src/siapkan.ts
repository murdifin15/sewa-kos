// Dijalankan saat build di Vercel: membuat tabel, lalu mengisi data contoh bila masih kosong.
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { hariIniJakarta } from "./aturan/tanggal.ts";
import { MIGRASI } from "./db/buka.ts";
import { isiBilaKosong } from "./db/contoh.ts";
import { bukaNeon } from "./db/neon.ts";

const alamat = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!alamat) {
  console.warn("Database belum disambungkan, tabel tidak disiapkan. Sambungkan Neon, lalu deploy ulang.");
} else {
  const { db, kolam } = bukaNeon(alamat);
  await migrate(db, { migrationsFolder: MIGRASI });
  const diisi = await isiBilaKosong(db, hariIniJakarta());
  console.log(diisi ? "Database disiapkan dan data contoh diisi." : "Database sudah siap.");
  await kolam.end();
}
