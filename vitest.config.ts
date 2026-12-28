import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(here, "src"),
      "server-only": path.resolve(here, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    setupFiles: [path.resolve(here, "tests/setup.ts")],
    include: ["tests/unit/**/*.test.ts"],
  },
});
