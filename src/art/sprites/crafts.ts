import { hash } from "../noise";
import { FIRE, R } from "../palette";
import type { Pen } from "../piece";
import { CORAL, PEARL, STEEL } from "./depths";
import { orb } from "./glade";
import { GILT } from "./heavens";
import { smoke, type Ramp } from "./homes";
import { folk, kind, type Draw, type Family } from "./leisure";
import { crystal, GEMS, leafRamp, trunk } from "./moon";
import { block, board, garland, GLOW, GOLD, hue, house, INK, light, MANA, oval, plant, pool, ROSE, WHITE, WOOD, type World } from "./worlds";

/** Inns and workshops that make goods, keepsakes that are won, and garden pieces, for all four worlds. */

const { sin, cos, PI, hypot, abs, floor, round } = Math;

/** Stone of a world, for quarries, pots and walls. */
const ROCK: Record<World, Ramp> = { 1: R.stone, 2: R.tile, 3: R.plaster, 4: STEEL };
/** Cloth that is woven there. */
const WEAVE: Record<World, Ramp[]> = { 1: [R.tile, R.lacquer, R.plaster], 2: [R.sakura, R.tile, R.water], 3: [R.plaster, R.water, GILT], 4: [R.foliage, CORAL, R.water] };
const DRINK: Record<World, Ramp> = { 1: R.wood, 2: R.sakura, 3: GILT, 4: PEARL };
const TIMBER: Record<World, Ramp> = { 1: R.wood, 2: R.sakura, 3: R.plaster, 4: R.bark };

const ART = {
  bed: ["..............", ".n............", ".nwwrrrrrrrrn.", ".nwwrRrrRrrrn.", ".nnnnnnnnnnnn.", ".n..........n.", ".............."],
  cup: ["....wwww....", "....wccw....", ".....ww.....", "....wwww....", "...rrrrrr...", "...rwwwwr...", "...rrrrrr...", "...rrrrrr..."],
  cloth: ["nnnnnnnnnnnn", "..rwrwrwrw..", "..rwrwrwrw..", "..rrrrrrrr..", "..rwrwrwrw..", "..rrrrrrrr..", "..r.r..r.r.."],
  jar: ["....oooo....", ".....OO.....", "...oooooo...", "..owoooooO..", "..owwwwwwO..", "..ooooooOO..", "...ooooOO...", "....OOOO...."],
  leaf: [".......ggg..", ".....ggggg..", "....ggGggg..", "...ggGgggg..", "...gGggggG..", "..gGgggGG...", ".G.GGGG.....", "G..........."],
  fish: ["....bbbb....", "..bbbbbbb.b.", ".bwbbbbbbbb.", ".bbkbbbbbbb.", "..bbbbbbb.b.", "....bbbb...."],
  hammer: ["..sssssss...", "..sSSSSSs...", "..sssssss...", ".....n......", ".....n......", ".....n......", ".....n......", ".....n......"],
  saw: ["nn..........", "nnnssssssss.", "nn.sssssssss", "nn.s.s.s.s..", "............"],
  pick: ["..ssssssss..", ".ss..nn..ss.", ".s...nn...s.", ".....nn.....", ".....nn.....", ".....nn.....", ".....nn....."],
};
type Sign = keyof typeof ART;

/** Signboard on two posts, turned towards the viewer. */
function sign(p: Pen, w: World, v: number, of: Sign, x: number, y: number, z: number): void {
  const art = ART[of];
  const [wide, high] = [art[0].length + 4, art.length + 3];
  const [sx, sy] = p.at(x, y, z + 4);
  for (const q of [-3, 3]) p.post(x + q, y - q, z, z + 5, WOOD[w], 1);
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      const rim = !j || !i || j === high - 1 || i === wide - 1;
      p.c.set(sx + i - (wide >> 1), sy - j, rim ? hue(w, v)[1] : w === 1 ? R.sand[4] : w === 2 ? R.tile[1] : w === 3 ? R.water[4] : R.water[1]);
    }
  board(p, art, INK, x, y, z + 5);
}

const heapOf = (p: Pen, r: Ramp, x: number, y: number, z: number, wide: number, high: number, salt: number) =>
  p.turn(x, y, z, z + high, (t) => wide * (1 - t * 0.75), r, 2.5, (t, q) => { const h = hash(floor(t * high * 0.5), floor(q * 5 + 9), salt); return h > 0.78 ? r[3] : h < 0.16 ? r[1] : 0; });
