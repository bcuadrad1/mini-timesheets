import { serve } from "@hono/node-server"
import { app } from "./app";

serve({
  fetch: app.fetch,
  port: 3000,
});

console.log("Mini Timesheets API running on http://localhost:3000");
