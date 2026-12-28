import type { Sprite } from "../canvas";
import { figure, rows } from "../figure";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { draw, type Ramp } from "./homes";
import { cloth, GOWN, person } from "./people";
import type { World } from "./worlds";

/** Whoever comes when the bell rings, and what they come for. */

type Make = (variant: number, mirror: boolean) => Sprite;
export type Aid = "fire" | "medic" | "guard" | "crew";
const { sin, cos, PI, round } = Math;
const COAT: Record<Aid, [Ramp, number]> = { fire: [R.lacquer, 2], medic: [R.plaster, 3], guard: [R.water, 1], crew: [R.lamp, 2] };
const BAND: Record<Aid, number> = { fire: R.plaster[3], medic: R.lacquer[2], guard: R.plaster[3], crew: R.bark[0] };

/** An engine with a light that turns. Designs 0 to 2 are a hand cart, an old lorry and a new one; the next three drive away from the viewer. The other worlds have one of their own that floats, rides on a cloud, or swims. */
export const engine = (w: World, kind: Aid, v: number, mirror: boolean): Sprite =>
  draw(`people.aid${w}${kind}`, [1, 1], 44, mirror, [[0, 0, 24, 30]], (p, f) => {
    const style = v % 3;
    const nose = v > 2 ? -1 : 1;
    const [r, s] = COAT[kind];
    const box = (a: number, y0: number, z0: number, b: number, y1: number, z1: number, c: Ramp, t: number, paint?: Parameters<Pen["box"]>[8]) => p.box(Math.min(a * nose, b * nose), y0, z0, Math.max(a * nose, b * nose), y1, z1, c, t, paint);
    const wheels = (xs: number[], q: number) => { for (const x of xs) for (const y of [-6, 5]) box(x - q, y, 0, x + q, y + 1, q * 2, R.bark, 0, (_f, _a, z) => (z === q ? R.stone[3] : 0)); };
    const beacon = (x: number, z: number) => {
      const on = f % 2 === 0;
      box(x - 2, -4, z, x + 1, 0, z + 3, R.lacquer, on ? 3 : 1, () => (on ? FIRE[2] : R.lacquer[1]));
      box(x - 2, 0, z, x + 1, 4, z + 3, R.water, on ? 2 : 4, () => (on ? R.water[1] : R.water[5]));
    };
    if (w === 1 && style === 0) {
      // Two wheels, shafts, and what the men in front pull.
      wheels([-3], 5);
      box(-13, -5, 7, 8, 5, 10, R.wood, 2);
      for (const y of [-4, 3]) box(8, y, 7, 17, y + 1, 8, R.wood, 1);
      if (kind === "fire") {
        box(-10, -4, 10, 4, 4, 17, r, s, (q, _a, z) => (q !== "top" && z === 13 ? BAND.fire : 0));
        p.line([-9 * nose, 0, 21 + (f % 2) * 2], [3 * nose, 0, 23 - (f % 2) * 2], R.bark[1]);
        p.post(-3 * nose, 0, 17, 22, R.bark, 1);
      } else if (kind === "medic") {
        box(-11, -4, 10, 4, 4, 12, R.plaster, 3);
        box(-10, -3, 12, -5, 3, 14, R.plaster, 3);
        box(-4, -4, 12, 4, 4, 14, r, 2, (q, a) => (q === "top" && Math.abs(a) < 1 ? R.lacquer[2] : 0));
      } else {
        box(-10, -4, 10, 4, 4, 15, r, s, (q, _a, z) => (q !== "top" && z === 12 ? BAND[kind] : 0));
        if (kind === "crew") for (const y of [-2, 1]) p.line([-9 * nose, y, 17], [6 * nose, y, 21], R.bark[1]);
      }
      p.post(-12 * nose, 4, 10, 24, R.bark, 1);
      p.box(-12 * nose - 2, 3, 19, -12 * nose + 2, 6, 24, f % 2 ? R.lacquer : FIRE as never, 2, () => (f % 2 ? PAPER_LIT[2] : FIRE[2]));
      return;
    }
    // What carries it: wheels, light, a cloud, or fins.
    const z = w === 1 ? 3 : 5 + (f % 4 === 1 ? 1 : 0);
    if (w === 1) wheels([-9, 8], 3);
    else if (w === 2) box(-11, -4, z - 3, 11, 4, z, [MARK[3], MARK[3], MARK[3], MARK[3]], 1);
    else if (w === 3) for (const [x, y, q] of [[-10, 3, 5], [0, 5, 6], [10, 3, 5], [-5, -4, 5], [6, -4, 5]]) p.turn(x, y, 0, z + 1, (t) => q * Math.sqrt(1 - (t - 0.5) ** 2 * 3), R.plaster, 3.2);
    else for (const y of [-7, 5]) box(-9, y, z, -2, y + 2, z + 2, R.stone, 2);
    const old = w === 1 && style === 1;
    const glass = (from: number, to: number): Parameters<Pen["box"]>[8] => (q, a, h) => (q !== "top" && h >= from && h < to && (a + 60) % 5 ? (old ? PAPER_LIT[1] : R.water[4]) : 0);
    const coat: Parameters<Pen["box"]>[8] = (q, _a, h) => (q !== "top" && h === z + 4 ? BAND[kind] : 0);
    if (kind === "fire") {
      box(-16, -6, z, 14, 6, z + 8, r, s, coat);
      if (old) {
        box(-15, -4, z + 8, 3, 4, z + 10, R.wood, 1);
        box(5, -4, z + 8, 9, 4, z + 13, R.bark, 1);
      } else box(6, -6, z + 8, 14, 6, z + 15, r, s, glass(z + 10, z + 14));
      // The ladder.
      for (const y of [-3, 2]) p.line([-16 * nose, y, z + 11], [8 * nose, y, z + 17], R.plaster[3]);
      for (let i = 0; i < 6; i++) p.line([(-14 + i * 4) * nose, -3, z + 11.5 + i], [(-14 + i * 4) * nose, 2, z + 11.5 + i], R.plaster[2]);
      beacon(11, z + (old ? 8 : 15));
    } else if (kind === "medic") {
      box(-13, -5, z, 13, 5, z + 5, r, s, coat);
      box(-13, -5, z + 5, 5, 5, z + 14, r, s, (q, a, h) => { const x = q === "left" ? a + 4 * nose : 99; return q === "left" && ((Math.abs(x) < 1.5 && h > z + 6 && h < z + 13) || (Math.abs(x) < 3.5 && h > z + 8 && h < z + 11)) ? R.lacquer[2] : 0; });
      box(5, -5, z + 5, 10, 5, z + 12, r, s, glass(z + 7, z + 11));
      beacon(3, z + 14);
    } else if (kind === "guard") {
      box(-12, -5, z, 12, 5, z + 5, R.plaster, 3, (q, _a, h) => (q !== "top" && h > z && h < z + 4 ? r[s] : 0));
      box(-8, -4, z + 5, 6, 4, z + 10, R.plaster, 3, glass(z + 5, z + 9));
      beacon(0, z + 10);
    } else {
      box(-14, -5, z, 13, 5, z + 5, r, s, (q, a, h) => (q !== "top" && h < z + 3 && (a + h + 60) % 6 < 3 ? R.bark[0] : 0));
      box(5, -5, z + 5, 13, 5, z + 12, r, s, glass(z + 7, z + 11));
      for (let i = 0; i < 3; i++) box(-13 + i * 6, -4, z + 5, -9 + i * 6, 4, z + 8 + i, [R.stone, R.wood, R.earth][i], 2);
      beacon(9, z + 12);
    }
    if (w === 4) p.turn(-15 * nose, 0, z + 2, z + 8, () => 1.6, R.lamp, 1);
  }, { frames: 4, fps: 8, room: 26 });