const cask = (p: Pen, w: World, x: number, y: number, z: number, r: number, h: number) =>
  p.turn(x, y, z, z + h, (t) => r * (0.88 + sin(t * PI) * 0.16), DRINK[w], 2.4, (t) => (abs(t - 0.22) < 0.07 || abs(t - 0.78) < 0.07 ? (w === 1 ? R.bark[1] : WOOD[w][1]) : t > 0.94 ? DRINK[w][3] : 0));
const timber = (p: Pen, w: World, x0: number, x1: number, y: number, z: number, n: number) => {
  for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) p.box(x0, y + i * 5 + row * 2, z + row * 4, x1, y + i * 5 + row * 2 + 4, z + row * 4 + 4, TIMBER[w], 2, (f, a, b) => (f === "right" || (f === "left" && a > x1 - 2) ? TIMBER[w][3] : (a + b) % 9 === 0 ? TIMBER[w][1] : 0));
};

const inn: Draw = (p, w, v, f, W, D, z) => {
  // Two floors of rooms around the way in, with lights under the eaves.
  const top = house(p, w, v + 1, 5, 5, W - 6, D - 18, z, 26, f, "sdssds".slice(0, 6), 13);
  const front = D - 18;
  const c = hue(w, v);
  p.field(4, W - 5, front, front + 7, (_x, y) => z + 14 - (y - front) * 0.5, 2, (x, y, d) => (d ? c[1] : (x + y) % 5 === 0 ? c[1] : c[2]));
  p.cast(4, front, z + 11, W - 5, front + 7, z + 14);
  for (const x of [9, W / 2 - 6, W / 2 + 6, W - 11]) light(p, w, x, front + 7, z + 5, v);
  p.cloth(front + 8, W / 2 - 7, W / 2 + 7, z + 6, z + 13, (u, q) => (u === 7 && q < 5 ? 0 : (u + q) % 7 === 3 ? WHITE : c[2]));
  for (const x of [8, W - 9]) {
    p.post(x, D - 6, z, z + 24, WOOD[w], 2);
    p.cloth(D - 5, x, x + 6, z + 8, z + 23, (u, q) => (u > 5 - (f === 1 && q < 3 ? 1 : 0) ? 0 : q % 5 === 2 && u > 1 && u < 5 ? WHITE : c[2]));
  }
  sign(p, w, v, "bed", W / 2, front - 6, top + 6);
  plant(p, w, W - 8, D - 10, v, z, f);
  folk(p, w, v, W / 2 - 14, D - 6, z, f);
};

const lumber: Draw = (p, w, v, f, W, D, z) => {
  house(p, w, v, 3, 3, W * 0.5, D - 14, z, 13, f, "od", 7);
  timber(p, w, W * 0.56, W - 5, 5, z, 3);
  if (w === 1) for (const x of [W - 9, W - 17]) heapOf(p, R.sand, x, D - 8, z, 4, 4, x);
  // A trunk on trestles, with the saw in it.
  for (const x of [8, 24]) p.box(x, D - 10, z, x + 2, D - 5, z + 6, WOOD[w], 1);
  p.box(5, D - 10, z + 6, 30, D - 5, z + 11, TIMBER[w], 2, (q, a) => (q === "right" ? TIMBER[w][3] : a === 17 ? R.bark[0] : 0));
  p.cloth(D - 4, 13 + (f % 2), 22 + (f % 2), z + 7, z + 12, (u, q) => (q > 3 || u % 2 ? R.stone[4] : 0));
  folk(p, w, v + 1, 34, D - 6, z, f);
  sign(p, w, v, "saw", W * 0.27, D - 16, z + 21);
};

