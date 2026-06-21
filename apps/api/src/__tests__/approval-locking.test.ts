import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { unlinkSync, existsSync } from "fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db, closeDb } from "../db";
import { app } from "../app";

const TEST_DB = process.env.BETTER_SQLITE3_DB!;

beforeAll(() => {
  migrate(db, { migrationsFolder: "./drizzle" });
});

afterAll(() => {
  closeDb();
  if (existsSync(TEST_DB)) {
    unlinkSync(TEST_DB);
  }
});

describe("approval locking", () => {
  it("blocks editing and deleting time entries after weekly approval", async () => {
    const employeeRes = await app.request("/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Jane",
        lastName: "Doe",
        hourlyRate: 22.5,
      }),
    });

    expect(employeeRes.status).toBe(201);
    const employee = await employeeRes.json();

    const entryRes = await app.request("/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-15",
        hours: 8,
      }),
    });

    expect(entryRes.status).toBe(201);
    const entry = await entryRes.json();

    const approvalRes = await app.request("/weekly-approvals/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        weekStart: "2026-06-15",
      }),
    });

    expect(approvalRes.status).toBe(200);

    const editRes = await app.request(`/time-entries/${entry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-15",
        hours: 7,
      }),
    });

    expect(editRes.status).toBe(409);
    expect(await editRes.json()).toMatchObject({
      code: "WEEK_APPROVED",
      message: "Cannot modify time entries for an approved week",
    });

    const deleteRes = await app.request(`/time-entries/${entry.id}`, {
      method: "DELETE",
    });

    expect(deleteRes.status).toBe(409);
    expect(await deleteRes.json()).toMatchObject({
      code: "WEEK_APPROVED",
      message: "Cannot modify time entries for an approved week",
    });
  });
});
