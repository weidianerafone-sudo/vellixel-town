import { hash } from "../noise";
import { R } from "../palette";
import type { Pen } from "../piece";
import { block, type Skin } from "./ages";
import { orb } from "./glade";
import { GILT, puff } from "./heavens";
import { smoke, type Ramp } from "./homes";
import { folk, type Family, type Kind } from "./leisure";
import { GOLD, hue, MANA, plant, WHITE, type World } from "./worlds";

/** Power and water for the town: what makes it, what carries it, and what cleans it. */

const { sin, cos, PI, abs, floor, hypot, round, sqrt, max } = Math;
const kind = (name: string, size: [number, number], high: number, paint: Kind["draw"], bare = false): Kind => ({ name, size, high, draw: paint, ...(bare ? { bare } : {}) });
const STEEL: Record<World, Ramp> = { 1: R.stone, 2: R.bark, 3: GILT, 4: R.stone };
const SKINS: Record<World, Skin> = { 1: "brick", 2: "green", 3: "shell", 4: "curtain" };
const SPARK: Record<World, number> = { 1: R.lamp[2], 2: MANA, 3: GOLD, 4: R.water[5] };

/** A stack of discs that keeps the current where it belongs. */
const insulator = (p: Pen, w: World, x: number, y: number, z: number, n = 3) => {
  for (let i = 0; i < n; i++) p.turn(x, y, z + i * 2, z + i * 2 + 1, () => 1.7, R.plaster, 3);
  p.dot(x, y, z + n * 2, SPARK[w]);
};
const basin = (p: Pen, x: number, y: number, r: number, z: number, f: number, w: World) => {
  p.turn(x, y, z, z + 5, () => r, R.stone, 3);
  p.turn(x, y, z + 5, z + 6, () => r - 2, w === 2 ? [R.foliage[2], R.foliage[3], R.foliage[4]] : R.water, 3, (_t, q) => (hash(round(q * 7), f >> 1, r) > 0.7 ? R.water[5] : 0));
  // The arm that stirs it goes round.
  const a = (f / 4) * PI * 0.5;
  p.line([x - cos(a) * (r - 2), y - sin(a) * (r - 2), z + 8], [x + cos(a) * (r - 2), y + sin(a) * (r - 2), z + 8], STEEL[w][2]);
  p.box(x - 1, y - 1, z + 5, x + 1, y + 1, z + 9, STEEL[w], 2);
};

