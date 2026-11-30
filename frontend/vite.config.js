import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // "mpa": a missing file (such as deployment.json before the first deploy) returns 404
  // instead of falling back to index.html.
  appType: "mpa",
  server: { port: 5173, strictPort: true },
});
