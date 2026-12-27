import type { Sprite } from "../canvas";
import { figure, lay, rows, type Inks, type Rows } from "../figure";
import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { EYES, gait } from "./animals";
import { coldfire, orb, sparks } from "./glade";
import { draw, type Ramp } from "./homes";
import { crystal, GEMS } from "./moon";
import { ARMOUR, BOB, BUN, cloth, GOWN, HAKAMA, LEGS, person, TORSO, trousers } from "./people";

/** More of everything for both halves of the inventory: things for streets and gardens, animals, folk from far away and what they ride. */

type Make = (variant: number, mirror: boolean) => Sprite;
const [ROSE, GOLD, , MANA] = MARK;
const WHITE = R.plaster[3];
const { sin, cos, PI, hypot, abs, sqrt, max, round } = Math;

// Streets and gardens of today

export const vending: Make = (v, mirror) =>
  draw("decor.vending", [1, 1], 34, mirror, [[0, 6, 12, 14]], (p) => {
    const c = [R.lacquer, R.water, R.plaster][v % 3];
    p.box(-5, -4, 0, 6, 5, 20, c, 2, (f, a, z) => {
      if (f === "top" || (f === "left") === p.mirror) return 0;
      if (z > 8 && z < 18 && a > -4 && a < 5) return z % 3 === 0 ? R.stone[2] : a % 2 ? PAPER_LIT[2] : [FIRE[1], MANA, ROSE, GOLD][Math.floor(hash(a, z, v) * 4)];
      return z > 2 && z < 6 && a > -3 && a < 4 ? R.bark[0] : 0;
    });
  });
export const phonebox: Make = (v, mirror) =>
  draw("decor.phonebox", [1, 1], 42, mirror, [[0, 0, 16, 16]], (p) => {
    const c = v ? R.foliage : R.lacquer;
    p.box(-5, -5, 0, 5, 5, 26, c, 2, (f, a, z) => (f === "top" || z < 4 || z > 22 || abs(a) > 3 || a === 0 || z % 6 === 0 ? 0 : z > 9 && z < 15 && a > 0 ? R.bark[1] : PAPER_LIT[2]));
    p.box(-6, -6, 26, 6, 6, 29, c, 2);
  });
export const fountain: Make = (v, mirror) =>
  draw("decor.fountain", [2, 2], 44, mirror, [], (p, f) => {
    p.turn(16, 16, 0, 5, () => 14, R.stone, 3);
    p.turn(16, 16, 5, 6, () => 12, R.water, 3.4, (_t, q) => ((round(q * 9) + f) % 4 === 0 ? WHITE : 0));
    p.turn(16, 16, 5, 16, (t) => 3 - t, v ? R.lamp : R.stone, 3);
    p.turn(16, 16, 16, 19, (t) => 4 + t * 3, v ? R.lamp : R.stone, 3);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      for (let k = 0; k < 9; k++) {
        const t = ((k + f / 4) % 9) / 9;
        p.dot(16 + cos(a) * t * 11, 16 + sin(a) * t * 11, 20 + sin(t * PI) * 11 - t * 15, k % 3 ? R.water[4] : WHITE);
      }
    }
  }, { frames: 4, fps: 7 });
export const playground: Make = (v, mirror) =>
  draw("decor.playground", [3, 2], 44, mirror, [], (p) => {
    const [a, b] = v ? [R.water, R.lamp] : [R.lacquer, R.water];
    p.box(0, 0, 0, 48, 32, 1, R.sand, 3, (f, x, y) => (f === "top" && hash(x >> 1, y >> 1, 3) > 0.85 ? R.sand[2] : 0));
    // Swings.
    for (const x of [6, 24]) for (const y of [4, 14]) p.line([x, y, 0], [x, 9, 20], a[2]);
    p.line([6, 9, 20], [24, 9, 20], a[2]);
    for (const x of [11, 19]) {
      p.line([x - 1, 9, 20], [x - 1, 10, 6], R.stone[2]);
      p.line([x + 2, 9, 20], [x + 2, 10, 6], R.stone[2]);
      p.box(x - 2, 8, 5, x + 4, 12, 6, R.wood, 2);
    }
    // Slide.
    for (const x of [33, 40]) p.post(x, 6, 0, 18, a, 1);
    p.box(32, 4, 16, 42, 12, 18, b, 2);
    p.field(33, 41, 12, 29, (x, y) => 17 - (y - 12) * 0.95 + (x === 33 || x === 40 ? 2 : 0), 2, (x, _y, d) => (d ? a[1] : x === 33 || x === 40 ? a[3] ?? a[2] : R.plaster[2]));
    p.turn(9, 25, 1, 7, (t) => 3.2 * sqrt(max(0.05, 1 - (t * 2 - 1) ** 2)), R.lacquer, 3, (_t, q) => (abs(q) < 0.2 ? WHITE : 0));
  });
export const flowerbed: Make = (v, mirror) =>
  draw("decor.flowerbed", [2, 1], 22, mirror, [], (p) => {
    p.box(1, 2, 0, 31, 14, 4, v % 2 ? R.earth : R.stone, 3);
    p.box(3, 4, 4, 29, 12, 5, R.bark, 2);
    for (let i = 0; i < 26; i++) {
      const [x, y] = [4 + hash(i, v, 1) * 24, 4 + (i / 26) * 7];
      const h = 3 + hash(i, v, 2) * 3;
      for (let z = 0; z < h; z++) p.dot(x, y, 5 + z, R.foliage[3]);
      p.turn(x, y, 5 + round(h), 7 + round(h), () => 1.1, [R.lacquer, R.lamp, R.plaster, R.sakura][(i + v) % (v > 1 ? 4 : 2) + (v === 1 ? 2 : 0)], 3);
    }
  });
