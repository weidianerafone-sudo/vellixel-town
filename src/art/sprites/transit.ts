import { PixelCanvas } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import { type Pen, Slant } from "../piece";
import * as a from "./animals";
import { bubbles, dome, kelp, CORAL, GLASS, INK as DARK } from "./depths";
import * as k from "./folk";
import { orb, sparks } from "./glade";
import { BOWS, GILT, puff } from "./heavens";
import { draw, smoke, type Ramp } from "./homes";
import { boat, folk, kind, placard, type Family } from "./leisure";
import * as pp from "./people";
import * as pl from "./plenty";
import * as oc from "./seafolk";
import * as sf from "./skyfolk";
import { block, canopy, drape, GLOW, GOLD, ground, house, hue, light, MANA, pool, ROSE, tower, WHITE, WOOD, type Make, type World } from "./worlds";

/** Ways high above the streets, what runs on them, what drives below, and animals to ride. */

const { sin, cos, PI, hypot, abs, floor, round, max, min, sqrt } = Math;

/** How high the track lies: people and carts pass below it. */
export const LIFT = 27;
const STONE: Record<World, Ramp> = { 1: R.stone, 2: R.bark, 3: R.plaster, 4: [R.tile[0], R.tile[1], R.tile[2], R.tile[3], R.stone[4]] };
const RAIL: Record<World, number> = { 1: R.stone[4], 2: MANA, 3: GOLD, 4: R.water[5] };

/** Deck from a to b along x or y, with its two rails. */
const span = (p: Pen, w: World, axis: "x" | "y", from: number, to: number, mid = 0, z = LIFT) => {
  const [r, half] = [STONE[w], 6];
  const paint = (q: string, i: number, j: number) => {
    const across = axis === "x" ? j : i;
    const along = axis === "x" ? i : j;
    if (q !== "top") return j === z - 1 ? (w === 1 ? R.lacquer[2] : w === 2 ? R.bark[3] : w === 3 ? GOLD : R.water[3]) : (i + 80) % 5 === 0 ? r[1] : 0;
    const e = abs(across + 0.5 - mid);
    return e > 5 ? r[4] ?? WHITE : e > 2 && e < 3.4 ? RAIL[w] : (along + 80) % 4 === 0 ? (w === 1 ? R.wood[1] : r[1]) : 0;
  };
  if (axis === "x") p.box(from, mid - half, z - 4, to, mid + half, z, r, 2, paint);
  else p.box(mid - half, from, z - 4, mid + half, to, z, r, 2, paint);
};
const pillar = (p: Pen, w: World, x = 0, y = 0, z = LIFT) => {
  p.turn(x, y, 0, z - 4, (t) => (w === 1 ? 2.8 : 2.4) + max(0, t - 0.75) * 12 + max(0, 0.15 - t) * 8, STONE[w], 2.3, (t, q) => (w === 2 && hash(floor(q * 4), floor(t * 9), 3) > 0.8 ? R.foliage[3] : w === 4 && floor(t * 20) % 6 === 0 ? R.water[3] : 0));
  if (w === 3) puff(p, 2, x, y, 0, 4.4);
};
/** The two sides of the tile that a bend joins, or null where the track runs straight or forks. 1 back-left, 2 front-right, 4 back-right, 8 front-left. */
const bendOf = (m: number): [number, number, number, number] | null => (m === 5 || m === 6 || m === 9 || m === 10 ? [m & 1 ? -8 : 8, 0, 0, m & 4 ? -8 : 8] : null);
/**
 * A deck that cuts the corner of its tile. Bends in a row, left and right by turns, make one straight slanted line.
 * `z` is its height `t` of the way along, and `paint` gets the length along it, the place across it and how far below the top.
 */
const slanted = (p: Pen, [ax, ay, bx, by]: [number, number, number, number], half: number, thick: number, z: (t: number) => number, paint: (along: number, across: number, down: number) => number) => {
  const long = hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
  // A little longer than the bend, so that no gap is left beside a straight piece.
  const more = 2.6;
  const at = (x: number, y: number): [number, number] => [(x + 0.5 - ax) * ux + (y + 0.5 - ay) * uy, (x + 0.5 - ax) * -uy + (y + 0.5 - ay) * ux];
  p.field(-14, 14, -14, 14, (x, y) => {
    const [t, e] = at(x, y);
    return t < -more || t > long + more || abs(e) > half ? NaN : z(max(0, min(1, t / long)));
  }, thick, (x, y, d) => paint(...at(x, y), d));
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
  for (const t of [-0.35, 0, 0.35]) p.cast(mx + ux * long * t - 4, my + uy * long * t - 4, z(0.5) - thick, mx + ux * long * t + 4, my + uy * long * t + 4, z(0.5));
};
/** A line of dots along a bend, `e` to the side of it. */
const beside = ([ax, ay, bx, by]: [number, number, number, number], each: (at: (e: number) => [number, number], t: number) => void) => {
  const long = hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
  for (let t = -2; t < long + 2; t += 0.5) each((e) => [ax + ux * t - uy * e, ay + uy * t + ux * e], t);
};
/** One tile of it. The variant says which neighbours it joins (1 back-left, 2 front-right, 4 back-right, 8 front-left), and 16 more that it stands on a pillar. */
export const track = (w: World, fast = false): Make => (v) => draw(`rail.${w}`, [1, 1], 48, false, [], (p) => {
  const m = v % 16 || 3;
  if (v > 15 || v === 0) pillar(p, w);
  const [xa, xb, ya, yb] = [m & 1, m & 2, m & 4, m & 8];
  const alongX = xa || xb;
  const alongY = ya || yb;
  const bend = bendOf(m);
  const line = [R.water[3], R.sakura[2], R.lamp[1], R.lamp[1]][w - 1];
  const r = STONE[w];
  if (bend) {
    const far = fast ? 7.6 : 6;
    slanted(p, bend, far, 5, () => LIFT, (t, e, d) => {
      const q = abs(e);
      if (d) return d === 1 && !fast ? (w === 1 ? R.lacquer[2] : w === 2 ? R.bark[3] : w === 3 ? GOLD : R.water[3]) : floor(t + 80) % 5 === 0 ? r[1] : r[2];
      return q > 5 ? r[4] ?? WHITE : q > 2 && q < 3.4 ? RAIL[w] : floor(t + 80) % 4 === 0 ? (w === 1 ? R.wood[1] : r[1]) : r[3];
    });
    if (fast) for (const e of [-7, 7]) beside(bend, (at) => { const [x, y] = at(e); for (let h = -3; h < 4; h++) p.dot(x, y, LIFT + h, h === 0 || h === 1 ? line : R.plaster[3]); });
    if (w === 4) beside(bend, (at, t) => {
      for (let g = 0; g <= PI; g += 0.09) {
        const rib = floor(t) % 6 === 0;
        if (rib || round(g * 100) % 7 === 0) p.dot(...at(cos(g) * 7), LIFT + sin(g) * 17, rib ? R.stone[4] : R.water[g < 1.4 ? 3 : 5]);
      }
    });
    return;
  }
  if (alongY && !(alongX && !(ya && yb))) span(p, w, "y", ya || !alongX ? -8 : -6, yb || !alongX ? 8 : 6);
  if (alongX) span(p, w, "x", xa || !alongY ? -8 : -6, xb || !alongY ? 8 : 6);
  if (alongX && ya && !yb) span(p, w, "y", -8, -4);
  if (alongX && yb && !ya) span(p, w, "y", 4, 8);
  if (fast) {
    // White walls with a line of colour, so that it looks as quick as it is.
    for (let q = -8; q < 8; q++) for (const e of [-7, 7]) for (let h = -3; h < 4; h++) {
      const c = h === 0 || h === 1 ? line : R.plaster[3];
      if (alongX && (e < 0 ? !ya : !yb) && (alongY ? (q >= 0 ? xb : xa) : true)) p.dot(q, e, LIFT + h, c);
      if (alongY && (e < 0 ? !xa : !xb) && (alongX ? (q >= 0 ? yb : ya) : true)) p.dot(e, q, LIFT + h, c);
    }
  }
  if (w === 4) {
    // A tube of glass holds the water out.
    const ribs = (axis: "x" | "y", from: number, to: number) => {
      for (let q = from; q < to; q += 1) for (let g = 0; g <= PI; g += 0.09) {
        if (q % 8 !== 0 && round(g * 100) % 7) continue;
        const [b, h] = [cos(g) * 7, sin(g) * 17];
        const slot = q % 8 === 0 ? R.stone[4] : R.water[g < 1.4 ? 3 : 5];
        if (axis === "x") p.dot(q, b, LIFT + h, slot); else p.dot(b, q, LIFT + h, slot);
      }
    };
    if (alongX) ribs("x", xa || !alongY ? -8 : 0, xb || !alongY ? 8 : 0);
    if (alongY) ribs("y", ya || !alongX ? -8 : 0, yb || !alongX ? 8 : 0);
  }
}, { room: 8 });

/** How high the rails lie on the ground. */
export const LOW = 2;
const BALLAST: Record<World, Ramp> = { 1: R.stone, 2: R.earth, 3: R.plaster, 4: R.sand };
/** Rails on the ground. The variant says which neighbours it joins, and 16 more that a road crosses here. */
export const groundTrack = (w: World): Make => (v) => draw(`rail.${w}.ground`, [1, 1], 20, false, [], (p) => {
  const m = v % 16 || 3;
  const road = v > 15;
  const r = BALLAST[w];
  const look = (t: number, e: number, d: number): number => {
    const q = abs(e);
    if (q > 2 && q < 3.3) return d ? 0 : R.stone[4];
    if (road) return !d && q < 5.4 ? (q < 2 ? R.stone[2] : R.stone[1]) : 0;
    if (q < 5 && floor(t + 80) % 4 < 2) return w === 3 ? GOLD : w === 4 ? R.water[2] : R.wood[1];
    return r[q > 5.6 ? 1 : 1 + floor(hash(floor(t * 2) + 40, floor(e * 2) + 40, w) * 2.4)] ?? r[1];
  };
  const bend = bendOf(m);
  if (bend) return slanted(p, bend, 6.4, 1, () => LOW, look);
  const lay = (axis: "x" | "y", from: number, to: number) => {
    const at = (x: number, y: number): [number, number] => (axis === "x" ? [x + 0.5, y + 0.5] : [y + 0.5, x + 0.5]);
    if (axis === "x") p.field(from, to, -7, 7, (_x, y) => (abs(y + 0.5) > 6.4 ? NaN : LOW), 1, (x, y, d) => look(...at(x, y), d));
    else p.field(-7, 7, from, to, (x) => (abs(x + 0.5) > 6.4 ? NaN : LOW), 1, (x, y, d) => look(...at(x, y), d));
  };
  const [x, y] = [m & 3, m & 12];
  if (y) lay("y", m & 4 ? -8 : x ? 0 : -8, m & 8 ? 8 : x ? 0 : 8);
  if (x) lay("x", m & 1 ? -8 : y ? 0 : -8, m & 2 ? 8 : y ? 0 : 8);
}, { room: 6 });

