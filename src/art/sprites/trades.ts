import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { block, type Skin } from "./ages";
import { orb } from "./glade";
import { GILT } from "./heavens";
import { barrel, draw, type Ramp } from "./homes";
import { folk, type Family, type Kind } from "./leisure";
import { board, canopy, drape, garland, GLOW, GOLD, house, hue, INK, light, plant, tower, WHITE, WOOD, type Make, type World } from "./worlds";

/** Places to work, more services, and everything that flies: airstrips, airports, and what takes off there. Every world has its own colours. */

const { sin, cos, PI, abs, floor, max, round } = Math;
const kind = (name: string, size: [number, number], high: number, paint: Kind["draw"]): Kind => ({ name, size, high, draw: paint });
const METAL: Record<World, Ramp> = { 1: R.stone, 2: R.bark, 3: GILT, 4: R.stone };
const SKINS: Record<World, Skin[]> = { 1: ["brick", "cream", "panel", "glass"], 2: ["green", "dark"], 3: ["shell", "cream"], 4: ["curtain", "panel"] };

/** A house of several floors in the manner of the world, with a flat roof that things can stand on. */
function floors(p: Pen, w: World, v: number, x0: number, y0: number, x1: number, y1: number, z: number, n: number, shop = false): number {
  const top = block(p, x0, y0, x1, y1, z, n, { skin: SKINS[w][v % SKINS[w].length], floor: 11, v, door: true, shop });
  p.box(x0 - 1, y0 - 1, top, x1 + 1, y1 + 1, top + 2, w === 1 ? R.stone : hue(w, v), 2);
  return top + 2;
}
/** A round sign on a pole, with a picture that says what goes on inside. */
const sign = (p: Pen, w: World, art: string[], x: number, y: number, z: number) => {
  p.post(x, y, z, z + 13, METAL[w], 2);
  p.box(x - 6, y - 1, z + 12, x + 6, y + 1, z + 23, WOOD[w], 1, (q) => (q === "top" ? 0 : R.plaster[3]));
  board(p, art, INK, x, y + 1, z + 14);
};
const box = (p: Pen, x: number, y: number, z: number, l: number, d: number, h: number, c: Ramp) => p.box(x, y, z, x + l, y + d, z + h, c, 2, (q, i) => (q !== "top" && i % 3 === 0 ? c[1] : 0));
const crates = (p: Pen, w: World, v: number, x: number, y: number, z: number, n: number) => {
  for (let i = 0; i < n; i++) box(p, x + (i % 3) * 7, y + (i % 2) * 2, z + floor(i / 3) * 6, 6, 6, 6, i % 2 ? hue(w, v + i) : WOOD[w]);
};
/** A cart, a car, or whatever pulls loads in this world. */
const cart = (p: Pen, w: World, x: number, y: number, z: number, c: Ramp) => {
  p.box(x, y, z + 3, x + 14, y + 7, z + 8, c, 2);
  p.box(x + 3, y + 1, z + 8, x + 10, y + 6, z + 12, R.plaster, 3, (q, i) => (q !== "top" && i % 4 ? R.water[w === 1 ? 3 : 4] : 0));
  for (const q of [3, 11]) for (let g = 0; g < 6.3; g += 0.3) p.dot(x + q + cos(g) * 2, y + 7, z + 2.4 + sin(g) * 2, R.bark[0]);
  p.dot(x + 14, y + 5, z + 5, GLOW[w]);
};
const ART = {
  yen: ["y...y", ".y.y.", "yyyyy", "..y..", "yyyyy", "..y.."],
  letter: ["kkkkkkk", "kw...wk", "k.w.w.k", "k..w..k", "kkkkkkk"],
  scissors: ["k...k", ".k.k.", "..k..", ".r.r.", "r.r.r", ".r.r."],
  thread: [".nnn.", "rrrrr", "rRrRr", "rrrrr", ".nnn."],
  book: ["rrr.rrr", "rwwrwwr", "rwwrwwr", "rwwrwwr", "rrrrrrr"],
  cross: ["..r..", "..r..", "rrrrr", "..r..", "..r.."],
  drop: ["..m..", ".mmm.", "mmmmm", "mwmmm", ".mmm."],
  leaf: ["..gg.", ".gGgg", "gGggg", "gggg.", "k...."],
  shield: ["yyyyy", "yrrry", "yryry", ".yry.", "..y.."],
  flame: ["..r..", ".rr..", ".rorr", "rooor", ".ooo."],
  toy: ["rr.yy", "rr.yy", ".....", "gg.ee", "gg.ee"],
  star: ["...y...", "..yyy..", "yyyyyyy", ".yyyyy.", ".yy.yy."],
};
const awn = (p: Pen, w: World, v: number, x0: number, x1: number, y: number, z: number) => drape(p, hue(w, v), x0, y, x1, y + 6, z, w);

