import type { Sprite } from "../canvas";
import { figure, rows, type Rows } from "../figure";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import type { Age } from "./ages";
import { draw, smoke, type Ramp } from "./homes";
import { BOB, BUN, cloth, GOWN, LEGS, person, trousers } from "./people";

/** People and traffic of the ages after Edo. */

type Make = (variant: number, mirror: boolean) => Sprite;
const MINT = MARK[3];

const SUIT = rows(`
  ...kkwwkkk..
  ..kkkwrkkkk.
  .kkkkwrkkkkk
  .kkkkkrkkkkk
  kkkkkkwkkkkk
  kkkkkkkkKkkk
  .sskkkkkkKss
  ...kkkkkk...
`);
/** Pullover with short arms and a stripe over the chest. */
const SHIRT = rows(`
  ...kkkkkkk..
  ..kkkkkkkkk.
  .kkkkkkkkkkk
  .kkoooooKkkk
  .sskkkkkKkss
  .sskkkkkKkss
  .sskkkkkKkss
  ...kkkkkk...
`);
const SHORT = rows(`
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  h....hhhh
  ......hhh
  ......hh.
`);
const BOWLER = rows(`
  ...jjjjj..
  ..jjjjjjj.
  ..jjjjjjj.
  ..rrrrrrr.
  jjjjjjjjjjj
  ......hhh.
  ......hh..
`);
const CAP = rows(`
  ...jjjjj.
  ..jjjjjjj
  jjjjjjjjj
  jj...hhhh
  ......hhh
  ......hh.
`);
const PARASOL = rows(`
  .......u.......
  ....xxxuxxx....
  ..xxxxxuxxxxx..
  .xxxyxxuxxyxxx.
  xxxxyxxuxxyxxxx
  x..x..xux..x..x
  .......u.......
  .......u.......
  .......u.......
  .......u.......
  .......u.......
  .......u.......
  .......u.......
  .......u.......
`);
const CASE = rows(`
  .bb.
  zzzz
  zzyz
  zzzz
`);
const PHONE = rows(`
  gg
  gg
  bb
`);
const PACK = rows(`
  zzz.
  zzzz
  zyzz
  zzzz
  zzzz
`);

const DRESSES: Ramp[] = [R.lacquer, R.water, R.sakura, R.foliage, R.lamp, R.tile];

/** Gentleman of the new days, with a bowler hat and a cane. */
export const gent: Make = (v, mirror) =>
  figure("people.gent", person({ legs: LEGS, torso: SUIT, hair: [BOWLER, -1, 0], front: [rows(`
  b..
  b..
  b..
  b..
  b..
  b..
  b..
  b..
`), -1, -8], inks: { ...cloth([R.tile, R.bark, R.stone][v % 3], [2, 2, 2][v % 3]), ...trousers(R.stone, 1), j: [R.tile, 1], r: [R.lacquer, 2], b: R.bark[1] } }), mirror);

/** Lady in a long dress, under a parasol. */
export const dame: Make = (v, mirror) =>
  figure("people.dame", person({ legs: GOWN, torso: SUIT, hair: [BUN, 0, 0], back: [PARASOL, -3, -20], inks: { ...cloth(DRESSES[v % 4], 2), g: R.lamp[1], r: R.plaster[3], x: [[R.plaster, R.sakura, R.water, R.lamp][v % 4], 3], y: R.lacquer[2], u: R.bark[1] } }), mirror);

/** Off to the office. */
export const clerk: Make = (v, mirror) =>
  figure("people.clerk", person({ legs: LEGS, torso: SUIT, hair: [SHORT, 0, 1], front: [CASE, -4, -4], inks: { ...cloth([R.tile, R.stone, R.tile, R.bark][v % 4], [1, 2, 2, 2][v % 4]), ...trousers(v % 4 === 1 ? R.stone : R.tile, 1), r: [[R.lacquer, R.water, R.lamp, R.foliage][v % 4], 2], z: [R.bark, 2], y: R.lamp[1], b: R.bark[0] } }), mirror);

/** With a skirt, and a bag. */
export const office: Make = (v, mirror) =>
  figure("people.office", person({ legs: LEGS, torso: SUIT, hair: [v % 2 ? BUN : BOB, 0, 0], front: [CASE, -3, -4], inks: { ...cloth(DRESSES[(v + 1) % 6], 2), p: [R.sand, 3], P: R.sand[2], r: R.plaster[2], z: [DRESSES[(v + 3) % 6], 2], y: R.lamp[1], b: R.bark[0], g: R.lamp[1] } }), mirror);