/** Height of the rails in the middle of a tile: on pillars, and on the three steps up to the track over the roofs. */
export const STEPS = [LIFT, 33, 46, 60] as const;
/** Height where two tiles of these steps meet. */
export const stepBetween = (a: number, b: number) => (a === b ? STEPS[a] : [LIFT, 39, 53][min(a, b)]);

/** A track that floats over the houses. The variant is 1 plus the step times 256 plus, for each of its four sides, 1 for down, 2 for level and 3 for up. Variant 0 is its picture. */
export const over = (w: World): Make => (v) => draw(`rail.${w}.span`, [1, 1], v ? 82 : 48, false, [], (p) => {
  const step = v ? floor((v - 1) / 256) + 1 : 0;
  const sides = v ? [0, 1, 2, 3].map((i) => floor((v - 1) / 4 ** i) % 4) : [2, 2, 0, 0];
  if (!sides.some(Boolean)) sides[0] = sides[1] = 2;
  const z = STEPS[step];
  const [r, half] = [STONE[w], 6];
  const edge = sides.map((q) => (q === 0 || q === 2 ? z : q === 1 ? stepBetween(step - 1, step) : stepBetween(step, step + 1)));
  const alongX = sides[0] || sides[1];
  const alongY = sides[2] || sides[3];
  const rise = (x: number, y: number) => z + (edge[0] - z) * max(0, -(x + 0.5) / 8) + (edge[1] - z) * max(0, (x + 0.5) / 8) + (edge[2] - z) * max(0, -(y + 0.5) / 8) + (edge[3] - z) * max(0, (y + 0.5) / 8);
  const deck = (axis: "x" | "y", from: number, to: number) => {
    const paint = (x: number, y: number, d: number) => {
      const [across, along] = axis === "x" ? [y, x] : [x, y];
      const e = abs(across + 0.5);
      if (!d) return e > 5 ? r[4] ?? WHITE : e > 2 && e < 3.4 ? RAIL[w] : (along + 80) % 4 === 0 ? (w === 1 ? R.wood[1] : r[1]) : r[2];
      if (d < 4) return d === 1 ? r[3] : r[1];
      // Lamps under the deck, in place of pillars.
      const q = (along + 80) % 8;
      return d < 6 ? (w === 1 ? R.lacquer[d - 3] : w === 2 ? R.bark[2] : w === 3 ? GOLD : R.water[2]) : q === 3 || q === 4 ? (d < 8 ? GLOW[w] : 0) : 0;
    };
    const lift = (x: number, y: number) => rise(axis === "x" ? x : max(-6, min(5, x)) * (alongX ? 1 : 0), axis === "y" ? y : max(-6, min(5, y)) * (alongY ? 1 : 0));
    if (axis === "x") p.field(from, to, -half, half, lift, 8, paint);
    else p.field(-half, half, from, to, lift, 8, paint);
  };
  const bend = bendOf(sides.reduce((c, q, i) => c + (q ? 1 << i : 0), 0));
  if (bend) {
    const [from, to] = [edge[bend[0] < 0 ? 0 : 1], edge[bend[3] < 0 ? 2 : 3]];
    return slanted(p, bend, half, 6, (t) => (t < 0.5 ? from + (z - from) * t * 2 : z + (to - z) * (t * 2 - 1)), (t, e, d) => {
      const q = abs(e);
      if (!d) return q > 5 ? r[4] ?? WHITE : q > 2 && q < 3.4 ? RAIL[w] : floor(t + 80) % 4 === 0 ? (w === 1 ? R.wood[1] : r[1]) : r[2];
      return d < 4 ? (d === 1 ? r[3] : r[1]) : w === 1 ? R.lacquer[d - 3] : w === 2 ? R.bark[2] : w === 3 ? GOLD : R.water[2];
    });
  }
  if (alongY) deck("y", sides[2] ? -8 : -6, sides[3] ? 8 : 6);
  if (alongX) deck("x", sides[0] ? -8 : -6, sides[1] ? 8 : 6);
}, { room: 8 });

/** A tunnel, as it shows on the ground while somebody works on it. The variant says which neighbours it joins. */
export const tube = (w: World): Make => (v) => draw(`rail.${w}.tube`, [1, 1], 20, false, [], (p) => {
  const m = v % 16 || 3;
  p.box(-8, -8, 0, 8, 8, 1, [R.bark[0], R.bark[0], R.bark[0]], 1, (q, x, y) => {
    if (q !== "top") return 0;
    const [i, j] = [x + 0.5, y + 0.5];
    const inX = abs(j) < 6 && ((m & 1 && i < 6) || (m & 2 && i > -6) || abs(i) < 6);
    const inY = abs(i) < 6 && ((m & 4 && j < 6) || (m & 8 && j > -6) || abs(j) < 6);
    if (!inX && !inY) return R.bark[0];
    const wall = (inX && abs(j) > 5 && !(inY && ((m & 4 && j < 0) || (m & 8 && j > 0)))) || (inY && abs(i) > 5 && !(inX && ((m & 1 && i < 0) || (m & 2 && i > 0))));
    if (wall) return RAIL[w];
    const rail = (m & 3 && abs(abs(j) - 2.5) < 0.6) || (m & 12 && abs(abs(i) - 2.5) < 0.6);
    return rail ? GOLD : ((m & 3 ? x : y) + 80) % 4 === 0 ? R.wood[2] : R.tile[0];
  });
}, { room: 4 });

type Livery = [Ramp, number, Ramp, number];
const LIVERY: Record<World, Livery[][]> = {
  1: [[[R.bark, 1, R.lacquer, 2], [R.bark, 1, R.foliage, 2]], [[R.plaster, 3, R.lacquer, 2], [R.plaster, 3, R.water, 2]], [[R.stone, 4, R.foliage, 3], [R.stone, 4, R.lamp, 1]], [[R.plaster, 3, R.water, 1], [R.plaster, 3, R.foliage, 2]]],
  2: [[[R.bark, 2, R.lamp, 1], [R.bark, 2, R.sakura, 2]], [[R.foliage, 2, R.lamp, 1], [R.maple, 2, R.lamp, 1]], [[R.tile, 2, R.sakura, 4], [R.tile, 1, R.water, 4]], [[R.tile, 1, GILT, 2], [R.lacquer, 1, GILT, 2]]],
  3: [[[R.plaster, 3, R.sakura, 4], [R.plaster, 3, R.water, 4]], [[GILT, 2, R.plaster, 3], [R.sakura, 4, R.plaster, 3]], [[R.water, 4, R.plaster, 3], [R.tile, 3, R.plaster, 3]], [[R.tile, 2, GILT, 2], [R.plaster, 3, GILT, 2]]],
  4: [[[GILT, 1, R.water, 4], [R.lacquer, 2, R.water, 4]], [[R.water, 2, R.plaster, 3], [CORAL, 2, R.plaster, 3]], [[R.stone, 3, R.lamp, 1], [R.tile, 2, R.lamp, 1]], [[R.tile, 1, R.water, 5], [R.foliage, 2, R.water, 5]]],
};
/**
 * One car of a train. Its variant is the colour times three plus the part: 0 between others, 1 with its nose to the front, 2 with its nose to the back.
 * Types: 0 an old local train, 1 metro, 2 commuter, 3 express with a long nose.
 * From 6 on it runs aslant: to the right on screen, and from 12 on straight down.
 */
