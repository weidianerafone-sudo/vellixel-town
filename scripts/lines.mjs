// Whole lines from stop to stop, slanted track, people on the stairs, power, cards of the age, and the arrows of Kon: node scripts/lines.mjs <laptop|phone> [shots folder] [trains|rest]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots, part = process.env.PART] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/lines-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const run = (f, a) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a);
const until = (f, a, ms = 25000) => page.waitForFunction(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a, { timeout: ms }).then(() => true, () => false);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
await run("(t, g) => { t.city.guide = -1; t.city.lesson = null; Object.assign(t.city, { money: 1e8, rank: 6, disasters: false, eras: [0, 0] }); g.mayor.touch(); }");

// Nothing of a later age can be taken early, and the fast train is gone.
await run("(t, g) => { t.city.eras = [0]; g.mayor.touch(); }");
await set({ panel: "inventory" });
await page.locator('[id="tab-Traffic"]').evaluate((b) => b.click());
await wait(500);
await page.locator('#cards [data-item="line.1.plane"]').evaluate((b) => b.click());
check("the airline waits for Showa", (await run("(t, g, s) => s.getState().item")) !== "line.1.plane" && /Showa/.test(await page.locator('#cards [data-item="line.1.plane"]').textContent()));
check("no fast train on the shelf", (await page.locator('#cards [data-item$=".fast"]').count()) === 0);
await run("(t, g) => { t.city.eras = [0, 0]; g.mayor.touch(); }");
await set({ panel: null, item: null });

// Free meadows, the farther apart the better, around the middle of the town.
const meadow = (key, count, gap) => run(`(t, g, s, [key, count, gap]) => {
  const near = t.tileOf(t.objects.get([...t.city.lots.values()][0].id)), n = t.n, out = [];
  for (let r = 0; r < 60 && out.length < count; r += 3) for (let a = -r; a <= r && out.length < count; a += 3) for (let b = -r; b <= r && out.length < count; b += Math.abs(a) === r ? 3 : 2 * r || 3) {
    const [x, y] = [near % n + a, Math.floor(near / n) + b];
    if (x < 10 || y < 10 || x > n - 10 || y > n - 10 || out.some(([p, q]) => Math.hypot(p - x, q - y) < gap || Math.abs(p - x) < 5 || Math.abs(q - y) < 5)) continue;
    if (t.offerThing({ key, variant: 0, facing: 0, x, y, mine: true }).ok) out.push([x, y]);
  }
  return out;
}`, [key, count, gap]);
const click = async ([x, y]) => {
  await run("(t, g, s, [x, y]) => s.getState().send({ do: 'look', at: y * t.n + x })", [x, y]);
  await wait(900);
  const spot = () => run(`(t, g, s, [x, y]) => {
    const p = g.cornerAt(x + 0.5, y + 0.5), z = g.cam.scale / devicePixelRatio;
    return [(p.x - g.cam.left) * z, (p.y - g.cam.top) * z];
  }`, [x, y]);
  let at = await spot();
  // The island glides there, slower on a busy machine.
  for (let i = 0; i < 20; i++) {
    await wait(150);
    const now = await spot();
    if (Math.hypot(now[0] - at[0], now[1] - at[1]) < 1) break;
    at = now;
  }
  const over = () => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.tagName === "CANVAS" ? null : `${e?.tagName} ${e?.closest("[data-do]")?.dataset.do ?? e?.className}`; }, at);
  // As a player would, pull the island aside when a button lies over the place.
  for (let i = 0; i < 3 && (await over()); i++) {
    console.log("ok   note: a menu lay over the place:", await over());
    await run("(t, g) => { g.cam.y += g.cam.h * 0.15; }");
    await wait(300);
    at = await spot();
  }
  if (size === "laptop") await page.mouse.click(...at);
  else await page.touchscreen.tap(...at);
  await wait(350);
};
const take = async (tab, id) => {
  await set({ panel: "inventory" });
  await page.locator(`[id="tab-${tab}"]`).evaluate((b) => b.click());
  await wait(300);
  await page.locator(`#cards [data-item="${id}"]`).evaluate((b) => b.click());
  await wait(500);
};
await set({ zoom: size === "laptop" ? 2 : 1 });

