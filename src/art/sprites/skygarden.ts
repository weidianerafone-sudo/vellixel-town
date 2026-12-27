import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { orb, SHINE, sparks } from "./glade";
import { bolt, BOWS, crown, FLUFF, GILT, MAIN, puff, SPARK, TRIM, WHITE, type Sky } from "./heavens";
import { draw, shrub, type Ramp } from "./homes";
import { cap, crystal, crown as leaves, GEMS, GOLD, MANA, ROSE } from "./moon";

/** What grows, stands about and shines above the clouds. */

const { sin, cos, PI, hypot, abs, sqrt, max, min, floor, round } = Math;
type Lamps = [number, number, number, number][];
export type Turned = (v: number, mirror: boolean) => Sprite;
export type More = { frames?: number; fps?: number; room?: number; size?: [number, number]; lamps?: Lamps };
export const thing = (key: string, height: number, fn: (p: Pen, f: number, v: number) => void, { size = [1, 1], lamps = [], ...more }: More = {}): Turned =>
  (v, mirror) => draw(key, size, height, mirror, lamps, (p, f) => fn(p, f, v), more);
export const SWAY = { frames: 4, fps: 3 };
const bobOf = (f: number) => [0, 1, 2, 1][f % 4];
export const same = (c: number): Ramp => [c, c, WHITE];
/** A star of five pixels, or nine. */
export const star = (p: Pen, x: number, y: number, z: number, c: number, big = false) => {
  const [sx, sy] = p.at(x, y, z);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (abs(a) + abs(b) <= (big ? 2 : 1)) p.c.set(sx + a, sy + b, a || b ? c : WHITE);
  if (big) for (const [a, b] of [[0, -3], [3, 0], [-3, 0]]) p.c.set(sx + a, sy + b, c);
};
const trunk = (p: Pen, h: number, r: number, ramp: Ramp = R.bark) => p.turn(0, 0, 0, h, (t) => r - t * r * 0.4 + (1 - t) ** 5 * 2, ramp, 2.3);
/** Half a ring that stands across the way, in the colours of the rainbow. */
const bow = (p: Pen, x: number, y: number, z: number, r: number, band = 1.3, cut = 0) => p.cloth(y, round(x - r), round(x + r + 1), round(z), round(z + r + 1), (u, q) => {
  const i = floor((r - hypot(u - r, q)) / band);
  return i >= 0 && i < 6 && q >= cut ? BOWS[i] : 0;
});

// Trees

export const cloudTree = thing("tree.cloudtree", 64, (p, f, v) => {
  trunk(p, 28, 2.8, [R.stone, R.wood, R.tile][v % 3]);
  const c = FLUFF[([2, 1, 3] as const)[v % 3]];
  for (const [i, [x, y, z, r]] of [[-8, 1, 24, 7], [8, -1, 26, 7], [1, 8, 23, 6], [0, -4, 34, 8], [4, 4, 33, 6]].entries()) orb(p, x, y, z + ((f + i) % 4 === 0 ? 1 : 0), r, c, 2.8);
}, { ...SWAY, room: 14 });
export const sunTree = thing("tree.suntree", 68, (p, f, v) => {
  trunk(p, 30, 2.6, R.wood);
  leaves(p, 0, 0, 26, 13, [GILT, R.maple, R.sakura][v % 3], v + 3);
  for (let i = 0; i < 6; i++) orb(p, cos(i * 2.4) * 11, sin(i * 2.4) * 9 + 3, 26 + ((i * 7) % 18), 2.6, [FIRE[0], FIRE[1], FIRE[2]], 1.2 + ((f + i) % 4 === 0 ? 0.6 : 0));
}, { ...SWAY, room: 14, lamps: [[0, 0, 38, 34]] });
export const bowTree = thing("tree.bowtree", 66, (p, _f, v) => {
  trunk(p, 26, 2.4);
  for (let i = 0; i < 6; i++) p.turn(0, 0, 20 + i * 7, 29 + i * 7, (t) => (15 - i * 2.2) * sqrt(max(0.03, 1 - t)) + 0.4, [BOWS[(i + v) % 6], BOWS[(i + v) % 6], WHITE], 0.9, (t, a) => (hash(round(a * 9), round(t * 5), i) > 0.8 ? WHITE : 0));
}, { room: 14 });
export const starfall = thing("tree.starfall", 72, (p, f, v) => {
  trunk(p, 44, 2.8, R.tile);
  leaves(p, 0, 0, 40, 11, [R.tile, R.water, R.sakura][v % 3], v);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    const long = 20 + hash(i, v, 1) * 16;
    for (let k = 0; k < long; k++) if (k % 2 === 0) p.dot(cos(a) * 12, sin(a) * 12, 48 - k, (k / 2 + f) % 5 === 0 ? WHITE : R.tile[3]);
    star(p, cos(a) * 12, sin(a) * 12, 48 - long, i % 3 ? GOLD : MANA);
  }
}, { ...SWAY, room: 16, lamps: [[0, 0, 34, 36]] });
export const thunderTree = thing("tree.thundertree", 70, (p, f, v) => {
  trunk(p, 30, 3, [R.stone, R.tile, R.bark][v % 3]);
  for (const [x, y, z] of [[-9, 2, 34], [9, -1, 36], [2, 8, 30]]) p.line([0, 0, 18], [x, y, z], R.stone[1]);
  for (const [x, y, z, r] of [[-9, 2, 30, 6], [9, -1, 32, 6], [2, 8, 27, 5.6], [0, 0, 38, 8]]) orb(p, x, y, z, r, FLUFF[4], 2.4);
  if (f !== 2) bolt(p, -7 + f * 5, 8, 31, 12);
  if (f === 1) bolt(p, 10, 3, 34, 9);
}, { ...SWAY, room: 14 });
export const featherTree = thing("tree.feathertree", 64, (p, f, v) => {
  trunk(p, 30, 2.4, R.wood);
  const c = [R.plaster, R.sakura, R.water][v % 3];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + (i % 2) * 0.2;
    const up = i % 2 ? 16 : 6;
    for (let k = 0; k < 15; k++) {
      const [x, y, z] = [cos(a) * k, sin(a) * k, 30 + up * sin((k / 15) * 2.2) - k * 0.3 + (k > 10 && f % 2 ? 1 : 0)];
      for (let e = -2; e <= 2; e++) p.dot(x - sin(a) * e * 0.7, y + cos(a) * e * 0.7, z - abs(e), e ? (k % 3 ? c[3] : c[2]) : R.lamp[1]);
    }
  }
  p.cast(-9, -9, 28, 9, 9, 40);
}, { ...SWAY, room: 14 });
export const balloonTree = thing("tree.balloontree", 72, (p, f, v) => {
  trunk(p, 24, 2.4);
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = [cos(i * 2.4) * (4 + i), sin(i * 2.4) * (4 + i), 56 - i * 3.6 + ((f + i) % 4 === 0 ? 1 : 0)];
    p.line([0, 0, 22], [x, y, z], R.stone[3]);
    p.turn(x, y, round(z), round(z) + 10, (t) => 4.2 * sqrt(max(0.05, 1 - (t * 1.7 - 0.9) ** 2)), [R.lacquer, R.water, R.lamp, R.foliage, R.sakura][(i + v) % 5], 3, (t, a) => (t > 0.6 && a > 0.3 && a < 0.6 ? WHITE : 0));
  }
}, { ...SWAY, room: 16 });
export const dawnCherry = thing("tree.dawncherry", 66, (p, f, v) => {
  trunk(p, 26, 3);
  for (const [i, [x, y, z, r]] of [[-9, 0, 22, 8], [9, 1, 21, 8], [0, 0, 32, 10], [-1, 8, 22, 7]].entries()) {
    p.line([0, 0, 16], [x, y, z], R.bark[1]);
    leaves(p, x, y, z, r, [[R.lacquer[2], R.lacquer[3], R.sakura[4], R.sakura[5], WHITE], [R.lamp[0], R.sand[2], R.sand[3], R.sand[4], WHITE], R.lacquer][v % 3], v + i);
  }
  sparks(p, 0, 0, 14, 2, 24, 8, f, [ROSE, R.sakura[5]]);
}, { ...SWAY, room: 14 });