export const car = (w: World, type: 0 | 1 | 2 | 3): Make => (v, flip) => draw(`people.sky${w}${type}`, [1, 1], 60, v < 6 && flip, [[0, 6, 10, 22]], (pen, f) => {
  const p = v < 6 ? pen : new Slant(pen, v < 12);
  const mirror = v < 6 && flip;
  const part = v % 3;
  const [body, s, band, t] = LIVERY[w][type][floor(v / 3) % 2];
  const z = w === 1 ? 2 : 3;
  if (w === 1) for (const x of [-10, 8]) p.box(x, -5, 0, x + 4, 5, 3, R.bark, 0);
  else p.box(-13, -3, 0, 13, 3, 2, [GLOW[w], GLOW[w], GLOW[w]], 1);
  if (type === 3 && part) {
    // A long nose that comes down to the track.
    const n = part === 1 ? 1 : -1;
    p.cast(-15, -5, z, 15, 5, z + 12);
    p.field(-15, 16, -5, 5, (x, y) => {
      const e = ((x + 0.5) * n + 15) / 31;
      const h = e < 0.35 ? 13 : 13 * (1 - ((e - 0.35) / 0.65) ** 1.7) + 3;
      const wide = e < 0.6 ? 5 : 5 * sqrt(max(0, 1 - ((e - 0.6) / 0.42) ** 2));
      return abs(y + 0.5) > wide ? NaN : z + h - (abs(y + 0.5) > wide - 1 ? 1 : 0);
    }, 14, (x, _y, d) => {
      const e = ((x + 0.5) * n + 15) / 31;
      const h = e < 0.35 ? 13 : 13 * (1 - ((e - 0.35) / 0.65) ** 1.7) + 3;
      const at = h - d;
      if (at < 0) return 0;
      if (e > 0.4 && e < 0.6 && d < 3) return R.water[d ? 1 : 2];
      if (e < 0.4 && at > 7 && at < 11 && d) return (x + 60) % 4 ? R.water[1] : body[min(4, s)] ?? WHITE;
      if (at > 3 && at < 6 && d) return band[t];
      if (e > 0.93) return GOLD;
      return d ? body[max(0, s - (at < 3 ? 1 : 0))] : body[min(body.length - 1, s + 1)];
    });
    return;
  }
  const windows = (q: string, i: number, j: number) => {
    if (q === "top") return 0;
    const end = (q === "left") === mirror;
    if (j > z + 7 && j < z + 12) return end && !part ? R.bark[0] : (i + 60) % (type === 1 ? 7 : 5) > 1 ? (type === 0 ? PAPER_LIT[2] : R.water[(i + 60) % 11 < 3 ? 4 : 1]) : 0;
    if (j > z + 3 && j < z + 6) return end && part === 1 && (abs(i) === 3 || abs(i + 1) === 3) ? GOLD : (q === "left") !== mirror || end ? band[t] : band[max(0, t - 1)];
    return !end && (i + 60) % 15 === 0 && j < z + 13 ? band[max(0, t - 1)] : 0;
  };
  if (type === 0 && part) {
    // Engine and its tender.
    const n = part === 1 ? 1 : -1;
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: Ramp, q: number, paint?: Parameters<Pen["box"]>[8]) => p.box(min(x0 * n, x1 * n), y0, z0, max(x0 * n, x1 * n), y1, z1, r, q, paint);
    const cab = () => { box(-14, -5, z, -3, 5, z + 12, band, t, windows); box(-15, -6, z + 12, -2, 6, z + 14, body, s); };
    const boiler = () => {
      box(-3, -4, z, 14, 4, z + 10, body, s, (q, i, j) => (q !== "top" && (i + 60) % 6 === 0 ? GOLD : j === z + 2 ? band[t] : 0));
      p.turn(9 * n, 0, z + 10, z + 17, (e) => 1.6 + e * 1.2, body, s);
      smoke(p, 9 * n, 0, z + 18, f, w === 1);
      orb(p, 3 * n, 0, z + 9, 2, GILT, 2.4);
    };
    if (n > 0) { cab(); boiler(); } else { boiler(); cab(); }
    return;
  }
  p.box(-15, -5, z, 15, 5, z + 14, body, s, windows);
  if (w === 2 && type < 3) for (const x of [-9, 0, 9]) orb(p, x, 0, z + 13, 2.6, [hue(2, v)[1], hue(2, v)[2], hue(2, v)[3]], 2.4);
  else if (w === 3) p.box(-15, -5, z + 14, 15, 5, z + 15, R.plaster, 3, (q, i) => (q === "top" ? BOWS[(i + 60) % 6] : 0));
  else p.box(-12, -3, z + 14, 12, 3, z + 16, R.stone, 3);
}, { frames: 4, fps: 5, room: 14 });

const NAMES: Record<World, [string, string, string, string]> = { 1: ["Steam mountain train", "Metro train", "Commuter train", "Bullet train"], 2: ["Coal wisp train", "Root metro", "Rune express", "Dragon express"], 3: ["Cloud train", "Sunbeam metro", "Breeze train", "Star express"], 4: ["Diving train", "Glass tube metro", "Pressure capsule train", "Deep sea express"] };
export const TRAINS = NAMES;
const TRAIN_ART = ["..rrrrrrrr..", ".rwwwrrwwwr.", ".rcccrrcccr.", ".rcccrrcccr.", ".rrrrrrrrrr.", ".ryrrrrrryr.", ".rrrrrrrrrr.", "..kk....kk.."];
export const transitOf = (_w: World): Family => ({
  station: kind("elevated station", [3, 2], 84, (p, w, v, f, W, D) => {
    const top = LIFT + 3;
    for (const [x, y] of [[8, 8], [40, 8]]) pillar(p, w, x, y);
    span(p, w, "x", 0, W, 8);
    // The ticket hall under the platform.
    p.box(2, 13, 0, W - 2, 23, LIFT - 1, STONE[w], 2, (q, i, j) => (q === "top" ? 0 : j < 3 || j > 21 ? STONE[w][1] : i % 8 > 1 ? (j === 12 ? WOOD[w][1] : PAPER_LIT[j > 12 ? 2 : 1]) : 0));
    p.box(0, 14, LIFT - 1, W, 24, top, STONE[w], 3, (q, i, j) => (q === "top" ? (j === 15 ? GOLD : 0) : j === LIFT ? hue(w, v)[2] : (i & 7) === 0 ? STONE[w][2] : 0));
    // A landing, and one even flight of steps along the front.
    const [low, high] = [30.5, 24.5];
    p.box(2, 24, 0, 12, 31, top, STONE[w], 2, (q, i, j) => (q === "top" ? 0 : j === top - 1 ? hue(w, v)[2] : j > 5 && j < 19 && i % 10 > 3 ? PAPER_LIT[1] : 0));
    for (let i = 0; i < 8; i++) {
      const z = round(top * (1 - (i + 1) / 9));
      p.box(12 + i * 4, 24, 0, 16 + i * 4, 31, z, STONE[w], 2, (q, _i, j) => (q === "top" ? STONE[w][4] ?? WHITE : q === "right" && j === z - 1 ? WHITE : j === z - 1 ? STONE[w][3] : 0));
    }
    for (const y of [high, low]) {
      for (const i of [0, 2, 4, 6, 8]) { const z = top * (1 - i / 9); p.line([12 + i * 4, y, z], [12 + i * 4, y, z + 7], WOOD[w][1]); }
      p.line([12, y, top + 7], [44, y, top / 9 + 7], hue(w, v)[2]);
      p.line([12, y, top + 6], [44, y, top / 9 + 6], hue(w, v)[1]);
    }
    for (const x of [2, 11]) p.line([x, low, top], [x, low, top + 7], WOOD[w][1]);
    p.line([2, low, top + 7], [11, low, top + 7], hue(w, v)[2]);
    // Bench, posts, a light roof over the platform and the name board.
    for (const x of [4, W - 5]) p.post(x, 16, top, top + 23, WOOD[w], 2);
    p.box(20, 16, top, 30, 18, top + 4, R.wood, 2);
    folk(p, w, v, 38, 20, top, f, true);
    drape(p, hue(w, v), 1, 10, W - 1, 23, top + 26, w);
    placard(p, w, TRAIN_ART.map((l) => l.replace(/r/g, "b")), 40, 23, top + 12, 15, 10);
    light(p, w, 1, 23, top + 10, v);
  }, true),
  halt: kind("railway station", [3, 2], 66, (p, w, v, f, W, D) => {
    p.box(0, 1, 0, W, 15, LOW, BALLAST[w], 2, (q, i, j) => (q !== "top" ? 0 : abs(j - 7.5) > 2 && abs(j - 7.5) < 3.3 ? R.stone[4] : abs(j - 7.5) < 5 && i % 4 < 2 ? (w === 3 ? GOLD : w === 4 ? R.water[2] : R.wood[1]) : BALLAST[w][1 + floor(hash(i, j, w) * 2.4)] ?? 0));
    p.box(0, 15, 0, W, D - 1, 5, STONE[w], 3, (q, i, j) => (q === "top" ? (j === 16 ? GOLD : (i + j * 3) % 12 === 0 ? STONE[w][2] : 0) : i % 8 === 0 ? STONE[w][1] : 0));
    // Three steps down to the street.
    for (let i = 0; i < 2; i++) p.box(34, D - 4 + i * 2, 0, 44, D - 2 + i * 2, 3 - i * 2, STONE[w], 3);
    p.box(3, 20, 5, 19, 29, 20, WOOD[w], 2, (q, i, j) => (q === "top" ? 0 : j > 8 && j < 17 && (i + 60) % 6 > 1 ? PAPER_LIT[2] : j === 5 ? STONE[w][1] : 0));
    p.box(22, 19, 5, 30, 21, 9, R.wood, 2);
    folk(p, w, v, 33, 20, 5, f, true);
    for (const x of [24, W - 5]) p.post(x, 18, 5, 26, WOOD[w], 2);
    p.gable(0, W - 1, 15, D, 25, 8, (["slate", "moss", "copper", "ink"] as const)[w - 1]);
    placard(p, w, TRAIN_ART.map((l) => l.replace(/r/g, "b")), 11, 30, 24, 15, 10);
    light(p, w, W - 2, D - 3, 5, v);
  }, true),
  hall: kind("ticket hall", [3, 3], 82, (p, w, v, f, W, D, z) => {
    house(p, w, v, 4, 4, W - 5, D - 14, z, 20, f, "wdhdw", 12);
    placard(p, w, TRAIN_ART, W / 2, D - 14, z + 19, 20, 13);
    for (const [i, x] of [12, 26, 38].entries()) folk(p, w, v + i, x, D - 6 + (i % 2) * 2, z, f + i, i === 1);
  }),
  depot: kind("train depot", [4, 3], 74, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 12, 7, z + 24, STONE[w], 2);
    p.box(4, 4, z, 8, D - 8, z + 24, STONE[w], 2);
    for (const y of [15, 31]) {
      p.box(10, y - 4, z, W - 4, y + 4, z + 1, R.bark, 2, (q, i, j) => (q === "top" ? (abs(j - y) === 3 ? RAIL[w] : i % 4 === 0 ? R.wood[2] : R.earth[1]) : 0));
      const [body, s, band, t] = LIVERY[w][(v + y) % 4][0];
      p.box(y > 20 ? 20 : 14, y - 5, z + 2, y > 20 ? 52 : 46, y + 5, z + 15, body, s, (q, i, j) => (q === "top" ? 0 : j > z + 8 && j < z + 12 && i % 5 > 1 ? R.water[4] : j > z + 4 && j < z + 7 ? band[t] : 0));
    }
    for (const x of [W - 14]) p.box(x, D - 10, z, x + 3, D - 7, z + 24, STONE[w], 2);
    p.gable(1, W - 24, 1, D - 4, z + 24, 13, (["slate", "moss", "copper", "ink"] as const)[w - 1]);
  }),
  metro: kind("metro entrance", [2, 2], 56, (p, w, v, f, W, D, z) => {
    // Stairs lead down into the light of the station.
    p.box(3, 3, z, W - 3, D - 3, z + 2, STONE[w], 3);
    p.box(7, 9, z + 2, W - 7, D - 4, z + 3, [R.bark[0], R.bark[0], R.bark[0]], 1, (q, _i, j) => (q === "top" ? (j > D - 8 ? STONE[w][3] : j > D - 11 ? STONE[w][2] : j > D - 14 ? STONE[w][1] : j > D - 17 ? GLOW[w] : R.tile[0]) : 0));
    for (const x of [4, W - 6]) p.box(x, 8, z + 2, x + 2, D - 5, z + 9, STONE[w], 2);
    p.box(4, 5, z + 2, W - 4, 8, z + 20, STONE[w], 2, (q, i, j) => (q !== "top" && j > z + 6 && j < z + 16 && i % 6 > 1 ? PAPER_LIT[1] : 0));
    for (const x of [5, W - 6]) p.post(x, D - 7, z + 2, z + 21, WOOD[w], 2);
    drape(p, hue(w, v), 2, 3, W - 2, D - 5, z + 23, w);
    placard(p, w, TRAIN_ART, W / 2, D - 6, z + 21, 18, 12);
    p.post(W - 3, D - 3, z, z + 26, WOOD[w], 2);
    orb(p, W - 3, D - 3, z + 26, 2.4, [GLOW[w], GLOW[w], WHITE], 1.4);
    folk(p, w, v, 9, D - 1, z, f);
  }),
  tower: kind("signal tower", [1, 1], 66, (p, w, v, f) => {
    tower(p, w, v, 0, 0, 0, 4, 34, f);
    const c = f < 2 ? R.lacquer[2] : R.foliage[4];
    orb(p, 5, 5, 20, 2, [c, c, WHITE], 1.2);
  }),
  shelter: kind("coach shelter", [2, 1], 46, (p, w, v, f) => {
    p.box(2, 3, 0, 30, 5, 24, WOOD[w], 2, (q, i, j) => (q !== "top" && j > 8 && j < 21 && i % 9 > 1 ? (w === 1 ? R.water[5] : hue(w, v)[3]) : 0));
    p.box(5, 6, 4, 20, 9, 6, WOOD[w], 3);
    folk(p, w, v, 12, 8, 0, f);
    p.box(0, 1, 24, 32, 13, 26, hue(w, v), 2);
    p.post(28, 13, 0, 28, WOOD[w], 2);
    p.cloth(14, 24, 33, 26, 34, (u, q) => (u === 0 || u === 8 || q === 0 || q === 7 ? hue(w, v)[1] : (u + q) % 3 ? WHITE : R.bark[0]));
  }, true),
  stand: kind("cab stand", [3, 2], 54, (p, w, v, f, W, D, z) => {
    canopy(p, w, v, 3, 3, 26, 14, z, 26);
    p.box(5, 5, z, 24, 8, z + 4, WOOD[w], 2);
    folk(p, w, v + 1, 15, 11, z, f);
    p.post(W - 6, 5, z, z + 26, WOOD[w], 2);
    p.cloth(6, W - 11, W - 1, z + 18, z + 27, (u, q) => (hypot(u - 4.5, q - 4) > 4.5 ? 0 : hypot(u - 4.5, q - 4) > 3 ? hue(w, v)[2] : WHITE));
    p.box(4, D - 9, z, W - 4, D - 8, z + 1, [GOLD, GOLD, GOLD], 1);
    boatless(p, w, v, 34, 20, z);
  }),
});
/** A litter that waits for a guest. */
const boatless = (p: Pen, w: World, v: number, x: number, y: number, z: number) => {
  p.box(x - 7, y - 4, z + 2, x + 6, y + 4, z + 12, hue(w, v), 2, (q, i, j) => (q !== "top" && j > z + 5 && j < z + 10 && (i + 60) % 5 > 1 ? PAPER_LIT[1] : 0));
  p.box(x - 8, y - 5, z + 12, x + 7, y + 5, z + 14, w === 1 ? R.bark : GILT, 1);
  p.box(x - 13, y - 1, z + 14, x + 12, y, z + 15, WOOD[w], 2);
};

