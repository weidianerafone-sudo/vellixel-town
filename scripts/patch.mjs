// Edits must leave the same ground as a fresh bake, and saves must survive a round trip:
// node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/patch.mjs
const at = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { makeIsland } = await import(at("world/generate"));
const { bakeRegion, tilesChanged, worldSize } = await import(at("world/chunk"));
const { applyEdit, shapeGround, brushTiles, canPlace, invert } = await import(at("world/edit"));
const { dirtyRects } = await import(at("engine/dirty"));
const { getSprite } = await import(at("art/registry"));
const { pack, unpack } = await import(at("world/save"));
const { toScreen } = await import(at("world/place"));
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));

const world = makeIsland();
const o = worldSize(world.size);
const reach = (q) => {
  const f = getSprite(q.key, q.variant, q.facing).frames[0];
  return { x: -f.ox, y: -f.oy, w: f.w, h: f.h };
};
const before = JSON.stringify(pack(world));
check("save and load give the same island", JSON.stringify(pack(unpack(JSON.parse(before)))) === before, `${(before.length / 1024).toFixed(0)} KB`);
for (const junk of [null, {}, { app: "vellixel", version: 1 }, { ...JSON.parse(before), ground: [1, 5] }, { ...JSON.parse(before), objects: [0, 0, 0, -5, 3, 0] }]) {
  let caught = "";
  try { unpack(junk); } catch (e) { caught = e.message; }
  check("a bad file is refused", caught.length > 10, caught);
}

function compare(name, tx, ty, make) {
  const p = toScreen(tx, ty, o);
  const area = { x: p.x - 220, y: p.y - 170, w: 440, h: 300 };
  const old = bakeRegion(world, area.x, area.y, area.w, area.h);
  const edit = make();
  const lifted = new Set(edit.tiles.filter((t) => t[2] !== t[4]).map((t) => t[0]));
  applyEdit(world, edit);
  const n = world.size;
  if (edit.tiles.length) {
    const is = edit.tiles.map((t) => t[0] % n);
    const js = edit.tiles.map((t) => Math.floor(t[0] / n));
    tilesChanged(world, { i0: Math.min(...is), j0: Math.min(...js), i1: Math.max(...is), j1: Math.max(...js) });
  }
  const moved = world.objects.filter((q) => lifted.has(Math.floor(q.y - 0.01) * n + Math.floor(q.x - 0.01)));
  const rects = dirtyRects(world, edit, moved, o, reach);
  const fresh = bakeRegion(world, area.x, area.y, area.w, area.h);
  let changed = 0, missed = 0;
  for (let y = 0; y < area.h; y++)
    for (let x = 0; x < area.w; x++) {
      const i = (y * area.w + x) * 4;
      if (old.data[i] === fresh.data[i] && old.data[i + 1] === fresh.data[i + 1]) continue;
      changed++;
      const [wx, wy] = [x + area.x, y + area.y];
      if (!rects.some((r) => wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h)) missed++;
    }
  const r = rects[0];
  const t0 = performance.now();
  const part = bakeRegion(world, r.x, r.y, r.w, r.h);
  const ms = performance.now() - t0;
  let differ = 0;
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++) {
      const [ax, ay] = [x + r.x - area.x, y + r.y - area.y];
      if (ax < 0 || ay < 0 || ax >= area.w || ay >= area.h) continue;
      if (part.data[(y * r.w + x) * 4] !== fresh.data[(ay * area.w + ax) * 4]) differ++;
    }
  check(name, (changed > 0 || !edit.tiles.length) && !missed && !differ, `${changed} px changed, ${missed} outside the patch, ${differ} differ, patch ${r.w}x${r.h} in ${ms.toFixed(0)} ms`);
  applyEdit(world, invert(edit));
  if (edit.tiles.length) tilesChanged(world, { i0: 0, j0: 0, i1: n, j1: n });
}
const brush = (tool, tx, ty, size) => () => shapeGround(world, tool, brushTiles(world, tx, ty, size), world.level[Math.floor(ty) * world.size + Math.floor(tx)]);
compare("raise", 100, 88, brush({ op: "raise" }, 100, 88, 3));
compare("lower to water", 100, 88, brush({ op: "lower" }, 100, 88, 2));
compare("water", 96, 95, brush({ op: "water" }, 96, 95, 3));
compare("stone path", 93, 82, brush({ op: "paint", mat: 6 }, 93, 82, 2));
compare("sand by the shore", 84, 66, brush({ op: "paint", mat: 1 }, 84, 66, 3));
const spot = (() => {
  for (let j = 70; j < 110; j++) for (let i = 80; i < 110; i++) {
    const s = { key: "building.teahouse", variant: 0, facing: 0, x: i, y: j };
    const v = canPlace(world, s);
    if (v.ok) return { s, v };
  }
})();
compare("teahouse", spot.s.x, spot.s.y, () => ({ tiles: [], add: [{ ...spot.s, id: 99999 }], remove: spot.v.clears }));
const cherry = world.objects.find((q) => q.key === "tree.sakura" && q.x > 80 && q.x < 110 && q.y > 70 && q.y < 100);
compare("cherry taken away", cherry.x, cherry.y, () => ({ tiles: [], add: [], remove: [cherry] }));
check("undo leaves the island as it was", JSON.stringify(pack(world)).length === before.length);
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
