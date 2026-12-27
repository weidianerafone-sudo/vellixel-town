import type { Sprite } from "../canvas";
import { figure, lay, rows, type Rows } from "../figure";
import { FIRE, PAPER_LIT, R } from "../palette";
import { BASALT, bubbles, CORAL, crown, dome, drum, type Deep, GLASS, INK, MAIN, PEARL, SPARK, STEEL, TRIM } from "./depths";
import { orb, sparks } from "./glade";
import { GILT, WHITE } from "./heavens";
import { draw, type Ramp } from "./homes";
import { GOLD, MANA, ROSE } from "./moon";
import { ARMOUR, BOB, BUN, GOWN, HAKAMA, LEGS, TOPKNOT } from "./people";
import { beast, float, HOOD, SHORT_LEGS, STAFF, TAIL } from "./plenty";
import { BAG, BOW, BRIM, CAN, CAP, CIRCLET, CAPE, CROOK, DRUM, folk, HARP, HORN, HORNS, LAMP, LANCE, pick, PUFFS, REEL, RIBBONS, ROD, SCROLL, TRAY } from "./skyfolk";

/** Who lives on the floor of the sea, what carries them, and the animals of the deep. */

type Make = (variant: number, mirror: boolean) => Sprite;
const { sin, cos, PI, hypot, abs, sqrt, max, floor, round } = Math;

const HELMET = rows(`
  ...ggggg...
  ..ggggggg..
  .gzzzgggggg
  gzwzzzggggg
  gzzzzzggggg
  gzzzzzggggg
  .gzzzgggggg
  ..gggggggg.
  .ggggggggg.
`);
const BUBBLE = rows(`
  ...wzzzz...
  ..wz....zz.
  .w........z
  .z........z
  .z........z
  .z........z
  .z.......zz
  ..z.....zz.
  .ggggggggg.
`);
const SAILOR = rows(`
  ...wwwww..
  ..wwwwwww.
  .jjjjjjjj.
  ..hhhhhhhjj
  .......hh.j
  ......hhh.
`);
const FINS = rows(`
  ....z.z.z.
  ...zzzzzz.
  ..hhhhhhzz
  .hhhhhhhhz
  h....hhhhz
  ......hhz.
  ......hh..
`);
const TRIDENT = rows(`
  v.v.v
  v.v.v
  vvvvv
  ..n..
  ${"..n..\n  ".repeat(20)}..n..
`);
const NET = rows(`
  .nnn....
  nz.zn...
  n.z.n...
  nz.zn...
  .nnn....
  ...n....
  ....n...
  .....n..
  ......n.
  .......n
`);
const WRENCH = rows(`
  v.v...
  vvv...
  .vv...
  ..vv..
  ...vv.
  ....vv
`);
const PEARLS = rows(`
  .wwww.
  wzwwww
  wwwwww
  .wwww.
  nnnnnn
`);

