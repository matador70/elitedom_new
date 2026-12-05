import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
const base = process.env.V51_URL || "http://127.0.0.1:3103/elitedom-NEW/";
const output = resolve(process.env.V51_OUTPUT || "test-results-v51");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : {}),
  args: ["--no-sandbox"],
});
const results = [];
try {
  for (const width of [360, 390, 430, 768, 1440])
    for (const locale of ["en", "ar"])
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
        });
        await context.addInitScript(
          ({ locale, theme }) => {
            if (!localStorage.getItem("elitedom-locale"))
              localStorage.setItem("elitedom-locale", locale);
            if (!localStorage.getItem("elitedom-theme"))
              localStorage.setItem("elitedom-theme", theme);
          },
          { locale, theme },
        );
        const page = await context.newPage();
        const errors = [];
        const requests = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("request", (request) => {
          if (request.url().includes("/api/")) requests.push(request.url());
        });
        await page.goto(base + "#/");
        await page.getByTestId("product-card").last().waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page
          .locator(".el-product-media img")
          .evaluateAll((images) =>
            Promise.all(images.map((image) => { image.loading = "eager"; return image.decode(); })),
          );
        assert.equal(
          await page
            .getByTestId("product-card")
            .filter({ visible: true })
            .count(),
          8,
        );
        async function check(screen) {
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth,
            ),
            false,
            `${width} ${locale} ${theme} ${screen}: overflow`,
          );
          assert.deepEqual(
            await page
              .locator("img")
              .evaluateAll((images) =>
                images
                  .filter(
                    (image) =>
                      image.getClientRects().length &&
                      image.complete &&
                      !image.naturalWidth,
                  )
                  .map((image) => image.src),
              ),
            [],
            `${screen}: broken images`,
          );
        }
        await check("home");
        assert.equal(await page.locator(".el-v8-departments > a").count(), 8);
        assert.equal(await page.locator("#featured-products [data-testid=product-card]").count(), 8);
        assert.ok(await page.locator(".el-v8-hero").evaluate((el) => el.getBoundingClientRect().height < 510), "Hero height is bounded");
        await page.locator(".el-v8-hero img").evaluate(img => img.decode());
        assert.equal(await page.locator(".el-v8-hero img").evaluate(img => img.naturalWidth > 0), true);
        const top = await page
          .getByTestId("product-card")
          .first()
          .evaluate((el) => el.getBoundingClientRect().top);
        await page.screenshot({
          path: `${output}/${width}-${locale}-${theme}-home.png`,
          fullPage: true,
        });
        const menu = page.getByRole("button", {
          name: locale === "ar" ? "افتح القائمة" : "Open navigation",
        });
        await menu.click();
        const dialog = page.getByRole("dialog");
        await dialog.waitFor();
        assert.equal(await dialog.evaluate(el => getComputedStyle(el).getPropertyValue("--el-accent-primary").trim()), theme === "dark" ? "#93dbc8" : "#08695f", "Drawer Studio palette");
        assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), true, "Drawer must not scroll horizontally");
        assert.equal(await dialog.locator(".el-menu-close").evaluate(el => el === document.activeElement), true, "Close control receives initial focus");
        assert.equal(await dialog.locator(".el-menu-theme span").isVisible(), true, "Theme action is labelled");
        assert.equal(await dialog.locator("nav a").evaluateAll(links => links.every(link => link.getBoundingClientRect().height >= 44)), true, "Navigation touch target size");
        if ([390, 1440].includes(width))
          await page.screenshot({
            path: `${output}/${width}-${locale}-${theme}-menu.png`,
          });
        const box = await dialog.boundingBox();
        assert.ok(
          box &&
            (locale === "ar" ? box.x + box.width > width - 25 : box.x < 25),
          "Drawer side",
        );
        assert.ok(
          new Set(
            await dialog
              .locator("nav a")
              .evaluateAll((items) =>
                items.map((el) => el.getAttribute("href")),
              ),
          ).size >= 8,
        );
        for (let i = 0; i < 15; i++) {
          await page.keyboard.press("Tab");
          assert.equal(
            await dialog.evaluate((el) => el.contains(document.activeElement)),
            true,
            "Focus escaped drawer",
          );
        }
        await page.keyboard.press("Escape");
        assert.equal(await dialog.count(), 0);
        assert.equal(
          await menu.evaluate((el) => el === document.activeElement),
          true,
        );
        await menu.click();
        await page
          .locator(".el-glass-backdrop")
          .click({ position: { x: locale === "ar" ? 1 : width - 1, y: 1 } });
        await dialog.waitFor({ state: "detached" });
        const url = page.url();
        await page.locator(".el-glass-header [data-theme-current]").click();
        assert.equal(page.url(), url);
        await page.reload();
        assert.equal(
          await page.locator("html").getAttribute("data-theme"),
          theme === "dark" ? "light" : "dark",
        );
        await page.locator(".el-glass-header [data-theme-current]").click();
        const search = page.getByRole("searchbox");
        await search.fill("Redragon");
        await search.press("Enter");
        await page.getByTestId("product-card").first().waitFor();
        assert.ok(page.url().includes("q=Redragon"));
        await page.waitForFunction(
          () =>
            document.querySelectorAll("[data-testid=product-card]").length ===
              1 &&
            /Results for|نتائج البحث/.test(
              document.querySelector("h1")?.textContent ?? "",
            ),
        );
        assert.equal(await page.getByTestId("product-card").count(), 1);
        await check("search");
        await page
          .getByRole("link", {
            name: locale === "ar" ? "التفاصيل" : "View product",
            exact: true,
          })
          .click();
        await page.getByTestId("add-to-cart").waitFor();
        await check("product");
        if ([390, 1440].includes(width))
          await page.screenshot({
            path: `${output}/${width}-${locale}-${theme}-product.png`,
            fullPage: true,
          });
        await page.getByTestId("add-to-cart").click();
        await page
          .getByRole("link", {
            name: locale === "ar" ? "عرض السلة" : "View cart",
            exact: true,
          })
          .click();
        await page.locator(".el-v51-cart-item").waitFor();
        await check("cart");
        if ([390, 1440].includes(width))
          await page.screenshot({
            path: `${output}/${width}-${locale}-${theme}-cart.png`,
            fullPage: true,
          });
        await page
          .getByRole("button", {
            name: locale === "ar" ? "زوّد الكمية" : "Increase quantity",
          })
          .click();
        assert.equal(
          await page.locator(".el-v51-quantity span").textContent(),
          "2",
        );
        await page
          .getByRole("button", {
            name:
              locale === "ar" ? "متابعة لإتمام الطلب" : "Continue to checkout",
            exact: true,
          })
          .click();
        await page.locator(".el-v51-delivery").waitFor();
        assert.equal(
          await page.locator(".el-v51-delivery input:enabled").count(),
          0,
        );
        await check("checkout");
        if ([390, 1440].includes(width))
          await page.screenshot({
            path: `${output}/${width}-${locale}-${theme}-checkout.png`,
            fullPage: true,
          });
        await page
          .getByRole("button", {
            name:
              locale === "ar"
                ? "عرض مثال تأكيد الطلب"
                : "View illustrative confirmation",
          })
          .click();
        assert.match(
          await page.locator("h1").textContent(),
          /illustration|توضيحي/,
        );
        await check("confirmation");
        assert.deepEqual(errors, []);
        assert.deepEqual(requests, [], "Static preview requested an API");
        results.push({
          width,
          locale,
          theme,
          firstProductTop: top,
          screens: 6,
          passed: true,
        });
        console.log(`PASS ${width} ${locale} ${theme}`);
        await context.close();
      }
  const recovery = await browser.newContext({
    viewport: { width: 390, height: 900 },
  });
  await recovery.addInitScript(() =>
    localStorage.setItem("elitedom-locale", "en"),
  );
  const page = await recovery.newPage();
  const requests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) requests.push(request.url());
  });
  await page.goto(base + "#/catalog?brand=Redragon");
  await page.waitForFunction(
    () => document.querySelectorAll("[data-testid=product-card]").length === 1,
  );
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Brand", { exact: true })
    .fill("HP");
  await page
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector("[data-testid=product-card]")
      ?.textContent?.includes("HP M100"),
  );
  await page.goBack();
  await page.waitForFunction(() =>
    document
      .querySelector("[data-testid=product-card]")
      ?.textContent?.includes("Redragon"),
  );
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("button", { name: "Apply filters", exact: true }).click();
  await page.getByTestId("product-card").first().waitFor();
  assert.match(await page.getByTestId("product-card").first().textContent(), /Redragon/);
  await page.goto(base + "#/catalog");
  await page.getByRole("button", { name: "Compare", exact: true }).first().click();
  assert.equal(await page.locator(".el-ux-compare-bar").count(), 1);
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  assert.equal(await page.locator(".el-ux-compare-bar").count(), 0);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await page.goto(base + "#/catalog?q=constructor");
  await page.getByRole("heading", { name: "No hardware matches yet" }).waitFor();
  await page.setViewportSize({width:1440,height:900});
  await page.goto(base + "#/catalog");
  await page.locator(".el-catalog-sidebar").waitFor({state:"visible"});
  await page.locator(".el-catalog-sidebar").getByLabel("Brand", {exact:true}).fill("HP");
  await page.locator(".el-catalog-sidebar").getByRole("button", {name:"Apply filters",exact:true}).click();
  await page.waitForFunction(() => document.querySelector("[data-testid=product-card]")?.textContent?.includes("HP M100"));
  await page.setViewportSize({width:390,height:900});
  await page.goto(base + "#/catalog?q=no-such-product-qa");
  await page
    .getByRole("heading", { name: "No hardware matches yet" })
    .waitFor();
  assert.equal(await page.getByTestId("product-card").count(), 0);
  await page.goto(base + "#/products/preview-0");
  await page.getByTestId("add-to-cart").click();
  await page.getByRole("link", { name: "View cart", exact: true }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await page.getByRole("heading", { name: "Your cart is empty." }).waitFor();
  for (const route of [
    "auth",
    "account/orders",
    "admin/catalog",
    "business/rfq",
  ]) {
    await page.goto(base + "#/" + route);
    await page.getByRole("heading", { name: "Storefront preview" }).waitFor();
    assert.equal(
      await page.locator("input[type=password], input[type=email]").count(),
      0,
    );
  }
  await page.reload();
  await page.getByRole("heading", { name: "Storefront preview" }).waitFor();
  assert.deepEqual(requests, []);
  await recovery.close();
  console.log(
    "PASS recovery: URL filters, browser back, empty search/cart, sensitive-route isolation and reload.",
  );
} finally {
  await browser.close();
  await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
}
console.log(`Verified ${results.length} combinations.`);