// Flowers and stones

export const spots = (n: number, v: number): [number, number][] => Array.from({ length: n }, (_, i) => [-8 + ((i * 7 + v) % 17), -8 + ((i * 11 + v * 3) % 17)]);
/** A tuft of stems with something on top of each. */
export const tuft = (key: string, height: number, n: number, tall: number, top: (p: Pen, x: number, y: number, z: number, i: number, v: number, f: number) => void, more: More = {}, stem: (v: number) => number = () => R.foliage[3]) =>
  thing(key, height, (p, f, v) => {
    for (const [i, [x, y]] of spots(n, v).sort((a, b) => a[0] + a[1] - b[0] - b[1]).entries()) {
      const h = round(tall * (0.6 + hash(i, v, 5) * 0.4));
      for (let k = 0; k < h; k++) p.dot(x, y, k, stem(v));
      if (i % 2) p.dot(x + 1, y, h * 0.4, R.foliage[4]);
      top(p, x, y, h, i, v, f);
    }
  }, more);
export const cloudBush = thing("nature.cloudbush", 20, (p, _f, v) => {
  for (const [x, y, r] of [[-4, -2, 5], [4, -1, 4.4], [0, 5, 4]]) orb(p, x, y, 0, r, FLUFF[([2, 1, 4] as const)[v % 3]], 2.8);
  for (const [x, y, z] of [[-3, 3, 6], [5, 3, 5], [0, 9, 4], [-6, 2, 3]]) p.dot(x, y, z, [ROSE, GOLD, MANA][v % 3]);
});
export const sunDisc = tuft("nature.sundisc", 34, 4, 20, (p, x, y, z, i, v) => {
  const [sx, sy] = p.at(x, y, z + 2);
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
    const r = hypot(a, b);
    if (r < 2.2) p.c.set(sx + a, sy + b, R.wood[1]);
    else if (r < 3.4 || (r < 5.2 && (floor((Math.atan2(b, a) / PI) * 6 + 12 + i) & 1) === 0)) p.c.set(sx + a, sy + b, r > 4 ? [FIRE[1], ROSE, MANA][v % 3] : GOLD);
  }
});
export const bowTulip = tuft("nature.bowtulip", 20, 9, 9, (p, x, y, z, i, v) => p.turn(x, y, z, z + 5, (t) => 1.6 + (t > 0.7 ? 0.4 : 0), [BOWS[(i + v) % 6], BOWS[(i + v) % 6], WHITE], 1));
export const starGrass = tuft("nature.stargrass", 22, 11, 13, (p, x, y, z, i, v) => i % 2 ? p.dot(x, y, z, WHITE) : star(p, x, y, z, [GOLD, MANA, ROSE][v % 3]), { lamps: [[0, 0, 10, 16]] }, () => R.tile[3]);
export const windPoppy = tuft("nature.windpoppy", 20, 8, 11, (p, x, y, z, i, v, f) => p.turn(x + (f % 2) * 0.5, y, z - 1, z + 2, (t) => 0.8 + t * 1.6, [R.lacquer, R.sakura, R.lamp][v % 3], 3, (t, a) => (t > 0.6 && a > 0.2 && a < 0.5 ? WHITE : 0)), { frames: 2, fps: 1.4 });
export const cottonFlower = tuft("nature.cottonflower", 22, 6, 11, (p, x, y, z, i, v) => orb(p, x, y, z - 1, 2, FLUFF[([2, 1, 3] as const)[v % 3]], 3));
export const thunderThistle = tuft("nature.thunderthistle", 26, 6, 13, (p, x, y, z, i, v, f) => {
  orb(p, x, y, z - 2, 2.2, [R.water, R.tile, R.lacquer][v % 3], 2);
  for (const a of [-1, 0, 1]) p.dot(x + a, y - a, z + 3 + (a ? 0 : 1), (i + f) % 4 ? R.water[4] : GOLD);
}, SWAY);
export const featherReed = tuft("nature.featherreed", 30, 8, 20, (p, x, y, z, i, v) => {
  for (let k = 0; k < 8; k++) for (let e = -1; e <= 1; e++) if (k > 1 || !e) p.dot(x + e * 0.5 + k * 0.1, y - e * 0.5, z - k, e ? [R.plaster, R.sakura, R.water][v % 3][3] : R.stone[4]);
});
export const dewLily = tuft("nature.dewlily", 20, 4, 8, (p, x, y, z, i, v) => {
  p.turn(x, y, z, z + 4, (t) => 1 + t * 2, [R.plaster, R.sakura, R.water][v % 3], 3);
  orb(p, x, y, z + 2, 1.6, same(MANA), 1);
}, { lamps: [[0, 0, 8, 14]] });
export const bellVine = thing("nature.bellvine", 34, (p, f, v) => {
  for (let k = 0; k < 80; k++) {
    const t = k / 80;
    p.dot(cos(t * 14) * (6 - t * 3), sin(t * 14) * (6 - t * 3), t * 26, R.foliage[k % 3 ? 3 : 4]);
  }
  for (let i = 0; i < 6; i++) p.turn(cos(i * 2.2) * 6, sin(i * 2.2) * 6, 3 + i * 4, 7 + i * 4, (t) => 2 - t * 1.4 + (f % 4 === i % 4 ? 0.4 : 0), [[R.lamp[0], GOLD, WHITE], [R.water[3], MANA, WHITE], [R.lacquer[3], ROSE, WHITE]][v % 3], 1.4);
}, SWAY);
export const cloudLotus = thing("nature.cloudlotus", 16, (p, _f, v) => {
  for (const [x, y] of [[-4, -2], [4, 1], [-1, 5]]) p.turn(x, y, 0, 2, () => 3, R.foliage, 3);
  p.turn(0, 0, 1, 8, (t) => 2 + t * 4, [R.plaster, R.sakura, R.lamp][v % 3], 2.8, (_t, a) => (floor((a + 1) * 4) % 2 ? 0 : [R.sakura[4], ROSE, WHITE][v % 3]));
  orb(p, 0, 0, 6, 2, same(GOLD), 1.4);
}, { lamps: [[0, 0, 8, 18]] });
export const cloudRock = thing("nature.cloudrock", 20, (p, _f, v) => {
  for (const [x, y, r] of [[-3, 0, 6], [5, 1, 4], [0, 7, 3]]) p.turn(x, y, 0, r + 4, (t) => r * sqrt(max(0.1, 1 - t * t * 0.9)), [R.stone, R.tile, R.sand][v % 3], 2.6, (t, a) => (t > 0.65 ? WHITE : hash(round(a * 5), round(t * 6), v) > 0.85 ? MANA : 0));
});
export const sunstone = thing("nature.sunstone", 28, (p, f, v) => {
  for (const [x, y, h, r] of [[0, -2, 20, 4], [-6, 2, 12, 2.8], [6, 1, 14, 2.8], [1, 6, 9, 2.4]]) p.turn(x, y, 0, h, (t) => r * (t > 0.7 ? (1 - t) * 3.3 : 1), [[FIRE[0], FIRE[1], FIRE[2]], [R.lacquer[2], ROSE, WHITE], [R.foliage[2], R.foliage[4], WHITE]][v % 3], 1.4, (_t, a) => (abs(a) < 0.12 ? WHITE : 0));
  sparks(p, 0, 0, 8, 6, 20, 5, f, [GOLD, WHITE]);
}, { ...SWAY, lamps: [[0, 0, 10, 26]] });
export const skyIslet = thing("nature.skyislet", 52, (p, f, v) => {
  const z = 12 + bobOf(f);
  p.turn(0, 0, z, z + 12, (t) => 1.4 + t * 8, [R.stone, R.tile, R.sand][v % 3], 2);
  p.turn(0, 0, z + 12, z + 15, (t) => 10 - t, R.grass, 3);
  if (v % 3 === 0) (p.post(-1, 0, z + 15, z + 23, R.bark, 2), orb(p, -1, 0, z + 21, 5, R.sakura, 3));
  else if (v % 3 === 1) crown(p, 2, 0, 0, z + 15, 4, 13, v);
  else (p.turn(0, 0, z + 15, z + 21, () => 3.4, R.plaster, 3), cap(p, 0, 0, z + 21, 5, 5, R.lacquer, 1));
  for (let i = 0; i < 9; i++) p.dot(8, 5, z + 12 - i, i % 3 ? R.water[4] : WHITE);
}, SWAY);