/** In a pullover, with a phone or a pack. */
export const youth: Make = (v, mirror) =>
  figure("people.youth", person({ legs: LEGS, torso: SHIRT, hair: [[SHORT, 0, 1], [BOB, 0, 0], [CAP, 0, 1]][v % 3] as [Rows, number, number], ...(v % 2 ? { front: [PHONE, -1, -9] } : { back: [PACK, 10, -9] }), inks: { ...cloth(DRESSES[(v * 5) % 6], 2), ...trousers(v % 2 ? R.water : R.tile, 2), o: R.plaster[3], j: [DRESSES[(v + 2) % 6], 2], z: [DRESSES[(v + 4) % 6], 2], y: R.plaster[2], g: MINT, b: R.bark[0] } }), mirror);

/** Suit of a day that is still to come, with lines of light. */
export const nova: Make = (v, mirror) =>
  figure("people.nova", person({ legs: LEGS, torso: SHIRT, hair: [[BOB, 0, 0], [SHORT, 0, 1], [BUN, 0, 0]][v % 3] as [Rows, number, number], inks: { ...cloth(v % 2 ? R.tile : R.plaster, v % 2 ? 2 : 3), ...trousers(v % 2 ? R.tile : R.plaster, 2), o: v % 3 === 1 ? FIRE[1] : MINT, h: [[R.water, R.sakura, R.tile][v % 3], 2], g: MINT } }), mirror);

/** Helper on one wheel. */
export const robot = (v: number, mirror: boolean): Sprite =>
  draw("people.robot", [1, 1], 34, mirror, [], (p, f) => {
    const c = [R.plaster, R.lamp, R.water][v % 3];
    const up = f % 2;
    p.turn(0, 0, 0, 5, (t) => 3 * Math.sin(Math.PI * Math.min(0.98, t + 0.05)) + 0.6, R.bark, 1);
    p.turn(0, 0, 5 + up, 16 + up, (t) => 4 + Math.sin(t * Math.PI) * 1.6, c, 2.7, (t) => (Math.abs(t - 0.3) < 0.07 ? MINT : 0));
    p.turn(0, 0, 16 + up, 23 + up, (t) => 4.4 * Math.sqrt(Math.max(0.05, 1 - (t * 1.1 - 0.3) ** 2)), c, 3);
    p.box(-2, 3, 18 + up, 3, 5, 21 + up, R.tile, 0, (_q, a, z) => (z === 19 + up && (a === -1 || a === 1) ? MINT : 0));
    p.post(0, 0, 23 + up, 27 + up, R.stone, 2);
    p.dot(0, 0, 27 + up, FIRE[v % 3]);
  }, { frames: 2, fps: 4, room: 8 });

const wheels = (p: Pen, xs: number[], y: number, r: number) => {
  for (const x of xs) for (const s of [-y, y - 1]) p.box(x - r, s, 0, x + r, s + 1, r * 2, R.bark, 0, (_q, _a, z) => (z === r ? R.stone[3] : 0));
};

