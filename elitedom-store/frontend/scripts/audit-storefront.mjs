import assert from "node:assert/strict";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";

const output = "quality-evidence";
await mkdir(output, { recursive: true });
const assets = await readdir("dist-preview/assets");
const bundles = [];
for (const name of assets.filter((file) => /\.(js|css)$/.test(file))) {
  const bytes = await readFile("dist-preview/assets/" + name);
  bundles.push({ name, bytes: bytes.length, gzipBytes: gzipSync(bytes).length });
}
const entry = bundles.filter((asset) => /^index-.*\.(js|css)$/.test(asset.name));
assert.ok(entry.some((asset) => asset.name.endsWith(".js")));
assert.ok(entry.every((asset) => asset.gzipBytes <= (asset.name.endsWith(".js") ? 140_000 : 40_000)), "Initial bundle exceeds gzip budget");
const axeScript = process.env.AXE_SCRIPT;
assert.ok(axeScript, "AXE_SCRIPT must point to the pinned axe-core distribution");
const axe = await readFile(axeScript, "utf8");
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const base = "http://127.0.0.1:3103/elitedom-NEW/";
const results = [];
try {
  for (const width of [390, 1440]) for (const locale of ["en", "ar"]) for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript(({ locale, theme }) => {
      localStorage.setItem("elitedom-locale", locale);
      localStorage.setItem("elitedom-theme", theme);
      window.__quality = { lcp: null, cls: 0, shifts: [] };
      new PerformanceObserver((list) => {
        for (const item of list.getEntries()) window.__quality.lcp = item.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const item of list.getEntries()) if (!item.hadRecentInput) {
          window.__quality.cls += item.value;
          window.__quality.shifts.push({ value: item.value, time: item.startTime, sources: item.sources.map(source => ({ tag: source.node?.nodeName, className: source.node?.className?.toString().slice(0, 160) })) });
        }
      }).observe({ type: "layout-shift", buffered: true });
    }, { locale, theme });
    for (const route of ["", "catalog", "products/preview-0", "cart", "checkout", "information/privacy"]) {
      const page = await context.newPage();
      await page.goto(base + "#/" + route, { waitUntil: "networkidle" });
      await page.locator("main h1").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ content: axe });
      const audit = await page.evaluate(async () => {
        const result = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"] } });
        return { passes: result.passes.length, violations: result.violations.map(({ id, impact, description, nodes }) => ({ id, impact, description, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })) };
      });
      const timing = await page.evaluate(() => ({
        ...window.__quality,
        navigationMs: performance.getEntriesByType("navigation")[0]?.duration ?? null,
        resources: performance.getEntriesByType("resource").length,
        transferBytes: performance.getEntriesByType("resource").reduce((sum, item) => sum + item.transferSize, 0),
      }));
      results.push({ width, locale, theme, route: route || "/", audit, timing });
      console.log(JSON.stringify({ width, locale, theme, route, timing, violations: audit.violations.map(({ id, impact, nodes }) => ({ id, impact, count: nodes.length })) }));
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(output + "/audit.json", JSON.stringify({ bundles, results }, null, 2));
}
console.log("AUDITED " + results.length + " route/device/theme/language combinations");
console.log("ENTRY_BUNDLES " + JSON.stringify(entry));
console.log("ACCESSIBILITY_VIOLATIONS " + results.reduce((sum, item) => sum + item.audit.violations.length, 0));
// Diagnostic baseline: retain all findings; a human accessibility audit remains mandatory.
