// Checks the depth sort on random footprints: node --experimental-strip-types scripts/depth.mjs
import { DepthOrder, order } from "../src/engine/depth.ts";

let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const item = (x0, y0, w, d, h) => ({
  box: { x0, y0, x1: x0 + w, y1: y0 + d },
  rect: { x: (x0 - y0 - d) * 16 + 4000, y: (x0 + y0) * 8 - h, w: (w + d) * 16, h: (w + d) * 8 + h },
});
const apart = (a, b) => a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

let pairs = 0;
let wrong = 0;
let naive = 0;
for (let round = 0; round < 200; round++) {
  const items = [];
  for (let t = 0; t < 400 && items.length < 80; t++) {
    const long = rnd() < 0.5;
    const size = 1 + Math.floor(rnd() * 8);
    const it = item(Math.floor(rnd() * 24), Math.floor(rnd() * 24), long ? size : 1, long ? 1 : size, 20 + rnd() * 60);
    if (items.every((o) => apart(o.box, it.box))) items.push(it);
  }
  const sorted = new DepthOrder(items);
  // Brute force, so a fault in the sorter's own grid would show.
  for (let a = 0; a < items.length; a++)
    for (let b = 0; b < items.length; b++) {
      const [p, q] = [items[a], items[b]];
      if (order(p.box, q.box) >= 0 || !meet(p.rect, q.rect)) continue;
      pairs++;
      if (sorted.rank[a] >= sorted.rank[b]) wrong++;
      if (p.box.x1 + p.box.y1 > q.box.x1 + q.box.y1) naive++;
    }
}
check("random long footprints", pairs > 0 && wrong === 0, `${pairs} pairs, ${wrong} wrong; a front-corner key alone gets ${naive} wrong`);

const house = item(10, 10, 5, 3, 60);
const gate = item(20, 10, 4, 1, 60);
const set = new DepthOrder([house, gate]);
const put = (x, y, up) => set.slot(x, y, (x - y) * 16 + 4000, (x + y) * 8 - up, -1);
check("petal behind a house", put(12, 9.5, 5) < set.rank[0]);
check("petal in front of a house", put(12, 13.5, 20) > set.rank[0]);
check("petal just before a gate's middle", put(22, 10.3, 20) < set.rank[1]);
check("petal just past a gate's middle", put(22, 10.7, 20) > set.rank[1]);
check("petal far from everything keeps its rank", set.slot(50, 50, 4000, 800, 3.5) === 3.5);
check("a wrong order is reported", new DepthOrder([item(0, 0, 1, 1, 40), item(1, 1, 1, 1, 40)]).errors([1, 0]).length === 1);
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
