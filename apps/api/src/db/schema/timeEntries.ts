import {
  sqliteTable,
  text,
  real,
  integer,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { employees } from "./employees";

export const timeEntries = sqliteTable("time_entries", {
  id: text("id")
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),

  employeeId: text("employee_id")
    .notNull()
    .references(() => employees.id),

  date: text("date").notNull(),

  hours: real("hours").notNull(),

  createdAt: integer("created_at", {
    mode: "timestamp",
  }).notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp",
  }).notNull(),
});