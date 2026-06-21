import { Hono } from "hono";
import { db } from "../db";
import { employees } from "../db/schema/employees";
import { timeEntries } from "../db/schema/timeEntries";
import { approvals } from "../db/schema/approvals";
import { and, eq } from "drizzle-orm";
import { calculateWeeklySummary } from "@mini-timesheets/shared/calculations";

export const weeklySummaryRoutes = new Hono();

function getWeekEnd(weekStart: string) {
  const parts = weekStart.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  date.setDate(date.getDate() + 6);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

      const [approval] = await db
        .select()
        .from(approvals)
        .where(
          and(
            eq(approvals.employeeId, employee.id),
            eq(approvals.weekStart, weekStart)
          )
        )
        .limit(1);

      return {
        employeeId: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        hourlyRate: employee.hourlyRate,
        status: employee.deactivatedAt ? "INACTIVE" : "ACTIVE",
        approvalStatus: approval?.status ?? null,
        weekStart,
        weekEnd,
        ...summary,
      };
    })
  );

  return c.json(result);
});