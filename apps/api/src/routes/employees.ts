import { Hono } from "hono";
import { db } from "../db";
import { eq, isNull } from "drizzle-orm";
import { employeeSchema } from "@mini-timesheets/shared/schemas";
import { employees } from "../db/schema/employees";

export const employeeRoutes = new Hono();

employeeRoutes.post("/", async (c) => {
  const body = await c.req.json();

  const result =
    employeeSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid employee",
      },
      400
    );
  }

  const now = new Date();

  const employee = await db
    .insert(employees)
    .values({
      ...result.data,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return c.json(employee[0], 201);
});

employeeRoutes.get("/", async (c) => {
  const showInactive =
    c.req.query("showInactive");

  const result =
    showInactive === "true"
      ? await db.select().from(employees)
      : await db
          .select()
          .from(employees)
          .where(
            isNull(employees.deactivatedAt)
          );

  return c.json(result);
});

employeeRoutes.put("/:id", async (c) => {
  const id = c.req.param("id");

  const body = await c.req.json();

  const result =
    employeeSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid employee",
      },
      400
    );
  }

  await db
    .update(employees)
    .set({
      ...result.data,
      updatedAt: new Date(),
    })
    .where(eq(employees.id, id));

  return c.json({
    success: true,
  });
});

employeeRoutes.patch(
  "/:id/reactivate",
  async (c) => {
    const id = c.req.param("id");

    await db
      .update(employees)
      .set({
        deactivatedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id));

    return c.json({
      success: true,
    });
  }
);

employeeRoutes.patch(
  "/:id/deactivate",
  async (c) => {
    const id = c.req.param("id");

    await db
      .update(employees)
      .set({
        deactivatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id));

    return c.json({
      success: true,
    });
  }
);