// Things that stand about

const pole = (p: Pen, h: number, ramp: Ramp = GILT) => (p.turn(0, 0, 0, 3, () => 3.4, R.stone, 3), p.post(0, 0, 3, h, ramp, 2));
export const cloudBench = thing("decor.cloudbench", 22, (p, _f, v) => {
  const k = ([2, 1, 4] as const)[v % 3];
  for (let x = 5; x < 30; x += 7) puff(p, k, x, 5, 5, 4.4);
  for (let x = 5; x < 30; x += 7) puff(p, k, x, 11, 1, 4);
  for (const x of [2, 30]) puff(p, k, x, 10, 5, 3.4);
}, { size: [2, 1] });
export const skySign = thing("decor.skysign", 40, (p, _f, v) => {
  pole(p, 32, R.wood);
  for (const [i, z] of [25, 18, 11].entries()) p.box(i % 2 ? -9 : -3, 1, z, i % 2 ? 3 : 9, 3, z + 5, [R.lacquer, R.water, R.lamp][(i + v) % 3], 2, (q, a, h) => (q !== "top" && h === z + 2 && a % 2 ? WHITE : 0));
  star(p, 0, 0, 35, GOLD, true);
});
export const vane = thing("decor.weathervane", 44, (p, f, v) => {
  pole(p, 30);
  const w = [6, 8, 6, 3][f % 4];
  p.box(-w, 0, 26, w, 1, 28, R.tile, 3);
  const [x, y] = p.at(0, 0, 32);
  const shape = [["...r..", "yrrr.r", "..rrrr", "..rrr.", "...y.."], [".w.w..", "wwwwww", "wwwwww", "..y..."], ["..yy..", ".yyyyy", "yyyyy.", "..yy..", ".y...."]][v % 3];
  const ink: Record<string, [number, number]> = { r: [R.lacquer[2], R.lacquer[1]], y: [GOLD, R.lamp[0]], w: [WHITE, R.plaster[2]] };
  for (const [j, l] of shape.entries()) for (const [i, c] of [...l].entries()) if (ink[c]) for (const a of [0, 1]) for (const b of [0, 1]) p.c.set(x - 6 + i * 2 + a, y - 8 + j * 2 + b, ink[c][b]);
}, { frames: 4, fps: 2 });
export const windHarp = thing("decor.windharp", 46, (p, f, v) => {
  const c = [GILT, R.water, R.lacquer][v % 3];
  p.box(-8, -2, 0, 9, 3, 3, R.stone, 3);
  p.post(-7, 0, 3, 34, c, 2);
  for (let i = 0; i < 44; i++) p.turn(-7 + i * 0.36, 0, round(34 - (i / 44) ** 2 * 26 + sin(i * 0.12) * 5), round(36 - (i / 44) ** 2 * 26 + sin(i * 0.12) * 5), () => 1.2, c, 2.6);
  for (let i = 1; i < 6; i++) p.line([-7 + i * 2.4, 0, 4], [-7 + i * 2.4, 0, 33 - i * 3], (i + f) % 5 === 0 ? WHITE : MANA);
}, { frames: 4, fps: 5 });
export const starGlobe = thing("decor.starglobe", 40, (p, f, v) => {
  p.turn(0, 0, 0, 9, (t) => 5 - t * 3, R.wood, 2.4);
  orb(p, 0, 0, 10, 8, R.tile, 1.8, (t, a) => (hash(round((a * 3 + f * 0.3) * 4), round(t * 12), v) > 0.88 ? GOLD : 0));
  for (let i = 0; i < 60; i++) { const a = (i / 60) * PI * 2; p.dot(cos(a) * 10, sin(a) * 10 * (cos(a) + sin(a) > 0 ? 1 : 0.2), 18 + cos(a) * 5, [GOLD, MANA, ROSE][v % 3]); }
}, SWAY);
export const sundial = thing("decor.sundial", 24, (p, _f, v) => {
  p.turn(0, 0, 0, 7, (t) => 5 - t * 1.4, R.stone, 3);
  p.turn(0, 0, 7, 9, () => 8, [GILT, R.stone, R.water][v % 3], 3);
  p.iso.top(9, -8, 8, -8, 8, (x, y) => (hypot(x + 0.5, y + 0.5) > 7.4 ? 0 : hypot(x + 0.5, y + 0.5) > 5.6 ? ((x + y) % 3 ? R.wood[1] : GOLD) : y > 0 && abs(x - y) < 1 ? R.stone[2] : WHITE));
  p.line([0, 0, 9], [-3, -3, 17], R.lamp[1]);
  p.line([0.5, 0, 9], [-2.5, -3, 17], R.lamp[0]);
});
export const cloudPost = thing("decor.cloudpost", 34, (p, _f, v) => {
  p.post(0, 0, 0, 15, R.wood, 2);
  p.box(-5, -4, 15, 5, 5, 23, [R.lacquer, R.water, R.lamp][v % 3], 2, (q, a, z) => (q !== "top" && z > 18 && z < 21 && abs(a) < 3 ? R.bark[0] : 0));
  for (const [x, y] of [[-3, -1], [3, 0], [0, 3]]) puff(p, 2, x, y, 22, 3.2);
  for (let i = 0; i < 6; i++) p.dot(6 + i * 0.5, 0, 20 + i, WHITE), p.dot(7 + i * 0.5, 0, 19 + i, R.plaster[2]);
});
export const skyTrumpets = thing("decor.skytrumpets", 42, (p, _f, v) => {
  p.box(-7, -3, 0, 8, 4, 4, R.stone, 3);
  for (const [i, x] of [-5, 0, 5].entries()) {
    for (let k = 0; k < 24 + i * 4; k++) p.dot(x - k * 0.1, 0, 4 + k, GOLD), p.dot(x + 0.6 - k * 0.1, -0.6, 4 + k, R.lamp[0]);
    p.turn(x - 2.4 - i * 0.4, 0, 27 + i * 4, 33 + i * 4, (t) => 1 + t * t * 4, [GILT, R.tile, R.sakura][v % 3], 2.6);
    p.box(x - 3, 1, 14 + i * 3, x + 2, 2, 20 + i * 3, [R.lacquer, R.water, R.foliage][(i + v) % 3], 2);
  }
});
export const starChart = thing("decor.starchart", 40, (p, f, v) => {
  for (const x of [-9, 9]) p.post(x, 0, 0, 30, R.wood, 2);
  p.cloth(1, -9, 10, 8, 30, (u, z) => (z < 1 || z > 20 || u < 1 || u > 17 ? GOLD : hash(u, z, v + 2) > 0.93 ? WHITE : hash(u, z, v + 9) > 0.96 && f % 2 ? GOLD : abs(hypot(u - 9, z - 11) - 6) < 0.5 && (u + z) % 2 ? MANA : R.tile[1]));
}, { frames: 2, fps: 1.5 });
export const rainBarrel = thing("decor.rainbarrel", 40, (p, f, v) => {
  p.turn(0, 0, 0, 14, (t) => 6 + sin(t * PI) * 1.4, R.wood, 2.4, (t) => (abs(t - 0.25) < 0.05 || abs(t - 0.75) < 0.05 ? R.tile[2] : 0));
  p.turn(0, 0, 13, 14, () => 5, R.water, 3.6);
  for (const [x, y, r] of [[-4, 0, 3.6], [4, -1, 3.6], [0, 3, 4]]) puff(p, ([4, 2, 1] as const)[v % 3], x, y, 27, r);
  for (let i = 0; i < 9; i++) p.dot(-4 + i, 2 - (i % 3), 15 + ((i * 5 + 40 - f * 3) % 12), R.water[4]);
}, { frames: 4, fps: 6 });
export const pillowPile = thing("decor.pillowpile", 26, (p, _f, v) => {
  for (const [i, [x, y, z]] of [[-5, -2, 0], [5, -3, 0], [0, 5, 0], [0, 0, 6], [1, 1, 11]].entries()) p.turn(x, y, z, z + 6, (t) => 6.4 * sqrt(max(0.15, 1 - (t * 2 - 1) ** 2)), [R.sakura, R.water, R.plaster, R.lamp][(i + v) % 4], 3.2, (t) => (abs(t - 0.5) < 0.1 ? GOLD : 0));
});
export const kiteStand = thing("decor.kitestand", 56, (p, f, v) => {
  pole(p, 20, R.wood);
  const s = [0, 1, 2, 1][f % 4];
  p.line([0, 0, 20], [6 - s, -6 + s, 40 + s], WHITE);
  const [x, y] = p.at(6 - s, -6 + s, 44 + s);
  for (let a = -7; a <= 7; a++) for (let b = -8; b <= 8; b++) if (abs(a) + abs(b) * 0.85 < 7) p.c.set(x + a, y + b, a === 0 || b === 0 ? WHITE : [[R.lacquer[2], GOLD], [R.water[3], MANA], [R.foliage[3], GOLD]][v % 3][a * b > 0 ? 0 : 1]);
  for (let i = 0; i < 9; i++) p.c.set(x + round(sin(i + f) * 1.4), y + 8 + i, BOWS[i % 6]);
}, { ...SWAY, room: 14 });
export const ribbonPole = thing("decor.ribbonpole", 48, (p, f, v) => {
  pole(p, 38);
  orb(p, 0, 0, 37, 2.6, [ROSE, WHITE, WHITE], 1.4);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 24; k++) {
    const [a, t] = [(i / 6) * PI * 2 + v, k / 24];
    const r = 2 + sin(t * 2.6) * 9;
    p.dot(cos(a + t + sin(t * 5 + f * 1.5) * 0.2) * r, sin(a + t) * r, 37 - k * 1.1, BOWS[i]);
    p.dot(cos(a + t + 0.1 + sin(t * 5 + f * 1.5) * 0.2) * r, sin(a + t + 0.1) * r, 37 - k * 1.1, BOWS[i]);
  }
}, SWAY);
export const moonSwing = thing("decor.moonswing", 46, (p, f, v) => {
  p.box(-9, -2, 0, 10, 3, 2, R.stone, 3);
  p.cloth(0, -13, 14, 3, 32, (u, z) => { const [a, b] = [u - 13, z - 14]; return hypot(a, b) < 13 && hypot(a - 6, b - 3) > 10.4 ? (hypot(a, b) > 12 ? R.lamp[0] : [GOLD, WHITE, MANA][v % 3]) : 0; });
  const s = [-1, 0, 1, 0][f % 4];
  for (const x of [1, 6]) p.line([x + 2, 0, 27], [x + s, 1, 11], R.stone[4]);
  p.box(0 + s, 0, 9, 8 + s, 3, 11, R.wood, 3);
}, { ...SWAY, lamps: [[0, 0, 18, 24]] });
export const bubbler = thing("decor.bubbler", 48, (p, f, v) => {
  p.box(-6, -5, 0, 6, 5, 9, [R.lacquer, R.water, R.foliage][v % 3], 2, (q, a, z) => (q !== "top" && hypot(a, z - 5) < 2.6 ? GOLD : 0));
  p.turn(0, 0, 9, 14, (t) => 2 + t * 2, GILT, 2.6);
  for (let i = 0; i < 7; i++) {
    const z = 15 + ((i * 9 + f * 3) % 27);
    const [x, y] = p.at(sin(i * 2.3 + z * 0.1) * 8, cos(i * 1.7) * 6, z);
    const r = 1.6 + (i % 3);
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (abs(hypot(a, b) - r) < 0.5) p.c.set(x + a, y + b, a < 0 && b < 0 ? WHITE : BOWS[(i + a + 8) % 6]);
  }
}, { frames: 4, fps: 4 });
export const skyNest = thing("decor.skynest", 24, (p, _f, v) => {
  p.turn(0, 0, 0, 7, (t) => 7 + t * 2, R.wood, 2, (t, a) => (hash(round(a * 11), round(t * 5), 3) > 0.6 ? R.wood[3] : hash(round(a * 9), round(t * 6), 5) > 0.75 ? R.bark[1] : 0));
  for (const [i, [x, y]] of [[-3, -2], [4, -1], [0, 4]].entries()) p.turn(x, y, 5, 14, (t) => 3.6 * sqrt(max(0.05, 1 - (t * 1.9 - 0.85) ** 2)), [R.water, R.lamp, R.sakura, R.plaster][(i + v) % 4], 3.2, (t, a) => (hash(round(a * 5), round(t * 6), i) > 0.82 ? GOLD : 0));
});
export const skyDrum = thing("decor.skydrum", 40, (p, _f, v) => {
  for (const x of [-7, 7]) p.line([x, 3, 0], [x * 0.4, -2, 12], R.wood[1]), p.line([x + 0.6, 3, 0], [x * 0.4 + 0.6, -2, 12], R.wood[2]);
  p.box(-7, -5, 9, 8, 4, 24, [R.lacquer, R.water, R.tile][v % 3], 2);
  p.cloth(5, -8, 9, 8, 26, (u, z) => { const [a, b] = [u - 8, z - 8.5]; const r = hypot(a, b); return r > 8 ? 0 : r > 6.6 ? GOLD : r < 4 && (floor((Math.atan2(b, a) / PI) * 3 + r * 0.4 + 6) & 1) ? [R.lacquer[2], R.water[3], R.tile[2]][v % 3] : WHITE; });
  for (const [x, z] of [[-9, 27], [0, 31], [9, 27]]) orb(p, x, 0, z, 2, GILT, 2.6);
});
export const wingStatue = thing("decor.wingstatue", 42, (p, _f, v) => {
  p.box(-5, -5, 0, 6, 6, 8, R.stone, 3, (q, _a, z) => (q !== "top" && z === 6 ? GOLD : 0));
  const c = [R.plaster, GILT, R.tile][v % 3];
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k < 13 - i; k++) p.dot(e * (2 + i * 1.6 + k * 0.1), -e * (2 + i * 1.6) * 0.3, 12 + i * 2.4 + k - (12 - i) * 0.3, k % 4 ? c[3] : c[2]), p.dot(e * (2.6 + i * 1.6), -e * (2 + i * 1.6) * 0.3, 12 + i * 2.4 + k - 3, c[2]);
  p.turn(0, 0, 8, 20, (t) => 3 - t, c, 2.8);
  orb(p, 0, 0, 20, 3, c, 3);
});
export const wishBottle = thing("decor.wishbottle", 36, (p, f, v) => {
  p.turn(0, 0, 0, 20, (t) => (t < 0.7 ? 6.4 : 6.4 - (t - 0.7) * 12), [R.water[2], R.water[3], R.water[5]], 2, (t, a) => (abs(a + 0.5) < 0.1 ? WHITE : t < 0.35 ? [ROSE, GOLD, MANA][v % 3] : 0));
  p.turn(0, 0, 20, 25, () => 2.2, R.wood, 3);
  for (let i = 0; i < 5; i++) star(p, sin(i * 2.4) * 3, 5, 5 + ((i * 4 + f) % 11), GOLD);
}, { ...SWAY, lamps: [[0, 0, 10, 20]] });
export const candyCart = thing("decor.candycart", 42, (p, _f, v) => {
  const c = [R.lacquer, R.water, R.foliage][v % 3];
  for (const x of [7, 25]) p.turn(x, 13, 0, 7, () => 3, R.wood, 2);
  p.box(3, 3, 5, 29, 13, 14, c, 2, (q, a) => (q !== "top" && (a >> 2) % 2 ? WHITE : 0));
  for (const x of [4, 28]) p.post(x, 4, 14, 28, GILT, 2);
  p.field(1, 31, 1, 16, (_x, y) => 28 + (8 - abs(y - 8)) * 0.6, 2, (x, _y, d) => (d ? GOLD : (x >> 2) % 2 ? WHITE : c[2]));
  for (let i = 0; i < 4; i++) (p.post(8 + i * 5, 10, 14, 18, R.wood, 3), puff(p, ([1, 2, 1, 3] as const)[i], 8 + i * 5, 10, 17, 2.4));
}, { size: [2, 1] });

