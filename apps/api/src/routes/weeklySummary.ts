import { Hono } from "hono";
import { db } from "../db";
import { employees } from "../db/schema/employees";
import { timeEntries } from "../db/schema/timeEntries";
import { eq } from "drizzle-orm";
import { calculateWeeklySummary } from "@mini-timesheets/shared/calculations";

export const weeklySummaryRoutes = new Hono();

function getWeekEnd(weekStart: string) {
  const date = new Date(`${weekStart}T00:00:00`);
  date.setDate(date.getDate() + 6);
  return date.toISOString().slice(0, 10);
}

weeklySummaryRoutes.get("/", async (c) => {
  const weekStart = c.req.query("weekStart");

  if (!weekStart) {
    return c.json(
      {
        code: "VALIDATION_ERROR",
        message: "weekStart is required",
      },
      400
    );
  }

  const weekEnd = getWeekEnd(weekStart);

  const allEmployees = await db.select().from(employees);

  const result = await Promise.all(
    allEmployees.map(async (employee) => {
      const entries = await db
        .select()
        .from(timeEntries)
        .where(
          eq(timeEntries.employeeId, employee.id)
        );

      const weekEntries = entries.filter(
        (entry) =>
          entry.date >= weekStart &&
          entry.date <= weekEnd
      );

      const totalHours = weekEntries.reduce(
        (sum, entry) => sum + entry.hours,
        0
      );

      const summary = calculateWeeklySummary(
        totalHours,
        employee.hourlyRate
      );

      return {
        employeeId: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        hourlyRate: employee.hourlyRate,
        status: employee.deactivatedAt ? "INACTIVE" : "ACTIVE",
        weekStart,
        weekEnd,
        ...summary,
      };
    })
  );

  return c.json(result);
});