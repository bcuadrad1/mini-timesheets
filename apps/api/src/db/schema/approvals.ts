import {
  sqliteTable,
  text,
  integer,
  unique,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { employees } from "./employees";

export const approvals = sqliteTable(
  "approvals",
  {
    id: text("id")
      .primaryKey()
      .default(sql`(lower(hex(randomblob(16))))`),

    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id),

    weekStart: text("week_start").notNull(),

    status: text("status", {
      enum: ["PENDING", "APPROVED", "REJECTED"],
    }).notNull(),

    createdAt: integer("created_at", {
      mode: "timestamp",
    }).notNull(),

    updatedAt: integer("updated_at", {
      mode: "timestamp",
    }).notNull(),
  },
  (table) => [
  unique("approvals_employee_week_unique").on(
    table.employeeId,
    table.weekStart
  )]
);