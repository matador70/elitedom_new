import { mkdir, writeFile } from "node:fs/promises";
await mkdir("public", { recursive: true });
await writeFile("public/robots.txt", "User-agent: *\nDisallow: /\n");
await writeFile("public/.nojekyll", "");