const quarry: Draw = (p, w, v, f, W, D, z) => {
  const r = ROCK[w];
  // Steps cut into the rock.
  for (const [k, h] of [[0, 22], [9, 15], [18, 8]]) p.box(3 + (k >> 1), 3, z, W - 6 - k, 12 + k, z + h, r, 2, (q, a, b) => (hash(floor(a / 6), floor(b / 5), k + v) > 0.8 ? r[3] : q !== "top" && ((b - z) % 6 === 0 || (a + floor((b - z) / 6) * 4) % 9 === 0) ? r[1] : 0));
  if (w === 2) for (const [x, y, h] of [[12, 9, 12], [27, 8, 15], [20, 20, 9]]) crystal(p, x, y, z + (y > 12 ? 8 : 18), h, 2.6, GEMS[(x + v) % GEMS.length]);
  if (w === 3) for (const [x, y] of [[14, 9], [30, 14], [22, 24]]) orb(p, x, y, z + 14, 3.6, R.plaster, 2.6);
  if (w === 4) for (const [x, y] of [[13, 10], [29, 9]]) { p.turn(x, y, z + 20, z + 27, (t) => 3 - t * 1.4, R.tile, 1.8); smoke(p, x, y, z + 28, f); }
  // Crane with a block on its rope.
  p.post(W - 9, 28, z, z + 30, WOOD[w], 2);
  p.line([W - 9, 28, z + 30], [W - 20, 34, z + 25], WOOD[w][2]);
  p.line([W - 20, 34, z + 25], [W - 20, 34, z + 15], R.bark[1]);
  p.box(W - 23, 31, z + 9 + (f % 2), W - 17, 37, z + 15 + (f % 2), r, 3);
  for (const [x, y] of [[6, D - 12], [13, D - 9], [8, D - 19]]) p.box(x, y, z, x + 6, y + 5, z + 5, r, 3);
  folk(p, w, v, 28, D - 7, z, f);
  sign(p, w, v, "pick", W - 12, D - 5, z);
};

const brew: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, v + 2, 4, 4, W - 14, D - 15, z, 18, f, "wdw", 9);
  // Great casks beside the house, and small ones that are ready.
  cask(p, w, W - 7, 10, z, 6, 17);
  cask(p, w, W - 7, 24, z, 6, 17);
  for (let i = 0; i < 4; i++) cask(p, w, 7 + i * 7, D - 7, z, 3, 8);
  for (let i = 0; i < 2; i++) cask(p, w, 11 + i * 7, D - 8, z + 8, 3, 8);
  if (w === 1) p.turn(W / 2 - 5, D - 13, z + 13, z + 20, (t) => 3.6 * sin(PI * (0.08 + t * 0.84)), R.foliage, 2.6);
  else light(p, w, W / 2 - 5, D - 13, z + 13, v);
  smoke(p, 12, 10, top + 11, f);
  folk(p, w, v, W - 8, D - 6, z, f);
  sign(p, w, v, "cup", W / 2 - 5, D - 18, top + 5);
};

const weave: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, v + 3, 4, 4, W - 5, D - 18, z, 15, f, "ksdk", 9);
  // Fresh cloth hangs out to dry.
  for (const y of [D - 13, D - 5]) {
    for (const x of [5, W - 6]) p.post(x, y, z, z + 17, WOOD[w], 2);
    p.box(5, y, z + 16, W - 6, y + 1, z + 17, WOOD[w], 2);
    for (let i = 0, x = 7; x + 9 < W - 5; i++, x += 11) {
      const c = WEAVE[w][(i + v + (y > D - 8 ? 1 : 0)) % 3];
      p.cloth(y + 1, x, x + 9, z + 2 + ((i + f) % 2), z + 16, (u, q) => (q % 5 === 2 ? (w === 4 || w === 3 ? GOLD : WHITE) : u === 0 ? c[3] : u === 8 ? c[1] : c[2]));
    }
  }
  sign(p, w, v, "cloth", W / 2, D - 21, top + 5);
};

const kiln: Draw = (p, w, v, f, W, D, z) => {
  const c = w === 1 ? R.earth : ROCK[w];
  // Chambers that climb the slope, with fire in the mouth of the first.
  for (const [x, r, h] of [[34, 8, 15], [23, 8.5, 13], [11, 9, 12]]) {
    p.turn(x, 14, z, z + h, (t) => r * Math.sqrt(Math.max(0.05, 1 - t * t)), c, 2.4, (t, q) => (floor(t * h) % 4 === 0 || (floor(q * 6) + floor(t * h * 0.25)) % 4 === 0 ? c[1] : 0));
    p.iso.planeY(23, x - 3, x + 3, z, z + 6, (a, b) => (hypot(a - x, (b - z) * 0.8) > 3.6 ? 0 : w === 2 ? [MANA, ROSE, WHITE][floor(hash(a, b, f) * 3)] : FIRE[floor(hash(a, b, f) * 3) % FIRE.length]));
  }
  p.box(40, 10, z, 45, 16, z + 28, c, 2);
  smoke(p, 42, 13, z + 29, f);
  for (let i = 0; i < 6; i++) {
    const [x, y, pot] = [7 + i * 6, D - 7 - (i % 2) * 5, [R.earth, R.water, R.foliage, GILT][(i + v + w) % 4]];
    p.turn(x, y, z, z + 7, (t) => 2.8 * sin(PI * (0.25 + t * 0.62)), pot, 2.7);
  }
  sign(p, w, v, "jar", 42, D - 5, z);
};

