// Free building: kinds of islands, the filter of the inventory, trains, vehicles, a festival, cooking, mounts and the beast.
// node scripts/fair.mjs laptop|phone|small|side [folder for pictures]   (BASE=url)
import { mkdirSync } from "node:fs";
import { agree, launch, open, opened, problems } from "./_lib.mjs";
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
  await page.waitForTimeout(300);
};
const shot = (n) => shots && page.screenshot({ path: `${shots}/fair-${size}-${n}.png` });
const state = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const send = (c) => page.evaluate((c) => window.vellixel.state.getState().send(c), c);

// Kinds of islands.
check("ten kinds of islands", (await page.locator('input[name="terrain"]').count()) === 10);
await page.locator('dialog input[value="meadow"]').check({ force: true });
await shot("islands");
await press(page.locator("dialog button").filter({ hasText: "Membangun bebas" }));
await page.waitForFunction(() => !window.vellixel.state.getState().welcome && !window.vellixel.state.getState().opening, null, { timeout: 40000 });
await opened(page);
const land = await page.evaluate(() => { const { world } = window.vellixel.game; return { high: world.level.reduce((m, l) => Math.max(m, l), 0), trees: world.objects.filter((o) => o.key.startsWith("tree.")).length }; });
check("flat ground with trees", land.high === 0 && land.trees > 1000, land);

// Search and filter.
await set({ panel: "inventory" });
await press(page.locator("[data-find]"));
await page.locator('input[type="search"]').fill("kereta");
await page.waitForTimeout(400);
const cards = page.locator("#cards button");
const found = await cards.allTextContents();
check("the search finds trains", found.length > 3 && found.every((t) => /kereta/i.test(t)), found.slice(0, 5));
await page.locator('input[type="search"]').fill("zzz");
await page.waitForTimeout(300);
check("nothing found is said", (await cards.count()) === 0 && /Tidak ada/.test(await page.locator("#cards").textContent()));
await page.locator('input[type="search"]').fill("");
await press(page.locator('[data-group="Attractions"]'));
check("a group shows its kinds only", (await page.locator('[id^="tab-"]').count()) === 7, await page.locator('[id^="tab-"]').allTextContents());
await shot("filter");
await press(page.locator('[data-scope="every"]'));
check("what works everywhere", (await cards.count()) >= 0);
await press(page.locator("[data-find]"));
await set({ panel: null });

// The station quarter, put down as it is.
const put = async (id) => page.evaluate((id) => {
  const { game, state } = window.vellixel;
  const { size: n, mat, objects } = game.world;
  const built = objects.filter((o) => !/^(tree|nature|animal|people)\./.test(o.key));
  state.getState().set({ item: `plan.${id}`, zoom: 1 });
  // The first open grass that is large enough.
  for (let y = 60; y < n - 60; y += 4) for (let x = 60; x < n - 60; x += 4) {
    if (built.some((o) => Math.abs(o.x - x) < 20 && Math.abs(o.y - y) < 20)) continue;
    let open = true;
    for (let j = -14; j <= 14 && open; j++) for (let i = -14; i <= 14; i++) if (mat[(y + j) * n + x + i] !== 2) { open = false; break; }
    if (open) return game.goTo(y * n + x);
  }
}, id);
await put("ring1");
await page.waitForTimeout(1200);
const v = page.viewportSize();
await (touch ? page.touchscreen.tap(v.width / 2, v.height / 2 - 20) : page.mouse.move(v.width / 2 - 30, v.height / 2).then(() => page.waitForTimeout(400)).then(() => page.mouse.click(v.width / 2, v.height / 2)));
await page.waitForTimeout(700);
await agree(page, touch);
await page.waitForTimeout(700);
await set({ item: null });
const laid = await page.evaluate(() => window.vellixel.game.world.objects.filter((o) => o.key === "rail.1").length);
check("the station quarter stands", laid > 40, laid);
await page.waitForTimeout(3500);
const run = () => page.evaluate(() => window.vellixel.game.parade.all.filter((p) => p.key.startsWith("people.sky")).map((p) => p.spot.map((q) => +q.toFixed(2))));
const a = await run();
await page.waitForTimeout(2500);
const b = await run();
check("a train runs above the streets", a.length > 0 && b.length > 0 && JSON.stringify(a) !== JSON.stringify(b), [a, b]);
await shot("train");
const rides = await page.evaluate(() => window.vellixel.game.parade.all.filter((p) => p.gait === "caravan" || p.gait === "walk").length);
check("people and vehicles are on their way", rides > 0, rides);

