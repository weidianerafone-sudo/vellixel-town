// Tracks on pillars, over the roofs and below the streets: node scripts/rails.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/rails-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
/** Lays a line as the player would: every tile through the rules of the town. */
const laid = await page.evaluate(() => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  town.city.guide = -1;
  Object.assign(town.city, { money: 1e7, rank: 6, eras: Array(5).fill(0) });
  const n = town.n;
  const cost = (key, x, y, facing = 0) => { const o = town.offerThing({ key, variant: 0, facing, x, y, mine: true }); return o; };
  const lay = (key, x, y, facing = 0) => { const o = cost(key, x, y, facing); if (!o.ok) return o.why; return town.buy(town.name(o.deal)); };
  // A row of 16 tiles that crosses as many houses as possible, with open ground at its ends.
  let best = null;
  for (let y = 20; y < n - 20; y++) for (let x = 20; x < n - 40; x++) {
    const row = Array.from({ length: 18 }, (_, i) => y * n + x + i);
    if (row.some((k) => game.world.level[k] !== game.world.level[row[0]])) continue;
    const homes = row.slice(3, 15).filter((k) => town.city.lots.has(town.full[k] - 1)).length;
    if (homes < (best?.homes ?? 5)) continue;
    if ([0, 1, 2, 15, 16, 17].some((i) => !cost("rail.1", x + i + 0.5, y + 0.5).ok)) continue;
    if (Array.from({ length: 12 }, (_, i) => i + 3).some((i) => !cost("rail.1.span", x + i + 0.5, y + 0.5).ok)) continue;
    best = { x, y, homes };
  }
  if (!best) return null;
  const { x, y } = best;
  const lots = town.city.lots.size;
  const no = [];
  for (let i = 0; i < 18; i++) { const why = lay(i < 3 || i > 14 ? "rail.1" : "rail.1.span", x + i + 0.5, y + 0.5); if (why) no.push(why); }
  for (let i = 0; i < 18; i++) { const why = lay("rail.1.tube", x + i + 0.5, y + 2.5); if (why) no.push(why); }
  const again = lay("rail.1.span", x + 5.5, y + 0.5);
  // The age only lent its things: dressing the whole town in it would slow the rest down.
  town.city.eras = [];
  window.vellixel.state.getState().send({ do: "look", at: y * n + x + 9 });
  return { ...best, no, lots: lots === town.city.lots.size, again, n };
});
check("a line crosses the roofs of a full street", laid && !laid.no.length && laid.lots, laid);
check("not twice on the same tile", !!laid?.again);
const looks = () => page.evaluate(({ x, y }) => { const { game } = window.vellixel; return Array.from({ length: 18 }, (_, i) => { const o = game.world.objects.find((q) => /^rail\.1(\.span)?$/.test(q.key) && Math.floor(q.x) === x + i && Math.floor(q.y) === y); return game.lookFor(o).variant; }); }, laid);
await wait(1600);
const v = await looks();
check("it climbs, runs level and comes down", v[3] < 257 && v[4] > 256 && v[5] > 512 && v[8] > 512 && v[14] < 257, v);
await set({ zoom: 2 });
await shot("span");
// A train on it.
await page.evaluate(({ x, y }) => { const { game } = window.vellixel; const id = game.world.objects.reduce((m, o) => Math.max(m, o.id), 0) + 1; game.commit({ tiles: [], remove: [], add: [{ id, key: "people.sky12", variant: 0, facing: 0, x: x + 1.5, y: y + 0.5, mine: true }] }); }, laid);
const high = await page.evaluate(async (y0) => {
  const { game } = window.vellixel;
  let most = 0;
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 100));
    for (const c of game.parade.all) if (c.gait === "tram" && !c.deep && Math.floor(c.spot[1]) === y0) most = Math.max(most, c.spot[2]);
    if (most > 45) break;
  }
  return most;
}, laid.y);
check("a train climbs over the roofs", high > 38, high);
await shot("train");
// Below the ground.
const hidden = () => page.evaluate(() => { const { game } = window.vellixel; return [...game.actors.values()].filter((a) => a.o.key === "rail.1.tube" && a.node.visible && a.node.parent).length; });
check("a tunnel does not show", (await hidden()) === 0, await hidden());
await set({ clear: true });
await wait();
check("but does when one looks through", (await hidden()) > 3, await hidden());
await shot("tunnel");
await set({ clear: false });
const metro = await page.evaluate(({ x, y, n }) => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  const idle = [];
  town.city.eras = Array(5).fill(0);
  const put = (cx) => { for (let r = 0; r < 30; r++) for (const dx of [0, 1, -1, 2, -2, 3, -3]) for (const dy of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const spot = { key: "transit.1.metro", variant: 0, facing: 0, x: cx + dx * (1 + (r >> 2)), y: y + 3 + dy * (1 + (r >> 2)), mine: true };
    const o = town.offerThing(spot);
    if (!o.ok) continue;
    town.buy(town.name(o.deal));
    return spot;
  } return null; };
  const spots = [put(x), put(x + 17)];
  town.fresh();
  idle.push(town.idle.length);
  // Tunnels from the end of the line to each entrance.
  const dig = (tx, ty) => { const o = town.offerThing({ key: "rail.1.tube", variant: 0, facing: 0, x: tx + 0.5, y: ty + 0.5, mine: true }); if (o.ok) town.buy(town.name(o.deal)); };
  for (const [i, s] of spots.entries()) {
    if (!s) continue;
    const from = i ? x + 17 : x;
    for (let q = Math.min(from, s.x - 1); q <= Math.max(from, s.x - 1); q++) dig(q, y + 2);
    for (let q = Math.min(y + 2, s.y - 1); q <= Math.max(y + 2, s.y - 1); q++) dig(s.x - 1, q);
  }
  town.fresh();
  idle.push(town.idle.length);
  town.city.eras = [];
  return { spots, idle };
}, laid);
check("two entrances wait for a tunnel, and then work", metro.idle[0] === 2 && metro.idle[1] === 0, metro);
await set({ clear: true });
await wait(2500);
check("trains run below", (await page.evaluate(() => window.vellixel.game.parade.all.filter((c) => c.deep).length)) > 0);
await shot("metro");
await set({ clear: false });
await wait();
await shot("street");
// The eraser takes the track above first.
const kept = await page.evaluate(({ x, y }) => { const { game } = window.vellixel; return game.world.objects.filter((o) => Math.floor(o.x) >= x && Math.floor(o.x) < x + 18 && Math.floor(o.y) === y).length; }, laid);
check("everything stands", kept >= 18, kept);
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
