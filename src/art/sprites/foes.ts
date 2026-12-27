import type { Sprite } from "../canvas";
import { rows } from "../figure";
import { hash } from "../noise";
import { FIRE, R } from "../palette";
import type { Pen } from "../piece";
import { bubbles } from "./depths";
import { orb, sparks } from "./glade";
import { bolt, GILT } from "./heavens";
import { draw, type Ramp } from "./homes";
import { kind, type Family } from "./leisure";
import { crystal, GEMS } from "./moon";
import { LEGS, GOWN, HAKAMA, ARMOUR } from "./people";
import { HOOD, STAFF } from "./plenty";
import { BOW, folk, LANCE, RIBBONS } from "./skyfolk";
import { GLOW, GOLD, MANA, ROSE, WHITE, type World } from "./worlds";

/** The great beasts that come once a year, what is put up after they are driven off, and people in costume. */

const { sin, cos, PI, abs, floor, round, max } = Math;

/** Beasts of the four worlds: the quake catfish, the rift golem, the storm roc and the leviathan. `cast` paints it all in one metal. */
export function beast(p: Pen, w: World, x: number, y: number, z: number, s: number, f: number, cast?: Ramp, great = false): void {
  const c = (r: Ramp): Ramp => cast ?? r;
  const lit = (slot: number) => (cast ? cast[3] : slot);
  const b = [0, 1, 2, 1][f % 4] * (cast ? 0 : 1);
  const eye = great ? ROSE : GOLD;
  if (w === 1) {
    const skin = c(great ? [R.bark[0], R.lacquer[0], R.lacquer[1], R.lacquer[2], R.lamp[1]] : [R.tile[0], R.water[0], R.water[1], R.water[2], R.water[4]]);
    // Tail first, then body and head, all in one curve.
    for (let i = 0; i < 16; i++) { const t = i / 15; orb(p, x - (12 - i * 1.5) * s, y - sin(t * 4 + f * 0.8) * 5 * s * (1 - t), z + b * t, (2.4 + sin(t * PI * 0.56) * 7.4) * s, skin, 2.4, (h, q) => (h < 0.3 ? c(R.sand)[2] : hash(round(q * 6 + i), round(h * 7), 3) > 0.9 ? skin[4] : 0)); }
    for (const e of [-1, 1]) for (let q = 0; q < 9 * s; q++) for (let g = 0; g < (9 * s - q) * 0.7; g++) p.dot(x - 13 * s - q * 0.7, y + e * q * 0.8, z + 3 * s + q * 0.8 - g * 0.6 + b, skin[(q + g) % 3 ? 2 : 1]);
    const hx = x + 12 * s;
    // A mouth as wide as its head.
    for (let g = -1; g <= 1; g += 0.04) { const [px, py] = [hx + cos(g * 1.5 - 0) * 8.4 * s * 0.8, y + sin(g * 1.5) * 9 * s]; p.dot(px, py, z + 5 * s + b, lit(R.lacquer[2])); p.dot(px, py, z + 4 * s + b, lit(R.lacquer[0])); if (round(g * 25) % 5 === 0) p.dot(px, py, z + 6 * s + b, WHITE); }
    for (const e of [-1, 1]) {
      orb(p, hx + 3 * s, y + e * 5 * s, z + 10 * s + b, 1.9 * s, [lit(eye), lit(eye), WHITE], 1.2);
      p.dot(hx + 5 * s, y + e * 5 * s, z + 12 * s + b, R.bark[0]);
      for (let q = 0; q < 17 * s; q++) for (const h of [0, 1]) p.dot(hx + 6 * s + q * 0.6, y + e * (6 * s + q * 0.7), z + 6 * s + h + sin(q * 0.3 + f) * 2.4 * s + b, skin[4]);
    }
    if (great) for (const e of [-1, 1]) for (let q = 0; q < 8 * s; q++) for (const h of [0, 1]) p.dot(hx - q * 0.4 + h, y + e * (4 * s + q * 0.3), z + 15 * s + q + b, lit(q > 5 * s ? WHITE : GOLD));
    if (!cast) sparks(p, x, y, 20 * s, z, 16, 14, f, [R.sand[1], R.earth[2], WHITE]);
  } else if (w === 2) {
    const stone = c(great ? [R.bark[0], R.stone[0], R.tile[1], R.tile[2], R.tile[3]] : [R.bark[0], R.stone[0], R.stone[1], R.stone[2], R.stone[3]]);
    const glow = great ? ROSE : MANA;
    const block = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => p.box(round(x + x0 * s), round(y + y0 * s), round(z + z0 * s + (z0 > 8 ? b : 0)), round(x + x1 * s), round(y + y1 * s), round(z + z1 * s + (z0 > 8 ? b : 0)), stone, k, (q, i, j) => (hash((i + 90) >> 1, (j + 90) >> 1, k + 7) > 0.88 ? stone[1] : abs(((i + 90) % 11) - ((j + 90) % 9)) < 1 && hash((i + 90) >> 3, (j + 90) >> 3, k) > 0.5 ? lit(glow) : 0));
    block(-9, -6, 0, -2, 4, 11, 2); block(2, -4, 0, 9, 6, 11, 2);
    block(-17, -5, 5 + (f % 2), -10, 3, 25, 2);
    block(-11, -6, 11, 11, 6, 28, 3);
    orb(p, x, y + 6 * s, z + 16 * s + b, 3.4 * s, [lit(glow), lit(glow), WHITE], 1.2);
    block(-5, -5, 28, 5, 5, 38, 3);
    for (const e of [-1, 1]) { p.box(round(x + e * 2.6 * s - s), round(y + 5 * s), round(z + 32 * s + b), round(x + e * 2.6 * s + s), round(y + 5 * s + 1), round(z + 34 * s + b), [lit(eye), lit(eye), WHITE], 1); }
    for (const [a, d, h] of [[-9, -2, 9], [9, -2, 8], [-5, -4, 12], [5, -3, 11]]) crystal(p, x + a * s, y + d * s, z + (abs(a) > 6 ? 27 : 36) * s + b, h * s, 2 * s, cast ? ([cast[0], cast[1], cast[2], cast[3], WHITE] as never) : GEMS[great ? 1 : 0]);
    block(11, -3, 4 + ((f + 1) % 2), 18, 5, 24, 2);
    if (!cast) sparks(p, x, y, 18 * s, z, 30, 14, f, [glow, WHITE]);
  } else if (w === 3) {
    const plume = c(great ? [R.bark[0], R.tile[0], R.tile[1], R.lacquer[1], GOLD] : [R.stone[0], R.stone[1], R.tile[2], R.tile[3], R.stone[4]]);
    const flap = [0.95, 0.5, -0.05, 0.5][cast ? 1 : f % 4];
    const up = z + 12 * s + b;
    for (const e of [-1, 1]) for (let q = 0; q < 26 * s; q += 0.7) {
      const t = q / (26 * s);
      const wide = (11 - t * 5) * s;
      for (let g = 0; g < wide; g += 0.7) p.dot(x + 4 * s - g - t * 5 * s, y + e * (4 * s + q), up + 7 * s + sin(t * 1.7) * q * flap - g * 0.25, g > wide - 2 ? plume[floor(q / 3) % 2 ? 4 : 1] : floor(q / 4) % 2 ? plume[2] : plume[3]);
    }
    for (let q = 0; q < 13 * s; q++) for (let g = -q * 0.45; g <= q * 0.45; g += 0.7) p.dot(x - 7 * s - q, y + g, up + 4 * s - q * 0.3, floor(g) % 3 === 0 ? plume[4] : plume[2]);
    orb(p, x - 2 * s, y, up, 7 * s, plume, 2.4, (t, q) => ((floor(t * 9) + floor(q * 5)) % 4 === 0 ? plume[1] : 0));
    orb(p, x + 5 * s, y, up + 4 * s, 5.4 * s, plume, 2.8);
    orb(p, x + 10 * s, y, up + 9 * s, 4.4 * s, c(R.plaster), 2.8);
    p.box(round(x + 13 * s), round(y - 1.4 * s), round(up + 11 * s), round(x + 20 * s), round(y + 1.6 * s), round(up + 14 * s), c(GILT), 2);
    p.box(round(x + 18 * s), round(y - s), round(up + 8 * s), round(x + 20 * s), round(y + s), round(up + 11 * s), c(GILT), 1);
    for (const e of [-1, 1]) { p.dot(x + 13 * s, y + e * 3 * s, up + 14 * s, lit(eye)); p.dot(x + 13 * s + 1, y + e * 3 * s, up + 14 * s, R.bark[0]); p.line([x + 9 * s, y + e * 2 * s, up + 16 * s], [x + 2 * s, y + e * 5 * s, up + 22 * s], lit(great ? ROSE : GOLD)); p.line([x, y + e * 3 * s, up], [x + 3 * s, y + e * 4 * s, up - 7 * s], c(GILT)[1]); }
    if (!cast && f % 2) for (const [a, d] of [[-14, 10], [12, -14]]) bolt(p, x + a * s, y + d * s, up, 9);
  } else {
    const scale = c(great ? [R.bark[0], R.lacquer[0], R.lacquer[1], R.lacquer[2], GOLD] : [R.tile[0], R.water[0], R.foliage[1], R.foliage[2], MANA]);
    // Three loops out of the ground, and a neck.
    for (const [a, r, d] of [[-15, 6, -4], [-4, 8, 0]]) for (let i = 0; i <= 26; i++) { const g = (i / 26) * PI; const h = (10 + r) * s * sin(g); orb(p, x + (a + cos(g + PI) * r) * s, y + d * s, z + max(0, h - 4 * s) + (i > 6 && i < 20 ? b : 0), 4.2 * s, scale, 2.4, (t, q) => (t < 0.35 ? c(R.sand)[2] : (i + floor(q * 3)) % 4 === 0 ? scale[1] : 0)); if (i % 4 === 2) p.box(round(x + (a + cos(g + PI) * r) * s), round(y + d * s), round(z + h + 4 * s + b), round(x + (a + cos(g + PI) * r) * s) + 1, round(y + d * s) + 2, round(z + h + 8 * s + b), [lit(MANA), lit(MANA), WHITE], 1); }
    for (let i = 0; i < 26; i++) { const t = i / 25; orb(p, x + (9 + sin(t * 3 + 0.4) * 4) * s, y + 3 * s, z + t * 26 * s + b * t, (4.8 - t) * s, scale, 2.4, (h, q) => (q > 0.3 ? c(R.sand)[2] : (i + floor(q * 3)) % 4 === 0 ? scale[1] : h < 0 ? 0 : 0)); }
    const [hx, hy, hz] = [x + 13 * s, y + 3 * s, z + 27 * s + b];
    orb(p, hx, hy, hz, 5.6 * s, scale, 2.6);
    p.box(round(hx + 2 * s), round(hy - 3 * s), round(hz + 2 * s), round(hx + 12 * s), round(hy + 3 * s), round(hz + 6 * s), scale, 2);
    p.box(round(hx + 2 * s), round(hy - 2.4 * s), round(hz - (1 + (f % 2)) * s), round(hx + 10 * s), round(hy + 2.4 * s), round(hz + 1 * s), scale, 1);
    for (let i = 0; i < 4; i++) p.box(round(hx + (4 + i * 2) * s), round(hy + 3 * s), round(hz + s), round(hx + (4 + i * 2) * s) + 1, round(hy + 3 * s) + 1, round(hz + 3 * s), R.plaster, 3);
    for (const e of [-1, 1]) { orb(p, hx + 3 * s, hy + e * 3 * s, hz + 6 * s, 1.3 * s, [lit(eye), lit(eye), WHITE], 1.2); for (let q = 0; q < 10 * s; q++) for (let g = 0; g < 3; g++) p.dot(hx - 2 * s - q * 0.7 + g, hy + e * (3 * s + q * 0.6), hz + 7 * s + q * 0.7, q % 3 ? scale[3] : scale[4]); }
    p.line([hx, hy, hz + 10 * s], [hx + 6 * s, hy, hz + 16 * s], lit(GOLD)); orb(p, hx + 6 * s, hy, hz + 15 * s, 1.6 * s, [lit(GLOW[4]), lit(GLOW[4]), WHITE], 1.2);
    if (!cast) bubbles(p, x, y, z, 40, 16, f);
  }
}
export const FOE_NAMES: Record<World, string> = { 1: "Quake catfish", 2: "Rift golem", 3: "Storm roc", 4: "Leviathan of the deep" };
/** The beast itself, as it stands before a town. Its second design is the great one of every fifth year. */
export const foe = (w: World) => (v: number, mirror: boolean): Sprite => draw(`foe.${w}`, [3, 3], 96, mirror, [[24, 24, 20, 50]], (p, f) => beast(p, w, 24, 24, w === 3 ? 6 : 0, 1.35, f, undefined, v > 0), { frames: 4, fps: 4, room: 26 });