export const topiary: Make = (v, mirror) =>
  draw("decor.topiary", [1, 1], 40, mirror, [], (p) => {
    p.box(-5, -5, 0, 5, 5, 5, R.stone, 3);
    p.post(0, 0, 5, 10, R.bark, 2);
    if (v === 0) for (const [z, r] of [[9, 6], [18, 4.6], [25, 3]]) orb(p, 0, 0, z, r, R.foliage, 3);
    else if (v === 1) p.turn(0, 0, 8, 32, (t) => 7 * (1 - t) + 0.4, R.foliage, 3, (t, f) => ((t * 6 + f + 9) % 1 < 0.18 ? R.foliage[1] : 0));
    else {
      // A cat.
      p.turn(0, 0, 8, 20, (t) => 6 - t * 1.6, R.foliage, 3);
      orb(p, 0, 1, 18, 4.6, R.foliage, 3.2);
      for (const x of [-3, 3]) p.turn(x, 1, 25, 30, (t) => 1.8 * (1 - t) + 0.2, R.foliage, 3);
    }
  });
export const signal: Make = (_v, mirror) =>
  draw("light.signal", [1, 1], 48, mirror, [[0, 2, 28, 14]], (p, f) => {
    p.post(0, 0, 0, 30, R.tile, 2);
    p.box(-2, 0, 24, 3, 4, 38, R.tile, 1, (q, _a, z) => (q !== "top" && (z - 25) % 4 < 3 ? [f > 1 ? R.foliage[4] : R.foliage[1], R.lamp[0], f > 1 ? R.lacquer[0] : FIRE[1]][Math.floor((z - 25) / 4)] : 0));
  }, { frames: 4, fps: 0.7 });
export const neon: Make = (v, mirror) =>
  draw("light.neon", [1, 1], 50, mirror, [[0, 0, 26, 24]], (p, f) => {
    p.post(0, 0, 0, 14, R.tile, 2);
    const c = [ROSE, MANA, GOLD][v % 3];
    p.box(-6, -1, 14, 7, 2, 40, R.tile, 0, (q, a, z) => {
      if (q === "top") return 0;
      const [x, y] = [a, z - 27];
      if (abs(x) > 5 || abs(y) > 11) return c;
      if (v % 3 === 0) return abs(hypot(x, y - 4) - 3.4) < 0.8 || (y < 0 && abs(x) < 1) ? WHITE : 0;
      if (v % 3 === 1) return y < -2 ? (abs(x) < 4 + y * 0.2 && (y + x) % 2 ? FIRE[1] : 0) : y < 5 && (x + y + f) % 3 === 0 ? WHITE : 0;
      return abs(x) + abs(y) < 5 + (f % 2) && abs(x) + abs(y) > 2 ? ROSE : 0;
    });
  }, { frames: 2, fps: 1.6 });

// Animals