const tea: Draw = (p, w, v, f, W, D, z) => {
  house(p, w, v, 3, 3, W * 0.52, D * 0.5, z, 12, f, "ds", 7);
  const leaf = w === 1 ? R.foliage : w === 2 ? leafRamp(v) : w === 3 ? R.plaster : R.crop;
  for (let y = round(D * 0.62); y < D - 3; y += 6)
    for (let x = 6; x < W - 5; x += 5) p.turn(x, y, z, z + 5, (t) => 3 * Math.sqrt(Math.max(0.1, 1 - t * t)), leaf, 2.5, (t, q) => (hash(floor(t * 5), floor(q * 5), x + y) > 0.76 ? (w === 2 ? MANA : w === 3 ? ROSE : leaf[Math.min(leaf.length - 1, 4)]) : 0));
  for (let y = 6; y < D * 0.5; y += 7) for (let x = round(W * 0.62); x < W - 5; x += 6) p.turn(x, y, z, z + 5, () => 2.8, leaf, 2.5);
  // Trays with leaves in the sun.
  for (const x of [8, 18]) p.turn(x, D * 0.55, z, z + 2, () => 3.6, WOOD[w], 2.6, (t) => (t > 0.6 ? leaf[1] : 0));
  folk(p, w, v + 1, W - 12, D * 0.55, z, f);
  sign(p, w, v, "leaf", W * 0.27, D * 0.42, z + 21);
};

const smokery: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, v + 1, 4, 4, W - 18, D - 13, z, 16, f, "ow", 8);
  for (const x of [10, 19]) smoke(p, x, 10, top + 9, f + x);
  const fish = [R.water, R.sakura, GILT, R.tile][w - 1];
  for (const y of [8, 17, 26]) {
    if (y > D - 5) continue;
    for (const x of [W - 14, W - 4]) p.post(x, y, z, z + 15, WOOD[w], 2);
    p.box(W - 14, y, z + 14, W - 4, y + 1, z + 15, WOOD[w], 2);
    p.cloth(y + 1, W - 13, W - 4, z + 5, z + 14, (u, q) => (u % 4 > 2 || q < 1 ? 0 : q < 3 ? fish[1] : u % 4 === 0 ? fish[3] : fish[2]));
  }
  for (const x of [6, 14]) p.box(x, D - 9, z, x + 6, D - 4, z + 5, WOOD[w], 2, (q) => (q === "top" ? fish[3] : 0));
  sign(p, w, v, "fish", (W - 14) / 2, D - 15, top + 5);
};

const smith: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, v, 4, 4, W - 17, D - 14, z, 15, f, "ob", 8);
  // Furnace with an open mouth.
  const c = ROCK[w];
  p.box(W - 15, 4, z, W - 4, 15, z + 14, c, 2, (q, a, b) => (q !== "top" && ((b - z) % 4 === 0 || (a + floor((b - z) / 4) * 3) % 7 === 0) ? c[1] : 0));
  p.iso.planeY(15, W - 13, W - 6, z + 2, z + 9, (a, b) => (w === 2 ? [MANA, WHITE][floor(hash(a, b, f) * 2)] : w === 3 ? [GOLD, WHITE][floor(hash(a, b, f) * 2)] : FIRE[floor(hash(a, b, f) * 3) % FIRE.length]));
  p.box(W - 12, 6, z + 14, W - 7, 11, z + 27, c, 1);
  smoke(p, W - 10, 8, z + 28, f, true);
  p.turn(W - 11, 22, z, z + 4, () => 2.4, R.bark, 2);
  p.box(W - 15, 20, z + 4, W - 7, 24, z + 7, R.stone, 2);
  if (f % 2) for (const [x, q] of [[-13, 10], [-9, 12], [-6, 9]]) p.dot(W + x, 23, z + q, FIRE[1]);
  for (const x of [7, 12, 17]) p.line([x, D - 7, z], [x, D - 10, z + 12], x % 2 ? R.stone[4] : R.wood[2]);
  folk(p, w, v, W - 17, D - 5, z, f);
  sign(p, w, v, "hammer", (W - 13) / 2, D - 16, top + 5);
};

