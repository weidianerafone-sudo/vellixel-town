import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { BASALT, bubbles, CORAL, coral, crown, dome, drum, type Deep, GLASS, INK, kelp, MAIN, PEARL, SPARK, STEEL, TRIM, tunnel } from "./depths";
import { orb, sparks } from "./glade";
import { GILT, WHITE } from "./heavens";
import type { Ramp } from "./homes";
import { crystal, GEMS, GOLD, MANA, ROSE } from "./moon";
import { rail, same, star, SWAY, thing, tuft, type Turned } from "./skygarden";

/** What grows, stands about and shines on the floor of the sea. */

const { sin, cos, PI, hypot, abs, sqrt, max, floor, round } = Math;
const bobOf = (f: number) => [0, 1, 2, 1][f % 4];
const REEFS: Ramp[] = [CORAL, R.sakura, GILT, R.water, [R.tile[1], R.tile[2], R.tile[3], MANA, WHITE]];
/** A scallop that stands on its hinge and looks at the viewer. */
const scallop = (p: Pen, x: number, y: number, z: number, r: number, ramp: Ramp) => p.cloth(round(y), round(x - r), round(x + r + 1), round(z), round(z + r * 1.7), (u, q) => {
  const [a, b] = [u - r, q];
  const e = hypot(a, (b - r * 0.75) * 1.05);
  if (b < 2) return abs(a) < 3 ? ramp[1] : 0;
  if (e > r || abs(a) > b * 1.3 + 1.5) return 0;
  return e > r - 1.2 ? WHITE : floor((Math.atan2(a, b + 1) + 2) * 6) % 2 ? ramp[3] : ramp[2];
});
/** A small fish that looks along the screen. */
const fish = (p: Pen, x: number, y: number, z: number, c: number, left = false) => {
  const [sx, sy] = p.at(x, y, z);
  const e = left ? -1 : 1;
  for (const [a, b, s] of [[0, 0, c], [1, 0, c], [2, 0, c], [3, 0, c], [1, -1, c], [2, -1, WHITE], [1, 1, c], [2, 1, c], [-1, -1, c], [-1, 1, c], [-2, -1, c], [-2, 1, c], [3, -1, R.bark[0]]]) p.c.set(sx + a * e, sy + b, s);
};

// Trees and plants