const count = (test) => run("(t, g, s, q) => g.world.objects.filter((o) => new RegExp(q).test(o.key)).length", test);
for (const [kind, key, stops, gap] of [["train", "transit.1.station", 3, 18], ["ground", "transit.1.halt", 2, 16], ["bus", "transit.1.shelter", 3, 20], ["plane", "air.1.strip", 2, 16]]) {
  if (part && (part === "trains") !== (kind === "train" || kind === "ground")) continue;
  const places = await meadow(key, stops, gap);
  const before = await count(`^${key}$`);
  await take("Traffic", `line.1.${kind}`);
  check(`${kind}: the card is in the hand`, (await run("(t, g, s) => s.getState().item")) === `line.1.${kind}`);
  for (const [i, p] of places.entries()) {
    await click(p);
    if (!i) check(`${kind}: one stop is not a line yet`, await page.locator('[data-do="yes"]').isDisabled());
  }
  const draft = await run("(t, g, s) => s.getState().draft");
  check(`${kind}: every click counts`, (await run("(t, g) => g.editor.stops.length")) === stops, [places, await run("(t, g) => g.editor.stops")]);
  check(`${kind}: the whole line has a price`, draft?.ok && draft.cost > 100, [draft, places]);
  await shot(`${kind}-plan`);
  // One step back and forth again.
  await page.locator('[data-do="undo"]').evaluate((b) => b.click());
  await wait(200);
  const less = await run("(t, g, s) => s.getState().draft");
  await page.locator('[data-do="redo"]').evaluate((b) => b.click());
  await wait(200);
  check(`${kind}: undo takes one stop away`, stops === 2 ? !less?.ok : less?.cost < draft?.cost, less);
  await page.locator('[data-do="yes"]').evaluate((b) => b.click());
  await wait(600);
  check(`${kind}: every stop stands`, (await count(`^${key}$`)) === before + stops, [before, await count(`^${key}$`)]);
  if (kind === "ground") {
    // The whole line goes and comes back with one press, and a plan outlasts a turn of the island.
    await page.evaluate(() => window.vellixel.state.getState().send({ do: "undo" }));
    await wait(700);
    check("one undo takes the line away", (await count("^rail\\.1\\.ground$")) === 0 && (await count(`^${key}$`)) === before, [await count(`^${key}$`)]);
    await page.evaluate(() => window.vellixel.state.getState().send({ do: "redo" }));
    await wait(700);
    check("and redo brings it back", (await count(`^${key}$`)) === before + stops);
  }
  if (kind === "train" || kind === "ground") {
    await set({ speed: 1 });
    await until("(t, g, s, n) => g.parade.nets.some((q) => q.stations.length >= n)", stops, 8000);
    const l = await run(`(t, g, s, low) => {
      const tiles = g.world.objects.filter((o) => (low ? /^rail\\.1\\.ground$/ : /^rail\\.1$/).test(o.key)).map((o) => ({ v: g.lookFor(o).variant }));
      const nets = g.parade.nets.map((q) => q.stations.length);
      return { tiles: tiles.length, pillars: tiles.filter((q) => q.v > 15).length, slant: tiles.filter((q) => [5, 6, 9, 10].includes(q.v % 16)).length, nets };
    }`, kind === "ground");
    check(`${kind}: one line joins all stops`, l.nets.some((q) => q >= stops), l);
    if (kind === "train") check("pillars stand far apart", l.pillars <= l.tiles / 7 + stops * 2, l);
    check(`${kind}: the line cuts corners`, l.slant > 0, l);
  }
  if (kind !== "plane") {
    // Trains only crawl without enough power.
    if (kind === "train") await run("(t, g) => { const near = t.tileOf(t.objects.get([...t.city.lots.values()][0].id)); const q = t.siteFor('grid.1.plant', near); const o = q && t.offerThing({ key: 'grid.1.plant', variant: 0, facing: q.facing, x: q.x, y: q.y, mine: true }); if (o?.ok) t.buy(t.name(o.deal)); for (const [i, key] of ['grid.1.mast', 'grid.1.mast', 'grid.1.mast'].entries()) { const m = t.siteFor(key, near); const d = m && t.offerThing({ key, variant: 0, facing: 0, x: m.x, y: m.y, mine: true }); if (d?.ok) t.buy(t.name(d.deal)); } t.stale = true; t.fresh(); g.mayor.touch(); }");
    await run("(t, g, s, [x, y]) => s.getState().send({ do: 'look', at: y * t.n + x })", places[1]);
    await set({ speed: 1 });
    if (kind === "train") check("with a plant and masts the trains run at full speed", !(await run("(t) => t.dim")), await run("(t) => t.flow.grid"));
    const [what, ok] = kind === "bus" ? ["buses run", await until("(t, g) => g.parade.lines.length > 0")] : ["people walk down from the train", await until("(t, g) => g.parade.all.some((p) => p.gait === 'steps' && p.t >= 0 && p.i > 0)", null, 45000)];
    check(`${kind}: ${what}`, ok, await run("(t, g) => [g.parade.trains.length, g.parade.all.filter((p) => p.gait === 'steps').length]"));
    await set({ zoom: size === "laptop" ? 3 : 2 });
    await wait(500);
    await shot(`${kind}-runs`);
    await set({ speed: 0, zoom: size === "laptop" ? 2 : 1 });
  }
}

