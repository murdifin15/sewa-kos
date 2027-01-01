// Server untuk di laptop. Database disimpan di backend/.data.
import path from "node:path";
import { buatApp } from "./app.ts";
import { hariIniJakarta } from "./aturan/tanggal.ts";
import { bukaDb } from "./db/buka.ts";
import { isiBilaKosong } from "./db/contoh.ts";

const PORT = 4800;

const { db } = await bukaDb(path.join(import.meta.dirname, "..", ".data"));
if (await isiBilaKosong(db, hariIniJakarta())) {
  console.log("Data contoh sudah diisi.");
}

buatApp(db, process.env.CRON_SECRET).listen(PORT, "127.0.0.1", () => console.log(`Backend di http://127.0.0.1:${PORT}`));