const SEA: [number, number][] = [[1, 2], [3, 2], [0, 2]];
const brass = { g: [R.lamp, 1] as const, z: [R.water, 4] as const };
export const SEAFOLK = {
  diver: ["Diver", folk("diver", { legs: LEGS, hair: [HELMET, -1, -1], dress: [[2, 1], [5, 2], [0, 1]], low: R.wood, inks: brass })],
  bubblehead: ["Bubble walker", folk("bubblehead", { legs: LEGS, hair: [BUBBLE, -1, -1], dress: SEA, low: R.tile, inks: { z: [R.water, 5], g: [R.stone, 3] } })],
  captain: ["Submarine captain", folk("captain", { legs: LEGS, hair: [CAP, 0, 0], front: [SCROLL, -4, -8], dress: [[1, 1], [4, 1], [5, 3]], low: R.tile, inks: { k: [R.water, 1], z: R.stone[1] } })],
  sailor: ["Submarine sailor", folk("sailor", { legs: LEGS, hair: [SAILOR, 0, 0], dress: [[5, 4], [1, 3], [0, 3]], low: R.water, inks: { j: [R.water, 1], w: [R.plaster, 3] } })],
  pearldiver: ["Pearl diver", folk("pearldiver", { legs: LEGS, hair: [BUN, 0, 0], front: [PEARLS, -4, -8], dress: [[5, 4], [0, 3], [1, 3]], low: R.plaster, inks: { z: ROSE, w: [R.plaster, 3] } })],
  kelpfarmer: ["Kelp farmer", folk("kelpfarmer", { legs: LEGS, hair: [BRIM, -1, 0], front: [CROOK, -4, -15], dress: [[3, 2], [2, 2], [1, 2]], low: R.wood, inks: { y: [R.crop, 3], r: [R.lacquer, 2] } })],
  reefgardener: ["Coral gardener", folk("reefgardener", { legs: LEGS, hair: [FINS, 0, -1], front: [CAN, -7, -8], low: R.water, inks: { z: [R.lacquer, 3], j: [R.lamp, 1] } })],
  engineer: ["Pressure engineer", folk("engineer", { legs: LEGS, hair: [CAP, 0, 0], front: [WRENCH, -4, -8], dress: [[2, 1], [5, 2], [1, 2]], low: R.stone, inks: { k: [R.lamp, 1], v: [R.stone, 3] } })],
  welder: ["Hull welder", folk("welder", { legs: HAKAMA, hair: [HELMET, -1, -1], front: [LAMP, -5, -9], dress: [[0, 1], [2, 1], [4, 1]], low: R.bark, inks: { g: [R.stone, 2], z: FIRE[1], y: WHITE } })],
  bubbleseller: ["Bubble seller", folk("bubbleseller", { legs: LEGS, hair: [BOB, 0, 0], front: [TRAY, -6, -9], low: R.wood, inks: { w: [R.water, 5] } })],
  tidepriest: ["Tide priest", folk("tidepriest", { legs: GOWN, hair: [HOOD, -1, 0], front: [STAFF, -5, -14], dress: [[1, 1], [4, 2], [3, 1]], inks: { z: MANA, w: [R.water, 4], b: [R.lamp, 1], r: MANA } })],
  coraldancer: ["Coral dancer", folk("coraldancer", { legs: GOWN, hair: [FINS, 0, -1], back: [RIBBONS, -7, -13], dress: [[0, 3], [2, 3], [1, 4]], inks: { z: [R.lacquer, 3], y: [R.water, 4] } })],
  trenchguard: ["Trench guard", folk("trenchguard", { legs: HAKAMA, torso: ARMOUR, hair: [HORNS, 0, 0], front: [TRIDENT, -4, -19], dress: [[4, 2], [1, 1], [0, 1]], low: R.tile, inks: { v: [R.lamp, 1], y: MANA, h: [R.tile, 1] } })],
  seaking: ["King of the sea", folk("seaking", { legs: HAKAMA, hair: [CIRCLET, 0, -1], back: [CAPE, 2, -8], front: [TRIDENT, -5, -19], dress: [[1, 1], [3, 1], [4, 1]], low: R.tile, inks: { q: [R.foliage, 1], v: [R.lamp, 1], r: MANA, h: [R.plaster, 2] } })],
  seaqueen: ["Queen of the sea", folk("seaqueen", { legs: GOWN, hair: [CIRCLET, 0, -1], back: [CAPE, 2, -8], front: [STAFF, -5, -14], dress: [[1, 4], [0, 3], [2, 3]], inks: { q: [R.water, 2], z: MANA, b: [R.stone, 3], r: ROSE } })],
  jellykeeper: ["Jellyfish keeper", folk("jellykeeper", { legs: GOWN, hair: [BOB, 0, 0], front: [NET, -7, -13], dress: [[4, 2], [4, 3], [1, 2]], inks: { z: MANA } })],
  lamplighter: ["Lamplighter", folk("lamplighter", { legs: LEGS, hair: [HOOD, -1, 0], front: [LAMP, -5, -9], dress: [[4, 1], [5, 1], [1, 1]], low: R.tile, inks: { w: [R.tile, 1], z: PAPER_LIT[2] } })],
  mapmaker: ["Mapmaker of the deep", folk("mapmaker", { legs: GOWN, hair: [TOPKNOT, 0, 0], front: [SCROLL, -4, -8], dress: [[3, 1], [1, 2], [2, 1]], inks: { z: R.lacquer[2] } })],
  shellharpist: ["Shell harpist", folk("shellharpist", { legs: TAIL, hair: [BUN, 0, 0], front: [HARP, -5, -10], dress: [[0, 3], [1, 4], [2, 3]], inks: { g: [R.sand, 3], z: [R.foliage, 3], y: [R.foliage, 4] } })],
  finchild: ["Child with fins", folk("finchild", { legs: LEGS, hair: [PUFFS, -1, -1], front: [DRUM, -2, -7], low: R.foliage, inks: { w: [R.water, 4], z: ROSE, r: [R.lacquer, 2] } })],
  merman: ["Merman", folk("merman", { legs: TAIL, torso: ARMOUR, hair: [FINS, 0, -1], front: [LANCE, -3, -20], dress: [[1, 2], [3, 2], [4, 2]], inks: { v: [R.water, 5], z: [R.water, 3], y: [R.water, 4] } })],
  seahunter: ["Reef archer", folk("seahunter", { legs: LEGS, hair: [FINS, 0, -1], front: [BOW, -3, -11], dress: [[3, 1], [0, 1], [1, 1]], low: R.sand, inks: { z: [R.foliage, 4] } })],
  sealsinger: ["Conch blower", folk("sealsinger", { legs: GOWN, hair: [BUN, 0, 0], front: [HORN, -7, -11], dress: [[2, 3], [1, 4], [0, 3]], inks: { g: [R.sand, 4] } })],
  silkweaver: ["Sea silk weaver", folk("silkweaver", { legs: GOWN, hair: [BOB, 0, 0], back: [BAG, 1, -7], front: [REEL, -3, -6], dress: [[3, 3], [1, 3], [4, 3]], inks: { z: MANA, y: WHITE, j: [R.wood, 2] } })],
} as const satisfies Record<string, readonly [string, Make]>;