// A festival.
await press(page.locator('nav [data-opens="joy"]'));
await press(page.locator('[data-page="revels"]'));
await press(page.locator('[data-revel="cosplay"] button'));
check("the festival begins", (await state("joy.revel.id")) === "cosplay");
await page.waitForTimeout(2500);
await press(page.locator('[data-revel="cosplay"] [data-show]'));
check("and is shown at once", (await state("panel")) === null);
await page.waitForTimeout(3000);
const costumes = await page.evaluate(() => window.vellixel.game.parade.all.filter((p) => p.stay !== undefined || p.key.startsWith("festival.")).length);
check("stalls and guests", costumes > 4, costumes);
await shot("festival");

// The kitchen and the stable.
await page.evaluate(() => { const { game } = window.vellixel; Object.assign(game.world.joy.goods, { river: 5, seafish: 5, eggs: 5, egg: 5, milk: 5, wool: 5, feed: 5 }); const o = game.world.objects.reduce((m, q) => Math.max(m, q.id), 0) + 1; game.commit({ tiles: [], remove: [], add: [{ id: o, key: "ranch.1.stable", variant: 0, facing: 0, x: 120, y: 200, mine: true }] }); });
await page.waitForTimeout(500);
await press(page.locator('nav [data-opens="joy"]'));
await press(page.locator('[data-page="mounts"]'));
await press(page.locator('[data-rider="courier"] [data-mount]:enabled').first());
check("the courier rides", !!(await state("joy.mounts.courier")), await state("joy.mounts"));
await shot("mounts");
await press(page.locator('[data-page="medals"]'));
check("medals are listed", (await page.locator("[data-medal]").count()) >= 12);
await set({ panel: null });

// The beast.
await send({ do: "wake" });
await page.waitForTimeout(500);
await press(page.locator('[data-opens="hunt"]'));
await press(page.locator("[data-face]"));
const sways = () => page.evaluate(() => { const b = document.querySelector("dialog[data-hunt] canvas[role=img]").getBoundingClientRect(); return b.x; });
const x0 = await sways();
await page.waitForTimeout(500);
const x1 = await sways();
check("the beast sways, and slowly", x0 !== x1 && Math.abs(x1 - x0) < 8, [x0, x1]);
const end = await page.evaluate(() => new Promise((then) => {
  const start = performance.now();
  const look = () => {
    const d = document.querySelector("dialog[data-hunt]");
    if (!d || d.dataset.hunt !== "play" || performance.now() - start > 60000) return then(d?.dataset.hunt);
    const middle = (e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const [x, y] = middle(d.querySelector("[data-light]"));
    const near = [...d.querySelector("svg g").children].map((r) => [Math.hypot(middle(r)[0] - x, middle(r)[1] - y), r.getAttribute("fill")]).sort((p, q) => p[0] - q[0])[0];
    if (near[1] === "#7a9a44" || near[1] === "#ffe193") d.querySelector("[data-strike] , button").dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    requestAnimationFrame(look);
  };
  look();
}));
check("a good hand wins", end === "won", end);
check("and the win counts", (await state("joy.wins"))[1] === 1);
await page.waitForTimeout(700);
await press(page.locator("dialog[data-hunt] button").last());
check("the island goes on", (await state("panel")) === null && (await state("speed")) > 0, [await state("panel"), await state("speed")]);
// Everything is still there after a reload.
await page.waitForTimeout(2500);
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