export const beast = (key: string, body: string[], legs: string[], x: number, inks: Inks, fps = 1.5) => (_v: number, mirror: boolean) => figure(key, { ...gait(body.map(rows), legs, x), inks: { ...EYES, ...inks } }, mirror, { fps });
export const SHORT_LEGS = ["\n  ....bb..bb....\n  ....dd..dd....\n", "\n  ...bb.bbb.b...\n  ..dd..dd..d...\n", "\n  ....bbb.bb....\n  .....dd.dd....\n"];
export const boar: Make = (v, mirror) => beast("animal.boar", [`
  ....d..dd........
  ...bbbbddddd.....
  ..bbbbbbbbddddd..
  .bebbbbbbbbbbbbd.
  nbbbbbbbbbbbbbbb.
  nwbbbbbbbbbbbbb.d
  .wb.bbbbbbbbbbb..
  .....bbb..bbb....
`], SHORT_LEGS, 16, { b: [[R.bark, 3], [R.wood, 1]][v % 2] as never, d: R.bark[1] })(v, mirror);
export const bear: Make = (v, mirror) => beast("animal.bear", [`
  ..b...b.............
  ..bbbbbb............
  .bbbbbbbb.bbbbbb....
  bbebbbbbbbbbbbbbb...
  nwwbbbbbbbbbbbbbbb..
  .wwbbbbbbbbbbbbbbb..
  ...bbbbbbbbbbbbbbbb.
  ....bbbbbbbbbbbbbbb.
  ....bbbbbbbbbbbbbb..
  ....bbbbbbbbbbbbbb..
`], ["\n  ....bbbb..bbbb..\n  ....bbb...bbb...\n  ...dddb..dddb...\n", "\n  ...bbbb.bbbbbb..\n  ..bbb.bbb..bbb..\n  ..ddb.ddb..ddb..\n", "\n  .....bbbb.bbb...\n  ......bbb.bbb...\n  .....dddb.ddb...\n"], 14, { b: [[R.bark, 2], [R.wood, 1]][v % 2] as never, d: R.bark[0], w: v % 2 ? R.sand[2] : R.stone[3] })(v, mirror);
export const squirrel: Make = (v, mirror) => beast("animal.squirrel", [`
  ........bbb.
  .b.....bbbbb
  .bbb...bb.bb
  bebbb..bb...
  nwbbb.bbb...
  .wwbbbbbb...
  ..wwbbbbb...
  ..wwbbbb....
`, `
  .......bbb..
  .b....bbbbb.
  .bbb..bbb.bb
  bebbb.bbb...
  nwbbb.bbb...
  .wwbbbbbb...
  ..wwbbbbb...
  ..wwbbbb....
`], ["\n  ..dd.dd.....\n", "\n  .dd...dd....\n", "\n  ...dddd.....\n"], 18, { b: [[R.wood, 2], [R.stone, 2]][v % 2] as never, d: R.bark[2] }, 3)(v, mirror);
export const frog: Make = (v, mirror) => beast("animal.frog", [`
  ..ww.ww....
  .bewbewb...
  .bbbbbbbb..
  bdddddbbbb.
  .wwwwbbbbbb
  .bwwbbbbbbb
`, `
  ..ww.ww....
  .bewbewb...
  .bbbbbbbb..
  bdddddbbbb.
  wwwwwwbbbbb
  .wwwbbbbbbb
`], ["\n  .bb..bbbbb.\n", "\n  bb....bb.bb\n", "\n  ..bbbbbb...\n"], 18, { b: [[R.foliage, 4], [R.lamp, 0]][v % 2] as never, d: R.bark[1] }, 2)(v, mirror);
export const crow: Make = (v, mirror) => beast("animal.crow", [`
  ..bbb.......
  .bebbb......
  nnbbbb......
  ..bbbbbb....
  ..bbbbbbbb..
  ...bbbbbbbbb
  ....bbbb..bb
`, `
  ............
  ..bbb.......
  .bebbb......
  nnbbbbbb....
  n.bbbbbbbb..
  ...bbbbbbbbb
  ....bbbb..bb
`], ["\n  .....d.d....\n  ....dd.dd...\n", "\n  ....d...d...\n  ...dd..dd...\n", "\n  .....dd.....\n  ....ddd.....\n"], 18, { b: [[R.tile, 1], [R.plaster, 3]][v % 2] as never, d: R.lamp[0], e: v % 2 ? R.bark[0] : WHITE, n: R.lamp[0] }, 2)(v, mirror);

export const float = (key: string, poses: Rows[], inks: Inks, up: number): Make => (v, mirror) => {
  const at = (r: Rows, d: number) => lay([r, 24 - (r[0].length >> 1), 48 - r.length - up + d]);
  return figure(key, { idle: [at(poses[0], 0), at(poses[1 % poses.length], -1), at(poses[0], -2), at(poses[1 % poses.length], -1)], walk: [at(poses[0], 0), at(poses[1 % poses.length], -1)], inks: { ...EYES, ...inks } }, mirror, { fps: 2.4 });
};
export const WHALE = (tail: string[]) => rows(`
  ..........zz..............
  .........z..z.........${tail[0]}
  ....bbbbbbbbbb........${tail[1]}
  ..bbbbbbbbbbbbbbb....${tail[2]}
  .bbbbbbbbbbbbbbbbbbbbbb...
  bbbebbbbbbbbbbbbbbbbbb....
  bbbbbbbbbbbbbbbbbbbb......
  wwwwwwbbbbbbbbbbbb........
  .wdwdwwwbbdbbbbb..........
  ..wwwwwwwbddbb............
  ..........dd..............
`);
/** Whale that swims between clouds. */
export const skywhale: Make = (v, mirror) => float("animal.skywhale", [WHALE(["bb.b", "bbbb", ".bbb."]), WHALE(["....", "b..b", "bbbbb"])], { b: [[R.water, 2], [R.tile, 3]][v % 2] as never, d: R.water[1], z: MANA }, 14)(v, mirror);
export const seahorse: Make = (v, mirror) => float("animal.seahorse", [rows(`
  ...dbd.....
  ..bbbbd....
  .bebbbd....
  nbbbbd.....
  ...bbbd....
  ..wbbbbd...
  ..wbbbbbz..
  ..wbbbbzz..
  ...wbbbbz..
  ....wbbb...
  .....bbb...
  ....bbb....
  ...bb......
  ...b..b....
  ....bbb....
`)], { b: [[R.lamp, 0], [R.lacquer, 3]][v % 2] as never, d: v % 2 ? R.lacquer[1] : R.wood[2], w: R.plaster[3], z: MANA }, 8)(v, mirror);
export const salamander: Make = (v, mirror) => beast("animal.salamander", [`
  .........z..z.......
  ...bbb..zyzzyz......
  .bbbbbbzyyzyyzz.....
  bebbbbbbbbbbbbbb....
  nbbbbbbbbbbbbbbbbb..
  .wwwwbbbbbbbbb..bbbz
`, `
  ........z..z........
  ...bbb.zyzzyzz......
  .bbbbbbzyyzyyz......
  bebbbbbbbbbbbbbb..z.
  nbbbbbbbbbbbbbbbbbbz
  .wwwwbbbbbbbbb..bb..
`], ["\n  ...dd....dd.....\n", "\n  ..dd....dd.dd...\n", "\n  ....dd..dd......\n"], 14, { b: [[R.lacquer, 2], [R.bark, 2]][v % 2] as never, d: R.bark[1], z: FIRE[1], y: FIRE[2] }, 4)(v, mirror);
export const snowbear: Make = (v, mirror) => beast("animal.snowbear", [`
  ..b...b.............
  ..bbbbbb............
  .bbbbbbbb.bbbbbb....
  bbebbbbbbbbbbbbbb...
  nwwbbbbbbzbbbzbbbb..
  .wwbbbbbbbbzbbbbbb..
  ...bbbbbbbbbbbbbbbb.
  ....bbbbbbbbbbbbbbb.
  ....bbbbbbbbbbbbbb..
  ....bbbbbbbbbbbbbb..
`], ["\n  ....bbbb..bbbb..\n  ....bbb...bbb...\n  ...zzzb..zzzb...\n", "\n  ...bbbb.bbbbbb..\n  ..bbb.bbb..bbb..\n  ..zzb.zzb..zzb..\n", "\n  .....bbbb.bbb...\n  ......bbb.bbb...\n  .....zzzb.zzb...\n"], 14, { b: [[R.plaster, 3], [R.water, 4]][v % 2] as never, w: R.stone[4], z: MANA })(v, mirror);
export const cloudsheep: Make = (v, mirror) => beast("animal.cloudsheep", [`
  .......www.ww....
  ..zz.wwwwwwwwww..
  .bbbwwwwwwwwwwww.
  bebbwwwwwwwwwwwww
  bbbbwwwwwwwwwwwww
  .bb.wwwwwwwwwwww.
  .....wwww.wwww...
`], SHORT_LEGS, 15, { b: [[R.stone, 2], [R.tile, 2]][v % 2] as never, d: R.bark[1], w: [[R.plaster, 3], [R.water, 4]][v % 2] as never, z: GOLD })(v, mirror);

