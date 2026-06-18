import {
  sqliteTable,
  text,
  real,
  integer,
} from "drizzle-orm/sqlite-core";
import { v4 as uuid } from "uuid";
import { sql } from "drizzle-orm";


export const employees = sqliteTable("employees", {
  id: text("id")
  .primaryKey()
  .default(sql`(lower(hex(randomblob(16))))`),

  firstName: text("first_name").notNull(),

  lastName: text("last_name").notNull(),

  hourlyRate: real("hourly_rate").notNull(),

  createdAt: integer("created_at", {
    mode: "timestamp",
  }).notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp",
  }).notNull(),

  deactivatedAt: integer("deactivated_at", {
    mode: "timestamp",
  }),
});