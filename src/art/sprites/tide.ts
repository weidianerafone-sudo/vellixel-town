import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { orb } from "./glade";
import { GILT } from "./heavens";
import { draw, type Ramp } from "./homes";
import { boat, deck, folk, rod, type Family, type Kind } from "./leisure";
import { board, canopy, garland, GOLD, house, hue, INK, light, plant, WHITE, WOOD, type Make, type World } from "./worlds";

/** Life on the water: quays, ships at anchor, things that float, and the boats that sail between them. Every world has its own colours. */

const { sin, cos, PI, abs, floor, max, round, hypot } = Math;
const on = (name: string, size: [number, number], high: number, paint: Kind["draw"]): Kind => ({ name, size, high, draw: paint, bare: true });

/** Foam and rings where something lies in the water. */
function foam(p: Pen, x0: number, x1: number, y: number, wide: number, f: number): void {
  for (let i = 0; i < (x1 - x0) * 0.7; i++) {
    const x = x0 + hash(i, 3, 7) * (x1 - x0);
    const e = abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2));
    if (hash(i, f >> 1, 5) > 0.35) p.dot(x, y + wide * Math.sqrt(max(0, 1 - e ** 2.4)) + 1, 0, hash(i, 2, 1) > 0.5 ? WHITE : R.water[5]);
  }
}
/** A raft of planks on barrels. */
const raft = (p: Pen, w: World, x0: number, y0: number, x1: number, y1: number, z = 3) => {
  for (let x = x0 + 3; x < x1; x += 9) p.box(x, y0 + 1, 0, x + 5, y1 - 1, z - 1, R.bark, 1);
  p.box(x0, y0, z - 1, x1, y1, z + 1, WOOD[w], 2, (q, i) => (q === "top" && i % 5 === 0 ? WOOD[w][1] : 0));
};
/** Square sail between two spars, with stripes and a round crest. */
const sail = (p: Pen, y: number, x0: number, x1: number, z0: number, z1: number, c: Ramp, v: number, crest = true) => {
  const [mx, mz] = [(x1 - x0) / 2, (z1 - z0) / 2];
  p.cloth(y, x0, x1, z0, z1, (u, q) => {
    const d = hypot(u - mx, q - mz);
    if (crest && d < mx * 0.5) return d < mx * 0.24 ? R.stone[4] : c[2];
    return q % 6 === 0 ? R.stone[3] : (v & 1 && (u >> 2) % 3 === 0 ? c[3] ?? c[2] : u < 2 ? R.stone[3] : R.stone[4]);
  });
  p.box(x0 - 1, y - 1, z1, x1 + 1, y + 1, z1 + 1, R.bark, 2);
};
/** Rows of windows on a cabin. */
const cabin = (p: Pen, x0: number, y0: number, x1: number, y1: number, z: number, h: number, c: Ramp = R.plaster) => p.box(x0, y0, z, x1, y1, z + h, c, 3, (q, i, e) => (q !== "top" && (e - z) % 7 > 2 && (e - z) % 7 < 6 && i % 4 > 0 ? (hash(i >> 2, e - z > 6 ? 1 : 0, 3) > 0.7 ? PAPER_LIT[1] : R.water[2]) : 0));
const drums = (p: Pen, n: number, x: number, y: number, z: number) => { for (let i = 0; i < n; i++) p.turn(x + i * 5, y, z, z + 6, () => 2.2, [R.lacquer, R.wood, R.water][i % 3], 2.4); };
const box = (p: Pen, x: number, y: number, z: number, l: number, d: number, h: number, c: Ramp) => p.box(x, y, z, x + l, y + d, z + h, c, 2, (q, i) => (q !== "top" && i % 3 === 0 ? c[1] : 0));
const CRATES: Ramp[] = [R.lacquer, R.water, R.lamp, R.foliage, R.tile, R.wood];

