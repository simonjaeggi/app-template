import { themeScript } from "@bottomstearablesesameremover/tokens";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import pkg from "./package.json" with { type: "json" };

/** Puts the saved palette and light/dark mode on <html> before the first paint (choice kept in this browser). */
const theme = (): Plugin => ({
  name: "theme-script",
  transformIndexHtml: () => [
    { tag: "script", children: themeScript({ storageKey: `${pkg.name}-theme` }), injectTo: "head-prepend" },
  ],
});

// Two builds from one config:
// - `vite build`: the pages → dist/client (static files).
// - `vite build --ssr`: the server → dist/server, one self-contained bundle per entry, so it runs with plain `node`
//   and as a Vercel Function without node_modules.
export default defineConfig(({ isSsrBuild }) =>
  isSsrBuild
    ? {
        build: {
          ssr: true,
          outDir: "dist/server",
          target: "node26",
          rolldownOptions: {
            input: { main: "src/server/main.ts", vercel: "src/server/vercel.ts" },
            // PGlite is for development only; pg's optional native and Cloudflare bindings are never loaded.
            external: [/^@electric-sql\/pglite/, "pg-native", "pg-cloudflare"],
          },
        },
        ssr: { noExternal: true, target: "node" },
      }
    : {
        plugins: [
          tanstackRouter({
            target: "react",
            autoCodeSplitting: true,
            routesDirectory: "src/client/routes",
            generatedRouteTree: "src/client/routeTree.gen.ts",
          }),
          react(),
          tailwindcss(),
          theme(),
        ],
        resolve: { tsconfigPaths: true }, // "@/…" is src/client/… (tsconfig.json), as shadcn expects
        build: { outDir: "dist/client" },
        server: { proxy: { "/api": `http://localhost:${process.env.API_PORT ?? 3000}` } },
      },
);
