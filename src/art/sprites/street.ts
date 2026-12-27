import { hash } from "../noise";
import { MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { orb } from "./glade";
import { GILT } from "./heavens";
import type { Ramp } from "./homes";
import { kind, type Draw, type Family } from "./leisure";
import { drape, GLOW, GOLD, hue, light, plant, WHITE, WOOD, type World } from "./worlds";

/** What stands at the roadside, from the first newspaper stall to pictures made of light. In Japan each belongs to an age. */

const { sin, cos, PI, round, floor, abs, sqrt, max } = Math;
const MINT = MARK[3];
/** Light of screens and signs. */
const beam = (w: World) => (w === 1 ? MINT : GLOW[w]);
const METAL: Record<World, Ramp> = { 1: R.tile, 2: R.bark, 3: GILT, 4: R.stone };
/** A picture that changes: hills, a sun, and lines of writing. */
const show = (w: World, u: number, q: number, wide: number, high: number, n: number) => {
  if (u < 1 || q < 1 || u > wide - 2 || q > high - 2) return METAL[w][1];
  if (n % 2) return q % 3 === 0 && u > 2 && u < wide - 3 && hash(u >> 1, q, n) > 0.25 ? WHITE : hue(w, n)[1];
  return q < 3 + sin(u * 0.6 + n) * 1.6 ? hue(w, n + 2)[2] : (u - wide * 0.7) ** 2 + (q - high * 0.65) ** 2 < 6 ? GOLD : R.water[4];
};
const screen = (p: Pen, w: World, x0: number, x1: number, y: number, z0: number, z1: number, n: number) => {
  p.box(x0, y - 2, z0, x1, y, z1, METAL[w], 1);
  p.cloth(y + 1, x0, x1, z0, z1, (u, q) => show(w, u, q, x1 - x0, z1 - z0, n));
};

const news: Draw = (p, w, v) => {
  p.box(4, 4, 0, 28, 11, 8, WOOD[w], 2);
  p.box(4, 4, 8, 28, 8, 11, WOOD[w], 1);
  for (let i = 0; i < 5; i++) p.box(6 + i * 4, 9, 8, 9 + i * 4, 11, 10 + ((i + v) % 2), i % 3 ? R.plaster : hue(w, i + v), 2);
  for (const x of [4, 27]) p.post(x, 4, 8, 24, WOOD[w], 2);
  drape(p, hue(w, v), 3, 3, 29, 13, 26, w);
};
const telly: Draw = (p, w, v, f) => {
  p.box(-1, -1, 0, 1, 1, 12, METAL[w], 2);
  p.box(-7, -5, 12, 7, 4, 25, WOOD[w], 2);
  screen(p, w, -6, 6, 4, 13, 24, f + v);
  for (const [a, b] of [[-5, -7], [5, 7]]) p.line([a / 3, 0, 25], [b, 0, 33], METAL[w][2]);
};
const cooler: Draw = (p, w, v, f) => {
  p.box(-7, -5, 0, 7, 5, 11, hue(w, v), 2, (q, a, z) => (q === "top" ? WHITE : z > 3 && z < 8 && abs(a) < 5 ? WHITE : 0));
  p.post(0, 0, 11, 25, R.plaster, 2);
  p.turn(0, 0, 23, 29, (t) => 11 * (1 - t) + 0.6, hue(w, v), 2.4, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
  p.dot(5, 5, 13 + (f % 2), WHITE);
};
const bikes: Draw = (p, w, v) => {
  p.box(2, 5, 0, 30, 6, 1, METAL[w], 2);
  for (let i = 0; i < 5; i++) {
    // Each stands across the kerb, one beside the other.
    const [x, y, c] = [5 + i * 5.4, 4, hue(w, i + v)];
    for (const e of [0, 8]) for (let g = 0; g < PI * 2; g += 0.2) p.dot(x, y + e + cos(g) * 3.2, 3.6 + sin(g) * 3.2, R.bark[1]);
    for (const o of [0, 1]) {
      p.line([x, y, 4 + o], [x, y + 3, 9 + o], c[2]);
      p.line([x, y + 3, 9 + o], [x, y + 8, 4 + o], c[2]);
    }
    p.line([x, y + 2, 9], [x, y + 7, 10], c[c.length > 3 ? 3 : 2]);
    p.box(round(x) - 1, y + 1, 11, round(x) + 1, y + 4, 12, R.bark, 1);
    p.line([x - 2, y + 8, 12], [x + 2, y + 8, 12], METAL[w][2]);
  }
};
const map: Draw = (p, w, v) => {
  for (const x of [-6, 5]) p.post(x, 0, 0, 20, WOOD[w], 2);
  p.box(-8, -1, 8, 8, 1, 22, METAL[w], 2);
  p.cloth(2, -7, 7, 9, 21, (u, q) => (u === (4 + v) % 14 || q === 5 ? WHITE : hash(u >> 1, q >> 1, v) > 0.7 ? hue(w, v)[2] : hash(u >> 2, q >> 2, v + 3) > 0.6 ? R.water[4] : R.foliage[4]));
  p.box(-9, -2, 22, 9, 3, 24, hue(w, v), 2);
};
const charger: Draw = (p, w, v, f) => {
  p.box(-7, -5, 0, 7, 5, 1, R.stone, 3);
  p.box(-4, -2, 1, 2, 2, 20, R.plaster, 3, (q, _a, z) => (q !== "top" && z > 13 && z < 18 ? (z - 13 <= 1 + (f % 4) ? beam(w) : METAL[w][0]) : 0));
  p.line([2, 1, 14], [6, 1, 9], METAL[w][0]);
  p.line([6, 1, 9], [4, 1, 4], METAL[w][0]);
  p.box(-5, -3, 20, 3, 3, 22, hue(w, v), 2);
};
const billboard: Draw = (p, w, v, f) => {
  for (const x of [6, 25]) p.post(x, 6, 0, 18, METAL[w], 2);
  screen(p, w, 1, 31, 8, 16, 38, f + v);
  p.box(0, 5, 38, 32, 9, 39, METAL[w], 3);
};
const lockers: Draw = (p, w, v) => {
  p.box(3, 4, 0, 29, 11, 20, R.plaster, 3, (q, a, z) => (q === "top" ? hue(w, v)[2] : a % 6 === 3 || z % 5 === 0 ? METAL[w][1] : hash(floor((a + 3) / 6), floor(z / 5), v) > 0.66 ? hue(w, v)[2] : 0));
  p.box(13, 11, 7, 19, 12, 14, METAL[w], 1, (q) => (q === "top" ? 0 : beam(w)));
  p.box(2, 3, 20, 30, 13, 22, hue(w, v), 2);
};
const hologram: Draw = (p, w, v, f, W, D, z) => {
  p.turn(W / 2, D / 2, z, z + 4, () => 10, METAL[w], 2.2, (t, q) => (t > 0.5 && floor((q + 1) * 6 + f) % 3 === 0 ? beam(w) : 0));
  // A fish, a crane, a fox or a flower, made of lines of light.
  for (let q = 0; q < 34; q++) {
    if ((q + f) % 4 === 3) continue;
    const t = q / 34;
    const r = [10 * sin(t * PI) ** 0.7, 5 + 5 * sin(t * PI * 2), 9 * (1 - t) + 2 * sin(t * 12), 9 * abs(sin(t * PI * 1.5))][v % 4] + 1;
    for (let g = 0; g < PI * 2; g += 0.24) if (hash(round(g * 9), q, f) > 0.35) p.dot(W / 2 + cos(g) * r, D / 2 + sin(g) * r * 0.7, z + 7 + q, hash(q, round(g * 4), v) > 0.8 ? WHITE : q % 9 < 2 ? hue(w, v)[2] : beam(w));
  }
};
const drones: Draw = (p, w, v, f, W, D, z) => {
  p.turn(W / 2, D / 2, z, z + 3, () => 13, METAL[w], 2, (t, q) => (t < 0.7 ? 0 : abs(q) > 0.85 ? beam(w) : 0));
  p.cast(W / 2 - 6, D / 2 - 6, z + 18, W / 2 + 6, D / 2 + 6, z + 24);
  const y = z + 20 + [0, 1, 2, 1][f % 4];
  p.box(W / 2 - 3, D / 2 - 3, y - 6, W / 2 + 3, D / 2 + 3, y - 1, R.wood, 2);
  p.box(W / 2 - 4, D / 2 - 4, y, W / 2 + 4, D / 2 + 4, y + 3, hue(w, v), 2);
  for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
    p.line([W / 2, D / 2, y + 2], [W / 2 + a, D / 2 + b, y + 3], METAL[w][1]);
    p.line([W / 2 + a - (f % 2 ? 4 : 0), D / 2 + b - (f % 2 ? 0 : 4), y + 5], [W / 2 + a + (f % 2 ? 4 : 0), D / 2 + b + (f % 2 ? 0 : 4), y + 5], R.plaster[3]);
  }
};
const floater: Draw = (p, w, v, f) => {
  const up = 9 + [0, 1, 2, 1][f % 4];
  p.turn(0, 0, 0, 2, () => 6, METAL[w], 2.4, () => 0);
  p.turn(0, 0, 2, 3, () => 4, [beam(w), beam(w), beam(w)], 1);
  p.turn(0, 0, up, up + 6, (t) => 4 + 3.4 * sqrt(t), R.plaster, 3, (t) => (t > 0.8 ? beam(w) : 0));
  plant(p, w, 0, 0, v, up + 6, f);
};
const capsule: Draw = (p, w, v, f, W, D, z) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const [x, y] = [4 + i * 13, z + j * 12];
    p.box(x, 5, y, x + 12, D - 7, y + 11, R.plaster, 3);
    p.cloth(D - 6, x, x + 12, y, y + 11, (u, q) => ((u - 5.5) ** 2 + (q - 5) ** 2 < 19 ? ((u - 5.5) ** 2 + (q - 5) ** 2 > 12 ? hue(w, i + j + v)[2] : hash(i, j, v + (f >> 2)) > 0.4 ? PAPER_LIT[2] : R.water[2]) : R.plaster[3]));
  }
  p.box(3, 4, z + 23, W - 2, D - 6, z + 25, hue(w, v), 2);
  for (let q = 0; q < 5; q++) p.line([W - 4, D - 4, z + q * 5], [W - 1, D - 4, z + q * 5], METAL[w][2]);
  light(p, w, 3, D - 3, z + 12, v);
};
const robot: Draw = (p, w, v, f) => {
  const s = f % 2;
  for (const x of [-3, 3]) orb(p, x, 2, 0, 1.6, R.bark, 1);
  p.box(-5, -4, 2, 5, 4, 11, R.plaster, 3, (q, a, z) => (q !== "top" && z === 5 && abs(a) < 4 ? hue(w, v)[2] : 0));
  p.box(-4, -3, 11, 4, 3, 13, hue(w, v), 2);
  p.box(-3, 4, 7, 3, 5, 10, METAL[w], 0, (q, a) => (q !== "top" && abs(a) === 2 && f % 4 !== 3 ? beam(w) : 0));
  p.post(-4, -3, 13, 20, METAL[w], 2);
  p.cloth(-2, -4, 2, 17 + s, 21 + s, () => hue(w, v)[2]);
};

