// Bentuk database yang sama untuk PGlite (laptop) dan Neon (tayang).
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as skema from "./skema.ts";

export type Db = PgDatabase<PgQueryResultHKT, typeof skema>;
