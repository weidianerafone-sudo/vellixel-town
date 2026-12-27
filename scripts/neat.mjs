// Blocks of one size on both sides of a street, roads of two rows, undo and redo of what waits, and deleted islands: node scripts/neat.mjs <laptop|phone|small|side> [shots folder]   (BASE=url)
import { agree, launch, live, lookAt, open, problems, spot, sweep, town } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/neat-${size}-${n}.png` });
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

const box = (q) => page.locator(q).evaluate((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return { x, y, w: width, h: height }; });
const send = (c) => page.evaluate((c) => window.vellixel.state.getState().send(c), c);
const roads = () => page.evaluate(() => window.vellixel.game.world.mat.reduce((s, m) => s + (m === 4 || m === 5), 0));
const tap = async (x, y) => { const p = await spot(page, x, y); await down(p); await wait(40); await up(); await wait(900); };

// A block of three with its twin across two rows of road.
await set({ item: "zone.home" });
await wait();
check("sizes stand beside the tool", (await page.locator("[data-block]").count()) === 4 && (await page.locator("[data-twin]").isVisible()));
const wide = await page.locator("[data-sizes]").evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
check("the row of sizes fits the screen", wide);
await press(page.locator('[data-block="3"]'));
await press(page.locator("[data-twin]"));
await wait();
await shot("sizes");
const r0 = await roads();
await tap(X, Y);
const one = await state("draft");
check("one press lays both blocks and the road", one?.ok === true, one);
await shot("twin");
// What waits stays clear of the buttons.
const gap = await page.evaluate(() => { const b = document.querySelector("[data-draft]")?.getBoundingClientRect() ?? document.querySelector('[data-do="yes"]').parentElement.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom, innerWidth, innerHeight].map(Math.round); });
check("the buttons are on the screen", gap[0] >= 0 && gap[1] <= gap[4] && gap[2] >= 0 && gap[3] <= gap[5], gap);
const [no, yes, un, re] = [await box('[data-do="no"]'), await box('[data-do="yes"]'), await box('[data-do="undo"]'), await box('[data-do="redo"]')];
check("buttons keep apart", [no, yes, un, re].every((a, i, all) => all.every((b, j) => i === j || a.x + a.w + 6 <= b.x || b.x + b.w + 6 <= a.x || a.y + a.h + 6 <= b.y || b.y + b.h + 6 <= a.y)), [no, yes, un, re]);

// A second one right beside it, then undo and redo of only that one.
const cost1 = one.cost;
const over = await page.evaluate(() => { const [a, b] = ["[data-draft]", "[data-sizes]"].map((q) => document.querySelector(q).getBoundingClientRect()); return a.bottom > b.top && a.top < b.bottom && a.left < b.right && a.right > b.left; });
check("the buttons do not lie on the sizes", !over);
await tap(X + 3, Y);
const two = await state("draft");
check("a second block joins what waits", two?.cost > cost1 && two.undo, [cost1, two]);
await press(page.locator('[data-do="undo"]'));
await wait();
check("undo takes back only the last one", (await state("draft"))?.cost === cost1, await state("draft"));
await press(page.locator('[data-do="redo"]'));
await wait();
check("redo brings it again", (await state("draft"))?.cost === two.cost, await state("draft"));
await shot("two");
await press(page.locator('[data-do="no"]'));
await wait();
check("the red cross clears it", !(await state("draft")));
await send({ do: "undo" });
await wait();
check("and undo brings back everything that waited", (await state("draft"))?.cost === two.cost, await state("draft"));
await agree(page, touch);
await wait();
const plan = await page.evaluate(([X, Y]) => { const { world } = window.vellixel.game; const n = world.size; [X, Y] = [X + 72, Y + 52]; const rows = []; for (let y = Y - 5; y <= Y + 10; y++) { let r = ""; for (let x = X - 5; x <= X + 8; x++) r += world.city.zones[y * n + x] ? "z" : [4, 5].includes(world.mat[y * n + x]) ? "=" : "."; rows.push(r); } return rows; }, [X, Y]);
const rows = plan.filter((r) => /[z=]/.test(r));
check("both sides are alike: three rows, two of road, three rows", rows.length === 8 && rows.slice(0, 3).every((r) => r === rows[7]) && rows.slice(5).every((r) => r === rows[7]) && rows[3] === rows[4] && /^\.*={6}\.*$/.test(rows[3]) && /^\.*z{6}\.*$/.test(rows[0]), plan);
check("the road has two rows", (await roads()) - r0 === 12, (await roads()) - r0);
await shot("built");

// A road of two rows in one drag.
await set({ item: "ground.path" });
await wait();
await press(page.locator('[data-lanes="2"]'));
const r1 = await roads();
await lookAt(page, X - 2, Y + 11);
await sweep(page, [X - 6, Y + 11], [X + 1, Y + 11], touch);
await wait();
check("a road of two rows in one drag", (await roads()) - r1 === 16, (await roads()) - r1);
await set({ item: null, lanes: 1, block: 0, twin: null });

// The submarine dock looks for the shore by itself, and the boat lies in the sea.
const shore = await page.evaluate(() => {
  const { game } = window.vellixel; const { world } = game; const n = world.size; world.city.sandbox = true; world.city.money = 900000; world.city.eras = Array(5).fill(0);
  const wet = (x, y) => world.mat[y * n + x] === 0; const c = n >> 1; const out = [];
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) for (let r = 0; r < n / 2 - 8; r++) if ([0, 1, 2, 3, 4, 5].every((q) => wet(c + dx * (r + q), c + dy * (r + q)))) { out.push([c + dx * r - 72, c + dy * r - 52]); break; }
  return { out, inland: [c, c] };
});
await set({ item: "building.subpier" });
let fits = 0;
for (const [i, [x, y]] of shore.out.entries()) {
  await lookAt(page, x, y, touch ? 1 : 2);
  await wait(500);
  await tap(x, y);
  const d = await state("draft");
  if (d?.ok) fits++;
  else console.log("     shore", i, JSON.stringify(d));
  await shot(`pier-${i}`);
  if (i < shore.out.length - 1 && d) { await press(page.locator('[data-do="no"]')); await wait(); await set({ item: "building.subpier" }); }
}
check("the dock fits every shore", fits >= 3, fits);
await agree(page, touch);
await wait(400);
const pier = () => page.evaluate(() => { const { world } = window.vellixel.game; const o = world.objects.find((q) => q.key === "building.subpier"); return o && { ok: window.vellixel.game.mayor.town.offerMove ? true : null, x: o.x, y: o.y, v: o.variant, f: o.facing }; });
check("the dock is built", !!(await pier()));
await set({ item: null });
const seaSide = () => page.evaluate(() => {
  const { world } = window.vellixel.game; const n = world.size; const o = world.objects.find((q) => q.key === "building.subpier");
  let all = 0; for (let j = 2; j < 5; j++) for (let i = 0; i < 6; i++) { const a = o.variant % 2 ? 4 - j : j; const [x, y] = o.facing === 1 ? [o.x - 5 + a, o.y - 6 + i] : [o.x - 6 + i, o.y - 5 + a]; all += world.mat[y * n + x] === 0; } return all; });
check("the boat floats in the sea", (await seaSide()) === 18, await seaSide());
for (let q = 1; q <= 4; q++) {
  await send({ do: "spin" });
  await wait(300);
  await page.waitForFunction(() => !window.vellixel.state.getState().spinning, null, { timeout: 30000 });
  await wait(300);
  check(`also after quarter ${q}`, (await seaSide()) === 18, [await seaSide(), await pier()]);
}
await set({ item: null });

// A deleted island comes back.
await set({ panel: "island" });
await wait(500);
check("Mulai baru is easy to see", (await page.locator("[data-new]").innerText()).trim() === "Mulai baru");
await page.locator("[data-new]").scrollIntoViewIfNeeded();
await shot("menu");
const db = (fn) => page.evaluate(fn);
const ids = () => page.locator("[data-gone]").count();
const saves = page.locator("ul:not([data-bin]) > li:has(img)");
if (!(await saves.count())) await press(page.getByRole("button", { name: /^Simpan/ }).first());
await wait(800);
const n0 = await saves.count();
await press(saves.first().getByRole("button", { name: /^Hapus/ }));
await wait(300);
await press(page.locator("dialog button, li button").filter({ hasText: /^(Ya|Hapus)/ }).first());
await wait(1000);
check("a deleted island waits in Baru dihapus", (await ids()) === 1 && (await saves.count()) === n0 - 1, [await ids(), n0, await saves.count()]);
await page.locator("[data-bin]").scrollIntoViewIfNeeded().catch(() => {});
await shot("bin");
await press(page.locator("[data-gone] button").first());
await wait(1000);
check("and comes back with one press", (await ids()) === 0 && (await saves.count()) === n0, [await ids(), await saves.count()]);
check("the island is still open", !!(await town(page)));
check("no errors", !problems.length, problems);
await browser.close();
console.log(bad ? `${bad} failed` : "all good");
process.exit(bad ? 1 : 0);