export const gridOf = (_w: World): Family => ({
  plant: kind("power station", [4, 3], 112, (p, w, v, f, W, D, z) => {
    // A chimney or two, a cooling tower, and the hall of the engines in front.
    for (const [i, x] of [12, 24].entries()) {
      p.turn(x, 9, z, z + 74 - i * 8, (t) => 4.4 - t * 1.4, w === 1 ? R.plaster : w === 2 ? R.bark : w === 3 ? R.plaster : R.stone, 2.6, (t) => (t > 0.86 || (t > 0.66 && t < 0.76) ? hue(w, v)[2] : 0));
      if (w === 3) puff(p, 3, x, 9, z + 74 - i * 8 + (f % 2), 4);
      else smoke(p, x, 9, z + 75 - i * 8, (f + i * 2) % 4);
    }
    p.turn(47, 14, z, z + 40, (t) => 12 - sin(t * PI * 0.8) * 4.4, R.plaster, 3, (t, q) => (floor((q + 1) * 7) % 3 === 0 ? R.plaster[1] : t > 0.95 ? R.stone[2] : 0));
    if (w === 2) orb(p, 47, 14, z + 40 + (f % 2), 6, [R.tile[2], MANA, WHITE], 2);
    else for (let i = 0; i < 3; i++) puff(p, 3, 44 + i * 3, 14, z + 41 + i * 3 + ((f + i) % 2), 3.4);
    const top = block(p, 5, 21, W - 7, D - 7, z, 2, { skin: SKINS[w], floor: 11, v, door: true });
    p.box(4, 20, top, W - 6, D - 6, top + 2, STEEL[w], 2);
    for (let i = 0; i < 4; i++) p.box(9 + i * 11, 25, top + 2, 15 + i * 11, 33, top + 6, STEEL[w], 3, (q, a) => (q !== "top" && a % 2 ? STEEL[w][1] : 0));
    // A flash on the wall, so that everybody knows what goes on in here.
    p.cloth(D - 6, 28, 37, z + 9, z + 19, (a, b) => ([3, 4, 5, 6].includes(a) && abs(b - 4.5) < 5 && abs(a - 6.2 + b * 0.35) < 1.3 ? SPARK[w] : a === 0 || a === 8 || b === 0 || b === 9 ? R.bark[0] : R.stone[1]));
    folk(p, w, v, W - 12, D - 3, z, f);
  }),
  solar: kind("solar field", [3, 2], 40, (p, w, v, f, W, D, z) => {
    for (const y of [5, 17]) for (const x of [4, 18, 32]) {
      p.post(x + 6, y + 5, z, z + 5, STEEL[w], 2);
      p.field(x, x + 12, y, y + 9, (_x, q) => z + 11 - (q - y) * 0.8, 2, (a, q, d) => {
        if (d) return STEEL[w][1];
        if (a === x || a === x + 11 || q === y || q === y + 8) return STEEL[w][3] ?? WHITE;
        if ((a - x) % 4 === 0 || (q - y) % 4 === 0) return R.water[3];
        return (a + q * 2 + f * 3) % 23 === 0 ? WHITE : w === 2 ? R.tile[1] : w === 3 ? R.sakura[2] : R.water[1];
      });
    }
    p.box(W - 5, D - 6, z, W - 1, D - 2, z + 9, STEEL[w], 2, (q, _i, j) => (q !== "top" && j === z + 6 ? SPARK[w] : 0));
    if (v % 2) plant(p, w, 3, D - 3, z, 2.4);
  }),
  substation: kind("substation", [2, 2], 58, (p, w, v, f, W, D, z) => {
    // The gantry at the back, two transformers with ribs, and a fence around them.
    for (const x of [4, W - 5]) for (let h = 0; h < 34; h += 1) { p.dot(x - 1, 5, z + h, STEEL[w][2]); p.dot(x + 2, 5, z + h, STEEL[w][1]); if (h % 4 === 0) p.line([x - 1, 5, z + h], [x + 2, 5, z + h + 3], STEEL[w][3] ?? WHITE); }
    p.box(2, 4, z + 32, W - 2, 6, z + 35, STEEL[w], 2);
    for (const x of [9, 16, 23]) { insulator(p, w, x, 6, z + 25); p.line([x, 6, z + 25], [x, 15, z + 19], R.bark[0]); }
    for (const x of [5, 18]) {
      p.box(x, 11, z, x + 9, 20, z + 11, hue(w, v), 2, (q, i) => (q !== "top" && i % 2 ? hue(w, v)[1] : 0));
      insulator(p, w, x + 3, 15, z + 11); insulator(p, w, x + 7, 15, z + 11);
      if (f === 1 + (x > 9 ? 1 : 0)) p.line([x + 3, 15, z + 18], [x + 7, 15, z + 17], WHITE);
    }
    for (let x = 1; x < W - 1; x += 3) p.box(x, D - 3, z, x + 1, D - 2, z + 8, STEEL[w], 3);
    for (const h of [3, 7]) p.line([1, D - 2, z + h], [W - 2, D - 2, z + h], STEEL[w][2]);
    p.box(12, D - 2, z + 3, 18, D - 1, z + 9, [R.lamp[0], R.lamp[1], R.lamp[2]], 1, (q, i, j) => (q !== "top" && i === 15 && j > z + 3 && j < z + 8 ? R.bark[0] : 0));
  }),
  mast: kind("power mast", [1, 1], 96, (p, w, v, f) => {
    const c = STEEL[w];
    // Four legs that lean together, braced on every side.
    const at = (h: number) => max(1, 6 * (1 - h / 60));
    for (let h = 0; h < 70; h++) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.dot(a * at(h), b * at(h), h, b > 0 ? (a > 0 ? c[2] : c[3] ?? WHITE) : c[1]);
    for (let h = 0; h < 60; h += 8) {
      p.line([-at(h), at(h), h], [at(h + 8), at(h + 8), h + 8], c[2]); p.line([at(h), at(h), h], [-at(h + 8), at(h + 8), h + 8], c[2]);
      p.line([at(h), at(h), h], [at(h + 8), -at(h + 8), h + 8], c[1]); p.line([at(h), -at(h), h], [at(h + 8), at(h + 8), h + 8], c[1]);
    }
    for (const [h, l] of [[46, 13], [56, 10], [65, 7]]) {
      p.box(-l, -1, h, l + 1, 1, h + 2, c, 2);
      for (const x of [-l, l]) { p.line([x, 0, h], [x, 0, h - 5], R.plaster[3]); p.dot(x, 0, h - 6, SPARK[w]); }
    }
    p.cast(-5, -5, 0, 5, 5, 30); p.cast(-2, -2, 30, 2, 2, 70); p.cast(-13, -1, 46, 13, 1, 48);
    orb(p, 0, 0, 70, 1.6, f < 2 ? [R.lacquer[2], R.lacquer[2], R.lacquer[3]] : [R.lacquer[1], R.lacquer[1], R.lacquer[1]], 1);
    void v;
  }, true),
  pump: kind("waterworks", [4, 3], 74, (p, w, v, f, W, D, z) => {
    const top = block(p, 5, 4, 34, 20, z, 2, { skin: SKINS[w], floor: 11, v: v + 1, door: true });
    p.box(4, 3, top, 35, 21, top + 2, STEEL[w], 2);
    p.turn(12, 11, top + 2, top + 17, () => 6, hue(w, v), 2.6, (t) => (abs(t - 0.5) < 0.05 ? hue(w, v)[1] : 0));
    p.turn(12, 11, top + 17, top + 22, (t) => 6.4 * sqrt(max(0.02, 1 - t * t)), R.plaster, 3);
    basin(p, 47, 13, 10, z, f, w); basin(p, 17, 34, 9, z, f + 2, w); basin(p, 39, 34, 9, z, f + 1, w);
    p.box(26, 33, z + 3, 31, 35, z + 6, STEEL[w], 3);
    p.box(34, 12, z + 3, 38, 14, z + 6, STEEL[w], 3);
    // A drop of water on the wall.
    p.cloth(21, 20, 29, top - 14, top - 4, (a, b) => (hypot(a - 4, (b - 3.4) * (b > 4 ? 0.62 : 1)) < 3 ? (a < 4 ? WHITE : R.water[4]) : R.water[1]));
    folk(p, w, v, 29, D - 4, z, f);
    for (const x of [W - 6, W - 11]) plant(p, w, x, D - 4, z, 2.6);

  }),
});
