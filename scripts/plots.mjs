// Drags that are easy to aim, plots without empty strips, ready-made plots and tidy paddies: node scripts/plots.mjs <laptop|phone|small|side> [shots folder]   (BASE=url)
import { agree, launch, live, lookAt, open, problems, spot, sweep, town } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/plots-${size}-${n}.png` });
const state = (k) => page.evaluate((k) => window.vellixel.state.getState()[k], k);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const wait = (ms = 250) => page.waitForTimeout(ms);
const press = (l) => (touch ? l.tap() : l.click());
const cdp = await page.context().newCDPSession(page);
const down = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] }) : page.mouse.move(p.x, p.y).then(() => page.mouse.down()));
const move = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }) : page.mouse.move(p.x, p.y));
const up = () => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }) : page.mouse.up());
const zones = (z) => page.evaluate((z) => window.vellixel.game.world.city.zones.reduce((n, v) => n + (v === z ? 1 : 0), 0), z);
/** Presses on one tile and walks to others, and tells the size at each. */
const walk = async (from, ...stops) => {
  const sizes = [];
  let was = await spot(page, ...from);
  await down(was);
  for (const s of stops) {
    const p = await spot(page, ...s);
    for (let i = 1; i <= 6; i++) await move({ x: was.x + ((p.x - was.x) * i) / 6, y: was.y + ((p.y - was.y) * i) / 6 });
    was = p;
    await wait(60);
    sizes.push(await state("size"));
  }
  return sizes;
};

await page.evaluate(() => window.vellixel.state.getState().send({ do: "open", island: null, mode: "city", terrain: "plain" }));
await page.waitForFunction(() => { const s = window.vellixel.state.getState(); return s.mode === "city" && s.ready && !s.opening && !s.curtain; }, null, { timeout: 60000 });
await set({ welcome: false, speed: 0 });
await page.evaluate(() => { const { game } = window.vellixel; game.world.city.guide = -1; game.world.city.money = 90000; game.world.city.disasters = false; game.mayor.touch(); });
await wait(600);
const [X, Y] = [126, 154];
await lookAt(page, X, Y, touch ? 1 : 2);
await set({ item: "ground.path" });
await sweep(page, [X - 6, Y], [X + 6, Y], touch);

// Two by two, however the hand shakes.
await set({ item: "zone.home" });
const sizes = await walk([X - 6, Y + 1], [X - 5, Y + 1], [X - 5, Y + 2], [X - 5.3, Y + 2.3], [X - 4.6, Y + 1.7]);
check("a small drag gives 2 x 2 and stays so", sizes.every((s) => s === "2 x 2"), sizes);
check("the size stands beside the pointer", await page.locator("[data-size]").isVisible());
await shot("two");
await up();
await wait();
check("the plot waits", (await state("draft"))?.ok === true && (await state("size")) === null);
// Its corner is pulled further.
const more = await walk([X - 5, Y + 2], [X - 2, Y + 4]);
check("a corner that is pulled makes it larger", more[0] === "5 x 4", more);
await shot("corner");
await up();
await agree(page, touch);
check("so many tiles are zoned", (await zones(1)) >= 20);

// Five by five, and a strip that lies too far away.
await set({ item: "zone.home" });
const five = await walk([X + 1, Y - 5], [X + 5, Y - 1]);
const quote = await state("quote");
check("five by five", five[0] === "5 x 5" && quote.builds === 4, [five, quote]);
check("tiles too far from the road are counted", quote.far === 5, quote);
await shot("five");
await up();
await agree(page, touch);
await wait(400);
check("and the game says why they stay empty", /5 petak/.test((await state("notice"))?.text ?? ""), await state("notice"));
await set({ item: null });
await press(page.locator("body")).catch(() => {});
const why = async (x, y) => { const p = await spot(page, x, y); await (touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(); return (await state("notice"))?.text ?? ""; };
check("a click on such a tile explains it", /Terlalu jauh/.test(await why(X + 3, Y - 5)), await state("notice"));
await set({ item: "ground.path" });
await sweep(page, [X + 1, Y - 6], [X + 8, Y - 6], touch);
await set({ item: "zone.work" });
await sweep(page, [X - 6, Y - 4], [X - 1, Y - 1], touch);
await set({ item: null });
await live(page, 150);
const left = await page.evaluate(([x, y]) => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  const n = game.world.size;
  const plants = new Set(game.world.objects.filter((o) => /^(tree|nature)/.test(o.key)).map((o) => Math.floor(o.y) * n + Math.floor(o.x)));
  const out = { built: 0, garden: 0, bare: 0 };
  for (let j = y - 5; j < y; j++) for (let i = x + 1; i <= x + 5; i++) { const k = (j + 52) * n + i + 72; out[town.full[k] ? "built" : plants.has(k) ? "garden" : "bare"]++; }
  return { ...out, lots: town.city.lots.size };
}, [X, Y]);
check("no tile of five by five stays bare", left.built >= 16 && left.bare <= 1, left);
await wait(700);
await shot("town");

// Ready-made plots.
await press(page.locator('nav [data-opens="inventory"]'));
await press(page.locator("#tab-Zones"));
await wait(900);
const cards = page.locator("#cards [data-item]");
check("the zones have many cards", (await cards.count()) >= 35, await cards.count());
await shot("cards");
await lookAt(page, X, Y + 14);
const before = [await zones(1), await zones(2), (await town(page)).money];
await cards.locator("xpath=self::*[@data-item='plan.plot-corner']").scrollIntoViewIfNeeded();
await press(page.locator('[data-item="plan.plot-corner"]'));
await wait(400);
check("a plot in hand can be turned and bought", (await state("draft"))?.ok && (await state("draft")).turns, await state("draft"));
await shot("plot");
await agree(page, touch);
await wait(400);
check("it brings its zones and its road", (await zones(1)) === before[0] + 16 && (await zones(2)) === before[1] + 16 && (await town(page)).money < before[2], [before, await zones(1), await zones(2)]);

// Paddies: a large one, a strip and a single tile.
await lookAt(page, X, Y + 30, touch ? 1 : 2);
await set({ item: "ground.paddy" });
await sweep(page, [X - 7, Y + 25], [X + 1, Y + 32], touch);
await set({ item: "ground.paddy" });
await sweep(page, [X + 4, Y + 24], [X + 4, Y + 33], touch);
await set({ item: "ground.paddy" });
await sweep(page, [X + 7, Y + 27], [X + 8, Y + 33], touch);
await set({ item: null });
for (const season of ["spring", "summer", "autumn", "winter"]) {
  await set({ season });
  await wait(700);
  await shot(`paddy-${season}`);
}
check("nothing in the console", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
