// Menguji jalur tayang: driver Postgres sungguhan, dengan PGlite berperan sebagai server.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { daftarKamar } from "../src/data/kamar.ts";
import { MIGRASI } from "../src/db/buka.ts";
import { isiBilaKosong } from "../src/db/contoh.ts";
import { bukaNeon } from "../src/db/neon.ts";

const server = new PGLiteSocketServer({ db: new PGlite(), host: "127.0.0.1", port: 0 });
let neon: ReturnType<typeof bukaNeon>;

beforeAll(async () => {
  await server.start();
  neon = bukaNeon(`postgresql://postgres@${server.getServerConn()}/postgres`);
  neon.kolam.options.max = 1; // PGlite hanya melayani satu sambungan
  await migrate(neon.db, { migrationsFolder: MIGRASI });
}, 60_000);

afterAll(async () => {
  await neon.kolam.end();
  await server.stop();
});

describe("database saat tayang", () => {
  it("diisi sekali saja", async () => {
    expect(await isiBilaKosong(neon.db, "2027-01-10")).toBe(true);
    expect(await isiBilaKosong(neon.db, "2027-01-10")).toBe(false);
    expect(await daftarKamar(neon.db)).toHaveLength(12);
  });
});
