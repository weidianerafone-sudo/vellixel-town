import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { bubbles } from "./depths";
import { orb, sparks } from "./glade";
import { GILT } from "./heavens";
import { smoke } from "./homes";
import { folk, kind, type Draw, type Family } from "./leisure";
import { board, drape, GLOW, GOLD, hue, HUES, house, INK, light, MANA, plant, ROSE, WHITE, WOOD, type World } from "./worlds";

/** Places to eat, each with a great sign of what it serves, and everything that a festival puts up. */

const { sin, cos, PI, hypot, abs, floor, round, max, sqrt } = Math;

export const FOOD = {
  sushi: ["...PPPPPPPP...", "..PwPPwPPwPP..", ".PPPwPPwPPwPP.", "PPPPPwPPwPPPPP", ".wwwwkkkwwwww.", "wwwwwkkkwwwwww", "wWwwWkkkwWwwWw", ".wwwwkkkwwwww."],
  ramen: ["....n......n..", ".....n....n...", "..yYyyYnyYny..", ".yppyYyynYwwy.", ".ypgyyYyywowy.", "rrrrrrrrrrrrrr", "rwrwrwrwrwrwrr", ".rrrrrrrrrrrr.", "..RRRRRRRRRR..", "....RRRRRR...."],
  bento: ["RRRRRRRRRRRRRR", "RwwwwwRPPRoooR", "RwwrwwRPPRoOoR", "RwwwwwRRRRRRRR", "RRRRRRRggGRyyR", "RwkwkwRgGgRyyR", "RwwwwwRggGRyyR", "RRRRRRRRRRRRRR"],
  steak: ["....NNNNNN....", "..NNnnnnnnNN..", ".NnnTnnTnnnnN.", ".NnnnTnnTnnwwN", "NnnnnnnnnnwWwN", "NNnnnnnnnnnwNN", ".kkkkkkkkkkkk.", "..k..k..k..k.."],
  bakery: ["....nnnnnn....", "..nnttttttnn..", ".ntttOttOtttn.", "ntOttttttttOtn", "nttttOttOttttn", "nnnttttttttnnn", "NnnnnnnnnnnnnN", ".NNNNNNNNNNNN."],
  stew: ["...s..s..s....", "....s..s..s...", "..oOgoOowOgo..", "SSSSSSSSSSSSSS", "SssssssssssssS", ".SssssssssssS.", ".SssssssssssS.", "..SSSSSSSSSS..", "...o.r.o.r...."],
  grill: [".rr........rr.", "rr.r......r.rr", "rrr..rrrr..rrr", ".rr.rrPPrr.rr.", "..rrrPrrPrrr..", "...rrrrrrrr...", "..r.rrrrrr.r..", ".r.r.r..r.r.r."],
  icecream: [".....pppp.....", "....pwpppp....", "...ppppppPp...", "..cwcppPccbc..", "..ccccPPcccb..", "...tTtTtTtT...", "....tTtTtT....", ".....tTtT.....", "......tT......"],
  coffee: ["...s...s......", "....s...s.....", ".wwwwwwwwww...", ".wNNNNNNNNwww.", ".wwwwwwwwww.w.", ".wwrwwrwwww.w.", ".wwwrrwwwwwww.", "..wwwwwwww....", "WWWWWWWWWWWW.."],
  cart: ["..s....s......", "...s....s.....", ".ooo.ooo.ooo..", "OoooOoooOooo..", ".OOO.OOO.OOO..", "nnnnnnnnnnnnnn"],
  dessert: [".......r......", "......rr......", "...wwwwwwww...", "..wpwwpwwpww..", "..pppppppppp..", "..tttttttttt..", "..pppppppppp..", "..tttttttttt..", ".WWWWWWWWWWWW."],
  buffet: ["......y.......", "....ssssss....", "..sswsssssss..", ".swsssssssssS.", ".sssssssssssS.", "SSSSSSSSSSSSSS", "wwwwwwwwwwwwww"],
  tea: ["....g..g......", ".....gg.......", "..GGGGGGGG....", "GGgggggggGGGG.", "GggggggggG..G.", ".gggggggGGGG..", ".gGggggGg.....", "..GGGGGG......"],
  bbq: ["n...........n.", "nnnnnnnnnnnnnn", "..OO..gg..OO..", ".OooO.gg.OooO.", ".OooO.gg.OooO.", "..OO..gg..OO..", "o..o.o..o..o.o", "ooooooooooooo."],
  juice: ["........rr....", ".......r......", ".....r........", "..cwwwwwwc....", "..coooooOc....", "..cooyooOc....", "..coooooOc....", "...cooOOc.....", "...cccccc....."],
  picnic: ["...nnnnnnnn...", "..n........n..", ".n..rr..gg..n.", "NnNnNnNnNnNnNn", "nNnNnNnNnNnNnN", "NnNnNnNnNnNnNn", ".nNnNnNnNnNnN."],
} as const;
export type Dish = keyof typeof FOOD;