// Gardens

export const rail = (key: string, fn: (p: Pen, v: number) => void) => thing(key, 30, (p, _f, v) => fn(p, v), { room: 6 });
export const cloudFence = rail("decor.cloudfence", (p, v) => { for (const x of [-6, 0, 6]) puff(p, ([2, 1, 4] as const)[v % 3], x, 0, 0, x ? 4 : 5); });
export const goldFence = rail("decor.goldfence", (p, v) => {
  for (const x of [-7, -3, 1, 5]) (p.post(x, 0, 0, 13, [GILT, R.plaster, R.water][v % 3], 2), p.dot(x, 0, 15, GOLD), p.dot(x + 0.5, 0, 14, WHITE));
  for (const z of [3, 10]) p.box(-8, 0, z, 8, 1, z + 1, [GILT, R.plaster, R.water][v % 3], 2);
});
export const bowFence = rail("decor.bowfence", (p, v) => {
  for (const x of [-7, 6]) p.post(x, 0, 0, 8, R.plaster, 3);
  p.cloth(0, -8, 9, 2, 16, (u, z) => { const i = floor((9 - hypot(u - 8, z)) / 1.1); return i >= 0 && i < 6 ? BOWS[(i + v) % 6] : 0; });
});
export const starFence = rail("decor.starfence", (p, v) => {
  p.box(-8, -1, 0, 8, 1, 7, R.tile, 1, (q, a, z) => (q === "top" ? GOLD : hash(a + 9, z, v) > 0.9 ? WHITE : 0));
  for (const x of [-5, 3]) (p.post(x, 0, 7, 12, GILT, 2), star(p, x, 0, 14, [GOLD, MANA, ROSE][v % 3], true));
});
export const stormWall = rail("decor.stormwall", (p, v) => {
  p.box(-8, -3, 0, 8, 3, 13, FLUFF[4], 2, (q, a, z) => (q === "top" ? R.stone[4] : z % 5 === 0 || (a + (z > 5 ? 3 : 0) + 64) % 7 === 0 ? R.stone[1] : 0));
  for (const x of [-5, 5]) puff(p, 4, x, 0, 12, 3.4);
  if (v % 2) bolt(p, 0, 3, 11, 8);
});
export const bowBridge = thing("decor.bowbridge", 46, (p) => {
  const arch = (x: number) => 2 + 17 * sin((max(0, min(80, x)) / 80) * PI);
  for (let x = 0; x < 80; x += 8) p.cast(x, 4, arch(x + 4) - 4, x + 8, 28, arch(x + 4));
  p.field(0, 80, 4, 28, arch, 3, (_x, y, d) => (d ? WHITE : BOWS[floor((y - 4) / 4)]));
  for (const x of [2, 76]) for (const y of [4, 27]) puff(p, 2, x, y, 0, 4.4);
}, { size: [5, 2] });
export const cloudBridge = thing("decor.cloudbridge", 26, (p) => {
  for (let x = 4; x < 64; x += 8) for (const y of [3, 13]) puff(p, 2, x, y, 0, 4);
  p.field(0, 64, 3, 14, (x) => 6 + sin((x / 64) * PI) * 3, 2, (x, y, d) => (d ? R.lamp[0] : x % 6 === 0 ? R.wood[1] : y === 3 || y === 13 ? GOLD : R.sand[3]));
}, { size: [4, 1] });
export const skyPavilion = thing("building.skypavilion", 76, (p, f, v) => {
  const k = ((v % 4) + 1) as Sky;
  for (const [x, y] of [[8, 8], [24, 8], [8, 24], [24, 24], [16, 26], [26, 16]]) puff(p, k, x, y, 0, 6);
  p.turn(16, 16, 6, 9, () => 14, TRIM[k], 3);
  for (const [x, y] of [[7, 7], [25, 7], [7, 25], [25, 25]]) p.turn(x, y, 9, 30, () => 1.6, k === 2 ? R.plaster : TRIM[k], 2.8);
  orb(p, 16, 16, 11 + bobOf(f), 4, same(SPARK[k]), 1.2);
  crown(p, k, 16, 16, 30, 11, 26, v, f);
}, { size: [2, 2], ...SWAY, room: 16, lamps: [[16, 16, 16, 36]] });
export const skyPond = thing("decor.skypond", 30, (p, f, v) => {
  for (let i = 0; i < 16; i++) puff(p, 2, 24 + cos((i / 16) * PI * 2 + 3.9) * 20, 24 + sin((i / 16) * PI * 2 + 3.9) * 20, 0, 4);
  p.iso.top(3, 4, 44, 4, 44, (x, y) => { const r = hypot(x - 24, y - 24); return r > 18 ? 0 : r > 17 ? WHITE : (round(r) - f + 40) % 6 === 0 ? R.water[5] : hash(x, y, v) > 0.975 ? GOLD : R.water[r > 11 ? 4 : 3]; });
  p.turn(17, 27, 3, 6, () => 4, R.foliage, 3);
  p.turn(17, 27, 6, 10, (t) => 1 + t * 3, [R.sakura, R.plaster, R.lamp][v % 3], 3);
  bow(p, 30, 26, 5, 9);
}, { size: [3, 3], ...SWAY });
export const skyFountain = thing("decor.skyfountain", 56, (p, f, v) => {
  p.turn(16, 16, 0, 5, () => 14, R.plaster, 3, (t) => (t > 0.8 ? GOLD : 0));
  p.turn(16, 16, 5, 6, () => 12, R.water, 3.6);
  for (const [a, r] of [[0.6, 4], [2.6, 4], [4.6, 4.6]]) puff(p, 2, 16 + cos(a) * 5, 16 + sin(a) * 5, 24 + bobOf(f), r);
  for (let i = 0; i < 26; i++) p.dot(16 + cos(i * 2.4) * (2 + (i % 5) * 1.6), 16 + sin(i * 2.4) * (2 + (i % 5) * 1.6), 7 + ((i * 7 + 60 - f * 4) % 20), v % 2 ? BOWS[i % 6] : i % 3 ? R.water[4] : WHITE);
  star(p, 16, 16, 40 + bobOf(f), GOLD, true);
}, { size: [2, 2], frames: 4, fps: 6 });
/** Flower beds in the style of each province. */
export const skyBed = (k: Sky) => thing(`decor.skybed${k}`, 30, (p, _f, v) => {
  for (let i = 0; i < 12; i++) puff(p, k, 16 + cos((i / 12) * PI * 2 + 3.9) * 12, 16 + sin((i / 12) * PI * 2 + 3.9) * 12, 0, 3.6);
  p.turn(16, 16, 0, 11, (t) => 11 * sqrt(max(0.03, 1 - t * t)), k === 1 ? R.maple : R.foliage, 2.4);
  for (const i of [...Array(34).keys()].sort((a, b) => sin(a * 2.4 + v + 0.8) * sqrt(a) - sin(b * 2.4 + v + 0.8) * sqrt(b))) {
    const [r, a] = [sqrt(i / 34) * 10, i * 2.4 + v];
    const [x, y, h] = [16 + cos(a) * r, 16 + sin(a) * r, sqrt(max(0, 1 - (r / 11) ** 2)) * 11 - 4];
    if (k === 1) orb(p, x, y, round(4 + h), 1.8, i % 3 ? R.lacquer : GILT, 3);
    else if (k === 2) orb(p, x, y, round(4 + h), 1.6, same(BOWS[floor((r / 10) * 5.9)]), 1);
    else if (k === 3) star(p, x, y, 5 + h, i % 3 ? GOLD : MANA);
    else orb(p, x, y, round(4 + h), 1.7, i % 4 ? R.water : FLUFF[4], 3);
  }
}, { size: [2, 2] });
export const bowArch = thing("decor.bowarch", 40, (p, _f, v) => {
  bow(p, 16, 8, 2, 16, v % 2 ? 0.9 : 1.2);
  for (const x of [1, 31]) for (const y of [6, 11]) puff(p, ([2, 1] as const)[v % 2], x, y, 0, 4.4);
  p.cast(0, 6, 0, 5, 10, 16);
  p.cast(27, 6, 0, 32, 10, 16);
}, { size: [2, 1] });
export const cloudFall = thing("decor.cloudfall", 50, (p, f, v) => {
  for (const [x, y, z, r] of [[8, 8, 0, 8], [22, 7, 0, 8], [9, 7, 14, 7], [21, 7, 15, 7], [15, 6, 27, 6]]) puff(p, ([2, 4, 1] as const)[v % 3], x, y, z, r);
  p.cloth(16, 10, 21, 3, 32, (u, z) => ((z * 2 + f * 3 + u * 5) % 9 < 2 ? WHITE : u < 1 || u > 9 ? R.water[5] : R.water[3 + ((z + f) % 5 === 0 ? 1 : 0)]));
  p.iso.top(2, 3, 29, 15, 30, (x, y) => (hypot((x - 16) / 13, (y - 21) / 8) > 1 ? 0 : (x + y * 2 - f + 40) % 7 === 0 ? WHITE : R.water[4]));
}, { size: [2, 2], frames: 4, fps: 7 });
export const skyTopiary = thing("decor.skytopiary", 42, (p, _f, v) => {
  p.box(-5, -5, 0, 5, 5, 5, R.plaster, 3, (q, _a, z) => (q !== "top" && z === 3 ? GOLD : 0));
  if (v % 3 === 0) {
    // A swan.
    orb(p, 0, 0, 5, 6, R.foliage, 3);
    for (let i = 0; i < 12; i++) p.turn(4 + sin(i * 0.35) * 2, 0, round(14 + i * 1.4), round(17 + i * 1.4), () => 1.8, R.foliage, 3);
    orb(p, 5, 0, 30, 2.6, R.foliage, 3);
  } else if (v % 3 === 1) {
    // A star on a ball.
    orb(p, 0, 0, 5, 7, R.foliage, 3);
    p.cloth(0, -8, 9, 20, 36, (u, z) => { const [a, b] = [u - 8, z - 8]; return hypot(a, b) < 4.6 + 3.4 * cos(Math.atan2(a, b) * 5) ? R.foliage[a < 0 ? 4 : 3] : 0; });
  } else for (const [x, y, z, r] of [[-4, 0, 6, 5], [4, 0, 6, 5], [0, 0, 13, 6], [-3, 2, 20, 4], [3, 0, 21, 4]]) orb(p, x, y, z, r, R.foliage, 3);
});
export const swingBower = thing("decor.swingbower", 50, (p, f, v) => {
  for (const x of [3, 29]) p.post(x, 8, 0, 34, R.wood, 2);
  for (let x = 2; x < 31; x += 4) shrub(p, x, 8, 4, [R.sakura, R.foliage, R.water][v % 3], 32);
  const s = [-2, 0, 2, 0][f % 4];
  for (const x of [10, 22]) p.line([x, 8, 34], [x, 8 + s, 9], GOLD);
  p.box(9, 5 + s, 7, 24, 11 + s, 9, R.wood, 3);
  for (const x of [12, 17, 21]) puff(p, 2, x, 7 + s, 8, 2.6);
}, { size: [2, 1], ...SWAY });

