// Di laptop memakai PGlite: PostgreSQL yang jalan di dalam Node.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Db } from "./jenis.ts";
import * as skema from "./skema.ts";

export const MIGRASI = path.join(import.meta.dirname, "..", "..", "drizzle");

/** Tanpa folder, database hanya ada di memori (dipakai saat pengujian). */
export async function bukaDb(folder?: string): Promise<{ db: Db; tutup: () => Promise<void> }> {
  if (folder) await mkdir(folder, { recursive: true });
  const klien = new PGlite(folder);
  const db = drizzle(klien, { schema: skema });
  await migrate(db, { migrationsFolder: MIGRASI });
  return { db, tutup: () => klien.close() };
}