export const streetOf = (_w: World): Family => ({
  news: kind("newspaper stall", [2, 1], 46, news),
  telly: kind("street television", [1, 1], 48, telly),
  cooler: kind("ice box with parasol", [1, 1], 46, cooler),
  bikes: kind("bicycle stand", [2, 1], 30, bikes, true),
  map: kind("town map board", [1, 1], 40, map),
  charger: kind("charging post", [1, 1], 40, charger),
  screen: kind("giant screen", [2, 1], 60, billboard, true),
  lockers: kind("parcel lockers", [2, 1], 44, lockers, true),
  courier: kind("delivery robot", [1, 1], 40, robot),
  hologram: kind("hologram statue", [2, 2], 66, hologram),
  drones: kind("drone pad", [2, 2], 52, drones),
  floater: kind("floating planter", [1, 1], 56, floater),
  capsule: kind("sleeping capsules", [2, 2], 56, capsule),
  watcher: kind("light column", [1, 1], 66, (p, w, v, f) => {
    p.turn(0, 0, 0, 3, () => 4, METAL[w], 2.4);
    p.turn(0, 0, 3, 44, () => 2.6, METAL[w], 2, (t, q) => (floor(t * 10 + q * 1.5 - f * 0.5 + 20) % 3 === 0 ? beam(w) : floor(t * 10) % 5 === 4 ? hue(w, v)[2] : 0));
    p.turn(0, 0, 44, 49, (t) => max(0.4, 4 * sqrt(1 - t * t)), [beam(w), beam(w), WHITE], 1.6);
  }),
});
