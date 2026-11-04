/* Capture the OriginButton in-button spinner during the real /api/unblock
   round trip, and verify disabled styling before submit. */
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.waitForTimeout(3200);

  // Launch agents from the strategy view (Anchor card is pre-selected)
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll("button")].filter((b) => b.textContent.includes("Launch agents"));
    btns[1].click();
  });
  // Wait until at least one agent asks a question
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1500);
    const n = await page.evaluate(() => {
      const m = document.body.textContent.match(/Needs you (\d+)/);
      return m ? Number(m[1]) : 0;
    });
    if (n > 0) { console.log("needs count:", n, "after", (i + 1) * 1.5, "s"); break; }
  }

  // Open the first needs agent's drawer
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
  const disabledBefore = await submit.isDisabled();
  console.log("submit disabled after answer:", disabledBefore);
  console.log("submit classes:", (await submit.getAttribute("class")).slice(0, 400));

  await submit.click();
  await page.waitForTimeout(120); // spinner should be visible during the API call
  await page.screenshot({ path: "/tmp/shots/pw-spinner.png" });
  const during = await submit.textContent().catch(() => "gone");
  const busy = await submit.getAttribute("aria-busy").catch(() => null);
  console.log("during flight label:", during?.trim(), "| aria-busy:", busy);

  await page.waitForTimeout(2500);
  await page.screenshot({ path: "/tmp/shots/pw-after-submit.png" });
  const snackbar = await page.evaluate(() =>
    document.body.textContent.includes("Agent resumed") || document.body.textContent.includes("resumed") || document.body.textContent.includes("unblocked")
  );
  console.log("snackbar mentions resume/unblock:", snackbar);

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error(e.message); process.exit(1); });