// Lamps

/** Lamp post, bowl and lantern of a province. */
export const skyLamp = (k: Sky, kind: "post" | "bowl" | "drift"): Turned => thing(`light.sky${kind}${k}`, 54, (p, f, v) => {
  const s = [SPARK[k], [GOLD, MANA, ROSE][v % 3]][v ? 1 : 0];
  const light: Ramp = same(s);
  if (kind === "post") {
    puff(p, k, -2, 0, 0, 3.4);
    puff(p, k, 2, 1, 0, 3);
    p.post(0, 0, 4, 24, k === 2 ? R.plaster : TRIM[k], 2);
    p.turn(0, 0, 23, 31, () => 3.2, PAPER_LIT, 1.6, (t, a) => (abs((a * 2 + 9) % 1) < 0.2 ? s : 0));
    crown(p, k, 0, 0, 31, 3.6, 13, v, f);
  } else if (kind === "bowl") {
    p.turn(0, 0, 0, 10, (t) => 4 - t * 2, MAIN[k], 2.6);
    p.turn(0, 0, 10, 15, (t) => 2 + t * 6, TRIM[k], 2.4);
    if (k === 1) p.turn(0, 0, 14, 27 + (f % 3), (t) => 5 * (1 - t) ** 0.8 * (0.7 + t) + 0.3, [FIRE[0], FIRE[1], FIRE[2]], 1.2, (t, a) => (t < 0.5 && abs(a) < 0.5 ? FIRE[2] : 0));
    else if (k === 2) bow(p, 0, 0, 14, 9);
    else if (k === 3) crystal(p, 0, 0, 13, 17, 3.6, GEMS[(v + 2) % 3]);
    else (puff(p, 4, -3, 0, 17, 3.6), puff(p, 4, 3, 0, 17, 3.6), f !== 2 && bolt(p, 1, 4, 19, 8));
    sparks(p, 0, 0, 6, 16, 20, 6, f, [s, WHITE]);
  } else {
    const z = 18 + bobOf(f);
    puff(p, k, 0, 0, z - 8, 3);
    if (k === 1) p.turn(0, 0, z, z + 14, (t) => 5.4 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), PAPER_LIT, 1.4, (t) => (t < 0.1 || t > 0.9 ? R.lacquer[1] : floor(t * 7) % 2 ? 0 : FIRE[1]));
    else if (k === 2) for (let i = 0; i < 6; i++) p.turn(0, 0, z + i * 2, z + 2 + i * 2, () => 6 - i * 0.7, same(BOWS[i]), 1);
    else if (k === 3) { p.cloth(0, -9, 10, z, z + 18, (u, q) => { const [a, b] = [u - 9, q - 9]; const r = hypot(a, b); const e = 5.4 + 3.2 * cos(Math.atan2(a, b) * 5); return r < e ? (r < e - 1.6 ? (r < 2.4 ? WHITE : s) : R.lamp[0]) : 0; }); }
    else p.turn(0, 0, z, z + 15, (t) => (t < 0.8 ? 5 : 3), [R.water[2], R.water[4], WHITE], 1.4, (t, a) => (abs(a - sin(t * 14) * 0.4) < 0.14 ? GOLD : t > 0.85 ? R.stone[1] : 0));
    orb(p, 0, 0, z + 20, 1.4, light, 1);
  }
}, { ...SWAY, lamps: [[0, 0, kind === "post" ? 27 : 22, 44]] });
export const littleSun = thing("light.littlesun", 56, (p, f, v) => {
  puff(p, 1, -4, 0, 0, 4); puff(p, 1, 4, 0, 0, 4); puff(p, 1, 0, 4, 0, 4);
  const z = 16 + bobOf(f);
  const [x, y] = p.at(0, 0, z + 9);
  for (let i = 0; i < 12; i++) for (let r = 11; r < (i % 2 ? 14 : 17); r++) p.c.set(round(x + cos((i / 6) * PI + f * 0.13) * r), round(y + sin((i / 6) * PI + f * 0.13) * r), i % 2 ? GOLD : FIRE[1]);
  orb(p, 0, 0, z, 9, [[FIRE[0], FIRE[1], FIRE[2]], [ROSE, GOLD, WHITE], [FIRE[1], FIRE[2], WHITE]][v % 3], 1.6);
}, { ...SWAY, room: 16, lamps: [[0, 0, 25, 60]] });
export const starString = thing("light.starstring", 46, (p, f, v) => {
  for (const x of [2, 62]) (p.post(x, 8, 0, 36, k3(v), 2), star(p, x, 8, 39, GOLD, true));
  for (let x = 3; x < 62; x++) {
    const z = 35 - sin(((x - 2) / 60) * PI) * 10;
    p.dot(x, 8, z, R.stone[4]);
    if (x % 9 === 5) star(p, x, 8, z - 4, (x + f) % 2 ? [GOLD, MANA, ROSE][(x + v) % 3] : GOLD, true);
  }
}, { size: [4, 1], frames: 2, fps: 1.5, lamps: [[14, 8, 26, 30], [32, 8, 22, 30], [50, 8, 26, 30]] });
const k3 = (v: number): Ramp => [GILT, R.tile, R.plaster][v % 3];
export const cloudLamp = thing("light.cloudlamp", 44, (p, f, v) => {
  pole(p, 20, k3(v + 1));
  for (const [x, y, r] of [[-5, 0, 5], [5, -1, 5], [0, 4, 5.4], [0, 0, 6]]) orb(p, x, y, r === 6 ? 24 : 20, r, [PAPER_LIT[1], [PAPER_LIT[2], MANA, ROSE][v % 3], WHITE], f % 4 === 3 ? 1.6 : 1.9);
}, { frames: 4, fps: 2, lamps: [[0, 0, 26, 50]] });
export const boltJar = thing("light.boltjar", 32, (p, f, v) => {
  p.turn(0, 0, 0, 17, (t) => 6.4 - max(0, t - 0.8) * 8, [R.tile[1], R.tile[2], R.tile[4]], 2, (_t, a) => (abs(a + 0.6) < 0.08 ? WHITE : 0));
  bolt(p, [-1, 1, 0, 2][f % 4], 5, 14, 11);
  if (f % 2) bolt(p, 3, 5, 12, 6);
  p.turn(0, 0, 17, 20, () => 4, [GILT, R.lacquer, R.water][v % 3], 3);
}, { frames: 4, fps: 6, lamps: [[0, 0, 10, 38]] });
export const aurora = thing("light.aurora", 66, (p, f, v) => {
  for (const x of [3, 45]) crystal(p, x, 8, 0, 12, 2.4, GEMS[v % 3]);
  p.cast(0, 6, 0, 6, 10, 10);
  for (let x = 4; x < 45; x++) {
    const y = 8 + sin(x * 0.22 + f * 0.8) * 3;
    const top = 40 + sin(x * 0.3 + f) * 6;
    for (let z = 14; z < top; z++) {
      const t = (z - 14) / (top - 14);
      if (hash(x, z, 4) < 0.92 - t * 0.6) p.dot(x, y, z, [[R.foliage[4], MANA, R.tile[4]], [ROSE, R.sakura[5], WHITE], [GOLD, R.foliage[4], MANA]][v % 3][floor(t * 2.99)]);
    }
  }
}, { size: [3, 1], frames: 4, fps: 3, lamps: [[24, 8, 24, 50]] });
export const waterStar = thing("light.waterstar", 22, (p, f, v) => {
  p.iso.top(1, -8, 8, -8, 8, (x, y) => (abs(hypot(x, y) - 6 - (f % 2)) < 0.8 ? R.water[5] : 0));
  puff(p, 2, 0, 0, 0, 4);
  star(p, 0, 0, 12 + (f % 2), SHINE[v % 3][1], true);
  star(p, 0, 0, 10 + (f % 2), SHINE[v % 3][1], true);
}, { frames: 2, fps: 1.5, lamps: [[0, 0, 12, 40]] });

