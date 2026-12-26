import type { Sprite } from "../canvas";
import { figure, lay, rows, type Rows } from "../figure";
import { hash } from "../noise";
import { R } from "../palette";
import type { Pen } from "../piece";
import { masonry, noren } from "./buildings";
import { barrel, chimney, CLOTHS, draw, fence, lamp, roof, shrub, smoke, stoneLamp, storey, tree, yard } from "./homes";
import { BOB, BUN, cloth, FACE, GOWN, KASA, LEGS, person, slide, TOPKNOT, trousers } from "./people";

/** What a town needs for the everyday: bins, a dump, doctors, and a place for the dead. */

type Make = (variant: number, mirror: boolean) => Sprite;

const RUBBISH = [R.earth, R.sand, R.foliage, R.tile, R.wood, R.lacquer];
/** Heap of rubbish. */
const heap = (p: Pen, x: number, y: number, z: number, r: number, h: number, salt: number) =>
  p.turn(x, y, z, z + h, (t) => r * Math.sqrt(Math.max(0.06, 1 - t * t)), R.earth, 2, (t, f) => {
    const q = hash(Math.round(f * r * 0.8), Math.round(t * h * 0.6), salt);
    return q > 0.45 ? RUBBISH[Math.floor(q * 97) % 6][1 + (Math.floor(q * 31) % 2)] : 0;
  });

/** Bin beside the road. The design tells how full it is: empty, half, full, and spilling over. */
export const trashbin: Make = (v, mirror) =>
  draw("decor.trashbin", [1, 1], 34, mirror, [], (p) => {
    p.box(-6, -5, 0, 6, 5, 13, R.wood, 1, (f, a, z) => (f === "top" ? R.bark[0] : z === 3 || z === 10 ? R.bark[1] : (a + 40) % 4 === 0 ? R.wood[0] : z > 5 && z < 9 && Math.abs(a) < 4 ? R.foliage[3] : 0));
    if (!v) return p.box(-7, -6, 13, 7, 6, 15, R.foliage, 2);
    heap(p, 0, 0, v === 1 ? 10 : 11, 5, [0, 5, 9, 12][v], v);
    if (v < 3) return;
    heap(p, 8, 4, 0, 4, 6, 7);
    heap(p, -4, 9, 0, 4, 5, 9);
  });

/** Dump behind a fence. It fills up in four steps. */
export const dump: Make = (v, mirror) =>
  draw("building.dump", [4, 4], 70, mirror, [[52, 54, 16, 24]], (p, f) => {
    yard(p, 64, 64, 0);
    fence(p, "board", "x", 2, 2, 62);
    fence(p, "board", "y", 2, 2, 62);
    const r = [7, 12, 16, 20][v];
    heap(p, 26, 24, 1, r, Math.round(r * 1.1), 3);
    if (v) heap(p, 46, 18, 1, r * 0.55, r * 0.6, 5);
    if (v > 1) heap(p, 16, 46, 1, r * 0.6, r * 0.6, 8);
    // Oven that burns what is left.
    p.box(46, 32, 1, 60, 44, 15, R.earth, 2, masonry(6));
    p.iso.planeY(44, 50, 56, 3, 9, (a, z) => [R.lamp[0], R.lamp[1], R.lacquer[2]][Math.floor(hash(a, z, f) * 3)]);
    chimney(p, 50, 36, 15, 34);
    smoke(p, 50, 36, 35, f, true);
    storey(p, 42, 50, 58, 60, 0, 13, "wood", "d", "w");
    roof(p, "along", 42, 50, 58, 60, 13, 7, "board", "wood", 2);
    for (const x of [8, 14]) barrel(p, x, 58);
  }, { frames: 4, fps: 4 });

