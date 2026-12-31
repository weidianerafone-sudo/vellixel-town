// The island turned by quarters, and buildings that one can look through: node scripts/turns.mjs <laptop|phone|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/turns-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const still = async () => {
  await page.waitForFunction(() => { const s = window.vellixel.state.getState(); return !s.spinning && s.ready; }, null, { timeout: 40000 });
  await wait(500);
};
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0, zoom: 1.5 });
await page.evaluate(() => { window.vellixel.game.world.city.guide = -1; });
/** What must be the same whichever way the island lies. */
const facts = () => page.evaluate(() => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  town.stale = true;
  town.fresh();
  const { world } = game;
  const n = world.size;
  const middle = game.tileAt({ x: game.cam.x, y: game.cam.y });
  const covered = Object.fromEntries(Object.entries(town.cover).map(([q, a]) => [q, a.reduce((s, v) => s + v, 0)]));
  return {
    pop: Math.round(town.pop), turn: world.turn ?? 0, roads: world.mat.reduce((s, m) => s + (m === 4 || m === 5), 0), zones: world.city.zones.reduce((s, z) => s + (z ? z : 0), 0), covered, objects: world.objects.length,
    near: world.objects.map((o) => [Math.hypot(o.x - middle.x, o.y - middle.y), o.id]).sort((a, b) => a[0] - b[0]).slice(0, 12).map((q) => q[1]),
    out: world.objects.filter((o) => o.x < 0 || o.y < 0 || o.x > n || o.y > n).length, all: JSON.stringify(world.objects.slice(0, 400).map((o) => [o.id, o.key, o.facing, +o.x.toFixed(1), +o.y.toFixed(1)])),
    depth: game.sorted.errors(new Float64Array(game.sorted.rank)).length,
  };
});
const a = await facts();
await still();
await shot("0");
const close = (p, q) => { const [m, n] = [JSON.parse(p), JSON.parse(q)]; return m.every((o, i) => o.slice(0, 3).join() === n[i].slice(0, 3).join() && Math.abs(o[3] - n[i][3]) < 0.15 && Math.abs(o[4] - n[i][4]) < 0.15); };
const times = [];
const spins = [];
for (let q = 1; q <= 4; q++) {
  const t0 = Date.now();
  await press(page.locator("[data-spin]"));
  await wait(250);
  await still();
  times.push(Date.now() - t0 - 750);
  spins.push(await page.evaluate(() => Math.round(window.vellixel.game.spinMs)));
  const b = await facts();
  check(`quarter ${q}: the same town`, b.pop === a.pop && b.roads === a.roads && b.zones === a.zones && b.objects === a.objects && Object.keys(a.covered).every((q) => Math.abs(a.covered[q] - b.covered[q]) <= a.covered[q] * 0.02), [a, b].map((v) => ({ ...v, all: 0 })));
  check(`quarter ${q}: the place in the middle stays`, b.near.filter((id) => a.near.includes(id)).length >= 7, [a.near, b.near]);
  check(`quarter ${q}: everything is on the map and drawn in order`, !b.out && !b.depth && b.turn === q % 4, [b.out, b.depth, b.turn]);
  if (q === 4) check("four quarters bring everything back", close(a.all, b.all), (() => { const [p, q] = [JSON.parse(a.all), JSON.parse(b.all)]; return p.map((o, i) => [o, q[i]]).filter(([o, r]) => JSON.stringify(o) !== JSON.stringify(r)).slice(0, 4); })());
  if (q < 4) await shot(String(q));
}
console.log("     ms for a quarter:", times.join(" "), "of which work", spins.join(" "));

// It answers at once, and presses while it turns wait for their turn.
const quick = await page.evaluate(async () => {
  const { game, state } = window.vellixel;
  const t0 = performance.now();
  state.getState().send({ do: "spin" });
  let moves = false;
  while (!moves && performance.now() - t0 < 3000) {
    await new Promise((r) => requestAnimationFrame(r));
    moves = !!document.querySelector("[data-turning]");
  }
  const first = performance.now() - t0;
  state.getState().send({ do: "spin" });
  state.getState().send({ do: "spin" });
  state.getState().send({ do: "spin" });
  return { moves, first: Math.round(first), turn: game.world.turn };
});
await wait(200);
await still();
await wait(300);
await still();
check("the picture begins to turn with the press", quick.moves, quick);
check("quick presses are not lost", (await page.evaluate(() => window.vellixel.game.world.turn ?? 0)) === 0, await page.evaluate(() => window.vellixel.game.world.turn));
check("no old picture stays behind", !(await page.locator("[data-turning]").count()));
console.log("     until it moves:", quick.first, "ms");

