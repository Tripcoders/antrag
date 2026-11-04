/* Verify the OriginButton hover effects in a real desktop (hover-capable)
   context: outline fill from pointer origin + primary darker hover. */
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
  });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.waitForTimeout(3200); // preloader + stagger

  const caps = await page.evaluate(() => ({
    hoverHover: matchMedia("(hover: hover)").matches,
  }));
  console.log("capabilities:", JSON.stringify(caps));

  const btns = page.locator("button", { hasText: "Launch agents" });

  // ── 1. Outline button: rest → hover (origin fill) ──
  const outline = btns.nth(0);
  await outline.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const box = await outline.boundingBox();

  const sample = async (label) => {
    const shot = await page.screenshot();
    const { createCanvas, loadImage } = (() => ({}))(); // placeholder
    return shot;
  };

  await page.mouse.move(10, 10);
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/shots/pw-outline-rest.png", clip: { x: box.x - 20, y: box.y - 60, width: box.width + 40, height: box.height + 90 } });

  // Enter from the LEFT EDGE like a real pointer approach
  await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 8 });
  await page.waitForTimeout(180); // mid-fill
  await page.screenshot({ path: "/tmp/shots/pw-outline-mid.png", clip: { x: box.x - 20, y: box.y - 60, width: box.width + 40, height: box.height + 90 } });
  await page.waitForTimeout(700); // full fill
  await page.screenshot({ path: "/tmp/shots/pw-outline-full.png", clip: { x: box.x - 20, y: box.y - 60, width: box.width + 40, height: box.height + 90 } });

  const outlineFull = await outline.evaluate((el) => ({
    bg: getComputedStyle(el.querySelector("span[aria-hidden], span") ? el : el).backgroundColor,
    color: getComputedStyle(el).color,
    fillScale: el.querySelector("span[aria-hidden]") ? getComputedStyle(el.querySelector("span[aria-hidden]")).transform : "none",
  }));
  console.log("outline full-fill:", JSON.stringify(outlineFull));

  // Leave: fill collapses
  await page.mouse.move(10, 10, { steps: 6 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "/tmp/shots/pw-outline-rest2.png", clip: { x: box.x - 20, y: box.y - 60, width: box.width + 40, height: box.height + 90 } });

  // ── 2. Primary (filled) button: rest → hover (darker primary) ──
  const primary = btns.nth(1);
  const pbox = await primary.boundingBox();
  await page.mouse.move(10, 10);
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/shots/pw-primary-rest.png", clip: { x: pbox.x - 20, y: pbox.y - 60, width: pbox.width + 40, height: pbox.height + 90 } });
  const restBg = await primary.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.mouse.move(pbox.x + pbox.width / 2, pbox.y + pbox.height / 2, { steps: 6 });
  await page.waitForTimeout(700);
  const hoverBg = await primary.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.screenshot({ path: "/tmp/shots/pw-primary-hover.png", clip: { x: pbox.x - 20, y: pbox.y - 60, width: pbox.width + 40, height: pbox.height + 90 } });
  console.log("primary rest bg:", restBg);
  console.log("primary hover bg:", hoverBg);

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error(e); process.exit(1); });
