// Ages: the panel, the announcement, and how buildings, roads and people follow.
// node scripts/eras.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = async (l) => {
  await l.scrollIntoViewIfNeeded();
  await (touch ? l.tap() : l.click());
  await page.waitForTimeout(250);
};
const shot = (n) => shots && page.screenshot({ path: `${shots}/eras-${size}-${n}.png` });
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const fits = async (name) => {
  const wrong = await page.evaluate(([w, h, touch]) => {
    const p = document.querySelector("[data-open] section");
    if (!p) return ["no panel"];
    const r = p.getBoundingClientRect();
    const out = [];
    if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) out.push(["panel", r.left, r.top, r.right, r.bottom]);
    for (const b of p.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - 1 || q.right > r.right + 1) out.push(["sticks out", b.textContent]);
      if (touch && (q.width < 40 || q.height < 40)) out.push(["small", b.textContent, q.width, q.height]);
      if (b.scrollWidth > b.clientWidth + 1) out.push(["cut", b.textContent]);
    }
    if (p.scrollWidth > p.clientWidth + 1) out.push(["wide", p.scrollWidth, p.clientWidth]);
    return out;
  }, [SIZES[size].width, SIZES[size].height, touch]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
const life = (f, arg) => page.evaluate(new Function("a", `const { game } = window.vellixel; const town = game.mayor.town; return (${f})(town, a, game);`), arg);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 1, zoom: 2 });
await life("(t) => { t.city.guide = -1; t.city.disasters = false; t.city.money = 90000; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(600);
const side = page.locator('nav[aria-label="Warga dan misi"]');
await press(side.locator('[data-opens="eras"]'));
await fits("panel");
check("the next age is still barred", await page.locator("[data-advance]").isDisabled());
await life("(t) => { t.city.sandbox = true; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(700);
await life("(t) => { let q = null; const n = t.world.size; for (let d = 0; d < 60 && !q; d++) for (let a = 0; a < d * 8 && !q; a++) { const at = t.yardOf(); const [x, y] = [at % n, Math.floor(at / n)]; const o = t.offerThing({ key: 'light.post', variant: 0, facing: 0, x: x + 0.5, y: y + 0.5 }); if (o.ok) { t.buy(o.deal ?? o); q = 1; } } }");
for (const age of [1, 2, 3, 4, 5]) {
  if (!(await page.locator("[data-eras]").count())) await press(side.locator('[data-opens="eras"]'));
  await press(page.locator("[data-advance]"));
  await page.locator("#dawn-title").waitFor();
  await page.waitForTimeout(400);
  if (age === 2) await shot("dawn");
  const spills = await page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d.scrollWidth - d.clientWidth; });
  check(`the news of age ${age} fits its frame`, spills <= 0, spills);
  const box = await page.locator("dialog[open]").boundingBox();
  check(`announcement ${age} fits`, box.x >= 0 && box.y >= 0 && box.x + box.width <= SIZES[size].width + 1 && box.y + box.height <= SIZES[size].height + 1, box);
  await press(page.locator("dialog[open] button"));
  // Most of a year goes by at once.
  await life("(t) => { for (let q = 0; q < 280; q++) t.step(); t.news.length = 0; window.vellixel.game.mayor.touch(); }");
  await set({ speed: 3, panel: null });
  await page.waitForTimeout(5000);
  const is = await life("(t, a, g) => { const keys = [...g.actors.values()].map((q) => q.look.key); return { age: t.world.age, now: keys.filter((k) => k.startsWith(`ages.${a}.`)).length, old: keys.filter((k) => /^building\\.(?!torii|jetty|moongate|guild)/.test(k)), on: g.list.every((q, i, l) => q.index >= 0), list: g.list.length === g.actors.size, crowd: g.crowd.all.map((p) => p.key) }; }", age);
  check(`the town looks like age ${age}`, is.age === age && is.now > 8 && !is.old.length && is.on && is.list, { ...is, crowd: is.crowd.length });
  check(`people and traffic of age ${age}`, is.crowd.some((k) => /gent|dame|clerk|office|youth|nova|robot/.test(k)) && is.crowd.some((k) => k === `people.ride${age}`), is.crowd);
  await shot(`age${age}`);
}
await press(side.locator('[data-opens="eras"]'));
await fits("end");
check("no sixth age", !(await page.locator("[data-advance]").count()));
const wrong = problems;
check("no errors in the console", !wrong.length, wrong);
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
