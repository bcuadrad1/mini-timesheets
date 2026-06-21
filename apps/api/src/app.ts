import { Hono } from "hono";
import { employeeRoutes } from "./routes/employees";
import { timeEntryRoutes } from "./routes/timeEntries";
import { weeklySummaryRoutes } from "./routes/weeklySummary";
import { approvalRoutes } from "./routes/approvals";

export const app = new Hono();

app.route("/employees", employeeRoutes);
app.route("/time-entries", timeEntryRoutes);
app.route("/weekly-summary", weeklySummaryRoutes);
app.route("/weekly-approvals", approvalRoutes);