const METAL: Ramp[] = [[R.wood[0], R.wood[1], R.wood[2], R.wood[3], R.lamp[2]], [R.stone[0], R.stone[1], R.stone[2], R.stone[3], WHITE], [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2], WHITE], [R.water[0], R.water[1], R.water[2], R.water[3], R.water[5]]];
export const statuesOf = (w: World): Family => ({
  trophy: kind("beast trophy", [1, 1], 40, (p, _w, v) => {
    p.box(-6, -6, 0, 6, 6, 4, R.stone, 2); p.box(-5, -5, 4, 5, 5, 12, v % 2 ? R.lacquer : R.tile, 2, (q, i, j) => (q !== "top" && abs(i) < 3 && j > 5 && j < 10 ? GOLD : 0));
    beast(p, w, -1, 0, 12, 0.36, 0, METAL[(v + 2) % 4]);
  }),
  statue: kind("beast statue", [2, 2], 72, (p, _w, v, _f, W, D, z) => {
    p.box(4, 4, z, W - 4, D - 4, z + 5, R.stone, 3); p.box(7, 7, z + 5, W - 7, D - 7, z + 13, R.stone, 2, (q, i, j) => (q !== "top" && i > 12 && i < 20 && j > z + 6 && j < z + 11 ? GOLD : 0));
    beast(p, w, 15, 16, z + 13, 0.72, 0, METAL[v % 4]);
  }),
  monument: kind("beast monument", [3, 3], 100, (p, _w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 4, D - 4, z + 4, R.stone, 3); p.box(8, 8, z + 4, W - 8, D - 8, z + 9, METAL[(v + 1) % 4], 2); p.box(11, 11, z + 9, W - 11, D - 11, z + 18, R.stone, 2, (q, i, j) => (q !== "top" && i > 15 && i < 32 && j > z + 11 && j < z + 16 ? (i % 3 ? GOLD : R.bark[1]) : 0));
    beast(p, w, 23, 24, z + 18, 1.05, 0, METAL[v % 4], true);
    for (const [a, b] of [[7, D - 7], [W - 7, D - 7], [W - 7, 7]]) { p.turn(a, b, z + 4, z + 14, () => 2, R.stone, 2.4); orb(p, a, b, z + 14 + (f % 2 ? 0 : 1), 2.6, w === 1 ? [FIRE[0], FIRE[1], FIRE[2]] : [GLOW[w], GLOW[w], WHITE], 1.4); }
  }),
});