// What drives on the ground

const wheel = (p: Pen, x: number, y: number, r: number, f: number, hub: number = R.stone[4]) => p.cloth(y, round(x - r), round(x + r + 1), 0, r * 2 + 1, (u, q) => {
  const e = hypot(u - r, q - r);
  return e > r + 0.4 ? 0 : e > r - 1 ? R.bark[0] : e < 1 ? hub : abs(sin(Math.atan2(q - r, u - r) * 2 + f * 0.8)) < 0.34 ? R.wood[1] : 0;
});
type Drive = (p: Pen, v: number, f: number, up: number) => void;
type Ride = [name: string, high: number, draw: Drive];
const cab = (p: Pen, c: Ramp, x0: number, x1: number, wide: number, z: number, low: number, high: number, glass: number = R.water[4]) => {
  p.box(x0, -wide, z, x1, wide, z + low, c, 2, (q, _i, j) => (q !== "top" && j === z + 1 ? c[1] : 0));
  if (high) p.box(x0 + 2, -wide + 1, z + low, x1 - 5, wide - 1, z + low + high, c, 2, (q, i, j) => (q !== "top" && j < z + low + high - 1 && (i + 60) % 6 > 0 ? glass : 0));
};
const litter = (p: Pen, c: Ramp, z: number, roof: Ramp) => {
  p.box(-8, -4, z, 7, 4, z + 11, c, 2, (q, i, j) => (q !== "top" && j > z + 3 && j < z + 9 && (i + 60) % 5 > 1 ? PAPER_LIT[2] : 0));
  p.box(-9, -5, z + 11, 8, 5, z + 13, roof, 2);
  p.box(-3, -2, z + 13, 2, 2, z + 15, GILT, 2);
};
const FLEET: Record<World, Record<string, Ride>> = {
  1: {
    oxcart: ["Ox cart", 40, (p, v, f) => {
      wheel(p, -8, -7, 5, f);
      p.box(-17, -6, 6, 2, 6, 9, R.wood, 2);
      for (let i = 0; i < 4; i++) p.turn(-13 + i * 4, (i % 2) * 4 - 2, 9, 15 + (i % 2) * 2, () => 2.6, [R.sand, R.crop, R.lacquer, R.foliage][(i + v) % 4], 2.4);
      wheel(p, -8, 7, 5, f);
      const g = f % 2;
      for (const [x, y] of [[8 + g, -2], [17 - g, -2], [8 - g, 2], [17 + g, 2]]) p.box(x, y, 0, x + 2, y + 2, 6, R.bark, 1);
      p.box(6, -4, 6, 20, 4, 14, v % 2 ? R.wood : R.bark, 2); p.box(19, -3, 9, 25, 3, 16, v % 2 ? R.wood : R.bark, 2);
      for (const y of [-3, 3]) p.line([21, y, 16], [20, y * 1.6, 20], R.plaster[3]);
    }],
    norimono: ["Lord's palanquin", 50, (p, v, f) => {
      p.box(-19, -1, 20, 19, 0, 21, R.bark, 2);
      litter(p, [R.bark, R.lacquer, R.tile, R.foliage][v % 4], 7, GILT);
      for (const [i, x] of [-17, 15].entries()) folk(p, 1, 1, x, 1, 0, f + i, i > 0);
    }],
    bicycle: ["Bicycle", 38, (p, v, f) => {
      wheel(p, -5, 0, 4, f); wheel(p, 6, 0, 4, f);
      const c = [R.lacquer, R.water, R.foliage, R.lamp][v % 4][2];
      p.line([-5, 0, 4], [0, 0, 10], c); p.line([0, 0, 10], [5, 0, 10], c); p.line([5, 0, 10], [6, 0, 4], c); p.line([-5, 0, 4], [1, 0, 4], c); p.line([5, 0, 10], [7, 0, 14], R.stone[3]);
      folk(p, 1, v, -1, 0, 6, f);
    }],
    trike: ["Delivery trike", 40, (p, v, f) => {
      wheel(p, 8, 0, 4, f);
      const c = [R.lacquer, R.foliage, R.water, R.lamp][v % 4];
      p.box(-14, -5, 3, 0, 5, 15, c, 2, (q, i, j) => (q !== "top" && j > 6 && j < 12 && i > -11 && i < -3 ? WHITE : 0));
      wheel(p, -8, 6, 4, f);
      p.line([8, 0, 4], [5, 0, 14], R.stone[3]);
      folk(p, 1, v, 3, 0, 5, f);
    }],
    scooter: ["Motor scooter", 38, (p, v, f) => {
      const c = [R.water, R.lacquer, R.plaster, R.crop][v % 4];
      wheel(p, -6, 0, 3, f); wheel(p, 7, 0, 3, f);
      p.box(-9, -2, 4, 1, 2, 10, c, 2); p.box(1, -2, 3, 6, 2, 5, c, 2); p.box(5, -2, 3, 7, 2, 14, c, 2); p.dot(7, 0, 13, GOLD);
      folk(p, 1, v + 1, -2, 0, 7, f);
    }],
    taxi: ["Taxi", 34, (p, v, f) => {
      const c = [GILT, R.foliage, R.bark, R.plaster][v % 4];
      for (const x of [-8, 8]) wheel(p, x, -5, 3, f);
      cab(p, c, -13, 13, 5, 2, 6, 6);
      p.box(-3, -2, 14, 2, 2, 17, [R.lamp[1], R.lamp[2], WHITE], 1);
      for (const x of [-8, 8]) wheel(p, x, 5, 3, f);
    }],
    decker: ["Double-decker bus", 50, (p, v, f) => {
      const c = [R.lacquer, R.foliage, R.water, R.lamp][v % 4];
      p.box(-17, -6, 3, 17, 6, 27, c, 2, (q, i, j) => (q === "top" ? 0 : (j > 9 && j < 14) || (j > 19 && j < 24) ? ((i + 60) % 6 > 0 ? R.water[4] : 0) : j === 16 ? WHITE : 0));
      p.box(-16, -5, 27, 16, 5, 28, R.plaster, 3);
      for (const x of [-10, 10]) wheel(p, x, 6, 3, f);
    }],
    pod: ["Driverless pod", 34, (p, v, _f, up) => {
      p.box(-9, -4, 1, 9, 4, 3 + up, [MANA, MANA, WHITE], 1);
      p.field(-13, 13, -6, 6, (x, y) => { const e = hypot((x + 0.5) / 13, (y + 0.5) / 6); return e > 1 ? NaN : 5 + up + sqrt(1 - e * e) * 13; }, 7, (x, _y, d) => (d > 4 ? R.plaster[2] : d > 1 ? [R.water, R.sakura, R.foliage, R.tile][v % 4][3] : x > 2 ? R.water[4] : WHITE));
    }],
  },
  2: {
    broom: ["Broom rider", 46, (p, v, f, up) => {
      p.line([-14, 0, 13 + up], [14, 0, 15 + up], R.wood[2]); p.line([-14, 0, 12 + up], [14, 0, 14 + up], R.wood[1]);
      for (let i = 0; i < 26; i++) p.dot(-14 - hash(i, 1, 1) * 8, (hash(i, 2, 1) - 0.5) * 6 * hash(i, 1, 1), 12.5 + up + (hash(i, 3, 1) - 0.5) * 6 * hash(i, 1, 1), R.crop[1 + (i % 3)]);
      folk(p, 2, v + 2, 0, 0, 9 + up, f);
      sparks(p, -20, 0, 4, 6, 12, 5, f, [MANA, ROSE]);
    }],
    beetle: ["Beetle cab", 40, (p, v, f) => {
      const c = [R.water, R.lacquer, R.foliage, R.tile][v % 4];
      for (const y of [-1, 1]) for (const [i, x] of [-8, 0, 8].entries()) p.line([x, y * 5, 7], [x + ((i + f) % 2 ? 2 : -1), y * 10, 0], R.bark[1]);
      p.field(-14, 13, -7, 7, (x, y) => { const e = hypot((x + 0.5) / 13.5, (y + 0.5) / 7); return e > 1 ? NaN : 6 + sqrt(1 - e * e) * 11; }, 5, (x, y, d) => (d > 2 ? c[1] : abs(y) < 1 ? c[0] : hash((x + 60) >> 2, (y + 60) >> 2, v) > 0.7 ? GOLD : x < 0 ? c[3] : c[2]));
      orb(p, 15, 0, 5, 4, R.bark, 2.4); for (const y of [-2, 3]) p.line([17, y, 11], [22, y * 2, 17], R.bark[2]);
      folk(p, 2, v, 0, 0, 14, f);
    }],
    snailbus: ["Snail bus", 48, (p, v, f, up) => {
      p.field(-18, 20, -5, 5, (x, y) => (abs(y + 0.5) > 5 * sqrt(max(0, 1 - ((x - 1) / 19) ** 2)) ? NaN : 4 + sin((x + f * 2) * 0.6)), 4, () => R.sand[3]);
      p.turn(-3, 0, 4, 30, (t) => 13 * sqrt(max(0, 1 - (t * 1.7 - 0.7) ** 2)), [R.lacquer, R.water, R.sakura, R.foliage][v % 4], 2.4, (t, q) => (t > 0.24 && t < 0.42 ? (floor((q + 1) * 6) % 2 ? PAPER_LIT[2] : R.bark[0]) : abs((t * 5 + q * 0.6) % 1) < 0.15 ? WHITE : 0));
      for (const y of [-2, 2]) { p.line([16, y, 6], [19, y * 1.6, 15 + up], R.sand[2]); orb(p, 19, y * 1.6, 14 + up, 1.6, [WHITE, WHITE, R.bark[0]], 1); }
    }],
    disc: ["Rune disc", 44, (p, v, f, up) => {
      const c = [[R.tile[2], MANA, WHITE], [R.sakura[1], ROSE, WHITE], [R.lamp[0], GOLD, WHITE], [R.foliage[2], R.foliage[4], WHITE]][v % 4];
      p.turn(0, 0, 3 + up, 6 + up, (t) => 9 + t * 3, R.stone, 2.4, (_t, q) => (floor((q + 1) * 8 + f) % 3 === 0 ? c[1] : 0));
      for (let i = 0; i < 26; i++) { const g = (i / 26) * PI * 2 + f * 0.3; p.dot(cos(g) * 8, sin(g) * 8, 6 + up, c[i % 3 ? 1 : 2]); }
      folk(p, 2, v + 2, -3, 0, 6 + up, f); folk(p, 2, v, 4, 2, 6 + up, f, true);
    }],
    dragonfly: ["Dragonfly cab", 46, (p, v, f, up) => {
      const c = [R.water, R.lacquer, R.foliage, R.tile][v % 4];
      for (let i = 0; i < 16; i++) p.turn(-20 + i, 0, 15 + up, 18 + up, () => 1.5, c, i % 4 ? 2.4 : 1);
      p.box(-4, -4, 9 + up, 8, 4, 16 + up, R.wood, 2, (q, i, j) => (q !== "top" && j > 11 + up && (i + 60) % 4 > 0 ? PAPER_LIT[2] : 0));
      orb(p, 11, 0, 11 + up, 4, c, 2.4, (t, q) => (q > 0.1 && t > 0.4 ? R.water[5] : 0));
      for (const y of [-1, 1]) for (const x of [-1, 4]) for (let q = 2; q < 17; q++) for (let e = -1.5; e <= 1.5; e += 0.5) p.dot(x + e - q * 0.12, y * q, 18 + up + q * (f % 2 ? 0.5 : 0.1), (q + round(e * 2)) % 4 ? R.water[5] : WHITE);
    }],
    frog: ["Hopping frog cart", 44, (p, v, f) => {
      const h = [0, 5, 7, 3][f];
      wheel(p, -12, -5, 4, f);
      p.box(-18, -5, 5, -4, 5, 15, [R.sakura, R.lamp, R.tile, R.lacquer][v % 4], 2, (q, i, j) => (q !== "top" && j > 9 && (i + 60) % 5 > 1 ? PAPER_LIT[2] : 0));
      wheel(p, -12, 5, 4, f);
      p.line([-4, 0, 7], [6, 0, 6 + h], R.wood[2]);
      orb(p, 8, 0, 1 + h, 7, R.foliage, 2.6); orb(p, 13, 0, 5 + h, 5, R.foliage, 2.8);
      for (const y of [-3, 3]) { orb(p, 14, y, 12 + h, 2, [WHITE, WHITE, WHITE], 1); p.dot(15.5, y + 0.5, 14 + h, R.bark[0]); }
      p.line([15, -3, 8 + h], [17, 3, 8 + h], R.foliage[0]);
    }],
    sleigh: ["Crystal sleigh", 40, (p, v, f, up) => {
      const g = [[R.water[3], R.water[4], R.water[5], WHITE], [R.sakura[2], R.sakura[4], R.sakura[5], WHITE], [R.lamp[0], R.lamp[1], R.lamp[2], WHITE], [R.tile[2], R.tile[3], R.tile[4], WHITE]][v % 4];
      for (const y of [-6, 5]) { p.box(-15, y, 1 + up, 14, y + 1, 2 + up, GILT, 2); p.line([14, y, 1 + up], [18, y, 7 + up], GOLD); }
      p.box(-13, -5, 4 + up, 11, 5, 9 + up, g, 1); p.box(-13, -5, 9 + up, -9, 5, 18 + up, g, 1);
      folk(p, 2, v, -4, 0, 5 + up, f); folk(p, 2, v + 1, 4, 1, 5 + up, f);
      sparks(p, -16, 0, 5, 2, 12, 7, f, [WHITE, MANA]);
    }],
    treant: ["Walking treehouse", 62, (p, v, f) => {
      for (const [i, [x, y]] of [[-8, -5], [8, -5], [-8, 5], [8, 5]].entries()) { const s = (i + f) % 2 ? 2 : -1; p.turn(x + s, y, 0, 12, (t) => 3.4 - t, R.bark, 2.3); }
      p.turn(0, 0, 10, 26, (t) => 9 - t * 2, R.bark, 2.3, (t, q) => (abs(t - 0.5) < 0.2 && abs(q) < 0.24 ? PAPER_LIT[2] : hash(round(q * 9), 1, v) > 0.8 ? R.bark[1] : 0));
      for (const [x, y, z, r] of [[-7, 0, 24, 8], [7, 0, 25, 8], [0, 6, 23, 7], [0, -2, 32, 8]]) orb(p, x, y, z + (f % 2 ? 0 : 1), r, [R.foliage, R.maple, R.sakura, R.grass][v % 4], 2.7);
    }],
  },
  3: {
    cloudbike: ["Cloud scooter", 40, (p, v, f, up) => {
      puff(p, 2, -7, 0, 1 + up, 5); puff(p, 2, 6, 0, 1 + up, 4);
      const c = [R.sakura, R.water, GILT, R.tile][v % 4];
      p.box(-7, -2, 7 + up, 4, 2, 11 + up, c, 2); p.line([5, 0, 9 + up], [8, 0, 18 + up], R.stone[4]);
      folk(p, 3, v, -2, 0, 8 + up, f);
    }],
    balloon: ["Balloon taxi", 66, (p, v, f, up) => {
      p.box(-6, -5, 4 + up, 6, 5, 12 + up, R.wood, 2, (q, i, j) => (q !== "top" && (i + j) % 4 === 0 ? R.wood[1] : 0));
      folk(p, 3, v, 0, 0, 7 + up, f);
      for (const [x, y] of [[-6, 4], [6, 4], [6, -4]]) p.line([x, y, 12 + up], [x * 1.4, y * 1.4, 30 + up], R.wood[3]);
      p.turn(0, 0, 28 + up, 54 + up, (t) => 12 * sqrt(max(0.02, 1 - (t * 1.5 - 0.6) ** 2)), [R.lacquer, R.water, R.sakura, GILT][v % 4], 2.5, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
    }],
    starbus: ["Star bus", 42, (p, v, f, up) => {
      const c = [R.tile, R.sakura, R.water, GILT][v % 4];
      p.box(-14, -3, 1 + up, 14, 3, 3 + up, [GOLD, GOLD, WHITE], 1);
      p.box(-17, -6, 5 + up, 17, 6, 19 + up, c, 2, (q, i, j) => (q === "top" ? (hash(i, j, v) > 0.9 ? WHITE : 0) : j > 11 + up && j < 17 + up ? ((i + 60) % 6 > 0 ? PAPER_LIT[2] : 0) : hash(i, j, v) > 0.93 ? GOLD : 0));
      sparks(p, -19, 0, 5, 4, 14, 7, f, [GOLD, WHITE]);
    }],
    glider: ["Kite glider", 50, (p, v, f, up) => {
      folk(p, 3, v, 0, 0, 9 + up, f);
      const c = [R.lacquer, R.water, R.foliage, R.sakura][v % 4];
      for (let q = -18; q <= 18; q++) for (let e = 0; e < 12 - abs(q) * 0.5; e += 0.5) p.dot(8 - e - abs(q) * 0.4, q, 33 + up - abs(q) * 0.25, abs(q) < 1 ? GOLD : floor(abs(q) / 4) % 2 ? WHITE : c[q < 0 ? 3 : 2]);
      p.line([0, 0, 24 + up], [3, 0, 33 + up], R.wood[2]);
    }],
    thunder: ["Thunder bike", 40, (p, v, f, up) => {
      const c = [R.stone, R.tile, R.bark, R.water][v % 4];
      for (const x of [-9, 9]) p.turn(x, 0, 2 + up, 8 + up, (t) => 4.4 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), [GOLD, GOLD, WHITE], 1, (_t, q) => ((floor((q + 1) * 5) + f) % 2 ? MANA : 0));
      p.box(-11, -2, 8 + up, 9, 2, 12 + up, c, 2); p.box(6, -3, 9 + up, 14, 3, 15 + up, c, 2, (q) => (q === "right" ? GOLD : 0));
      folk(p, 3, v + 1, -3, 0, 9 + up, f);
    }],
    gondola: ["Swan gondola", 46, (p, v, f, up) => {
      boat(p, -17, 15, 0, 7, 4 + up, 6, R.plaster);
      const c = [R.sakura, R.water, GILT, R.tile][v % 4];
      p.box(-7, -4, 9 + up, 4, 4, 12 + up, c, 2);
      folk(p, 3, v, -4, 0, 8 + up, f); folk(p, 3, v + 1, 3, 1, 8 + up, f, true);
      for (let i = 0; i < 14; i++) p.turn(14 + sin(i * 0.28) * 4 - i * 0.1, 0, 9 + up + i, 12 + up + i, () => 1.8, R.plaster, 3);
      orb(p, 15, 0, 22 + up, 2.8, R.plaster, 3); p.box(17, -1, 23 + up, 21, 1, 25 + up, R.lamp, 1); p.dot(17, 2, 26 + up, R.bark[0]);
      for (let q = 0; q < 12; q++) for (let e = 0; e < 10 - q * 0.6; e++) p.dot(-12 + q, 7, 12 + up + e + (f % 2), (e + q) % 4 ? WHITE : R.plaster[1]);
    }],
    bowtrain: ["Rainbow cart", 42, (p, v, f, up) => {
      for (const x of [-10, 9]) for (let i = 0; i < 6; i++) p.turn(x, 0, 2 + i + up, 3 + i + up, () => 6 - i * 0.6, [BOWS[i], BOWS[i], WHITE], 1);
      p.box(-17, -5, 9 + up, 16, 5, 13 + up, R.plaster, 3, (q, i) => (q !== "top" ? BOWS[floor((i + 60 + f) / 3) % 6] : 0));
      for (const [i, x] of [-10, 0, 9].entries()) folk(p, 3, v + i, x, 0, 9 + up, f + i);
    }],
    skychair: ["Winged chair", 48, (p, v, f, up) => {
      litter(p, [R.plaster, R.sakura, R.water, GILT][v % 4], 9 + up, GILT);
      for (const y of [-1, 1]) for (let q = 0; q < 15; q++) for (let e = 0; e < 9 - q * 0.5; e++) p.dot(-2 - e * 0.6 - q * 0.3, y * (5 + q), 16 + up + q * [0.7, 0.2, -0.2, 0.2][f] - e * 0.5, (e + q) % 5 ? WHITE : R.plaster[1]);
    }],
  },
  4: {
    seascooter: ["Sea scooter", 38, (p, v, f, up) => {
      const c = [R.lacquer, GILT, R.water, R.foliage][v % 4];
      p.field(-10, 12, -3, 3, (x, y) => { const e = hypot((x - 1) / 11, (y + 0.5) / 3.2); return e > 1 ? NaN : 6 + up + sqrt(1 - e * e) * 6; }, 5, (x, _y, d) => (x > 8 ? GOLD : d > 2 ? c[1] : c[3]));
      folk(p, 4, v, -2, 0, 7 + up, f); bubbles(p, -12, 0, 7 + up, 14, 5, f);
    }],
    bubblecab: ["Bubble cab", 46, (p, v, f, up) => {
      p.turn(0, 0, 3 + up, 8 + up, (t) => 7 + t * 4, [R.lamp, R.lacquer, R.tile, R.foliage][v % 4], 2.4, (t, q) => (abs(t - 0.5) < 0.2 && floor((q + 1) * 5) % 2 ? WHITE : 0));
      folk(p, 4, v, 0, 0, 8 + up, f);
      for (let i = 0; i < 70; i++) { const g = (i / 70) * PI * 2; const [sx, sy] = p.at(0, 0, 19 + up); p.c.set(sx + round(cos(g) * 12), sy + round(sin(g) * 12), g > 3.5 && g < 5 ? WHITE : R.water[5]); }
      bubbles(p, -10, 0, 8 + up, 18, 4, f);
    }],
    whalebus: ["Whale bus", 48, (p, v, f, up) => {
      const c = [R.water, R.tile, R.stone, R.foliage][v % 4];
      p.cast(-16, -7, 4, 16, 7, 18);
      p.field(-20, 19, -8, 8, (x, y) => { const e = (x + 0.5) / 19; const q = e > 0 ? 8 * sqrt(max(0, 1 - e * e)) : 8 * (1 - abs(e) ** 1.6 * 0.86); return abs(y + 0.5) > q ? NaN : 8 + up + sqrt(max(0, 1 - ((y + 0.5) / (q + 0.1)) ** 2)) * 12 * (e < 0 ? 1 - abs(e) * 0.5 : 1); }, 10, (x, y, d) => (d > 7 ? WHITE : d > 3 && d < 7 && abs(x) < 13 ? ((x + 60) % 6 > 1 ? PAPER_LIT[2] : c[1]) : x > 14 && d < 3 && abs(y) > 3 ? R.bark[0] : d ? c[2] : c[3]));
      for (const y of [-1, 1]) for (let q = 0; q < 8; q++) p.box(-24 - (q >> 1), y * q - 1, 11 + up + (f % 2) + (q >> 1), -20, y * q + 1, 13 + up + (f % 2) + (q >> 1), c, 2);
    }],
    capsule: ["Pressure capsule", 36, (p, v, f, up) => {
      const c = [R.stone, R.lamp, R.water, R.lacquer][v % 4];
      p.cast(-13, -5, 4, 13, 5, 16);
      p.field(-16, 16, -6, 6, (x, y) => { const e = max(0, abs(x + 0.5) - 9) / 7; const q = 6 * sqrt(max(0, 1 - e * e)); return abs(y + 0.5) > q ? NaN : 8 + up + sqrt(max(0, 1 - ((y + 0.5) / (q + 0.1)) ** 2)) * 8 * sqrt(1 - e * e * 0.6); }, 7, (x, _y, d) => (abs(abs(x + 0.5) - 9) < 1 ? GOLD : d > 1 && d < 5 && abs(x) < 8 && (x + 60) % 5 > 1 ? R.water[5] : d > 4 ? c[1] : c[3]));
      bubbles(p, -18, 0, 6, 14, 5, f);
    }],
    seahorse: ["Seahorse rider", 52, (p, v, f, up) => {
      const c = [CORAL, GILT, R.water, R.foliage][v % 4];
      for (let i = 0; i < 22; i++) p.turn(sin(i * 0.3) * 4 - (i < 6 ? 6 - i : 0), 0, 4 + up + i, 7 + up + i, () => 1.6 + sin((i / 22) * PI) * 3.6, c, i % 4 === 0 ? 1.6 : 2.6);
      folk(p, 4, v, -7, 0, 12 + up, f);
      orb(p, 4, 0, 26 + up, 3.6, c, 2.8); p.box(6, -1, 28 + up, 13, 1, 30 + up, c, 2); p.dot(6, 2, 31 + up, R.bark[0]);
    }],
    mantaglider: ["Manta glider", 40, (p, v, f, up) => {
      const c = [R.tile, R.water, R.lacquer, DARK][v % 4];
      p.field(-10, 13, -19, 19, (x, y) => { const e = abs(y + 0.5) / 19; return x < -10 + e * 8 || x > 12 - e * e * 14 ? NaN : 10 + up + (1 - e) * 5 + (f === 0 ? e * 6 : f === 2 ? -e * 4 : 0); }, 2, (x, y, d) => (d ? WHITE : hash((x + 60) >> 1, (y + 60) >> 1, v) > 0.88 ? WHITE : c[3]));
      p.line([-10, 0, 12 + up], [-24, 0, 10 + up], c[2]);
      folk(p, 4, v, 0, 0, 13 + up, f);
    }],
    anchortruck: ["Crawler truck", 42, (p, v, f) => {
      const c = [R.lamp, R.lacquer, R.stone, R.foliage][v % 4];
      const belt = (y: number) => p.box(-17, y, 0, 17, y + 3, 6, R.bark, 1, (q, i) => (q !== "top" && (i + 60 + f) % 4 === 0 ? R.stone[3] : 0));
      belt(-8);
      p.box(-16, -6, 5, 16, 6, 9, c, 2);
      p.turn(10, 0, 9, 21, (t) => 5.4 * sqrt(max(0.1, 1 - (t * 1.7 - 0.7) ** 2)), GLASS, 2.6);
      p.box(-15, -5, 9, 3, 5, 18, R.wood, 2, (q, i, j) => (q !== "top" && ((i + 60) % 9 === 0 || j === 13) ? R.bark[1] : 0));
      belt(5);
    }],
    nautiluscoach: ["Nautilus coach", 46, (p, v, f, up) => {
      const c = [R.lacquer, R.water, R.tile, GILT][v % 4];
      p.cast(-10, -5, 4, 10, 5, 22);
      const [sx, sy] = p.at(-2, 0, 18 + up);
      for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const e = hypot(i, j); const g = Math.atan2(j, i); if (e > 13 + sin(g) * 1) continue; const q = floor(e / 13 * 3 + g / 2.2 + 8) % 2; p.c.set(sx + i, sy + j, e > 12 ? c[1] : hypot(i + 2, j - 3) < 4 ? PAPER_LIT[2] : q ? WHITE : c[i + j < -6 ? 3 : 2]); }
      dome(p, 10, 0, 7 + up, 6, 8, v);
      for (let i = 0; i < 4; i++) kelp(p, 15, -3 + i * 2, 1 + up, 9, f, i, CORAL);
    }],
  },
};
export const fleet = Object.fromEntries(([1, 2, 3, 4] as const).map((w) => [w, Object.fromEntries(Object.entries(FLEET[w]).map(([id, [name, high, fn]]): [string, [string, Make]] => [id, [name, (v, mirror) => draw(`people.${id}`, [1, 1], high, mirror, [[6, 0, 12, 18]], (p, f) => fn(p, v, f, w === 1 && id !== "pod" ? 0 : [0, 1, 1, 0][f % 4]), { frames: 4, fps: 5, room: 24 })]]))])) as Record<World, Record<string, [string, Make]>>;

