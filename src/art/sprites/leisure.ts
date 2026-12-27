import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import * as a from "./animals";
import { bubbles } from "./depths";
import * as k from "./folk";
import { orb, sparks } from "./glade";
import { GILT } from "./heavens";
import { draw, smoke, type Ramp } from "./homes";
import * as m from "./moon";
import * as pp from "./people";
import * as pl from "./plenty";
import * as oc from "./seafolk";
import * as sf from "./skyfolk";
import { backRails, block, board, canopy, drape, garland, glows, GOLD, ground, guest, house, hue, INK, light, MANA, nearRails, oval, plant, pool, rail, ROSE, tower, WHITE, WOOD, type Make, type World } from "./worlds";

/** Zoos, water parks, ranches and the shore: one set of buildings that every world dresses in its own way. */

const { sin, cos, PI, hypot, abs, floor, round, max, sqrt } = Math;
type Size = readonly [number, number];
type Draw = (p: Pen, w: World, v: number, f: number, W: number, D: number, z: number) => void;
/** What there is of a family: a name, the plot, the height, and how it is drawn on its ground. */
export type Kind = { name: string; size: Size; high: number; draw: Draw; bare?: boolean; /** Never moves by itself. */ still?: boolean };
export type Family = Record<string, Kind>;
const kind = (name: string, size: Size, high: number, paint: Draw, bare = false): Kind => ({ name, size, high, draw: paint, bare });

export const build = (family: string, w: World, id: string, it: Kind): Make => (v, mirror) => {
  const [W, D] = [it.size[0] * 16, it.size[1] * 16];
  const single = W === 16 && D === 16;
  return draw(`${family}.${w}.${id}`, [it.size[0], it.size[1]], it.high, mirror, single ? [[0, 0, 14, 20]] : glows(W, D), (p, f) => it.draw(p, w, v, f, W, D, it.bare || single ? 0 : ground(p, w, W, D, v)), it.still ? {} : { frames: 4, fps: 3 });
};

// Who can be seen there

type Seen = [name: string, make: Make, variants: number];
const who = (name: string, make: Make, variants = 3): Seen => [name, make, variants];
export const ZOO: Record<World, Seen[]> = {
  1: [who("deer", a.deer, 2), who("macaque", a.macaque, 1), who("bear", pl.bear, 2), who("tanuki", a.tanuki, 1), who("fox", a.fox, 2), who("boar", pl.boar, 2), who("crane", a.crane, 1), who("turtle", a.turtle, 1)],
  2: [who("griffin", k.griffin), who("wyvern", m.wyvern), who("slime", k.slime, 4), who("ninetails", k.ninetails), who("spiritdeer", k.spiritdeer), who("salamander", pl.salamander, 2), who("captoad", k.captoad), who("jackalope", k.jackalope)],
  3: [who("sunlion", sf.lion), who("cloudpanda", sf.panda), who("cloudelephant", sf.elephant), who("raiju", sf.raiju), who("stardeer", sf.stardeer), who("skydragon", sf.dragon), who("dreamtapir", sf.tapir), who("starturtle", sf.starturtle)],
  4: [who("penguin", oc.penguin), who("seal", oc.seal), who("shark", oc.shark), who("octopus", oc.octopus), who("seaturtle", oc.seaturtle), who("mantaray", oc.mantaRay), who("crab", oc.crab), who("seadragon", oc.seadragon)],
};
const PENS = { 1: ["Deer park", "Monkey hill", "Bear den", "Tanuki burrow", "Fox run", "Boar thicket", "Crane marsh", "Turtle pond"], 2: ["Griffin rock", "Wyvern nest", "Slime garden", "Nine-tails glade", "Spirit deer glade", "Salamander pit", "Toad swamp", "Horned hare burrow"], 3: ["Sun lion terrace", "Cloud panda grove", "Cloud elephant field", "Thunder beast rock", "Star deer meadow", "Sky dragon roost", "Dream eater garden", "Star turtle pool"], 4: ["Penguin ice", "Seal rock", "Shark lagoon", "Octopus grotto", "Sea turtle cove", "Manta lagoon", "Giant crab flats", "Sea dragon garden"] } as const;
export const BIRDS: Record<World, Seen[]> = { 1: [who("crane", a.crane, 1), who("crow", pl.crow, 2), who("duck", a.duck, 2)], 2: [who("phoenix", k.phoenix, 2), who("owl", k.owl)], 3: [who("parrot", sf.parrot), who("suncrane", sf.suncrane), who("swan", sf.swan)], 4: [who("clownfish", oc.clown), who("nautilus", oc.nautilus), who("puffer", oc.pufferfish)] };
const SMALL: Record<World, Seen[]> = { 1: [who("rabbit", a.rabbit, 2), who("chicken", a.chicken, 2), who("shiba", a.shiba)], 2: [who("wingcat", k.wingcat), who("jackalope", k.jackalope), who("slime", k.slime, 4)], 3: [who("puppy", sf.puppy), who("cloudsheep", pl.cloudsheep, 2), who("panda", sf.panda)], 4: [who("otter", oc.otter), who("penguin", oc.penguin), who("crab", oc.crab)] };
const HERD: Record<World, Seen[]> = { 1: [who("goat", sf.goat), who("rabbit", a.rabbit, 2), who("horse", a.horse)], 2: [who("spiritdeer", k.spiritdeer), who("jackalope", k.jackalope), who("unicorn", k.unicorn)], 3: [who("elephant", sf.elephant), who("cloudsheep", pl.cloudsheep, 2), who("rainbowhorse", sf.rainbowhorse)], 4: [who("seaturtle", oc.seaturtle), who("otter", oc.otter), who("dolphin", oc.dolphin)] };
const FOLK: Record<World, Seen[]> = { 1: [who("maiden", pp.maiden, 1), who("farmer", pp.farmer, 2), who("child", pp.child, 2)], 2: [who("elf", pp.elf), who("dwarf", pp.dwarf), who("mage", pp.mage)], 3: (["cloudsinger", "skychild", "sunpriest"] as const).map((n, i) => who(n, Object.values(sf.FOLK)[i * 5 + 2][1])), 4: (["bubblehead", "sailor", "pearldiver"] as const).map((n) => who(n, oc.SEAFOLK[n][1])) };
const see = (p: Pen, s: Seen, v: number, x: number, y: number, z: number, f: number, back = false) => guest(p, s[1], s[0], v % s[2], x, y, z, f, back);
const folk = (p: Pen, w: World, i: number, x: number, y: number, z: number, f: number, back = false) => see(p, FOLK[w][i % FOLK[w].length], i, x, y, z, f, back);