// Folk from the four corners

export const HOOD = rows(`
  ..wwwww...
  .wkkkkkww.
  wkkkkkkkkw
  wkkkkkkkkw
  w......kkw
  .......kkw
  ......www.
`);
const FLAMES = rows(`
  ...z..z...
  ..zzyzz.z.
  .zyyyyzzz.
  zyyyyyyyz.
  hyyhhyhhhh
  h.....hhh.
  ......hh..
`);
export const HALO = rows(`
  ..ggggg..
  .g.....g.
  ..ggggg..
  .........
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  h.....hhh
  ......hhh
  .....hhhh
  .....hhh.
`);
export const WINGS = rows(`
  ........ww....
  ......wwwww...
  .....wwwwwww..
  ....wwwwwwww..
  ....wwcwwwcww.
  ....wwwcwwwcw.
  .....wwwcwwww.
  ......wwwwwww.
  ........wwwww.
  ..........www.
`);
export const STAFF = rows(`
  ..z..
  .zyz.
  zyyyz
  .zyz.
  ..z..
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
  ..b..
`);
const LONG_EARS = rows(`
  ....ww.ww.
  ....wr.wr.
  ....wr.wr.
  ....ww.ww.
  ...wwwwww.
  ..wwwwwwww
  .wwwwwwwww
  .w....wwww
  ......www.
`);
const GOGGLES = rows(`
  ...jjjjjj.
  ..jjjjjjjj
  .jyyyjyyyj
  .jyzyjyzyj
  .jyyyjyyyj
  ......hhh.
  ......hh..
`);
export const TAIL: Rows[] = [`
  ..zzzzzzz..
  ..zyzyzyz..
  ...zyzyzy..
  ....zyzyz..
  .....zyzyw.
  ....wwzzwww
`, `
  ..zzzzzzz..
  ..zyzyzyz..
  ...zyzyz...
  ...zyzyz...
  ....zyzyw..
  ...wwzzwww.
`, `
  ..zzzzzzz..
  ..zyzyzyz..
  ...zyzyzy..
  ....zyzyz..
  .....zyzy..
  ....wwwwww.
`].map(rows);

