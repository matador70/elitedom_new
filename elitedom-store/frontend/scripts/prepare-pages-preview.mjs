// Modify only the ephemeral Actions checkout for a public, frontend-only preview.
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.PAGES_BASE || "/elitedom-NEW/";
if (!/^\/[A-Za-z0-9._/-]*\/$/.test(base)) throw new Error("Invalid Pages base");
async function replaceFile(file, transform) {
  const before = await readFile(file, "utf8");
  const after = transform(before);
  await writeFile(file, after);
}

await replaceFile("src/router.tsx", (source) => {
  if (!source.includes("createBrowserRouter([")) throw new Error("Router shape changed");
  return source.replaceAll("createBrowserRouter", "createHashRouter");
});

await mkdir("public", { recursive: true });
await writeFile("public/preview-placeholder.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" rx="24" fill="#17212b"/><g stroke="#7d98ae" stroke-width="5" fill="none"><rect x="218" y="112" width="204" height="143" rx="10"/><path d="M260 280h120M320 255v25"/><path d="m242 226 48-50 34 35 30-28 44 43"/></g><text x="320" y="330" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#b8c5d0">DEMO · IMAGE UNAVAILABLE</text></svg>');
const placeholder = base + "preview-placeholder.svg";
async function patchAssets(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) await patchAssets(file);
    else if (/\.(tsx?|css)$/.test(file)) {
      await replaceFile(file, (source) => source.replace(/\/(?:template\/images|images)\/[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp|svg|avif)/gi, placeholder));
    }
  }
}
await patchAssets("src");
await replaceFile("src/lib/catalog.ts", (source) => {
  const pattern = /const templateImage = \(path: string\) => [^\n]+;/;
  if (!pattern.test(source)) throw new Error("Catalogue asset helper changed");
  return source.replace(pattern, 'const templateImage = (_path: string) => "' + placeholder + '";');
});

await replaceFile("index.html", (source) => source
  .replace("<head>", '<head>\n    <meta name="robots" content="noindex,nofollow" />\n    <meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; form-action \'none\'; object-src \'none\'" />')
  .replace('<div id="root"></div>', '<aside style="position:relative;z-index:9999;padding:10px 16px;background:#f6d66b;color:#17212b;text-align:center;font:600 13px system-ui">ELITEDOM — DEMO PREVIEW / معاينة تجريبية · لا يوجد شراء أو دفع حقيقي · الصور بديلة</aside><div id="root"></div>'));