export const kelpTree = thing("tree.kelptree", 72, (p, f, v) => {
  for (const [i, [x, y]] of [[-4, -3], [4, -2], [0, 4], [-6, 3], [6, 3]].entries()) kelp(p, x, y, 0, 42 + ((i * 7 + v * 3) % 16), f, i * 1.3, [R.foliage, R.crop, R.maple][v % 3]);
}, { ...SWAY, room: 14 });
export const fanTree = thing("tree.fancoral", 60, (p, _f, v) => {
  const c = REEFS[v % 3];
  p.turn(0, 0, 0, 14, (t) => 3 - t * 1.4, c, 2);
  p.cloth(0, -17, 18, 10, 48, (u, z) => {
    const [a, b] = [u - 17, z + 2];
    const [r, w] = [hypot(a, b), Math.atan2(a, b)];
    if (r > 34 + sin(w * 9) * 3 || abs(w) > 1.15 || r < 4) return 0;
    return floor(w * 9 + 20) % 2 === 0 && (floor(r) % 5 > 1) ? 0 : r > 31 ? WHITE : c[floor(r) % 5 === 0 ? 3 : 2];
  });
  p.cast(-12, -2, 12, 12, 2, 40);
});
export const tubeTree = thing("tree.tubesponge", 56, (p, f, v) => {
  for (const [i, [x, y, h]] of [[0, -4, 42], [-6, 0, 30], [6, -1, 34], [-2, 5, 22], [4, 6, 16]].entries()) {
    const c = REEFS[(i + v) % 5];
    p.turn(x, y, 0, h, (t) => 3.4 + t * 1.6 + sin(t * 9) * 0.3, c, 2.4, (t) => (floor(t * h) % 6 === 0 ? c[1] : 0));
    p.turn(x, y, h, h + 1, () => 3, INK, 1);
    if (i < 2) bubbles(p, x, y, h, 12, 3, f);
  }
}, SWAY);
export const brainTree = thing("tree.brainbloom", 58, (p, _f, v) => {
  const c = REEFS[(v + 1) % 5];
  p.turn(0, 0, 0, 24, (t) => 4 - t * 1.6, PEARL, 2);
  for (const [x, y, z, r] of [[-8, 1, 20, 7], [8, -1, 22, 7], [0, 6, 18, 6], [0, -2, 30, 9]]) orb(p, x, y, z, r, c, 2.6, (t, q) => (sin(q * 9 + sin(t * 11) * 2.4) > 0.55 ? c[1] : 0));
}, { room: 14 });
export const jellyTree = thing("tree.jellytree", 72, (p, f, v) => {
  for (let i = 0; i < 36; i++) p.turn(sin(i * 0.12) * 3, 0, i, i + 1, () => 2.4 - i * 0.03, INK, 2.4);
  for (const [i, [x, y, z]] of [[-10, 2, 30], [10, 0, 33], [1, 6, 26], [0, -3, 44]].entries()) {
    p.line([sin(4) * 3, 0, 32], [x, y, z + 4], R.tile[2]);
    crown(p, 3, x, y, z, 5, 14, v + i, f + i);
  }
}, { ...SWAY, room: 16, lamps: [[0, 0, 40, 36]] });
export const pearlTree = thing("tree.pearltree", 60, (p, f, v) => {
  coral(p, 0, 0, 0, 40, [PEARL, CORAL, STEEL][v % 3], v + 2);
  for (let i = 0; i < 9; i++) orb(p, cos(i * 2.4) * (5 + i * 0.8), sin(i * 2.4) * (5 + i * 0.6), 18 + ((i * 7) % 20) + ((f + i) % 4 === 0 ? 1 : 0), 2, [R.sand[3], WHITE, WHITE], 1.8);
}, { ...SWAY, room: 14 });
export const ventTree = thing("tree.blacksmoker", 70, (p, f, v) => {
  for (const [x, y, h, r] of [[0, -3, 34, 5], [-7, 2, 22, 4], [6, 3, 16, 3.6]]) {
    p.turn(x, y, 0, h, (t) => r * (1.3 - t * 0.6) + sin(t * 14 + v) * 0.5, BASALT, 2.2, (t, q) => (hash(round(q * 6), round(t * 12), v) > 0.88 ? [FIRE[0], GOLD, R.lacquer[2]][v % 3] : 0));
    p.turn(x, y, h, h + 1, () => r * 0.6, FIRE, 1);
    for (let i = 0; i < 9; i++) { const u = (i * 4 + f * 3) % 26; orb(p, x + sin(u * 0.3 + i) * 2, y, h + u, 1.4 + u * 0.08, [R.stone[0], R.stone[1], R.stone[2]], 1.4); }
  }
}, { frames: 4, fps: 4, room: 14, lamps: [[0, 0, 30, 24]] });
export const wormTree = thing("tree.tubeworms", 50, (p, f, v) => {
  for (let i = 0; i < 9; i++) {
    const [x, y, h] = [cos(i * 2.4) * (1 + i * 0.8), sin(i * 2.4) * (1 + i * 0.8), 34 - i * 2.4 + (i % 3) * 3];
    p.turn(x, y, 0, round(h), () => 1.5, PEARL, 2.6, (t) => (floor(t * h) % 5 === 0 ? R.sand[1] : 0));
    p.turn(x, y, round(h), round(h) + 5 + ((f + i) % 4 === 0 ? -1 : 0), (t) => 2.6 * sin(0.6 + t * 2.4), [R.lacquer, R.sakura, R.lamp][v % 3], 2.6);
  }
}, SWAY);
export const anemone = tuft("nature.anemone", 22, 3, 5, (p, x, y, z, i, v, f) => {
  const c = REEFS[(i + v) % 5];
  p.turn(x, y, 0, z, () => 3, c, 2);
  for (let a = 0; a < 9; a++) for (let q = 0; q < 6; q++) p.dot(x + cos(a * 0.7) * (1 + q * 0.5) + sin(f * 1.57 + a) * q * 0.12, y + sin(a * 0.7) * (1 + q * 0.5), z + q, q > 4 ? WHITE : c[3]);
}, SWAY);
export const starfish = thing("nature.starfish", 8, (p, _f, v) => {
  for (const [i, [x, y]] of [[-4, -3], [4, 2], [-3, 6]].entries()) p.iso.top(1, round(x - 6), round(x + 7), round(y - 6), round(y + 7), (a, b) => {
    const [dx, dy] = [a - x, b - y];
    const c = [CORAL, GILT, R.sakura][(i + v) % 3];
    return hypot(dx, dy) < 2.4 + 2.8 * cos(Math.atan2(dy, dx) * 5 + i) ? (hypot(dx, dy) < 1.4 ? WHITE : c[3]) : 0;
  });
});
export const urchin = thing("nature.urchin", 14, (p, _f, v) => {
  for (const [x, y, r] of [[-3, -2, 3.6], [5, 2, 3], [-3, 6, 2.6]]) {
    const c = [INK, CORAL, R.tile][v % 3];
    orb(p, x, y, 1, r, c, 2);
    const [sx, sy] = p.at(x, y, 1 + r);
    for (let a = 0; a < 14; a++) for (let q = r; q < r + 3.4; q++) p.c.set(sx + round(cos(a * 0.449) * q), sy + round(sin(a * 0.449) * q * 0.9), c[q > r + 2 ? 3 : 2]);
  }
});
export const seagrass = tuft("nature.seagrass", 20, 13, 12, (p, x, y, z, i, v, f) => p.dot(x + ((f + i) % 4 === 0 ? 1 : 0), y, z, [R.foliage[4], R.crop[3], MANA][v % 3]), SWAY, (v) => [R.foliage[3], R.crop[2], R.water[2]][v % 3]);
export const glowalgae = tuft("nature.glowalgae", 16, 10, 5, (p, x, y, z, i, v, f) => orb(p, x, y, z, 1.4 + ((f + i) % 4 === 0 ? 0.5 : 0), same([MANA, ROSE, GOLD][v % 3]), 1), { ...SWAY, lamps: [[0, 0, 6, 18]] }, () => R.tile[2]);
export const seapen = tuft("nature.seapen", 28, 5, 18, (p, x, y, z, i, v) => {
  for (let k = 0; k < 10; k++) for (let e = -3; e <= 3; e++) if (abs(e) < 1 + sin((k / 10) * PI) * 2.6) p.dot(x + e * 0.6, y - e * 0.6, z - 6 + k, e ? REEFS[(v + 1) % 5][3 - (k % 2)] : WHITE);
});
export const bubbleweed = tuft("nature.bubbleweed", 24, 6, 14, (p, x, y, z, i) => { for (let k = 0; k < 4; k++) orb(p, x + sin(k * 2 + i) * 1.6, y, z - k * 3.4, 1.4, [R.crop[1], R.crop[3], WHITE], 1.4); });
export const oyster = thing("nature.oyster", 16, (p, f, v) => {
  for (const [x, y, r] of [[-3, -3, 5], [4, 4, 4]]) {
    p.turn(x, y, 0, 3, (t) => r * (0.6 + t * 0.4), R.stone, 2.4);
    p.turn(x, y, 3, 4, () => r * 0.8, [R.sakura, PEARL, R.tile][v % 3], 3);
    orb(p, x, y, 3, 1.7, [R.sand[3], WHITE, WHITE], 2);
    const up = 3 + (f === 2 ? 1 : 0);
    for (let a = -r; a <= r; a++) for (let q = 0; q < sqrt(max(0, r * r - a * a)) * 1.2 + 1; q++) p.dot(x + a * 0.6 - r * 0.5, y - a * 0.6 - r * 0.5, up + q, a % 2 ? R.stone[3] : R.stone[2]);
  }
}, { frames: 4, fps: 1 });
export const cucumber = thing("nature.seacucumber", 12, (p, _f, v) => {
  for (const [x, y] of [[-3, -2], [3, 4]]) p.field(x - 6, x + 6, y - 3, y + 3, (a, b) => { const e = hypot((a - x) / 6, (b - y) / 3); return e > 1 ? NaN : 1 + sqrt(1 - e * e) * 3; }, 3, (a, b, d) => { const c = [R.lacquer, R.earth, R.tile][v % 3]; return d ? c[1] : (a * 3 + b * 5) % 7 === 0 ? WHITE : c[2]; });
});
export const reefRock = thing("nature.reefrock", 28, (p, _f, v) => {
  for (const [x, y, r] of [[-3, -1, 7], [5, 3, 4.6]]) p.turn(x, y, 0, round(r * 1.3), (t) => r * sqrt(max(0.1, 1 - t * t * 0.9)), R.stone, 2.2, (t, a) => (hash(round(a * 6), round(t * 6), v) > 0.8 ? REEFS[v % 5][3] : 0));
  coral(p, -3, -1, 8, 13, REEFS[v % 5], v);
  coral(p, 5, 3, 5, 9, REEFS[(v + 2) % 5], v + 3);
});
export const lavastone = thing("nature.lavastone", 22, (p, f, v) => {
  for (const [x, y, r] of [[-3, -2, 6], [5, 3, 4.4]]) p.turn(x, y, 0, round(r * 1.5), (t) => r * sqrt(max(0.1, 1 - t * t * 0.9)), BASALT, 2.2, (t, a) => (abs(sin(a * 5 + t * 4 + v + x)) < 0.16 ? FIRE[(f + (t > 0.5 ? 1 : 0)) % 3] : 0));
  bubbles(p, -3, -2, 9, 10, 3, f);
}, { frames: 4, fps: 2, lamps: [[0, 0, 6, 18]] });
export const saltcrystal = thing("nature.saltcrystal", 26, (p, _f, v) => {
  for (const [x, y, h, r] of [[0, -2, 20, 3.6], [-5, 2, 13, 2.6], [5, 1, 15, 2.6], [1, 6, 9, 2.2]]) crystal(p, x, y, 0, h, r, GEMS[v % 3]);
}, { lamps: [[0, 0, 10, 20]] });
export const sealotus = thing("nature.sealotus", 22, (p, f, v) => {
  for (let i = 0; i < 6; i++) kelp(p, cos(i) * 7, sin(i) * 7, 0, 4, f, i);
  const c = [R.sakura, PEARL, R.water][v % 3];
  p.turn(0, 0, 0, 12, (t) => 1.6 + t ** 1.6 * 7, c, 2.8, (_t, a) => (floor((a + 1) * 5) % 2 ? 0 : c[2]));
  orb(p, 0, 0, 10, 3, same([GOLD, ROSE, MANA][v % 3]), 1.2);
}, { ...SWAY, lamps: [[0, 0, 12, 20]] });
export const driftweed = thing("decor.driftweed", 14, (p, f, v) => {
  for (let i = 0; i < 14; i++) { const [a, r] = [i * 2.4, 2 + (i % 5) * 1.6]; p.turn(cos(a) * r, sin(a) * r, 0, 1 + ((i + f) % 4 === 0 ? 1 : 0) + 1, () => 2, [R.foliage, R.crop, R.maple][v % 3], 2.8); }
  orb(p, 1, 1, 2, 1.8, REEFS[v % 5], 2.6);
}, SWAY);
export const seaSpring = thing("nature.airspring", 34, (p, f, v) => {
  for (let i = 0; i < 9; i++) p.turn(cos(i * 0.7) * 7, sin(i * 0.7) * 7, 0, 3 + (i % 2), () => 2, R.stone, 2.6);
  p.iso.top(2, -6, 6, -6, 6, (x, y) => (hypot(x, y) > 6 ? 0 : (x + y + f) % 4 === 0 ? WHITE : [R.water[4], ROSE, GOLD][v % 3]));
  bubbles(p, 0, 0, 3, 28, 12, f);
}, { frames: 4, fps: 5 });

