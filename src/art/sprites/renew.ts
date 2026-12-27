import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { block, board, car, garden, mast, slab, solar, streetLamp, top, vending, type Age, type Look, type Skin } from "./ages";
import { draw, roof, shrub, smoke, step, tree, type Ramp } from "./homes";

/** Later looks of the buildings and things that have no design of their own in the inventory: a barn becomes a silo, a cart a car, a well a fountain. */

/** Footprints, which are those of the first look. */
export const RENEWED = {
  granary: [2, 2], watermill: [4, 3], kiln: [3, 2], fishery: [3, 3], wasteyard: [3, 2], funeral: [4, 3], tollgate: [3, 2], relay: [4, 4], sumo: [4, 4], hotspring: [4, 4], harbor: [5, 4], kago: [2, 2], landing: [3, 2],
  shrine: [4, 3], temple: [6, 5], pagoda: [4, 4], castle: [6, 6], gate: [4, 2], gazebo: [2, 2], park: [5, 5], observatory: [3, 3], mound: [3, 3], cornerpost: [1, 1], farmhouse: [5, 4],
  well: [1, 1], hokora: [1, 1], cart: [2, 1], boat: [3, 1], sign: [1, 1], rice: [1, 1], sake: [2, 1], firewood: [2, 1], fence: [1, 1], wall: [1, 1],
} as const satisfies Record<string, readonly [number, number]>;
export type Renewed = keyof typeof RENEWED;

const [, , , MINT] = MARK;
const SKIN: Record<Age, Skin> = { 1: "brick", 2: "mortar", 3: "panel", 4: "band", 5: "shell" };
const steel = (age: Age): Ramp => (age === 1 ? R.wood : age === 5 ? R.plaster : R.stone);
const BOXES: Ramp[] = [R.lacquer, R.water, R.lamp, R.foliage, R.tile];

/** Box of steel with ribs. */
const crate = (p: Pen, x: number, y: number, z: number, w: number, d: number, h: number, v: number) => {
  const r = BOXES[v % 5];
  p.box(x, y, z, x + w, y + d, z + h, r, r.length > 3 ? 2 : 1, (f, a, q) => (f === "top" ? 0 : a % 3 === 0 ? step(r, r.length > 3 ? 1 : 0, f) : q === z + h - 1 ? step(r, 3, f) : 0));
};
const dome = (p: Pen, x: number, y: number, z: number, r: number, h: number, ramp: Ramp, s = 3.6, ribs = true) =>
  p.turn(x, y, z, z + h, (t) => r * Math.sqrt(Math.max(0, 1 - t * t)) + 0.4, ramp, s, (t, f) => (ribs && (Math.abs((f * 4) % 1) < 0.1 || Math.abs(t - 0.5) < 0.04) ? step(ramp, 1, "left") : 0));
const pool = (p: Pen, x: number, y: number, r: number, v: number) => {
  p.turn(x, y, 1, 4, () => r, R.stone, 3.2);
  p.turn(x, y, 4, 5, () => r - 2, R.water, 3, (_t, f) => (hash(Math.round(f * 9), v, 3) > 0.7 ? R.water[4] : 0));
};
const bench = (p: Pen, x: number, y: number) => {
  p.box(x, y, 3, x + 9, y + 3, 5, R.wood, 2);
  for (const a of [1, 7]) p.box(x + a, y, 0, x + a + 1, y + 3, 3, R.tile, 1);
};
const torii = (p: Pen, x0: number, x1: number, y: number, h: number) => {
  for (const x of [x0 + 3, x1 - 3]) p.post(x, y, 0, h, R.lacquer, 2);
  p.box(x0 + 1, y - 1, h - 6, x1 - 1, y + 1, h - 4, R.lacquer, 2);
  p.box(x0 - 1, y - 2, h, x1 + 1, y + 2, h + 3, R.lacquer, 3, (f) => (f === "top" ? R.tile[1] : 0));
};
/** Roof over a holy hall: copper at first, then a thin wing of metal, and at last a line of light. */
const crown = (p: Pen, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, age: Age) => {
  if (age < 3) return roof(p, "fine", x0, y0, x1, y1, z, rise, "copper", age === 1 ? "red" : "plaster", 4);
  roof(p, "hip", x0, y0, x1, y1, z, rise * 0.8, age > 2 && age < 5 ? "slate" : "copper", "plaster", 5);
  if (age === 5) p.box(x0 - 3, y1 + 2, z - 1, x1 + 3, y1 + 4, z, R.plaster, 3, () => MINT);
};

