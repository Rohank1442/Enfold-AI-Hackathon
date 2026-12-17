/* Configure the React build output and local FastAPI development proxy. */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Build assets into FastAPI's static directory for same-origin serving.
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", proxy: { "/api": { target: "http://127.0.0.1:8000", ws: true } } },
  build: { outDir: "app/static", emptyOutDir: true },
});
