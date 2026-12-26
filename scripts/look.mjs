// Opens the island, does a few steps and saves a picture after each: node scripts/look.mjs prefix WxH query step...
// A step is a button name, @key, or !x,y for a click on the island.
import { chromium } from "playwright";
const [prefix, size, query, ...steps] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new", "--enable-unsafe-webgpu"] });
const page = await browser.newPage({ viewport: { width, height } });
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 500)));
page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 500), e.stack?.slice(0, 600)));
const t = Date.now();
await page.goto(`${base}/?${query}`);
await page.waitForSelector("[data-renderer]", { timeout: 60000 }).catch(() => console.log("never ready", process.memoryUsage().rss));
console.log("ready after", Date.now() - t, "ms");
await page.waitForTimeout(800);
await page.screenshot({ path: `shots/${prefix}-0.png` });
let i = 0;
for (const s of steps) {
  if (s[0] === "@") await page.keyboard.press(s.slice(1));
  else if (s[0] === "!") await page.mouse.click(...s.slice(1).split(",").map(Number));
  else await page.getByRole("button", { name: s, exact: true }).or(page.getByRole("tab", { name: s, exact: true })).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `shots/${prefix}-${++i}.png` });
}
setTimeout(() => process.exit(), 1500);
await browser.close();