// What carries them

const PAINT: Ramp[] = [GILT, R.lacquer, R.water, R.foliage];
/** Submarines, bells and capsules. A propeller at the back, a lamp in front. */
export const sub = (key: string, kind: "bell" | "bus" | "rov" | "dart" | "cargo" | "lab"): Make => (v, mirror) =>
  draw(`people.${key}`, [1, 1], 56, mirror, [[20, 0, 14, 30]], (p, f) => {
    const b = 6 + [0, 1, 1, 0][f % 4];
    const c = PAINT[v % 4];
    const hull = (x0: number, x1: number, wide: number, high: number, z: number, paint?: (x: number, t: number) => number, blunt = 3) => {
      const [m, r] = [(x0 + x1) / 2, (x1 - x0) / 2];
      const at = (x: number) => (1 - abs((x + 0.5 - m) / r) ** blunt) ** (1 / blunt);
      p.field(x0, x1, -Math.ceil(wide), Math.ceil(wide), (x, y) => {
        const w = wide * at(x);
        return abs(y + 0.5) > w ? NaN : z + high * 0.5 + sqrt(max(0, 1 - ((y + 0.5) / w) ** 2)) * high * 0.5 * at(x);
      }, Math.ceil(high * 0.62), (x, y, d) => {
        const t = (y + 0.5) / (wide * at(x));
        return paint?.(x, t - d * 0.02) || (d > high * 0.42 ? c[0] : d > high * 0.26 ? c[1] : t > 0.45 ? c[2] : t < -0.4 ? c[2] : c[3]);
      });
      p.cast(x0 + 2, -wide * 0.7, z, x1 - 2, wide * 0.7, z + high);
    };
    const screw = (x: number, z: number, r: number) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + f * 0.8; for (let q = 0; q < r; q++) p.dot(x, cos(a) * q, z + sin(a) * q, q > r - 2 ? WHITE : R.stone[3]); } };
    if (kind === "bell") {
      // Bathysphere under its float.
      p.turn(0, 0, b, b + 18, (t) => 9 * sqrt(max(0.05, 1 - (t * 2 - 1) ** 2)), c, 2.3, (t, q) => { const e = hypot(q - 0.05, (t - 0.55) * 1.5); return e < 0.34 ? (e < 0.24 ? (q < 0 && t > 0.6 ? WHITE : PAPER_LIT[2]) : R.stone[4]) : abs(t - 0.5) < 0.03 ? c[0] : 0; });
      for (const x of [-6, 6]) p.turn(x, 3, b - 4, b + 2, () => 1.6, STEEL, 2);
      p.turn(0, 0, b + 18, b + 23, () => 3, STEEL, 2.4);
      p.field(-10, 11, -5, 5, (x, y) => { const e = hypot(x / 10.4, y / 5); return e > 1 ? NaN : b + 26 + sqrt(1 - e * e) * 4; }, 5, (_x, _y, d) => (d ? R.lacquer[1] : R.lacquer[2]));
    } else if (kind === "rov") {
      p.box(-9, -6, b, 8, 6, b + 3, STEEL, 2);
      p.box(-10, -7, b + 9, 9, 7, b + 16, c, 2, (q, a, z) => (q !== "top" && z === b + 13 ? WHITE : a % 9 === 0 && q === "top" ? c[1] : 0));
      for (const [x, y] of [[-8, 5], [7, 5], [7, -5]]) p.post(x, y, b + 3, b + 9, STEEL, 2);
      p.line([9, 4, b + 4], [17, 5, b + 2], R.stone[3]); p.line([17, 5, b + 2], [20, 5, b + 6], R.stone[4]);
      orb(p, 9, 2, b + 4, 2.6, [GOLD, GOLD, WHITE], 1);
      p.line([-6, 0, b + 16], [-14, -4, b + 34], GOLD);
    } else if (kind === "dart") {
      hull(-24, 25, 6, 13, b, (x, t) => (x > 15 && t > -0.5 ? (x < 21 ? R.water[4] : 0) : abs(t - 0.25) < 0.1 ? WHITE : 0), 2.4);
      for (const y of [-7, 7]) p.box(-20, y - 4, b + 6, -11, y + 4, b + 8, c, 2);
      p.cloth(0, -22, -10, b + 10, b + 22, (u, z) => (z < 11 - (u - 0) * 0.9 + 1 ? c[u < 3 ? 1 : 2] : 0));
      screw(-25, b + 6, 5);
    } else {
      const long = kind === "bus" ? 24 : 22;
      hull(-long, long, kind === "bus" ? 7 : 8, 16, b, (x, t) => (abs(t - 0.5) < 0.2 && (x + 60) % 8 > 2 && abs(x) < long - 5 ? (x % 8 === 0 ? WHITE : PAPER_LIT[2]) : (x + 60) % 16 === 0 ? c[1] : 0), kind === "bus" ? 5 : 3);
      if (kind === "cargo") for (const x of [-9, 3]) p.box(x, -4, b + 14, x + 9, 4, b + 21, [R.wood, R.lacquer, R.water][(v + (x > 0 ? 1 : 0)) % 3], 2, (q, a) => (q !== "top" && a % 3 === 0 ? R.bark[1] : 0));
      else if (kind === "lab") dome(p, 4, 0, b + 14, 7, 9, v);
      else { p.box(-5, -3, b + 14, 6, 3, b + 21, c, 2); p.turn(0, 0, b + 21, b + 29, () => 1, STEEL, 3); }
      orb(p, long - 1, 0, b + 5, 2.6, [GOLD, GOLD, WHITE], 1);
      screw(-long - 1, b + 7, 6);
    }
    bubbles(p, -20, 0, b + 8, 18, 6, f);
  }, { frames: 4, fps: 4, room: 26 });