if (part !== "trains") {
// Power.
const thirst = await run("(t) => { t.stale = true; t.fresh(); return [t.flow.grid, t.dim]; }");
check("stations and pumps ask for power", part === "rest" || thirst[0].asked > 60, thirst);
const fed = await run(`(t, g) => {
  const near = t.tileOf(t.objects.get([...t.city.lots.values()][0].id));
  const put = (key) => { const q = t.siteFor(key, near); const o = q && t.offerThing({ key, variant: 0, facing: q.facing, x: q.x, y: q.y, mine: true }); if (o?.ok) t.buy(t.name(o.deal)); t.stale = true; t.fresh(); return { ...t.flow.grid }; };
  const out = [put("grid.1.plant"), put("grid.1.plant"), put("grid.1.mast"), put("grid.1.substation"), put("grid.1.pump")];
  g.mayor.touch(); return out;
}`);
check("a mast and a substation carry more", fed[2].carried === fed[1].carried + 150 && fed[3].carried === fed[2].carried + 600 && fed[3].there > fed[1].there, fed);
await set({ panel: "hall" });
await wait(700);
check("the town hall tells the kilowatts", /kW/.test(await page.locator("[data-power]").textContent()));
await shot("hall");

// Cards follow the age, and a dirt road stays one.
await set({ panel: "inventory" });
await page.locator('[id="tab-Roads"]').evaluate((b) => b.click());
await wait(900);
const names = await page.locator("#cards [data-item]").evaluateAll((l) => l.map((e) => [e.dataset.item, e.textContent]));
check("the card of the stone road says asphalt", names.some(([i, q]) => i === "ground.flag" && /aspal|Asphalt/.test(q)) && names.some(([i, q]) => i === "ground.path" && /tanah|Dirt|Path/i.test(q)), names);
await shot("cards");
await page.locator('[id="tab-Power and water"]').evaluate((b) => b.click());
await wait(900);
const cut = await page.locator("#cards [data-item]").evaluateAll((l) => l.filter((c) => [...c.children].some((q) => q.scrollWidth > q.clientWidth + 1)).map((c) => c.dataset.item));
check("the shelf of power has its things", (await page.locator('#cards [data-item^="grid.1."]').count()) === 5 && !cut.length, cut);
await shot("power");
await set({ panel: null });

// Kon points at every button, and the ground glows.
await run("(t, g) => { t.city.lessons.clear(); t.learn('bus'); t.city.lesson = 'treats'; t.city.lessonAt = 0; for (const o of [...g.world.objects]) if (/^dining/.test(o.key)) t.buy(t.offerClear([o], []).deal); t.stale = true; g.mayor.touch(); }");
await set({ speed: 1 });
await wait(900);
await set({ speed: 0 });
const arrow = () => page.locator("[class*=pointer]").first().evaluate((e) => !e.hidden && [e.getBoundingClientRect().x, e.getBoundingClientRect().y]).catch(() => false);
const next = () => page.locator("[data-next]").textContent().catch(() => "");
check("an arrow at the button", !!(await arrow()) && !!(await next()), [await arrow(), await next()]);
await shot("teach-1");
await page.locator('nav [data-opens="inventory"]').evaluate((b) => b.click());
await wait(900);
check("an arrow in the menu", !!(await arrow()), await next());
await shot("teach-2");
const tab = await run("(t, g, s) => s.getState().town.lesson.item");
if (await page.locator(`#cards [data-item="${tab}"]`).count() === 0) await page.locator('[id="tab-Restaurants"]').evaluate((b) => b.click());
await wait(600);
await page.locator(`#cards [data-item="${tab}"]`).evaluate((b) => b.click());
await wait(1800);
check("the ground glows", await run("(t, g) => !!g.coachSpot"), await next());
await shot("teach-3");
const words = await page.locator("[data-lesson]").evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left >= 0, b.right <= innerWidth, e.scrollWidth <= e.clientWidth + 1]; });
check("the words fit", words.every(Boolean), words);
}
problems.length ? (bad++, console.log("FAIL console", problems.slice(0, 4))) : console.log("ok   nothing in the console");
await browser.close();
process.exit(bad ? 1 : 0);
