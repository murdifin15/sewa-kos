// Pintu masuk saat tayang. Di laptop yang dipakai server.ts.
import { attachDatabasePool } from "@vercel/functions";
import { buatApp } from "./app.ts";
import { bukaNeon } from "./db/neon.ts";

const alamat = process.env.DATABASE_URL;
if (!alamat) throw new Error("DATABASE_URL belum diisi. Sambungkan Neon di Vercel.");

const { db, kolam } = bukaNeon(alamat);
// Menutup sambungan yang menganggur sebelum fungsi dijeda.
attachDatabasePool(kolam);

export default buatApp(db, process.env.CRON_SECRET);