/** What rolls on the roads of each age. The last four designs drive away from the viewer. */
export const ride = (age: Age, v: number, mirror: boolean): Sprite =>
  draw(`people.ride${age}`, [1, 1], 44, mirror, [[0, 0, 8, 20]], (p, f) => {
    const kind = v % 4;
    const nose = v > 3 ? -1 : 1;
    // Lengths count from the back to the nose.
    const box = (a: number, y0: number, z0: number, b: number, y1: number, z1: number, r: Ramp, s: number, paint?: Parameters<Pen["box"]>[8]) => p.box(Math.min(a * nose, b * nose), y0, z0, Math.max(a * nose, b * nose), y1, z1, r, s, paint);
    const windows = (from: number, to: number, every = 5): Parameters<Pen["box"]>[8] => (q, a, z) => (q !== "top" && z >= from && z < to && (a + 60) % every ? (age > 1 ? R.water[4] : PAPER_LIT[2]) : 0);
    const lights = (z: number): Parameters<Pen["box"]>[8] => (q, a, h) => ((q === (mirror ? "left" : "right")) && h === z && Math.abs(a) > 2 && Math.abs(a) < 6 ? (nose > 0 ? FIRE[2] : R.lacquer[3]) : 0);
    const paint = [R.lacquer, R.tile, R.foliage, R.lamp][kind] as Ramp;
    if (age === 1) {
      if (kind < 2) {
        // A coach with one horse.
        const horse = () => {
          const g = f % 2;
          for (const [x, y] of [[15 + g, -2], [23 - g, -2], [15 - g, 2], [23 + g, 2]]) box(x, y, 0, x + 2, y + 2, 7, R.bark, 1);
          box(13, -3, 7, 26, 3, 13, kind ? R.wood : R.bark, 2);
          box(24, -2, 11, 28, 2, 18, kind ? R.wood : R.bark, 2);
          box(27, -2, 15, 32, 2, 18, kind ? R.wood : R.bark, 2);
        };
        if (nose < 0) horse();
        wheels(p, [-6 * nose, 6 * nose], 7, 3);
        box(-11, -6, 5, 6, 6, 10, paint, 1);
        box(-9, -5, 10, 4, 5, 18, R.bark, 1, windows(11, 16, 6));
        box(-10, -6, 18, 5, 6, 20, paint, 1);
        box(6, -4, 9, 10, 4, 11, R.wood, 2);
        if (nose > 0) horse();
        return;
      }
      // An early motor car, or a steam lorry.
      wheels(p, [-7 * nose, 8 * nose], 6, 3);
      box(-11, -5, 4, 12, 5, 8, paint, 1, lights(6));
      if (kind === 2) {
        box(-9, -5, 8, 3, 5, 17, R.bark, 2, windows(11, 15, 6));
        box(-10, -6, 17, 5, 6, 19, R.bark, 1);
        box(4, -3, 8, 11, 3, 12, paint, 1);
      } else {
        for (let i = 0; i < 3; i++) box(-10 + i * 4, -4, 8, -7 + i * 4, 4, 12, R.wood, 2);
        box(5, -3, 8, 11, 3, 13, R.tile, 1);
        p.post(8 * nose, 0, 13, 20, R.bark, 1);
        smoke(p, 8 * nose, 0, 21, f);
      }
      return;
    }
    const lift = age === 5 ? 4 + (f % 2) : 2;
    if (age < 5) wheels(p, kind === 3 ? [-10, 10] : [-7, 7], 6, age === 2 ? 3 : 2);
    else p.box(-9, -4, lift - 2, 9, 4, lift, [MINT, MINT, MINT, MINT], 1);
    if (kind === 3) {
      // Bus.
      const [r, s] = age === 2 ? [R.lamp, 1] : age < 5 ? [age === 3 ? R.foliage : R.water, 3] : [R.plaster, 3];
      box(-18, -6, lift, 18, 6, lift + 7, r as Ramp, s as number, lights(lift + 2));
      box(-18, -6, lift + 7, 18, 6, lift + 15, age === 2 ? R.lacquer : R.plaster, age === 2 ? 2 : 3, windows(lift + 8, lift + 13));
      box(-16, -5, lift + 15, 15, 5, lift + 17, R.plaster, 3);
      return;
    }
    if (kind === 1) {
      // Small lorry with a box behind.
      box(-13, -5, lift, 12, 5, lift + 4, R.stone, 2, lights(lift + 2));
      box(-13, -5, lift + 4, 4, 5, lift + 13, age === 2 ? R.wood : R.plaster, age === 2 ? 2 : 3, (q, a, z) => (q === "left" && z === lift + 8 ? (age === 2 ? R.wood[1] : R.lacquer[2]) : q === "right" && age === 2 && a % 3 === 0 ? R.wood[1] : 0));
      box(5, -5, lift + 4, 12, 5, lift + 11, age === 2 ? R.water : R.tile, 2, windows(lift + 6, lift + 10, 7));
      return;
    }
    const [r, s] = ([[R.lacquer, 2], 0, [R.plaster, 3]] as [Ramp, number][])[kind];
    box(-12, -5, lift, 12, 5, lift + 5, age > 2 && age < 5 && !kind ? (age === 3 ? R.water : R.tile) : r, s, lights(lift + 3));
    if (age === 5) p.field(-9, 8, -4, 4, (x, y) => lift + 5 + 6 * Math.sqrt(Math.max(0, 1 - ((x + 0.5) / 9) ** 2 - ((y + 0.5) / 6) ** 2)), lift + 5, (_x, _y, d) => (d ? R.water[3] : R.water[4]));
    else {
      box(-8, -4, lift + 5, 6, 4, lift + 10, age > 2 && age < 5 && !kind ? (age === 3 ? R.water : R.tile) : r, s, windows(lift + 5, lift + 9, 6));
      if (kind === 2) box(-2, -1, lift + 10, 1, 1, lift + 12, PAPER_LIT, 1);
    }
  }, { frames: 4, fps: 6, room: 24 });

