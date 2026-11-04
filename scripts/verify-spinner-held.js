/* Deterministic spinner capture: delay /api/unblock so the in-button
   spinner is visibly present while the request is in flight. */
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  // Hold every /api/unblock response for 1.6s
  await ctx.route("**/api/unblock", async (route) => {
    await new Promise((r) => setTimeout(r, 1600));
    await route.continue();
  });

  const page = await ctx.newPage();
  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.waitForTimeout(3200);

  await page.evaluate(() => {
    const btns = [...document.querySelectorAll("button")].filter((b) => b.textContent.includes("Launch agents"));
    btns[1].click();
  });
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1500);
    const n = await page.evaluate(() => {
      const m = document.body.textContent.match(/Needs you (\d+)/);
      return m ? Number(m[1]) : 0;
    });
    if (n > 0) break;
  }

  await page.evaluate(() => {
    const btns = [...document.querySelectorAll("article button")].filter((b) => b.textContent.trim() === "Answer");
    btns[0].click();
  });
  await page.waitForSelector("[role=dialog] aside", { timeout: 5000 });
  await page.waitForTimeout(900);

  const drawer = page.locator("[role=dialog] aside");
  await drawer.locator("button.rounded-full", { hasText: /.+/ }).first().click();
  await page.waitForTimeout(350);

  const submit = drawer.locator("button", { hasText: "Submit Response" });
  const box = await submit.boundingBox();
  await submit.click();
  await page.waitForTimeout(500); // well inside the 1.6s held response

  await page.screenshot({
    path: "/tmp/shots/pw-spinner-held.png",
    clip: { x: box.x - 24, y: box.y - 40, width: box.width + 48, height: box.height + 80 },
  });

  const label = await submit.textContent().catch(() => "gone");
  const busy = await submit.getAttribute("aria-busy").catch(() => null);
  console.log("mid-flight label:", label?.trim(), "| aria-busy:", busy);

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error(e.message); process.exit(1); });
