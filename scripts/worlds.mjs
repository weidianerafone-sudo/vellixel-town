// The panels that are split by world, services that grow from afar, and one press from world to world: node scripts/worlds.mjs <laptop|phone> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems, SIZES, reach } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/worlds-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const view = (path) => page.evaluate((path) => path.split(".").reduce((o, k) => o?.[k], window.vellixel.state.getState()), path);
const side = (id) => page.locator(`nav [data-opens="${id}"]`);
const fits = async (name) => {
  await wait(700);
  const wrong = await page.evaluate(([w]) => {
    const p = document.querySelector("section[data-worlds], section[data-services], section[data-joy]") ?? document.querySelector("[data-world]").closest("section");
    const r = p.getBoundingClientRect();
    const out = r.left < -1 || r.right > w + 1 ? [["panel", r.left, r.right]] : [];
    for (const b of p.querySelectorAll("button")) if (b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > r.right + 1) out.push(["cut", b.textContent]);
    return out;
  }, [SIZES[size].width]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
const there = async (place) => {
  await page.waitForFunction((p) => { const s = window.vellixel.state.getState(); return window.vellixel.game.world.city?.place === p && !s.opening && !s.voyage && !s.curtain; }, place, { timeout: 40000 });
  await opened(page);
  await wait(500);
};
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
/** Puts something into the town on screen, wherever there is room. */
const put = (key) => page.evaluate((key) => {
  const { game } = window.vellixel;
  const t = game.mayor.town;
  const n = t.world.size;
  t.city.sandbox = true;
  for (let q = 0; q < 6000; q++) {
    const at = t.yardOf();
    const o = t.offerThing({ key, variant: 0, facing: 0, x: (at % n) + Math.floor(Math.random() * 30) - 15, y: Math.floor(at / n) + Math.floor(Math.random() * 30) - 15 });
    if (o.ok) { t.city.sandbox = false; t.buy(t.name(o.deal)); return true; }
  }
  t.city.sandbox = false;
  return false;
}, key);
await page.evaluate(() => { const { city } = window.vellixel.game.world; city.guide = -1; city.disasters = false; city.money = 200000; city.rank = 6; window.vellixel.game.mayor.touch(); });
await page.evaluate(() => { const { game } = window.vellixel; for (const o of game.world.objects.filter((o) => ["building.moongate", "building.rocket"].includes(o.key))) game.mayor.town.city.closed.add(o.id); });
await wait();

// What is shut says what opens it.
await press(await reach(page, "worlds"));
await fits("shut");
check("four worlds, and the player is in Japan", (await page.locator("[data-journey]").count()) === 4 && (await page.locator('[data-journey="home"][data-here]').count()) === 1);
const seen = await page.evaluate(() => [...document.querySelectorAll("[data-journey]")].every((e) => e.getBoundingClientRect().bottom <= document.querySelector("section[data-worlds]").getBoundingClientRect().bottom + 1));
check("all four are seen at once", seen);
check("a world without its building is shut", (await page.locator('[data-journey="sky"][data-shut]').count()) === 1 && !(await page.locator('[data-journey="sky"] [data-travel]').count()));
await set({ panel: null });
await page.evaluate(() => window.vellixel.game.mayor.town.city.closed.clear());
for (const key of ["building.moongate", "building.rocket"]) if (!(await page.evaluate((k) => window.vellixel.game.world.objects.some((o) => o.key === k), key))) check(`${key} stands`, await put(key));
await page.evaluate(() => { window.vellixel.game.mayor.town.stale = true; window.vellixel.game.mayor.touch(); });
await wait();

// From Japan up to the clouds, on to the magic world, and back, each with one press.
await press(await reach(page, "worlds"));
await press(page.locator('[data-journey="sky"] [data-travel]'));
await there("sky");
await page.evaluate(() => { for (const o of window.vellixel.game.world.objects) if (o.key === "decor.well") o.mine = true; window.vellixel.game.mayor.town.stale = true; });
await press(await reach(page, "worlds"));
await press(page.locator('[data-journey="home"] [data-travel]'));
await there("home");
await press(await reach(page, "worlds"));
await press(page.locator('[data-journey="moon"] [data-travel]'));
await there("moon");
await press(await reach(page, "worlds"));
await fits("open");
check("from the magic world straight to the clouds", await page.locator('[data-journey="sky"] [data-travel]').isEnabled());
await press(page.locator('[data-journey="sky"] [data-travel]'));
await there("sky");
await press(await reach(page, "worlds"));
await press(page.locator('[data-journey="home"] [data-travel]'));
await there("home");

// Services by world.
await press(await reach(page, "services"));
await fits("services");
check("a tab for each world", (await page.locator("[data-services] [data-world]").count()) === 4);
await press(page.locator('[data-services] [data-world="3"]'));
await wait();
await fits("services-sky");
const well = page.locator('[data-services] [data-kind="decor.well"] [data-upgrade]').first();
check("the well in the clouds can be upgraded from Japan", await well.isEnabled());
const money = await view("town.money");
await press(well);
await wait(600);
const after = await page.evaluate(() => { const s = window.vellixel.state.getState(); return [s.town.money, s.town.place, s.town.afar.sky.find((u) => u.key === "decor.well").grade]; });
check("it grows, and the one purse pays", after[0] < money && after[1] === "home" && after[2] === 1, [money, after]);
await press(page.locator('[data-services] [data-world="4"]'));
await wait();
check("a world without a town says so", (await page.locator("[data-services] [data-upgrade]").count()) === 0);
await press(page.locator('[data-services] [data-world="3"]'));
await press(page.locator("[data-visit]"));
await there("sky");
check("and it is so when the player comes there", (await page.evaluate(() => [...window.vellixel.game.world.city.grades.values()])).includes(1));

// Missions and festivals by world.
await set({ panel: null });
await press(await reach(page, "quests"));
await fits("quests");
check("missions of this world come first", (await page.locator('[data-world="3"][aria-pressed="true"]').count()) === 1);
await set({ panel: null });
await press(await reach(page, "joy"));
await press(page.locator('[data-page="revels"]'));
await press(page.locator('[data-world="4"]'));
await fits("revels");
check("festivals of the other worlds can be seen", (await page.locator("[data-revel]").count()) === 5);
await press(page.locator('[data-page="goods"]'));
await press(page.locator('[data-scope="2"]'));
await fits("goods");
const goods = await page.locator("[data-goods]").count();
check("the collection of one world", goods > 0 && goods < 40, goods);
check("nothing in the console", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