const ART = {
  paw: ["..nn.nn..", "..nn.nn..", "nn.....nn", "nn.nnn.nn", "..nnnnn..", ".nnnnnnn.", ".nnnnnnn.", "..nn.nn.."],
  wave: ["...ccc....", "..cwwbc...", ".cwb..b...", ".cbb......", "ccbb...cc.", "cbbbb.cwbc", "bbbbbbbbbb", "BBBBBBBBBB"],
  fish: ["....bbb...", "..bbbbbb.b", ".bwbbbbbbb", "bbkbbbbbbb", "bbbbbbbbbb", ".bbbbbb.bb", "...bbb...."],
  hook: ["....s.", "....s.", "....s.", "....s.", "s...s.", "ss..s.", "s...s.", ".sss.."],
  milk: ["..ww..", "..cc..", ".wwww.", ".wwww.", ".crrc.", ".wwww.", ".wwww.", ".cccc."],
  wheat: ["..y.y..", ".yy.yy.", "..yyy..", ".yy.yy.", "..yyy..", "...n...", "...n...", "...n..."],
};
/** Board on two legs above a way in. */
function placard(p: Pen, w: World, art: readonly string[], x: number, y: number, z: number, wide: number, high: number): void {
  p.box(round(x - wide / 2), y, z, round(x + wide / 2), y + 2, z + high, WOOD[w], 2, (q, i, j) => (q === "top" || j < z + 1 || j > z + high - 2 || i === round(x - wide / 2) || i === round(x + wide / 2) - 1 ? 0 : w === 1 ? R.plaster[3] : w === 2 ? R.tile[1] : w === 3 ? R.sakura[5] : R.water[1]));
  art.forEach((l, j) => [...l].forEach((c, i) => INK[c] && p.dot(x + i - art[0].length / 2, y + 2, z + 1 + (high + art.length) / 2 - j - 1, INK[c])));
}
export const PAW = ART.paw;
/** Arch between two towers. */
export const gateway = (art: readonly string[], ramp?: (w: World, v: number) => Ramp): Draw => (p, w, v, f, W, _D, z) => {
  const c = (ramp ?? hue)(w, v);
  tower(p, w, v, 7, 8, z, 5, 26, f);
  p.box(12, 6, z + 24, W - 12, 11, z + 28, WOOD[w], 2);
  p.cloth(11, 12, W - 12, z + 20, z + 25, (u, q) => (q < 2 + abs((u % 8) - 4) ? 0 : (u >> 3) % 2 ? c[2] : WHITE));
  placard(p, w, art, W / 2, 7, z + 28, 22, 14);
  tower(p, w, v + 4, W - 8, 8, z, 5, 26, f + 1);
  garland(p, [12, 13, z + 18], [W - 12, 13, z + 18], 3, w, v, true);
};

// Zoo

const pen = (i: number): Draw => (p, w, v, f, W, D, z) => {
  const s = ZOO[w][i];
  const wet = (w === 4 && [2, 4, 5].includes(i)) || (w === 1 && i > 5) || (w === 2 && i === 6) || (w === 3 && i === 7);
  backRails(p, w, v, W, D, z, 11);
  if (wet) pool(p, w, v, 6, 6, W - 8, D - 9, z, f, oval(W / 2, D / 2 - 2, W / 2 - 8, D / 2 - 9));
  else if (i % 2) for (const [x, y, r] of [[13, 13, 8], [22, 11, 6], [12, 21, 5]]) orb(p, x, y, z, r, w === 2 ? R.bark : w === 4 ? R.tile : R.stone, 2.2, (t, q) => (hash(round(q * 7), round(t * 7), v) > 0.85 ? [R.foliage[3], MANA, WHITE, ROSE][w - 1] : 0));
  else for (const [x, y] of [[12, 13], [26, 10]]) plant(p, w, x, y, v + i + x, z, f);
  if (!wet) pool(p, w, v, W - 20, 6, W - 6, 20, z - 1, f, oval(W - 13, 13, 7, 6));
  const n = i === 2 || (w === 3 && i === 2) ? 2 : 3;
  for (let q = 0; q < n; q++) see(p, s, v + q, [18, 32, 20][q], [22, 24, 36][q], z, f + q, q % 2 === 1);
  nearRails(p, w, v, W, D, z, 11, 0);
  p.box(W - 14, D - 3, z, W - 6, D - 1, z + 8, WOOD[w], 2, (q) => (q === "top" ? 0 : hue(w, i)[3]));
  p.dot(W - 10, D - 1, z + 5, R.bark[0]);
};
export const zooOf = (w: World): Family => ({
  gate: kind("zoo gate", [4, 1], 74, gateway(ART.paw, () => R.foliage)),
  ...Object.fromEntries(PENS[w].map((name, i) => [`pen${i + 1}`, kind(name, [3, 3], 60, pen(i))])),
  aviary: kind("aviary", [3, 3], 78, (p, w, v, f, W, D, z) => {
    const r = W / 2 - 5;
    p.turn(W / 2, D / 2, z, z + 4, () => r, WOOD[w], 2);
    plant(p, w, W / 2, D / 2 - 4, v, z + 3, f);
    plant(p, w, W / 2 + 8, D / 2 + 2, v + 1, z + 3, f);
    BIRDS[w].forEach((s, i) => see(p, s, v + i, W / 2 + [-9, 7, 0][i], D / 2 + [2, 8, 12][i], z + [16, 26, 6][i], f + i, i === 1));
    // The net: ribs and rings of a cage.
    const h = 46;
    for (let i = 0; i < 12; i++) for (let t = 0; t < 1; t += 0.02) {
      const g = (i / 12) * PI * 2;
      const e = r * sqrt(max(0, 1 - max(0, t - 0.3) ** 2 / 0.49));
      p.dot(W / 2 + cos(g) * e, D / 2 + sin(g) * e, z + 4 + t * h, cos(g) + sin(g) > 0 ? WOOD[w][3] : WOOD[w][1]);
    }
    for (const t of [0.3, 0.55, 0.78]) for (let g = 0; g < PI * 2; g += 0.03) {
      const e = r * sqrt(max(0, 1 - max(0, t - 0.3) ** 2 / 0.49));
      p.dot(W / 2 + cos(g) * e, D / 2 + sin(g) * e, z + 4 + t * h, cos(g) + sin(g) > 0 ? hue(w, v)[3] : hue(w, v)[1]);
    }
    orb(p, W / 2, D / 2, z + 48, 2.4, GILT, 3);
  }),
  reptile: kind("reptile house", [3, 2], 74, (p, w, v, f, W, D, z) => {
    house(p, w, v, 5, 5, W - 6, D - 11, z, 15, f, "kdk", 8);
    p.box(9, D - 10, z, W - 10, D - 7, z + 5, WOOD[w], 2);
    board(p, ["..ggg......", ".gkggg.....", "ggggggg....", "..gGgGgg..g", ".gg.gg.gggg", ".g...g..gg."], INK, 20, D - 12, z + 13);
    for (const x of [6, W - 8]) plant(p, w, x, D - 6, v + x, z, f);
  }),
  tank: kind("aquarium", [3, 2], 66, (p, w, v, f, W, D, z) => {
    p.box(4, 4, z, W - 6, D - 8, z + 4, WOOD[w], 2);
    p.box(5, 5, z + 4, W - 7, D - 9, z + 26, R.water, 3, (q, i, j) => (q === "top" ? R.water[5] : i % 13 === 0 ? WHITE : (i + j) % 17 < 2 ? R.water[5] : j < z + 7 ? R.sand[2] : q === "right" ? R.water[2] : 0));
    const fishes = BIRDS[4];
    fishes.forEach((s, i) => see(p, s, v + i, 14 + i * 9, D - 9, z + [-2, 4, 0][i], f + i, i === 1));
    p.box(3, 3, z + 26, W - 5, D - 7, z + 29, hue(w, v), 2);
    board(p, ART.fish, INK, W / 2, D / 2, z + 31);
    folk(p, w, v, 16, D - 4, z, f, true);
    folk(p, w, v + 1, W - 14, D - 3, z, f, true);
  }),
  booth: kind("ticket booth", [1, 1], 50, (p, w, v, f) => {
    p.box(-6, -6, 0, 6, 6, 8, WOOD[w], 2);
    p.box(-6, -6, 8, 6, 6, 19, WOOD[w], 2, (q, i, j) => (q !== "top" && abs(i) < 5 && j < 17 ? (j === 9 ? GOLD : PAPER_LIT[1]) : 0));
    drape(p, hue(w, v), -8, -8, 8, 8, 24, w);
    board(p, ["yyyyyyy", "yrryrry", "yryryry", "yyyyyyy"], INK, 0, 0, 24 + (f % 4 === 0 ? 1 : 0));
  }),
  feeder: kind("feed machine", [1, 1], 34, (p, w, v, f) => {
    p.turn(0, 0, 0, 10, (t) => 3.6 - t, WOOD[w], 2);
    p.box(-4, -4, 9, 4, 4, 13, hue(w, v), 2, (q, i, j) => (q !== "top" && abs(i) < 2 && j < 12 ? R.bark[0] : 0));
    orb(p, 0, 0, 13, 5, [R.water[4], R.water[5], WHITE], 1, (t, q) => (hash(round(q * 9), round(t * 9), f >> 1) > 0.6 && t < 0.7 ? [R.lamp[0], R.crop[3], R.lacquer[3]][round(abs(q) * 5) % 3] : 0));
    p.box(-3, -3, 22, 3, 3, 24, hue(w, v), 2);
  }),
  keeper: kind("keeper's hut", [2, 2], 66, (p, w, v, f, W, _D, z) => {
    house(p, w, v + 1, 4, 4, 22, 20, z, 13, f, "dw", 9);
    for (let i = 0; i < 3; i++) p.turn(25, 8 + i * 6, z, z + 6, () => 2.3, [R.stone, R.wood, hue(w, v)][i], 2, (t) => (t > 0.8 ? R.crop[3] : 0));
    folk(p, w, v + 1, 20, 26, z, f);
    see(p, SMALL[w][v % 3], v, 9, 27, z, f);
  }),
  petting: kind("petting corner", [3, 3], 44, (p, w, v, f, W, D, z) => {
    backRails(p, w, v, W, D, z, 6);
    p.box(6, 6, z, 20, 14, z + 7, WOOD[w], 1, (q, i) => (q !== "top" && i % 5 < 3 ? R.bark[0] : 0));
    p.gable(4, 22, 3, 17, z + 7, 6, "straw");
    SMALL[w].forEach((s, i) => see(p, s, v + i, [30, 15, 32][i], [14, 26, 33][i], z, f + i, i === 1));
    folk(p, w, v + 2, 23, 22, z, f);
    folk(p, w, v, 20, 38, z, f, true);
    nearRails(p, w, v, W, D, z, 6);
  }),
});