export const frostling: Make = (v, mirror) => figure("people.frostling", person({ legs: LEGS, hair: [HOOD, -1, 0], inks: { ...cloth([R.water, R.tile, R.stone][v % 3], 3), ...trousers(R.tile, 2), o: WHITE, s: [R.water, 5], c: R.water[4], w: WHITE } }), mirror);
export const emberkin: Make = (v, mirror) => figure("people.emberkin", person({ legs: LEGS, torso: v % 2 ? ARMOUR : TORSO, hair: [FLAMES, 0, -1], inks: { ...cloth([R.lacquer, R.bark, R.earth][v % 3], 1), ...trousers(R.bark, 1), o: FIRE[1], s: [R.earth, 2], c: R.earth[1], z: FIRE[1], y: FIRE[2], h: R.lacquer[2], g: GOLD, e: FIRE[2], r: [R.lacquer, 2], m: [R.bark, 2], v: R.bark[2], n: R.bark[0] } }), mirror);
export const mermaid: Make = (v, mirror) => figure("people.mermaid", person({ legs: TAIL, hair: [v % 2 ? BUN : BOB, 0, 0], inks: { ...cloth([R.lacquer, R.sakura, R.lamp][v % 3], 2), h: [[R.water, 3], [R.lacquer, 2], [R.foliage, 3]][v % 3] as never, g: GOLD, o: WHITE, z: [R.water, 3], y: R.water[5], w: [R.water, 4] } }), mirror);
export const angel: Make = (v, mirror) => figure("people.angel", person({ legs: GOWN, hair: [HALO, 0, -4], back: [WINGS, 5, -15], inks: { ...cloth(R.plaster, 3), o: GOLD, h: [[R.lamp, 1], [R.bark, 2], [R.plaster, 2]][v % 3] as never, g: GOLD, w: WHITE, c: R.stone[4] } }), mirror);
export const starkeeper: Make = (v, mirror) => figure("people.starkeeper", person({ legs: GOWN, hair: [HOOD, -1, 0], front: [STAFF, -5, -14], inks: { ...cloth([R.tile, R.water, R.lacquer][v % 3], 1), o: GOLD, w: GOLD, z: GOLD, y: WHITE, b: [R.wood, 2] } }), mirror);
export const moonrabbit: Make = (v, mirror) => figure("people.moonrabbit", person({ legs: v % 2 ? HAKAMA : LEGS, hair: [LONG_EARS, -1, -2], inks: { ...cloth([R.lacquer, R.water, R.foliage][v % 3], 2), ...trousers(R.plaster, 2), o: GOLD, s: [R.plaster, 3], c: R.plaster[2], e: R.lacquer[2], w: [R.plaster, 3], r: R.lacquer[3] } }), mirror);
export const cloudsailor: Make = (v, mirror) => figure("people.cloudsailor", person({ legs: LEGS, hair: [GOGGLES, 0, 0], inks: { ...cloth([R.wood, R.water, R.lacquer][v % 3], 2), ...trousers(R.plaster, 2), o: R.bark[1], j: [R.bark, 2], y: GOLD, z: MANA } }), mirror);
export const puppet: Make = (v, mirror) => figure("people.puppet", person({ legs: LEGS, hair: [rows(`
  ....jj....
  ...jjjj...
  ..jjjjjj..
  ..oooooo..
  .jjjjjjjj.
  .......ss.
  ......sss.
`), 0, 0], inks: { ...cloth([R.lacquer, R.foliage, R.tile][v % 3], 2), ...trousers(R.wood, 3), s: [R.wood, 3], c: R.wood[1], e: MANA, o: GOLD, j: [R.tile, 1], f: R.wood[1] } }), mirror);

// What they ride

const THEME: Record<1 | 2 | 3 | 4, { hull: Ramp; s: number; trim: Ramp; light: number }> = {
  1: { hull: [R.water[1], R.water[2], R.water[3], R.water[4], R.water[5]], s: 3, trim: R.plaster, light: MANA },
  2: { hull: R.bark, s: 2, trim: R.lacquer, light: FIRE[1] },
  3: { hull: [R.lacquer[1], R.lacquer[2], R.lacquer[3], R.sand[3], R.plaster[3]], s: 2, trim: R.water, light: MANA },
  4: { hull: R.plaster, s: 3, trim: [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2]], light: GOLD },
};
const hullShape = (p: Pen, z: number, long: number, wide: number, k: 1 | 2 | 3 | 4) => {
  const { hull, s, trim } = THEME[k];
  p.field(-long, long, -wide, wide, (x, y) => (abs(y + 0.5) > wide * sqrt(max(0, 1 - ((x + 0.5) / long) ** 2)) + 0.2 ? NaN : z + 5 + ((x + 0.5) / long) ** 4 * 5), 5, (_x, _y, d) => (d === 0 ? trim[2] : d < 3 ? hull[s] : hull[max(0, s - 1)]));
};
/** Coach on runners or wheels, ship that floats, and something that flies, for each corner of the magic world. */
export const craft = (k: 1 | 2 | 3 | 4, kind: 0 | 1 | 2) => (v: number, mirror: boolean): Sprite =>
  draw(`people.craft${k}${kind}`, [1, 1], kind === 2 ? 74 : 48, mirror, [[0, 0, kind === 2 ? 30 : 12, 26]], (p, f) => {
    const { hull, s, trim, light } = THEME[k];
    const bob = [0, 1, 1, 0][f % 4];
    const cloths = [R.lacquer, R.water, R.foliage, R.lamp][(v + k) % 4] as Ramp;
    if (kind === 0) {
      if (k === 1 || k === 4) for (const y of [-6, 5]) {
        if (k === 4) for (const x of [-9, 0, 9]) p.turn(x, y, 0, 5, (t) => 4 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), R.plaster, 3);
        else p.box(-13, y, 0, 14, y + 1, 2, R.wood, 2);
      }
      else for (const x of [-8, 8]) for (const y of [-7, 6]) p.turn(x, y, 0, 6, () => 3, trim, 1);
      p.box(-12, -6, 4, 11, 6, 11, hull, s, (q, a, z) => (q !== "top" && z === 6 && a % 4 ? light : 0));
      p.box(-10, -5, 11, 5, 5, 20, hull, s, (q, a, z) => (q !== "top" && z > 12 && z < 18 && (a + 60) % 5 ? PAPER_LIT[2] : 0));
      p.turn(-2.5, 0, 20, 27, (t) => 8.5 * sqrt(max(0.04, 1 - t * t)), cloths, 3, (_t, q) => (abs((q * 2.5 + 9) % 1) < 0.15 ? GOLD : 0));
      p.turn(14, 0, 6, 11, (t) => 2 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), [light, light, WHITE], 1);
    } else if (kind === 1) {
      hullShape(p, 4 + bob, 20, 7, k);
      p.post(0, 0, 8 + bob, 36 + bob, R.wood, 2);
      p.cloth(1, -11, 12, 14 + bob, 34 + bob, (u, z) => (u > 2 + (20 - z) * 0.1 && u < 21 - sin(z * 0.3) * 2 ? (z % 7 === 0 ? cloths[1] : hypot(u - 11, z - 10) < 3.4 ? light : cloths[2]) : 0));
      p.turn(17, 0, 12 + bob, 16 + bob, () => 1.6, [light, light, WHITE], 1);
      sparks(p, 0, 0, 16, 0, 6, 6, f, [light, WHITE]);
    } else {
      p.box(-6, -4, 12 + bob, 6, 4, 19 + bob, hull, s, (q, _a, z) => (q !== "top" && z === 18 + bob ? trim[2] : 0));
      for (const [x, y] of [[-5, 3], [5, 3], [5, -3]]) p.line([x, y, 19 + bob], [x * 1.9, y * 1.9, 33 + bob], R.bark[1]);
      p.turn(0, 0, 20 + bob, 23 + bob, () => 1.6, [light, light, WHITE], 1);
      p.turn(0, 0, 28 + bob, 60 + bob, (t) => 14 * sqrt(max(0.02, 1 - (t * 1.6 - 0.72) ** 2)) * (t < 0.2 ? 0.7 + t * 1.5 : 1), cloths, 2.5, (t, q) => (Math.floor(q * 3 + 6) % 2 ? hull[4] ?? WHITE : abs(t - 0.45) < 0.05 ? light : 0));
    }
  }, { frames: 4, fps: 4, room: 24 });

