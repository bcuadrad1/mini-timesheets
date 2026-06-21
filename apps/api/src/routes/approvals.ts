import { Hono } from "hono";
import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { approvals } from "../db/schema/approvals";

export const approvalRoutes = new Hono();

async function setApprovalStatus(
  employeeId: string,
  weekStart: string,
  status: "APPROVED" | "REJECTED"
) {
  const now = new Date();

  const existing = await db
    .select()
    .from(approvals)
    .where(
      and(
        eq(approvals.employeeId, employeeId),
        eq(approvals.weekStart, weekStart)
      )
    );

  if (existing.length > 0) {
    const [updated] = await db
      .update(approvals)
      .set({
        status,
        updatedAt: now,
      })
      .where(eq(approvals.id, existing[0].id))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(approvals)
    .values({
      employeeId,
      weekStart,
      status,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return created;
}

approvalRoutes.get("/", async (c) => {
  const all = await db.select().from(approvals);
  return c.json(all);
});

approvalRoutes.post("/approve", async (c) => {
  const body = await c.req.json();

  const approval = await setApprovalStatus(
    body.employeeId,
    body.weekStart,
    "APPROVED"
  );

  return c.json(approval);
});

approvalRoutes.post("/reject", async (c) => {
  const body = await c.req.json();

  const approval = await setApprovalStatus(
    body.employeeId,
    body.weekStart,
    "REJECTED"
  );

  return c.json(approval);
});