const stone = (p: Pen, x: number, y: number, k: number, fresh: boolean) => {
  if (k % 3 === 0) {
    p.box(x - 2, y - 2, 0, x + 3, y + 3, 3, R.stone, 2);
    p.box(x - 1, y - 1, 3, x + 2, y + 2, 11, R.stone, 3, (f, _a, z) => (f !== "top" && z > 5 && z < 9 ? R.stone[1] : 0));
  } else if (k % 3 === 1) {
    p.box(x - 2, y - 1, 0, x + 3, y + 2, 8, R.stone, 3, (f, _a, z) => (f !== "top" && z > 3 && z < 6 ? R.stone[1] : 0));
  } else {
    p.turn(x, y, 0, 7, () => 2.2, R.stone, 3);
    p.turn(x, y, 7, 11, (t) => 2.6 * (1 - t) + 0.6, R.stone, 3);
  }
  if (fresh) for (const d of [-3, 3]) shrub(p, x + d, y + 4, 1.4, d > 0 ? R.lacquer : R.lamp);
};

/** Graveyard under old trees. The design tells how many graves it has. */
export const graveyard: Make = (v, mirror) =>
  draw("building.graveyard", [4, 4], 60, mirror, [[10, 54, 14, 26], [54, 54, 14, 26]], (p) => {
    yard(p, 64, 64, 1);
    fence(p, "stone", "x", 3, 3, 61);
    fence(p, "stone", "y", 3, 3, 61);
    p.field(28, 36, 6, 62, () => 1, 1, (x, y) => (hash(x >> 1, y >> 2, 3) > 0.3 ? R.stone[4] : R.stone[3]));
    tree(p, 14, 13, 0);
    const most = [0, 6, 12, 16][v];
    let k = 0;
    for (let j = 0; j < 4; j++) for (const x of [12, 21, 43, 52]) if (k++ < most) stone(p, x, 20 + j * 10, k + j, k > most - 3);
    tree(p, 56, 12, v % 2 ? 1 : 0);
    for (const x of [24, 40]) stoneLamp(p, x, 60);
    fence(p, "stone", "x", 60, 3, 24);
    fence(p, "stone", "x", 60, 40, 61);
  });

/** Hall for the last farewell, in white and black. */
export const funeral: Make = (v, mirror) =>
  draw("building.funeral", [4, 3], 78, mirror, [[14, 42, 14, 28], [50, 42, 14, 28]], (p) => {
    yard(p, 64, 48, 2);
    p.box(5, 4, 0, 58, 36, 4, R.stone, 3, masonry(7));
    storey(p, 8, 6, 55, 32, 4, 20, v ? "grey" : "plaster", "ksssk", "wg", R.bark);
    roof(p, "fine", 8, 6, 55, 32, 24, 22, v ? "slate" : "ink", "plaster", 5);
    noren(p, 33, 24, 40, 14, 23, R.tile);
    for (const x of [14, 50]) lamp(p, x, 40, 12);
    for (let x = 18; x < 48; x += 5) if (x < 28 || x > 36) shrub(p, x, 42, 2, x % 2 ? R.plaster : R.lamp);
    tree(p, 58, 40, 0);
  });

const COFFIN = rows(`
  xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ..............xx......xx................
  ...........wwwwwwwwwwwwwwwww............
  ..........wzzzwwwzzzwwwzzzwww...........
  ..........wwwwwwwwwwwwwwwwwww...........
  ..........wwwwwwwwwwwwwwwwwww...........
  ..........yyyyyyyyyyyyyyyyyyy...........
`);
/** Two bearers with a coffin under a white cloth. */
export const coffin: Make = (v, mirror) => {
  const man = person({ legs: LEGS, hair: [TOPKNOT, 0, 0], inks: { ...cloth(R.plaster, 2), ...trousers(R.tile, 1), o: R.tile[1] } });
  const pose = (a: Rows, dip: number) => lay([slide(a, -16), 0, 0], [slide(a, 13), 0, 0], [COFFIN, 4, 32 + dip]);
  return figure("people.coffin", { idle: man.idle.map((m, i) => pose(m, i)), walk: man.walk!.map((m, i) => pose(m, i & 1 ? -1 : 0)), inks: { ...man.inks, x: [R.wood, 2], z: v ? R.lamp[1] : R.lacquer[2], y: R.wood[1] } }, mirror);
};