export const snailcoach: Make = (v, mirror) =>
  draw("people.snailcoach", [1, 1], 46, mirror, [[-2, 6, 16, 18]], (p, f) => {
    const c = [R.lacquer, R.water, R.foliage][v % 3];
    p.field(-16, 21, -5, 5, (x, y) => (abs(y + 0.5) > 5 * sqrt(max(0, 1 - ((x - 2) / 19) ** 2)) ? NaN : 5 + sin((x + f * 2) * 0.5)), 5, (_x, _y, d) => (d > 3 ? R.sand[1] : R.sand[3]));
    p.turn(17, 0, 4, 14, (t) => 3.4 - t, R.sand, 3);
    for (const y of [-2, 2]) {
      p.line([17, y, 13], [21, y * 1.6, 20 + (f % 2)], R.sand[2]);
      p.dot(21, y * 1.6, 21 + (f % 2), R.bark[0]);
    }
    p.turn(-3, 0, 5, 29, (t) => 12 * sqrt(max(0.02, 1 - (t * 1.9 - 0.9) ** 2)), c, 2.5, (t, q) => (abs(hypot(q * 1.2, (t - 0.5) * 1.7) % 0.36 - 0.18) < 0.04 ? c[0] : hypot(q + 0.05, (t - 0.42) * 2) < 0.16 ? PAPER_LIT[2] : 0));
  }, { frames: 4, fps: 3, room: 18 });
export const pumpkincoach: Make = (v, mirror) =>
  draw("people.pumpkincoach", [1, 1], 46, mirror, [[0, 8, 16, 20]], (p, f) => {
    for (const x of [-9, 9]) for (const y of [-8, 7]) p.turn(x, y, 0, 8, () => 3.4, [R.wood[2], GOLD, GOLD], 1);
    const c = v % 2 ? R.plaster : [R.wood[1], R.lamp[0], R.lamp[0], R.lamp[1], R.lamp[2]];
    p.turn(0, 0, 5, 28, (t) => 13.5 * sqrt(max(0.05, 1 - (t * 1.8 - 0.9) ** 2)), c, 2.6, (t, q) => (abs((q * 3 + 9) % 1) < 0.13 ? c[1] : t > 0.3 && t < 0.72 && abs(q + 0.3) < 0.2 ? PAPER_LIT[2] : 0));
    p.line([0, 0, 28], [3, 1, 34], R.foliage[2]);
    p.line([1, 0, 28], [4, 1, 34], R.foliage[3]);
    p.turn(15, 0, 9, 14, () => 1.8, PAPER_LIT, 2);
    sparks(p, 0, 0, 16, 4, 20, 5, f, [GOLD, WHITE]);
  }, { frames: 4, fps: 4, room: 14 });
export const manatram: Make = (v, mirror) =>
  draw("people.manatram", [1, 1], 48, mirror, [[0, 0, 14, 28]], (p, f) => {
    const c = [R.tile, R.lacquer, R.foliage][v % 3];
    p.box(-20, -3, 1, 20, 3, 3, [MANA, MANA, MANA, MANA], 1);
    p.box(-23, -6, 4, 23, 6, 10, c, 2, (q, a, z) => (q !== "top" && z === 7 && (a + f) % 6 < 3 ? MANA : 0));
    p.box(-22, -6, 10, 20, 6, 20, c, 1, (q, a, z) => (q !== "top" && z > 11 && z < 18 && (a + 90) % 8 > 1 ? PAPER_LIT[2] : 0));
    p.box(-23, -7, 20, 21, 7, 22, [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2]], 1);
    for (const x of [-14, 0, 14]) crystal(p, x, 0, 22, 9 + (x ? 0 : 4), 2.4, GEMS[v % 3]);
  }, { frames: 4, fps: 6, room: 28 });

