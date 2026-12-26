// The loading screen fills, opens onto the island and leaves nothing behind: node scripts/loading.mjs   (BASE=url)
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const html = await (await fetch(base)).text();
check("the loading screen is in the first HTML", html.includes("drawing the island"));
for (const [name, size, reducedMotion] of [["desktop", [1280, 800], "no-preference"], ["phone", [375, 720], "no-preference"], ["calm", [1280, 800], "reduce"]]) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, reducedMotion });
  const problems = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
  // Records every state of the row, and each frame of the opening.
  await page.addInitScript(() => {
    window.rows = [];
    window.opening = [];
    const look = () => {
      const status = [...document.querySelectorAll("[role=status]")].find((p) => p.textContent === "drawing the island");
      if (status) {
        const n = status.parentElement.querySelectorAll("svg[data-state=open]").length;
        if (window.rows.at(-1) !== n) window.rows.push(n);
      }
      if (document.querySelector("canvas[class*=sea]")) window.opening.push(performance.now());
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(`${base}/?renderer=webgl&weather=clear&zoom=2`, { waitUntil: "commit" });
  await page.getByText("drawing the island").waitFor({ timeout: 20000 });
  await page.waitForFunction(() => window.rows.at(-1) >= 2, null, { timeout: 40000 });
  await page.screenshot({ path: `shots/loading-${name}.png` });
  if (name !== "calm") {
    await page.waitForSelector("canvas[class*=sea]", { timeout: 40000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: `shots/loading-${name}-open.png` });
  }
  await page.waitForFunction(() => document.querySelector("[data-renderer]") && !document.querySelector("canvas[class*=sea]") && !document.body.textContent.includes("drawing the island"), null, { timeout: 40000 });
  const { rows, opening } = await page.evaluate(() => ({ rows, opening }));
  check(`${name}: blossoms only ever fill up, to five`, rows.at(-1) === 5 && rows.every((n, i) => !i || n > rows[i - 1]), rows.join(" "));
  if (name === "calm") check("calm: no transition", !opening.length);
  else check(`${name}: the sea opens`, opening.length > 10, `${opening.length} frames in ${Math.round(opening.at(-1) - opening[0])} ms`);
  await page.getByRole("button", { name: "Inventory", exact: true }).click();
  check(`${name}: the tools work afterwards`, (await page.getByRole("tab").count()) === 10);
  check(`${name}: console`, !problems.length, problems.slice(0, 3).join(" | "));
  await page.close();
}
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
