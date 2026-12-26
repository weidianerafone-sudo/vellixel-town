// Builds a small village with every kind of ground and many things, checks the drawn order, and takes pictures by day and night.
// node scripts/village.mjs   (BASE=url)
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const problems = [];
page.setDefaultTimeout(8000);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
await page.goto(`${base}/?renderer=webgl&weather=clear&zoom=2&debug=depth`);
await page.waitForSelector("[data-depth-errors]", { timeout: 50000 });
const button = (n) => page.getByRole("button", { name: n, exact: true });
await button("Eraser").click();
await button("Delete all").click();
await page.locator("dialog button").nth(1).click();
await button("Inventory").click();
let tab = "";
const pick = async (t, card) => {
  if (tab !== t) await page.getByRole("tab", { name: (tab = t) }).click();
  if ((await button(card).getAttribute("aria-pressed")) !== "true") await button(card).click();
};
const wrong = [];
const errors = async (what) => {
  const n = Number(await page.locator("[data-depth-errors]").getAttribute("data-depth-errors"));
  if (n) wrong.push(`${what}: ${n}`);
};
const cards = async (t) => {
  await page.getByRole("tab", { name: (tab = t) }).click();
  return page.locator("[role=tabpanel] button").allTextContents();
};
const paths = await cards("Paths");
for (const [i, card] of paths.entries()) {
  await pick("Paths", card);
  await page.mouse.move(180 + i * 130, 560);
  await page.mouse.down();
  await page.mouse.move(420 + i * 130, 440, { steps: 6 });
  await page.mouse.up();
}
let placed = 0;
let k = 0;
for (const t of ["Homes", "Leisure", "Shrines", "Lights", "Garden"]) {
  for (const card of (await cards(t)).slice(0, 12)) {
    await pick(t, card);
    for (let tries = 0; tries < 3; tries++, k++) {
      await page.mouse.click(130 + ((k * 173) % 1340), 130 + ((k * 97) % 440));
      if (!(await page.getByText("already here").count())) break;
    }
    placed++;
    await errors(card);
  }
}
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await page.waitForSelector('[data-busy="false"]', { timeout: 20000, state: "attached" });
await page.waitForTimeout(500);
check("drawn order after every piece", !wrong.length, `${placed} pieces. ${wrong.join(", ")}`);
await page.mouse.move(5, 990);
await page.screenshot({ path: "shots/village-day.png" });
await button("Time, weather and season").click();
await button("Night").click();
await button("Time, weather and season").click();
await page.waitForTimeout(500);
await page.screenshot({ path: "shots/village-night.png" });
check("console", !problems.length, problems.slice(0, 4).join(" | "));
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
