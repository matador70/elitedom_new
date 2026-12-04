import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

// This script intentionally cannot target a deployed or production store.
const site = "http://127.0.0.1:3000";
const api = "http://127.0.0.1:8000";
const result = {};
const output = "real-commerce-evidence";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const ready = await fetch(api + "/health/ready");
  assert.ok(ready.ok, "Local API must be ready");
  const list = await fetch(api + "/api/v1/catalog/products?locale=en&limit=100");
  assert.ok(list.ok);
  const payload = await list.json();
  const product = payload.products.find(item => item.stock_qty >= 2 && Number(item.list_price) > 0);
  assert.ok(product, "Seeded fixture product missing");
  const filtered = await fetch(api + "/api/v1/catalog/products?locale=en&availability=in_stock&sort=price-asc&limit=100");
  assert.ok(filtered.ok);
  const items = (await filtered.json()).products;
  assert.ok(items.length > 0 && items.every(item => item.stock_qty > 0));
  assert.ok(items.every((item, index) => !index || Number(items[index - 1].list_price) <= Number(item.list_price)));
  const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await context.addInitScript(() => {
    localStorage.setItem("elitedom-locale", "en");
    localStorage.setItem("elitedom-theme", "light");
  });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (["http:", "https:"].includes(url.protocol) && ![site, api].includes(url.origin)) {
      external.push(url.origin);
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.goto(site + "/products/" + product.id);
  await page.getByRole("heading", { level: 1, name: product.name }).waitFor();
  const addResponse = page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/orders/cart/items");
  await page.getByTestId("add-to-cart").click();
  assert.ok((await addResponse).ok(), "Add to cart failed");
  await page.getByRole("link", { name: "View cart", exact: true }).click();
  await page.locator(".el-v51-cart-item").waitFor();
  await page.getByRole("button", { name: "Continue to checkout", exact: true }).click();
  await page.getByRole("heading", { name: "Delivery details" }).waitFor();
  await page.getByLabel("Full name").fill("CI Fixture Customer");
  await page.getByLabel("Email address").fill("v51-ci-fixture@example.com");
  await page.getByLabel("Mobile number").fill("01000001999");
  await page.getByLabel("Full delivery address").fill("CI fixture address, Cairo");
  const quoteResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/v1/orders/checkout/quote");
  await page.getByLabel("Governorate").selectOption("Cairo");
  const quoteHttp = await quoteResponse;
  assert.ok(quoteHttp.ok());
  const quote = await quoteHttp.json();
  assert.equal(quote.currency, "EGP");
  assert.ok(Number(quote.amount_total) >= Number(quote.amount_subtotal));
  assert.equal(await page.getByRole("button", { name: "Card", exact: true }).count(), 0);
  const orderResponse = page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/orders/checkout");
  await page.getByTestId("confirm-order").click();
  const orderHttp = await orderResponse;
  assert.equal(orderHttp.status(), 201, await orderHttp.text());
  const order = await orderHttp.json();
  assert.ok(Number.isInteger(order.order.id));
  assert.equal(order.order.amount_total, quote.amount_total);
  assert.equal(order.payment_gateway_url ?? null, null);
  await page.getByRole("heading", { name: "Order received", exact: true }).waitFor();
  await page.screenshot({ path: output + "/confirmation.png", fullPage: true });
  await page.goto(site + "/cart");
  await page.getByRole("heading", { name: "Your cart is empty.", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(external, [], "No external payment/provider requests are permitted");
  result.passed = true;
  result.catalogueCount = payload.total_count;
  result.filteredCount = items.length;
  result.orderId = order.order.id;
  result.quotedTotal = quote.amount_total;
  result.currency = quote.currency;
  result.scope = "isolated CI database; no real customers, payments or external providers";
  console.log("REAL_COMMERCE_PASS", JSON.stringify(result));
  await context.close();
} finally {
  await browser.close();
  await writeFile(output + "/results.json", JSON.stringify(result, null, 2));
}
