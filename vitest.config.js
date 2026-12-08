import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node",
    env: { NODE_ENV: "test", DAILY_MESSAGE_LIMIT: "5" },
    setupFiles: ["tests/setup.js"],
    // One in-memory MongoDB is shared, so test files run one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