type Draw = (p: Pen, age: Age, w: number, d: number, v: number, f: number, k: Look) => void;
const DRAW: Record<Renewed, Draw> = {
  granary(p, age, w, d, v) {
    slab(p, w, d, age, false);
    if (age === 1) {
      const z = block(p, 4, 4, w - 5, d - 6, 2, 1, { skin: "brick", floor: 14, v, door: true });
      return roof(p, "along", 4, 4, w - 5, d - 6, z, 10, "slate", "red", 2);
    }
    for (const [x, y, h] of [[9, 10, 34], [22, 10, 38], [15, 22, 30]])
      p.turn(x, y, 2, h + age * 3, (t) => (t > 0.86 ? 6.4 - (t - 0.86) * 34 : 6.4), age === 2 ? R.stone : R.plaster, 3, (t) => (Math.floor(t * 18) % 5 === 0 ? (age === 5 ? MINT : R.stone[age === 2 ? 1 : 2]) : 0));
  },
  watermill(p, age, w, d, v, f) {
    slab(p, w, d, age, age > 2);
    const z = block(p, 4, 4, w * 0.48, d - 10, 2, age > 2 ? 2 : 1, { skin: SKIN[age], floor: 13, v, door: true });
    top(p, 4, 4, w * 0.48, d - 10, z, age, v, "home");
    pool(p, w * 0.74, d * 0.32, 11, v);
    pool(p, w * 0.74, d * 0.74, 11, v + 1);
    for (const y of [0.32, 0.74]) p.line([w * 0.74 - 9, d * y, 6], [w * 0.74 + 9, d * y + (f % 2), 6], R.lacquer[2]);
  },
  kiln(p, age, w, d, v, f) {
    slab(p, w, d, age, false);
    const z = block(p, 3, 4, w * 0.62, d - 5, 2, 1, { skin: age === 2 ? "tin" : SKIN[age], floor: 16, v, shop: false, door: true });
    if (age < 3) {
      top(p, 3, 4, w * 0.62, d - 5, z, 2, v, "home");
      for (const x of [w * 0.74, w * 0.9]) {
        p.turn(x, d * 0.45, 2, 44 + age * 4, (t) => 3.4 - t, age === 1 ? R.earth : R.plaster, 3, (t) => (age === 2 && Math.floor(t * 9) % 3 === 2 && t > 0.5 ? R.lacquer[2] : 0));
        smoke(p, x, d * 0.45, 46 + age * 4, f, age === 1);
      }
    } else if (age > 2 && age < 5) {
      solar(p, 4, Math.round(w * 0.62) - 1, 5, d - 6, z);
      p.turn(w * 0.8, d * 0.45, 2, 36, (t) => 8 - Math.sin(t * Math.PI) * 2.4, R.plaster, 3);
      smoke(p, w * 0.8, d * 0.45, 37, f);
    } else {
      top(p, 3, 4, w * 0.62, d - 5, z, 4, 1, "home");
      p.turn(w * 0.8, d * 0.45, 4, 22, (t) => 9 * Math.sin(Math.PI * (0.08 + t * 0.84)), PAPER_LIT, 1.4, (t, q) => (Math.floor(q * 4 + t * 6 + f) % 4 === 0 ? MINT : 0));
    }
  },
  fishery(p, age, w, d, v) {
    slab(p, w, d, age, false);
    const z = block(p, 4, 4, w - 6, d * 0.58, 2, 1, { skin: age === 1 ? "boards" : age === 2 ? "tin" : SKIN[age], floor: 15, v, shop: true });
    if (age < 3) roof(p, "along", 4, 4, w - 6, d * 0.58, z, 9, age === 1 ? "red" : "slate", "grey", 2);
    else top(p, 4, 4, w - 6, d * 0.58, z, age, v, "shop");
    board(p, 10, 30, Math.round(d * 0.58), z - 6, z, 2);
    for (let i = 0; i < 3; i++) p.box(6 + i * 12, d - 13, 2, 15 + i * 12, d - 5, 7, age === 1 ? R.wood : R.water, 2, (g, a, q) => (g === "top" ? (hash(a, q, v + i) > 0.6 ? R.plaster[3] : R.tile[3]) : 0));
  },
  wasteyard(p, age, w, d, v) {
    slab(p, w, d, age, age > 2);
    const z = block(p, 3, 3, w * 0.5, d * 0.6, 2, 1, { skin: age === 1 ? "brick" : "tin", floor: 13, v });
    top(p, 3, 3, w * 0.5, d * 0.6, z, age === 1 ? 2 : age, v, "home");
    for (let i = 0; i < 3; i++) crate(p, Math.round(w * 0.56) + (i % 2) * 10, 3 + i * 6, 2, 8, 5, 7, [3, 1, 2][i]);
    car(p, 6, d - 11, 5, age);
  },
  funeral(p, age, w, d, v, _f, k) {
    slab(p, w, d, age, true);
    const z = block(p, 8, 5, w - 8, d - 16, 2, 1, { ...k, skin: age === 1 ? "cream" : k.skin, floor: 15 });
    crown(p, 8, 5, w - 8, d - 16, z, 13, age);
    for (const x of [6, w - 7]) tree(p, x, d - 8, 0);
    for (let i = 0; i < 5; i++) shrub(p, w * 0.3 + i * 6, d - 6, 2.5, i % 2 ? R.plaster : R.foliage, 2);
  },
  tollgate(p, age, w, d, v) {
    p.box(1, 1, 0, w - 1, d - 1, 1, R.stone, age === 1 ? 2 : 1, (f, a, q) => (f === "top" && q === 16 && a % 6 < 3 ? R.plaster[3] : 0));
    for (const x of [6, w - 12]) {
      p.box(x, 11, 1, x + 7, 21, 13, steel(age), 3, (f, _a, z) => (f !== "top" && z > 6 && z < 12 ? R.water[4] : 0));
      p.box(x + 1, 24, 1, x + 4, 27, 7, R.lamp, 1);
    }
    p.line([12, 26, 7], [w - 12, 26, 7], R.lacquer[2]);
    for (let i = 14; i < w - 12; i += 5) p.line([i, 26, 7], [i + 2, 26, 7], R.plaster[3]);
    for (const x of [4, w - 5]) p.post(x, 16, 1, 22, steel(age), 2);
    p.box(1, 6, 22, w - 1, 26, 25, age === 1 ? R.lacquer : age === 5 ? R.plaster : R.tile, 3, (f, a, z) => (f !== "top" && z === 23 ? (age === 5 ? MINT : a % 4 ? PAPER_LIT[2] : 0) : 0));
    board(p, 16, w - 16, 26, 25, 31, v + 1);
  },
  relay(p, age, w, d, v) {
    slab(p, w, d, age, false);
    const z = block(p, 4, 4, w - 5, d * 0.52, 2, age === 1 ? 1 : 2, { skin: SKIN[age], floor: 13, v, shop: true });
    top(p, 4, 4, w - 5, d * 0.52, z, age, v + 1, "shop");
    board(p, 14, 42, Math.round(d * 0.52), z - 7, z - 1, 0);
    car(p, 6, d - 26, 0, age);
    car(p, 32, d - 26, 1, age);
    car(p, 16, d - 13, 4, age);
    for (let i = 0; i < 4; i++) crate(p, w - 17 + (i % 2) * 7, Math.round(d * 0.58) + (i >> 1) * 6, 2, 6, 5, 5 + (i % 3) * 2, i);
  },
  sumo(p, age, w, d, v, f) {
    slab(p, w, d, age, false);
    const z = block(p, 6, 6, w - 6, d - 10, 2, age === 1 ? 1 : 2, { skin: age === 1 ? "cream" : SKIN[age], floor: 11, v, door: true });
    if (age === 5) dome(p, w / 2, d / 2 - 2, z, 25, 22, R.water);
    else {
      p.hipped(2, w - 2, 2, d - 6, z, 17, "copper", 0.7);
      p.hipped(Math.round(w * 0.36), Math.round(w * 0.64), Math.round(d * 0.28), Math.round(d * 0.6), z + 11, 8, "copper");
    }
    board(p, 18, w - 18, d - 10, z - 8, z - 2, 0);
    for (let i = 0; i < 4; i++) {
      p.post(6 + i * 14, d - 4, 0, 22, R.wood, 2);
      p.cloth(d - 4, 7 + i * 14, 12 + i * 14, 7, 21, (u, q) => (q > 12 || u + (f % 2) > 5 ? BOXES[i][2] ?? BOXES[i][1] : q % 4 === 1 ? R.plaster[3] : BOXES[i][1]));
    }
  },
  hotspring(p, age, w, d, v, f) {
    slab(p, w, d, age, true);
    const z = block(p, 4, 4, w - 8, d * 0.36, 2, age > 2 ? 2 : 1, { skin: age === 1 ? "cream" : SKIN[age], floor: 12, v, door: true });
    if (age < 3) roof(p, "fine", 4, 4, w - 8, d * 0.36, z, 10, "copper", "plaster", 3);
    else top(p, 4, 4, w - 8, d * 0.36, z, age, 0, "home");
    pool(p, w * 0.32, d * 0.68, 13, v);
    pool(p, w * 0.76, d * 0.62, 8, v + 2);
    smoke(p, w * 0.32, d * 0.66, 5, f);
    smoke(p, w * 0.76, d * 0.6, 5, f + 1);
    for (const [x, y, c] of [[w * 0.56, d - 9, 0], [w - 8, d - 8, 2]]) {
      p.post(x, y, 2, 12, R.plaster, 3);
      p.turn(x, y, 12, 17, (t) => 6.5 * (1 - t) + 0.5, BOXES[c], 2, (_t, q) => (Math.floor(q * 3 + 3) % 2 ? R.plaster[3] : 0));
    }
  },
  harbor(p, age, w, d, v) {
    slab(p, w, d, age, false);
    const z = block(p, 4, 4, w * 0.46, d * 0.44, 2, 1, { skin: age === 1 ? "brick" : "tin", floor: 17, v });
    if (age === 1) roof(p, "along", 4, 4, w * 0.46, d * 0.44, z, 10, "slate", "red", 2);
    else top(p, 4, 4, w * 0.46, d * 0.44, z, age, 1, "home");
    for (let i = 0; i < 9; i++) crate(p, 6 + (i % 3) * 13, Math.round(d * 0.56) + Math.floor((i % 6) / 3) * 11, 2 + (i > 5 ? 8 : 0), 12, 9, 8, (i * 3 + v) % 5);
    // The crane that lifts them on board.
    const x = w * 0.78;
    for (const [a, b] of [[-7, 12], [7, 12], [-7, d - 12], [7, d - 12]]) p.post(x + a, b, 2, 40, age === 5 ? R.plaster : R.lacquer, 2);
    p.box(Math.round(x) - 8, 6, 40, Math.round(x) + 9, d - 4, 44, age === 5 ? R.plaster : R.lacquer, 2, (f, _a, q) => (age === 5 && f !== "top" && q === 41 ? MINT : 0));
    p.line([x, d * 0.6, 40], [x, d * 0.6, 24], R.tile[1]);
    crate(p, Math.round(x) - 5, Math.round(d * 0.6) - 4, 15, 11, 8, 8, v + 1);
  },
  kago(p, age, w, d, v) {
    slab(p, w, d, age, false);
    for (const x of [4, w - 5]) p.post(x, 9, 2, 17, steel(age), 2);
    p.box(1, 2, 17, w - 1, 13, 20, age === 5 ? R.plaster : R.lamp, age === 5 ? 3 : 1, (f, a) => (f !== "top" && age === 5 && a % 2 ? MINT : 0));
    bench(p, 9, 6);
    car(p, 8, 19, 4, age);
    if (v % 2) vending(p, w - 9, 13, 0);
  },
  landing(p, age, w, d) {
    p.box(1, 1, 0, w - 1, d - 1, 4, age === 1 ? R.wood : R.stone, 2, (f, a) => (f === "top" && a % 5 === 0 ? (age === 1 ? R.wood[1] : R.stone[2]) : 0));
    for (const x of [5, 21]) p.post(x, 8, 4, 17, steel(age), 2);
    p.box(2, 3, 17, 24, 13, 19, age === 1 ? R.lacquer : R.tile, 3);
    p.box(26, 6, 4, w - 3, 24, 10, R.plaster, 3, (f, _a, z) => (f !== "top" && z === 5 ? (age === 5 ? MINT : R.lacquer[2]) : 0));
    p.box(29, 9, 10, w - 7, 21, 17, R.plaster, 3, (f, a, z) => (f !== "top" && z > 11 && z < 15 && a % 4 ? R.water[2] : 0));
    if (age < 3) p.turn(w - 12, 15, 17, 25, () => 2.4, R.lacquer, 2, (t) => (t > 0.7 ? R.bark[0] : 0));
    else mast(p, w - 12, 15, 17, 9);
  },
  shrine(p, age, w, d, _v, _f, k) {
    slab(p, w, d, age, true);
    const z = block(p, 14, 5, w - 14, d - 17, 2, 1, { ...k, skin: age === 1 ? "boards" : age === 3 ? "glass" : age === 4 ? "curtain" : k.skin, floor: 14 });
    crown(p, 14, 5, w - 14, d - 17, z, 13, age);
    for (const x of [6, w - 7]) tree(p, x, 14, 2);
    torii(p, w * 0.3, w * 0.7, d - 5, 24);
  },
  temple(p, age, w, d, _v, _f, k) {
    slab(p, w, d, age, true);
    p.box(8, 6, 2, w - 8, d - 14, 6, R.stone, 3);
    const z = block(p, 14, 11, w - 14, d - 20, 6, age === 1 ? 1 : 2, { ...k, skin: age === 1 ? "cream" : age === 3 ? "glass" : age === 4 ? "curtain" : k.skin, floor: age === 1 ? 20 : 12 });
    crown(p, 14, 11, w - 14, d - 20, z, 24, age);
    for (let i = 0; i < 4; i++) p.box(w / 2 - 8, d - 14 + i * 3, 2, w / 2 + 8, d - 11 + i * 3, 5 - i, R.stone, 3);
    garden(p, 4, d - 12, w * 0.36, d - 3, 1, 1);
    garden(p, w * 0.64, d - 12, w - 4, d - 3, 1, 2);
    for (const x of [w * 0.4, w * 0.6]) streetLamp(p, x, d - 4, age);
  },
  pagoda(p, age, w, d, v) {
    slab(p, w, d, age, true);
    let z = 2;
    for (let i = 0; i < 5; i++) {
      const o = 10 + i * 2.6;
      z = block(p, o, o, w - o, d - o, z, 1, { skin: age === 1 ? "brick" : age === 2 ? "tiled" : age === 3 ? "glass" : age === 4 ? "grid" : "shell", floor: 11, v: v + i, door: i === 0 });
      const e = Math.round(o) - 5;
      if (age < 3) p.hipped(e, w - e, e, d - e, z - 1, 7, "copper", 0.6);
      else p.box(e, e, z - 1, w - e, d - e, z + 1, age > 2 && age < 5 ? R.tile : R.plaster, 3, (f) => (age === 5 && f !== "top" ? MINT : 0));
      z += age < 3 ? 4 : 1;
    }
    p.post(w / 2, d / 2, z, z + 18, R.lamp, 1);
    if (age > 2) for (const q of [5, 9, 13]) p.turn(w / 2, d / 2, z + q, z + q + 1, () => 4 - q * 0.15, R.lamp, 1.6);
  },
  castle(p, age, w, d, v) {
    slab(p, w, d, age, true);
    p.field(8, w - 8, 8, d - 14, (x, y) => Math.min(16, 2 + 3 * Math.min(x - 7, w - 8 - x, y - 7, d - 14 - y)), 1, (x, y, down) => (down || hash(x >> 2, y >> 2, 3) > 0.7 ? R.stone[2] : R.stone[3]));
    p.cast(10, 10, 0, w - 10, d - 16, 16);
    const skin: Skin = age === 1 ? "cream" : age === 2 ? "mortar" : age === 3 ? "glass" : age === 4 ? "grid" : "shell";
    let z = 16;
    const n = age === 1 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const o = 14 + i * 5;
      z = block(p, o, o, w - o, d - o - 6, z, age > 2 ? 2 : 1, { skin, floor: age > 2 ? 9 : 13, v: v + i, door: i === 0 });
      if (age < 3) {
        p.hipped(o - 5, w - o + 5, o - 5, d - o - 1, z - 1, 9, age === 1 ? "slate" : "copper", i === n - 1 ? 1 : 0.6);
        z += i === n - 1 ? 9 : 5;
      } else p.box(o - 3, o - 3, z, w - o + 3, d - o - 3, z + 2, age > 2 && age < 5 ? R.tile : R.plaster, 3, (f) => (age === 5 && f !== "top" ? MINT : 0));
    }
    // Golden fish still look down from the top.
    for (const x of [w / 2 - 6, w / 2 + 6]) p.turn(x, d / 2 - 3, z, z + 9, (t) => 2.4 * (1 - t) + 0.4, R.lamp, 1.4);
    garden(p, 4, d - 11, w * 0.38, d - 2, 1, 1);
    garden(p, w * 0.62, d - 11, w - 4, d - 2, 1, 4);
    board(p, Math.round(w * 0.42), Math.round(w * 0.58), d - 6, 2, 8, 0);
  },
  gate(p, age, w, d, v) {
    for (const x of [3, w - 13]) block(p, x, 6, x + 10, d - 6, 0, 2, { skin: SKIN[age], floor: 13, v });
    p.box(0, 4, 28, w, d - 4, 36, age === 1 ? R.earth : age === 5 ? R.plaster : R.tile, age === 1 ? 2 : 3, (f, _a, z) => (f !== "top" && age === 5 && z === 29 ? MINT : 0));
    board(p, 12, w - 12, d - 4, 29, 35, v + (age === 1 ? 3 : 0));
    if (age === 1) p.turn(w / 2, d / 2, 36, 46, (t) => 5 * (1 - t) + 0.5, R.water, 3);
  },
  gazebo(p, age, w, d) {
    slab(p, w, d, age, true);
    for (const [x, y] of [[5, 5], [w - 6, 5], [5, d - 6], [w - 6, d - 6]]) p.post(x, y, 2, 17, steel(age), 3);
    bench(p, 11, 13);
    if (age === 1) p.hip(w / 2, d / 2, 15, 15, 17, 12, "copper");
    else if (age === 5) dome(p, w / 2, d / 2, 17, 13, 9, R.water);
    else p.box(2, 2, 17, w - 2, d - 2, 20, age === 2 ? R.lacquer : R.plaster, 3);
  },
  park(p, age, w, d, v, f) {
    p.box(1, 1, 0, w - 1, d - 1, 1, R.grass, 3, (g, a, q) => (g === "top" && (Math.abs(a - w / 2) < 4 || Math.abs(q - d / 2) < 4) ? R.stone[(a + q) % 7 ? 4 : 3] : hash(a >> 1, q >> 1, 6) > 0.8 ? R.grass[4] : 0));
    for (const [x, y, q] of [[12, 12, 2], [w - 13, 11, 0], [28, 9, 1], [11, d - 24, 0]]) tree(p, x, y, q + v, 1);
    pool(p, w / 2, d / 2, 13, v);
    p.turn(w / 2, d / 2, 5, 14, (t) => 3 - t * 2, R.stone, 3);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const t = (i + f) % 3;
      p.dot(w / 2 + Math.cos(a) * (2 + t * 2), d / 2 + Math.sin(a) * (2 + t * 2), 17 - t * t, age === 5 ? MINT : R.water[5]);
    }
    bench(p, 12, d - 20);
    bench(p, w - 26, d - 9);
    garden(p, w - 26, d - 27, w - 5, d - 14, 1, v);
    for (const [x, y] of [[7, d - 6], [w - 6, d / 2 - 8]]) streetLamp(p, x, y, age);
    if (age > 1) {
      // A slide and swings for the children.
      for (const x of [10, 24]) p.post(x, d - 8, 1, 15, R.lacquer, 2);
      p.line([10, d - 8, 15], [24, d - 8, 15], R.lacquer[2]);
      for (const x of [14, 19]) p.line([x, d - 8, 15], [x + (f % 2), d - 8, 5], R.tile[1]);
    }
  },
  observatory(p, age, w, d, v) {
    slab(p, w, d, age, true);
    const z = block(p, 6, 6, w - 6, d - 8, 2, age === 1 ? 1 : 2, { skin: SKIN[age], floor: 12, v, door: true });
    p.box(5, 5, z, w - 5, d - 7, z + 2, R.stone, 4);
    dome(p, w / 2, d / 2 - 1, z + 2, 16, 16, age === 1 ? R.water : R.plaster, 3.6, age !== 3);
    p.line([w / 2, d / 2 + 6, z + 9], [w / 2 + 4, d / 2 + 14, z + 22], R.tile[1]);
    p.line([w / 2 + 1, d / 2 + 6, z + 9], [w / 2 + 5, d / 2 + 14, z + 22], age === 5 ? MINT : R.tile[3]);
  },
  mound(p, age, w, d) {
    p.turn(w / 2, d / 2, 0, 5, (t) => 21 - t * 6, R.grass, 3);
    p.turn(w / 2, d / 2, 5, 8, () => 8, R.stone, 3.4);
    p.box(w / 2 - 4, d / 2 - 4, 8, w / 2 + 4, d / 2 + 4, 30 + age * 3, age === 1 ? R.stone : age === 2 ? R.stone : R.plaster, 3, (f, a, z) => (f === "top" ? 0 : z > 24 && z < 30 && a % 8 > 1 && a % 8 < 7 ? (age > 2 ? MINT : PAPER_LIT[2]) : z % 9 === 0 ? R.stone[2] : 0));
    for (let i = 0; i < 6; i++) shrub(p, w / 2 + Math.cos(i) * 13, d / 2 + Math.sin(i) * 13, 3, i % 2 ? R.sakura : R.foliage, 3);
  },
  cornerpost(p, age, _w, _d, _v, f) {
    p.post(0, 0, 0, 24, age === 1 ? R.bark : R.tile, 2);
    if (age === 1) {
      p.box(-3, -2, 17, 4, 2, 23, R.lacquer, 2);
      return p.turn(0, 0, 24, 29, (t) => 2.4 - t, PAPER_LIT, 1.4);
    }
    p.box(-3, -1, 14, 3, 3, 26, R.tile, 1, (g, _a, z) => (g === "top" ? 0 : z > 22 ? (f < 2 ? FIRE[0] : R.lacquer[0]) : z > 18 ? R.lamp[f === 2 ? 2 : 0] : z > 14 ? (f > 2 ? MINT : R.foliage[1]) : 0));
  },
  farmhouse(p, age, w, d, v) {
    slab(p, w, d, age, true);
    const z = block(p, 6, 5, w - 18, d * 0.55, 2, age === 1 ? 1 : 2, { skin: age === 1 ? "boards" : SKIN[age], floor: 13, v, door: true, rails: age > 1 });
    top(p, 6, 5, w - 18, d * 0.55, z, age, v, "home");
    garden(p, 5, d * 0.66, w * 0.5, d - 5, 1, v);
    car(p, w - 28, d - 18, v + 1, age);
    tree(p, w - 9, 12, v);
  },
  well(p, age) {
    p.box(-6, -6, 0, 7, 7, 2, R.stone, 3);
    if (age === 1) {
      p.post(0, 0, 2, 13, R.tile, 2);
      p.turn(0, 0, 13, 16, () => 2.2, R.tile, 2);
      p.line([0, 0, 14], [-6, 0, 18], R.tile[1]);
      p.line([0, 1, 10], [0, 5, 9], R.tile[1]);
      return p.turn(0, 6, 2, 6, () => 2.4, R.wood, 2);
    }
    if (age === 2) {
      p.turn(0, 0, 2, 13, (t) => (t > 0.8 ? 2 : 3), R.lacquer, 2.4, (t) => (t > 0.45 && t < 0.55 ? R.lamp[1] : 0));
      p.box(-5, -1, 7, 6, 2, 10, R.lacquer, 2);
      return p.turn(0, 0, 13, 15, () => 1.4, R.lamp, 1.4);
    }
    p.turn(0, 0, 2, 11, (t) => (t < 0.75 ? 2 : 5), age > 2 && age < 5 ? R.stone : R.plaster, 3.4, (t) => (age === 5 && t > 0.7 && t < 0.8 ? MINT : 0));
    p.turn(0, 0, 11, 12, () => 3.6, R.water, 3.6);
    p.line([0, 0, 12], [2, 2, 16], R.water[5]);
  },
  hokora(p, age) {
    p.box(-6, -6, 0, 7, 7, 4, R.stone, 3);
    p.box(-4, -4, 4, 5, 4, 14, age === 1 ? R.earth : age === 2 ? R.stone : R.plaster, 3, (f, a, z) => (f === (p.mirror ? "right" : "left") && Math.abs(a) < 3 && z < 12 ? (age === 5 ? MINT : PAPER_LIT[1]) : 0));
    p.hipped(-7, 8, -7, 7, 14, 8, age > 2 && age < 5 ? "slate" : "copper");
  },
  cart(p, age, _w, _d, v) {
    car(p, 7, 4, v + 1, age);
  },
  boat(p, age, w, d, v) {
    const r = [R.plaster, R.lacquer, R.water][v % 3];
    p.field(2, w - 2, 3, d - 3, (x, y) => (Math.abs(y - d / 2) > (x > w * 0.7 ? ((w - 2 - x) / (w * 0.3)) * 5 : 5) ? NaN : 6), 5, (_x, _y, down) => (down ? (down === 4 ? (age === 5 ? MINT : R.tile[0]) : r[2]) : r[r.length > 3 ? 3 : 1]));
    p.cast(3, 4, 0, w - 8, d - 4, 6);
    p.box(10, 4, 6, 24, d - 4, 13, R.plaster, 3, (f, a, z) => (f !== "top" && z > 8 && z < 12 && a % 5 ? R.water[2] : 0));
    if (age < 3) p.post(13, d / 2, 13, 19, R.lacquer, 2);
    else mast(p, 13, d / 2, 13, 7);
  },
  sign(p, age, _w, _d, v) {
    p.post(0, 0, 0, 17, steel(age), 2);
    const r = age === 1 ? R.wood : v % 2 ? R.foliage : R.water;
    p.box(-6, 0, 12, 7, 2, 20, r, 2, (f, a, z) => (f === (p.mirror ? "right" : "left") && z > 13 && z < 19 && a > -5 && a < 5 && hash(a, z >> 1, v) > 0.4 ? R.plaster[3] : 0));
  },
  rice(p, age, _w, _d, v) {
    if (age > 1) return vending(p, -3, -3, v + age);
    for (const [x, y, z] of [[-6, -4, 0], [1, -4, 0], [-3, 0, 7]]) p.box(x, y, z, x + 7, y + 6, z + 7, R.wood, 2, (f, a, q) => (f !== "top" && (q - z) % 3 === 0 ? R.wood[1] : a === x ? R.wood[1] : 0));
  },
  sake(p, age, _w, _d, v) {
    if (age === 1) return void [3, 11, 19].forEach((x) => p.turn(x + 3, 8, 0, 12, (t) => 3.6 + Math.sin(t * Math.PI), R.wood, 2.6, (t) => (Math.abs(t - 0.25) < 0.06 || Math.abs(t - 0.75) < 0.06 ? R.tile[1] : 0)));
    for (const i of [0, 1, 2]) vending(p, 4 + i * 8, 5, v + i);
  },
  firewood(p, age, _w, _d, v) {
    for (let i = 0; i < 5; i++) crate(p, 4 + (i % 3) * 8, 4 + (i % 2), i > 2 ? 7 : 0, 7, 7, 7, age === 1 ? 2 : i + v);
  },
  fence(p, age) {
    p.box(-8, 0, 0, 8, 1, 9, steel(age), 2, (f, a, z) => (f === "top" ? 0 : z === 8 || z === 2 ? (age === 5 ? MINT : 0) : (a + 8) % 4 === 0 ? 0 : 0));
    for (const x of [-7, 0]) p.post(x, 0, 0, 11, age === 1 ? R.bark : R.tile, 2);
  },
  wall(p, age, _w, _d, v) {
    p.box(-8, -2, 0, 8, 2, 12, age === 1 ? R.earth : age === 2 ? R.stone : R.plaster, age === 1 ? 2 : 3, (f, a, z) => (f === "top" ? 0 : age === 1 ? (z % 3 === 0 || (a + 8 + (Math.floor(z / 3) % 2) * 2) % 5 === 0 ? step(R.earth, 1, f) : 0) : age === 2 ? (z % 4 === 0 || (a + 8 + (z >> 2) * 4) % 8 === 0 ? step(R.stone, 2, f) : 0) : age === 5 && z === 9 ? MINT : hash(a, z, v) > 0.95 ? step(R.plaster, 2, f) : 0));
    p.box(-8, -3, 12, 8, 3, 14, age === 1 ? R.stone : R.tile, 3);
  },
};

