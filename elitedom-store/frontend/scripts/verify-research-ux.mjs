import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}), args:["--no-sandbox"] });
const base = process.env.V51_URL || "http://127.0.0.1:3103/elitedom-NEW/";
const evidence = "test-results-v51/studio-panels";
await mkdir(evidence, {recursive:true});
try {
  for (const locale of ["en","ar"]) for (const theme of ["light","dark"]) for (const width of [390,1440]) {
    const ar = locale === "ar";
    const context = await browser.newContext({ viewport:{width,height:900} });
    await context.addInitScript(({locale,theme})=>{localStorage.setItem("elitedom-locale",locale);localStorage.setItem("elitedom-theme",theme);},{locale,theme});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(base+"#/catalog");
    const cards = page.getByTestId("product-card");
    await cards.first().waitFor();
    const header = page.getByTestId("store-header");
    assert.equal(await header.evaluate(el => Math.round(el.getBoundingClientRect().width)), width, "Catalog header must match full-width home header");
    assert.equal(await header.evaluate(el => getComputedStyle(el).borderRadius), "0px");
    assert.equal(await cards.first().evaluate(el=>getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)", "Product card must not retain the old rectangular surface");
    const palette = theme === "dark" ? "#93dbc8" : "#08695f";
    const verifyPanel = async (panel) => {
      assert.equal(await panel.evaluate(el => getComputedStyle(el).getPropertyValue("--el-accent-primary").trim()), palette);
      assert.equal(await panel.evaluate(el => getComputedStyle(el).backdropFilter), "none");
      assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), true);
      assert.equal(await panel.locator(".el-menu-close").evaluate(el => el === document.activeElement), true);
    };
    const filter = page.getByRole("button",{name:ar?"الفلاتر":"Filter",exact:true});
    await filter.click();
    const filterDrawer=page.getByRole("dialog");
    await filterDrawer.waitFor();
    await verifyPanel(filterDrawer);
    await page.screenshot({path:`${evidence}/${width}-${locale}-${theme}-filters.png`});
    await page.keyboard.press("Escape");
    await filterDrawer.waitFor({state:"detached"});
    assert.equal(await filter.evaluate(el=>document.activeElement===el),true);
    await page.screenshot({path:`${evidence}/${width}-${locale}-${theme}-catalog.png`});

    const search=page.getByRole("searchbox");
    await search.fill(ar ? "ماوس" : "mouse");
    await page.locator(".el-ux-suggestions").getByRole("link",{name:"HP M100 Mouse"}).waitFor();
    await search.press("Escape");
    await search.fill("");
    await cards.nth(0).getByRole("button",{name:ar?"قارن المنتج":"Compare",exact:true}).click();
    await cards.nth(1).getByRole("button",{name:ar?"قارن المنتج":"Compare",exact:true}).click();
    await page.getByRole("button",{name:ar?"عرض المقارنة":"Compare products",exact:true}).click();
    await page.getByRole("table").waitFor();
    assert.equal(await page.getByRole("table").getByRole("columnheader").count(),3);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false, "comparison must not cause page overflow");
    await page.getByRole("button",{name:ar?"مسح":"Clear",exact:true}).click();
    const quick=cards.first().getByRole("button",{name:ar?"أضف للسلة":"Quick add",exact:true});
    await quick.click();
    const drawer=page.getByRole("dialog");
    await drawer.waitFor();
    await verifyPanel(drawer);
    const bounds = await drawer.boundingBox();
    assert.ok(bounds);
    if (width === 390) {
      assert.equal(Math.round(bounds.y + bounds.height), 900, "Mobile cart confirmation should be a bottom sheet");
      assert.ok(bounds.height < 650, "Cart confirmation must not be full screen");
    } else {
      assert.ok(ar ? bounds.x < 25 : bounds.x + bounds.width > width - 25, "Cart confirmation is anchored to the logical end");
    }
    await page.screenshot({path:`${evidence}/${width}-${locale}-${theme}-quick-cart.png`});

    await page.keyboard.press("Escape");
    await drawer.waitFor({state:"detached"});
    assert.equal(await quick.evaluate(el=>document.activeElement===el),true);
    await quick.click();
    await drawer.getByRole("link",{name:ar?"عرض السلة":"View cart"}).click();
    await page.getByRole("button",{name:ar?/إزالة/:/Remove/}).first().click();
    await page.getByRole("button",{name:ar?"تراجع":"Undo",exact:true}).click();
    await page.getByRole("button",{name:ar?/إزالة/:/Remove/}).first().waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS",locale,theme,width);
    await context.close();
  }
} finally { await browser.close(); }
