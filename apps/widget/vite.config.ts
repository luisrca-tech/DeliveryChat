import { statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type PluginOption } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const widgetDir = dirname(fileURLToPath(import.meta.url));

function faviconHrefWithMtime(): string {
  try {
    const p = resolve(widgetDir, "public/favicon.ico");
    return `/favicon.ico?v=${String(statSync(p).mtimeMs)}`;
  } catch {
    return "/favicon.ico";
  }
}

export default defineConfig({
  define: {
    "import.meta.env.VITE_FAVICON_HREF": JSON.stringify(faviconHrefWithMtime()),
  },
  // The root workspace hoists a newer vite whose Plugin type differs from this
  // app's vite; the plugins are runtime-compatible, so align the types here.
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()] as PluginOption[],
  server: {
    port: 3002,
  },
});