const COWL = rows(`
  .....hh...
  ....hhhh..
  ...hhhhhh.
  ..hhhhhhhh
  .hhHHHHhhh
  .hHxxxxHhh
  .hHyxyxHhh
  .hHxxxxHhh
  .hhHHHHhhh
  ..hhhhhhhh
`);
const TAPER = rows(`
  .y.
  .o.
  yoy
  .w.
  .w.
  .w.
`);
/** Somebody of the Black Candle: a deep hood, two eyes in the dark, and a light in the hand. */
export const hooded: Make = (v, mirror) =>
  figure("people.hooded", person({ legs: GOWN, hair: [COWL, -1, -1], front: [TAPER, -2, -3], inks: { ...cloth([R.bark, R.lacquer, R.tile][v % 3], 0), o: FIRE[2], h: [[R.bark, 1], [R.lacquer, 0], [R.tile, 1]][v % 3] as never, H: R.bark[0], x: R.bark[0], y: FIRE[1], w: R.plaster[3] } }), mirror);

/** Ring of candles around a sign that nobody can read. */
export const ring: Make = (_v, mirror) =>
  draw("fx.ring", [3, 3], 24, mirror, [[24, 24, 10, 44]], (p, f) => {
    for (let g = 0; g < PI * 2; g += 0.035) for (const r of [21, 20, 13]) p.dot(24 + cos(g) * r, 24 + sin(g) * r, 0, r === 13 ? R.lacquer[3] : R.lacquer[2]);
    for (let i = 0; i < 5; i++) {
      const [a, b] = [i, i + 2].map((q) => (q / 5) * PI * 2 - 1.2);
      p.line([24 + cos(a) * 20, 24 + sin(a) * 20, 0], [24 + cos(b) * 20, 24 + sin(b) * 20, 0], R.lacquer[2]);
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = [24 + cos((i / 8) * PI * 2) * 21, 24 + sin((i / 8) * PI * 2) * 21];
      p.post(x, y, 0, 5 + (i % 3), R.plaster, 3);
      p.dot(x, y, 7 + (i % 3) + ((f + i) % 2), FIRE[2]);
      p.dot(x, y, 6 + (i % 3), FIRE[1]);
    }
  }, { frames: 2, fps: 5 });