// Animals to ride

/** Height of a person's legs, which a rider does not show. */
const SIT = 6;
/** Seats a rider on an animal. The animal hides the legs. */
const mounted = (key: string, beast: Make, kinds: number, rider: Make, riders: number, up: number, back = 0): Make => (v, mirror) => {
  const [b, r] = [beast(v % kinds, mirror), rider(v % riders, mirror)];
  const bi = b.idle ?? b.frames.length;
  const side = mirror ? back : -back;
  const walk = max(1, b.frames.length - bi);
  const poses = [...Array.from({ length: bi }, (_, i) => i), ...Array.from({ length: b.frames.length > bi ? walk : 0 }, (_, i) => bi + i)];
  const [w, h] = [max(b.frames[0].w, r.frames[0].w) + abs(back) * 2, max(b.frames[0].h, r.frames[0].h + up)];
  const [ox, oy] = [w >> 1, max(b.frames[0].oy, r.frames[0].oy + up)];
  const frames = poses.map((n, i) => {
    const c = new PixelCanvas(w, h + 4, ox, oy);
    const put = (q: PixelCanvas, dx: number, dy: number, low = 99) => { for (let y = -q.oy; y < Math.min(low, q.h - q.oy); y++) for (let x = -q.ox; x < q.w - q.ox; x++) { const s = q.get(x, y); if (s) c.set(x + dx, y + dy, s); } };
    // Only what is above the saddle: the legs are on the far side and under the cloth.
    put(b.frames[n], 0, 0);
    put(r.frames[0], side, SIT - up - (i % 2), -SIT);
    return c;
  });
  return { ...b, key, frames, idle: bi };
};
type Mount = [name: string, make: Make];
const M = (name: string, ...o: Parameters<typeof mounted> extends [string, ...infer T] ? T : never): Mount => [name, mounted(`people.mount`, ...o)];
const mule: Make = (v, mirror) => pl.beast("animal.donkey", [`
  .b.b..............
  .bbb..............
  bbbbb.............
  bebbbb............
  wwbbbddddd........
  ..bbbbddddbbbbbb..
  ...bbbbbbbbbbbbbd.
  ...bbbbbbbbbbbbbd.
  ...bbwwwwwwwbbbb.d
`], ["\n  ...bb.b...bb.b..\n  ...bb.b...bb.b..\n  ...dd.d...dd.d..\n", "\n  ..bb..b...bb..b.\n  ..bb...b.bb...b.\n  .dd....d.dd...d.\n", "\n  ....bbb....bbb..\n  ....bb.....bb...\n  ....dd.....dd...\n"], 15, { b: [[R.stone, 2], [R.wood, 1], [R.plaster, 1]][v % 3] as never, d: [R.stone[0], R.lacquer[2], R.water[2]][v % 3], w: R.plaster[2] })(v, mirror);
const camel: Make = (v, mirror) => pl.beast("animal.camel", [`
  .bbb................
  bebbb.....bb........
  wbbbb....bbbb.......
  ..bbb...bbbbbb......
  ..bbb.dddddddddb....
  ..bbbbdyddydddydbb..
  ...bbbdddddddddbbb..
  ....bbbbbbbbbbbbb.b.
  .....bbbbbbbbbbbb..b
`], ["\n  .....bb.b...bb.b..\n  .....bb.b...bb.b..\n  .....bb.b...bb.b..\n  .....ww.w...ww.w..\n", "\n  ....bb..b...bb..b.\n  ....bb...b.bb...b.\n  ...bb....b.bb...b.\n  ...ww....w.ww...w.\n", "\n  ......bbb....bbb..\n  ......bb.....bb...\n  ......bb.....bb...\n  ......ww.....ww...\n"], 14, { b: [[R.sand, 2], [R.wood, 3], [R.plaster, 1]][v % 3] as never, d: [R.lacquer[2], R.water[2], R.foliage[2]][v % 3], y: GOLD, w: R.wood[1] })(v, mirror);
/** A big running bird that carries a rider. */
const strider: Make = (v, mirror) => pl.beast("animal.strider", [`
  ..y.y...............
  ..yyyy..............
  .bbbbb..............
  bebbbb..............
  nnbbbb..............
  n..bbbb.........y.y.
  ...bbbbb.......yyyy.
  ....bbbbdddddbbbbby.
  ....bbbbdyydybbbbb..
  .....bbbdddddbbbb...
  ......bbbbbbbbbb....
  .......bbbbbbbb.....
`], ["\n  .........bb.bb....\n  .........n...n....\n  .........n...n....\n  ........nn..nn....\n", "\n  ........bb..bb....\n  .......n.....n....\n  ......n.......n...\n  .....nn......nn...\n", "\n  ..........bbb.....\n  ..........nn......\n  .........n.n......\n  ........nnn.......\n"], 13, { b: [[R.lamp, 1], [R.water, 3], [R.lacquer, 2]][v % 3] as never, y: [R.lamp[2], WHITE, GOLD][v % 3], d: [R.lacquer[2], R.tile[1], R.foliage[2]][v % 3], n: R.wood[2] })(v, mirror);
const F = (n: keyof typeof sf.FOLK): Make => sf.FOLK[n][1];
const S = (n: keyof typeof oc.SEAFOLK): Make => oc.SEAFOLK[n][1];
export const MOUNTS: Record<World, Record<string, Mount>> = {
  1: { horse: M("Saddle horse", a.horse, 3, pp.farmer, 2, 12), donkey: M("Riding donkey", mule, 3, pp.child, 2, 9, 2), camel: M("Riding camel", camel, 3, pp.farmer, 2, 11, 1), bear: M("Mountain bear", pl.bear, 2, pp.child, 2, 9, 2), boar: M("Racing boar", pl.boar, 2, pp.child, 2, 7, 2), deer: M("Riding deer", a.deer, 2, pp.maiden, 1, 10, 2) },
  2: { strider: M("Fantasy strider", strider, 3, pp.elf, 6, 13, 1), unicorn: M("Riding unicorn", k.unicorn, 3, pp.mage, 3, 12, 1), griffin: M("Riding griffin", k.griffin, 3, pp.dwarf, 3, 11, 2), salamander: M("Riding salamander", pl.salamander, 2, pp.dwarf, 3, 6, 2), stag: M("Spirit stag", k.spiritdeer, 3, pp.elf, 6, 11, 2), toad: M("Giant toad", k.captoad, 3, pp.mage, 3, 8, 1) },
  3: { sunlion: M("Riding lion", sf.lion, 3, F("skyguard"), 3, 9, 2), elephant: M("Riding elephant", sf.elephant, 3, F("skyking"), 3, 15, 2), rainbowhorse: M("Rainbow steed", sf.rainbowhorse, 3, F("ribbondancer"), 3, 12, 1), goat: M("Thunder ram", sf.goat, 3, F("stormknight"), 3, 9, 2), panda: M("Riding panda", sf.panda, 3, F("cloudchild"), 3, 9, 1), crane: M("Riding crane", sf.suncrane, 3, F("cloudchild"), 3, 10, 2) },
  4: { seaturtle: M("Riding turtle", oc.seaturtle, 3, S("finchild"), 3, 19, 2), dolphin: M("Riding dolphin", oc.dolphin, 3, S("merman"), 3, 17, 1), crab: M("Riding crab", oc.crab, 3, S("bubblehead"), 3, 6, 0), manta: M("Riding manta", oc.mantaRay, 3, S("coraldancer"), 3, 19, 0), narwhal: M("Riding narwhal", oc.narwhal, 3, S("trenchguard"), 3, 17, 1), seadragon: M("Riding sea dragon", oc.seadragon, 3, S("seaking"), 3, 18, 2) },
};