// Lamps, gardens and ornaments of the four corners

export const beacon = (k: 1 | 2 | 3 | 4): Make => (v, mirror) =>
  draw(`light.beacon${k}`, [1, 1], 46, mirror, [[0, 0, 24, 30]], (p, f) => {
    const { hull, s, trim, light } = THEME[k];
    if (k === 1) {
      p.box(-5, -5, 0, 5, 5, 4, hull, 2);
      crystal(p, 0, 0, 4, 20 + v * 4, 3.6, GEMS[v % 2 ? 3 : 0]);
      sparks(p, 0, 0, 7, 6, 22, 5, f, [WHITE, MANA]);
    } else if (k === 2) {
      p.turn(0, 0, 0, 16, (t) => 4 - t * 2, hull, s);
      p.turn(0, 0, 16, 21, (t) => 3 + t * 4, hull, s, (t) => (t > 0.8 ? trim[2] : 0));
      coldfire(p, 0, 0, 21, f, 1.2, [FIRE[0], FIRE[1], FIRE[2]]);
    } else if (k === 3) {
      p.turn(0, 0, 0, 14, (t) => 2.4 + sin(t * 9) * 0.6, hull, 3);
      p.turn(0, 0, 14, 19, (t) => 2 + t * 5, hull, 3, (_t, q) => (abs((q * 3 + 9) % 1) < 0.16 ? hull[1] : 0));
      orb(p, 0, 0, 18, 4.4, [light, light, WHITE], 1.4);
    } else {
      for (const [x, y, r] of [[-4, 0, 4], [4, 1, 4], [0, 3, 4.4]]) orb(p, x, y, 0, r, R.plaster, 3);
      p.post(0, 0, 6, 24, trim, 1);
      const z = 24 + [0, 1, 2, 1][f % 4];
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (abs(i) * abs(j) < 3 && abs(i) + abs(j) < 6) p.dot(i, 1, z + 6 + j, abs(i) + abs(j) < 3 ? WHITE : light);
    }
  }, { frames: 4, fps: 4 });
export const moonball: Make = (v, mirror) =>
  draw("light.moonball", [1, 1], 46, mirror, [[0, 0, 24, 34]], (p, f) => {
    p.turn(0, 0, 0, 3, () => 4, R.tile, 2);
    p.post(0, 0, 3, 14, R.tile, 3);
    const z = 16 + [0, 1, 1, 0][f % 4];
    p.turn(0, 0, z, z + 17, (t) => 8.5 * sqrt(max(0.04, 1 - (t * 2 - 1) ** 2)), PAPER_LIT, 1.6, (t, q) => (hash(round(q * 3), round(t * 5), v) > 0.72 ? PAPER_LIT[0] : v % 2 && q > 0.25 - abs(t - 0.5) ? R.tile[2] : 0));
  }, { frames: 4, fps: 2 });
export const rainbow: Make = (v, mirror) =>
  draw("light.rainbow", [3, 1], 48, mirror, [[8, 8, 14, 20], [40, 8, 14, 20], [24, 8, 32, 26]], (p) => {
    const hues = [ROSE, FIRE[1], GOLD, R.foliage[4], MANA, R.tile[4]];
    p.cloth(8, 1, 47, 2, 34, (u, z) => {
      const r = hypot(u - 22.5, z * 0.86);
      const n = Math.floor((r - 13) / 1.6);
      return n >= 0 && n < hues.length ? hues[v % 2 ? n : hues.length - 1 - n] : 0;
    });
    for (const x of [5, 43]) for (const [dx, dy, r] of [[-3, 0, 3.6], [3, 1, 3.8], [0, 3, 4.4]]) orb(p, x + dx, 8 + dy, 0, r, R.plaster, 3);
  });

/** Garden plots of ice, embers, coral and clouds. */
export const plot = (k: 1 | 2 | 3 | 4): Make => (v, mirror) =>
  draw(`decor.garden${k}`, [2, 2], 40, mirror, k === 2 ? [[16, 16, 6, 26]] : [], (p, f) => {
    const { trim, light } = THEME[k];
    p.turn(16, 16, 0, 4, () => 15, k === 2 ? R.bark : k === 1 ? R.water : k === 3 ? R.sand : R.plaster, 3);
    p.turn(16, 16, 4, 5, () => 12.4, k === 2 ? FIRE : k === 4 ? R.water : R.water, k === 2 ? 1 : 3.6, (_t, q) => ((round(q * 11) + f) % 5 === 0 ? (k === 2 ? FIRE[2] : WHITE) : 0));
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + v;
      const [x, y] = [16 + cos(a) * (i % 2 ? 7 : 4), 16 + sin(a) * (i % 2 ? 7 : 4)];
      if (k === 1) crystal(p, x, y, 4, 9 + ((i * 5 + v) % 9), 2.2, GEMS[i % 2 ? 3 : 0]);
      else if (k === 2) p.turn(x, y, 4, 9 + i * 2, (t) => 3 * (1 - t * 0.7), R.bark, 2, (t) => (t > 0.86 ? FIRE[2] : abs(t - 0.4) < 0.1 ? FIRE[1] : 0));
      else if (k === 3) {
        const c = [ROSE, R.lacquer[3], R.lamp[1]][i % 3];
        for (const [dx, h] of [[0, 12], [-3, 8], [3, 9]]) p.line([x, y, 4], [x + dx, y - dx * 0.4, 4 + h + (i % 3)], c);
      } else {
        for (const [dx, dy, r] of [[-3, 0, 3], [3, 0, 3], [0, 1, 4]]) orb(p, x + dx, y + dy, 3, r, R.plaster, 3);
        p.turn(x, y, 11, 14, () => 1.4, [light, light, WHITE], 1);
      }
    }
    if (k !== 4) for (const x of [4, 28]) p.turn(x, 16, 2, 7, () => 1.4, trim, 2);
  }, { frames: 4, fps: 4 });