const NAMES: Record<World, Record<string, string>> = {
  1: { inn: "Hatago inn", lumber: "Woodcutters' post", quarry: "Stone quarry", brew: "Sake brewery", weave: "Weaving house", kiln: "Pottery kiln", tea: "Tea garden", smoke: "Fish smokehouse", smith: "Toolsmith" },
  2: { inn: "Inn of a hundred doors", lumber: "Rosewood carvers", quarry: "Crystal quarry", brew: "Potion brewery", weave: "Moonsilk weavers", kiln: "Rune kiln", tea: "Mana herb garden", smoke: "Moonfish smokehouse", smith: "Dwarf smithy" },
  3: { inn: "Inn among the clouds", lumber: "Cloudwood yard", quarry: "Moonstone quarry", brew: "Nectar press", weave: "Cloud weavers", kiln: "Star glass kiln", tea: "Dew blossom garden", smoke: "Skyfish smokehouse", smith: "Thunder smithy" },
  4: { inn: "Bubble inn", lumber: "Driftwood yard", quarry: "Basalt quarry", brew: "Pearl milk brewery", weave: "Kelp silk weavers", kiln: "Shell kiln", tea: "Sea lettuce garden", smoke: "Lanternfish smokehouse", smith: "Hot spring smithy" },
};
export const craftOf = (w: World): Family => ({
  inn: kind(NAMES[w].inn, [4, 4], 92, inn),
  lumber: kind(NAMES[w].lumber, [3, 2], 62, lumber),
  quarry: kind(NAMES[w].quarry, [3, 3], 66, quarry),
  brew: kind(NAMES[w].brew, [3, 3], 82, brew),
  weave: kind(NAMES[w].weave, [3, 3], 78, weave),
  kiln: kind(NAMES[w].kiln, [3, 2], 66, kiln),
  tea: kind(NAMES[w].tea, [3, 3], 60, tea),
  smoke: kind(NAMES[w].smoke, [3, 2], 76, smokery),
  smith: kind(NAMES[w].smith, [3, 2], 78, smith),
});

// Keepsakes: nobody sells these

