import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // window-washing.test.ts is a console script with no suite (run it with bun).
    exclude: [
      ...configDefaults.exclude,
      "src/__tests__/window-washing.test.ts",
    ],
    include: ["src/**/*.test.ts"],
  },
});
