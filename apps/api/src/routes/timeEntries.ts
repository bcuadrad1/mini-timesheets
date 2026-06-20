import { Hono } from "hono";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { timeEntrySchema } from "@mini-timesheets/shared/schemas";
import { employees } from "../db/schema/employees";
import { timeEntries } from "../db/schema/timeEntries";

export const timeEntryRoutes = new Hono();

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
    return c.json(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid time entry",
      },
      400
    );
  }

  const employee = await db
    .select()
    .from(employees)
    .where(eq(employees.id, result.data.employeeId))
    .limit(1);

  if (!employee[0]) {
    return c.json(
      {
        code: "EMPLOYEE_NOT_FOUND",
        message: "Employee not found",
      },
      404
    );
  }

  if (employee[0].deactivatedAt) {
    return c.json(
      {
        code: "EMPLOYEE_INACTIVE",
        message: "Cannot log time for inactive employee",
      },
      400
    );
  }

  const now = new Date();

  await db.insert(timeEntries).values({
    ...result.data,
    createdAt: now,
    updatedAt: now,
  });

  return c.json(
    {
      success: true,
    },
    201
  );
});

timeEntryRoutes.put("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();

  const result = timeEntrySchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid time entry",
      },
      400
    );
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

  await db
    .delete(timeEntries)
    .where(eq(timeEntries.id, id));

  return c.json({
    success: true,
  });
});