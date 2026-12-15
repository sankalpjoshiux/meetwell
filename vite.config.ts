import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base "./" lets the build work from any static host path (GitHub Pages, Netlify, a folder).
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "node", env: { TZ: "UTC" } },
});
