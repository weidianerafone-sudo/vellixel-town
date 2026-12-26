// Pans the island with the depth overlay on and reports wrong pairs, then points at a tree: node scripts/overlay.mjs   (BASE=url)
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const problems = [];
await Promise.all(["spring", "winter"].map(async (season) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 200)));
  await page.goto(`${base}/?shot&renderer=webgl&zoom=2&debug=depth&season=${season}&at=84,66`);
  await page.waitForSelector("[data-depth-errors]", { timeout: 40000 });
  const read = () => page.evaluate(() => ({ ...document.querySelector("[data-depth-errors]").dataset }));
  let covers = Number((await read()).covers);
  let wrong = Number((await read()).depthErrors);
  for (let i = 0; i < 5; i++) {
    await page.mouse.move(900, 600);
    await page.mouse.down();
    await page.mouse.move(400, 350, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const d = await read();
    covers = Math.max(covers, Number(d.covers));
    wrong += Number(d.depthErrors);
  }
  check(`${season}: drawn order while panning`, wrong === 0, `${wrong} wrong pairs`);
  check(`${season}: terrain covers found`, covers > 0, `up to ${covers} in view`);
  await page.close();
}));
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(`${base}/?shot&renderer=webgl&zoom=3&debug=depth&at=84,66`);
await page.waitForSelector("[data-depth-errors]", { timeout: 40000 });
await page.mouse.move(640, 380);
await page.waitForTimeout(300);
await page.screenshot({ path: "shots/overlay-hover.png" });
check("console", !problems.length, problems.join(" | "));
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