/** Capsules that glide over the ground, one for each district. */
export const pod = (k: Deep, kind: "coach" | "sled" | "jet"): Make => (v, mirror) =>
  draw(`people.sea${kind}${k}`, [1, 1], 56, mirror, [[12, 0, 12, 24]], (p, f) => {
    const b = 3 + [0, 1, 1, 0][f % 4];
    const c = PAINT[(v + k) % 4];
    if (kind === "coach") {
      // Drawn by seahorses, crabs or whatever the district keeps.
      p.box(-14, -6, b, 5, 6, b + 4, TRIM[k], 2);
      crown(p, k, -5, 0, drum(p, k, -5, 0, b + 4, 7, 11), 6.4, 13, v, f);
      p.line([5, 0, b + 4], [14, 0, b + 7], R.wood[2]);
      const h: Ramp = [CORAL, GILT, [R.tile[1], R.tile[3], MANA, WHITE], R.lacquer][k - 1];
      if (k < 4) { for (let i = 0; i < 12; i++) p.turn(15 + sin(i * 0.5) * 2.4, 0, b + i, b + i + 3, () => 1 + sin((i / 12) * PI) * 2.4, h, 2.6); orb(p, 17, 0, b + 12, 2.6, h, 2.8); p.line([19, 1, b + 14], [23, 1, b + 13], h[2]); }
      else { orb(p, 15, 0, b, 6, h, 2.3); for (const y of [-7, 7]) orb(p, 18, y, b + 3 + (f % 2), 2.4, h, 2.8); for (const y of [-2, 2]) p.dot(20, y, b + 9, WHITE); }
    } else if (kind === "sled") {
      for (const y of [-6, 5]) p.box(-15, y, b - 2, 16, y + 2, b, STEEL, 2);
      p.box(-15, -6, b + 2, 14, 7, b + 8, MAIN[k], 2, (q, a, z) => (q !== "top" && z === b + 5 && a % 4 ? SPARK[k] : 0));
      if (k === 2) { dome(p, 3, 0, b + 8, 8, 10, v); orb(p, -9, 0, b + 8, 4, c, 2.4); }
      else for (const [x, h] of [[-9, 6], [-1, 9], [7, 6]]) p.turn(x, 0, b + 8, b + 8 + h, () => 3.4, [c, TRIM[k], c][(x + 9) >> 3], 2.4, (t) => (t > 0.85 ? WHITE : 0));
      bubbles(p, -15, 0, b + 6, 16, 5, f);
    } else {
      p.field(-16, 18, -6, 6, (x, y) => { const e = hypot((x - 1) / 17, y / 6); return e > 1 ? NaN : b + 7 + sqrt(1 - e * e) * 8; }, 8, (x, y, d) => (d > 5 ? MAIN[k][1] : x > 6 && d < 5 ? GLASS[y < -1 ? 4 : 2] : d > 3 ? TRIM[k][2] : c[y > 2 ? 2 : 3]));
      for (const y of [-9, 9]) { p.turn(-8, y, b + 3, b + 9, (t) => 3 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), TRIM[k], 2.3); p.line([-8, y * 0.5, b + 7], [-8, y, b + 6], R.stone[2]); }
      sparks(p, -17, 0, 5, b + 2, 10, 6, f, [SPARK[k], WHITE]);
    }
  }, { frames: 4, fps: 4, room: 24 });

// Animals

