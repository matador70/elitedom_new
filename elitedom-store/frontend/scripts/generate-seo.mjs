import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnv } from "vite";

const mode = process.env.NODE_ENV === "production" ? "production" : "development";
const environment = loadEnv(mode, process.cwd(), "");
const siteUrl = (process.env.VITE_SITE_URL || environment.VITE_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const publicDirectory = join(process.cwd(), "public");

const preview = process.env.VITE_STATIC_PREVIEW === "true" || environment.VITE_STATIC_PREVIEW === "true";
const origin = new URL(siteUrl);
const indexable = !preview && origin.protocol === "https:" && !["localhost", "127.0.0.1"].includes(origin.hostname);
const escapeXml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const robots = indexable
  ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /auth\nDisallow: /cart\nDisallow: /checkout\nSitemap: ${siteUrl}/sitemap.xml\n`
  : "User-agent: *\nDisallow: /\n";
const urls = indexable ? [siteUrl + "/", siteUrl + "/catalog"] : [];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join("\n")}\n</urlset>\n`;

await mkdir(publicDirectory, { recursive: true });
await Promise.all([
  writeFile(join(publicDirectory, "robots.txt"), robots, "utf8"),
  writeFile(join(publicDirectory, "sitemap.xml"), sitemap, "utf8"),
]);

console.log(`Generated robots.txt and sitemap.xml for ${siteUrl}`);