export const tideOf = (_w: World): Family => ({
  // Quays

  ferry: on("ferry pier", [3, 3], 64, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, 26);
    house(p, w, v, 4, 3, 28, 17, 6, 14, f, "odo", 9);
    board(p, ["..www..", ".wwwww.", "...n...", "nnnnnnn", ".nnnnn."], INK, 16, 18, 21);
    for (const x of [33, 40]) p.box(x, 8, 6, x + 4, 16, 9, WOOD[w], 2);
    folk(p, w, v, 36, 20, 6, f, true);
    folk(p, w, v + 1, 43, 21, 6, f);
    // The gangway to the boat.
    deck(p, w, 18, 26, 28, D - 1, 5);
    for (const [x, y] of [[2, 24], [W - 3, 24], [18, D - 3], [27, D - 3]]) p.post(x, y, 0, 13, R.bark, 1);
    p.line([18, D - 3, 12], [2, 24, 12], R.wood[3], 3);
    p.line([27, D - 3, 12], [W - 3, 24, 12], R.wood[3], 3);
    p.post(W - 4, 4, 6, 18, R.bark, 2);
    light(p, w, W - 4, 4, 18, v);
  }),
  marina: on("marina", [4, 3], 58, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, 14);
    house(p, w, v + 2, 3, 2, 21, 12, 6, 12, f, "ow", 7);
    for (const x of [28, 46]) garland(p, [x, 3, 20], [x + 14, 3, 20], 4, w, v);
    for (const x of [27, 43, 60]) p.post(x, 3, 6, 21, WOOD[w], 2);
    for (const [i, x] of [2, 22, 42].entries()) {
      const c = hue(w, v + i);
      const q = (f + i) % 4 < 2 ? 0 : 1;
      const long = p.moved(0, 0);
      // Small boats lie with the bow to the quay.
      long.box(x + 2, 18, q, x + 12, 42, q + 4, c, 2);
      long.box(x + 4, 43, q, x + 10, 45, q + 3, c, 2);
      long.box(x + 3, 19, q + 3, x + 11, 41, q + 4, R.wood, 3);
      long.box(x + 4, 27, q + 4, x + 10, 34, q + 9, R.plaster, 3, (e, a) => (e !== "top" && a % 3 ? R.water[3] : 0));
      p.post(x + 7, 24, q + 4, q + 30, R.plaster, 3);
      for (let j = 0; j < 20; j++) for (let y = 0; y < j * 0.6; y++) p.dot(x + 7, 25 + y, q + 28 - j, (y + j) % 7 === 0 ? c[2] : R.stone[4]);
      deck(p, w, x + 14, 14, x + 19, D - 2, 5);
    }
  }),
  shipyard: on("shipyard", [4, 3], 78, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, D, 6);
    house(p, w, v + 1, 3, 2, 26, 14, 6, 13, f, "bh", 8);
    // A hull on the slip, still half of ribs.
    for (const x of [14, 28, 42]) p.box(x, 22, 6, x + 4, 40, 10, R.bark, 1);
    boat(p, 6, 58, 31, 9, 10, 8, R.wood);
    for (let x = 34; x < 55; x += 5) for (const y of [24, 38]) p.box(x, y, 16, x + 1, y + 1, 25, R.wood, 3);
    p.box(32, 30, 18, 57, 32, 19, R.wood, 3);
    // Gantry.
    for (const x of [10, 48]) { p.post(x, 18, 6, 50, WOOD[w], 2); p.post(x, 44, 6, 50, WOOD[w], 2); p.box(x - 1, 17, 48, x + 1, 45, 51, hue(w, v), 2); }
    p.box(8, 30, 51, 52, 33, 54, hue(w, v), 2);
    const x = [20, 26, 32, 26][f];
    p.line([x, 32, 51], [x, 32, 34], R.bark[0]);
    box(p, x - 3, 30, 29, 8, 4, 4, R.wood);
    folk(p, w, v, 58, 44, 6, f, true);
    for (let i = 0; i < 4; i++) p.box(34, 4 + i * 2, 6 + i, 60, 6 + i * 2, 8 + i, R.wood, 3);
  }),
  rescue: on("lifeguard post", [2, 2], 60, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, D, 5);
    for (const [x, y] of [[7, 7], [21, 7], [7, 21], [21, 21]]) p.post(x, y, 5, 22, R.plaster, 3);
    p.box(5, 5, 21, 24, 24, 23, R.plaster, 3);
    p.box(7, 7, 23, 22, 21, 33, R.lacquer, 2, (q, i, e) => (q !== "top" && e > 26 && e < 31 && i % 5 ? R.water[4] : 0));
    p.hipped(4, 25, 4, 25, 33, 7, w === 1 ? "red" : "copper", 1, 3);
    for (let i = 0; i < 9; i++) p.box(24, 14, 5 + i * 2, 26, 18, 6 + i * 2, R.wood, 3);
    p.post(27, 27, 5, 34, R.plaster, 3);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) p.dot(27 + i, 27, 33 - j + round(sin(i * 0.6 + f * 1.6)), (i > 3 && i < 6) || (j > 1 && j < 4) ? WHITE : R.lacquer[2]);
    p.turn(5, 27, 5, 7, () => 3.4, [R.lacquer[2], WHITE], 1);
  }),
  // Ships at anchor

  trader: on("trading ship", [4, 2], 92, (p, w, v, f) => {
    const z = f === 1 || f === 2 ? 1 : 0;
    const c = hue(w, v);
    boat(p, 0, 64, 16, 12, z, 11, c);
    foam(p, 1, 63, 16, 12, f);
    cabin(p, 4, 8, 17, 24, z + 9, 10, WOOD[w]);
    p.gable(2, 19, 6, 26, z + 19, 6, w === 1 ? "tile" : w === 2 ? "moss" : w === 3 ? "copper" : "copper");
    for (let i = 0; i < 5; i++) box(p, 46 + (i % 2) * 6, 9 + (i >> 1) * 6, z + 9 + (i > 3 ? 5 : 0), 5, 5, 5, CRATES[(i + v) % 6]);
    p.post(31, 16, z + 8, z + 74, WOOD[w], 2);
    p.line([31, 16, z + 73], [60, 16, z + 14], R.stone[3]); p.line([31, 16, z + 73], [6, 16, z + 26], R.stone[3]);
    sail(p, 19, 21, 43, z + 30, z + 68, c, v);
    folk(p, w, v, 39, 22, z + 9, f);
    light(p, w, 3, 24, z + 22, v);
  }),
  yakata: on("roofed pleasure boat", [3, 1], 46, (p, w, v, f) => {
    const z = f === 1 || f === 2 ? 1 : 0;
    boat(p, 0, 48, 8, 7, z, 5, R.wood);
    foam(p, 1, 47, 8, 7, f);
    p.box(8, 3, z + 4, 40, 13, z + 13, R.wood, 3, (q, i, e) => (q !== "top" && e - z > 5 && e - z < 12 ? (i % 6 === 0 ? R.bark[1] : PAPER_LIT[1 + (i % 2)]) : 0));
    p.gable(5, 43, 1, 15, z + 13, 5, w === 1 ? "tile" : w === 2 ? "moss" : "copper");
    for (let i = 0; i < 6; i++) orb(p, 8 + i * 6, 15, z + 8, 1.7, w === 1 ? [FIRE[1], R.lacquer[2], R.lacquer[3]] : hue(w, v + i), 2.2);
  }),
  liner: on("cruise ship", [5, 2], 86, (p, w, v, f) => {
    const c = hue(w, v);
    boat(p, 0, 80, 16, 13, 0, 14, c);
    foam(p, 1, 79, 16, 13, f);
    let z = 12;
    for (const [x0, x1, y] of [[9, 70, 6], [13, 64, 7], [17, 56, 8], [44, 56, 9]]) {
      cabin(p, x0, y, x1, 32 - y, z, 8);
      p.box(x0 - 1, y - 1, z + 8, x1 + 1, 33 - y, z + 9, R.plaster, 3);
      z += 9;
    }
    p.box(20, 11, 39, 34, 21, 41, R.water, 4, (q, i) => (q === "top" && (i + f) % 6 === 0 ? WHITE : 0));
    for (const x of [22, 36]) p.box(x, 12, 39, x + 6, 20, 52, c, 2, (q, _i, e) => (q !== "top" && e > 47 ? R.bark[0] : 0));
    p.post(50, 16, 48, 62, R.plaster, 3);
    garland(p, [50, 16, 61], [77, 16, 17], 3, w, v, true);
    garland(p, [50, 16, 61], [3, 16, 17], 4, w, v, true);
  }),
  // What floats

  teahouse: on("floating tea house", [3, 3], 66, (p, w, v, f, W, D) => {
    raft(p, w, 2, 2, W - 2, D - 2);
    house(p, w, v, 9, 7, W - 10, 29, 4, 14, f, "odo", 11);
    for (const [x, y] of [[8, 37], [20, 39]]) { p.turn(x, y, 4, 8, () => 3.2, WOOD[w], 2.6); p.dot(x, y, 9, WHITE); }
    canopy(p, w, v + 1, 28, 32, 43, 43, 4, 17);
    folk(p, w, v, 15, 42, 4, f, true);
    for (const [x, y] of [[4, 4], [W - 5, 4], [4, D - 5], [W - 5, D - 5]]) { p.post(x, y, 4, 13, R.bark, 2); light(p, w, x, y, 13, v); }
  }),
  market: on("floating market", [4, 3], 46, (p, w, v, f, W) => {
    raft(p, w, 2, 2, W - 2, 14);
    canopy(p, w, v, 5, 3, 25, 13, 4, 17);
    canopy(p, w, v + 1, 34, 3, 56, 13, 4, 17);
    for (let i = 0; i < 4; i++) box(p, 7 + i * 4, 9, 4, 3, 3, 4, CRATES[(i + v) % 6]);
    // Boats full of fruit, fish and flowers.
    for (const [i, [x, y]] of [[1, 22], [31, 24], [12, 38], [38, 40]].entries()) {
      const z = (f + i) % 4 < 2 ? 0 : 1;
      boat(p, x, x + 27, y, 5, z, 4, hue(w, v + i));
      const fill: Ramp = [R.lamp, R.lacquer, R.foliage, R.sakura][(i + v) % 4];
      for (let q = 0; q < 6; q++) orb(p, x + 6 + q * 2.4, y - 2 + (q % 2) * 3, z + 3, 1.7, fill, 2.4);
      folk(p, w, i + v, x + 22, y + 1, z + 2, f, i % 2 > 0);
    }
  }),
  oysters: on("oyster rafts", [3, 2], 22, (p, w, v, f, W, D) => {
    for (const [x0, y0] of [[1, 1], [25, 1], [1, 17], [25, 17]]) {
      for (let i = 0; i < 4; i++) p.box(x0, y0 + 1 + i * 4, 1, x0 + 21, y0 + 2 + i * 4, 3, R.wood, 3);
      for (let i = 0; i < 5; i++) p.box(x0 + 1 + i * 4.6, y0, 2, x0 + 2 + i * 4.6, y0 + 14, 4, R.wood, 2);
      for (let i = 0; i < 9; i++) p.dot(x0 + 2 + hash(i, x0, v) * 18, y0 + 2 + hash(i, y0, v + 1) * 11, 4, [R.plaster[4], R.stone[3], R.foliage[2]][i % 3]);
    }
    folk(p, w, v, 23, 16, 3, f, true);
    for (const [x, y] of [[0, 0], [W - 1, 0], [0, D - 1], [W - 1, D - 1]]) orb(p, x, y, (f >> 1) & 1, 1.8, R.lamp, 2.2);
  }),
  nets: on("round fish farm", [3, 3], 34, (p, w, v, f, W, D) => {
    for (const [x, y] of [[13, 13], [35, 13], [13, 35], [35, 35]]) {
      p.turn(x, y, 0, 1, () => 9, [R.water[1], R.water[1], R.water[2]], 1);
      for (let g = 0; g < PI * 2; g += 0.08) for (const r of [9.5, 10.5]) p.dot(x + cos(g) * r, y + sin(g) * r, 1 + ((f + (x >> 4)) % 4 < 2 ? 0 : 1), r > 10 ? R.lamp[1] : WHITE);
      for (let i = 0; i < 4; i++) { const g = i * 1.6 + f * 0.4 + v; p.dot(x + cos(g) * 5, y + sin(g) * 5, 1, WHITE); p.dot(x + cos(g - 0.2) * 5, y + sin(g - 0.2) * 5, 1, R.lamp[2]); }
      // One of them jumps.
      if ((x + y + v) % 3 === f % 3) for (let i = 0; i < 4; i++) p.dot(x + i - 2, y, 6 + (i === 1 || i === 2 ? 1 : 0), i ? R.lamp[1] : WHITE);
    }
    p.box(22, 2, 2, 26, D - 2, 4, WOOD[w], 2);
    p.box(2, 22, 2, W - 2, 26, 4, WOOD[w], 2);
    p.box(20, 20, 4, 28, 28, 14, hue(w, v), 3, (q, i) => (q !== "top" && i % 4 === 1 ? R.water[2] : 0));
    p.box(19, 19, 14, 29, 29, 16, R.plaster, 3);
  }),
  divers: on("pearl divers' raft", [2, 2], 40, (p, w, v, f) => {
    raft(p, w, 4, 4, 28, 24);
    canopy(p, w, v, 5, 5, 18, 15, 4, 18);
    p.turn(22, 9, 4, 9, () => 3.6, WOOD[w], 2.6, (t) => (t > 0.8 ? WHITE : 0));
    for (let i = 0; i < 4; i++) p.dot(20 + i * 1.4, 9 + (i % 2), 10, i % 2 ? R.sakura[4] : WHITE);
    folk(p, w, v, 22, 20, 4, f, true);
    // A head and a tub in the water, and rings around them.
    const up = f % 2;
    p.turn(8, 29, 0, 3 + up, () => 2, [R.bark[0], R.sand[2], R.sand[3]], 2);
    p.turn(16, 30, 0, 3, () => 2.6, R.wood, 2.6);
    for (let g = 0; g < 6.2; g += 0.5) p.dot(8 + cos(g) * (4 + up), 29 + sin(g) * (4 + up), 0, WHITE);
  }),
  ukai: on("cormorant boat", [2, 1], 34, (p, w, v, f) => {
    boat(p, 0, 32, 8, 6, 0, 5, R.bark);
    foam(p, 1, 31, 8, 6, f);
    folk(p, w, v, 10, 8, 3, f, true);
    // Fire in an iron basket lures the fish.
    p.line([24, 8, 5], [31, 8, 19], R.bark[1]);
    p.box(29, 6, 11, 33, 10, 14, R.tile, 1);
    for (let i = 0; i < 12; i++) p.dot(29.5 + hash(i, f, 2) * 3, 8, 14 + hash(i, f, 3) * 7, FIRE[i % 2]);
    for (const [i, x] of [15, 20, 25].entries()) {
      const y = 15 + ((i + f) % 2);
      p.box(x, y, 0, x + 3, y + 2, 2, R.tile, 1); p.dot(x + 3, y + 1, 4, R.tile[1]); p.dot(x + 4, y + 1, 4, GOLD);
      p.line([13, 9, 9], [x + 2, y, 3], R.stone[3]);
    }
  }),
  paddle: on("paddle boats", [3, 2], 40, (p, w, v, f, W) => {
    raft(p, w, 1, 1, W - 1, 9);
    canopy(p, w, v, 2, 1, 14, 8, 4, 16);
    for (const [i, x] of [2, 18, 34].entries()) {
      const c: Ramp = i === (v & 1) ? R.plaster : hue(w, v + i);
      const [y, z] = [19 + i * 2, (f + i) % 4 < 2 ? 0 : 1];
      p.turn(x + 6, y, z, z + 5, (t) => 5.4 - abs(t - 0.4) * 2, c, 3);
      p.box(x + 3, y - 2, z + 5, x + 9, y + 3, z + 6, R.wood, 2);
      // A swan has a long neck, a carp a tail.
      if (i !== 1) { p.post(x + 11, y, z + 3, z + 13, c, 3); orb(p, x + 12, y, z + 12, 2, c, 3); p.dot(x + 14, y, z + 13, FIRE[1]); }
      else { p.box(x - 1, y - 1, z + 3, x + 1, y + 2, z + 9, c, 2); p.dot(x + 11, y + 1, z + 4, R.bark[0]); }
      if (i === 1) folk(p, w, i + v, x + 6, y + 1, z + 4, f);
    }
  }),
  lotus: on("lotus water garden", [3, 3], 30, (p, w, v, f, W, D) => {
    const c: Ramp = [R.sakura, R.plaster, R.lamp, R.lacquer][v % 4];
    for (let i = 0; i < 46; i++) {
      const [x, y] = [3 + hash(i, 1, v) * (W - 6), 3 + hash(i, 2, v) * (D - 6)];
      if (y > 18 && y < 30) continue;
      const r = 2 + hash(i, 3, v) * 2.4;
      p.turn(x, y, 0, 1, () => r, R.foliage, 3 + (i % 2), (_t, q) => (q > 0.1 && q < 0.35 && i % 3 === 0 ? R.foliage[1] : 0));
      if (i % 4 === 0) p.turn(x, y, 1, 5, (t) => 1 + t * 1.6, c, 3, (t) => (t > 0.9 ? GOLD : 0));
    }
    // A boardwalk leads across.
    for (let x = 4; x < W; x += 13) p.post(x, 24, 0, 4, R.bark, 1);
    p.box(1, 21, 4, W - 1, 28, 6, WOOD[w], 2, (q, a) => (q === "top" && a % 4 === 0 ? WOOD[w][1] : 0));
    folk(p, w, v, 26, 26, 6, f, true);
  }),
  jet: on("water fountain", [2, 2], 64, (p, w, v, f) => {
    p.turn(16, 16, 0, 3, () => 7, R.stone, 2.6);
    p.turn(16, 16, 3, 5, () => 5, hue(w, v), 2.6);
    for (let i = 0; i < 150; i++) {
      const [g, t] = [(i % 12) * (PI / 6), ((i * 7 + f * 9) % 36) / 36];
      p.dot(16 + cos(g) * t * 13, 16 + sin(g) * t * 13, 5 + 84 * t * (1 - t), t < 0.5 ? WHITE : R.water[5]);
    }
    for (let i = 0; i < 46; i++) p.dot(16 + (hash(i, f, 1) - 0.5) * 2.6, 16 + (hash(i, f, 2) - 0.5) * 2.6, 5 + i, i > 38 ? R.water[5] : WHITE);
    for (let g = 0; g < 6.2; g += 0.2) p.dot(16 + cos(g) * (12 + (f % 2)), 16 + sin(g) * (12 + (f % 2)), 0, hash(floor(g * 9), f, 4) > 0.4 ? WHITE : R.water[5]);
  }),
  isle: on("island shrine", [3, 3], 70, (p, w, v, f, W, D) => {
    for (let i = 0; i < 16; i++) { const g = (i / 16) * PI * 2; orb(p, W / 2 + cos(g) * 19, D / 2 + sin(g) * 19, 0, 3.4 + hash(i, 1, v) * 2, R.stone, 2.2); }
    p.turn(W / 2, D / 2, 0, 5, (t) => 20 - t * 2, R.foliage, 3);
    house(p, w, v, 16, 14, 34, 27, 5, 12, f, "d", 10);
    plant(p, w, 11, 26, v, 5, f);
    plant(p, w, 38, 22, v + 1, 5, f);
    // A red gate in the water before it.
    for (const x of [16, 32]) p.post(x, D - 3, 0, 24, w === 1 ? R.lacquer : hue(w, v), 2);
    p.box(12, D - 4, 23, 37, D - 2, 26, w === 1 ? R.lacquer : hue(w, v), 2);
    p.box(15, D - 4, 17, 34, D - 2, 19, w === 1 ? R.lacquer : hue(w, v), 2);
    light(p, w, 24, 36, 7, v);
  }),
  turbine: on("sea wind turbine", [2, 2], 130, (p, w, v, f) => {
    p.turn(16, 16, 0, 9, () => 6, R.lamp, 2.4);
    p.turn(16, 16, 9, 88, (t) => 3.2 - t * 1.4, R.plaster, 3);
    p.box(13, 11, 86, 19, 21, 92, R.plaster, 3);
    for (let i = 0; i < 3; i++) {
      const g = (i / 3) * PI * 2 + f * (PI / 6) + v;
      for (let r = 3; r < 36; r++) for (let e = 0; e < 3 - r / 18; e++) p.dot(16 + cos(g) * r - sin(g) * e, 22, 89 + sin(g) * r + cos(g) * e, r > 30 ? R.lacquer[2] : e ? R.stone[3] : WHITE);
    }
    orb(p, 16, 22, 87, 2, hue(w, v), 2.4);
    for (let g = 0; g < 6.2; g += 0.3) p.dot(16 + cos(g) * 8.5, 16 + sin(g) * 8.5, 0, hash(floor(g * 9), f, 4) > 0.5 ? WHITE : R.water[5]);
  }),
  wish: on("floating wish lanterns", [2, 1], 18, (p, w, v, f) => {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [3 + i * 5, 4 + ((i * 7 + v * 3) % 9)];
      const z = (f + i) % 4 < 2 ? 0 : 1;
      p.box(x - 2, y - 2, z, x + 2, y + 2, z + 1, R.wood, 2);
      p.box(x - 1, y - 1, z + 1, x + 2, y + 2, z + 6, w === 1 ? [R.lamp[1], FIRE[1], R.lamp[2]] : hue(w, v + i), 1, (q) => (q !== "top" && i % 2 ? PAPER_LIT[2] : 0));
    }
  }),
  buoy: on("buoy", [1, 1], 30, (p, w, v, f) => {
    const z = f === 1 || f === 2 ? 1 : 0;
    const c: Ramp = v % 2 ? R.foliage : R.lacquer;
    p.turn(0, 0, z, z + 5, (t) => 4.6 - t, c, 2.4);
    p.turn(0, 0, z + 5, z + 14, (t) => 2.6 - t * 1.4, c, 2.4, (t) => (t > 0.4 && t < 0.65 ? WHITE : 0));
    light(p, w, 0, 0, z + 14, v);
    for (let g = 0; g < 6.2; g += 0.5) p.dot(cos(g) * 6, sin(g) * 6, 0, WHITE);
  }),
});