const swim = (key: string, art: [string, string], up: number, inks: (v: number) => Record<string, never>): Make => (v, mirror) => float(`animal.${key}`, art.map(rows), inks(v), up)(v, mirror);
const ink = (o: object) => o as Record<string, never>;
export const dolphin = swim("dolphin", [`
  .......dd...........
  ......ddd...........
  ...bbbbbbbbbb.....d.
  .bbbbbbbbbbbbbbb.ddd
  bbebbbbbbbbbbbbbbdd.
  nnwwwwwwbbbbbbb..dd.
  ...wwddwwwww......d.
  .....dd.............
`, `
  ....................
  .......dd........d..
  ...bbbbbdbbbb...dd..
  .bbbbbbbbbbbbbbddd..
  bbebbbbbbbbbbbbbdd..
  nnwwwwwwbbbbbbb..d..
  ....wddwwwww........
  .....d..............
`], 14, (v) => ink({ b: pick(v, [R.tile, 3], [R.water, 3], [R.sakura, 4]), d: pick(v, R.tile[2], R.water[2], R.sakura[2]), w: WHITE, n: R.stone[3] }));
export const shark = swim("shark", [`
  .........dd............
  ........ddd.........d..
  ...bbbbbbbbbbb.....dd..
  .bbbbbbbbbbbbbbbb.dd...
  bbebbbkbkbbbbbbbbbdd...
  bbbbbbbbbbbbbbbbbbddd..
  .wrwrwwwwwwwbbbb...dd..
  ...wwwwdddww.........d.
  ........dd.............
`, `
  .........dd............
  ........ddd..........d.
  ...bbbbbbbbbbb......dd.
  .bbbbbbbbbbbbbbbb..dd..
  bbebbbkbkbbbbbbbbbddd..
  bbbbbbbbbbbbbbbbbbdd...
  .wwwwwwwwwwwbbbb...dd..
  ...wwwwdddww........d..
  ........dd.............
`], 14, (v) => ink({ b: pick(v, [R.stone, 2], [R.water, 2], [R.tile, 2]), d: pick(v, R.stone[1], R.water[1], R.tile[1]), w: WHITE, r: R.lacquer[2], k: R.stone[0] }));
export const octopus = swim("octopus", [`
  ....bbbbbb....
  ...bbwbbbbb...
  ..bbwbbbbbbb..
  ..bbbbbbbbbb..
  ..bebbbbebbb..
  ..bbbkkbbbbb..
  .bbbbbbbbbbbb.
  bbdbbdbbdbbdbb
  bd.bb.bb.bb.db
  b..bd.bd.bd..b
  ...b..b...b...
`, `
  ..............
  ....bbbbbb....
  ...bbwbbbbb...
  ..bbwbbbbbbb..
  ..bebbbbebbb..
  ..bbbkkbbbbb..
  .bbbbbbbbbbbb.
  .bdbbdbbdbbdb.
  .bb.bb.bb.bbb.
  .db.db.db.bd..
  .b...b..b..b..
`], 10, (v) => ink({ b: pick(v, [R.lacquer, 2], [R.tile, 3], [R.sakura, 4]), d: pick(v, R.lacquer[1], R.tile[1], R.sakura[2]), w: WHITE, k: R.bark[1] }));
export const crab: Make = (v, mirror) => beast("animal.crab", [`
  bb.b...........b.bb
  bbbb...........bbbb
  .bbb..e.....e..bbb.
  ..bb..b.....b..bb..
  ...bbbbbbbbbbbbb...
  ....bbbdbbbdbbb....
  ....bbbbbbbbbbb....
`], ["\n  ...b.b.b...b.b.b...\n  ..b..b.b...b.b..b..\n", "\n  ..b..b.b...b.b..b..\n  .b..b..b...b..b..b.\n", "\n  ...b.b..b.b..b.b...\n  ...b..b.b.b.b..b...\n"], 14, ink({ b: pick(v, [R.lacquer, 2], [R.water, 3], [R.lamp, 1]), d: WHITE, e: R.bark[0] }))(v, mirror);
export const seaturtle = swim("seaturtle", [`
  ......dddddd.......
  .bb..dgddgddd......
  bebbddddgddddd..bb.
  bbbbdgdddddgdddbb..
  ...bbbdddddddb.....
  ....bbbb..bbb......
  .....bbbb..bb......
  .......bb..........
`, `
  .....bbb...........
  .bb..bbdddddd......
  bebbddddgddgddd.b..
  bbbbdgdddddddddbb..
  ...bbbdddgdddb..b..
  ........bbbb.......
  ...................
  ...................
`], 14, (v) => ink({ b: pick(v, [R.foliage, 3], [R.sand, 3], [R.water, 4]), d: pick(v, [R.foliage, 1], [R.wood, 1], [R.tile, 2]), g: pick(v, R.foliage[4], R.wood[3], MANA) }));
export const mantaRay = swim("mantaray", [`
  ..........bbbb..........
  ........bbbbbbbb........
  ..bbb.bbbbdbbdbbbb.bbb..
  bbbbbbbbbbbbbbbbbbbbbbbb
  ..bebbbbbbbbbbbbbbbbbbdd
  .....wwwwwbbbbbbbbb...d.
  ........wwwwbbbb.....d..
`, `
  bb....................bb
  bbbb....bbbbbbbb....bbbb
  .bbbbbbbbbdbbdbbbbbbbbb.
  ..bbbbbbbbbbbbbbbbbbbb..
  ..bebbbbbbbbbbbbbbbb.dd.
  ...wwwwwwwbbbbbbbb....d.
  ........wwwwbbbb.....d..
`], 16, (v) => ink({ b: pick(v, [R.tile, 1], [R.water, 2], [R.lacquer, 2]), d: WHITE, w: [R.plaster, 3] }));
export const narwhal = swim("narwhal", [`
  ......bbbbbbbb......d.
  ....bbbbbbbbbbbbb..dd.
  ...bbebbbbbbbbbbbbddd.
  hhhbbbbbdbbbbdbbbb.dd.
  ...bwwwwwbbbbbbb....d.
  ....wwwddwwwww........
  .......dd.............
`, `
  ......bbbbbbbb.......d
  ....bbbbbbbbbbbbb...dd
  hh.bbebbbbbbbbbbbbbdd.
  ..hbbbbbdbbbbdbbbbbdd.
  ...bwwwwwbbbbbbb...d..
  ....wwwddwwwww........
  ........d.............
`], 14, (v) => ink({ b: pick(v, [R.stone, 3], [R.water, 3], [R.tile, 3]), d: pick(v, R.stone[1], R.water[1], R.tile[1]), w: WHITE, h: [R.sand, 4] }));
export const clown = swim("clownfish", [`
  ....bbbb.....
  ..bbwbbbwb.bb
  .bbbwbbbwbbbb
  bebbwbbbwbbkb
  .bbbwbbbwbbbb
  ..bbwbbbwb.bb
  ....bbb......
`, `
  ....bbbb.....
  ..bbwbbbwb.b.
  .bbbwbbbwbbb.
  bebbwbbbwbbk.
  .bbbwbbbwbbb.
  ..bbwbbbwb.b.
  .....bb......
`], 16, (v) => ink({ b: pick(v, FIRE[0], R.water[2], R.lacquer[2]), w: WHITE, k: R.bark[0] }));
export const lantern = swim("lanternfish", [`
  .yy..............
  y..z.............
  zy..zbbbbbb...bb.
  .y.bbbbbbbbbbbbb.
  ..bbbebbbbbbbbb..
  .bwbwbbbbbbbbbb..
  .kkkkbbbbbbb..bb.
  .wbwbbbbbbb......
  ...bbbbbb........
`, `
  .................
  .yyyz............
  y...zbbbbbb...bb.
  zy.bbbbbbbbbbbbb.
  y.bbbebbbbbbbbbb.
  .bwbwbbbbbbbbbb..
  .kkkkbbbbbbb..bb.
  .kbkbbbbbbb......
  .wbwbbbbb........
`], 14, (v) => ink({ b: pick(v, [R.tile, 1], [R.bark, 2], [R.water, 1]), y: GOLD, z: pick(v, WHITE, MANA, ROSE), w: WHITE, k: R.bark[0] }));
export const lobster: Make = (v, mirror) => beast("animal.lobster", [`
  bbb..m.....m........
  bbbb..m...m.........
  .bbbb.ebbbbbbbbb....
  ..bbbbbbbbbbbbbbbb..
  bbbb.bbbbdbbdbbdbbbb
  bbb...bbbbbbbbbbbbbb
`], ["\n  .......b.b.b.b......\n  ......b..b.b..b.....\n", "\n  ......b.b..b.b......\n  .....b..b..b..b.....\n", "\n  .......bb..bb.......\n  .......b.bb.b.......\n"], 14, ink({ b: pick(v, [R.lacquer, 1], [R.water, 2], [R.earth, 2]), d: pick(v, R.lacquer[3], R.water[4], R.lamp[1]), m: R.lacquer[2], e: R.bark[0] }))(v, mirror);
export const otter: Make = (v, mirror) => beast("animal.seaotter", [`
  ...bbbb...........
  ..bwwwwbb.........
  .bwewwewbb........
  .bwwnnwwbbbbbbbb..
  ..bwwwwbbbbbbbbbb.
  ...bbbbbbbbbbbbbbb
  ....bbbbbbbbbbb.bb
`], SHORT_LEGS, 15, ink({ b: pick(v, [R.wood, 1], [R.bark, 2], [R.stone, 2]), w: pick(v, R.sand[3], R.sand[2], R.plaster[2]), d: R.bark[1] }))(v, mirror);
export const seal: Make = (v, mirror) => beast("animal.seal", [`
  ...bbbb............
  ..bbbbbb...........
  .bebbebb...........
  .bbnnbbbb..........
  .mbbbmbbbbbbb......
  ...bbbbbbbbbbbb....
  ...wwbbbbbbbbbbbb..
  ..dwwwbbbbbbbbbbbdd
`], ["\n  .ddd.ddbbbbbbbb.dd.\n", "\n  dddd..ddbbbbbbb..dd\n", "\n  ..ddd.ddbbbbbbbdd..\n"], 15, ink({ b: pick(v, [R.stone, 3], [R.plaster, 3], [R.tile, 2]), d: pick(v, R.stone[2], R.stone[4], R.tile[1]), w: R.plaster[2], m: R.bark[1] }))(v, mirror);
export const penguin: Make = (v, mirror) => beast("animal.penguin", [`
  ...bbbb...
  ..bbbbbb..
  .bbebbbbb.
  nnnwbbbbb.
  ..wwwbbbb.
  .ywwwbbbbb
  .bwwwwbbbb
  .bwwwwbdbb
  .bwwwwbdbb
  ..wwwwbbb.
`], ["\n  ..nn.nn...\n", "\n  .nn..nn...\n", "\n  ...nnn....\n"], 19, ink({ b: pick(v, [R.tile, 0], [R.water, 1], [R.stone, 1]), w: [R.plaster, 3], y: GOLD, d: R.tile[2], n: R.lamp[0] }))(v, mirror);
export const eel = swim("electriceel", [`
  ..........bbb...........
  .bbb.....bbbbb......bb..
  bebbb...bbb.bbb....bbbb.
  bbbbbb.bbb...bbb..bbb.bb
  kkbbbbbbz.....bbbbbz...b
  ...bbbb........bbb......
`, `
  .....bbb.........bbb....
  .bbbbbbbb.......bbbbb...
  bebbbz.bbb.....bbb.bbz..
  bbbb....bbb...bbb...bbb.
  kkb......bbbbbbz.....bbb
  ..........bbbb..........
`], 16, (v) => ink({ b: pick(v, [R.foliage, 2], [R.tile, 2], [R.lamp, 0]), z: pick(v, GOLD, MANA, WHITE), k: R.bark[1] }));
export const nautilus = swim("nautilus", [`
  .....rrrrr....
  ...rrwwrrwwr..
  ..rrwrrrwwrrr.
  .rrwrrkkrrwwrr
  .bbbrrkrrwrrrr
  bbebbrrrrwrrr.
  b.bbbbrrwwrr..
  .b.b.b.rrrr...
  b.b.b.........
`, `
  .....rrrrr....
  ...rrwwrrwwr..
  ..rrwrrrwwrrr.
  .rrwrrkkrrwwrr
  .bbbrrkrrwrrrr
  .bebbrrrrwrrr.
  bbbbbbrrwwrr..
  b.b.b..rrrr...
  .b.b.b........
`], 14, (v) => ink({ r: pick(v, [R.lacquer, 2], [R.water, 3], [R.tile, 3]), w: WHITE, b: [R.sand, 3], k: R.bark[0] }));
export const pufferfish = swim("pufferfish", [`
  ...y.y.y.y...
  ..ybbbbbbby..
  .bbbbbbbbbbb.
  ybebbbebbbbbb
  .bbbbbbbbbbbb
  .wwkkwwwwwbb.
  .ywwwwwwwwy..
  ...wwwwww....
  ....y..y.....
`, `
  .............
  ...bbbbbb....
  ..bbbbbbbbb..
  .bebbebbbbbbb
  .bbbbbbbbbbbb
  .wkkwwwwbbb..
  ..wwwwwww....
  .............
  .............
`], 15, (v) => ink({ b: pick(v, [R.lamp, 1], [R.water, 3], [R.sakura, 4]), y: pick(v, R.lamp[0], R.water[1], R.lacquer[2]), w: WHITE, k: R.lacquer[2] }));
export const seadragon = swim("seadragon", [`
  ..............z......
  .z..zz...z...zz......
  zz..bz..zz..bz...z...
  bbb.bbb.bb.bbb..zz...
  bbebbzbbbzbbbzbbbz...
  nbbbbbbbbbbbbbbbbbb..
  ..b..zbb.zbb.zbb.bbb.
  .....zz..zz...z...zbb
  .....z...z........z.b
`, `
  .....z...z....z......
  .z..zz..zz...zz..z...
  zz..bz..bz..bzz.zz...
  bbb.bbb.bbb.bbb.bz...
  bbebbzbbbzbbbzbbbbb..
  nbbbbbbbbbbbbbbbb.bb.
  ..b..zbb.zbb.zb....b.
  .....z...zz..zz......
  ..............z......
`], 14, (v) => ink({ b: pick(v, [R.foliage, 3], [R.lacquer, 2], [R.tile, 3]), z: pick(v, GOLD, ROSE, MANA), n: R.wood[2] }));
export const bluewhale: Make = (v, mirror) => figure("animal.bluewhale", (() => {
  const body = (a: string, b: string, c: string): Rows => rows(`
  .........bbbbbbbbbbbb..............${a}
  .....bbbbbbbbbbbbbbbbbbbb..........${b}
  ...bbbbbbbbbbbbbbbbbbbbbbbbbb.....${c}
  .bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb...
  bbbbbbbebbbbbbbbbbbbbbbbbbbbbbbbbb.....
  bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.........
  wwwwwwwwwbbbbbbdbbbbbbbbb..............
  .wdwdwdwwwwbbbbddbbbb..................
  ..wwwwwwwwww....dd.....................
  .................d.....................
`);
  const at = (r: Rows, d: number) => lay([r, 5, 48 - r.length - 12 + d]);
  const [a, b] = [body("bb.b", "bbbb", ".bbb."), body("....", "b..b", "bbbbb")];
  return { idle: [at(a, 0), at(b, -1), at(a, -1), at(b, 0)], walk: [at(a, 0), at(b, -1)], inks: { b: pick(v, [R.water, 2] as const, [R.tile, 2] as const), w: [R.plaster, 3] as const, d: R.water[1], e: WHITE } };
})(), mirror, { fps: 1.4 });

