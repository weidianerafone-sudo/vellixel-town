// Graphics memory while travelling and editing for a while: node scripts/memory.mjs   (BASE=url)
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 200)));
// Counts live textures and their size.
await page.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype;
  const live = new Map();
  const bound = new WeakMap();
  const wrap = (name, fn) => {
    const old = G[name];
    G[name] = function (...a) {
      const r = old.apply(this, a);
      fn(this, a, r);
      return r;
    };
  };
  wrap("createTexture", (_g, _a, r) => live.set(r, 0));
  wrap("deleteTexture", (_g, [t]) => live.delete(t));
  wrap("bindTexture", (g, [, t]) => bound.set(g, t));
  wrap("texImage2D", (g, a) => {
    const src = a[a.length - 1];
    const [w, h] = a.length > 6 ? [a[3], a[4]] : [src.width, src.height];
    if (live.has(bound.get(g))) live.set(bound.get(g), w * h * 4);
  });
  wrap("texStorage2D", (g, a) => live.has(bound.get(g)) && live.set(bound.get(g), a[3] * a[4] * 4));
  window.textures = () => ({ count: live.size, mb: Math.round([...live.values()].reduce((s, v) => s + v, 0) / 1048576) });
});
await page.goto(`${base}/?renderer=webgl&weather=clear&zoom=2`);
await page.waitForSelector("[data-renderer]", { timeout: 50000 });
const show = async (what) => {
  const t = await page.evaluate(() => window.textures());
  console.log(what.padEnd(14), JSON.stringify(t));
  return t;
};
await show("start");
const seen = [];
for (let round = 0; round < 3; round++) {
  for (const [dx, dy] of [[-500, -300], [-500, 300], [500, 300], [500, -300]]) {
    await page.mouse.move(640, 350);
    await page.mouse.down();
    await page.mouse.move(640 + dx, 350 + dy, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(700);
  }
  await page.getByRole("button", { name: "Eraser", exact: true }).click();
  await page.mouse.move(300, 200);
  await page.mouse.down();
  await page.mouse.move(900, 500, { steps: 10 });
  await page.mouse.up();
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
  seen.push(await show(`round ${round + 1}`));
}
const ok = seen[2].mb <= seen[1].mb * 1.15 && !problems.length;
console.log(ok ? "PASS memory levels off" : "FAIL memory", problems.slice(0, 3).join(" | "));
setTimeout(() => process.exit(ok ? 0 : 1), 1500);
await browser.close();
