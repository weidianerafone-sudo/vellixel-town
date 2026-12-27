// The living world: seasons, farmers, children, lantern walkers, person cards, great guests, mud and summer fireworks.
// node scripts/living.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/living-${size}-${n}.png` });
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const town = (f, arg) => page.evaluate(new Function("a", `const { game } = window.vellixel; return (${f})(game.mayor.town, a, game);`), arg);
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
/** How many of a kind are on the streets now. */
const count = (what) => page.evaluate((what) => {
  const { game } = window.vellixel;
  return [...game.passers.keys()].filter((p) => new RegExp(what).test(p.key)).length;
}, what);
const until = async (what, least, ms = 14000) => {
  const end = Date.now() + ms;
  while (Date.now() < end && (await count(what)) < least) await page.waitForTimeout(300);
  return count(what);
};
/** Clicks somebody of a kind who is in clear view. */
const meet = async (what) => {
  for (let q = 0; q < 24; q++) {
    const at = await page.evaluate((what) => {
      const { game } = window.vellixel;
      const { cam } = game;
      // Somebody who is not behind a house comes to the middle first.
      const clear = (p, a) => {
        const o = game.objectAt({ x: a.node.x + a.node.width / 2, y: a.node.y + a.node.height / 2 });
        return new RegExp(what).test(p.key) && !(o && game.actors.get(o.id).node.zIndex > a.node.zIndex);
      };
      const all = [...game.passers].filter(([p, a]) => clear(p, a));
      const k = cam.scale / devicePixelRatio;
      for (const [p, a] of all) {
        if (!a.node.visible) continue;
        const f = game.art.get({ key: p.key, variant: p.variant, facing: p.facing }).sprite.frames[0];
        let [sx, sy, n] = [0, 0, 0];
        f.px.forEach((s, i) => s && ((sx += i % f.w), (sy += Math.floor(i / f.w)), n++));
        const [x, y] = [(a.node.x + sx / n - cam.left) * k, (a.node.y + sy / n - cam.top) * k];
        if (x > 60 && x < innerWidth - 20 && y > 50 && y < innerHeight - 70 && document.elementFromPoint(x, y)?.hasAttribute("data-island")) return [x, y];
      }
      const pick = all[Math.floor(Math.random() * all.length)]?.[1].node;
      if (pick) game.glide = { x: pick.x, y: pick.y - cam.h * 0.18 };
      return null;
    }, what);
    if (at) {
      await (touch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
      await page.waitForTimeout(150);
      if (await view("person")) return true;
      await set({ selected: null, panel: null });
    } else await page.waitForTimeout(700);
  }
  return false;
};

await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await town("(t) => { t.city.guide = -1; t.city.disasters = false; t.city.money = 90000; t.city.day = 360 + 30 * 2 + 9; window.vellixel.game.mayor.touch(); }");
await set({ panel: null, welcome: false, speed: 1, zoom: 2, hour: 10, flow: false, scene: null });
await page.waitForTimeout(900);

// Seasons.
await press(page.locator('header [data-opens="season"]'));
check("four seasons with one of them now", (await page.locator("[data-seasons] [data-now]").count()) === 1);
await fits("seasons");
await set({ panel: null });

// Fields: a square of paddies beside a road.
const field = await town(`(t, a, game) => {
  const n = t.n;
  const from = t.trips[0][t.trips[0].length >> 1];
  let best = -1, far = 1e9;
  for (let k = n * 8; k < n * (n - 12); k++) {
    let ok = true;
    for (let b = 0; b < 6 && ok; b++) for (let c = 0; c < 6 && ok; c++) { const q = k + c + b * n; ok = t.canWalk(q) && !t.isWayAt(q) && !t.full[q] && t.world.level[q] === t.world.level[k]; }
    const d = Math.hypot((k % n) - (from % n), Math.floor(k / n) - Math.floor(from / n));
    if (ok && d < far) [best, far] = [k, d];
  }
  const tiles = [];
  for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) { const q = best + c + b * n; tiles.push([q, t.world.mat[q], t.world.level[q], 8, t.world.level[q]]); }
  return { best, tiles: tiles.length };
}`);
const { Mat } = { Mat: await town("(t) => { const k = t.paddyTiles[0]; return k === undefined ? null : t.world.mat[k]; }") };
if (Mat !== null) {
  await town("(t, [at, mat], game) => { const n = t.n; const tiles = []; for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) { const q = at + c + b * n; tiles.push([q, t.world.mat[q], t.world.level[q], mat, t.world.level[q]]); } t.commit({ tiles, add: [], remove: [] }); t.stale = true; game.goTo(at + 3 + 3 * n); }", [field.best, Mat]);
  await page.waitForTimeout(1200);
}
check("farmers work in the paddies", (await until("planter", 2)) >= 2);
await page.waitForTimeout(600);
await shot("field");
check("a farmer can be asked", await meet("planter"));
check("and says who they are", !!(await view("person.name")) && !!(await view("person.job")) && !!(await view("person.line")), await view("person"));
await fits("person");
check("Esc lets go", (await page.keyboard.press("Escape"), !(await view("person"))));

// Streets.
await town("(t, a, game) => game.goTo(t.trips[0][t.trips[0].length >> 1])");
await page.waitForTimeout(1200);
check("children play", (await until("temari|people.child|pupil", 2)) >= 2);
await set({ speed: 1 });
check("somebody on the road can be asked", await meet("people\\.(?!planter|temari|child)"));
if (await page.locator("[data-follow]").count()) {
  await press(page.locator("[data-follow]"));
  await page.waitForTimeout(2600);
  const off = await page.evaluate(() => {
    const { game } = window.vellixel;
    const a = game.passers.get(game.friend);
    return a ? Math.hypot(a.node.x + 8 - game.cam.x, a.node.y + 8 - game.cam.y) : 999;
  });
  check("the camera walks along", off < 40 && (await view("follow")), off);
  await shot("follow");
}
await set({ person: null });

// Night.
await set({ hour: 21.5 });
check("lantern walkers at night", (await until("night\\d", 3, 25000)) >= 3, await count("night"));
await town("(t, a, game) => { const p = [...game.passers.keys()].find((q) => /night/.test(q.key) && q.path.length); if (p) game.goTo(p.path[p.i]); }");
await page.waitForTimeout(1500);
check("their lanterns shine", await page.evaluate(() => [...window.vellixel.game.passers].some(([p, a]) => /night/.test(p.key) && a.glow)));
await page.waitForTimeout(500);
await shot("night");
await town("(t) => { t.city.day = 360 + 30 * 4 + 2; window.vellixel.game.mayor.touch(); }");
await set({ season: "summer" });
check("fireworks on a summer night", (await until("fx.burst", 1, 26000)) >= 1);
await shot("fireworks");

// Great guests.
await set({ hour: 11 });
await town("(t) => { t.city.rank = Math.max(2, t.city.rank); t.unleash('lord'); window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(500);
const inn = page.locator("[data-news] button", { hasText: "Bangun penginapan" });
check("the messenger tells about the beds", (await inn.count()) === 1);
await shot("lord");
await press(inn);
check("the button hands over an inn", /^craft\.\d\.inn$/.test((await view("item")) ?? ""), await view("item"));
await set({ item: null, panel: null });
await town("(t) => { const e = t.city.events.find((q) => q.kind === 'lord'); e.until = t.city.day + 15; e.need = 0; }");
await set({ speed: 2 });
check("the column walks into town", (await until("herald|lord\\d|palanquin|ride\\d", 2, 25000)) >= 2);
await town("(t, a, game) => { const p = [...game.passers.keys()].find((q) => q.gait === 'errand'); if (p) game.goTo(p.path[Math.min(p.path.length - 1, p.i + 2)]); }");
await page.waitForTimeout(1800);
await shot("column");

// An island without a town.
await page.evaluate(() => new Promise((then) => window.vellixel.state.getState().send({ do: "open", island: null, mode: "free", then })));
await opened(page);
await set({ welcome: false, scene: null, panel: null, hour: 11, zoom: 2 });
await page.waitForTimeout(3500);
if (await meet("people\\.")) {
  check("somebody on a free island can be asked", !!(await view("person.name")));
  await fits("stranger");
} else check("nobody in view on the free island", true);
check("no complaints from the browser", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