// Things that stand about

const base = (p: Pen, r = 4, ramp: Ramp = STEEL) => p.turn(0, 0, 0, 3, (t) => r - t, ramp, 2.4);
export const clamBench = thing("decor.clambench", 24, (p, _f, v) => {
  const c = [R.sakura, CORAL, STEEL][v % 3];
  p.field(3, 30, 4, 13, (x) => 5 + abs(sin((x / 27) * PI * 3)) * 0.8, 4, (x, _y, d) => (d ? c[1] : x % 4 ? c[3] : WHITE));
  p.cloth(4, 2, 31, 6, 18, (u, q) => (q > 11 * sqrt(max(0, 1 - ((u - 14) / 15) ** 2)) ? 0 : floor((u - 14) / (3 - q * 0.08)) % 2 ? c[3] : c[2]));
}, { size: [2, 1] });
export const anchorStone = thing("decor.anchor", 34, (p, _f, v) => {
  const c = [R.tile, GILT, R.lacquer][v % 3];
  p.turn(0, 0, 0, 4, (t) => 7 - t * 2, R.sand, 2.4);
  p.cloth(0, -10, 11, 2, 32, (u, z) => { const [a, b] = [abs(u - 10), z]; return (a < 1.6 && b < 24) || (b > 18 && b < 21 && a < 7) || (abs(hypot(a, b - 26) - 3) < 1) || (abs(hypot(a, b - 11) - 9) < 1.3 && b < 9) ? c[u < 10 ? 3 : 2] : 0; });
  p.cast(-4, -1, 3, 4, 1, 30);
});
export const diveBell = thing("decor.divebell", 40, (p, f, v) => {
  for (const x of [-6, 6]) p.post(x, 0, 0, 32, R.wood, 2);
  p.box(-7, -1, 31, 8, 2, 34, R.wood, 2);
  p.line([0, 0, 31], [0, 0, 24], WHITE);
  p.turn(0, 0, 8, 25, (t) => 5.6 * sqrt(max(0.1, 1 - (t * 1.3 - 0.3) ** 2)), [GILT, STEEL, CORAL][v % 3], 2.3, (t, q) => (hypot(q, (t - 0.45) * 1.8) < 0.42 ? MANA : 0));
  bubbles(p, 0, 0, 3, 8, 3, f);
}, SWAY);
export const helmetStand = thing("decor.divehelmet", 30, (p, _f, v) => {
  p.box(-5, -5, 0, 5, 5, 8, R.wood, 2);
  p.turn(0, 0, 8, 12, (t) => 6 - t * 1.4, GILT, 2.2);
  orb(p, 0, 0, 12, 5.6, [GILT, STEEL, CORAL][v % 3], 2.3, (t, q) => { const e = hypot(q, (t - 0.45) * 1.7); return e < 0.32 ? (q < -0.05 && t > 0.5 ? WHITE : R.water[3]) : e < 0.48 ? R.wood[1] : 0; });
});
export const amphora = thing("decor.amphora", 28, (p, _f, v) => {
  for (const [x, y, h] of [[-4, -2, 18], [5, 1, 14], [-2, 6, 11]]) {
    const c = [R.earth, CORAL, R.water][(v + h) % 3];
    p.turn(x, y, 0, h, (t) => (t < 0.7 ? 1.6 + sin(t * 4) * 3 : 1.8 + (t - 0.7) * 3), c, 2.4, (t) => (abs(t - 0.5) < 0.06 ? WHITE : 0));
  }
});
export const treasure = thing("decor.sunkenchest", 26, (p, f, v) => {
  p.box(-8, -4, 0, 7, 5, 7, R.wood, 2, (q, a) => (q !== "top" && a % 5 === 0 ? GOLD : 0));
  for (let i = 0; i < 16; i++) p.dot(-6 + hash(i, v, 1) * 12, -2 + hash(i, v, 2) * 6, 8 + hash(i, v, 3) * 3, [GOLD, GOLD, ROSE, MANA, WHITE][i % 5]);
  p.box(-8, -8, 7, 7, -4, 15, R.wood, 2, (q, a) => (q !== "top" && a % 5 === 0 ? GOLD : 0));
  if (f % 2) star(p, 2, 1, 13, WHITE);
}, { frames: 4, fps: 1.5, lamps: [[0, 0, 9, 14]] });
export const figurehead = thing("decor.figurehead", 42, (p, _f, v) => {
  const c = [R.wood, GILT, PEARL][v % 3];
  p.box(-6, -5, 0, 5, 5, 6, R.stone, 2);
  for (let i = 0; i < 22; i++) p.turn(-4 + i * 0.36, 0, 6 + i, 8 + i, () => 4 - i * 0.09, c, 2.3);
  orb(p, 4.6, 0, 27, 3, c, 2.8);
  for (let i = 0; i < 12; i++) p.dot(2 - i * 0.5, 0, 31 - i * 0.7, [R.lamp[1], R.lacquer[2], R.water[3]][v % 3]), p.dot(2 - i * 0.5, 0.6, 30 - i * 0.7, [R.lamp[0], R.lacquer[1], R.water[2]][v % 3]);
});
export const shipwheel = thing("decor.shipwheel", 34, (p, f, v) => {
  p.box(-3, -3, 0, 3, 3, 12, R.wood, 2);
  p.cloth(3, -11, 12, 5, 29, (u, z) => { const [a, b] = [u - 11, z - 12]; const [r, w] = [hypot(a, b), Math.atan2(b, a) + f * 0.2]; return r > 11.4 ? 0 : abs(r - 7.6) < 1.1 ? [R.wood[3], GOLD, R.lacquer[2]][v % 3] : r < 2 ? GOLD : abs(sin(w * 4)) < 1.1 / r ? R.wood[2] : 0; });
}, { frames: 4, fps: 1 });
export const subSign = thing("decor.subsign", 38, (p, _f, v) => {
  base(p);
  p.post(0, 0, 3, 32, STEEL, 2);
  for (const [i, z] of [24, 17, 10].entries()) p.box(i % 2 ? -10 : -2, 1, z, i % 2 ? 2 : 10, 3, z + 5, [R.water, R.lacquer, GILT][(i + v) % 3], 2, (q, a, h) => (q !== "top" && h === z + 2 && a % 2 ? WHITE : 0));
});
export const periscope = thing("decor.periscope", 36, (p, f, v) => {
  base(p, 5, [STEEL, GILT, CORAL][v % 3]);
  p.turn(0, 0, 3, 26, () => 2, [STEEL, GILT, CORAL][v % 3], 2.4, (t) => (abs(t - 0.4) < 0.05 ? WHITE : 0));
  const e = [1, 0, -1, 0][f % 4];
  p.box(-3, -3, 26, 4, 4, 32, [STEEL, GILT, CORAL][v % 3], 2);
  p.turn(e * 3 + 2, 4, 27, 31, () => 2, [R.water[2], MANA, WHITE], 1.4);
}, { frames: 4, fps: 1 });
export const airTank = thing("decor.airtank", 30, (p, f, v) => {
  for (const [i, [x, y]] of [[-5, -2], [1, -3], [6, 1]].entries()) {
    p.turn(x, y, 0, 18, (t) => (t > 0.86 ? 3 - (t - 0.86) * 14 : 3), [[R.water, GILT, R.lacquer], [STEEL, STEEL, GILT], [CORAL, R.foliage, R.water]][v % 3][i], 2.4, (t) => (abs(t - 0.6) < 0.05 ? WHITE : 0));
    p.turn(x, y, 18, 21, () => 1, STEEL, 3);
  }
  bubbles(p, 1, -3, 21, 9, 3, f);
}, SWAY);
export const pressureGauge = thing("decor.gauge", 32, (p, f, v) => {
  p.turn(0, 0, 0, 14, (t) => 3.4 - t, STEEL, 2.2);
  p.cloth(2, -8, 9, 12, 29, (u, z) => { const [a, b] = [u - 8, z - 8]; const r = hypot(a, b); if (r > 8.2) return 0; if (r > 6.8) return GILT[2]; const w = Math.atan2(b, a); const at = 2.4 - [0, 0.3, 0.6, 0.3][f % 4] - (v % 3) * 0.8; return r < 1.4 ? R.bark[0] : abs(w - at) < 0.2 ? R.lacquer[2] : r > 5 && w > -0.4 && w < 0.7 ? R.lacquer[3] : r > 5 && floor(w * 4 + 20) % 2 ? R.stone[2] : WHITE; });
}, { frames: 4, fps: 2 });
export const pump = thing("decor.ballast", 34, (p, f, v) => {
  p.box(-7, -5, 0, 7, 6, 8, [R.water, GILT, R.lacquer][v % 3], 2, (q, a) => (q !== "top" && a % 4 === 0 ? WHITE : 0));
  p.turn(-3, 0, 8, 18, () => 3, STEEL, 2.2);
  const up = [0, 2, 4, 2][f % 4];
  p.turn(-3, 0, 18, 21 + up, () => 1, STEEL, 3);
  p.turn(-3, 0, 21 + up, 23 + up, () => 2.6, GILT, 3);
  p.turn(4, 1, 8, 13, () => 2, GILT, 2.4);
  bubbles(p, 4, 1, 13, 14, 4, f);
}, { frames: 4, fps: 4 });
export const gliderNet = thing("decor.fishnet", 34, (p, _f, v) => {
  for (const x of [-8, 8]) p.post(x, 0, 0, 28, R.wood, 2);
  p.cloth(0, -8, 9, 5, 28, (u, z) => ((u + z) % 4 === 0 || (u - z + 40) % 4 === 0 ? [R.sand[3], R.water[4], R.stone[4]][v % 3] : 0));
  fish(p, -2, 1, 17, CORAL[2]);
  fish(p, 3, 1, 10, GOLD, true);
});
export const mosaic = thing("decor.shellmosaic", 10, (p, _f, v) => {
  p.box(-8, -8, 0, 8, 8, 1, R.stone, 3, (q, x, y) => { if (q !== "top") return 0; const r = hypot(x + 0.5, y + 0.5); const w = Math.atan2(y + 0.5, x + 0.5); return r > 7.6 ? R.stone[2] : floor(w * 4 + 20 + r * (v + 1) * 0.3) % 2 ? [CORAL[3], R.water[4], MANA][v % 3] : r < 2 ? GOLD : PEARL[3]; });
});
export const fishBowl = thing("decor.fishbowl", 32, (p, f, v) => {
  p.turn(0, 0, 0, 10, (t) => 5 - t * 2, [STEEL, CORAL, GILT][v % 3], 2.4);
  orb(p, 0, 0, 9, 8, GLASS, 1.7, (t, q) => (t > 0.86 ? WHITE : q < -0.4 && q > -0.6 && t > 0.4 ? WHITE : t < 0.2 ? R.sand[3] : 0));
  fish(p, -2 + (f % 4), 3, 16, [CORAL[2], GOLD, ROSE][v % 3], f > 1);
}, { frames: 4, fps: 1.5 });
export const drumJelly = thing("decor.jellydrum", 30, (p, f, v) => {
  for (const [i, x] of [-6, 1, 7].entries()) {
    const h = 9 + i * 3;
    p.turn(x, i * 2 - 2, 0, h, () => 3.2, [STEEL, INK, PEARL][v % 3], 2.4, (t) => (t < 0.12 || t > 0.86 ? GOLD : 0));
    p.turn(x, i * 2 - 2, h, h + 4 + ((f + i) % 4 === 0 ? -1 : 0), (t) => 3.6 * sqrt(max(0, 1 - t * t)), [R.tile[3], [MANA, ROSE, GOLD][i], WHITE], 1.2);
  }
}, { frames: 4, fps: 4 });
export const messagePost = thing("decor.bottlepost", 34, (p, _f, v) => {
  p.post(0, 0, 0, 14, R.wood, 2);
  p.turn(0, 0, 14, 28, (t) => (t < 0.66 ? 4.6 : 4.6 - (t - 0.66) * 9), [R.foliage[1], R.foliage[3], R.foliage[4], WHITE], 1.6, (_t, q) => (abs(q + 0.45) < 0.09 ? WHITE : abs(q - 0.05) < 0.24 ? R.sand[4] : 0));
  p.turn(0, 0, 28, 31, () => 1.7, R.wood, 3);
  p.dot(3, 3, 20, [ROSE, GOLD, MANA][v % 3]);
});
export const shellCart = thing("decor.shellcart", 40, (p, _f, v) => {
  const c = [CORAL, R.water, GILT][v % 3];
  for (const x of [7, 25]) p.turn(x, 13, 0, 7, () => 3, STEEL, 2);
  p.box(3, 3, 5, 29, 13, 13, c, 2, (q, a) => (q !== "top" && (a >> 2) % 2 ? WHITE : 0));
  for (let i = 0; i < 6; i++) p.turn(7 + (i % 3) * 8, 5 + (i >> 1) * 2, 13, 16, (t) => 2.6 * (1 - t) + 0.4, REEFS[(i + v) % 5], 2.8);
  for (const x of [4, 28]) p.post(x, 4, 13, 26, STEEL, 2);
  scallop(p, 16, 4, 22, 10, c);
}, { size: [2, 1] });