export const snowglobe: Make = (v, mirror) =>
  draw("decor.snowglobe", [1, 1], 38, mirror, [[0, 0, 14, 16]], (p, f) => {
    p.turn(0, 0, 0, 5, (t) => 7 - t, R.wood, 2, (t) => (t > 0.7 ? GOLD : 0));
    p.turn(0, 0, 5, 23, (t) => 8.6 * sqrt(max(0.04, 1 - (t * 1.8 - 0.8) ** 2)), R.water, 4, (t, q) => {
      if (t < 0.28) return WHITE;
      if (v % 2 ? abs(q) < 0.4 * (0.75 - t) * 2 && t < 0.72 : abs(q) < 0.3 && t < 0.52) return v % 2 ? R.foliage[3] : t > 0.42 ? R.lacquer[2] : PAPER_LIT[2];
      return hash(round(q * 6) + f, round(t * 9) - f, 4) > 0.86 ? WHITE : hypot(q + 0.45, t - 0.8) < 0.16 ? WHITE : 0;
    });
  }, { frames: 4, fps: 2 });
export const telescope: Make = (v, mirror) =>
  draw("decor.telescope", [1, 1], 42, mirror, [], (p) => {
    for (const [x, y] of [[-6, -3], [6, -3], [0, 6]]) p.line([x, y, 0], [0, 0, 17], R.wood[1]);
    p.turn(0, 0, 16, 19, () => 2, [R.wood[2], GOLD, GOLD], 1);
    const c = v % 2 ? R.lacquer : R.tile;
    for (let i = -9; i <= 13; i++) p.turn(i * 0.8, i * 0.4, 20 + round(i * 0.7), 23 + round(i * 0.7) + (i > 7 ? 1 : 0), () => (i > 7 ? 2.6 : i < -6 ? 1.3 : 1.9), i === 8 || i === -6 ? [R.wood[2], GOLD, GOLD] : c, 2);
  });
/** Altar of the sun, above the clouds. */
export const sunaltar: Make = (v, mirror) =>
  draw("building.sunaltar", [3, 3], 90, mirror, [[24, 24, 40, 70]], (p, f) => {
    for (let i = 0; i < 12; i++) orb(p, 24 + cos((i / 12) * PI * 2 + 0.3) * 19, 24 + sin((i / 12) * PI * 2 + 0.3) * 19, 0, 5, R.plaster, 3);
    p.turn(24, 24, 3, 8, () => 19, R.plaster, 3, (t) => (t > 0.7 ? GOLD : 0));
    p.turn(24, 24, 8, 13, () => 13, R.plaster, 3);
    for (const [x, y] of [[13, 13], [35, 13], [13, 35], [35, 35]]) {
      p.turn(x, y, 8, 34, () => 2.2, R.plaster, 3);
      p.turn(x, y, 34, 38, () => 3, [R.wood[2], R.lamp[0], R.lamp[1]], 2);
    }
    const z = 26 + [0, 1, 2, 1][f % 4];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2 + (f / 4) * (PI / 6);
      p.line([24 + cos(a) * 12, 24, z + 10 + sin(a) * 12], [24 + cos(a) * (i % 2 ? 17 : 20), 24, z + 10 + sin(a) * (i % 2 ? 17 : 20)], GOLD);
    }
    orb(p, 24, 24, z, 10, v % 2 ? [FIRE[0], FIRE[1], FIRE[2]] : [R.lamp[1], GOLD, WHITE], 1.4);
  }, { frames: 4, fps: 4 });

/** A star that fell and waits for somebody to pick it up. */
export const fallen: Make = (_v, mirror) =>
  draw("fx.fallen", [1, 1], 40, mirror, [[0, 0, 12, 20]], (p, f) => {
    const z = 13 + [0, 1, 2, 1][f % 4];
    for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) {
      const [a, b] = [abs(i) * 0.7, abs(j) * 0.7];
      if (a * b < 5 && a + b < 8) p.dot(i * 0.5, -i * 0.5, z + j, a + b < 3 ? WHITE : a + b < 6 ? GOLD : R.lamp[2]);
    }
    p.turn(0, 0, 0, 1, () => 4, [GOLD, GOLD, GOLD], 1, (t, q) => (hash(round(q * 9), f, 2) > 0.5 ? WHITE : 0));
    sparks(p, 0, 0, 9, 2, 26, 7, f, [GOLD, WHITE, MANA]);
  }, { frames: 4, fps: 5 });
