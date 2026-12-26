// Usage: node scripts/shots.mjs name=path[@selector] ...   Saves to shots/<name>.png
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

mkdirSync("shots", { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
await Promise.all(
  process.argv.slice(2).map(async (arg) => {
    const [name, rest] = [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)];
    const [path, selector] = rest.split("@");
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on("console", (m) => ["error", "warning"].includes(m.type()) && (bad++, console.log(name, m.type(), m.text().slice(0, 600))));
    page.on("pageerror", (e) => (bad++, console.log(name, "pageerror", e.message.slice(0, 600))));
    await page.goto(`http://localhost:3000${path}`, { waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 45000 });
    if (!path.startsWith("/dev")) await page.waitForSelector("[data-renderer]", { timeout: 45000 });
    await page.waitForTimeout(700);
    const target = selector ? page.locator(selector) : page;
    await target.screenshot({ path: `shots/${name}.png` });
    await page.close();
  }),
);
await browser.close();
console.log(`done, ${bad} console problems`);
