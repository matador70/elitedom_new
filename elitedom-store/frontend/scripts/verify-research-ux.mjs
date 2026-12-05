import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}), args:["--no-sandbox"] });
const base = process.env.V51_URL || "http://127.0.0.1:3103/elitedom-NEW/";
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
