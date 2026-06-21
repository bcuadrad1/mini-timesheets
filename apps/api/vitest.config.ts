import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      BETTER_SQLITE3_DB: "./test.sqlite.db",
    },
    fileParallelism: false,
    pool: "forks",
  },
});
