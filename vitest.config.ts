import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    include: ["lib/**/*.test.ts"],
    environment: "node",
    // There are no tests yet; drop this once the first suite lands.
    passWithNoTests: true,
  },
});