/** Water that shoots out of a broken main. */
export const spout: Make = (_v, mirror) =>
  draw("fx.spout", [1, 1], 48, mirror, [], (p, f) => {
    p.turn(0, 0, 0, 1, () => 11 + (f % 2), R.water, 3.4);
    for (const [x, y] of [[-5, 3], [4, -4], [6, 4]]) p.box(x, y, 0, x + 3, y + 3, 3, R.stone, 1);
    for (let i = 0; i < 26; i++) {
      const t = (i / 26 + f / 8) % 1;
      const g = i * 2.4;
      const d = t * (4 + (i % 4) * 2.4);
      const z = 34 * 4 * t * (1 - t) * (0.6 + (i % 5) * 0.1) + 1;
      for (const q of [0, 1]) p.dot(cos(g) * d + q, sin(g) * d, round(z), i % 3 ? R.water[5] : R.plaster[3]);
    }
    p.turn(0, 0, 1, 20, () => 1.6, R.water, 4);
  }, { frames: 4, fps: 10, room: 16 });

/** Hole in the road, with a branch in it so that nobody drives in. */
export const pothole: Make = (_v, mirror) =>
  draw("fx.pothole", [1, 1], 26, mirror, [], (p) => {
    p.turn(0, 0, 0, 1, () => 8.5, R.earth, 1);
    p.turn(0, 0, 0, 1.4, () => 6, R.bark, 0);
    p.turn(1, 1, 0.5, 1.6, () => 3.4, R.water, 1.4);
    p.line([0, 0, 1], [-1, 0, 17], R.wood[1]);
    p.line([-1, 0, 10], [4, 0, 16], R.wood[1]);
    for (let i = 0; i < 7; i++) p.dot(-3 + i, (i % 3) - 1, 16 + (i % 2) * 2, R.foliage[2 + (i % 2)]);
    p.box(-3, 0, 11, 2, 1, 14, R.lacquer, 2);
  });

/** Dust and planks of a house that came down with somebody inside. */
export const rubble: Make = (_v, mirror) =>
  draw("fx.rubble", [1, 1], 30, mirror, [], (p, f) => {
    for (let i = 0; i < 9; i++) p.box(round(cos(i * 2.3) * 8) - 2, round(sin(i * 1.7) * 7) - 2, 0, round(cos(i * 2.3) * 8) + 2, round(sin(i * 1.7) * 7) + 2, 3 + (i % 4) * 2, i % 2 ? R.stone : R.wood, 1 + (i % 2));
    // A hand that waves.
    p.line([0, 0, 6], [f % 2 ? -2 : 2, 0, 15], R.sand[3]);
    p.dot(f % 2 ? -3 : 3, 0, 16, R.sand[3]);
  }, { frames: 2, fps: 4 });

/** Two that met where only one had room. */
export const wreck: Make = (_v, mirror) =>
  draw("fx.wreck", [1, 1], 40, mirror, [], (p, f) => {
    p.box(-13, -7, 2, 1, 1, 7, R.water, 2);
    p.box(-10, -6, 7, -2, 0, 11, R.water, 2, (q, a) => (q !== "top" && a % 3 ? R.water[5] : 0));
    p.box(2, -3, 1, 10, 10, 6, R.lamp, 2);
    p.box(3, 0, 6, 9, 7, 10, R.lamp, 2, (q, a) => (q !== "top" && a % 3 ? R.water[5] : 0));
    for (const [x, y] of [[-10, 1], [-1, -8], [10, 0], [10, 8]]) p.box(x - 2, y, 0, x + 2, y + 1, 4, R.bark, 0);
    for (let i = 0; i < 6; i++) { const t = (i / 6 + f / 4) % 1; p.turn(1 + sin(i) * 2, -1, 11 + t * 18, 14 + t * 18, () => 1.5 + t * 3, R.tile, 1.6 + (i % 2)); }
  }, { frames: 4, fps: 6, room: 14 });

/** Water from the hose, thrown to the right. */
export const spray: Make = (_v, mirror) =>
  draw("fx.spray", [1, 1], 44, mirror, [], (p, f) => {
    for (let i = 0; i < 44; i++) {
      const t = (i / 44 + f / 16) % 1;
      for (let q = 0; q < 1 + t * 3; q++) p.dot(t * 30, 0, round(9 + t * 34 - t * t * 20 + q - t * 1.5), (i + q) % 3 ? R.water[5] : R.plaster[3]);
    }
  }, { frames: 4, fps: 12, room: 34 });