// Gardens

export const coralFence = rail("decor.coralfence", (p, v) => { for (const x of [-6, 0, 6]) coral(p, x, 0, 0, 13, REEFS[v % 3], x + 9); });
export const ribFence = rail("decor.ribfence", (p, v) => {
  for (const x of [-6, 0, 6]) for (let i = 0; i < 14; i++) p.box(round(x - 1 + sin((i / 14) * PI) * 2), -1, i, round(x + 1 + sin((i / 14) * PI) * 2), 1, i + 1, [PEARL, STEEL, GILT][v % 3], 2);
  p.box(-8, 0, 5, 8, 1, 7, [PEARL, STEEL, GILT][v % 3], 2);
});
export const pipeFence = rail("decor.pipefence", (p, v) => {
  for (const x of [-6, 6]) p.turn(x, 0, 0, 13, () => 1.8, [STEEL, GILT, CORAL][v % 3], 2.4);
  for (const z of [4, 9]) p.box(-8, -1, z, 8, 1, z + 2, [STEEL, GILT, CORAL][v % 3], 3, (q, a) => (q !== "top" && (a + 8) % 5 === 0 ? R.stone[1] : 0));
});
export const pearlFence = rail("decor.pearlfence", (p, v) => {
  for (const x of [-6, 6]) (p.post(x, 0, 0, 10, [CORAL, INK, STEEL][v % 3], 2), orb(p, x, 0, 10, 2.4, [R.sand[3], WHITE, WHITE], 2));
  for (let x = -8; x < 9; x += 2) p.dot(x, 0, 7 - sin(((x + 8) / 16) * PI) * 3, WHITE), p.dot(x + 1, 0, 7 - sin(((x + 9) / 16) * PI) * 3, R.sand[3]);
});
export const bulkhead = rail("decor.bulkhead", (p, v) => p.box(-8, -3, 0, 8, 3, 18, [STEEL, BASALT, INK][v % 3], 2, (q, a, z) => (q === "top" ? 0 : z > 15 || z < 2 ? (floor((a + z + 40) / 3) % 2 ? GOLD : R.bark[0]) : a % 6 === 0 ? R.stone[1] : hypot(((a + 48) % 6) - 3, z - 9) < 1.4 ? R.stone[4] : 0)));
export const glassBridge = thing("decor.glassbridge", 44, (p) => {
  const arch = (x: number) => 2 + 13 * sin((max(0, Math.min(80, x)) / 80) * PI);
  for (let x = 0; x < 80; x += 8) p.cast(x, 4, arch(x + 4) - 4, x + 8, 28, arch(x + 4));
  p.field(0, 80, 5, 27, arch, 3, (x, _y, d) => (d ? R.stone[2] : x % 9 === 0 ? WHITE : R.water[4]));
  for (let x = 4; x < 80; x += 12) for (let a = 0; a <= 30; a++) { const w = (a / 30) * PI; p.dot(x, 16 + cos(w) * 11, arch(x) + sin(w) * 13, a % 8 ? R.stone[4] : WHITE); }
}, { size: [5, 2] });
export const whaleBridge = thing("decor.whalebridge", 40, (p) => {
  p.field(0, 64, 5, 12, (x) => 5 + sin((x / 64) * PI) * 4, 3, (x, y, d) => (d ? PEARL[1] : x % 6 === 0 ? PEARL[1] : y === 5 || y === 11 ? WHITE : PEARL[3]));
  for (let x = 6; x < 62; x += 9) for (const e of [-1, 1]) for (let i = 0; i < 16; i++) p.dot(x, 8 + e * (4 + sin(i * 0.2) * 3.4), 6 + sin((x / 64) * PI) * 4 + i, i % 5 ? WHITE : PEARL[2]);
}, { size: [4, 1] });
export const shellPavilion = thing("building.shellpavilion", 74, (p, f, v) => {
  const k = ((v % 4) + 1) as Deep;
  p.turn(16, 16, 0, 4, () => 15, MAIN[k], 2.6, (t) => (t > 0.7 ? TRIM[k][2] : 0));
  for (const [x, y] of [[6, 6], [26, 6], [6, 26], [26, 26]]) p.turn(x, y, 4, 28, () => 1.7, TRIM[k], 2.6);
  orb(p, 16, 16, 8 + bobOf(f), 4, [R.sand[3], WHITE, WHITE], 2);
  crown(p, k, 16, 16, 28, 11, 28, v, f);
}, { size: [2, 2], ...SWAY, room: 16, lamps: [[16, 16, 14, 34]] });
export const tidePool = thing("decor.tidepool", 24, (p, f, v) => {
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + 3.9; p.turn(24 + cos(a) * 20, 24 + sin(a) * 20, 0, 3 + (i % 3) * 2, () => 3.6, R.stone, 2.4); }
  p.iso.top(2, 4, 44, 4, 44, (x, y) => { const r = hypot(x - 24, y - 24); return r > 18 ? 0 : (round(r * 1.2) - f + 40) % 7 === 0 ? R.water[5] : hash(x >> 1, y >> 1, v) > 0.95 ? WHITE : R.water[r > 12 ? 4 : 3]; });
  for (let i = 0; i < 5; i++) (coral(p, 14 + ((i * 11) % 22), 12 + ((i * 7) % 24), 2, 8 + (i % 3) * 3, REEFS[(i + v) % 5], i));
  fish(p, 26 + f, 30, 4, GOLD);
}, { size: [3, 3], ...SWAY });
export const seaFountain = thing("decor.whalefountain", 50, (p, f, v) => {
  p.turn(16, 16, 0, 5, () => 14, [PEARL, STEEL, INK][v % 3], 2.6);
  p.turn(16, 16, 5, 6, () => 12, R.water, 3.6);
  p.field(8, 26, 11, 22, (x, y) => { const e = hypot((x - 16.5) / 9, (y - 16) / 5); return e > 1 ? NaN : 6 + sqrt(1 - e * e) * 10; }, 5, (x, _y, d) => (d > 2 ? WHITE : x > 21 ? R.water[1] : R.water[2]));
  p.dot(22, 20, 11, WHITE);
  for (let i = 0; i < 26; i++) { const t = ((i * 5 + f * 2) % 13) / 13; const a = (i / 26) * PI * 2; p.dot(14 + cos(a) * t * 9, 16 + sin(a) * t * 9, 17 + sin(t * PI) * 18 - t * 8, i % 3 ? R.water[4] : WHITE); }
}, { size: [2, 2], frames: 4, fps: 6 });
export const coralArch = thing("decor.coralarch", 46, (p, _f, v) => {
  const c = REEFS[v % 3];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * PI; p.turn(16 - cos(a) * 13, 8, round(sin(a) * 32), round(sin(a) * 32) + 4, () => 3 + sin(i * 1.3) * 0.7, c, 2.4); }
  for (let i = 1; i < 9; i++) coral(p, 16 - cos((i / 9) * PI) * 14, 8, sin((i / 9) * PI) * 33 + 2, 8, REEFS[(v + i) % 5], i);
}, { size: [2, 1] });
export const bubbleCurtain = thing("decor.bubblecurtain", 50, (p, f, v) => {
  p.box(3, 10, 0, 29, 20, 4, [STEEL, INK, GILT][v % 3], 2);
  for (let i = 0; i < 40; i++) { const z = 5 + ((i * 11 + f * 5) % 40); const [x, y] = p.at(5 + ((i * 7) % 24), 15, z); const c = [WHITE, R.water[5], [MANA, ROSE, GOLD][v % 3]][i % 3]; p.c.set(x, y, c); if (i % 2) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) p.c.set(x + a, y + b, c); }
}, { size: [2, 2], frames: 4, fps: 6 });
export const kelpTopiary = thing("decor.kelptopiary", 40, (p, _f, v) => {
  p.box(-5, -5, 0, 5, 5, 5, PEARL, 2);
  if (v % 3 === 0) { orb(p, 0, 0, 5, 6, R.foliage, 3); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) p.turn(e * (5 + i * 0.7), -e * 1, 9 + i, 12 + i, () => 1.8 + (i > 5 ? 1.2 : 0), R.foliage, 3); } // a crab
  else if (v % 3 === 1) { for (let i = 0; i < 22; i++) p.turn(sin(i * 0.3) * 3.4, 0, 5 + i, 7 + i, () => 1.6 + sin((i / 22) * PI) * 2.6, R.foliage, 3); orb(p, 2, 0, 26, 3.4, R.foliage, 3); } // a seahorse
  else { p.turn(0, 0, 5, 26, (t) => 7 * sqrt(max(0, 1 - t * t)) + 1, R.foliage, 3); for (let i = 0; i < 6; i++) kelp(p, cos(i) * 5, sin(i) * 5, 4, 8, i); }
});
export const netSwing = thing("decor.netswing", 44, (p, f, v) => {
  for (const x of [3, 29]) p.post(x, 8, 0, 34, [PEARL, STEEL, INK][v % 3], 2);
  p.box(2, 7, 32, 31, 9, 35, [PEARL, STEEL, INK][v % 3], 2);
  const s = [-2, 0, 2, 0][f % 4];
  p.field(6, 27, 4 + s, 12 + s, (x) => 10 + ((x - 16) / 10) ** 2 * 14, 1, (x, y) => ((x + y) % 3 === 0 || (x - y + 60) % 3 === 0 ? [ROSE, GOLD, MANA][v % 3] : R.sand[3]));
}, { size: [2, 1], ...SWAY });
/** Garden of each district. */
export const seaBed = (k: Deep) => thing(`decor.seabed${k}`, 34, (p, f, v) => {
  p.turn(16, 16, 0, 4, () => 14, MAIN[k], 2.4, (t) => (t > 0.6 ? TRIM[k][2] : 0));
  p.turn(16, 16, 4, 5, () => 12, k === 4 ? BASALT : R.sand, 3);
  for (let i = 0; i < 12; i++) {
    const [r, a] = [sqrt(i / 12) * 9.4, i * 2.4 + v + 3.9];
    const [x, y] = [16 + cos(a) * r, 16 + sin(a) * r];
    if (k === 1) coral(p, x, y, 5, 12 + (i % 3) * 3, REEFS[(i + v) % 5], i);
    else if (k === 2) kelp(p, x, y, 5, 10 + (i % 4) * 3, f, i, [R.foliage, R.crop, R.maple][(i + v) % 3]);
    else if (k === 3) i % 2 ? orb(p, x, y, 5 + (i % 3) * 2, 2.4, same([MANA, ROSE, GOLD][(i + v) % 3]), 1) : crown(p, 3, x, y, 10, 2.6, 9, i, f);
    else (p.turn(x, y, 5, 10 + (i % 4) * 2, () => 1.4, i % 3 ? PEARL : BASALT, 2.4), p.turn(x, y, 10 + (i % 4) * 2, 13 + (i % 4) * 2, (t) => 2 - t, i % 3 ? R.lacquer : FIRE, i % 3 ? 2.6 : 1));
  }
}, { size: [2, 2], ...SWAY, lamps: k > 2 ? [[16, 16, 10, 24]] : [] });

