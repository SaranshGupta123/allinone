import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { handleWallpapersSearch } from "./functions/api/wallpapers.js";

function localWallpapersApiPlugin() {
  return {
    name: "local-wallpapers-api",
    configureServer(server) {
      server.middlewares.use("/api/wallpapers", async (req, res) => {
        try {
          const url = new URL(req.url || "/", "http://localhost");
          const q = url.searchParams.get("q") || "hinata hyuga";
          const tag = url.searchParams.get("tag") || "";
          const page = url.searchParams.get("page") || "1";
          const payload = await handleWallpapersSearch(q, tag, page);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(payload));
        } catch (err) {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ items: [], hasMore: false, error: err?.message || "Error" }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localWallpapersApiPlugin()],
  build: {
    target: "es2020",
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-dom") || id.includes("node_modules/react/")) {
            return "react-vendor";
          }
          if (id.includes("node_modules/react-icons") || id.includes("node_modules/lucide-react")) {
            return "icons-vendor";
          }
        },
      },
    },
  },
});