// Water park

const PIPE = (w: World, i: number): Ramp => [[R.lacquer, R.lamp, R.foliage, R.water], [R.tile, R.sakura, R.foliage, R.lamp], [R.sakura, GILT, R.water, R.tile], [R.lamp, R.lacquer, R.foliage, R.sakura]][w - 1][i % 4];
type Spot = [number, number, number];
/** An open chute along a path, with water that runs down it. */
function chute(p: Pen, way: (t: number) => Spot, n: number, wide: number, c: Ramp, f: number): void {
  const dots: { o: number; x: number; y: number; z: number; t: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = way(i / n);
    dots.push({ o: x + y + z * 0.02, x, y, z, t: i });
  }
  dots.sort((q, r) => q.o - r.o);
  for (const { x, y, z, t } of dots) {
    const [x1, y1] = way(Math.min(1, (t + 1) / n));
    const [x0, y0] = way(max(0, (t - 1) / n));
    const l = hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
    for (let e = -wide; e <= wide; e += 0.5) {
      const rim = abs(e) > wide - 1;
      const up = rim ? 2 : 0;
      for (let q = -2; q <= up; q++) p.dot(x + nx * e, y + ny * e, z + q, rim ? (q === up ? c[4] ?? WHITE : c[q < 0 ? 1 : 2]) : q < 0 ? c[1] : (t + f * 3) % 12 < 3 ? WHITE : (t + f * 3) % 12 < 7 ? R.water[5] : R.water[4]);
    }
  }
}
const frame = (p: Pen, w: World, v: number, x: number, y: number, z: number, h: number, r = 6) => {
  for (const [q, e] of [[-r, -r], [r - 2, -r], [-r, r - 2], [r - 2, r - 2]]) p.box(x + q, y + e, z, x + q + 2, y + e + 2, z + h, WOOD[w], 2);
  for (let q = 8; q < h; q += 8) p.box(x - r, y + r - 1, z + q, x + r, y + r, z + q + 1, WOOD[w], 1);
  p.box(x - r - 1, y - r - 1, z + h, x + r + 1, y + r + 1, z + h + 2, WOOD[w], 3);
  const top = z + h + 2;
  for (const [q, e] of [[-r, -r], [r - 1, -r], [-r, r - 1], [r - 1, r - 1]]) p.post(x + q, y + e, top, top + 11, WOOD[w], 2);
  p.hip(x, y, r + 3, r + 3, top + 11, 9, w === 1 ? "red" : w === 2 ? "ink" : w === 3 ? "copper" : "slate");
};
export const waterOf = (_w: World): Family => ({
  gate: kind("water park gate", [4, 1], 74, gateway(ART.wave, () => R.water)),
  spiral: kind("spiral slide", [3, 3], 84, (p, w, v, f, W, D, z) => {
    pool(p, w, v, 3, 3, W - 3, D - 3, z, f, block(3, 3, W - 3, D - 3));
    const way = (t: number): Spot => { const g = t * PI * 4.4 + 0.3; const r = 13 + t * 2; return [W / 2 + cos(g) * r, D / 2 - 2 + sin(g) * r, z + 40 * (1 - t) + 1]; };
    p.turn(W / 2, D / 2 - 2, z, z + 44, () => 2.4, WOOD[w], 2.4);
    chute(p, way, 420, 2.6, PIPE(w, v), f);
    p.box(W / 2 - 5, D / 2 - 7, z + 42, W / 2 + 5, D / 2 + 3, z + 44, WOOD[w], 3);
    drape(p, PIPE(w, v), W / 2 - 6, D / 2 - 8, W / 2 + 6, D / 2 + 3, z + 58, w);
  }),
  racer: kind("racing slides", [4, 3], 74, (p, w, v, f, W, D, z) => {
    pool(p, w, v, W - 22, 3, W - 3, D - 3, z, f, block(W - 22, 3, W - 3, D - 3));
    p.box(3, 5, z, 12, D - 5, z + 34, WOOD[w], 2, (q, i, j) => (q !== "top" && (i % 9 > 2 && j % 9 > 2) ? R.bark[1] : 0));
    for (let i = 0; i < 4; i++) chute(p, (t) => [10 + t * (W - 28), 9 + i * 9, z + 33 * (1 - t) ** 1.5 + sin(t * PI * 3) * 2.2 * (1 - t) + 2], 110, 3.4, PIPE(w, v + i), f + i);
    p.box(2, 4, z + 34, 12, D - 4, z + 36, WOOD[w], 3);
    drape(p, hue(w, v), 2, 4, 12, D - 4, z + 52, w);
    garland(p, [13, D - 4, z + 44], [W - 6, D - 4, z + 14], 6, w, v);
  }),
  funnel: kind("whirl funnel", [4, 4], 96, (p, w, v, f, W, D, z) => {
    pool(p, w, v, 6, 6, W - 4, D - 4, z, f, oval(W / 2 + 4, D / 2 + 6, W / 2 - 8, D / 2 - 10));
    frame(p, w, v, 12, 12, z, 58);
    chute(p, (t) => [16 + t * 16, 12 + sin(t * PI) * 6 + t * 8, z + 60 - t * 12], 60, 3, PIPE(w, v), f);
    const c = PIPE(w, v + 1);
    p.turn(38, 36, z + 18, z + 48, (t) => 3 + t * t * 17, c, 2.2, (t, q) => (floor((q + 1) * 7 + t * 5) % 2 ? c[1] : 0));
    p.turn(38, 36, z + 47, z + 49, () => 18.6, [c[3], c[3], WHITE], 1.5);
    for (let g = 0; g < 200; g++) { const q = g * 0.31 + f * 0.6; const r = (g / 200) * 16; p.dot(38 + cos(q) * r, 36 + sin(q) * r, z + 49, g % 5 ? R.water[4] : WHITE); }
    for (const [x, y] of [[24, 46], [54, 46], [52, 24]]) p.post(x, y, z, z + 32, WOOD[w], 2);
    sparks(p, 38, 38, 5, z, 18, 14, f, [WHITE, R.water[5]]);
  }),
  pool: kind("swimming pool", [3, 3], 40, (p, w, v, f, W, D, z) => {
    pool(p, w, v, 6, 6, W - 6, D - 10, z, f, v % 2 ? oval(W / 2, D / 2 - 2, W / 2 - 6, D / 2 - 7) : block(6, 6, W - 6, D - 10));
    folk(p, w, v, 18, 18, z - 9, f);
    folk(p, w, v + 1, 31, 25, z - 9, f, true);
    p.turn(24, 32, z, z + 2, () => 3.6, PIPE(w, v), 2.6, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
    for (const x of [8, 28]) { p.box(x, D - 8, z, x + 10, D - 4, z + 2, hue(w, v), 2); p.box(x, D - 8, z + 2, x + 3, D - 4, z + 5, hue(w, v), 3); }
    p.post(W - 8, D - 7, z, z + 20, WOOD[w], 2);
    for (let i = 0; i < 6; i++) p.turn(W - 8, D - 7, z + 17 + i, z + 18 + i, () => 9 * (1 - i / 6.5), hue(w, v), 2, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
  }),
  wave: kind("wave pool", [4, 3], 50, (p, w, v, f, W, D, z) => {
    p.box(2, 2, z, W - 2, 9, z + 14, w === 1 ? R.stone : WOOD[w], 2, (q, i) => (q !== "top" && i % 10 < 5 ? R.water[1] : 0));
    p.field(3, W - 3, 9, D - 3, (_x, y) => { const t = (y - 9) / (D - 12); return z + 1 + max(0, sin((y - f * 3.4) * 0.52)) * 6 * (1 - t); }, 7, (x, y, d) => {
      const t = (y - 9) / (D - 12);
      const s = sin((y - f * 3.4) * 0.52);
      return t > 0.86 + sin(x * 0.4) * 0.03 ? (d ? R.sand[1] : R.sand[3]) : s > 0.8 || t > 0.8 ? WHITE : s > 0.2 ? R.water[5] : s > -0.4 ? R.water[4] : R.water[3];
    });
    folk(p, w, v, 20, 24, z - 6, f);
    folk(p, w, v + 1, 44, 29, z - 7, f, true);
    board(p, ART.wave, INK, W / 2, 5, z + 16);
  }),
  river: kind("lazy river", [5, 4], 56, (p, w, v, f, W, D, z) => {
    const o = oval(W / 2, D / 2, W / 2 - 4, D / 2 - 4);
    const i = oval(W / 2, D / 2, W / 2 - 17, D / 2 - 17);
    pool(p, w, v, 3, 3, W - 3, D - 3, z, f, (x, y) => Math.min(o(x, y), -i(x, y)));
    p.field(18, W - 18, 18, D - 18, (x, y) => (i(x, y) < 1 ? NaN : z + 2 + Math.min(3, i(x, y) * 0.4)), 3, (x, y) => (hash(x >> 1, y >> 1, v) > 0.8 ? 1 : 0) ? (w === 3 ? WHITE : R.foliage[4]) : [R.foliage[3], R.tile[2], R.plaster[2], R.sand[3]][w - 1]);
    for (const [x, y] of [[34, 28], [48, 30], [40, 36]]) plant(p, w, x, y, v + x, z + 4, f);
    for (let q = 0; q < 5; q++) {
      const g = (q / 5) * PI * 2 + f * 0.09;
      const [x, y] = [W / 2 + cos(g) * (W / 2 - 11), D / 2 + sin(g) * (D / 2 - 11)];
      p.turn(x, y, z + 1, z + 4, () => 4, PIPE(w, q), 2.6, (_t, e) => (floor((e + 1) * 4) % 2 ? WHITE : 0));
      if (q % 2 === 0) folk(p, w, q + v, x, y, z - 6, f);
    }
  }),
  bucket: kind("splash bucket", [2, 2], 72, (p, w, v, f, W, D, z) => {
    pool(p, w, v, 3, 3, W - 3, D - 3, z, f, block(3, 3, W - 3, D - 3));
    for (const [x, y] of [[6, 6], [25, 6], [6, 25]]) p.post(x, y, z, z + 42, WOOD[w], 2);
    const c = PIPE(w, v);
    const tip = f === 2;
    p.turn(16 + (tip ? 3 : 0), 16, z + 40, z + 54, (t) => 6 + t * 3, c, 2.4, (t) => (abs(t - 0.5) < 0.08 ? WHITE : 0));
    p.turn(16 + (tip ? 3 : 0), 16, z + 54, z + 55, () => 7.6, [R.water[5], R.water[4]], 1);
    if (f >= 2) for (let i = 0; i < 90; i++) p.dot(24 + hash(i, f, 1) * 6 - 2, 20 + hash(i, f, 2) * 6 - 3, z + hash(i, f, 3) * 40, i % 3 ? R.water[5] : WHITE);
    p.post(26, 26, z, z + 42, WOOD[w], 2);
    p.box(4, 5, z + 42, 28, 7, z + 44, WOOD[w], 2);
  }),
  jets: kind("water jets", [2, 2], 48, (p, w, v, f, W, D, z) => {
    p.box(2, 2, z, W - 2, D - 2, z + 1, R.stone, 3, (_q, x, y) => ((x >> 2) + (y >> 2)) % 2 ? PIPE(w, v)[3] : R.plaster[2]);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [7 + (i % 3) * 9, 7 + floor(i / 3) * 9];
      const h = 10 + ((i * 5 + f * 7) % 21);
      for (let q = 0; q < h; q++) p.dot(x, y, z + 1 + q, q > h - 4 ? WHITE : R.water[q % 3 ? 5 : 4]);
      for (const e of [-1, 1]) for (let q = 1; q < 4; q++) p.dot(x + e * q * 0.6, y - e * q * 0.6, z + h - q * q * 0.6, WHITE);
    }
    folk(p, w, v + 2, 24, 26, z, f);
  }),
  shower: kind("mushroom shower", [2, 2], 56, (p, w, v, f, W, D, z) => {
    pool(p, w, v, 2, 2, W - 2, D - 2, z, f, oval(W / 2, D / 2, W / 2 - 2, D / 2 - 2));
    folk(p, w, v + 2, 11, 14, z - 2, f);
    p.turn(16, 16, z, z + 28, () => 2.4, R.plaster, 2.6);
    const c = PIPE(w, v);
    p.turn(16, 16, z + 26, z + 38, (t) => 12 * sqrt(max(0, 1 - t * t)) + 0.5, c, 2.6, (t, q) => (hypot(((q + 1) * 3) % 1 - 0.5, ((t * 3) % 1) - 0.5) < 0.28 ? WHITE : 0));
    for (let i = 0; i < 26; i++) { const g = (i / 26) * PI * 2; for (let q = (i + f) % 3; q < 26; q += 3) p.dot(16 + cos(g) * 12, 16 + sin(g) * 12, z + 26 - q, q % 2 ? WHITE : R.water[5]); }
  }),
  sunbeds: kind("sunbeds", [2, 1], 38, (p, w, v, f) => {
    for (const x of [2, 19]) {
      p.box(x, 4, 0, x + 11, 10, 3, WOOD[w], 3);
      p.box(x, 4, 3, x + 11, 10, 4, hue(w, v + (x > 9 ? 1 : 0)), 3, (_q, i) => (i % 4 < 2 ? WHITE : 0));
      p.box(x, 4, 4, x + 3, 10, 8, hue(w, v + (x > 9 ? 1 : 0)), 2);
    }
    p.post(16, 8, 0, 24, WOOD[w], 2);
    for (let i = 0; i < 7; i++) p.turn(16, 8, 20 + i, 21 + i, () => 11 * (1 - i / 7.5), hue(w, v), 2.2, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
  }, true),
  guard: kind("lifeguard chair", [1, 1], 48, (p, w, v, f) => {
    for (const [x, y] of [[-6, -5], [5, -5], [-6, 5], [5, 5]]) p.line([x, y, 0], [x * 0.6, y * 0.6, 20], WOOD[w][2]);
    p.box(-4, -4, 19, 4, 4, 21, R.lacquer, 2);
    p.box(-4, -4, 21, -2, 4, 29, R.lacquer, 2);
    folk(p, w, v, 1, 0, 16, f);
    p.post(-4, 4, 20, 40, WOOD[w], 2);
    p.cloth(4, -4, 6, 34, 40, (u, q) => (abs(u - 5) < 1 || q === 3 ? WHITE : R.lacquer[2]));
  }),
  snack: kind("poolside snack bar", [2, 2], 60, (p, w, v, f, W, D, z) => {
    p.box(5, 5, z, W - 5, D - 9, z + 10, WOOD[w], 2, (q, i) => (q !== "top" && i % 4 === 0 ? hue(w, v)[2] : 0));
    for (const [x, y] of [[5, 5], [W - 7, 5]]) p.post(x, y, z, z + 24, WOOD[w], 2);
    folk(p, w, v + 1, 14, 12, z + 3, f);
    for (let i = 0; i < 4; i++) p.turn(9 + i * 5, D - 11, z + 10, z + 14, () => 1.4, [R.lamp, R.sakura, R.water, R.foliage][i], 3);
    for (const [x, y] of [[5, D - 10], [W - 7, D - 10]]) p.post(x, y, z, z + 22, WOOD[w], 2);
    p.hip(W / 2, D / 2 - 2, 15, 13, z + 22, 11, "straw");
    board(p, ["..wwww..", ".wpppPw.", ".pppPPp.", "..tttt..", "...tt...", "...tt..."], INK, W / 2, D / 2, z + 27);
    for (const x of [8, 22]) p.turn(x, D - 5, z, z + 5, () => 2, hue(w, v), 2.4);
  }),
  rings: kind("swim ring rental", [2, 1], 46, (p, w, v) => {
    canopy(p, w, v, 1, 0, 31, 13, 0, 32);
    p.box(3, 3, 0, 29, 11, 8, WOOD[w], 2);
    for (let i = 0; i < 3; i++) for (let q = 0; q < 3 - (i % 2); q++) p.turn(7 + i * 9, 7, 8 + q * 3, 11 + q * 3, () => 3.8, PIPE(w, i + q + v), 2.6, (_t, e) => (floor((e + 1) * 4) % 2 ? WHITE : 0));
  }, true),
});

// Ranch

const HAY = R.crop;
const bale = (p: Pen, x: number, y: number, z: number) => p.box(x, y, z, x + 8, y + 6, z + 5, HAY, 2, (q, i, j) => (q !== "top" && i % 4 === 0 ? HAY[1] : hash(i, j, 3) > 0.8 ? HAY[4] ?? HAY[3] : 0));
const pasture = (i: number): Draw => (p, w, v, f, W, D, z) => {
  p.field(3, W - 3, 3, D - 3, () => z + 1, 1, (x, y) => (hash(x >> 1, y >> 1, v) > 0.85 ? 1 : 0) ? [R.crop[3], MANA, WHITE, R.foliage[4]][w - 1] : [R.grass[3], R.foliage[2], R.water[5], R.foliage[2]][w - 1]);
  backRails(p, w, v + 1, W, D, z, 9);
  if (i === 0) bale(p, 8, 7, z);
  else plant(p, w, 12, 12, v + i, z, f);
  p.box(W - 20, 6, z, W - 6, 11, z + 4, WOOD[w], 2, (q) => (q === "top" ? (i ? R.water[4] : HAY[3]) : 0));
  for (let q = 0; q < 3; q++) see(p, HERD[w][i], v + q, [16, 32, 24][q], [24, 22, 36][q], z + 1, f + q, q % 2 === 0);
  nearRails(p, w, v + 1, W, D, z, 9);
};
export const ranchOf = (_w: World): Family => ({
  barn: kind("great barn", [4, 3], 84, (p, w, v, f, W, D, z) => {
    house(p, w, v, 6, 5, W - 16, D - 12, z, 21, f, "bhhb", 18);
    p.turn(W - 9, 12, z, z + 30, () => 5.6, WOOD[w], 2.6, (t) => (floor(t * 30) % 6 === 0 ? hue(w, v)[1] : 0));
    p.turn(W - 9, 12, z + 30, z + 37, (t) => 6 * sqrt(max(0, 1 - t * t)), hue(w, v), 2.4);
    for (const [x, y, q] of [[8, D - 9, 0], [17, D - 9, 0], [12, D - 8, 5]]) bale(p, x, y, z + q);
    see(p, HERD[w][0], v, W - 18, D - 7, z, f);
  }),
  stable: kind("riding stable", [4, 3], 66, (p, w, v, f, W, D, z) => {
    house(p, w, v + 2, 5, 5, W - 6, 23, z, 16, f, "hbhbh", 10);
    see(p, HERD[w][2], v, 16, 26, z, f);
    see(p, HERD[w][2], v + 1, 42, 26, z, f, true);
    rail(p, w, v, "x", D - 5, 3, W - 20, z, 9);
    folk(p, w, v + 1, W - 12, D - 8, z, f);
    bale(p, 6, D - 13, z);
  }),
  silo: kind("feed silo", [2, 2], 86, (p, w, v, f, W, D, z) => {
    for (const [x, y, h] of [[11, 11, 46], [21, 21, 38]]) {
      p.turn(x, y, z, z + h, () => 7, w === 1 ? R.wood : WOOD[w], 2.6, (t) => (floor(t * h) % 7 === 0 ? hue(w, v)[2] : 0));
      p.turn(x, y, z + h, z + h + 9, (t) => 8 * (1 - t) ** (w === 1 ? 1 : 0.5) + 0.4, hue(w, v), 2.4);
      light(p, w, x, y, z + h + 9, v);
    }
    p.box(4, D - 8, z, 12, D - 4, z + 5, HAY, 2);
  }),
  coop: kind("coop", [2, 2], 56, (p, w, v, f, W, D, z) => {
    for (const [x, y] of [[6, 6], [20, 6], [6, 17], [20, 17]]) p.box(x, y, z, x + 2, y + 2, z + 6, WOOD[w], 1);
    house(p, w, v, 5, 5, 23, 19, z + 6, 10, f, "gd", 8);
    p.field(8, 13, 19, 28, (_x, y) => z + 6 - (y - 19) * 0.7, 1, (_x, y) => (y % 3 ? R.wood[2] : R.wood[0]));
    const s = w === 1 ? who("chicken", a.chicken, 2) : SMALL[w][1];
    see(p, s, v, 22, 26, z, f);
    see(p, s, v + 1, 28, 18, z, f + 1, true);
    for (let i = 0; i < 3; i++) orb(p, 5 + i * 2.4, 28, z, 1.4, [R.sand[3], WHITE], 1);
  }),
  dairy: kind("dairy pasture", [3, 3], 46, pasture(0)),
  wool: kind("wool pasture", [3, 3], 46, pasture(1)),
  paddock: kind("riding paddock", [3, 3], 46, pasture(2)),
  hay: kind("hay stack", [2, 1], 36, (p, w, v) => {
    for (const [x, z] of [[1, 0], [10, 0], [19, 0], [6, 5], [15, 5], [10, 10]]) bale(p, x + (v % 2), 4, z);
    if (w > 1) light(p, w, 27, 11, 1, v);
    p.line([28, 9, 0], [24, 6, 20], R.wood[2]);
    for (const e of [-1, 0, 1]) p.line([24, 6 + e, 18], [23, 6 + e, 23], R.stone[3]);
  }, true),
  trough: kind("drinking trough", [2, 1], 34, (p, w, v, f) => {
    p.box(2, 4, 0, 30, 12, 7, WOOD[w], 2, (q, i, j) => (q === "top" && i > 3 && i < 28 && j > 5 && j < 10 ? ((i + f * 3) % 9 < 2 ? WHITE : R.water[4]) : 0));
    p.post(5, 2, 0, 18, WOOD[w], 2);
    p.box(5, 3, 15, 7, 8, 17, hue(w, v), 2);
    for (let q = 8; q < 15; q++) p.dot(6, 8, q, (q + f) % 3 ? R.water[5] : WHITE);
  }, true),
  milk: kind("milk house", [2, 2], 62, (p, w, v, f, W, D, z) => {
    house(p, w, v + 3, 5, 5, 26, 20, z, 13, f, "wd", 9);
    for (const x of [6, 12, 25]) { p.turn(x, D - 7, z, z + 7, (t) => (t > 0.7 ? 1.6 : 2.4), R.stone, 3); p.turn(x, D - 7, z + 7, z + 8, () => 2, R.stone, 2); }
    board(p, ART.milk, INK, 20, 20, z + 11);
  }),
  shear: kind("shearing shed", [2, 2], 56, (p, w, v, f, W, D, z) => {
    for (const x of [4, W - 6]) p.post(x, 4, z, z + 20, WOOD[w], 2);
    for (const [x, y, r] of [[9, 8, 4.6], [16, 7, 5], [23, 8, 4.4], [13, 9, 4]]) orb(p, x, y, z, r, w === 1 ? R.plaster : [hue(w, v)[2], hue(w, v)[3], WHITE], 2.4);
    see(p, HERD[w][1], v, 20, 18, z, f);
    folk(p, w, v + 1, 12, 23, z, f, true);
    for (const x of [4, W - 6]) p.post(x, D - 6, z, z + 18, WOOD[w], 2);
    p.gable(1, W - 1, 1, D - 4, z + 18, 9, w === 1 ? "straw" : w === 2 ? "moss" : w === 3 ? "copper" : "slate");
  }),
  pump: kind("pasture pump", [1, 1], 62, (p, w, v, f) => {
    for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) p.line([x, y, 0], [x * 0.2, y * 0.2, 36], WOOD[w][2]);
    for (const q of [10, 20]) { const e = 6 * (1 - q / 45); p.line([-e, e, q], [e, e, q], WOOD[w][1]); p.line([e, -e, q], [e, e, q], WOOD[w][1]); }
    p.turn(0, 0, 0, 5, () => 4, WOOD[w], 2);
    p.turn(0, 0, 5, 6, () => 3, [R.water[5]], 0);
    for (let i = 0; i < 8; i++) { const g = (i / 8) * PI * 2 + f * 0.2; for (let q = 2; q < 12; q++) for (const e of [0, 0.12]) p.dot(cos(g + e) * q, 3, 40 + sin(g + e) * q, q > 9 ? hue(w, v)[2] : WHITE); }
    orb(p, 0, 3, 38.5, 1.6, GILT, 2);
  }),
  feed: kind("feed shop", [2, 2], 64, (p, w, v, f, W, D, z) => {
    house(p, w, v + 1, 5, 5, 26, 19, z, 13, f, "od", 9);
    for (let i = 0; i < 4; i++) p.turn(6 + i * 5, D - 7, z, z + 6, (t) => 2.6 - abs(t - 0.4) * 1.4, i % 2 ? R.sand : HAY, 2.4);
    board(p, ART.wheat, INK, 20, 20, z + 12);
  }),
  gate: kind("ranch gate", [3, 1], 52, (p, w, v, f, W) => {
    for (const x of [3, W - 6]) { p.box(x, 6, 0, x + 3, 9, 32, WOOD[w], 2); light(p, w, x + 1, 10, 20, v); }
    p.box(0, 6, 30, W, 9, 33, WOOD[w], 2);
    placard(p, w, ART.wheat, W / 2, 6, 33, 18, 12);
  }, true),
});

// The shore

const DECKS: Record<World, Ramp> = { 1: R.wood, 2: R.bark, 3: R.plaster, 4: R.stone };
export const deck = (p: Pen, w: World, x0: number, y0: number, x1: number, y1: number, z = 6) => {
  for (let x = x0 + 1; x < x1; x += 14) for (const y of [y0 + 1, y1 - 2]) p.post(x, y, 0, z, R.bark, 1);
  p.box(x0, y0, z - 2, x1, y1, z, DECKS[w], 2, (q, i) => (q === "top" && i % 4 === 0 ? DECKS[w][1] : 0));
};
export const rod = (p: Pen, x: number, y: number, z: number, f: number) => {
  p.line([x, y, z], [x + 2, y + 12, z + 13], R.wood[3]);
  p.line([x + 2, y + 12, z + 13], [x + 2, y + 15, 1 + (f % 2)], WHITE);
  p.dot(x + 2, y + 15, 1 + (f % 2), R.lacquer[2]);
};
export const boat = (p: Pen, x0: number, x1: number, y: number, wide: number, z: number, high: number, c: Ramp) => {
  const [mid, r] = [(x0 + x1) / 2, (x1 - x0) / 2];
  p.cast(x0 + 3, y - wide * 0.7, z, x1 - 3, y + wide * 0.7, z + high);
  p.field(x0, x1, round(y - wide), round(y + wide), (x, b) => {
    const e = (x + 0.5 - mid) / r;
    const q = wide * sqrt(max(0, 1 - abs(e) ** 2.6));
    return abs(b + 0.5 - y) > q ? NaN : z + high + abs(e) ** 3 * 4 - (abs(b + 0.5 - y) < q - 1.5 && abs(e) < 0.86 ? 3 : 0);
  }, high, (x, b, d) => (d > high - 2 ? c[0] : d ? (d === 2 ? c[4] ?? WHITE : c[1]) : (x + 60) % 5 === 0 ? R.wood[1] : R.wood[3]));
};
export const fishOf = (_w: World): Family => ({
  pier: kind("fishing pier", [3, 1], 34, (p, w, v, f, W) => {
    deck(p, w, 0, 2, W, 14);
    for (const x of [2, 24, W - 4]) p.post(x, 3, 6, 15, WOOD[w], 2);
    p.box(2, 3, 14, W - 2, 4, 15, WOOD[w], 2);
    folk(p, w, v + 1, 30, 9, 6, f, true);
    rod(p, 32, 9, 13, f);
    p.turn(12, 9, 6, 11, () => 2.4, hue(w, v), 2.4);
    light(p, w, W - 3, 4, 16, v);
  }, true),
  deck: kind("angler's deck", [3, 2], 42, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, D - 6);
    canopy(p, w, v, 3, 2, 22, 14, 6, 24);
    p.box(6, 5, 6, 18, 9, 9, WOOD[w], 2);
    for (const x of [27, 40]) { folk(p, w, x, x, 16, 6, f + x, true); rod(p, x + 2, 16, 13, f + x); }
    for (const x of [10, 15]) p.turn(x, 20, 6, 10, () => 2.2, R.stone, 3, (t) => (t > 0.7 ? R.water[4] : 0));
  }, true),
  boat: kind("fishing boat", [2, 1], 48, (p, w, v, f) => {
    const z = f === 1 || f === 2 ? 1 : 0;
    boat(p, 0, 32, 8, 7, z, 5, hue(w, v));
    p.box(5, 4, z + 4, 13, 12, z + 12, WOOD[w], 3, (q, i) => (q !== "top" && i % 5 > 1 ? PAPER_LIT[1] : 0));
    p.box(4, 3, z + 12, 14, 13, z + 14, hue(w, v), 2);
    p.post(17, 8, z + 4, z + 34, WOOD[w], 2);
    p.line([17, 8, z + 32], [30, 8, z + 14], R.stone[4]);
    p.cloth(8, 18, 28, z + 12, z + 30, (u, q) => (q < 18 - u * 1.8 && (u + q) % 3 ? (w === 1 ? R.stone[4] : hue(w, v)[3]) : 0));
    light(p, w, 30, 8, z + 9, v);
  }, true),
  boathouse: kind("boathouse", [3, 3], 70, (p, w, v, f, W, D) => {
    deck(p, w, 0, 0, W, 30);
    house(p, w, v, 4, 4, W - 6, 26, 6, 15, f, "hhd", 11);
    boat(p, 4, 30, 38, 6, f % 2, 5, hue(w, v));
    deck(p, w, 36, 28, 46, D - 2);
    light(p, w, 44, D - 5, 14, v);
    p.post(44, D - 5, 6, 14, WOOD[w], 2);
  }, true),
  bait: kind("bait shop", [2, 2], 62, (p, w, v, f, W, D, z) => {
    house(p, w, v + 2, 5, 5, 26, 19, z, 13, f, "ow", 9);
    board(p, ART.hook, INK, 12, 20, z + 12);
    for (let i = 0; i < 4; i++) p.line([22 + i * 2, D - 6, z], [23 + i * 2, D - 11, z + 20], [R.lacquer, R.wood, R.water, R.foliage][i][2]);
    p.turn(8, D - 6, z, z + 5, () => 2.8, R.water, 2.6);
  }),
  market: kind("fish market", [4, 3], 70, (p, w, v, f, W, D, z) => {
    house(p, w, v, 5, 4, W - 6, 19, z, 15, f, "ooooo", 10);
    board(p, ART.fish, INK, 24, 18, z + 15);
    for (const [x, y] of [[4, 24], [24, 27], [44, 24]]) {
      p.box(x, y, z, x + 15, y + 9, z + 6, WOOD[w], 2);
      p.box(x + 1, y + 1, z + 6, x + 14, y + 8, z + 7, R.plaster, 3);
      for (let i = 0; i < 5; i++) p.box(x + 2 + i * 2.4, y + 2, z + 7, x + 4 + i * 2.4, y + 7, z + 8, [R.water, R.lacquer, R.stone][(i + x) % 3], 3);
    }
    canopy(p, w, v, 23, 25, 41, 38, z, 24);
    folk(p, w, v, 14, 41, z, f, true);
    folk(p, w, v + 1, 52, 40, z, f);
  }),
  smoke: kind("smokehouse", [2, 2], 72, (p, w, v, f, W, D, z) => {
    house(p, w, v + 1, 5, 5, 21, 20, z, 14, f, "hb", 9);
    smoke(p, 13, 12, z + 26, f);
    for (const x of [24, 24]) p.post(x, 6, z, z + 16, WOOD[w], 2);
    p.post(24, D - 6, z, z + 16, WOOD[w], 2);
    p.box(24, 6, z + 15, 25, D - 5, z + 16, WOOD[w], 2);
    for (let i = 0; i < 5; i++) for (let q = 0; q < 6; q++) p.dot(24.5, 9 + i * 4, z + 14 - q, q === 0 ? R.bark[0] : q > 4 ? R.lamp[1] : R.lamp[0]);
  }),
  nets: kind("drying nets", [2, 1], 36, (p, w, v) => {
    for (const x of [1, 16, 30]) p.post(x, 6, 0, 24, WOOD[w], 2);
    p.cloth(7, 2, 30, 4, 23, (u, q) => (q > 15 - abs((u % 15) - 7) * 0.6 + 4 ? 0 : (u + q) % 4 === 0 || (u - q + 40) % 4 === 0 ? [R.water[3], R.foliage[2], R.lacquer[3]][v % 3] : 0));
    for (const x of [6, 14, 23]) orb(p, x, 11, 0, 2, x % 2 ? GILT : R.lacquer, 2.4);
  }, true),
  crates: kind("crates of fish", [1, 1], 26, (p, w, v) => {
    for (const [x, y, z] of [[-7, -6, 0], [0, -6, 0], [-4, 0, 0], [-4, -6, 6]]) {
      p.box(x, y, z, x + 7, y + 6, z + 5, WOOD[w], 2, (q, i) => (q !== "top" && (i + 40) % 3 === 0 ? WOOD[w][1] : 0));
      for (let i = 0; i < 3; i++) p.box(x + 1 + i * 2, y + 1, z + 5, x + 2 + i * 2, y + 5, z + 6, [R.water, R.lacquer, R.stone][(i + v) % 3], 3);
    }
  }),
  crane: kind("harbour crane", [2, 2], 78, (p, w, v, f, W, _D, z) => {
    p.box(6, 6, z, 22, 22, z + 10, WOOD[w], 2, (q, i, j) => (q !== "top" && (i + j) % 8 < 2 ? hue(w, v)[2] : 0));
    p.box(12, 12, z + 10, 16, 16, z + 46, WOOD[w], 2);
    p.line([14, 14, z + 46], [30, 26, z + 56], hue(w, v)[2]); p.line([14, 14, z + 43], [30, 26, z + 53], hue(w, v)[1]); p.line([14, 14, z + 30], [22, 20, z + 48], WOOD[w][1]);
    const h = [24, 20, 16, 20][f];
    p.line([30, 26, z + 54], [30, 26, z + h + 8], R.bark[0]);
    p.box(26, 22, z + h, 34, 30, z + h + 8, R.wood, 2, (q, i) => (q !== "top" && i % 4 === 0 ? R.wood[0] : 0));
  }),
  lighthouse: kind("lighthouse", [2, 2], 104, (p, w, v, f, W, D, z) => {
    if (w < 3) for (const [x, y, r] of [[8, 22, 5], [24, 22, 5], [22, 9, 5]]) orb(p, x, y, 0, r, R.stone, 2.2);
    const c = hue(w, v);
    p.turn(W / 2, D / 2, z, z + 60, (t) => 9 - t * 3.4, R.plaster, 2.8, (t, q) => (floor(t * 60) % 20 < 10 ? c[q > 0.4 ? 1 : 2] : abs((t * 60) % 20 - 15) < 2 && abs(q) < 0.16 ? PAPER_LIT[2] : 0));
    p.turn(W / 2, D / 2, z + 60, z + 62, () => 8, WOOD[w], 2);
    p.turn(W / 2, D / 2, z + 62, z + 71, () => 4.4, [GOLD, WHITE], 1, (_t, q) => (abs(((q + 1) * 3) % 1 - 0.5) > 0.42 ? R.bark[0] : 0));
    p.turn(W / 2, D / 2, z + 71, z + 78, (t) => 6 * (1 - t) + 0.4, c, 2.2);
    const side = f < 2 ? 1 : -1;
    for (let i = 6; i < 26; i++) for (let e = -i * 0.2; e < i * 0.2; e++) if ((i + round(e) + 40) % 2) p.dot(W / 2 + i * 0.5 * side, D / 2 - i * 0.5 * side, z + 66 + e, R.lamp[2]);
  }, true),
  raft: kind("salvage raft", [2, 2], 48, (p, w, v, f) => {
    const b = f === 1 || f === 2 ? 1 : 0;
    p.box(2, 3, b, 30, 29, b + 4, R.wood, 2, (q, i) => (i % 5 === 0 ? R.wood[0] : q === "top" && i % 5 === 1 ? R.wood[3] : 0));
    for (const [x, y] of [[4, 5], [27, 5], [4, 26]]) p.turn(x, y, b + 4, b + 9, () => 2.4, hue(w, v), 2.4);
    for (const [x, y] of [[9, 9], [21, 9]]) p.line([x, y, b + 4], [15, 12, b + 30], WOOD[w][2]);
    p.line([15, 12, b + 30], [24, 24, b + 26], WOOD[w][2]);
    p.line([24, 24, b + 26], [24, 24, b + 13], R.bark[0]);
    p.box(20, 20, b + 6, 28, 27, b + 13, GILT, 2, (q, i, j) => (q !== "top" && (i % 7 === 0 || j === b + 10) ? R.wood[0] : 0));
    folk(p, w, v + 1, 11, 22, b + 4, f);
    if (w === 4) bubbles(p, 6, 28, b, 20, 6, f);
  }, true),
});
export { folk, placard, see, type Draw, kind, chute };