// People in costume

const STRAW = rows(`
  ....yyyy....
  ...yyyyyy...
  ..rrrrrrrr..
  yyyyyyyyyyyy
  .hhhhhhhhh..
  .......hhh..
`);
const WIZARD = rows(`
  .......t...
  .....ttt...
  ....tttt...
  ...ttttt...
  ..gggggggg.
  tttttttttttt
  .....hhhhh.
  .......hhh.
`);
const VISOR = rows(`
  ...hhhhhh..
  ..hhhhhhhh.
  .zzzzzzzhhh
  .zwzzzzzhh.
  ......hhhh.
  .......hh..
`);
const MECHA = rows(`
  g.......g..
  .g..r..g...
  ..gwwwg....
  .wwwwwwww..
  wwwwwwwwww.
  wzzzzwwwww.
  wzzzzwwrww.
  wwwwwwwwww.
  .wwrrwwww..
`);
const EARS = rows(`
  ..h....h...
  .hph..hph..
  .hhhhhhhhh.
  .hhhhhhhhhh
  .......hhhh
  .......hhhh
  ........hhh
`);
const FOXMASK = rows(`
  ..w...w....
  .wrw.wrwhh.
  .wwwwwwhhhh
  wkwwkwwhhhh
  .wwwwwwhhh.
  ..rwr..hhh.
`);
const SPIKES = rows(`
  .h..h..h..h
  .hh.hh.hhhh
  hhhhhhhhhhh
  .zzzzzzzzz.
  .......hh.h
  .......hhh.
`);
const TWINS = rows(`
  ...hhhhhh..
  g.hhhhhhh.g
  hhhhhhhhhhh
  hh.....hhhh
  hh......hhh
  hh.......hh
  .h.......hh
  .........h.
`);
const MASCOT = rows(`
  .ww.....ww..
  .wwwwwwwww..
  wwwwwwwwwww.
  wwkwwwkwwww.
  wwwwpwwwwww.
  wrwwwwwrwww.
  .wwwwwwwww..
  ..wwwwwww...
`);
const KATANA = rows(`
  v......
  .v.....
  .vv....
  ..vv...
  ...vv..
  ....gg.
  ....n..
`);
const BUSTER = rows(`
  .....z.
  ....zz.
  zzzzzzw
  wwwwwww
  zzzzzzw
`);
const MIC = rows(`
  .kk.
  kkkk
  .kk.
  ..n.
  ..n.
`);
const COAT: [number, number][] = [[0, 2], [1, 2], [3, 2]];
export const COSPLAY = {
  strawhat: ["Straw hat adventurer", folk("strawhat", { legs: LEGS, hair: [STRAW, -1, -1], dress: [[0, 2], [5, 2], [1, 2]], low: R.water, inks: { y: [R.crop, 3], r: [R.lacquer, 2] } })],
  youngmage: ["Costumed mage", folk("youngmage", { legs: GOWN, hair: [WIZARD, -1, -2], front: [STAFF, -5, -14], dress: [[1, 1], [4, 1], [0, 1]], inks: { t: [R.tile, 1], g: [R.lamp, 1], z: MANA, b: [R.lamp, 1], r: ROSE } })],
  cybervisor: ["Neon runner", folk("cybervisor", { legs: LEGS, hair: [VISOR, 0, 0], dress: [[4, 1], [1, 1], [0, 1]], low: R.bark, inks: { z: MANA, w: WHITE } })],
  mechapilot: ["Robot costume", folk("mechapilot", { legs: HAKAMA, torso: ARMOUR, hair: [MECHA, 0, -2], front: [BUSTER, -7, -9], dress: [[5, 4], [1, 3], [0, 2]], low: R.stone, inks: { g: GOLD, r: [R.lacquer, 2], w: [R.plaster, 3], z: MANA } })],
  catidol: ["Cat-ear idol", folk("catidol", { legs: LEGS, hair: [EARS, 0, -2], front: [MIC, -4, -9], dress: [[4, 4], [0, 3], [1, 4]], low: R.sakura, inks: { p: [R.sakura, 4], k: [R.bark, 1] } })],
  foxmask: ["Fox mask wanderer", folk("foxmask", { legs: HAKAMA, hair: [FOXMASK, -1, -1], front: [KATANA, -8, -9], dress: [[0, 1], [1, 1], [3, 1]], low: R.tile, inks: { w: [R.plaster, 3], r: [R.lacquer, 2], k: R.bark[0], v: [R.stone, 4], g: GOLD } })],
  checkblade: ["Checkered swordsman", folk("checkblade", { legs: HAKAMA, hair: [SPIKES, -1, -1], front: [KATANA, -8, -9], dress: [[3, 2], [2, 2], [4, 2]], low: R.bark, inks: { z: [R.lacquer, 2], v: [R.water, 5], g: GOLD } })],
  leafrunner: ["Headband runner", folk("leafrunner", { legs: LEGS, hair: [SPIKES, -1, -1], dress: [[2, 1], [5, 1], [1, 2]], low: R.bark, inks: { z: [R.stone, 4] } })],
  starheroine: ["Star heroine", folk("starheroine", { legs: LEGS, hair: [TWINS, -1, -1], back: [RIBBONS, -7, -13], dress: COAT, low: R.plaster, inks: { g: GOLD, z: ROSE, y: MANA } })],
  mascot: ["Town mascot", folk("mascot", { legs: LEGS, hair: [MASCOT, -1, -1], dress: [[5, 4], [0, 4], [1, 4]], low: R.plaster, inks: { w: [R.plaster, 3], k: R.bark[0], p: ROSE, r: [R.sakura, 4] } })],
  dragonknight: ["Cardboard knight", folk("dragonknight", { legs: HAKAMA, torso: ARMOUR, hair: [HOOD, -1, 0], front: [LANCE, -3, -20], dress: [[2, 2], [5, 3], [0, 2]], low: R.wood, inks: { w: [R.wood, 3], v: [R.stone, 4] } })],
  bowhunter: ["Costumed archer", folk("bowhunter", { legs: LEGS, hair: [TWINS, -1, -1], front: [BOW, -3, -11], dress: [[3, 1], [2, 1], [0, 1]], low: R.sand, inks: { g: [R.foliage, 3], z: GOLD } })],
} as const;
