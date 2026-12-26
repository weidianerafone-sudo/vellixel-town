// Five minutes of strolling without a browser: nobody leaves dry land, meets a wall, shares a tile or is drawn in the wrong order.
// node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/walk.mjs
const at = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { makeIsland } = await import(at("world/generate"));
const { Walkers, isAway } = await import(at("engine/walkers"));
const { DepthOrder, order, touches } = await import(at("engine/depth"));
const { standing, toScreen } = await import(at("world/place"));
const { tilesUnder } = await import(at("world/edit"));
const { getSprite } = await import(at("art/registry"));
const { isWet } = await import(at("world/types"));
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const world = makeIsland();
const n = world.size;
const folk = world.objects.filter((o) => /^(people|animal)\./.test(o.key));
check("everyone found a place", folk.length === 32, folk.length);
check("nobody shares a tile at first", new Set(folk.flatMap((o) => tilesUnder(world, o))).size === folk.flatMap((o) => tilesUnder(world, o)).length);

const reaches = new Map();
const reach = (o) => {
  const id = `${o.key}/${o.variant}/${o.facing}`;
  if (!reaches.has(id)) {
    let [x0, y0, x1, y1] = [999, 999, -999, -999];
    const { frames } = getSprite(o.key, o.variant, o.facing);
    for (const f of frames) for (let i = 0; i < f.px.length; i++) if (f.px[i]) [x0, y0, x1, y1] = [Math.min(x0, i % f.w), Math.min(y0, (i / f.w) | 0), Math.max(x1, (i % f.w) + 1), Math.max(y1, ((i / f.w) | 0) + 1)];
    reaches.set(id, { x: x0 - frames[0].ox, y: y0 - frames[0].oy, w: x1 - x0, h: y1 - y0 });
  }
  return reaches.get(id);
};
const zero = { ox: 0, oy: 0 };
const rectAt = (o, x, y, lift) => { const [p, r] = [toScreen(x, y, zero), reach(o)]; return { x: p.x + r.x, y: p.y + r.y - lift, w: r.w, h: r.h }; };
const items = world.objects.map((o) => { const s = standing(world, o); return { box: s.box, rect: rectAt(o, ...s.at, s.lift) }; });
const sorted = new DepthOrder(items);
const index = new Map(world.objects.map((o, i) => [o.id, i]));
const full = new Set(world.objects.flatMap((o) => tilesUnder(world, o)));

const walkers = new Walkers();
walkers.use(world);
for (const o of world.objects) walkers.add(o);
const moved = new Set();
let [lost, shared, pairs, wrong, steps] = [0, 0, 0, 0, 0];
const worst = {};
for (let t = 0; t < 300 * 20; t++) {
  walkers.step(0.05, false);
  const out = [...walkers.all.values()].filter(isAway);
  const held = [];
  for (const w of out) {
    moved.add(w.o.id);
    for (const k of [w.trail.at(-1), w.to]) {
      if (k === null) continue;
      held.push(k);
      const swims = w.o.key === "animal.duck" || w.o.key === "animal.koi";
      if (isWet(world.mat[k]) !== swims || world.level[k] !== world.level[w.trail[0]] || (full.has(k) && k !== w.trail[0]) || w.trail.length > 8) lost++;
    }
  }
  if (new Set(held).size !== held.length) shared++;
  if (t % 20) continue;
  const away = new Set(out.map((w) => index.get(w.o.id)));
  for (const w of out) {
    steps++;
    const [x, y] = walkers.at(w);
    const it = { box: { x0: x - 0.3, y0: y - 0.3, x1: x + 0.3, y1: y + 0.3 }, rect: rectAt({ ...w.o, facing: w.facing }, x, y, standing(world, w.o).lift) };
    const z = sorted.fit(it, (i) => away.has(i));
    items.forEach((q, i) => {
      if (away.has(i) || !touches(q.rect, it.rect)) return;
      const o = order(it.box, q.box);
      if (!o) return;
      pairs++;
      if (o > 0 !== z > sorted.rank[i]) wrong++, (worst[`${w.o.key} and ${world.objects[i].key}`] = (worst[`${w.o.key} and ${world.objects[i].key}`] ?? 0) + 1);
    });
  }
}
check("they walk", moved.size >= 25, `${moved.size} of ${walkers.all.size}`);
check("always on free ground of the right kind", !lost, lost);
check("never two on a tile", !shared, shared);
check("drawn in the right order", !wrong, `${wrong} of ${pairs} pairs in ${steps} places ${JSON.stringify(worst)}`);
let back = 0;
while ([...walkers.all.values()].some(isAway) && back < 200) walkers.step(0.05, true), back++;
check("home soon when building starts", back < 60, `${(back * 0.05).toFixed(1)} s`);
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
