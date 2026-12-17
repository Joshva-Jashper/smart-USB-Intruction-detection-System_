import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// The Flask servers (server.py / server_linux.py) only serve one file at "/":
// the project-root index.html. So the dashboard is built as ONE self-contained
// HTML file (JS, CSS and fonts inlined) and written straight to the project root.
// No backend change is needed.
const API_TARGET = process.env.VITE_API_TARGET ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
  },
  server: {
    // `npm run dev` proxies the real Flask API, so the dev UI talks to the live backend.
    proxy: {
      "/devices": { target: API_TARGET, changeOrigin: true },
      "/device": { target: API_TARGET, changeOrigin: true },
    },
  },
});
