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

describe("duplicate time entry rejection", () => {
  it("returns 409 DUPLICATE_ENTRY when creating a second entry for the same employee and date", async () => {
    const employeeRes = await app.request("/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Alice",
        lastName: "Smith",
        hourlyRate: 20,
      }),
    });
    expect(employeeRes.status).toBe(201);
    const employee = await employeeRes.json();

    const entryRes = await app.request("/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-01",
        hours: 8,
      }),
    });
    expect(entryRes.status).toBe(201);

    const duplicateRes = await app.request("/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-01",
        hours: 4,
      }),
    });
    expect(duplicateRes.status).toBe(409);
    expect(await duplicateRes.json()).toMatchObject({
      code: "DUPLICATE_ENTRY",
      message: expect.any(String),
    });
  });
});

describe("inactive employee blocks time entry creation", () => {
  it("returns 400 EMPLOYEE_INACTIVE when creating a time entry for a deactivated employee", async () => {
    const employeeRes = await app.request("/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Bob",
        lastName: "Jones",
        hourlyRate: 25,
      }),
    });
    expect(employeeRes.status).toBe(201);
    const employee = await employeeRes.json();

    const deactivateRes = await app.request(`/employees/${employee.id}/deactivate`, {
      method: "PATCH",
    });
    expect(deactivateRes.status).toBe(200);

    const entryRes = await app.request("/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-01",
        hours: 8,
      }),
    });
    expect(entryRes.status).toBe(400);
    expect(await entryRes.json()).toMatchObject({
      code: "EMPLOYEE_INACTIVE",
      message: expect.any(String),
    });
  });
});

describe("rejected week allows editing", () => {
  it("allows editing a time entry when the week is rejected (not approved)", async () => {
    const employeeRes = await app.request("/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Carol",
        lastName: "Brown",
        hourlyRate: 30,
      }),
    });
    expect(employeeRes.status).toBe(201);
    const employee = await employeeRes.json();

    const entryRes = await app.request("/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-08",
        hours: 8,
      }),
    });
    expect(entryRes.status).toBe(201);
    const entry = await entryRes.json();

    const rejectRes = await app.request("/weekly-approvals/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        weekStart: "2026-06-08",
      }),
    });
    expect(rejectRes.status).toBe(200);

    const editRes = await app.request(`/time-entries/${entry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.id,
        date: "2026-06-08",
        hours: 6,
      }),
    });
    expect(editRes.status).toBe(200);
    expect(await editRes.json()).toMatchObject({ success: true });
  });
});

describe("spanish API error response", () => {
  it("returns the error message in Spanish when Accept-Language is es", async () => {
    const res = await app.request("/time-entries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept-Language": "es",
      },
      body: JSON.stringify({
        employeeId: "",
        date: "2026-06-01",
        hours: 8,
      }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toMatchObject({
      code: "INVALID_TIME_ENTRY",
      message: "Registro de tiempo inválido",
    });
  });
});