/** Trams after the ox: steam, electric, low and quiet, and one that floats. The last three designs roll away. */
export const railcar = (age: Age, v: number, mirror: boolean): Sprite =>
  draw(`people.rail${age}`, [1, 1], 52, mirror, [[0, 0, 14, 30]], (p, f) => {
    const nose = v > 2 ? -1 : 1;
    const c = [R.lacquer, R.water, R.foliage][v % 3];
    const box = (a: number, y0: number, z0: number, b: number, y1: number, z1: number, r: Ramp, s: number, paint?: Parameters<Pen["box"]>[8]) => p.box(Math.min(a * nose, b * nose), y0, z0, Math.max(a * nose, b * nose), y1, z1, r, s, paint);
    const pane = (from: number, to: number, w: number): Parameters<Pen["box"]>[8] => (q, a, z) => (q === "top" ? 0 : z >= from && z < to && (a + 90) % w > 0 ? (age > 2 ? R.water[(a >> 2) % 4 ? 2 : 3] : PAPER_LIT[a % 3 ? 1 : 2]) : z === from - 2 && age > 2 ? (age === 5 ? MINT : c[2]) : 0);
    if (age === 1) {
      const engine = () => {
        wheels(p, [11 * nose, 20 * nose], 6, 3);
        box(6, -5, 5, 24, 5, 8, R.bark, 1);
        box(12, -4, 8, 24, 4, 16, R.tile, 1);
        box(6, -5, 8, 12, 5, 21, c, 1, pane(13, 18, 5));
        box(5, -6, 21, 13, 6, 23, R.bark, 0);
        p.post(21 * nose, 0, 16, 25, R.bark, 0);
        smoke(p, 21 * nose, 0, 26, f);
      };
      const wagon = () => {
        wheels(p, [-18 * nose, -4 * nose], 7, 3);
        box(-24, -6, 5, 3, 6, 10, c, 2);
        box(-24, -6, 10, 3, 6, 20, R.wood, 2, pane(12, 18, 6));
        box(-25, -7, 20, 4, 7, 23, c, 1);
      };
      if (nose > 0) {
        wagon();
        engine();
      } else {
        engine();
        wagon();
      }
      return;
    }
    const lift = age === 5 ? 4 : 3;
    if (age < 5) wheels(p, [-14, 14], 6, 2);
    else p.box(-22, -4, 1, 22, 4, 3, [MINT, MINT, MINT, MINT], 1);
    const [r, s] = age === 2 ? [R.plaster, 2] : [R.plaster, 3];
    box(-24, -6, lift, 24, 6, lift + 6, age < 5 ? c : r, age === 2 ? 1 : age < 5 ? 2 : s);
    box(-24, -6, lift + 6, age === 5 ? 21 : 24, 6, lift + 16, r, s, pane(lift + 8, lift + 14, age === 2 ? 5 : 9));
    box(-23, -5, lift + 16, 20, 5, lift + 18, age === 2 ? c : R.stone, age === 2 ? 1 : 3);
    if (age < 5) {
      p.line([0, 0, lift + 18], [-5, 0, lift + 24], R.bark[1]);
      p.line([-5, 0, lift + 24], [2, 0, lift + 29], R.bark[1]);
      p.line([2, -4, lift + 29], [2, 4, lift + 29], R.bark[1]);
    }
  }, { frames: 4, fps: 6, room: 30 });

/** Lamp for the street of each age. */
export const lantern = (age: Age, _v: number, mirror: boolean): Sprite =>
  draw(`ages.${age}.lamp`, [1, 1], 48, mirror, [[0, 0, age === 1 ? 24 : 31, 30]], (p) => {
    const [x, y] = [0, 0];
    if (age === 1) {
      p.turn(x, y, 0, 4, () => 2.4, R.bark, 1);
      p.post(x, y, 4, 20, R.bark, 1);
      p.turn(x, y, 20, 28, (t) => (t < 0.75 ? 2 + t * 2.4 : 4 - (t - 0.75) * 14), PAPER_LIT, 1.5, (t) => (t > 0.75 || t < 0.1 ? R.bark[0] : 0));
    } else if (age === 2) {
      p.turn(x, y, 0, 3, () => 2.4, R.stone, 2);
      p.post(x, y, 3, 28, R.stone, 3);
      p.box(x - 1, y - 1, 28, x + 7, y + 2, 30, R.water, 2);
      p.turn(x + 5, y, 25, 28, () => 2, PAPER_LIT, 2);
    } else {
      p.post(x, y, 0, 33, age < 5 ? R.tile : R.plaster, 3);
      p.box(x - 1, y - 1, 33, x + 9, y + 3, 35, age < 5 ? R.tile : R.plaster, 3);
      p.box(x + 1, y - 1, 32, x + 9, y + 3, 33, PAPER_LIT, 2);
      if (age === 5) p.turn(x, y, 10, 13, () => 1.8, [MINT, MINT, MINT, MINT], 1);
      else p.box(x - 3, y + 1, 15, x + 4, y + 2, 25, R.lacquer, 2, (_q, _a, z) => (z % 4 === 0 ? R.plaster[3] : 0));
    }
  });