const oldTree: Draw = (p, w, v, f, W, D, z) => {
  const [x, y] = [W / 2, D / 2 - 2];
  trunk(p, x, y, z, z + 30, 5.5);
  for (const [a, h] of [[0.4, 20], [2.4, 24], [4.4, 18]] as const) p.line([x, y, z + h], [x + cos(a) * 13, y + sin(a) * 13, z + h + 9], R.bark[1]);
  const bloom = w === 1 ? R.sakura : w === 2 ? leafRamp(v + 1) : w === 3 ? R.plaster : CORAL;
  for (const [dx, dy, dz, r] of [[-11, -6, 28, 9], [10, -9, 30, 9], [-8, 9, 27, 9], [11, 8, 28, 9], [0, 0, 36, 12], [0, -2, 45, 8]]) orb(p, x + dx, y + dy, z + dz, r, bloom, 2.6);
  // Rope of the shrine around the trunk, props under the old boughs.
  p.turn(x, y, z + 9, z + 12, () => 6, R.sand, 3, (_t, q) => (floor(q * 6 + 9) % 3 === 0 ? WHITE : 0));
  for (const [dx, dy] of [[-12, 8], [12, 7]]) p.post(x + dx, y + dy, z, z + 23, WOOD[w], 2);
  for (let i = 0; i < 14; i++) p.dot(4 + hash(i, v, 3) * (W - 8), 4 + hash(i, v, 4) * (D - 8), z, bloom[3 + (i % 2)] ?? bloom[3]);
  if (w > 1) for (let i = 0; i < 5; i++) p.dot(x + cos(i * 1.3 + f) * 15, y + sin(i * 1.3 + f) * 15, z + 22 + i * 4, GLOW[w]);
};
const greatBell: Draw = (p, w, v, f, W, D, z) => {
  const c = WOOD[w];
  p.box(4, 4, z, W - 4, D - 4, z + 4, ROCK[w], 3);
  for (const [x, y] of [[7, 7], [W - 9, 7]]) p.box(x, y, z + 4, x + 3, y + 3, z + 32, c, 2);
  const metal = w === 1 ? R.foliage : w === 2 ? R.tile : w === 3 ? GILT : PEARL;
  p.turn(W / 2, D / 2, z + 10, z + 27, (t) => 7.4 * (1 - t * t * 0.55), metal, 2.4, (t, q) => (abs(t - 0.2) < 0.05 || abs(t - 0.72) < 0.05 ? metal[1] : t > 0.4 && t < 0.6 && floor(q * 7 + 9) % 2 ? metal[3] : 0));
  for (const [x, y] of [[7, D - 10], [W - 9, D - 10]]) p.box(x, y, z + 4, x + 3, y + 3, z + 32, c, 2);
  p.line([W - 4, D / 2 + 9, z + 30], [W - 6 - (f % 2) * 2, D / 2 + 6, z + 18], R.bark[1]);
  p.box(W - 9 - (f % 2) * 2, D / 2 + 4, z + 15, W + 1 - (f % 2) * 2, D / 2 + 7, z + 18, c, 3);
  p.hipped(1, W - 1, 1, D - 1, z + 32, 13, (["tile", "ink", "copper", "slate"] as const)[w - 1]);
  if (w > 1) light(p, w, W / 2, D / 2, z + 45, v);
};
const drumStage: Draw = (p, w, v, f, W, D, z) => {
  const c = hue(w, v);
  p.box(3, 5, z, W - 4, D - 5, z + 9, WOOD[w], 2, (q, a) => (q !== "top" && a % 8 < 4 ? c[2] : 0));
  for (const x of [6, W - 8]) p.post(x, 8, z + 9, z + 36, c, 2);
  garland(p, [6, 9, z + 34], [W - 8, 9, z + 34], 4, w, v, true);
  const skin = w === 4 ? PEARL[3] : WHITE;
  for (const [x, r] of [[W / 2, 9], [13, 5.5], [W - 14, 5.5]]) {
    for (const d of [-r * 0.6, r * 0.6]) p.post(x + d, 18, z + 9, z + 12, WOOD[w], 1);
    p.iso.planeY(22, floor(x - r), Math.ceil(x + r), floor(z + 11), Math.ceil(z + 12 + r * 2), (a, b) => { const e = hypot(a + 0.5 - x, b - z - 12 - r); return e > r ? 0 : e > r - 1.5 ? c[1] : e < 2 ? c[2] : skin; });
    p.cast(x - r, 16, z + 11, x + r, 22, z + 12 + r * 2);
  }
  folk(p, w, v + 1, W / 2 - 4, D - 9, z + 9 + (f % 2), f, true);
  for (const x of [6, W - 8]) light(p, w, x, D - 6, z + 9, v);
};
const float: Draw = (p, w, v, f, W, D, z) => {
  const c = hue(w, v);
  // Tall wagon for the festival, on four wheels, with curtains and a crest.
  for (const x of [9, W - 10]) p.iso.planeY(D - 5, x - 5, x + 5, z, z + 10, (a, b) => { const e = hypot(a + 0.5 - x, b - z - 5); return e > 5 ? 0 : e > 3.6 ? R.bark[0] : e < 1.3 ? GOLD : (a + b) % 3 ? 0 : R.wood[2]; });
  p.box(4, 6, z + 5, W - 4, D - 6, z + 11, R.lacquer, 2, (q, a) => (q !== "top" && a % 6 === 0 ? GOLD : 0));
  p.box(8, 9, z + 11, W - 8, D - 9, z + 27, c, 2, (q, a, b) => (q === "top" ? 0 : b > z + 24 ? GOLD : (a + floor(b / 3)) % 6 === 0 ? c[3] : a % 6 === 3 ? c[1] : 0));
  p.box(6, 7, z + 27, W - 6, D - 7, z + 30, R.lacquer, 3);
  for (const x of [9, W - 10]) for (const y of [10, D - 10]) p.post(x, y, z + 30, z + 41, R.lacquer, 2);
  folk(p, w, v, W / 2, D / 2 + 2, z + 30, f);
  p.hipped(5, W - 5, 6, D - 6, z + 41, 10, (["clay", "ink", "copper", "slate"] as const)[w - 1]);
  p.turn(W / 2, D / 2, z + 50, z + 58, (t) => 2.6 * (1 - t), GILT, 3);
  for (const x of [8, W / 2, W - 9]) light(p, w, x, D - 7, z + 17, v + x);
};
const goldKoi: Draw = (p, w, v, f, W, D, z) => {
  pool(p, w, v, 3, 3, W - 3, D - 3, z, f, oval(W / 2, D / 2, W / 2 - 3, D / 2 - 3));
  // Two golden fish, one of them leaping.
  const at = (x: number, y: number, q: number, turn: number) => {
    for (let i = -5; i <= 6; i++) {
      const r = i < 3 ? 2.6 - abs(i + 1) * 0.42 : (i - 2) * 0.75;
      for (let j = -round(r); j <= round(r); j++) p.dot(x + i * 0.7 * turn, y - i * 0.7 * turn, q + j - (turn > 0 ? i * i * 0.12 : 0), abs(j) === round(r) ? GILT[1] : i === -4 && j === 0 ? R.bark[0] : (i + j) % 3 ? GOLD : FIRE[1]);
    }
  };
  at(W / 2 - 5, D / 2 + 5, z + 2, -1);
  at(W / 2 + 4, D / 2 - 3, z + 13 + (f % 2), 1);
  for (const [dx, q] of [[-4, 4], [0, 6], [5, 5]]) p.dot(W / 2 + dx, D / 2, z + q, WHITE);
  plant(p, w, 6, 6, v, z, f);
};
/** The flag of the town. Its four designs are its crests: sun, wave, mountain and star. */
const CREST = [[".rrr.", "rrrrr", "rrrrr", "rrrrr", ".rrr."], ["..bb.", ".b..b", ".b...", "b..bb", "bbb.."], ["..g..", ".ggg.", ".gwg.", "ggggg", "ggggg"], ["..y..", "yyyyy", ".yyy.", ".yyy.", "y...y"]];
const flag: Draw = (p, w, v, f) => {
  p.box(-5, -5, 0, 5, 5, 3, ROCK[w], 3);
  p.post(-3, 0, 3, 40, WOOD[w], 2);
  p.turn(-3, 0, 40, 44, () => 1.6, GILT, 3);
  p.cloth(1, -2, 14, 24, 39, (u, q) => {
    if (u > 14 + round(sin(q * 0.5 + f * 1.57))) return 0;
    const c = CREST[v % 4][floor((14 - q) / 2) - 1]?.[floor((u - 2) / 2)];
    return c && c !== "." ? INK[c] : u < 1 || q < 1 || q > 13 ? hue(w, 0)[2] : WHITE;
  });
};
export const keepOf = (w: World): Family => ({
  tree: kind(["Hundred-year cherry tree", "Hundred-year wishing tree", "Hundred-year cloud tree", "Hundred-year coral tree"][w - 1], [3, 3], 76, oldTree),
  bell: kind(["Great temple bell", "Bell of the seven spells", "Bell of the morning sun", "Bell of the deep"][w - 1], [2, 2], 66, greatBell),
  drums: kind(["Taiko stage", "Dragon drum stage", "Thunder drum stage", "Whale drum stage"][w - 1], [3, 2], 62, drumStage),
  float: kind(["Festival float", "Parade float of the elves", "Parade float of the sun", "Parade float of the sea king"][w - 1], [3, 2], 78, float),
  koi: kind(["Golden koi pond", "Golden moonfish pond", "Golden skyfish pond", "Golden deep-sea pond"][w - 1], [2, 2], 44, goldKoi),
  flag: kind(["Flag of your town", "Flag of your magic town", "Flag of your sky town", "Flag of your dome"][w - 1], [1, 1], 48, flag, true),
});

