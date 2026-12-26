// The graphics stop while building: the page says so, and a reload brings the island back. node scripts/lost.mjs   (BASE=url)
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new", "--enable-unsafe-webgpu"] });
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
for (const kind of ["webgl", "webgpu"]) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  // Keeps a handle on the device, so the check can take it away.
  await page.addInitScript(() => {
    if (!window.GPUAdapter) return;
    const old = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...a) {
      return (window.device = await old.apply(this, a));
    };
  });
  await page.goto(`${base}/?renderer=${kind}&weather=clear&zoom=2`);
  await page.waitForSelector("[data-renderer]");
  await page.getByRole("button", { name: "Eraser", exact: true }).click();
  await page.mouse.click(1000, 200);
  await page.evaluate((k) => (k === "webgpu" ? window.device.destroy() : document.querySelector("canvas[data-island]").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()), kind);
  await page.getByText("The graphics stopped").waitFor().catch(() => {});
  check(`${kind}: the page says what happened`, await page.getByText("The graphics stopped").isVisible());
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `shots/lost-${kind}.png` });
  await page.getByRole("button", { name: "Reload" }).click();
  await page.waitForSelector("[data-renderer]");
  await page.getByRole("button", { name: "Eraser", exact: true }).click();
  await page.getByRole("button", { name: "Delete all", exact: true }).click();
  const all = (await page.locator("dialog button").nth(1).textContent()).match(/\d+/)[0];
  check(`${kind}: the island is back with the last change`, all === "2828", all);
  await context.close();
}
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