export const jobsOf = (_w: World): Family => ({
  office: kind("office", [4, 4], 96, (p, w, v, f, W, D, z) => {
    house(p, w, v + 2, 5, 5, W - 8, D - 14, z, 15, f, "wdww", 1);
    const top = house(p, w, v, 9, 8, W - 14, D - 19, z + 15, 14, f, "www", 11);
    for (let i = 0; i < 4; i++) p.box(8 + i * 11, D - 12, z, 10 + i * 11, D - 10, z + 13, WOOD[w], 2);
    p.box(6, D - 14, z + 13, W - 8, D - 9, z + 15, hue(w, v), 2);
    sign(p, w, ART.book, W - 5, D - 7, z);
    folk(p, w, v, 22, D - 5, z, f, true); folk(p, w, v + 1, 40, D - 5, z, f);
    light(p, w, 12, D - 14, top - 6, v);
  }),
  bank: kind("bank", [4, 4], 92, (p, w, v, f, W, D, z) => {
    for (let i = 0; i < 3; i++) p.box(6 + i, 6 + i, z + i * 2, W - 6 - i, D - 7 - i, z + i * 2 + 2, R.stone, 3);
    const y1 = D - 16, up = z + 6;
    p.box(10, 9, up, W - 10, y1, up + 26, w === 1 ? R.plaster : WOOD[w], 2, (q, i, e) => (q !== "top" && e > up + 5 && e < up + 19 && i % 9 > 4 ? PAPER_LIT[1] : 0));
    for (let i = 0; i < 5; i++) p.turn(12 + i * 10, y1 + 4, up, up + 24, () => 2, R.plaster, 3.4);
    p.box(8, 7, up + 24, W - 8, y1 + 7, up + 28, R.plaster, 3);
    p.gableFront(y1 + 7, 8, W - 8, up + 28, up + 28, 12, [6, W - 6], () => R.plaster[2]);
    p.gableY(6, W - 6, 6, y1 + 8, up + 28, 12, w === 1 ? "copper" : "slate");
    board(p, ART.yen, INK, W / 2, y1 + 8, up + 29);
    p.turn(W - 8, D - 6, z, z + 6, () => 3, GILT, 3); p.turn(8, D - 6, z, z + 6, () => 3, GILT, 3);
    folk(p, w, v, W / 2 + 5, D - 5, z, f);
  }),
  taxi: kind("drivers' stand", [3, 2], 46, (p, w, v, f, W, D, z) => {
    canopy(p, w, v, 3, 3, 27, 15, z, 19);
    p.box(5, 5, z + 4, 23, 9, z + 6, WOOD[w], 3);
    folk(p, w, v, 9, 11, z, f, true); folk(p, w, v + 2, 18, 11, z, f);
    cart(p, w, 30 - (f % 2), 5, z, hue(w, v)); cart(p, w, 26, 20, z, hue(w, v + 1));
    sign(p, w, ART.star, 7, D - 6, z);
  }),
  courier: kind("courier office", [3, 3], 70, (p, w, v, f, W, D, z) => {
    house(p, w, v + 1, 4, 4, W - 8, D - 18, z, 17, f, "wdh", 10);
    awn(p, w, v, 4, 30, D - 18, z + 15);
    crates(p, w, v, 6, D - 13, z, 5);
    cart(p, w, 29, D - 11 + (f % 2 ? 0 : 1), z, hue(w, v + 2));
    sign(p, w, ART.letter, W - 5, D - 14, z);
    folk(p, w, v, 27, D - 5, z, f);
  }),
  depot: kind("goods depot", [5, 4], 74, (p, w, v, f, W, D, z) => {
    const c = hue(w, v);
    p.box(5, 5, z, W - 24, D - 20, z + 26, w === 1 ? R.stone : WOOD[w], 3, (q, i, e) => (q === "top" ? 0 : e < z + 18 && i % 17 > 4 && i > 6 ? (e % 3 ? R.tile[1] : R.tile[0]) : i % 5 === 0 ? (w === 1 ? R.stone[2] : WOOD[w][1]) : 0));
    p.gable(3, W - 22, 3, D - 18, z + 26, 9, w === 1 ? "slate" : "copper");
    p.box(5, D - 20, z, W - 24, D - 14, z + 4, R.stone, 2);
    crates(p, w, v, W - 21, 8, z, 9); crates(p, w, v + 1, W - 21, 24, z, 6);
    cart(p, w, 10, D - 11, z, c); cart(p, w, 34 + (f % 4), D - 10, z, hue(w, v + 1));
    p.post(W - 6, D - 22, z, z + 40, METAL[w], 2);
    p.line([W - 6, D - 22, z + 39], [W - 30, D - 22, z + 34], c[2]);
    p.line([W - 24, D - 22, z + 35], [W - 24, D - 22, z + 20 + (f % 3)], R.bark[0]);
    folk(p, w, v, W - 14, D - 6, z, f, true);
  }),
  press: kind("newspaper press", [3, 3], 84, (p, w, v, f, W, D, z) => {
    const top = floors(p, w, v, 4, 4, W - 6, D - 15, z, 3);
    p.box(10, 8, top, W - 16, 12, top + 14, WOOD[w], 1, (q, i, e) => (q !== "top" && (e - top) % 4 > 1 && hash(i >> 1, e >> 2, v) > 0.3 ? WHITE : 0));
    for (let i = 0; i < 4; i++) p.box(7 + i * 5, D - 12 + (i % 2), z, 11 + i * 5, D - 7, z + 4 + (i % 3) * 2, R.plaster, 3, (q, a, e) => (q !== "top" && e % 2 ? R.plaster[1] : 0));
    folk(p, w, v, W - 12, D - 6, z, f, true);
    sign(p, w, ART.letter, W - 5, D - 9, z);
  }),
  salon: kind("hair salon", [2, 2], 56, (p, w, v, f, W, D, z) => {
    house(p, w, v + 3, 3, 3, W - 5, D - 10, z, 15, f, "dw", 9);
    awn(p, w, v, 3, W - 5, D - 10, z + 13);
    // The turning pole of barbers.
    p.turn(W - 4, D - 5, z + 3, z + 17, () => 1.8, R.plaster, 3, (t, q) => (floor(t * 9 + q * 1.4 + f * 0.5) % 3 === 0 ? R.lacquer[2] : floor(t * 9 + q * 1.4 + f * 0.5) % 3 === 1 ? R.water[2] : 0));
    p.turn(W - 4, D - 5, z, z + 3, () => 2.6, METAL[w], 2);
    board(p, ART.scissors, INK, 9, D - 4, z + 7);
  }),
  studio: kind("picture studio", [4, 4], 86, (p, w, v, f, W, D, z) => {
    const top = floors(p, w, v + 1, 4, 4, W - 14, D - 20, z, 2);
    p.turn(18, 16, top, top + 14, (t) => 9 * Math.sqrt(max(0, 1 - t * t)) + 0.4, hue(w, v), 3);
    p.post(38, 12, top, top + 20, METAL[w], 2); orb(p, 38, 12, top + 21, 2, [f % 2 ? R.lacquer[3] : R.lacquer[1], R.lacquer[2], WHITE], 1);
    // A set in the yard, with a camera and lamps.
    p.box(8, D - 16, z, 34, D - 14, z + 18, WOOD[w], 1, (q, i, e) => (q === "top" ? 0 : e > z + 11 + sin(i * 0.4) * 3 ? R.water[4] : e > z + 6 ? R.foliage[3] : R.sand[3]));
    folk(p, w, v, 18, D - 8, z, f, true); folk(p, w, v + 2, 26, D - 9, z, f, true);
    p.post(44, D - 7, z, z + 9, R.bark, 1); p.box(40, D - 9, z + 9, 47, D - 5, z + 14, R.bark, 1);
    for (const x of [6, 52]) { p.post(x, D - 6, z, z + 20, METAL[w], 1); orb(p, x, D - 6, z + 21, 2.4, [GLOW[w], GLOW[w], WHITE], 1); }
  }),
  tailor: kind("tailor", [2, 2], 54, (p, w, v, f, W, D, z) => {
    house(p, w, v, 3, 3, W - 5, D - 11, z, 15, f, "od", 9);
    for (let i = 0; i < 4; i++) p.cloth(D - 5, 4 + i * 6, 9 + i * 6, z + 4, z + 14 + round(sin(f * 1.5 + i)), (u, q) => (q % 5 === 0 ? WHITE : hue(w, v + i)[u === 0 ? 1 : 2]));
    p.box(3, D - 6, z + 14, W - 4, D - 5, z + 15, WOOD[w], 1);
    sign(p, w, ART.thread, W - 4, D - 10, z + 2);
  }),
  arcade: kind("covered shopping street", [5, 4], 66, (p, w, v, f, W, D, z) => {
    for (const [y, q] of [[5, 0], [D - 20, 2]] as const) for (let i = 0; i < 4; i++) {
      const x = 5 + i * 18;
      p.box(x, y, z, x + 16, y + 13, z + 20, i % 2 ? R.plaster : WOOD[w], 2, (e, a, h) => (e !== "top" && h - z < 13 && h - z > 3 && a % 16 > 2 ? PAPER_LIT[1 + ((a >> 2) % 2)] : e !== "top" && h - z > 14 ? hue(w, v + i + q)[2] : 0));
    }
    // A long roof of glass over the lane.
    p.field(3, W - 3, 15, D - 16, (_x, y) => z + 26 + sin(((y - 15) / (D - 31)) * PI) * 13, 2, (x, y, d) => (d ? METAL[w][1] : x % 9 === 0 || (y % 8 === 0) ? METAL[w][2] : R.water[(x + y) % 11 < 3 ? 5 : 4]));
    garland(p, [6, D - 5, z + 19], [W - 6, D - 5, z + 19], 4, w, v, true);
    for (let i = 0; i < 5; i++) folk(p, w, v + i, 10 + i * 14, D - 4 + (i % 2), z, f + i, i % 2 > 0);
    p.box(W / 2 - 12, D - 7, z + 21, W / 2 + 12, D - 5, z + 29, hue(w, v), 2);
    board(p, ART.star, INK, W / 2, D - 4, z + 21);
  }),
  lab: kind("research lab", [4, 4], 104, (p, w, v, f, W, D, z) => {
    const top = floors(p, w, v + 3, 5, 5, 34, D - 13, z, 4);
    p.box(34, 12, z, W - 5, D - 12, z + 16, R.plaster, 3, (q, i, e) => (q !== "top" && e - z > 5 && e - z < 12 ? (i % 6 ? R.water[3] : 0) : 0));
    p.turn(47, 30, z + 16, z + 31, (t) => 11 * Math.sqrt(max(0, 1 - t * t)) + 0.4, R.water, 3.8, (t, q) => (abs((q * 3) % 1) < 0.12 || abs(t - 0.45) < 0.05 ? METAL[w][3] ?? METAL[w][2] : 0));
    // A dish that looks for signals.
    p.post(19, 20, top, top + 9, METAL[w], 2);
    p.turn(19, 20, top + 9, top + 14, (t) => 3 + t * 6, R.plaster, 3); orb(p, 19, 20, top + 18 + (f % 2), 1.6, [GLOW[w], GLOW[w], WHITE], 1);
    plant(p, w, 50, D - 6, v, z, f); folk(p, w, v, 38, D - 5, z, f);
  }),
  callhall: kind("office tower", [4, 4], 150, (p, w, v, f, W, D, z) => {
    const mid = floors(p, w, v + 3, 4, 4, W - 6, D - 9, z, 2, true);
    const top = floors(p, w, v + 2, 9, 8, W - 12, D - 15, mid, 7);
    p.box(14, 13, top, 28, 25, top + 7, R.stone, 2); p.post(40, 18, top, top + 18, METAL[w], 2);
    orb(p, 40, 18, top + 19, 1.8, [f % 2 ? R.lacquer[3] : R.lacquer[1], R.lacquer[2], WHITE], 1);
    folk(p, w, v, 14, D - 4, z, f, true); folk(p, w, v + 1, 34, D - 4, z, f);
  }),
});

