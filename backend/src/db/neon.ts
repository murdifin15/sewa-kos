// Database saat tayang: PostgreSQL di Neon.
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as skema from "./skema.ts";

export function bukaNeon(alamat: string) {
  const kolam = new Pool({ connectionString: alamat });
  return { db: drizzle({ client: kolam, schema: skema }), kolam };
}