// Boats that sail. Bow and stern look alike, so that they may go both ways.

type Hull = (p: Pen, w: World, v: number, z: number, f: number) => void;
const FLEET: Record<string, [name: string, high: number, paint: Hull]> = {
  skiff: ["fishing skiff", 44, (p, w, v, z) => {
    boat(p, -13, 13, 0, 5, z, 4, hue(w, v));
    p.post(0, 0, z + 3, z + 30, WOOD[w], 2);
    sail(p, 2, -7, 8, z + 10, z + 28, hue(w, v), v, v % 2 === 0);
    folk(p, w, v, -8, 1, z + 2, 0);
  }],
  lantern: ["lantern boat", 36, (p, w, v, z) => {
    boat(p, -18, 18, 0, 6, z, 4, R.wood);
    p.box(-11, -4, z + 3, 11, 4, z + 11, R.wood, 3, (q, i, e) => (q !== "top" && e - z > 4 && e - z < 10 ? ((i + 60) % 5 === 0 ? R.bark[1] : PAPER_LIT[1]) : 0));
    p.gable(-13, 13, -6, 6, z + 11, 4, w === 1 ? "tile" : w === 2 ? "moss" : "copper");
    for (let i = 0; i < 4; i++) orb(p, -9 + i * 6, 6, z + 7, 1.6, w === 1 ? [FIRE[1], R.lacquer[2], R.lacquer[3]] : hue(w, v + i), 2.2);
  }],
  junk: ["cargo sailer", 70, (p, w, v, z, f) => {
    boat(p, -24, 24, 0, 9, z, 8, v % 2 ? R.wood : hue(w, v));
    cabin(p, -19, -5, -10, 5, z + 7, 8, WOOD[w]);
    for (let i = 0; i < 4; i++) box(p, 9 + (i % 2) * 5, -5 + (i >> 1) * 5, z + 7, 4, 4, 4, CRATES[(i + v) % 6]);
    p.post(0, 0, z + 6, z + 56, WOOD[w], 2);
    sail(p, 2, -9, 10, z + 20, z + 52, hue(w, v), v);
    folk(p, w, v, 5, 5, z + 7, f);
  }],
  ferry: ["ferry", 42, (p, w, v, z) => {
    boat(p, -21, 21, 0, 8, z, 6, hue(w, v));
    cabin(p, -14, -5, 14, 5, z + 5, 8);
    p.box(-15, -6, z + 13, 15, 6, z + 14, R.plaster, 3);
    cabin(p, -5, -4, 5, 4, z + 14, 7);
    p.box(-6, -5, z + 21, 6, 5, z + 22, hue(w, v), 2);
    for (const x of [-10, 9]) p.post(x, 0, z + 14, z + 20, hue(w, v), 2);
  }],
  cargo: ["container ship", 52, (p, w, v, z) => {
    boat(p, -28, 28, 0, 9, z, 9, [R.lacquer, R.tile, R.water, R.foliage][v % 4]);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) for (let y = 0; y < 2; y++) if (j === 0 || hash(i, y, v) > 0.3) box(p, -14 + i * 9, -6 + y * 6, z + 8 + j * 6, 8, 5, 5, CRATES[floor(hash(i, y + j * 3, v) * 6)]);
    cabin(p, -23, -5, -16, 5, z + 8, 16);
    p.post(-19, 0, z + 24, z + 31, hue(w, v), 2);
  }],
  yacht: ["yacht", 34, (p, w, v, z) => {
    boat(p, -14, 14, 0, 5, z, 5, R.plaster);
    p.box(-6, -3, z + 4, 6, 3, z + 9, R.plaster, 3, (q, i) => (q !== "top" && (i + 40) % 4 ? R.water[2] : 0));
    p.box(-7, -4, z + 9, 5, 4, z + 10, hue(w, v), 2);
    folk(p, w, v, 9, 1, z + 3, 0);
  }],
};
export const boatsOf = (w: World): Record<string, [string, Make]> =>
  Object.fromEntries(Object.entries(FLEET).map(([id, [name, high, paint]]) => [id, [name, (v, mirror) => draw(`people.boat${w}${id}`, [1, 1], high, mirror, id === "lantern" ? [[0, 6, 10, 18]] : [], (p, f) => {
    const half = id === "cargo" ? 28 : id === "junk" ? 24 : id === "ferry" ? 21 : id === "lantern" ? 18 : 14;
    foam(p, -half, half, 0, half > 20 ? 9 : 6, f * 2);
    paint(p, w, v, f, f);
  }, { frames: 2, fps: 2, room: half2(id) })]]));
