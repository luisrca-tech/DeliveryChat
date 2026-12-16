import { statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type PluginOption } from "vite";
import viteTsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

// nitro resolves its own install of the same vite version (a separate bun
// peer-dependency copy), so its Plugin type is nominally distinct from ours
// even though the objects are identical at runtime.
const nitroPlugins = nitro() as PluginOption;

const adminDir = dirname(fileURLToPath(import.meta.url));

function faviconHrefWithMtime(): string {
  try {
    const p = resolve(adminDir, "public/favicon.ico");
    return `/favicon.ico?v=${String(statSync(p).mtimeMs)}`;
  } catch {
    return "/favicon.ico";
  }
}

const config = defineConfig({
  define: {
    "import.meta.env.VITE_FAVICON_HREF": JSON.stringify(faviconHrefWithMtime()),
  },
  plugins: [
    devtools({
      eventBusConfig: {
        enabled: false,
      },
    }),
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    nitroPlugins,
  ],
  resolve: {
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
  },
  envPrefix: ["VITE_", "PUBLIC_"],
});

export default config;