// Undo reaches back over a turn.
const count = () => page.evaluate(() => window.vellixel.game.world.objects.length);
const before = await count();
const gone = await page.evaluate(() => {
  const { game, state } = window.vellixel;
  const m = game.tileAt({ x: game.cam.x, y: game.cam.y });
  const o = game.world.objects.filter((o) => o.mine && /^decor|^light|^tree/.test(o.key)).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
  state.getState().set({ selected: { id: o.id, label: "x" } });
  state.getState().send({ do: "remove" });
  return o.id;
});
await wait();
check("one thing is taken away", (await count()) === before - 1);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "spin" }));
await wait(250);
await still();
await page.evaluate(() => window.vellixel.state.getState().send({ do: "undo" }));
await wait();
check("undo still works after a turn", (await count()) === before && (await page.evaluate((id) => window.vellixel.game.world.objects.some((o) => o.id === id), gone)));

// Something in hand comes along.
await set({ item: "building.clinic", zoom: 1.5 });
await wait();
const v = page.viewportSize();
await (touch ? page.touchscreen.tap(v.width / 2, v.height * (size === "side" ? 0.6 : 0.5)) : page.mouse.move(v.width / 2, v.height / 2).then(() => page.mouse.click(v.width / 2, v.height / 2)));
await wait(700);
const waits = await page.evaluate(() => !!window.vellixel.state.getState().draft);
const pin = () => page.evaluate(() => { const { game } = window.vellixel; const s = game.editor.spot("building.clinic", game.editor.at); return game.world.objects.map((o) => [Math.hypot(o.x - s.x+ 2, o.y - s.y+ 2), o.id]).sort((p, q) => p[0] - q[0]).slice(0, 8).map((q) => q[1]); });
const p0 = waits && (await pin());
await page.keyboard.press("q");
await wait(250);
await still();
const p1 = waits && (await pin());
check("a building that waits turns along", waits && (await page.evaluate(() => !!window.vellixel.state.getState().draft)) && p0.filter((id) => p1.includes(id)).length >= 5, [waits, p0, p1]);

// Behind a tall building: it fades where the hand is.
const tall = await page.evaluate(() => {
  const { game } = window.vellixel;
  const o = game.list.filter((a) => a.art.reach.h > 90 && !a.walker && a.o.key.startsWith("building.")).sort((p, q) => q.art.reach.h - p.art.reach.h)[0];
  game.cam.x = o.x;
  game.cam.y = o.y - 20;
  game.glide = null;
  return o && { id: o.o.id, key: o.o.key, x: o.o.x, y: o.o.y, w: o.stand.box.x1 - o.stand.box.x0, d: o.stand.box.y1 - o.stand.box.y0 };
});
await set({ item: null });
await wait(900);
await shot("tall");
const behind = await page.evaluate((o) => { const { game, state } = window.vellixel; state.getState().set({ item: "decor.well" }); game.editor.at = game.cornerAt(Math.round(o.x - o.w - 1), Math.round(o.y - o.d - 1)); game.editor.pinned = true; game.editor.refresh(); return game.focus; }, tall);
await wait(500);
const faint = () => page.evaluate(() => window.vellixel.game.nearby().filter((a) => a.faint && a.node.visible).length);
const some = await faint();
check("only what hides the place in hand is see-through", some > 0 && some < 40 && (await page.evaluate((id) => !!window.vellixel.game.actors.get(id).faint, tall.id)), [some, tall, behind]);
await shot("behind");
await page.keyboard.press("Escape");
await set({ item: null });
await wait();
check("and whole again after that", (await faint()) === 0, await faint());
if (!(await page.locator("[data-clear]").count())) await press(page.locator('nav [data-opens="menu"]')), await wait(300);
await press(page.locator("[data-clear]"));
await wait(900);
check("the eye button looks through everything", (await faint()) > some);
await shot("clear");
await press(page.locator("[data-clear]"));
await wait(500);
check("and back", (await faint()) === 0);

// The turn is kept with the island.
const kept = await page.evaluate(() => { const s = window.vellixel.state.getState().pack(); return [s.turn ?? 0, window.vellixel.game.world.turn]; });
check("the save knows how it lies", kept[0] === kept[1], kept);

// The same on an island without a town.
await page.evaluate(() => new Promise((then) => window.vellixel.state.getState().send({ do: "open", mode: "free", terrain: "meadow", then })));
await set({ welcome: false, panel: null, zoom: 1.5 });
await still();
await page.evaluate(() => { const { game } = window.vellixel; const m = game.tileAt({ x: game.cam.x, y: game.cam.y }); const id = game.world.objects.reduce((s, o) => Math.max(s, o.id), 0) + 1; game.editor.lay({ tiles: [], remove: [], add: [{ id, key: "building.pagoda", variant: 0, facing: 0, x: Math.round(m.x) + 2, y: Math.round(m.y) + 2, mine: true }] }); window.made = id; });
const at = () => page.evaluate(() => { const { game } = window.vellixel; const o = game.world.objects.find((q) => q.id === window.made); const m = game.tileAt({ x: game.cam.x, y: game.cam.y }); return o ? Math.round(Math.hypot(o.x - m.x, o.y - m.y)) : null; });
const near = await at();
await press(page.locator("[data-spin]"));
await wait(250);
await still();
check("a free island turns too", near !== null && (await at()) !== null && Math.abs((await at()) - near) < 5, [near, await at()]);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "undo" }));
await wait();
check("and its undo as well", (await at()) === null);
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