// Two large things

/** Meadow of cloud where the cloud sheep graze. */
export const pasture = thing("building.cloudpasture", 40, (p, f, v) => {
  for (let i = 0; i < 9; i++) (puff(p, 2, 4 + i * 5, 43, 0, 4), puff(p, 2, 43, 4 + i * 5, 0, 4));
  p.box(3, 3, 0, 44, 44, 5, R.grass, 3, (q, a, b) => (q === "top" ? (hash(a, b, v) > 0.94 ? [WHITE, GOLD, ROSE][(a + b) % 3] : 0) : WHITE));
  for (const [x, y] of [[4, 4], [15, 4], [26, 4], [37, 4], [4, 15], [4, 26], [4, 37]]) p.post(x, y, 5, 13, R.wood, 3);
  p.line([4, 4, 11], [43, 4, 11], R.wood[3]);
  p.line([4, 4, 11], [4, 43, 11], R.wood[3]);
  p.box(8, 7, 5, 22, 17, 15, R.wood, 2);
  p.field(6, 24, 5, 20, (_x, y) => 15 + (7 - abs(y - 12)) * 0.9, 2, (x) => (x % 3 ? R.lacquer[2] : R.lacquer[1]));
  for (const [i, [x, y]] of [[32, 14], [18, 30], [34, 32], [28, 23]].entries()) {
    const nod = (f + i) % 4 === 0 ? 1 : 0;
    for (const [a, b] of [[-2, 1], [2, 1], [0, 3]]) p.post(x + a, y + b, 5, 8, R.bark, 1);
    orb(p, x, y, 7, 3.8, [R.plaster, R.sakura, R.water, R.plaster][i], 3.2);
    orb(p, x + 4, y + 1, 9 - nod, 1.8, R.stone, 1.6);
  }
}, { size: [3, 3], ...SWAY });
/** Steps of rainbow light that climb to a door in the sky. */
export const skyStair = thing("building.skystair", 104, (p, f, v) => {
  for (const [x, y] of [[8, 16], [8, 32], [20, 40], [36, 40], [40, 30], [40, 12]]) puff(p, 2, x, y, 0, 7);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.62;
    const [x, y, z] = [24 + cos(a + 0.9) * 15, 24 + sin(a + 0.9) * 15, 8 + i * 5.5];
    p.box(round(x - 5), round(y - 5), round(z), round(x + 5), round(y + 5), round(z + 3), same(BOWS[i % 6]), 1);
  }
  const z = 60 + bobOf(f);
  for (const [x, y] of [[16, 24], [32, 24], [24, 30], [24, 20]]) puff(p, 2, x, y, z - 6, 6);
  p.cloth(25, 15, 34, z + 2, z + 30, (u, q) => { const [a, b] = [abs(u - 9), q]; const e = b < 18 ? a : hypot(a, b - 18); return e > 9 ? 0 : e > 6.6 ? [GOLD, MANA, ROSE][v % 3] : (u * 3 + q + f * 2) % 11 === 0 ? GOLD : WHITE; });
  star(p, 24, 25, z + 32, GOLD, true);
}, { size: [3, 3], ...SWAY, room: 14, lamps: [[24, 24, 76, 60]] });
