import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const frontendRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    {
      name: "elitedom-preview-robots",
      transformIndexHtml() {
        return process.env.VITE_STATIC_PREVIEW === "true"
          ? [{ tag: "meta", attrs: { name: "robots", content: "noindex,nofollow" }, injectTo: "head" }]
          : [];
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(frontendRoot, "src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
