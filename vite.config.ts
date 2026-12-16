import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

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
        ],
        build: { outDir: "dist/client" },
        server: { proxy: { "/api": `http://localhost:${process.env.API_PORT ?? 3000}` } },
      },
);
