import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    // Proxy siap digunakan ketika beralih ke mode integrasi (VITE_DATA_MODE=api)
    proxy: {
      "/auth": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
      "/sga-profile": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
      "/ukm-profile": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
      "/cakfest": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
