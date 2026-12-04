import { spawnSync } from "node:child_process";
if (!process.env.npm_execpath) throw new Error("Run npm run build:preview.");
const result = spawnSync(
  process.execPath,
  [
    process.env.npm_execpath,
    "run",
    "build",
    "--",
    "--base=/elitedom-NEW/",
    "--outDir=dist-preview",
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_STATIC_PREVIEW: "true",
      VITE_DEMO_CATALOG_FALLBACK: "false",
      VITE_API_URL: "https://preview-api.invalid/api/v1",
      VITE_SITE_URL: "https://mhmdwaelanwr.github.io/elitedom-NEW",
      VITE_ELECTRONIC_PAYMENTS_ENABLED: "false",
      VITE_GOOGLE_CLIENT_ID: "",
      VITE_APPLE_CLIENT_ID: "",
    },
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