export const careOf = (_w: World): Family => ({
  spring: kind("drinking fountain", [2, 2], 40, (p, w, v, f, _W, _D, z) => {
    p.turn(15, 15, z, z + 5, () => 11, R.stone, 3.2); p.turn(15, 15, z + 5, z + 6, () => 9, R.water, 3.4);
    p.turn(15, 15, z + 5, z + 15, () => 2.4, R.stone, 3); p.turn(15, 15, z + 15, z + 18, (t) => 4 + t * 2, hue(w, v), 2.6);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const a = (i / 6) * PI * 2; p.dot(15 + cos(a) * j, 15 + sin(a) * j, z + 20 - (j - 1.5 + (f % 2) * 0.5) ** 2 * 0.45, j % 2 ? WHITE : R.water[5]); }
  }),
  watertower: kind("water tower", [2, 2], 96, (p, w, v, _f, _W, _D, z) => {
    for (const [x, y] of [[6, 6], [24, 6], [6, 24], [24, 24]]) p.post(x, y, z, z + 42, METAL[w], 2);
    for (const q of [14, 28]) { p.line([6, 24, z + q], [24, 24, z + q + 12], METAL[w][1]); p.line([24, 24, z + q], [24, 6, z + q + 12], METAL[w][1]); }
    p.turn(15, 15, z + 40, z + 66, () => 14, w === 1 ? R.wood : hue(w, v), 2.6, (t, q) => (abs(t - 0.2) < 0.03 || abs(t - 0.8) < 0.03 ? R.bark[0] : floor((q + 1) * 9) % 3 === 0 ? (w === 1 ? R.wood[1] : hue(w, v)[1]) : 0));
    p.turn(15, 15, z + 66, z + 78, (t) => 16 * (1 - t) + 0.6, w === 1 ? R.tile : R.plaster, 3);
  }),
  library: kind("reading hall", [4, 3], 80, (p, w, v, f, W, D, z) => {
    house(p, w, v + 1, 5, 4, W - 6, D - 15, z, 20, f, "swdws", 14);
    for (let i = 0; i < 9; i++) p.box(9 + i * 3, D - 9, z, 11 + i * 3, D - 5, z + 6 + (i % 3), [R.lacquer, R.water, R.foliage, R.lamp][i % 4], 1);
    p.box(7, D - 11, z, 38, D - 9, z + 11, WOOD[w], 1);
    sign(p, w, ART.book, W - 8, D - 6, z); folk(p, w, v, 46, D - 6, z, f, true);
  }),
  kinder: kind("kindergarten", [3, 3], 60, (p, w, v, f, W, D, z) => {
    house(p, w, v, 4, 4, 32, 22, z, 13, f, "wdw", 10);
    // A slide, a sand pit and children.
    p.box(6, 30, z, 20, 42, z + 2, WOOD[w], 2, (q) => (q === "top" ? R.sand[3] : 0));
    for (let i = 0; i < 12; i++) p.box(28 + i, 34, z + 13 - i, 29 + i, 39, z + 14 - i, hue(w, v), 2);
    p.box(25, 33, z, 28, 40, z + 14, hue(w, v + 1), 2);
    for (const [x, y, i] of [[11, 36, 0], [16, 39, 1], [40, 26, 2], [44, 42, 3]]) folk(p, w, v + i, x, y, z, f + i, i % 2 > 0);
    sign(p, w, ART.toy, W - 6, 12, z);
  }),
  pharmacy: kind("pharmacy", [2, 2], 56, (p, w, v, f, W, D, z) => {
    house(p, w, v, 3, 3, W - 5, D - 10, z, 15, f, "ds", 9);
    drape(p, R.foliage, 3, D - 10, W - 5, D - 4, z + 13, w);
    for (let i = 0; i < 3; i++) p.turn(6 + i * 5, D - 4, z, z + 5, () => 1.8, [R.water, R.lamp, R.sakura][i], 2);
    sign(p, w, ART.cross, W - 4, D - 6, z + 3);
  }),
  ambulance: kind("ambulance station", [4, 3], 66, (p, w, v, f, W, D, z) => {
    const top = floors(p, w, v + 1, 4, 4, W - 6, D - 18, z, 2, true);
    cart(p, w, 10, D - 14, z, R.plaster); cart(p, w, 32 + (f % 3), D - 13, z, R.plaster);
    for (const x of [16, 38]) board(p, ["..r..", "rrrrr", "..r.."], INK, x + 2, D - 6, z + 5);
    orb(p, 20, D - 9, z + 14, 1.6, [f % 2 ? R.lacquer[3] : R.lacquer[1], R.lacquer[2], WHITE], 1);
    p.box(W / 2 - 7, 10, top, W / 2 + 7, 12, top + 14, R.plaster, 3); board(p, ART.cross, INK, W / 2, 13, top + 5);
  }),
  firehouse: kind("fire station", [4, 3], 92, (p, w, v, f, W, D, z) => {
    const top = floors(p, w, 0, 4, 5, 42, D - 16, z, 2, true);
    tower(p, w, v, 52, 14, z, 6, 48, f);
    cart(p, w, 8, D - 12, z, R.lacquer); cart(p, w, 27 + (f % 3), D - 11, z, R.lacquer);
    board(p, ART.flame, INK, 23, D - 14, top - 9); folk(p, w, v, 50, D - 7, z, f, true);
  }),
  policebox: kind("guard post", [2, 2], 48, (p, w, v, f, W, D, z) => {
    house(p, w, v, 5, 5, 22, 20, z, 15, f, "dw", 8);
    orb(p, 14, 21, z + 17, 2, [R.lacquer[2], R.lacquer[3], WHITE], 1.4);
    folk(p, w, v, 25, 24, z, f); p.box(4, D - 5, z, 18, D - 4, z + 7, WOOD[w], 1, (q, i) => (q !== "top" && i % 6 < 3 ? WHITE : 0));
    sign(p, w, ART.shield, W - 4, 9, z);
  }),
  recycling: kind("recycling yard", [4, 3], 58, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, 34, 22, z + 20, R.foliage, 3, (q, i, e) => (q === "top" ? 0 : e < z + 13 && i > 9 && i < 26 ? R.tile[e % 3 ? 1 : 0] : i % 5 === 0 ? R.foliage[2] : 0));
    p.gable(2, 36, 2, 24, z + 20, 6, "slate");
    for (let i = 0; i < 4; i++) p.box(6 + i * 9, D - 14, z, 13 + i * 9, D - 7, z + 9, [R.water, R.lamp, R.lacquer, R.foliage][i], 2, (q, a) => (q === "top" ? R.bark[(a + i) % 2] : 0));
    crates(p, w, v, 42, 8, z, 6); cart(p, w, 42 + (f % 3), D - 14, z, R.foliage);
    sign(p, w, ART.leaf, W - 5, 26, z);
  }),
  hall: kind("community hall", [4, 4], 88, (p, w, v, f, W, D, z) => {
    house(p, w, v + 1, 6, 6, W - 8, D - 18, z, 20, f, "sdds", 16);
    garland(p, [6, D - 8, z + 24], [W - 6, D - 8, z + 24], 6, w, v);
    for (const x of [6, W - 6]) p.post(x, D - 8, z, z + 25, WOOD[w], 2);
    for (let i = 0; i < 4; i++) folk(p, w, v + i, 14 + i * 11, D - 6 - (i % 2) * 3, z, f + i, i % 2 > 0);
    plant(p, w, W - 6, 12, v, z, f); barrel(p, 8, D - 14, z);
  }),
  prayer: kind("house of silence", [3, 3], 76, (p, w, v, f, W, D, z) => {
    for (let i = 0; i < 2; i++) p.box(7 + i * 2, 5 + i * 2, z + i * 2, W - 7 - i * 2, D - 12 - i * 2, z + i * 2 + 2, R.stone, 3);
    house(p, w, v + 1, 12, 10, W - 12, D - 17, z + 4, 15, f, "sds", 15);
    for (const x of [9, W - 9]) { p.post(x, D - 8, z, z + 9, R.stone, 3); light(p, w, x, D - 8, z + 9, v); }
    plant(p, w, 7, 10, v, z, f);
  }),
  church: kind("church", [3, 4], 128, (p, w, v, f, W, D, z) => {
    const wall: Ramp = w === 2 ? R.wood : R.plaster;
    p.box(4, 3, z, W - 4, D - 5, z + 2, R.stone, 3);
    // The nave, with tall windows, and the tower over the door.
    p.box(8, 6, z + 2, W - 8, D - 18, z + 24, wall, 3, (q, i, e) => (q !== "top" && e > z + 8 && e < z + 20 - (abs((i % 10) - 5) > 1 ? 2 : 0) && i % 10 > 2 && i % 10 < 8 ? PAPER_LIT[1 + (i % 2)] : 0));
    p.gableY(5, W - 5, 4, D - 17, z + 24, 13, w === 1 ? "slate" : "copper");
    const m = W / 2;
    p.box(m - 7, D - 21, z + 2, m + 7, D - 8, z + 46, wall, 3, (q, i, e) => (q === "left" && e < z + 14 && abs(i - m) < 3.5 ? (abs(i - m) < 0.6 ? R.bark[0] : R.wood[1]) : q !== "top" && e > z + 30 && e < z + 40 && abs(i - (q === "left" ? m : D - 14.5)) < 2.6 ? R.lamp[2] : e === z + 26 ? R.stone[2] : 0));
    p.hip(m, D - 14.5, 9, 9, z + 46, 22, w === 1 ? "slate" : "copper");
    p.box(m - 0.5, D - 15, z + 68, m + 1, D - 13.5, z + 80, R.lamp, 2);
    p.box(m - 3, D - 15, z + 75, m + 4, D - 13.5, z + 77, R.lamp, 2);
    folk(p, w, v, m + 12, D - 6, z, f, true); plant(p, w, 7, D - 9, v, z, f);
  }),
  mosque: kind("mosque", [4, 4], 124, (p, w, v, f, W, D, z) => {
    const dome: Ramp = [R.foliage, R.water, R.foliage, R.water][w - 1];
    const cap = (x: number, y: number, e: number, r: number) => {
      p.turn(x, y, e, e + round(r * 1.35), (t) => r * 1.06 * Math.sqrt(max(0, 1 - t ** 2.4)), dome, 2.6, (t) => (t < 0.12 ? R.lamp[1] : 0));
      p.post(x, y, e + round(r * 1.3), e + round(r * 1.3) + 6, R.lamp, 2);
    };
    p.box(3, 3, z, W - 3, D - 5, z + 3, R.stone, 3);
    p.box(9, 8, z + 3, W - 11, D - 17, z + 25, R.plaster, 3, (q, i, e) => (q !== "top" && e > z + 8 && e < z + 21 - (abs((i % 11) - 5) > 1.5 ? 3 : 0) && i % 11 > 2 && i % 11 < 9 ? (i % 2 ? dome[1] : PAPER_LIT[1]) : e === z + 23 ? dome[1] : 0));
    p.box(7, 6, z + 25, W - 9, D - 15, z + 27, R.plaster, 3);
    // A porch of arches, and the washing place beside it.
    p.box(16, D - 17, z + 3, W - 18, D - 10, z + 19, R.plaster, 3, (q, i, e) => (q === "left" && e < z + 14 - (abs((i % 8) - 4) > 1.5 ? 2 : 0) && i % 8 > 1 && i % 8 < 7 ? R.bark[1] : 0));
    cap((W - 2) / 2, (D - 9) / 2, z + 27, 14);
    for (const [x, y] of [[12, 11], [W - 14, D - 20]]) cap(x, y, z + 27, 5);
    const [x, y] = [W - 7, 12];
    p.turn(x, y, z, z + 62, (t) => 4.2 - t * 0.8, R.plaster, 3, (t) => (abs(t - 0.7) < 0.03 ? dome[1] : 0));
    p.turn(x, y, z + 62, z + 65, () => 5.6, R.plaster, 3); p.turn(x, y, z + 65, z + 73, () => 2.6, R.plaster, 3); cap(x, y, z + 73, 4);
    folk(p, w, v, 12, D - 6, z, f, true); folk(p, w, v + 1, W - 12, D - 6, z, f); light(p, w, 20, D - 9, z + 12, v);
  }),
});