// For the garden

const arbor: Draw = (p, w, v, f, W, D, z) => {
  const bloom = [R.tile, R.sakura, R.plaster, CORAL][(w - 1 + v) % 4];
  for (const x of [4, W - 5]) for (const y of [4, D - 5]) p.post(x, y, z, z + 22, WOOD[w], 2);
  p.box(6, D - 9, z, W - 7, D - 6, z + 5, WOOD[w], 3);
  p.box(2, 2, z + 22, W - 2, D - 2, z + 24, WOOD[w], 2);
  for (let y = 4; y < D - 1; y += 5) for (let x = 4; x < W - 1; x += 4) {
    const h = 5 + floor(hash(x, y, v) * 7);
    p.turn(x, y, z + 22 - h, z + 23, (t) => 0.6 + t * 1.4, bloom, 2.7, (t, q) => (hash(floor(t * h), floor(q * 3), x) > 0.7 ? bloom[3] : 0));
  }
  p.field(2, W - 2, 2, D - 2, () => z + 26, 2, (x, y) => (hash(x >> 1, y >> 1, v + 3) > 0.35 ? R.foliage[hash(x, y, 2) > 0.6 ? 3 : 2] : bloom[3]));
  if (w > 1) light(p, w, W / 2, D / 2, z + 27, v + f);
};
const koiPond: Draw = (p, w, v, f, W, D, z) => {
  pool(p, w, v, 2, 2, W - 2, D - 2, z, f, v % 2 ? block(4, 4, W - 4, D - 4) : oval(W / 2, D / 2, W / 2 - 2, D / 2 - 2));
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + f * 0.24;
    const [x, y, c] = [W / 2 + cos(a) * W * 0.24, D / 2 + sin(a) * D * 0.22, [R.lacquer[3], WHITE, FIRE[1], GOLD, w > 1 ? GLOW[w] : R.lacquer[2]][i]];
    for (const q of [-1, 0, 1]) p.dot(x - sin(a) * q, y + cos(a) * q, z + 1, q === 1 ? WHITE : c);
  }
  plant(p, w, W - 8, 7, v, z, f);
  for (const [x, y] of [[6, D - 7], [W - 7, D - 9]]) p.turn(x, y, z, z + 4, (t) => 3 - t * 1.4, ROCK[w], 2.8);
};
const mudWall: Draw = (p, w, v) => {
  const [c, top] = [[R.earth, R.sand, R.plaster, STEEL][w - 1], [R.tile, leafRamp(v), GILT, PEARL][w - 1]];
  p.box(-8, -4, 0, 8, 4, 4, ROCK[w], 2, (q, a) => (q !== "top" && (a + 64) % 5 === 0 ? ROCK[w][1] : 0));
  p.box(-8, -3, 4, 8, 3, 15, c, v % 2 ? 2 : 3, (q, a, z) => (q !== "top" && (z === 8 || z === 12) ? c[1] : hash((a + 64) >> 1, z >> 1, v) > 0.88 ? c[1] : 0));
  p.field(-8, 8, -6, 7, (_x, y) => 19 - abs(y) * 0.7, 2, (x, y, d) => (d ? top[1] : abs(y) < 1 ? top[Math.min(top.length - 1, 4)] : (x + 65) % 4 === 0 ? top[1] : top[2]));
};
const woodGate: Draw = (p, w, v, f, W) => {
  const c = WOOD[w];
  for (const x of [3, W - 7]) p.box(x, 5, 0, x + 4, 11, 27, c, 2);
  // The doors stand open.
  for (const [x, d] of [[7, 1], [W - 9, -1]]) p.box(x, 11, 1, x + 2, 18, 21, c, 3, (q, a, z) => (z % 7 === 0 ? R.bark[1] : q !== "top" && a === 14 && d ? GOLD : 0));
  p.box(0, 6, 22, W, 10, 25, c, 2);
  p.gable(-2, W + 2, 0, 16, 27, 9, (["tile", "copper", "clay", "slate"] as const)[(w - 1 + v) % 4]);
  light(p, w, W / 2, 11, 14, v + f);
};
export const gardenOf = (w: World): Family => ({
  arbor: kind(["Wisteria arbour", "Glowvine arbour", "Cloud blossom arbour", "Sea anemone arbour"][w - 1], [2, 2], 44, arbor),
  koipond: kind(["Koi pond", "Moonfish pond", "Skyfish pond", "Lanternfish pond"][w - 1], [3, 2], 44, koiPond),
  mudwall: kind(["Earthen wall", "Mossy wall", "Golden cloud wall", "Pearl wall"][w - 1], [1, 1], 24, mudWall, true),
  gate: kind(["Wooden gate", "Gate of roots", "Gate of the winds", "Airlock gate"][w - 1], [2, 1], 46, woodGate, true),
});