/** A walker with legs like a crab, for loads. */
export const crabwalker: Make = (v, mirror) => draw("people.crabwalker", [1, 1], 48, mirror, [[14, 4, 16, 20]], (p, f) => {
  const c = [R.lacquer, GILT, R.water][v % 3];
  const b = 10 + (f % 2);
  for (const e of [-1, 1]) for (const [i, x] of [-9, 0, 9].entries()) { const s = (i + f) % 2 ? 2 : 0; p.line([x, e * 5, b + 2], [x + s, e * 11, b + 5], c[1]); p.line([x + s, e * 11, b + 5], [x + s * 1.5, e * 12, 0], c[2]); p.line([x + s + 0.6, e * 11, b + 5], [x + s * 1.5 + 0.6, e * 12, 0], c[1]); }
  p.turn(0, 0, b, b + 12, (t) => 12 * sqrt(max(0.08, 1 - (t * 1.6 - 0.7) ** 2)), c, 2.3, (t, q) => (t > 0.45 && t < 0.72 && q > -0.6 && q < 0.7 ? (floor(q * 6 + 12) % 2 ? PAPER_LIT[2] : R.bark[0]) : 0));
  for (const y of [-6, 6]) { p.line([10, y, b + 4], [18, y * 1.2, b + 3], c[2]); orb(p, 19, y * 1.2, b + 1 + (f === 1 ? 1 : 0), 3, c, 2.6); }
  for (const y of [-3, 3]) { p.line([4, y, b + 12], [6, y, b + 17], STEEL[2]); orb(p, 6, y, b + 16, 1.8, [GOLD, WHITE, WHITE], 1); }
}, { frames: 4, fps: 4, room: 20 });
export const jellycab: Make = (v, mirror) => draw("people.jellycab", [1, 1], 60, mirror, [[0, 0, 26, 36]], (p, f) => {
  const b = 4 + [0, 1, 2, 1][f % 4];
  p.box(-9, -6, b, 9, 6, b + 9, [INK, STEEL, BASALT][v % 3], 2, (q, a, z) => (q !== "top" && z > b + 3 && z < b + 8 && (a + 60) % 5 ? PAPER_LIT[2] : 0));
  for (const [x, y] of [[-8, 5], [8, 5], [8, -5]]) p.line([x, y, b + 9], [x * 1.1, y * 1.1, b + 24], WHITE);
  crown(p, 3, 0, 0, b + 24, 11, 26, v, f);
}, { frames: 4, fps: 3, room: 18 });
export const turtleferry: Make = (v, mirror) => draw("people.turtleferry", [1, 1], 48, mirror, [[-4, 6, 20, 20]], (p, f) => {
  const b = 4 + [0, 1, 1, 0][f % 4];
  const c = [R.foliage, R.water, GILT][v % 3];
  for (const [x, y] of [[-10, 9], [10, 9], [10, -9]]) p.field(x - 6, x + 5, y - 4, y + 4, (a, e) => (hypot((a - x) / 6, (e - y) / 4) > 1 ? NaN : b + 3 + (f % 2)), 2, () => PEARL[2]);
  p.field(-18, 17, -10, 10, (x, y) => { const e = hypot(x / 17.5, y / 10); return e > 1 ? NaN : b + 4 + sqrt(1 - e * e) * 9; }, 5, (x, y, d) => (d > 2 ? PEARL[1] : (x + 60) % 9 === 0 || (y + 40) % 8 === 0 ? c[1] : c[3]));
  orb(p, 19, 0, b + 4, 4, PEARL, 2.6); p.dot(22, 2, b + 10, R.bark[0]);
  p.box(-9, -5, b + 12, 7, 5, b + 14, R.wood, 2);
  for (const x of [-8, 6]) for (const y of [-4, 4]) p.post(x, y, b + 14, b + 23, R.wood, 2);
  p.field(-11, 9, -7, 7, (_x, y) => b + 24 + (7 - abs(y)) * 0.6, 2, (x, _y, d) => (d ? GOLD : (x >> 2) % 2 ? WHITE : R.lacquer[2]));
}, { frames: 4, fps: 3, room: 20 });
