import { Hono } from "hono";
import { db } from "../db";
import { and, eq } from "drizzle-orm";
import { timeEntrySchema } from "@mini-timesheets/shared/schemas";
import { getWeekStart } from "@mini-timesheets/shared/dates";
import { employees } from "../db/schema/employees";
import { timeEntries } from "../db/schema/timeEntries";
import { approvals } from "../db/schema/approvals";
import { apiError } from "../i18n";

export const timeEntryRoutes = new Hono();

async function isWeekApproved(employeeId: string, dateString: string) {
  const parts = dateString.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const weekStart = getWeekStart(date);

  const approval = await db
    .select()
    .from(approvals)
    .where(
      and(
        eq(approvals.employeeId, employeeId),
        eq(approvals.weekStart, weekStart),
        eq(approvals.status, "APPROVED")
      )
    )
    .limit(1);

  return approval.length > 0;
}

timeEntryRoutes.get("/", async (c) => {
  const employeeId = c.req.query("employeeId");

  const result = employeeId
    ? await db
        .select()
        .from(timeEntries)
        .where(eq(timeEntries.employeeId, employeeId))
    : await db.select().from(timeEntries);

  return c.json(result);
});

timeEntryRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const result = timeEntrySchema.safeParse(body);

  if (!result.success) {
    return apiError(c, "INVALID_TIME_ENTRY", 400);
  }

  const employee = await db
    .select()
    .from(employees)
    .where(eq(employees.id, result.data.employeeId))
    .limit(1);

  if (!employee[0]) {
    return apiError(c, "EMPLOYEE_NOT_FOUND", 404);
  }

  if (employee[0].deactivatedAt) {
    return apiError(c, "EMPLOYEE_INACTIVE", 400);
  }

  const weekApproved = await isWeekApproved(
    result.data.employeeId,
    result.data.date
  );

  if (weekApproved) {
    return apiError(c, "WEEK_APPROVED", 400);
  }

  const existing = await db
    .select()
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.employeeId, result.data.employeeId),
        eq(timeEntries.date, result.data.date)
      )
    )
    .limit(1);

  if (existing[0]) {
    return apiError(c, "DUPLICATE_ENTRY", 409);
  }

  const now = new Date();

    const inserted = await db
    .insert(timeEntries)
    .values({
        ...result.data,
        createdAt: now,
        updatedAt: now,
    })
    .returning();

    return c.json(inserted[0], 201);
});

timeEntryRoutes.put("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();

  const result = timeEntrySchema.safeParse(body);

  if (!result.success) {
    return apiError(c, "INVALID_TIME_ENTRY", 409);
  }

  const existingEntry = await db
    .select()
    .from(timeEntries)
    .where(eq(timeEntries.id, id))
    .limit(1);

  if (!existingEntry[0]) {
    return apiError(c, "TIME_ENTRY_NOT_FOUND", 404);
  }

  const currentWeekApproved = await isWeekApproved(
    existingEntry[0].employeeId,
    existingEntry[0].date
  );

  const newWeekApproved = await isWeekApproved(
    result.data.employeeId,
    result.data.date
  );

  if (currentWeekApproved || newWeekApproved) {
    return apiError(c, "WEEK_APPROVED", 409);
  }

  const existingDuplicate = await db
    .select()
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.employeeId, result.data.employeeId),
        eq(timeEntries.date, result.data.date)
      )
    )
    .limit(1);

  if (existingDuplicate[0] && existingDuplicate[0].id !== id) {
    return apiError(c, "DUPLICATE_ENTRY", 409);
  }

  const now = new Date();

  await db
    .update(timeEntries)
    .set({
      ...result.data,
      updatedAt: now,
    })
    .where(eq(timeEntries.id, id));

  return c.json({
    success: true,
  });
});

timeEntryRoutes.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const existingEntry = await db
    .select()
    .from(timeEntries)
    .where(eq(timeEntries.id, id))
    .limit(1);

  if (!existingEntry[0]) {
    return apiError(c, "TIME_ENTRY_NOT_FOUND", 409);
  }

  const weekApproved = await isWeekApproved(
    existingEntry[0].employeeId,
    existingEntry[0].date
  );

  if (weekApproved) {
    return apiError(c, "WEEK_APPROVED", 409);
  }

  await db.delete(timeEntries).where(eq(timeEntries.id, id));

  return c.json({
    success: true,
  });
});