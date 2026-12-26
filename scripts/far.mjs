// The whole island at the widest zoom, on the pixel density of real screens: node scripts/far.mjs phone|small|side|laptop [density] [folder for pictures]
// Needs a running game, and big.json in $FILES.
import { launch, open, opened, problems, spot } from "./_lib.mjs";

const [size = "phone", dense = "3", shots] = process.argv.slice(2);
const browser = await launch();
const page = await open(browser, size, "&test", undefined, Number(dense));
page.setDefaultTimeout(60000);
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size} ${dense}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && !window.vellixel.state.getState().welcome, null, { timeout: 20000 });
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().set({ speed: 0 }));
const minus = page.getByRole("button", { name: "Perkecil" });
let presses = 0;
for (; presses < 10 && (await minus.isEnabled()); presses++) {
  await minus.click({ timeout: 60000 });
  await page.waitForTimeout(700);
}
/** On a slow computer the zoom takes a while to come to rest. */
const rest = () => page.waitForFunction(() => window.vellixel.game.cam.pos === window.vellixel.game.cam.goal && !window.vellixel.game.cam.restAt, null, { timeout: 15000 });
await rest();
check("the minus button gets to the end", presses > 0 && presses < 8, presses);
const view = () =>
  page.evaluate(() => {
    const { cam, host } = window.vellixel.game;
    const { x0, y0, x1, y1 } = cam.land;
    const k = cam.scale / devicePixelRatio;
    const r = { left: (x0 - cam.left) * k, right: (x1 - cam.left) * k, top: (y0 - cam.top) * k, bottom: (y1 - cam.top) * k };
    return { ...r, all: r.left >= -2 && r.top >= -2 && r.right <= innerWidth + 2 && r.bottom <= innerHeight + 2, x: cam.x, y: cam.y, zoom: window.vellixel.state.getState().zoom, low: window.vellixel.game.low.width * window.vellixel.game.low.height, missing: host.dataset.missing };
  });
const a = await view();
check("the whole island is on screen", a.all, a);
check("the picture stays small enough for a phone", a.low < 5.2e6, a.low);
check("the zoom says so", (await page.getByRole("group", { name: "Zoom" }).locator("output").textContent()) === "Semua");
await page.mouse.move(200, 300);
await page.mouse.down();
await page.mouse.move(20, 200, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(500);
check("dragging never pushes the island off", (await view()).all, await view());
const p = await spot(page, 122, 128);
check("a tap still finds the tile under it", Math.abs(p.off.x - 122.5) < 1.5 && Math.abs(p.off.y - 128.5) < 1.5, p);
await page.waitForFunction(() => window.vellixel.game.host.dataset.missing === "0", null, { timeout: 60000 });
if (shots) await page.screenshot({ path: `${shots}/far-${size}-${dense}.png` });
if (size !== "laptop") {
  const v = page.viewportSize();
  await page.setViewportSize({ width: v.height, height: v.width });
  await page.waitForTimeout(900);
  check("turning the phone keeps all of it in view", (await view()).all, await view());
  await page.setViewportSize(v);
  await page.waitForTimeout(900);
  const cdp = await page.context().newCDPSession(page);
  const two = (d) => [{ x: v.width / 2 - d, y: v.height / 2, id: 1 }, { x: v.width / 2 + d, y: v.height / 2, id: 2 }];
  const pinch = async (from, to) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(from) });
    for (let i = 1; i <= 12; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(from + ((to - from) * i) / 12) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(400);
    await rest();
  };
  await pinch(20, 140);
  const near = await view();
  check("two fingers go closer", near.zoom > a.zoom * 2, near);
  for (let i = 0; i < 3; i++) await pinch(150, 20);
  check("and back to the whole island", (await view()).all, await view());
}
for (let i = 0; i < 12; i++) await page.evaluate(() => window.vellixel.state.getState().send({ do: "zoom", by: 1 })), await page.waitForTimeout(120);
await page.waitForTimeout(1500);
check("the closest zoom is still there", (await view()).zoom === 6, await view());
check("no errors in the console", !problems.length, problems.join("\n"));
await browser.close();
process.exit(bad ? 1 : 0);