const MOVES: Renewed[] = ["kiln", "hotspring", "park", "sumo", "cornerpost", "watermill"];
const LIT: Partial<Record<Renewed, [number, number, number, number]>> = { cornerpost: [0, 0, 22, 14], hokora: [0, 4, 8, 14], rice: [0, 2, 9, 12] };

export function renew(age: Age, kind: Renewed, v: number, mirror: boolean): Sprite {
  const [tw, td] = RENEWED[kind];
  const [w, d] = [tw * 16, td * 16];
  const k: Look = { skin: SKIN[age], floor: 13, v, door: true };
  const high = kind === "castle" || kind === "pagoda" || kind === "temple" ? 170 : tw * td > 1 ? 110 : 40;
  return draw(`renew.${age}.${kind}`, [tw, td], high, mirror, [LIT[kind] ?? [w * 0.45, d - 3, 10, 12 + tw * td]], (p, f) => {
    // Walls are only drawn on whole pixels.
    const box = p.box.bind(p);
    p.box = (x0, y0, z0, x1, y1, z1, ...rest) => box(Math.round(x0), Math.round(y0), Math.round(z0), Math.round(x1), Math.round(y1), Math.round(z1), ...rest);
    DRAW[kind](p, age, w, d, v, f, k);
  }, MOVES.includes(kind) ? { frames: 4, fps: kind === "cornerpost" ? 0.5 : 6 } : {});
}