/** Fish that are kept like sheep, behind nets. */
export const fishPen = thing("building.fishpen", 40, (p, f, v) => {
  p.box(1, 1, 0, 47, 47, 2, R.sand, 2, (q, x, y) => (q === "top" && hash(x >> 1, y >> 1, v) > 0.9 ? R.sand[1] : 0));
  const net = (y: number) => p.cloth(y, 2, 46, 2, 18, (u, z) => ((u + z) % 5 === 0 || (u - z + 40) % 5 === 0 ? R.water[5] : 0));
  net(3);
  for (let i = 0; i < 12; i++) fish(p, 8 + ((i * 13 + f * 2) % 32), 8 + ((i * 7) % 32), 6 + ((i * 5) % 12), [CORAL[2], GOLD, R.water[4], ROSE][(i + v) % 4], i % 2 > 0);
  for (const [x, y] of [[8, 38], [38, 10], [22, 24]]) kelp(p, x, y, 2, 12, f, x);
  net(45);
  for (const [x, y] of [[3, 3], [45, 3], [3, 45], [45, 45]]) (p.post(x, y, 0, 20, STEEL, 2), orb(p, x, y, 20, 2.4, [R.lacquer, GILT, R.water][v % 3], 2.4));
}, { size: [3, 3], ...SWAY });
/** The bones of a whale, where a whole small world grows. */
export const whaleFall = thing("building.whalefall", 60, (p, f, v) => {
  p.turn(24, 24, 0, 2, () => 22, R.sand, 2.6);
  for (let x = 8; x < 40; x += 5) for (const e of [-1, 1]) for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const h = 30 * sin(((x - 2) / 44) * PI);
    p.box(x, round(24 + e * sin(t * PI * 0.62) * 15), round(2 + t * h * 1), x + 2, round(24 + e * sin(t * PI * 0.62) * 15) + 2, round(3 + t * h), PEARL, 3);
  }
  p.field(5, 44, 22, 27, (x) => 3 + 31 * sin(((x - 2) / 44) * PI), 3, (x, _y, d) => (d ? PEARL[1] : x % 5 < 2 ? WHITE : PEARL[3]));
  orb(p, 42, 24, 2, 7, PEARL, 2.6, (t, q) => (hypot(q - 0.3, t - 0.6) < 0.16 ? R.bark[0] : 0));
  for (const [x, y] of [[12, 40], [24, 42], [36, 38]]) coral(p, x, y, 2, 13, REEFS[(x + v) % 5], x);
  for (let i = 0; i < 4; i++) fish(p, 12 + i * 8 + f, 34, 12 + (i % 2) * 9, [GOLD, ROSE, MANA, CORAL[2]][i]);
}, { size: [3, 3], ...SWAY, room: 14 });

