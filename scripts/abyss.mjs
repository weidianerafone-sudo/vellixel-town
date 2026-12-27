// The town on the floor of the sea: submarine, depth, pressure, leaks, warmth, airlock, and a festival and the beast in a town.
// node scripts/abyss.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/abyss-${size}-${n}.png` });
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
const reopen = async (what) => { await set({ panel: null }); await page.waitForTimeout(200); await set({ panel: what }); await page.waitForTimeout(400); };
await life("(t) => { t.city.sandbox = true; const n = t.world.size; for (let q = 0; q < 6000; q++) { const at = t.yardOf(); const o = t.offerThing({ key: 'building.subdock', variant: 0, facing: 0, x: (at % n) + Math.floor(Math.random() * 40) - 20, y: Math.floor(at / n) + Math.floor(Math.random() * 40) - 20 }); if (o.ok) { t.buy(o.deal); break; } } t.step(); window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(700);
check("the dock is built", (await life("(t) => t.count('building.subdock')")) === 1);
// A festival in the town of Japan, with stalls and costumes.
await page.evaluate(() => window.vellixel.state.getState().send({ do: "revel", id: "cosplay" }));
await page.waitForTimeout(2500);
check("the festival is on", (await view("joy.revel.id")) === "cosplay", await view("joy.revel"));
const fair = await life("(t, a, g) => ({ stalls: g.parade.all.filter((p) => p.key.startsWith('festival.')).length, all: g.parade.all.length })");
check("stalls stand in the streets", fair.stalls > 3, fair);
await life("(t, a, g) => g.goTo(g.parade.square)");
await page.waitForTimeout(3000);
await shot("festival");
for (const tab of ["goods", "revels", "mounts", "medals"]) {
  await reopen("joy");
  const b = page.locator(`[data-page="${tab}"]`);
  if (await b.count()) await press(b);
  await fits(`joy-${tab}`);
}
await set({ panel: null });
await press(side.locator('[data-opens="worlds"]'));
await press(page.locator('[data-detail="abyss"]'));
await fits("before");
await press(page.locator('[data-abyss] [data-travel="deep"]'));
await page.waitForTimeout(1200);
await shot("dive");
await there("deep");
await set({ zoom: 2, speed: 3 });
await page.waitForTimeout(3500);
await shot("hamlet");
await set({ speed: 0 });
const crowd = await life("(t, a, g) => ({ folk: [...g.crowd.all, ...g.parade.all].map((p) => p.key), looks: [...g.actors.values()].map((q) => q.look.key).filter((k) => k.startsWith('deep.')).length })");
check("folk and houses of the sea", crowd.looks > 3 && crowd.folk.length > 0, crowd);
await life("(t) => { t.city.sandbox = false; t.city.money = 200000; t.city.abyss.pearls = 500; window.vellixel.game.mayor.touch(); }");
await reopen("abyss");
await fits("panel");
const deep = page.locator("[data-abyss]");
check("the trench needs a stronger hull", await deep.locator('[data-depth="2"]').isDisabled());
for (let q = 0; q < 2; q++) await press(deep.locator('[data-part="hull"] button'));
check("the hull grows", (await view("town.abyss.parts")).find((p) => p.id === "hull").level >= 3, await view("town.abyss.parts"));
await press(deep.locator('[data-depth="2"]'));
check("the domes sink", (await view("town.abyss.depth")) === 2);
await press(deep.locator('[data-heat="5"]'));
check("the reactor warms the domes", (await view("town.abyss.heat")) === 5);
await life("(t) => { const id = [...t.city.lots.keys()][0]; t.city.abyss.breaches.push([t.tileOfId(id), t.city.day]); t.stale = true; t.step(); window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(500);
check("a leak is shown", (await deep.locator("[data-breach]").count()) === 1);
await fits("leak");
await press(deep.locator("[data-seal]"));
check("the team seals it", (await view("town.abyss.breaches.length")) === 0, await view("town.abyss.breaches"));
const money = await view("town.money");
await press(deep.locator("[data-sell-pearls]"));
check("pearls are sold", (await view("town.money")) > money, [money, await view("town.money")]);
await set({ panel: null });
await page.evaluate(() => window.vellixel.state.getState().send({ do: "wake" }));
await page.waitForTimeout(600);
check("the leviathan is here", !!(await view("joy.hunt")));
await press(page.locator('[data-opens="hunt"]'));
await shot("hunt");
await press(page.locator("[data-practice]"));
await page.waitForTimeout(900);
check("the arc runs", (await page.locator("[data-play]").count()) === 1);
await shot("arc");
for (let q = 0; q < 8 && (await page.locator("[data-play]").count()); q++) { await page.locator("[data-strike]").first().dispatchEvent("pointerdown", { button: 0 }); await page.waitForTimeout(700); }
await page.waitForTimeout(900);
check("the practice ends", (await page.locator("dialog[data-hunt]").getAttribute("data-hunt")) !== "play");
await page.keyboard.press("Escape");
await reopen("abyss");
await press(page.locator('[data-abyss] [data-travel="home"]'));
await there("home");
check("the town above is as it was", (await life("(t) => t.count('building.subdock')")) === 1);
await reopen("abyss");
await fits("known");
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