/** A round table with people at it. */
const table = (p: Pen, w: World, v: number, x: number, y: number, z: number, f: number, sat = true) => {
  if (sat) folk(p, w, v, x - 6, y - 4, z - 2, f, true);
  p.turn(x, y, z, z + 5, () => 1, WOOD[w], 2);
  p.turn(x, y, z + 5, z + 7, () => 4.4, hue(w, v), 2.8);
  p.dot(x - 1, y, z + 8, WHITE); p.dot(x + 1, y, z + 8, [R.lamp[1], R.foliage[3], R.lacquer[3]][v % 3]);
};
const DISH_WALL: Record<Dish, string> = { sushi: "sds", ramen: "ood", bento: "od", steak: "wdw", bakery: "wod", stew: "gdg", grill: "wdo", icecream: "ow", coffee: "wd", cart: "", dessert: "wd", buffet: "wdhw", tea: "sds", bbq: "odw", juice: "", picnic: "" };
/** Colour behind the dish on the sign, so that it stands out. */
const PANEL: Record<Dish, number> = Object.fromEntries((Object.keys(FOOD) as Dish[]).map((d) => [d, ({ sushi: R.tile[1], bento: R.foliage[2], steak: R.sand[4], bakery: R.water[2], stew: R.lacquer[1], grill: R.water[1], coffee: R.lacquer[2], dessert: R.tile[2], buffet: R.lacquer[1], tea: R.sand[4], bbq: R.sand[4], icecream: R.water[2] } as Partial<Record<Dish, number>>)[d] ?? R.plaster[2]])) as Record<Dish, number>;
/** A restaurant: house, the dish on its roof, an awning and tables in front. */
const eatery = (dish: Dish, tables: number): Draw => (p, w, v, f, W, D, z) => {
  const front = D - (tables ? 17 : 10);
  const top = house(p, w, v + dish.length, 4, 4, W - 5, front, z, W > 40 ? 16 : 13, f, DISH_WALL[dish], 8);
  const c = hue(w, v + 1);
  p.field(5, W - 6, front, front + 6, (_x, y) => top - 3 - (y - front) * 0.6, 2, (x, y, d) => (d ? c[1] : (x + 80) % 6 < 3 ? c[y > front + 4 ? 1 : 2] : R.plaster[3]));
  p.cast(5, front, top - 4, W - 6, front + 6, top - 2);
  if (dish === "ramen" || dish === "stew" || dish === "bbq" || dish === "steak" || dish === "bakery") smoke(p, W - 12, 10, top + 14, f);
  // The sign stands over the door, on two short posts.
  for (const x of [W / 2 - 4, W / 2 + 4]) p.post(x, front - 1, top + 2, top + 9, R.bark, 1);
  const [sx, sy] = p.at(W / 2, front, top + 6);
  const high = FOOD[dish].length + 5;
  const back = PANEL[dish];
  for (let j = 0; j < high; j++) for (let i = -10; i < 10; i++) {
    const rim = j === 0 || j === high - 1 || i === -10 || i === 9;
    if ((j === 0 || j === high - 1) && (i === -10 || i === 9)) continue;
    p.c.set(sx + i, sy - j, rim ? ((i + j + f * 2 + 40) % 4 < 2 ? hue(w, v)[1] : GOLD) : back);
  }
  board(p, FOOD[dish], INK, W / 2, front, top + 8);
  for (const x of [5, W - 6]) light(p, w, x, front + 4, z + 8, v + x);
  for (let i = 0; i < tables; i++) table(p, w, v + i, 11 + i * 15, D - 7, z, f + i, (i + v) % 3 !== 2);
  if (!tables) plant(p, w, W - 6, D - 6, v, z, f);
};
export const diningOf = (_w: World): Family => ({
  sushi: kind("sushi bar", [3, 3], 80, eatery("sushi", 2)),
  ramen: kind("ramen kitchen", [3, 2], 74, eatery("ramen", 0)),
  bento: kind("bento shop", [2, 2], 72, eatery("bento", 0)),
  steak: kind("steakhouse", [3, 3], 80, eatery("steak", 3)),
  bakery: kind("corner bakery", [3, 2], 74, eatery("bakery", 0)),
  stew: kind("stew tavern", [3, 3], 82, eatery("stew", 2)),
  grill: kind("seafood grill", [3, 3], 80, eatery("grill", 3)),
  icecream: kind("ice cream parlour", [2, 2], 72, eatery("icecream", 0)),
  coffee: kind("coffee house", [2, 2], 72, eatery("coffee", 0)),
  cart: kind("dumpling cart", [2, 1], 52, (p, w, v, f) => {
    for (const x of [7, 24]) p.turn(x, 13, 0, 7, (t) => 3.4 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), R.bark, 2);
    p.box(2, 2, 5, 28, 12, 13, WOOD[w], 2, (q, i) => (q !== "top" && i % 6 === 0 ? hue(w, v)[2] : 0));
    folk(p, w, v, 30, 4, 0, f);
    board(p, FOOD.cart, INK, 15, 9, 13);
    for (const x of [3, 26]) p.post(x, 3, 13, 32, WOOD[w], 2);
    drape(p, hue(w, v), 1, 0, 30, 13, 36, w);
    light(p, w, 28, 13, 20, v);
  }, true),
  dessert: kind("cake shop", [2, 2], 72, eatery("dessert", 0)),
  buffet: kind("grand buffet", [4, 3], 84, eatery("buffet", 4)),
  tea: kind("tea lounge", [3, 2], 74, eatery("tea", 0)),
  bbq: kind("skewer grill", [3, 3], 80, eatery("bbq", 2)),
  juice: kind("juice stand", [2, 1], 58, (p, w, v, f) => {
    folk(p, w, v + 1, 16, 2, 2, f);
    p.box(2, 5, 0, 30, 12, 10, hue(w, v), 2, (q, i) => (q !== "top" && i % 5 === 0 ? WHITE : 0));
    for (let i = 0; i < 4; i++) orb(p, 5 + i * 4, 8, 10, 2, [R.lamp, R.foliage, R.lacquer, R.sakura][(i + v) % 4], 2.4);
    board(p, FOOD.juice, INK, 25, 9, 10);
  }, true),
  picnic: kind("picnic spot", [2, 2], 50, (p, w, v, f, W, D, z) => {
    plant(p, w, 8, 8, v, z, f);
    p.box(9, 11, z, 27, 27, z + 1, hue(w, v), 2, (q, i, j) => (q === "top" && ((i >> 2) + (j >> 2)) % 2 ? WHITE : 0));
    folk(p, w, v, 13, 14, z, f);
    board(p, FOOD.picnic, INK, 20, 21, z + 1);
    folk(p, w, v + 1, 27, 17, z, f, true);
    void W; void D;
  }),
});

