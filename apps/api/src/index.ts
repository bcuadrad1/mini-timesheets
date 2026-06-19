import { Hono } from "hono";
import { employeeRoutes } from "./routes/employees";

const app = new Hono();

app.route("/employees", employeeRoutes);

export default app;