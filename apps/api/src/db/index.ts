import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

const dbPath = process.env.BETTER_SQLITE3_DB || "./sqlite.db";
const sqlite = new Database(dbPath);

export const db = drizzle(sqlite);

export function closeDb() {
  sqlite.close();
}