/** Submarine dock: the way down to the domes on the floor of the sea. The boat dives and comes up again. */
export const subdock: Make = (v, mirror) => draw("building.subdock", [4, 4], 96, mirror, [[34, 38, 26, 50], [12, 12, 12, 30]], (p, f) => {
  const z = ground(p, 1, 64, 64, v);
  pool(p, 4, 1, 5, 18, 59, 50, z, f, block(5, 18, 59, 50));
  const c = v ? R.lacquer : R.lamp;
  const b = z - 1 + [0, 1, 1, 0][f % 4];
  const at = (x: number) => (1 - Math.abs((x + 0.5 - 32) / 23) ** 2.8) ** (1 / 2.8);
  p.field(9, 55, 25, 43, (x, y) => {
    const t = (y + 0.5 - 34) / (8 * at(x));
    return Math.abs(t) > 1 ? NaN : b + 4 + Math.sqrt(1 - t * t) * 8 * at(x);
  }, 7, (x, y, d) => {
    const t = (y + 0.5 - 34) / (8 * at(x));
    if (t > 0.45 && t < 0.8 && x > 16 && x < 50 && x % 7 < 3) return R.water[4];
    if (Math.abs(t) < 0.1 && d === 0) return WHITE;
    return d > 4 ? c[0] : d > 1 ? c[1 % c.length] : t > 0.4 ? c[Math.min(1, c.length - 1)] : c[Math.min(2, c.length - 1)];
  });
  p.cast(12, 28, b, 53, 41, b + 9);
  // Conning tower with its hatch and periscope.
  p.box(26, 30, b + 10, 38, 38, b + 19, c, 2, (q, i, j) => (q !== "top" && j > b + 13 && j < b + 17 && i % 4 > 0 ? PAPER_LIT[1] : 0));
  p.post(30, 34, b + 19, b + 27, R.stone, 2);
  p.box(29, 33, b + 27, 34, 36, b + 29, R.stone, 3);
  // Dry dock hall behind, with an arched gate.
  house(p, 1, v + 1, 6, 2, 40, 16, z, 13, 0);
  // Crane over the hatch, and the quay in front.
  for (const x of [48, 56]) for (let i = 0; i < 44; i++) p.dot(x, 8, z + i, R.lacquer[i % 6 < 3 ? 2 : 1]);
  for (let i = 0; i < 40; i += 8) p.line([48, 8, z + i], [56, 8, z + i + 8], R.lacquer[2]);
  p.box(44, 6, z + 44, 60, 11, z + 48, R.lacquer, 2);
  p.box(50, 6, z + 45, 54, 44, z + 48, R.lacquer, 3);
  p.line([52, 40, z + 45], [52, 40, z + 26 + (f % 2)], R.stone[4]);
  p.box(49, 38, z + 20, 55, 43, z + 26, R.wood, 2);
  p.box(6, 51, z, 58, 62, z + 3, R.wood, 3, (q, i) => (q === "top" && i % 5 === 0 ? R.wood[1] : 0));
  for (const [x, y] of [[10, 55], [18, 58], [50, 55]]) p.box(x, y - 3, z + 3, x + 6, y + 2, z + 8, R.wood, 2, (q, i) => (q !== "top" && i % 3 === 0 ? R.wood[1] : 0));
  p.box(28, 47, z + 3, 34, 56, z + 5, R.stone, 3);
  light(p, 1, 4, 60, z);
  light(p, 1, 60, 60, z);
}, { frames: 4, fps: 3, room: 6 });