// Everything that flies

/** Landing lights and white lines on a strip along x. */
const runway = (p: Pen, x0: number, x1: number, y0: number, y1: number, z: number, w: World, f: number) => {
  p.box(x0, y0, z, x1, y1, z + 1, w === 3 ? R.plaster : R.tile, 1, (q, a, b) => {
    if (q !== "top") return 0;
    const mid = (y0 + y1) / 2;
    if (b === y0 || b === y1 - 1) return w === 3 ? GILT[2] : WHITE;
    if (abs(b - mid) < 1.1 && a % 10 < 6) return w === 3 ? R.water[4] : WHITE;
    return (a < x0 + 7 || a > x1 - 8) && b % 3 === 0 ? WHITE : 0;
  });
  for (let x = x0 + 4, i = 0; x < x1; x += 9, i++) for (const y of [y0 - 1, y1]) p.dot(x, y, z + 1, (i + f) % 4 === 0 ? WHITE : GLOW[w]);
};
/** An aircraft that flies along x. `sort`: 0 two wings, 1 propellers, 2 jet, 3 helicopter. */
export function craft(p: Pen, w: World, v: number, x: number, y: number, z: number, sort: number, f: number): void {
  const c = hue(w, v);
  const long = [11, 17, 25, 9][sort], r = [2.2, 3, 3.6, 3.6][sort];
  const body: Ramp = sort === 0 || sort === 3 ? c : R.plaster;
  const wing = (at: number, span: number, wide: number, h: number, ramp: Ramp, back: number) => {
    for (let q = -span; q <= span; q++) for (let e = 0; e < wide - abs(q / span) * wide * 0.35; e++) p.dot(x + at - e - abs(q) * back, y + q, z + h, abs(q) > span - 3 ? c[2] : ramp[e < 1 ? ramp.length - 1 : max(0, ramp.length - 2)]);
  };
  if (sort < 3) wing(long * 0.25, [10, 15, 21][sort], [5, 5, 7][sort], sort ? 0 : -1, sort ? R.plaster : c, sort === 2 ? 0.55 : 0);
  for (let i = -long; i <= long; i++) {
    const t = i / long;
    const thick = r * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 2 * 0.8 : t < -0.3 ? 1 - ((-t - 0.3) / 0.7) * 0.7 : 1);
    for (let g = -1.4; g <= 1.9; g += 0.22) {
      const s = sin(g), up = z + s * thick;
      p.dot(x + i, y + cos(g) * thick, up, s < -0.45 ? body[1] : s < 0.2 ? (sort === 2 && i % 3 === 0 && t < 0.7 && t > -0.6 && s > -0.1 ? R.water[2] : s < -0.1 ? c[2] : body[body.length - 2]) : t > 0.62 && t < 0.86 ? R.water[4] : body[body.length - 1]);
    }
  }
  if (sort < 3) {
    // Fin and tail.
    for (let q = 0; q < [6, 8, 11][sort]; q++) for (let e = 0; e < 5 - q * 0.25; e++) p.dot(x - long + e - (sort === 2 ? q * 0.4 : 0) + 1, y, z + q + 1, c[q % 4 === 3 ? 1 : 2]);
    for (let q = -[4, 6, 8][sort]; q <= [4, 6, 8][sort]; q++) for (let e = 0; e < 3; e++) p.dot(x - long + e + 1 - (sort === 2 ? abs(q) * 0.5 : 0), y + q, z + 1, body[body.length - 1]);
  }
  if (sort === 0) wing(long * 0.25, 10, 5, 7, c, 0);
  const blades = (bx: number, by: number, rad: number) => { for (let q = -rad; q <= rad; q++) { const a = f * 1.3; p.dot(bx, by + cos(a) * q, z + sin(a) * q, abs(q) < 1 ? R.bark[0] : R.stone[4]); } };
  if (sort === 0) blades(x + long + 1, y, 5);
  if (sort === 1) for (const q of [-7, 7]) { p.box(round(x), round(y + q - 1), round(z - 2), round(x + 6), round(y + q + 1), round(z + 1), c, 2); blades(x + 7, y + q, 4); }
  if (sort === 2) for (const q of [-9, 9]) p.box(round(x - 3), round(y + q - 2), round(z - 5), round(x + 4), round(y + q + 1), round(z - 1), R.stone, 3);
  if (sort === 3) {
    for (let i = 0; i < 13; i++) p.dot(x - 8 - i, y, z + 1 + i * 0.15, c[2]);
    for (let q = -3; q <= 3; q++) p.dot(x - 20, y, z + 3 + q, R.stone[4]);
    for (let q = -15; q <= 15; q++) { const a = f * 0.8; p.dot(x + cos(a) * q, y + sin(a) * q, z + 7, R.stone[4]); p.dot(x - sin(a) * q, y + cos(a) * q, z + 7, R.stone[3]); }
    for (let i = -6; i < 7; i++) for (const q of [-3, 3]) p.dot(x + i, y + q, z - 6, R.bark[0]);
  }
}
const CRAFTS: [string, number][] = [["biplane", 34], ["propeller plane", 40], ["airliner", 44], ["helicopter", 40]];
export const planesOf = (w: World): Record<string, [string, Make]> =>
  Object.fromEntries(CRAFTS.map(([name, high], i) => [String(i), [name, (v, mirror) => draw(`people.plane${w}${i}`, [1, 1], high, mirror, [[0, 0, 12, 10]], (p, f) => craft(p, w, v, 0, 0, 13, i, f), { frames: 4, fps: 10, room: 34 })]]));

