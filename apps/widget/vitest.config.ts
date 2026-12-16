import { defineConfig, type ViteUserConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // See vite.config.ts: align the plugin type with the vite vitest resolves.
  plugins: [tsconfigPaths()] as ViteUserConfig["plugins"],
  test: {
    environment: "jsdom",
    include: ["embed-build/**/*.test.ts"],
  },
});
