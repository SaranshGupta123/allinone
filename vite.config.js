import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api/wallpapers": {
        target: "https://wallhaven.cc",
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL(path, "http://localhost");
          const q = (url.searchParams.get("q") || "hinata hyuga").trim().slice(0, 80);
          const page = Math.min(20, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
          const categories = (url.searchParams.get("categories") || "110").replace(/[^01]/g, "").slice(0, 3) || "110";
          const qs = new URLSearchParams({
            q,
            purity: "100",
            categories,
            sorting: "relevance",
            page: String(page),
          });
          return `/api/v1/search?${qs.toString()}`;
        },
      },
    },
  },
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