const windsock = (p: Pen, w: World, x: number, y: number, z: number, f: number) => {
  p.post(x, y, z, z + 19, R.plaster, 3);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4 - i * 0.25; j++) p.dot(x + i, y, z + 18 - j + sin(i * 0.7 + f * 1.6), (i >> 1) % 2 ? WHITE : hue(w, 0)[2]);
};
export const airOf = (_w: World): Family => ({
  kites: kind("kite field", [4, 3], 78, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 4, D - 4, z + 1, R.foliage, 3, (q, a, b) => (q === "top" && hash(a, b, 3) > 0.85 ? R.foliage[4] : 0));
    for (const [i, x, y, h] of [[0, 14, 30, 58], [1, 32, 38, 48], [2, 50, 26, 66]]) {
      folk(p, w, v + i, x, y, z, f, true);
      const [kx, kz] = [x + 7 + sin(f * 1.5 + i) * 2, z + h];
      p.line([x, y, z + 9], [kx, y - 12, kz], WHITE);
      for (let a = -5; a <= 5; a++) for (let b = -7; b <= 7; b++) if (abs(a) / 5 + abs(b) / 7 <= 1) p.dot(kx + a, y - 12, kz + b, a === 0 || b === 0 ? R.bark[1] : hue(w, v + i)[(a > 0) === (b > 0) ? 2 : 1]);
      for (let q = 0; q < 9; q++) p.dot(kx + sin(q * 0.9 + f) * 1.5, y - 12, kz - 8 - q, q % 3 ? hue(w, v + i)[2] : WHITE);
    }
    canopy(p, w, v, 6, 6, 20, 16, z, 16);
  }),
  balloon: kind("balloon field", [3, 3], 112, (p, w, v, f, _W, D, z) => {
    canopy(p, w, v, 4, 4, 18, 14, z, 16);
    const q = z + 8 + (f === 1 || f === 2 ? 2 : 0), c = hue(w, v);
    for (const [x, y] of [[19, 24], [31, 24], [19, 34], [31, 34]]) p.line([x, y, q + 9], [25 + (x - 25) * 1.6, 29, q + 28], R.bark[1]);
    p.box(19, 24, q, 32, 35, q + 9, R.wood, 2, (e, a, h) => (e !== "top" && (a + h) % 3 === 0 ? R.wood[1] : 0));
    p.turn(25, 29, q + 25, q + 72, (t) => (t < 0.45 ? 6 + (t / 0.45) ** 0.8 * 14 : 20 * Math.sqrt(max(0, 1 - ((t - 0.45) / 0.55) ** 2))) + 0.3, c, 2.6, (t, g) => (abs(t - 0.5) < 0.05 ? GOLD : floor((g + 1) * 5) % 2 ? WHITE : 0));
    p.turn(25, 29, q + 15, q + 21, (t) => 2 - t, FIRE, 1.6);
    p.line([19, 34, q], [8, D - 5, z], R.bark[1]); folk(p, w, v, 40, D - 8, z, f, true);
  }),
  strip: kind("airstrip", [7, 3], 56, (p, w, v, f, W, D, z) => {
    runway(p, 4, W - 4, D - 22, D - 6, z, w, f);
    house(p, w, v, 5, 4, 30, 18, z, 12, f, "wdw", 7);
    windsock(p, w, 36, 10, z, f);
    craft(p, w, v, 58, 12, z + 6, 0, f); craft(p, w, v + 1, 88, 34, z + 6, 0, f);
    folk(p, w, v, 42, 18, z, f, true);
  }),
  hangar: kind("hangar", [4, 4], 66, (p, w, v, f, W, D, z) => {
    p.field(5, W - 7, 5, D - 20, (x) => z + 12 + sin(((x - 5) / (W - 12)) * PI) ** 0.6 * 26, 3, (x, _y, d) => (d ? METAL[w][1] : x % 7 === 0 ? METAL[w][1] : x % 7 === 1 ? METAL[w][METAL[w].length - 1] : METAL[w][2]));
    p.cloth(D - 20, 5, W - 7, z, z + 38, (u, q) => { const e = 12 + sin((u / (W - 12)) * PI) ** 0.6 * 26; return q > e ? 0 : q > e - 4 ? hue(w, v)[2] : u < 4 || u > W - 17 ? METAL[w][2] : R.bark[0]; });
    craft(p, w, v, W / 2 + 4, D - 11, z + 7, 1, f); folk(p, w, v, 9, D - 6, z, f, true); crates(p, w, v, W - 14, D - 22, z, 2);
  }),
  tower: kind("control tower", [2, 2], 104, (p, w, v, f, _W, _D, z) => {
    p.turn(15, 15, z, z + 58, (t) => 7 - t * 2.4, w === 1 ? R.stone : WOOD[w], 3.2, (t) => (abs((t * 6) % 1) < 0.08 ? R.stone[2] : 0));
    p.turn(15, 15, z + 58, z + 62, (t) => 6 + t * 6, R.plaster, 3);
    p.turn(15, 15, z + 62, z + 72, (t) => 12 + t, R.water, 3.4, (_t, q) => (abs((q * 5) % 1) < 0.14 ? R.plaster[3] : 0));
    p.turn(15, 15, z + 72, z + 76, (t) => 14 - t * 3, hue(w, v), 2.6);
    p.post(15, 15, z + 76, z + 90, METAL[w], 2); orb(p, 15, 15, z + 91, 1.6, [f % 2 ? R.lacquer[3] : R.lacquer[1], R.lacquer[2], WHITE], 1);
  }),
  heliport: kind("heliport", [3, 3], 58, (p, w, v, f, W, D, z) => {
    p.box(5, 5, z, W - 5, D - 5, z + 5, R.stone, 3);
    p.turn(24, 24, z + 5, z + 6, () => 17, R.tile, 2, (t, q) => (t < 0.7 ? 0 : abs(q) > 0.9 ? WHITE : 0));
    for (const [x, y] of [[6, 6], [W - 7, 6], [6, D - 7], [W - 7, D - 7]]) orb(p, x, y, z + 6, 1.4, [GLOW[w], GLOW[w], WHITE], 1);
    craft(p, w, v, 27, 24, z + 13, 3, f); windsock(p, w, 7, D - 9, z + 5, f);
  }),
  airport: kind("airport", [8, 6], 92, (p, w, v, f, W, D, z) => {
    runway(p, 4, W - 4, D - 24, D - 6, z, w, f);
    const c = hue(w, v);
    // A long hall of glass under a curved roof, with two arms to the planes.
    p.box(6, 8, z, 88, 32, z + 20, w === 1 ? R.plaster : WOOD[w], 2, (q, i, e) => (q === "top" ? 0 : e - z > 3 && e - z < 17 ? (i % 7 === 0 ? R.plaster[2] : (e - z) % 7 === 0 ? R.plaster[3] : R.water[i % 14 < 7 ? 3 : 4]) : 0));
    p.field(3, 91, 5, 36, (_x, y) => z + 21 + sin(((y - 5) / 31) * PI) * 9, 3, (x, y, d) => (d ? c[1] : x % 11 === 0 ? c[1] : y > 33 ? c[c.length - 1] : R.plaster[3]));
    for (const x of [30, 66]) p.box(x, 34, z + 5, x + 6, 46, z + 12, R.plaster, 3, (q, i) => (q !== "top" && i % 4 ? R.water[3] : 0));
    craft(p, w, v, 38, 56, z + 8, 2, 0); craft(p, w, v + 1, 88, 54, z + 8, 2, 0);
    p.turn(106, 17, z, z + 46, (t) => 5.4 - t, R.stone, 3.2); p.turn(106, 17, z + 46, z + 56, (t) => 8 + t * 2, R.water, 3.4, (_t, q) => (abs((q * 4) % 1) < 0.14 ? WHITE : 0)); p.turn(106, 17, z + 56, z + 60, () => 11, c, 2.6);
    p.box(40, 35, z + 21, 66, 36, z + 29, c, 2); board(p, ["w.....w", "ww.w.ww", ".wwwww.", "...w...", "..www.."], INK, 53, 37, z + 22);
    for (let i = 0; i < 4; i++) cart(p, w, 100 + (i % 2) * 0, 34 + i * 9, z, hue(w, v + i));
  }),
  skyport: kind("sky port", [5, 5], 150, (p, w, v, f, W, _D, z) => {
    const mid = W / 2 - 2, c = hue(w, v);
    p.box(8, 8, z, W - 10, W - 10, z + 10, R.plaster, 3, (q, i, e) => (q !== "top" && e - z > 2 && e - z < 8 ? (i % 5 ? R.water[4] : 0) : 0));
    p.box(mid - 13, mid - 13, z + 10, mid + 13, mid + 13, z + 84, w === 1 ? R.tile : WOOD[w], 2, (q, i, e) => (q === "top" ? 0 : i % 6 === 0 ? GLOW[w] : (e - z) % 5 === 0 ? R.plaster[2] : R.water[2 + ((i + e) % 3 === 0 ? 1 : 0)]));
    // Three square decks, each with a craft on it.
    for (const [i, h, r] of [[0, 40, 26], [1, 66, 22], [2, 88, 24]] as const) {
      p.box(round(mid - r), round(mid - r), z + h, round(mid + r), round(mid + r), z + h + 4, R.plaster, 3, (q, a, b) => (q === "top" ? (a % 12 === 0 || b % 12 === 0 ? R.plaster[1] : 0) : (a + f * 2) % 8 < 4 ? GLOW[w] : 0));
      craft(p, w, v + i, mid + (i === 2 ? 0 : r - 10), mid + (i === 2 ? 0 : r - 9), z + h + 11, 3, f + i);
    }
    for (const x of [12, W - 14]) { p.post(x, W - 14, z, z + 16, METAL[w], 2); orb(p, x, W - 14, z + 17, 2, [c[2], GLOW[w], WHITE], 1); }
  }),
});