const half2 = (id: string) => (id === "cargo" || id === "junk" ? 34 : 26);

/** Fish that leap where the water is full of them. */
export const shoal: Make = (v, mirror) => draw("fx.shoal", [1, 1], 30, mirror, [], (p, f) => {
  const c: Ramp = [R.lamp, R.plaster, GILT, R.lacquer][v % 4];
  for (let q = 0; q < 2; q++) for (let g = 0; g < 6.2; g += 0.24) { const r = 5 + q * 5 + (f % 4); p.dot(cos(g) * r, sin(g) * r, 0, hash(floor(g * 9), f, q) > 0.35 ? WHITE : R.water[5]); }
  // Where one falls back the water splashes up.
  for (let i = 0; i < 26; i++) p.dot((hash(i, f, 1) - 0.5) * 22, (hash(i, f, 2) - 0.5) * 14, hash(i, f, 3) ** 2 * 9, hash(i, 4, 4) > 0.4 ? WHITE : R.water[5]);
  for (let i = 0; i < 3; i++) {
    const t = ((f + i * 2.4) % 6) / 6;
    if (t > 0.86) continue;
    const [x, z, up] = [-9 + t * 18, sin((t / 0.86) * PI) * (13 + i * 3), cos((t / 0.86) * PI)];
    const y = -5 + i * 5;
    for (let k = -5; k <= 5; k++) for (let e = 0; e < (k === -5 ? 6 : k === -4 ? 3 : abs(k) < 3 ? 6 : 4); e++) p.dot(x + k * 0.9, y, z + k * up * 0.8 + e - (k === -5 ? 1 : 0), e === 0 ? WHITE : c[abs(k) > 3 ? 2 : 3] ?? c[2]);
    p.dot(x + 3, y, z + 3 + up * 2.4, R.bark[0]);
  }
}, { frames: 6, fps: 6 });
