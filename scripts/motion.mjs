// People and animals: nobody jumps, nobody stands still for long, and one press makes the island flat. BASE=... node scripts/motion.mjs [size] [shots]
import { launch, open, problems, lookAt } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const failed = [];
const ok = (what, good, more = "") => (console.log(`${good ? "ok  " : "FAIL"} ${what} ${more}`), good || failed.push(what));
const browser = await launch();
const page = await open(browser, size, "&test");
const press = (name) => page.getByRole("button", { name, exact: true }).first().click();

/** Watches everybody for some seconds: the longest jump in a frame in tiles, and the longest rest of those who walk. */
const watch = (who, secs) =>
  page.evaluate(([who, secs]) => new Promise((done) => {
    const { game } = window.vellixel;
    const last = new Map();
    let [jump, rest, count] = [0, 0, 0];
    const end = game.time + secs;
    const step = () => {
      const list = who === "free" ? [...game.walkers.all.values()].map((w) => [w, game.walkers.at(w), w.away]) : game.crowd.all.filter((p) => p.site === undefined).map((p) => [p, game.crowd.at(p, game.mayor.town), true]);
      count = Math.max(count, list.length);
      for (const [w, [x, y], away] of list) {
        const q = last.get(w);
        if (!q) { last.set(w, { x, y, t: game.time, path: w.path?.[0] }); continue; }
        const d = Math.hypot(x - q.x, y - q.y);
        if (d < 3 || who === "free") jump = Math.max(jump, d);
        if (d > 0.001) q.t = game.time;
        else if (away) rest = Math.max(rest, game.time - q.t);
        [q.x, q.y] = [x, y];
      }
      game.time < end ? requestAnimationFrame(step) : done({ jump, rest, count });
    };
    step();
  }), [who, secs]);

await press("Bangun bebas" ).catch(() => page.getByText("Bangun bebas").first().click());
await page.waitForTimeout(2500);
await lookAt(page, 124, 140, 2);
await press("Inventaris");
let m = await watch("free", 14);
ok("walkers on a free island move without jumps, also while the inventory is open", m.count > 5 && m.jump < 0.35 && m.rest < 6, JSON.stringify(m));
if (shots) await page.screenshot({ path: `${shots}/motion-free-${size}.png` });

// Picking somebody who has walked away.
const got = await page.evaluate(() => {
  const { game } = window.vellixel;
  let [seen, hit] = [0, 0];
  for (const w of game.walkers.all.values()) {
    const a = game.actors.get(w.o.id);
    if (!w.away || !game.inView(a)) continue;
    const f = a.worn.sprite.frames[0];
    let found = false;
    for (let y = 0; y < 30 && !found; y++) for (let x = -8; x < 8 && !found; x++) if (f.get(x, -y)) found = game.objectAt({ x: a.x + x, y: a.y - y - a.stand.lift })?.id === w.o.id;
    seen++;
    if (found) hit++;
  }
  return seen > 0 && hit >= seen * 0.7 ? true : `${hit} of ${seen}`;
});
ok("somebody who walked off is found under the pointer", got === true, String(got));

const flat = () => page.evaluate(() => {
  const { world } = window.vellixel.game;
  return { high: world.level.reduce((m, l) => Math.max(m, l), 0), wild: world.objects.filter((o) => /^(tree|nature)\./.test(o.key) && !o.mine).length, all: world.objects.length, fresh: world.mat.reduce((c, q) => c + (q === 3 ? 1 : 0), 0) };
});
const settled = () => page.waitForFunction(() => document.querySelector("[data-busy]")?.dataset.busy === "false", null, { timeout: 30000 });
const before = await flat();
const openMenu = async () => (await press("Menu pulau"), press("Ratakan pulau"));
await openMenu();
await press("Bersihkan semuanya, tinggal rumput datar");
await page.waitForTimeout(800);
await settled();
let f = await flat();
ok("one press leaves only flat grass", before.high > 1 && before.wild > 100 && f.high === 0 && f.all === 0 && f.fresh === 0, JSON.stringify([before, f]));
if (shots) await page.screenshot({ path: `${shots}/flat-free-${size}.png` });
await press("Urungkan");
await page.waitForTimeout(800);
await settled();
f = await flat();
ok("undo brings all of it back", f.high === before.high && f.all === before.all && f.fresh === before.fresh, JSON.stringify(f));

// A new town on flat ground.
await press("Menu pulau");
await page.getByRole("button", { name: "Mulai baru" }).click();
await page.getByRole("radio", { name: "Datar polos" }).check({ force: true });
if (shots) await page.screenshot({ path: `${shots}/welcome-${size}.png` });
await page.getByRole("button", { name: /^Kota baru/ }).click();
await page.waitForFunction(() => window.vellixel.game.mayor, null, { timeout: 30000 });
await page.waitForTimeout(2500);
f = await flat();
ok("a new town can start on flat ground", f.high === 0 && f.wild === 0, JSON.stringify(f));
await page.evaluate(() => {
  const { town } = window.vellixel.game.mayor;
  town.city.guide = -1;
  for (const l of town.city.lots.values()) if (l.zone === 1) l.pop = 60;
  for (const l of town.city.lots.values()) l.happy = 95;
});
await page.waitForTimeout(3000);
m = await watch("town", 14);
ok("townspeople walk without jumps or stops", m.count > 5 && m.jump < 0.5 && m.rest < 1, JSON.stringify(m));
if (shots) await page.screenshot({ path: `${shots}/motion-town-${size}.png` });
await browser.close();
ok("no complaints in the console", !problems.length, problems.slice(0, 3).join(" | "));
process.exit(failed.length ? 1 : 0);