/**
 * Submarine dock at the shore: a wooden quay on piles, and a boat that floats in the open sea in front of it.
 * The water is that of the island itself. The second variant has its quay in front and the sea behind.
 */
export const subpier: Make = (v, mirror) => {
  const near = v % 2 === 1;
  // The quay is two tiles deep and the berth three.
  const q0 = near ? 48 : 0;
  const cy = near ? 23 : 57;
  const edge = near ? q0 : q0 + 32;
  return draw("building.subpier", [6, 5], 104, mirror, [[10, near ? 74 : 26, 22, 34], [50, cy, 24, 30], [86, near ? 74 : 26, 22, 34]], (p, f) => {
    const bob = [0, 1, 1, 0][f % 4];
    const [rx, ry] = [38, 11];
    const cx = 50;
    const quay = () => {
      // Piles go down into the water, and planks lie on them.
      for (let x = 2; x < 96; x += 13) p.post(x + 1, q0 + 31, 0, 5, R.bark, 2);
      p.box(0, q0, 0, 96, q0 + 30, 3, R.stone, 2, (s, a, z) => (s !== "top" && (a + (z % 2) * 4) % 8 === 0 ? R.stone[1] : 0));
      p.box(0, q0, 3, 96, q0 + 32, 6, R.wood, 3, (s, a, b) => (s === "top" ? (a % 6 === 0 ? R.wood[1] : hash(a, b >> 2, 5) > 0.9 ? R.wood[2] : 0) : a % 6 === 0 ? R.wood[0] : 0));
      const back = near ? q0 + 3 : q0 + 2;
      // Dock house with a round window and a lamp, low enough to look over.
      house(p, 1, 1, 4, back, 34, back + 17, 6, near ? 9 : 14, f);
      // Barrels, crates and coiled ropes.
      const row = near ? q0 + 26 : q0 + 23;
      for (const x of [40, 47, 78]) p.turn(x, row - 6, 6, 13, (t) => 2.8 + sin(t * PI) * 0.8, R.wood, 2.4, (t) => (Math.abs(t - 0.25) < 0.08 || Math.abs(t - 0.75) < 0.08 ? R.tile[2] : 0));
      p.box(84, row - 9, 6, 92, row - 2, 13, R.wood, 2, (s, a) => (s !== "top" && a % 4 === 0 ? R.wood[0] : 0));
      p.box(86, row - 8, 13, 91, row - 3, 17, R.sand, 2);
      for (const x of [56, 66]) p.turn(x, row, 6, 8, () => 3, R.sand, 2.2);
      // Bollards at the edge.
      const rim = near ? edge + 2 : edge - 3;
      for (const x of [16, 36, 64, 84]) p.turn(x, rim, 6, 11, (t) => (t > 0.7 ? 2.4 : 1.5), R.tile, 3);
      // Crane that lowers a crate over the hatch.
      const foot = near ? q0 + 14 : q0 + 12;
      p.box(66, foot - 3, 6, 74, foot + 5, 10, R.stone, 3);
      p.post(70, foot, 10, 56, R.lacquer, 2);
      const reach = near ? cy - 2 : cy + 2;
      p.box(69, min(foot, reach), 54, 72, max(foot, reach), 57, R.lacquer, 3, (_s, a) => (a % 5 === 0 ? R.lacquer[1] : 0));
      p.line([70, foot, 66], [70, reach, 57], R.lacquer[1]);
      p.post(70, foot, 56, 67, R.lacquer, 2);
      p.line([70, reach, 53], [70, reach, 37 + (f % 2)], R.stone[4]);
      p.box(66, reach - 4, 30 + (f % 2), 74, reach + 4, 37 + (f % 2), R.wood, 2, (s, a) => (s !== "top" && a % 4 === 0 ? R.wood[0] : 0));
      // Lamps, and a flag of the dock.
      for (const x of [3, 92]) light(p, 1, x, near ? q0 + 28 : q0 + 27, 6);
      p.post(38, back + 2, 6, 48, R.plaster, 2);
      for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) p.dot(39 + i, back + 2, 38 + j + Math.round(sin(i * 0.6 + f * 1.57)), abs(i - 6) + abs(j - 4) < 4 ? WHITE : R.water[2]);
    };
    const boat = () => {
      const at = (x: number) => max(0, 1 - Math.abs((x + 0.5 - cx) / rx) ** 2.6) ** (1 / 2.6);
      // Foam where the hull meets the sea, and rings that spread from it.
      p.field(cx - rx - 6, cx + rx + 6, cy - ry - 6, cy + ry + 6, (x, y) => {
        const r = Math.hypot((x + 0.5 - cx) / (rx + 5), (y + 0.5 - cy) / (ry + 5));
        const ring = r > 0.86 && r < 1 && hash((x + f * 2) >> 2, y >> 1, 4) > 0.45;
        const foam = r <= 0.86 && r > 0.74;
        return ring || foam ? 0 : NaN;
      }, 1, (x, y) => (hash((x + f) >> 1, y, 7) > 0.55 ? WHITE : R.water[5]));
      p.field(cx - rx, cx + rx, cy - ry, cy + ry, (x, y) => {
        const t = (y + 0.5 - cy) / (ry * at(x));
        return Math.abs(t) > 1 ? NaN : bob + 1 + Math.sqrt(1 - t * t) * 12 * at(x);
      }, 9, (x, y, d) => {
        const t = (y + 0.5 - cy) / (ry * at(x));
        // Portholes along the flank, a white stripe and a riveted back.
        if (t > 0.5 && t < 0.86 && x > cx - 26 && x < cx + 20 && (x + 40) % 9 < 4) return (x + 40) % 9 === 0 || t > 0.8 ? R.lamp[0] : PAPER_LIT[2];
        if (Math.abs(t) < 0.12) return x % 5 === 0 ? R.stone[2] : WHITE;
        if (x < cx - 29 || x > cx + 30) return d > 2 ? R.lacquer[1] : R.lacquer[2];
        return d > 5 ? R.lamp[0] : x % 16 === 0 ? R.lamp[0] : t > 0.25 ? R.lamp[1] : R.lamp[2];
      });
      p.cast(cx - rx + 4, cy - 8, 0, cx + rx - 4, cy + 8, 11 + bob);
      // Rudder and screw at one end, a round window at the other.
      p.box(cx + rx - 5, cy - 1, bob + 4, cx + rx + 3, cy + 1, bob + 19, R.lacquer, 2);
      p.box(cx + rx - 4, cy - 9, bob + 5, cx + rx + 1, cy + 9, bob + 7, R.lacquer, 3);
      p.turn(cx - rx + 9, cy, bob + 9, bob + 15, (t) => 5 * Math.sqrt(max(0, 1 - t * t)), R.water, 4);
      // Conning tower with a hatch, windows, a rail and its periscope.
      const top = bob + 12;
      p.box(cx - 9, cy - 5, top, cx + 8, cy + 5, top + 13, R.lamp, 1, (s, a, z) => (s !== "top" && z > top + 5 && z < top + 10 && a % 5 > 1 ? PAPER_LIT[1] : s !== "top" && z < top + 2 ? R.lacquer[2] : 0));
      p.box(cx - 10, cy - 6, top + 13, cx + 9, cy + 6, top + 15, R.lacquer, 3);
      p.turn(cx + 3, cy, top + 15, top + 17, () => 3, R.stone, 3);
      p.post(cx - 4, cy, top + 15, top + 27, R.stone, 2);
      p.box(cx - 8, cy - 1, top + 27, cx - 2, cy + 2, top + 30, R.stone, 3, (s) => (s !== "top" ? R.water[4] : 0));
      // Buoys keep other boats away.
      for (const [x, y] of [[4, near ? 6 : 74], [91, near ? 4 : 75]]) {
        const b = [1, 0, 0, 1][(f + (x > 50 ? 2 : 0)) % 4];
        p.turn(x, y, b, b + 6, (t) => 3.4 - t * 1.6, R.lacquer, 2.6, (t) => (t > 0.4 && t < 0.65 ? WHITE : 0));
        p.dot(x, y, b + 8, f % 2 ? FIRE[1] : R.lamp[2]);
      }
    };
    const ties = () => {
      // Ropes hold the boat, and a gangway leads to its hatch.
      const rim = near ? edge + 2 : edge - 3;
      const side = near ? cy + 8 : cy - 8;
      p.line([16, rim, 10], [cx - 26, side, 9 + bob], R.sand[2]);
      p.line([84, rim, 10], [cx + 26, side, 9 + bob], R.sand[2]);
      const [a, b] = near ? [cy + 5, edge + 4] : [edge - 4, cy - 5];
      for (let y = a; y < b; y++) {
        const t = (y - a) / (b - a);
        const z = round(near ? 13 + bob - t * (6 + bob) : 7 + t * (6 + bob));
        for (let x = cx - 3; x < cx + 4; x++) p.dot(x, y, z, y % 3 === 0 ? R.wood[1] : R.wood[3]);
        if (y % 5 === 0) for (const x of [cx - 3, cx + 3]) for (let k = 1; k < 7; k++) p.dot(x, y, z + k, R.bark[2]);
      }
    };
    if (near) boat(), ties(), quay();
    else quay(), boat(), ties();
  }, { frames: 4, fps: 3, room: 8 });
};
