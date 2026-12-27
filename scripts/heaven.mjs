// The land above the clouds: rocket, falling stars, the four courts, the altar of the sun and the constellations.
// node scripts/heaven.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES, spot } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/heaven-${size}-${n}.png` });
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
const until = (f) => page.waitForFunction(f, null, { timeout: 40000 }).then(() => true, () => false);
const there = async (place) => {
  check(`arrives: ${place}`, await until(`window.vellixel.game.world.city.place === "${place}" && !window.vellixel.state.getState().opening && !window.vellixel.state.getState().voyage`));
  await opened(page);
  await page.waitForTimeout(700);
};
check("the way to the clouds is shown before there is a rocket", (await side.locator('[data-opens="worlds"]').count()) === 1);
await life("(t) => { t.city.sandbox = true; const n = t.world.size; for (let q = 0; q < 4000; q++) { const at = t.yardOf(); const o = t.offerThing({ key: 'building.rocket', variant: 0, facing: 0, x: (at % n) + Math.floor(Math.random() * 30) - 15, y: Math.floor(at / n) + Math.floor(Math.random() * 30) - 15 }); if (o.ok) { t.buy(o.deal); break; } } t.step(); window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(700);
{ await press(side.locator('[data-opens="worlds"]')); await press(page.locator('[data-detail="heaven"]')); };
await fits("before");
await press(page.locator('[data-heaven] [data-travel="sky"]'));
await page.waitForTimeout(1200);
await shot("launch");
await there("sky");
await set({ zoom: 2, speed: 3 });
await page.waitForTimeout(3500);
await shot("hamlet");
await set({ speed: 0 });
const crowd = await life("(t, a, g) => ({ folk: g.crowd.all.map((p) => p.key), looks: [...g.actors.values()].map((q) => q.look.key).filter((k) => k.startsWith('kingdom.')).length })");
check("folk and houses of the clouds", crowd.looks > 3 && crowd.folk.some((k) => /angel|cloudsailor|moonrabbit|starkeeper|puppet/.test(k)), crowd);
// A star falls near the middle of the screen, and a click picks it up.
await life("(t) => { t.city.heaven.stars = [[102 * t.n + 96, t.city.day - 5]]; window.vellixel.game.mayor.touch(); }");
await page.evaluate(() => window.vellixel.state.getState().send({ do: "look", at: 102 * 192 + 96 }));
await page.waitForTimeout(1200);
await shot("star");
const at = await spot(page, 96, 102);
const dust = await life("(t) => t.city.heaven.dust");
await (touch ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
await page.waitForTimeout(400);
check("a click gathers a star", (await life("(t) => t.city.heaven.dust")) > dust && (await life("(t) => t.city.heaven.stars.length")) === 0, at);
await life("(t) => { t.city.heaven.dust = 20; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(500);
if (!(await page.locator("[data-heaven]").count())) { await press(side.locator('[data-opens="worlds"]')); await press(page.locator('[data-detail="heaven"]')); };
await fits("panel");
check("a wish that is not fulfilled waits", await page.locator('[data-grant="1"]').isDisabled());
await press(page.locator('[data-grant="4"]'));
await page.waitForTimeout(400);
check("a wish is granted", (await view("town.heaven.courts.3.level")) === 1);
await press(page.locator('[data-kindle="lantern"]'));
await page.waitForTimeout(400);
check("a constellation gets its first star", (await view("town.heaven.signs.2.level")) === 1);
await fits("signs");
// The altar, once all four courts gave back their piece.
await life("(t) => { t.city.heaven.courts = { 1: 4, 2: 4, 3: 4, 4: 4 }; const n = t.world.size; for (let q = 0; q < 6000; q++) { const o = t.offerThing({ key: 'building.sunaltar', variant: 0, facing: 0, x: 80 + Math.floor(Math.random() * 40), y: 80 + Math.floor(Math.random() * 40) }); if (o.ok) { t.buy(o.deal); break; } } t.step(); window.vellixel.game.mayor.touch(); }");
await page.locator("#sunrise-title").waitFor();
await page.waitForTimeout(400);
await shot("sunrise");
const box = await page.locator("dialog[open]").boundingBox();
check("the sunrise fits", box.x >= 0 && box.y >= 0 && box.x + box.width <= SIZES[size].width + 1 && box.y + box.height <= SIZES[size].height + 1, box);
await press(page.locator("dialog[open] button"));
await set({ speed: 3, panel: null, zoom: 1 });
await page.waitForTimeout(4000);
await shot("sun");
{ await press(side.locator('[data-opens="worlds"]')); await press(page.locator('[data-detail="heaven"]')); };
await fits("wishes");
check("the wishes go on", (await page.locator("[data-grant]").count()) === 4);
await press(page.locator('[data-heaven] [data-travel="home"]'));
await there("home");
check("the constellation shines at home too", (await life("(t) => t.city.heaven.signs.lantern")) === 1);
await page.evaluate(() => window.vellixel.state.getState().set({ panel: "region" }));
await page.waitForTimeout(400);
await fits("region");
check("nothing in the console", !problems.length, problems);
await browser.close();
process.exit(bad ? 1 : 0);