// Festivals

const SPARKLE = [ROSE, GOLD, MANA, R.foliage[4], FIRE[1], WHITE];
const STALL: Record<"food" | "mask" | "game" | "fish", (p: Pen, w: World, v: number, f: number) => void> = {
  food: (p, w, v, f) => {
    for (let i = 0; i < 4; i++) { p.post(6 + i * 6, 8, 9, 16, R.wood, 3); for (let q = 0; q < 3; q++) orb(p, 6 + i * 6, 8, 11 + q * 2.6, 1.6, [R.lamp, R.sakura, R.foliage][(q + v) % 3], 2.4); }
    smoke(p, 24, 5, 16, f);
  },
  mask: (p, w, v) => {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      const c = [WHITE, R.lacquer[2], GOLD, R.foliage[3], MANA, ROSE][(i + j * 2 + v) % 6];
      const [x, z] = [5 + i * 5.4, 11 + j * 7];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (hypot(a, b) < 2.5) p.dot(x + a, 6, z + b, b === 0 && abs(a) === 1 ? R.bark[0] : b === -1 && a === 0 ? R.lacquer[0] : c);
      if (w !== 1 || i % 2) { p.dot(x - 2, 6, z + 3, c); p.dot(x + 2, 6, z + 3, c); }
    }
  },
  game: (p, w, v) => {
    for (let i = 0; i < 4; i++) p.turn(7 + i * 6, 5, 9 + (i % 2) * 3, 14 + (i % 2) * 3, (t) => 2 - t * 0.7, hue(w, i + v), 2.4, (t) => (abs(t - 0.5) < 0.15 ? WHITE : 0));
    p.box(4, 9, 9, 28, 11, 10, WOOD[w], 3);
    orb(p, 24, 10, 10, 1.6, R.lacquer, 2.6);
  },
  fish: (p, w, v, f) => {
    p.box(4, 4, 9, 28, 12, 11, R.water, 3, (q, i, j) => (q === "top" ? ((i + j * 2 + f * 2) % 11 === 0 ? WHITE : (i * 3 + j * 5 + f) % 23 < 2 ? R.lacquer[2] : (i * 5 + j * 3 + f) % 29 < 2 ? GOLD : R.water[4]) : 0));
    void w; void v;
  },
};
const booth = (what: keyof typeof STALL): Draw => (p, w, v, f) => {
  for (const x of [2, 29]) p.post(x, 2, 0, 32, WOOD[w], 2);
  p.box(2, 3, 0, 30, 12, 9, WOOD[w], 2, (q, i) => (q !== "top" && i % 7 === 0 ? hue(w, v)[1] : 0));
  folk(p, w, v + what.length, 25, 3, 2, f);
  STALL[what](p, w, v, f);
  drape(p, hue(w, v + what.length), 0, 0, 32, 14, 36, w);
  p.cloth(15, 1, 31, 25, 30, (u, q) => (u % 7 === 6 ? 0 : q === 4 ? hue(w, v + what.length)[1] : u % 7 === 3 && q === 2 ? WHITE : hue(w, v + what.length)[2]));
  for (const x of [2, 29]) { p.post(x, 14, 0, 30, WOOD[w], 2); light(p, w, x, 15, 16, v + x); }
};
/** A great float on wheels, or above the ground. */
const float2 = (which: 0 | 1): Draw => (p, w, v, f) => {
  const b = w === 1 ? 0 : 2 + (f === 1 || f === 2 ? 1 : 0);
  if (w === 1) for (const x of [6, 25]) p.turn(x, 14, 0, 8, (t) => 4 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), R.bark, 2);
  const c = hue(w, v);
  p.box(1, 2, b + 5, 31, 14, b + 13, c, 2, (q, i, j) => (q === "top" ? 0 : j === b + 11 || j === b + 6 ? GOLD : (i % 6) === 0 ? WHITE : 0));
  if (which === 0) {
    // A tower of lights over musicians.
    p.box(6, 4, b + 13, 26, 12, b + 26, WOOD[w], 2, (q, i, j) => (q !== "top" && j < b + 24 && i % 7 > 1 ? PAPER_LIT[2] : 0));
    for (let i = 0; i < 6; i++) light(p, w, 4 + i * 5, 14, b + 16, i);
    p.box(9, 5, b + 27, 23, 11, b + 38, c, 2, (q, i, j) => (q !== "top" && j > b + 28 && j < b + 36 && i % 5 > 1 ? PAPER_LIT[1] : 0));
    p.hip(16, 8, 12, 8, b + 38, 10, (["tile", "ink", "copper", "slate"] as const)[w - 1]);
    p.turn(16, 8, b + 47, b + 60, () => 1, GILT, 2);
    orb(p, 16, 8, b + 59, 2.4, [GLOW[w], GOLD, WHITE], 1.4);
  } else {
    // A great beast of paper with light in it.
    const wave = (i: number) => sin(i * 0.5 + f * 1.57) * 2;
    for (let i = 0; i < 16; i++) orb(p, 4 + i * 1.5, 8, b + 15 + wave(i) + (i > 11 ? (i - 11) * 2.4 : 0), 4.6 - abs(i - 9) * 0.16, w === 1 ? [R.lacquer[1], FIRE[0], FIRE[1], GOLD] : [c[1], c[2], c[3], WHITE], 2.4, (t, q) => (((i + floor(q * 3)) % 3 === 0 && t > 0.4) ? GOLD : 0));
    const z = b + 15 + wave(15) + 10;
    orb(p, 28, 8, z, 5, w === 1 ? [R.lacquer[1], FIRE[0], FIRE[1], GOLD] : [c[1], c[2], c[3], WHITE], 2.6);
    for (const y of [5, 11]) { p.dot(32, y, z + 6, WHITE); p.dot(32.5, y, z + 6, R.bark[0]); p.line([27, y, z + 9], [23, y, z + 16], GOLD); }
  }
};
export const festivalOf = (_w: World): Family => ({
  food: kind("festival food stall", [2, 1], 56, booth("food"), true),
  mask: kind("mask stall", [2, 1], 56, booth("mask"), true),
  game: kind("ring toss stall", [2, 1], 56, booth("game"), true),
  fish: kind("goldfish stall", [2, 1], 56, booth("fish"), true),
  arch: kind("lantern arch", [3, 1], 66, (p, w, v, f, W) => {
    for (const x of [3, W - 6]) p.box(x, 6, 0, x + 3, 9, 46, hue(w, v), 2);
    p.box(-1, 5, 40, W + 1, 10, 43, hue(w, v), 2);
    p.box(1, 6, 46, W - 1, 9, 48, WOOD[w], 2);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) light(p, w, 6 + i * 7, 10, (r ? 42 : 30) + ((f + i) % 4 === 0 ? 1 : 0), i + r + v);
  }, true),
  wall: kind("lantern wall", [3, 1], 60, (p, w, v, f, W) => {
    for (const x of [1, W - 3]) p.post(x, 7, 0, 46, WOOD[w], 2);
    for (let r = 0; r < 4; r++) { p.box(1, 7, 12 + r * 11, W - 1, 8, 13 + r * 11, WOOD[w], 2); for (let i = 0; i < 6; i++) light(p, w, 5 + i * 7.4, 8.5, 3 + r * 11, i + r + v); }
    void f;
  }, true),
  stage: kind("festival stage", [4, 3], 76, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 5, D - 10, z + 8, WOOD[w], 2, (q, i) => (q !== "top" && i % 8 === 0 ? hue(w, v)[2] : 0));
    p.box(5, 5, z + 8, W - 6, 8, z + 40, hue(w, v), 1, (q, i, j) => (q === "top" ? 0 : hash(i >> 1, j >> 1, v) > 0.94 ? SPARKLE[i % 6] : i % 6 === 0 ? hue(w, v)[2] : 0));
    for (const [i, x] of [16, 30, 44].entries()) folk(p, w, v + i, x, 22 + (i % 2) * 5, z + 8, f + i, i === 1);
    p.box(3, 3, z + 40, W - 4, 12, z + 44, GILT, 2);
    for (let i = 0; i < 7; i++) light(p, w, 8 + i * 8, 13, z + 34, i + f);
    for (const x of [6, W - 10]) p.box(x, D - 14, z + 8, x + 5, D - 10, z + 20, R.bark, 1, (q, i, j) => (q !== "top" && hypot((i % 5) - 2, ((j - z) % 6) - 2) < 2 ? R.stone[3] : 0));
    for (const [i, x] of [14, 28, 42].entries()) folk(p, w, v + i + 1, x, D - 3, z, f + i, true);
  }),
  drum: kind("drum tower", [2, 2], 76, (p, w, v, f, W, D, z) => {
    for (const [x, y] of [[6, 6], [24, 6], [6, 24]]) p.post(x, y, z, z + 44, hue(w, v), 2);
    p.box(5, 5, z + 18, 27, 27, z + 20, WOOD[w], 2);
    p.turn(16, 14, z + 20, z + 32, (t) => 6 + sin(t * PI) * 1.6, R.lacquer, 2.4, (t) => (t < 0.12 || t > 0.88 ? GOLD : 0));
    p.turn(16, 14, z + 32, z + 33, () => 6, R.plaster, 2.4);
    folk(p, w, v, 21, 21, z + 20, f);
    p.post(24, 24, z, z + 44, hue(w, v), 2);
    p.box(4, 25, z + 25, 27, 26, z + 26, GILT, 2);
    p.hip(16, 16, 16, 16, z + 44, 12, (["clay", "ink", "copper", "slate"] as const)[w - 1]);
    for (const [x, y] of [[4, 27], [27, 27], [27, 5]]) light(p, w, x, y, z + 32, v + x);
    void W; void D;
  }),
  launcher: kind("sky lantern square", [2, 2], 84, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 4, D - 4, z + 3, WOOD[w], 2, (q, i, j) => (q === "top" && hypot(i - W / 2, j - D / 2) % 6 < 1 ? GLOW[w] : 0));
    folk(p, w, v, 9, 12, z + 3, f);
    folk(p, w, v + 1, 24, 22, z + 3, f, true);
    for (let i = 0; i < 6; i++) {
      const h = ((i * 13 + f * 3) % 60) + 12;
      const [x, y] = [8 + hash(i, v, 1) * 16, 8 + hash(i, v, 2) * 16];
      if (w === 4) orb(p, x, y, z + h, 2.8, [R.water[4], R.water[5], WHITE], 1.2);
      else p.turn(x, y, z + h, z + h + 7, (t) => 1.6 + t * 1.6, [FIRE[0], FIRE[1], w === 2 ? MANA : FIRE[2]], 1.6, (t) => (t < 0.2 ? WHITE : 0));
    }
  }),
  rockets: kind("firework rack", [1, 1], 56, (p, w, v, f) => {
    p.box(-7, -4, 0, 7, 4, 4, WOOD[w], 2);
    for (let i = 0; i < 4; i++) { const x = -5 + i * 3.4; p.turn(x, 0, 4, 14, () => 1.4, hue(w, i), 2.4); p.turn(x, 0, 14, 18, (t) => 1.8 * (1 - t) + 0.2, R.lacquer, 2.4); }
    if (f > 1) for (let i = 0; i < 16; i++) { const g = (i / 16) * PI * 2; const r = (f - 1) * 6; const [sx, sy] = p.at(0, 0, 42); p.c.set(sx + round(cos(g) * r), sy + round(sin(g) * r), SPARKLE[(i + v) % 6]); }
    else for (let q = 0; q < 8; q++) p.dot(0, 0, 20 + f * 10 + q, q > 5 ? WHITE : FIRE[1]);
  }),
  confetti: kind("confetti cannon", [1, 1], 46, (p, w, v, f) => {
    p.turn(0, 0, 0, 7, (t) => 6 - t * 2, WOOD[w], 2);
    for (let i = 0; i < 12; i++) p.turn(i * 0.5 - 2, 0, 7 + i, 9 + i, () => 2.6 + i * 0.14, hue(w, v), 2.4, () => (i % 4 === 0 ? GOLD : 0));
    for (let i = 0; i < 34; i++) { const t = ((hash(i, v, 1) + f / 4) % 1) * 24; const [sx, sy] = p.at(4, 0, 20); p.c.set(sx + round((hash(i, v, 2) - 0.3) * t), sy - round(t - t * t * 0.018 * hash(i, v, 3)), SPARKLE[i % 6]); }
  }),
  banner: kind("festival banner", [1, 1], 62, (p, w, v, f) => {
    p.turn(0, 0, 0, 4, (t) => 4 - t * 2, R.stone, 2.4);
    p.post(0, 0, 0, 56, WOOD[w], 2);
    p.box(0, 0, 53, 11, 1, 54, WOOD[w], 2);
    p.cloth(1, 1, 11, 14, 53, (u, q) => (q < 2 + ((u + f) % 3) ? 0 : u < 1 || u > 8 ? hue(w, v)[1] : (q % 12 < 7 && u > 2 && u < 7 && hash(u >> 1, q >> 1, v) > 0.35) ? WHITE : hue(w, v)[2]));
    orb(p, 0, 0, 55, 2, [GLOW[w], GOLD, WHITE], 1.4);
  }),
  bonfire: kind("festival bonfire", [2, 2], 68, (p, w, v, f, W, D, z) => {
    for (let i = 0; i < 10; i++) { const g = (i / 10) * PI * 2; orb(p, 16 + cos(g) * 11, 16 + sin(g) * 11, z, 2, R.stone, 2.4); }
    if (w === 4) { bubbles(p, 16, 16, z, 40, 26, f); p.turn(16, 16, z, z + 18, (t) => 7 * (1 - t) + 0.4, [R.foliage[2], MANA, WHITE], 1.2, (t, q) => (hash(floor(q * 5), floor(t * 8 - f * 2), 1) > 0.6 ? WHITE : 0)); }
    for (let i = 0; i < 5; i++) { const g = i * 1.26; p.line([16 + cos(g) * 9, 16 + sin(g) * 9, z], [16, 16, z + 16], R.wood[1]); p.line([17 + cos(g) * 9, 16 + sin(g) * 9, z], [17, 16, z + 16], R.wood[2]); }
    const c = w === 2 ? [R.tile[3], MANA, WHITE] : w === 4 ? [R.foliage[3], MANA, WHITE] : [FIRE[0], FIRE[1], FIRE[2]];
    for (let i = 0; i < 130; i++) { const t = hash(i, f, 2); const r = 8 * (1 - t) * hash(i, f, 1); const g = i * 2.4; p.dot(16 + cos(g) * r, 16 + sin(g) * r, z + 2 + t * 34, t < 0.3 ? c[2] : t < 0.65 ? c[1] : c[0]); }
    void W; void D; void v;
  }),
  tower: kind("light tower float", [2, 1], 76, float2(0), true),
  beast: kind("paper beast float", [2, 1], 62, float2(1), true),
  costume: kind("costume rack", [2, 1], 46, (p, w, v, f) => {
    for (const x of [2, 28]) p.post(x, 6, 0, 28, WOOD[w], 2);
    p.box(2, 6, 27, 30, 7, 28, WOOD[w], 2);
    for (let i = 0; i < 4; i++) {
      const c = [R.lacquer, R.tile, R.foliage, R.lamp, R.sakura, R.water][(i + v * 2) % 6];
      p.cloth(7, 4 + i * 6, 9 + i * 6, 9, 26, (u, q) => (q > 14 && (u === 0 || u === 4) ? 0 : q === 7 ? GOLD : q < 2 && u % 2 ? c[1] : c[2]));
      // Straw hat, mage's hat, helmet with a visor, cat ears.
      const x = 6 + i * 6;
      if (i === 0) { p.turn(x, 9, 1, 2, () => 4, R.crop, 3); p.turn(x, 9, 2, 5, () => 2, R.crop, 3, (t) => (t < 0.4 ? R.lacquer[2] : 0)); }
      else if (i === 1) { p.turn(x, 9, 1, 2, () => 3.6, R.tile, 2); p.turn(x, 9, 2, 10, (t) => 2.4 * (1 - t) + 0.2, R.tile, 2.2, (t) => (t < 0.2 ? GOLD : 0)); }
      else if (i === 2) { p.turn(x, 9, 1, 7, (t) => 2.8 * sqrt(max(0.1, 1 - t * t * 0.7)), R.plaster, 2.8, (t) => (t > 0.35 && t < 0.6 ? MANA : 0)); p.line([x, 9, 7], [x, 9, 10], GOLD); }
      else { orb(p, x, 9, 1, 2.6, R.bark, 2.4); for (const e of [-1.4, 1.4]) p.line([x + e, 9 - e, 6], [x + e, 9 - e, 8], R.sakura[4]); }
    }
    void f;
  }, true),
  photo: kind("photo board", [2, 1], 46, (p, w, v, f) => {
    p.box(2, 6, 0, 30, 8, 32, WOOD[w], 2, (q, i, j) => {
      if (q === "top") return 0;
      if (j < 3 || j > 29 || i < 4 || i > 27) return hue(w, v)[2];
      for (const [x, z] of [[11, 21], [21, 17]]) { const d = hypot(i - x, j - z); if (d < 3) return R.bark[0]; if (d < 4.6) return [R.crop[3], R.tile[2]][+(x > 15)]; if (j < z - 3 && abs(i - x) < 4) return x < 15 ? R.lacquer[2] : R.foliage[2]; }
      return j < 9 ? HUES[w][3][3] : (i + j) % 13 === 0 ? WHITE : [R.water[4], R.tile[3], R.sakura[5], R.water[2]][w - 1];
    });
    if (f % 4 === 3) sparks(p, 16, 12, 6, 14, 16, 6, f, [WHITE, GOLD]);
  }, true),
  wheel: kind("wheel of fortune", [2, 1], 60, (p, w, v, f) => {
    p.box(6, 5, 0, 26, 11, 4, WOOD[w], 2);
    for (const x of [15, 17]) p.post(x, 6, 4, 26, WOOD[w], 2);
    const [sx, sy] = p.at(16, 9, 28);
    for (let j = -15; j <= 15; j++) for (let i = -15; i <= 15; i++) {
      const d = hypot(i, j);
      if (d > 15) continue;
      const g = (Math.atan2(j, i) + PI + f * 0.196) / (PI * 2);
      p.c.set(sx + i, sy + j, d > 13.6 ? GOLD : d < 2.5 ? WHITE : [R.lacquer[2], WHITE, R.water[3], GOLD, R.foliage[3], R.sakura[4], R.tile[3], FIRE[1]][floor(g * 16 + v) % 8]);
    }
    p.cast(4, 6, 12, 28, 9, 42);
    const [tx, ty] = p.at(16, 9, 45);
    for (let q = 0; q < 4; q++) for (let e = -q; e <= q; e++) p.c.set(tx + e, ty - q, R.lacquer[1]);
  }, true),
  tent: kind("big top", [3, 3], 82, (p, w, v, f, W, D, z) => {
    const c = hue(w, v);
    const stripe = (q: number) => (floor((q + 1) * 5) % 2 ? WHITE : 0);
    p.turn(W / 2, D / 2, z, z + 18, () => W / 2 - 5, c, 2.4, (t, q) => (abs(q - 0.1) < 0.18 && t < 0.75 ? R.bark[0] : t > 0.9 ? GOLD : stripe(q)));
    p.turn(W / 2, D / 2, z + 18, z + 46, (t) => (W / 2 - 1) * (1 - t) ** 1.5 + 1, c, 2.4, (t, q) => (t < 0.06 ? GOLD : stripe(q)));
    p.post(W / 2, D / 2, z + 44, z + 62, WOOD[w], 2);
    p.cloth(round(D / 2), round(W / 2), round(W / 2 + 10), z + 54, z + 61, (u, q) => (abs(q - 3) < 4 - u * 0.36 + (f % 2) * 0.4 ? c[2] : 0));
    for (const [x, y] of [[6, D - 6], [W - 6, 8]]) light(p, w, x, y, z + 12, v);
  }),
  flowers: kind("arch of flowers", [2, 1], 52, (p, w, v, f) => {
    for (let i = 0; i <= 30; i++) {
      const g = (i / 30) * PI;
      const [x, z] = [16 - cos(g) * 13, sin(g) * 34 + (i === 0 || i === 30 ? 0 : 0)];
      orb(p, x, 8, max(0, z - 2), 3, w === 3 ? R.plaster : w === 4 ? R.water : R.foliage, 2.4, (t, q) => (hash(i, round(q * 4), v) > 0.62 ? SPARKLE[(i + round(t * 4) + v) % 6] : 0));
    }
    void f;
  }, true),
});
