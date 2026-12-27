// Fields of vegetables, the great zoo, the funfair and what residents ask for: node scripts/harvest.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, lookAt, open, opened, problems, sweep } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/harvest-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
// Open ground of 34 by 26 tiles becomes meadow, and everything new is built there by the rules of the town.
const spot = await page.evaluate(() => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  town.city.guide = -1;
  Object.assign(town.city, { money: 1e7, rank: 6, eras: Array(5).fill(0) });
  const n = town.n;
  const [W, D] = [22, 26];
  let best = null;
  for (let y = 12; y < n - 12 - D; y++) for (let x = 12; x < n - 12 - W; x++) {
    let c = 0;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = (y + j) * n + x + i; c += !town.full[k] && ![0, 3].includes(game.world.mat[k]) && game.world.level[k] === game.world.level[y * n + x] ? 1 : 0; }
    if (c > (best?.c ?? 0)) best = { x, y, c };
  }
  const { x, y } = best;
  const all = Array.from({ length: W * D }, (_, i) => (y + Math.floor(i / W)) * n + x + (i % W));
  const inside = new Set(all);
  const gone = game.world.objects.filter((o) => inside.has(town.tileOf(o)));
  town.buy(town.offerClear(gone, all).deal);
  const flat = town.offerGround("ground.flatten", all, game.world.level[y * n + x]);
  if (flat.ok) town.buy(flat.deal);
  const why = [];
  const buy = (o, name) => { const e = o.ok ? town.buy(town.name(o.deal)) : o.why; if (e) why.push(`${name}: ${e}`); };
  const put = (key, i, j, w, d) => buy(town.offerThing({ key, variant: 0, facing: 0, x: x + i + (w > 1 || d > 1 ? w : 0.5), y: y + j + (w > 1 || d > 1 ? d : 0.5), mine: true }), key);
  put("zoo.1.great", 0, 0, 11, 9);
  put("rides.1.coaster", 12, 0, 7, 5);
  put("rides.1.wheel", 12, 6, 5, 2);
  put("rides.1.carousel", 18, 6, 3, 3);
  put("rides.1.circus", 0, 10, 4, 4);
  put("rides.1.flume", 5, 10, 5, 4);
  put("rides.1.train", 11, 10, 5, 4);
  put("rides.1.drop", 17, 10, 2, 2);
  const crops = ["melon", "carrot", "potato", "corn", "cabbage", "pumpkin", "eggplant", "tomato", "chilli", "strawberry", "sunflower"];
  crops.forEach((c, q) => buy(town.offerField(`crop.1.${c}`, [0, 1, 2, 3, 4].flatMap((j) => [0, 1].map((i) => (y + 15 + j) * n + x + q * 2 + i))), c));
  buy(town.offerGround("ground.paddy", [21, 22, 23, 24, 25].flatMap((j) => Array.from({ length: 10 }, (_, i) => (y + j) * n + x + i)), 0), "paddy");
  // The age only lent its things: dressing the whole town in it would slow the rest down.
  town.city.eras = [];
  window.vellixel.state.getState().send({ do: "look", at: (y + 9) * n + x + 10 });
  return { x, y, n, why, fed: town.greens };
});
check("zoo, rides, crops and rice are built", !spot.why.length, spot.why);
await wait(1500);
await shot("fun");
await page.evaluate(({ x, y, n }) => window.vellixel.state.getState().send({ do: "look", at: (y + 19) * n + x + 8 }), spot);
await wait(900);
await shot("fields");
// Sow with a drag, like a zone.
const touch = size !== "laptop";
// The helpers count tiles as on the first, smaller island.
const [sx, sy] = [spot.x - 72, spot.y - 52];
// On a small phone only the ground below the news is free.
await (size === "small" ? lookAt(page, sx + 9, sy + 15, 1) : lookAt(page, sx + 15, sy + 23, touch ? 1 : 2));
await set({ item: "crop.1.tea", panel: null });
// The view glides there, slowly on a slow machine.
for (let was = "", i = 0; i < 20; i++) {
  await wait(500);
  const is = await page.evaluate(() => { const { cam } = window.vellixel.game; return [cam.x, cam.y].map(Math.round).join(); });
  if (is === was) break;
  was = is;
}
await sweep(page, [sx + 12, sy + 22], [sx + 16, sy + 24], touch);
await wait(300);
const teas = () => page.evaluate(() => window.vellixel.game.world.objects.filter((o) => o.key === "crop.1.tea").length);
check("a drag sows a whole field", (await teas()) === 15, await page.evaluate(({ x, y }) => window.vellixel.game.world.objects.filter((o) => o.key === "crop.1.tea").map((o) => [o.x - x, o.y - y].join()), spot));
await shot("sown");
await set({ item: null, panel: null });
// The residents and their wishes come first among the missions.
await page.evaluate(() => {
  const { game, state } = window.vellixel;
  const { town } = game.mayor;
  for (let d = 0; d < 60 && town.city.favours.list.length < 4; d++) (town.city.favours.rest = 0), town.step();
  const f = town.city.favours.list[0];
  Object.assign(f, { kind: "wish", wish: "corner", from: 999, want: 2, done: false });
  game.mayor.touch();
  state.getState().send({ do: "look", at: f.at });
});
await wait(600);
const top = page.locator("[data-news] [data-ask]");
check("the line at the top tells what a resident wants", (await top.count()) === 1 && /ingin|want|:/.test(await top.innerText()), await page.locator("[data-news]").innerText());
await shot("top");
await set({ panel: "quests" });
await wait(500);
check("wishes of the residents open first", (await page.locator('[data-page="people"][aria-pressed="true"]').count()) === 1 && (await page.locator("[data-favour]").count()) >= 3);
check("somebody wants a shop", /toko|shop/i.test(await page.locator('[data-favour="wish"] h3').first().innerText()));
await shot("people");
await page.locator('[data-page="quests"]').click();
await wait(200);
check("missions are told as wishes too", (await page.locator("section ul li").filter({ hasText: /ingin|want/i }).count()) >= 2);
await shot("missions");
const wide = await page.evaluate(() => [...document.querySelectorAll('[data-page]')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
check("the tabs have room for their names", !wide.length, wide);
// The menu.
for (const [item, tab] of [["zoo.1.zoo", "Attractions"], ["crop.1.melon", "Fields"]]) {
  await set({ panel: "inventory", item: null });
  await wait(300);
  await page.locator(`#tab-${tab}`).click();
  await wait(400);
  check(`${item} is in the menu`, (await page.locator(`#cards [data-item="${item}"]`).count()) === 1);
  check("no single pens any more", (await page.locator('#cards [data-item*=".pen"]').count()) === 0);
  await shot(`menu-${tab}`);
}
// Free building: the brush sows too.
await page.evaluate(() => window.vellixel.state.getState().send({ do: "open", island: null, mode: "free", terrain: "plain" }));
await page.waitForFunction(() => { const s = window.vellixel.state.getState(); return s.mode === "free" && s.ready && !s.opening && !s.curtain; }, null, { timeout: 60000 });
await set({ welcome: false, panel: null });
await lookAt(page, 126, 146, touch ? 1 : 2);
await set({ item: "crop.1.pumpkin", brush: 3 });
await wait(300);
await sweep(page, [122, 146], [130, 146], touch);
await wait(400);
const sown = await page.evaluate(() => window.vellixel.game.world.objects.filter((o) => o.key === "crop.1.pumpkin").length);
check("the brush sows in free building", sown >= 24, sown);
await shot("free");
check("no errors", !problems.length, problems.slice(0, 3));
await browser.close();
process.exit(bad ? 1 : 0);