/** Somebody in the dark clothes of a funeral. */
export const mourner: Make = (v, mirror) =>
  figure("people.mourner", person({ legs: GOWN, hair: v % 3 === 0 ? [BUN, 0, 0] : v % 3 === 1 ? [TOPKNOT, 0, 0] : [BOB, 0, 0], inks: { ...cloth(v === 2 ? R.stone : R.tile, v === 2 ? 1 : 0), K: R.bark[0], o: R.plaster[3], ...(v === 1 ? { h: [R.stone, 3] as const } : {}) } }), mirror);

const CHEST = rows(`
  .bbb.
  b...b
  wwwww
  wwrww
  wrrrw
  wwrww
  wwwww
`);
/** Doctor with a chest of medicine. */
export const healer: Make = (v, mirror) =>
  figure("people.healer", person({ legs: GOWN, hair: v ? [BUN, 0, 0] : [TOPKNOT, 0, 0], front: [CHEST, -4, -4], inks: { ...cloth(R.plaster, 3), o: v ? R.lacquer[2] : R.water[2], b: R.bark[1] } }), mirror);

const HOOK = rows(`
  .yy..
  y.b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
  ..b..
`);
const HOOD = rows(`
  ..rrrrrr.
  .rrrrrrrr
  .rwrrrrrr
  .......rr
  ......rrr
  ......rr.
`);
/** Fireman with a hook to pull burning walls down. */
export const fireman: Make = (v, mirror) =>
  figure("people.fireman", person({ legs: LEGS, hair: [HOOD, 0, 1], back: [HOOK, 9, -14], inks: { ...cloth(v ? R.tile : R.lacquer, v ? 1 : 1), ...trousers(R.tile, 1), o: R.plaster[3], y: R.stone[4], r: [v ? R.tile : R.lacquer, 2] } }), mirror);

const CART = rows(`
  ..........c..c..cc..c.....
  ........ccgcccgccccgcc....
  .......cgccgccccgccgcccc..
  .......cccgcccgcccccgcccc.
  xxxxxxxxxxxxxxxxxxxxxxxxxx
  .......xaxxaxxaxxaxxaxxax.
  .......xaxxaxxaxxaxxaxxax.
  ...........zz.z.zz........
  ...........z..z..z........
  ...........zzzxzzz........
  ...........z..z..z........
  ...........zz.z.zz........
  ............zzzzz.........
`);
/** Man who pulls the rubbish to the dump. */
export const trashcart: Make = (v, mirror) => {
  const man = person({ legs: LEGS, hair: [KASA, -3, -1], inks: { ...cloth([R.foliage, R.stone, R.earth][v % 3], 2), ...trousers(R.stone, 1), o: R.sand[2] } });
  const pose = (m: Rows) => lay([slide(m, -13), 0, 0], [CART, 18, 35]);
  return figure("people.trashcart", { idle: man.idle.map(pose), walk: man.walk!.map(pose), inks: { ...man.inks, x: [R.wood, 1], a: R.bark[0], z: R.bark[0], g: [R.foliage, 1], c: [R.earth, 2] } }, mirror);
};

/** Pupil with a bag of books. */
export const pupil: Make = (v, mirror) =>
  figure("people.pupil", person({ legs: LEGS, hair: v % 2 ? [BOB, 0, 0] : [TOPKNOT, 0, 0], face: FACE, front: [rows(`
  .bb.
  wwww
  wrrw
  wwww
`), -4, -5], inks: { ...cloth(CLOTHS[[0, 1, 5, 2][v % 4]], 2), ...trousers(R.plaster, 2), o: R.plaster[3], b: R.bark[1] } }), mirror);