// Lamps

export const seaLamp = (k: Deep, kind: "post" | "bowl" | "float"): Turned => thing(`light.sea${kind}${k}`, 52, (p, f, v) => {
  const s = v ? [GOLD, MANA, ROSE][v % 3] : SPARK[k];
  if (kind === "post") {
    p.turn(0, 0, 0, 4, (t) => 4 - t * 1.6, MAIN[k], 2.4);
    p.turn(0, 0, 4, 22, () => 1.3, TRIM[k], 2.4);
    p.turn(0, 0, 22, 30, () => 3.4, PAPER_LIT, 1.6, (_t, a) => (abs((a * 2 + 9) % 1) < 0.2 ? s : 0));
    crown(p, k, 0, 0, 30, 3.8, 12, v, f);
  } else if (kind === "bowl") {
    p.turn(0, 0, 0, 11, (t) => 4 - t * 2, MAIN[k], 2.4);
    p.turn(0, 0, 11, 16, (t) => 2 + t * 6, TRIM[k], 2.4);
    if (k === 1) orb(p, 0, 0, 14, 5, [R.sand[3], WHITE, WHITE], 2);
    else if (k === 2) dome(p, 0, 0, 16, 7, 9, v);
    else if (k === 3) for (let i = 0; i < 6; i++) orb(p, cos(i) * 4, sin(i) * 4, 14 + ((i + f) % 3), 2, same(i % 2 ? s : MANA), 1);
    else p.turn(0, 0, 15, 27 + (f % 3), (t) => 5 * (1 - t) ** 0.8 * (0.7 + t) + 0.3, [FIRE[0], FIRE[1], FIRE[2]], 1.2);
  } else {
    const z = 14 + bobOf(f);
    p.line([0, 0, 0], [0, 0, z], R.stone[2]);
    if (k === 1) scallop(p, 0, 0, z, 8, REEFS[v % 3]), orb(p, 0, 3, z + 3, 3, same(s), 1);
    else if (k === 2) orb(p, 0, 0, z, 6, [R.water[3], R.water[5], WHITE], 1.4, (t, a) => (hypot(a, t - 0.45) < 0.24 ? s : 0));
    else if (k === 3) crown(p, 3, 0, 0, z + 5, 6, 15, v, f);
    else (p.turn(0, 0, z, z + 12, () => 4, GILT, 2, (t, a) => (t > 0.2 && t < 0.8 && abs((a * 2 + 9) % 1) > 0.25 ? FIRE[(f + floor(t * 4)) % 3] : 0)), p.turn(0, 0, z + 12, z + 15, (t) => 5 - t * 3, GILT, 2.4));
  }
}, { ...SWAY, lamps: [[0, 0, 24, 40]] });
export const angler = thing("light.angler", 40, (p, f, v) => {
  orb(p, -1, 0, 4, 7, [INK, R.lacquer, R.water][v % 3], 2, (t, q) => (t > 0.28 && t < 0.42 && q > -0.6 ? (floor(q * 11 + 20) % 2 ? WHITE : R.bark[0]) : hypot(q - 0.25, t - 0.64) < 0.13 ? GOLD : 0));
  for (let i = 0; i < 12; i++) p.dot(i * 0.7, 3, 18 + sin(i * 0.28) * 8, R.tile[3]);
  orb(p, 8, 3, 15 + bobOf(f), 3, same([MANA, GOLD, ROSE][v % 3]), 1);
}, { ...SWAY, lamps: [[8, 3, 18, 40]] });
export const plankton = thing("light.plankton", 44, (p, f, v) => {
  p.turn(0, 0, 0, 4, (t) => 5 - t * 2, INK, 2);
  sparks(p, 0, 0, 7, 5, 32, 16, f, [[MANA, ROSE, GOLD][v % 3], WHITE]);
}, { frames: 4, fps: 4, lamps: [[0, 0, 20, 40]] });
export const buoy = thing("light.buoy", 40, (p, f, v) => {
  const b = bobOf(f);
  p.turn(0, 0, b, b + 7, (t) => 5 + sin(t * PI) * 2, [R.lacquer, GILT, R.water][v % 3], 2.4, (t) => (abs(t - 0.5) < 0.12 ? WHITE : 0));
  for (const [x, y] of [[-4, 0], [4, 0], [0, 4]]) p.line([x, y, b + 7], [0, 0, b + 22], STEEL[2]);
  orb(p, 0, 0, b + 21, 3, f % 2 ? same(GOLD) : same([ROSE, MANA, ROSE][v % 3]), 1);
}, { ...SWAY, lamps: [[0, 0, 24, 36]] });
export const lampString = thing("light.pearlstring", 44, (p, _f, v) => {
  for (const x of [3, 61]) p.post(x, 8, 0, 34, [STEEL, CORAL, INK][v % 3], 2);
  for (let i = 0; i <= 58; i++) p.dot(3 + i, 8, 34 - sin((i / 58) * PI) * 9, i % 2 ? WHITE : R.sand[3]);
  for (let i = 1; i < 8; i++) orb(p, 3 + i * 7.25, 8, 28 - sin((i / 8) * PI) * 9, 2.6, same([[GOLD, WHITE], [ROSE, GOLD], [MANA, ROSE]][v % 3][i % 2]), 1);
}, { size: [4, 1], lamps: [[16, 8, 22, 28], [32, 8, 20, 28], [48, 8, 22, 28]] });
export const searchlight = thing("light.searchlight", 46, (p, f, v) => {
  p.turn(0, 0, 0, 10, (t) => 5 - t * 2, STEEL, 2.2);
  p.box(-4, -4, 10, 4, 4, 17, [R.lacquer, GILT, R.water][v % 3], 2);
  const e = [0, 1, 2, 1][f % 4];
  for (let i = 0; i < 26; i++) for (let a = -i / 5 - 1; a <= i / 5 + 1; a++) if ((i + round(a) + 99) % 2) p.dot(4 + i * 0.4 + a * 0.7, 4 - a * 0.7, 14 + i * (0.8 + e * 0.12), i % 5 ? R.lamp[2] : WHITE);
}, { ...SWAY, lamps: [[4, 4, 16, 44]] });
export const glowTunnel = thing("light.glowtunnel", 34, (p, _f, v) => {
  tunnel(p, 0, 48, 8, 0, 7, ((v % 3) + 1) as Deep);
  for (let x = 6; x < 48; x += 9) orb(p, x, 8, 10, 1.6, same([GOLD, MANA, ROSE][v % 3]), 1);
}, { size: [3, 1], lamps: [[8, 8, 10, 24], [24, 8, 10, 24], [40, 8, 10, 24]] });
