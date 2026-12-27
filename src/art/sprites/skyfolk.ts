import type { Sprite } from "../canvas";
import { figure, lay, rows, type Ink, type Inks, type Rows } from "../figure";
import { FIRE, PAPER_LIT, R } from "../palette";
import { orb, sparks } from "./glade";
import { BOWS, crown, FLUFF, GILT, MAIN, puff, SPARK, TRIM, WHITE, type Sky } from "./heavens";
import { draw, type Ramp } from "./homes";
import { crystal, GEMS, GOLD, MANA, ROSE } from "./moon";
import { ARMOUR, BOB, BUN, cloth, GOWN, HAKAMA, LEGS, person, TOPKNOT, trousers } from "./people";
import { beast, float, HALO, HOOD, SHORT_LEGS, STAFF, TAIL, WINGS } from "./plenty";

/** Who lives above the clouds, what carries them, and the animals of the sky. */

type Make = (variant: number, mirror: boolean) => Sprite;
type Held = [part: Rows, x: number, y: number];
const { sin, cos, PI, hypot, abs, sqrt, max, floor, round } = Math;

// Hats and hair

export const PUFFS = rows(`
  ...ww.www..
  .wwwwwwwww.
  wwwwwwwwwww
  wwwwwwwwwww
  .w.....wwww
  .......www.
  ........w..
`);
export const CIRCLET = rows(`
  .g..g..g..
  .gg.g.gg..
  .ggrgrggg.
  .hhhhhhhhh
  hhhhhhhhhh
  h.....hhhh
  ......hhhh
  ......hhh.
`);
export const WINGED = rows(`
  .......w...
  .....www...
  ..gggwww...
  .ggggwwwg..
  gggggggggg.
  gg.....ggg.
  .......ggg.
  .......gg..
`);
export const HORNS = rows(`
  .y.....y..
  .yy...yy..
  .hyhhhyhh.
  hhhhhhhhhh
  hhhhhhhhhh
  h.....hhhh
  ......hhh.
`);
export const POINTED = rows(`
  .......kk..
  .....kkk...
  ....kkgk...
  ...kgkkkk..
  ...kkkkgk..
  .ggggggggg.
  kkkkkkkkkkkk
  ......hhh.
  ......hh..
`);
export const BRIM = rows(`
  ....yyyy....
  ...yyyyyy...
  ..rrrrrrrr..
  yyyyyyyyyyyy
  .yyyyyyyyyy.
  .......hhh..
  .......hh...
`);
export const TOQUE = rows(`
  ..wwwwwww.
  .wwwwwwwww
  .wwwwwwwww
  ..wwwwwww.
  ..wwwwwww.
  ......hhh.
  ......hh..
`);
export const CAP = rows(`
  ...kkkkk..
  ..kkkgkkk.
  .kkkkkkkkk
  ggggghhhhh
  ......hhh.
  ......hh..
`);
export const CRESCENT = rows(`
  ...gg.....
  ..gg...hhh
  ..ggg.ghhh
  ...ggghhh.
  .hhhhhhhh.
  hhhhhhhhhh
  h.....hhhh
  ......hhhh
  .....hhhh.
`);
export const SUN = rows(`
  ....z..z..z....
  .z..........z..
  ....zzzzzzz....
  ...zyyyyyyyz...
  z.zyyyyyyyyyz.z
  ..zyyyyyyyyyz..
  ..zyyyyyyyyyz..
  z.zyyyyyyyyyz.z
  ..zyyyyyyyyyz..
  ...zyyyyyyyz...
  ....zzzzzzz....
`);

// What they hold

export const HORN = rows(`
  gg......
  .ggg....
  .gggggg.
  .ggg..gg
  gg......
`);
export const BRUSH = rows(`
  .z...
  zyz..
  .xx..
  ..n..
  ..n..
  ...n.
  ...n.
  ...n.
  ....n
  ....n
  ....n
  .....
`);
export const RIBBONS = rows(`
  zz......................yy
  .zzz..................yyy.
  ...zzz..............yyy...
  .....zz............yy.....
  ....zz..............yy....
  ...zz................yy...
  ....zzz............yyy....
  ......zz..........yy......
`);
export const SCROLL = rows(`
  nnnnnnn
  .wwwww.
  .wzwzw.
  .wwwww.
  .wzzww.
  .wwwww.
  nnnnnnn
`);
export const ROD = rows(`
  .nnnn.......
  .m...nn.....
  .m.....n....
  .m......n...
  .m.......n..
  .m........n.
  .z.........n
  zyz.........
  .z..........
`);
export const DRUM = rows(`
  .rrrrr.
  rwwwwwr
  rwzzwwr
  rwwzzwr
  rwwwwwr
  .rrrrr.
`);
export const PARASOL = rows(`
  .......z.......
  ....zzzyyyy....
  ..zzzzzyyyyyy..
  .zzzzwwwwyyyyy.
  zz.zz.wnw.yy.yy
  .......n.......
  .......n.......
  .......n.......
  .......n.......
  .......n.......
  .......n.......
  .......n.......
`);
export const CROOK = rows(`
  .nnn.
  n...n
  n...n
  ....n
  ...nn
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
  ...n.
`);
export const CAN = rows(`
  .....nnn.
  z...n...n
  .nn.jjjjn
  z.nnjjjj.
  ....jjjj.
  z...jjjj.
`);
export const TRAY = rows(`
  .ww..ww...
  wwwwwwww..
  nnnnnnnnnn
`);
export const LANCE = rows(`
  .v.
  vvv
  .v.
  ${".n.\n  ".repeat(22)}.n.
`);
export const HARP = rows(`
  ggg......
  g.zggg...
  g.z.z.gg.
  g.z.z.zg.
  g.z.z.zg.
  gg.zz.g..
  .gg.zg...
  ..ggg....
`);
export const BALLOON = rows(`
  .zzz.
  zwzzz
  zzzzz
  zzzzz
  .zzz.
  ..m..
  ..m..
  .m...
  .m...
  ..m..
  ..m..
  ..m..
`);
export const REEL = rows(`
  ggggg
  .zzz.
  .yyy.
  .zzz.
  ggggg
`);
export const FAN = rows(`
  ..zz.zz..
  .zzwzwzz.
  zzwzzzwzz
  .zzzzzzz.
  ..zz.zz..
  ....n....
  ....n....
`);
export const BAG = rows(`
  j.....
  .j....
  ..jjjj
  ..jggj
  ..jjjj
`);
export const BOW = rows(`
  .nn...
  nm....
  n.m...
  n..m..
  n...m.
  n..m..
  n.m...
  nm....
  .nn...
`);
export const LAMP = rows(`
  .nnnnn.
  .n.....
  zzz....
  yyy....
  zzz....
`);
export const BOLT = rows(`
  .....z.
  ....zy.
  ...zy..
  ..zyyy.
  ....zy.
  ...zy..
  ..zy...
  ..n....
`);
export const KITE = rows(`
  .....z......
  ....zzy.....
  ...zzzyy....
  ..zzzzyyy...
  ...yyyzz....
  ....yyz.....
  .....y......
  .....m......
  ......m.....
  ......m.....
  .......m....
  .......m....
  ........m...
  ........m...
  .........m..
  .........m..
  ..........m.
`);
export const CAPE = rows(`
  ...qqqqqq..
  ..qqqqqqqq.
  ..qqqqqqqqq
  ..qqqqqqqqq
  ..qqqqqqqqq
  ..qqqqqqqqq
  ...qqqqqqqq
`);

/** Hair of the sky people: gold, blue, rose, silver, brown and black. */
export const HAIR: Ink[] = [[R.lamp, 1], [R.water, 3], [R.lacquer, 3], [R.plaster, 2], [R.wood, 2], [R.tile, 1]];
export const DRESS: (readonly number[])[] = [R.lacquer, R.water, R.lamp, R.foliage, R.tile, R.stone];

/** Somebody from above the clouds, in one of three outfits. */
export const folk = (key: string, o: { legs: Rows[]; hair: Held; torso?: Rows; front?: Held; back?: Held; dress?: [number, number][]; low?: readonly number[]; inks?: Inks }): Make => (v, mirror) => {
  const [ramp, s] = (o.dress ?? [[0, 2], [1, 2], [3, 2]])[v % (o.dress?.length ?? 3)];
  return figure(`people.${key}`, person({
    legs: o.legs, hair: o.hair, torso: o.torso, front: o.front, back: o.back,
    inks: { ...cloth(DRESS[ramp], s), ...trousers(o.low ?? R.plaster, 2), o: GOLD, h: HAIR[(v * 2 + key.length) % 6], g: GOLD, w: WHITE, n: [R.wood, 1], z: MANA, y: WHITE, x: GOLD, m: R.stone[3], ...o.inks },
  }), mirror);
};
export const TEND: [number, number][] = [[2, 2], [0, 3], [1, 3]];
export const FOLK = {
  herald: ["Dawn herald", folk("herald", { legs: GOWN, hair: [HALO, 0, -4], back: [WINGS, 5, -15], front: [HORN, -7, -11], dress: [[0, 2], [2, 2], [1, 2]] })],
  sunpriest: ["Sun priest", folk("sunpriest", { legs: GOWN, hair: [BOB, 0, 0], back: [SUN, -1, -24], dress: [[2, 2], [0, 1], [2, 3]], inks: { z: FIRE[1], y: GOLD } })],
  painter: ["Rainbow painter", folk("painter", { legs: LEGS, hair: [CAP, 0, 0], front: [BRUSH, -4, -13], low: R.water, inks: { z: ROSE, y: FIRE[1] } })],
  ribbondancer: ["Ribbon dancer", folk("ribbondancer", { legs: GOWN, hair: [BUN, 0, 0], back: [RIBBONS, -7, -13], dress: TEND, inks: { z: [R.lacquer, 3], y: [R.water, 4] } })],
  stargazer: ["Star reader", folk("stargazer", { legs: GOWN, hair: [POINTED, -1, -2], front: [SCROLL, -4, -8], dress: [[4, 1], [1, 1], [0, 1]], inks: { z: R.stone[1] } })],
  starfisher: ["Star fisher", folk("starfisher", { legs: LEGS, hair: [HOOD, -1, 0], front: [ROD, -10, -14], dress: [[4, 2], [1, 2], [5, 2]], low: R.tile, inks: { w: [R.water, 3], z: GOLD } })],
  drummer: ["Thunder drummer", folk("drummer", { legs: HAKAMA, hair: [HORNS, 0, 0], front: [DRUM, -2, -7], dress: [[5, 2], [0, 1], [4, 2]], low: R.stone, inks: { y: GOLD, z: R.lacquer[2], r: [R.lacquer, 2], h: [R.plaster, 3], s: [R.water, 4], c: R.water[3] } })],
  raincaller: ["Rain caller", folk("raincaller", { legs: GOWN, hair: [BOB, 0, 0], front: [PARASOL, -7, -24], dress: [[1, 3], [5, 3], [4, 3]], inks: { z: [R.water, 3], y: [R.water, 4], w: WHITE } })],
  shepherd: ["Cloud shepherd", folk("shepherd", { legs: LEGS, hair: [BRIM, -1, 0], front: [CROOK, -4, -15], low: R.wood, inks: { y: [R.sand, 3], r: [R.lacquer, 2] } })],
  waterer: ["Cloud gardener", folk("waterer", { legs: LEGS, hair: [BRIM, -1, 0], front: [CAN, -7, -8], dress: [[3, 3], [0, 3], [2, 2]], low: R.water, inks: { y: [R.sand, 3], r: [R.foliage, 3], j: [R.tile, 4] } })],
  baker: ["Cloud baker", folk("baker", { legs: LEGS, hair: [TOQUE, 0, 0], front: [TRAY, -6, -9], dress: [[0, 3], [1, 4], [2, 3]], low: R.stone, inks: { w: [R.plaster, 3] } })],
  skyguard: ["Winged guard", folk("skyguard", { legs: HAKAMA, torso: ARMOUR, hair: [WINGED, 0, -1], back: [WINGS, 5, -15], front: [LANCE, -3, -20], dress: [[2, 2], [1, 3], [5, 3]], low: R.tile, inks: { v: [R.tile, 4], g: [R.lamp, 1] } })],
  skyqueen: ["Queen of the clouds", folk("skyqueen", { legs: GOWN, hair: [CIRCLET, 0, -1], back: [CAPE, 2, -8], front: [STAFF, -5, -14], dress: [[0, 3], [1, 4], [5, 4]], inks: { q: [R.lacquer, 1], z: ROSE, b: [R.lamp, 1], r: ROSE } })],
  skyking: ["King of the clouds", folk("skyking", { legs: HAKAMA, hair: [CIRCLET, 0, -1], back: [CAPE, 2, -8], front: [STAFF, -5, -14], dress: [[1, 1], [0, 1], [4, 1]], low: R.tile, inks: { q: [R.water, 1], b: [R.lamp, 1], r: MANA, c: [R.plaster, 3] } })],
  harpist: ["Harpist", folk("harpist", { legs: GOWN, hair: [BUN, 0, 0], front: [HARP, -5, -10], dress: TEND })],
  cloudchild: ["Cloud child", folk("cloudchild", { legs: LEGS, hair: [PUFFS, -1, -1], front: [BALLOON, -4, -19], low: R.water, inks: { w: [R.plaster, 3], z: [R.lacquer, 3] } })],
  weaver: ["Weaver of light", folk("weaver", { legs: GOWN, hair: [TOPKNOT, 0, 0], front: [REEL, -3, -6], dress: [[3, 2], [1, 2], [0, 2]], inks: { z: [R.lacquer, 3], y: MANA } })],
  skypost: ["Sky postman", folk("skypost", { legs: LEGS, hair: [CAP, 0, 0], back: [WINGS, 5, -15], front: [BAG, 1, -7], dress: [[1, 2], [0, 2], [3, 2]], low: R.stone, inks: { j: [R.wood, 2] } })],
  windmonk: ["Wind monk", folk("windmonk", { legs: GOWN, hair: [rows("..ssssss.\n.ssssssss\n..ssssss."), 0, 1], front: [FAN, -7, -10], dress: [[2, 1], [0, 2], [3, 2]], inks: { z: [R.foliage, 4] } })],
  archer: ["Feather archer", folk("archer", { legs: LEGS, hair: [WINGED, 0, -1], front: [BOW, -3, -11], dress: [[3, 1], [5, 2], [4, 2]], low: R.sand, inks: { g: [R.wood, 2] } })],
  moonmaiden: ["Moon maiden", folk("moonmaiden", { legs: GOWN, hair: [CRESCENT, -1, -1], front: [LAMP, -5, -9], dress: [[4, 3], [5, 4], [1, 4]], inks: { h: [R.tile, 1], z: PAPER_LIT[2] } })],
  stormknight: ["Storm knight", folk("stormknight", { legs: HAKAMA, torso: ARMOUR, hair: [HORNS, 0, 0], back: [CAPE, 2, -8], front: [BOLT, -6, -14], dress: [[5, 2], [4, 1], [1, 1]], low: R.stone, inks: { y: GOLD, h: [R.stone, 2], z: GOLD, q: [R.water, 2] } })],
  cloudspirit: ["Cloud spirit", folk("cloudspirit", { legs: TAIL, hair: [PUFFS, -1, -1], dress: [[5, 4], [1, 5], [0, 3]], inks: { w: [R.plaster, 3], z: [R.plaster, 3], y: [R.water, 5], s: [R.plaster, 3], c: ROSE, o: [R.water, 5] } })],
  kiteflyer: ["Kite flyer", folk("kiteflyer", { legs: LEGS, hair: [TOPKNOT, 0, 0], front: [KITE, -13, -23], low: R.tile, inks: { z: [R.lacquer, 2], y: GOLD } })],
} as const satisfies Record<string, readonly [string, Make]>;

// What carries them

const PAINT: Ramp[] = [R.lacquer, R.water, R.foliage, [R.wood[1], R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2]]];
/** Coach on clouds, ship and glider of a province. */
export const craft = (k: Sky, kind: "coach" | "ship" | "wing"): Make => (v, mirror) =>
  draw(`people.sky${kind}${k}`, [1, 1], 62, mirror, [[14, 0, 12, 22]], (p, f) => {
    const bob = [0, 1, 1, 0][f % 4];
    const c = PAINT[(v + k) % 4];
    const glow = [SPARK[k], SPARK[k], WHITE];
    if (kind === "coach") {
      for (const [x, y] of [[-8, -4], [0, -5], [8, -4], [-8, 4], [0, 5], [8, 4]]) puff(p, k, x, y, bob, 3.4);
      p.box(-11, -6, 6 + bob, 11, 6, 10 + bob, TRIM[k], 2);
      p.box(-9, -5, 10 + bob, 8, 5, 20 + bob, c, 2, (q, a, z) => (q !== "top" && z > 12 + bob && z < 18 + bob && (a + 60) % 6 > 1 ? PAPER_LIT[2] : 0));
      crown(p, k, -0.5, 0, 20 + bob, 6.5, 16, v, f);
      p.line([11, 0, 8 + bob], [17, 0, 11 + bob], TRIM[k][1]);
      orb(p, 18, 0, 9 + bob, 2.6, glow, 1.2);
    } else if (kind === "ship") {
      const long = 20;
      p.field(-long, long, -7, 7, (x, y) => (abs(y + 0.5) > 7 * sqrt(max(0, 1 - ((x + 0.5) / long) ** 2)) + 0.2 ? NaN : 11 + bob + ((x + 0.5) / long) ** 4 * 6), 6, (x, _y, d) => (d === 0 ? c[3] : d === 1 ? TRIM[k][2] : k === 2 ? BOWS[(d + (x >> 3) + 12) % 6] : MAIN[k][d < 4 ? 2 : 1]));
      for (const x of [-10, 0, 10]) puff(p, k, x, 5, 1 + bob, 3.4);
      const masts = k === 1 || k === 4 ? [-7, 6] : [0];
      for (const m of masts) {
        p.post(m, 0, 12 + bob, 44 + bob, R.wood, 2);
        const [wide, high] = masts.length > 1 ? [6, 22] : [12, 26];
        p.cloth(1, m - wide, m + wide, 17 + bob, 17 + high + bob, (u, z) => {
          const [a, b] = [abs(u - wide) / wide, z / high];
          // Fans, a rainbow arch, a star and torn storm sails.
          if (k === 1) return a > 1 - (1 - b) * 0.5 ? 0 : z % 6 === 0 ? R.wood[1] : c[2 + ((z >> 1) % 2)];
          if (k === 2) return hypot(a, b) > 1 ? 0 : BOWS[floor(hypot(a, b) * 6) % 6];
          if (k === 3) return a + b * 0.8 > 1.05 ? 0 : (u * 5 + z * 3) % 13 === 0 ? GOLD : hypot(u - wide, z - 9) < 3 ? GOLD : R.tile[1 + (z % 7 ? 0 : 1)];
          return a > 0.92 || z < (u % 4) ? 0 : abs(u - wide - ((z >> 2) % 2)) < 1 ? GOLD : R.stone[z % 5 ? 3 : 2];
        });
      }
      orb(p, 18, 0, 17 + bob, 2, glow, 1);
    } else {
      // Gliders: wings spread over a slim body.
      const z = 20 + bob * 2;
      const flap = [0, 2, 3, 1][f % 4];
      p.field(-7, 5, -19, 19, (x, y) => {
        const b = abs(y + 0.5) / 19;
        return x < -7 + b * 5 || x > 5 - b * 4 ? NaN : z + 3 + b * flap * 1.6 + (k === 4 ? 0 : b * 3);
      }, 1, (x, y) => (k === 2 ? BOWS[floor((x + 7) / 2) % 6] : k === 3 ? ((x * 7 + y * 5) % 17 === 0 ? GOLD : R.tile[abs(y) % 6 ? 2 : 3]) : abs(y) % 6 === 0 ? c[1] : x < -4 ? c[3] : k === 1 ? c[2] : R.stone[3]));
      p.turn(0, 0, z, z + 6, () => 3, MAIN[k], 2);
      p.box(-11, -2, z + 1, 11, 2, z + 5, c, 2);
      orb(p, 11, 0, z, 2.8, TRIM[k], 2.4);
      p.dot(13, 2, z + 3, R.bark[0]);
      p.box(-15, -4, z + 3, -10, 4, z + 5, c, 3);
      sparks(p, -14, 0, 5, z - 6, 8, 6, f, [SPARK[k], WHITE]);
    }
  }, { frames: 4, fps: 3, room: 20 });

export const swanboat: Make = (v, mirror) => draw("people.swanboat", [1, 1], 48, mirror, [], (p, f) => {
  const b = [0, 1, 1, 0][f % 4];
  const c = [R.plaster, R.lacquer, R.water][v % 3];
  p.field(-15, 13, -8, 8, (x, y) => (hypot((x + 1) / 14, y / 8) > 1 ? NaN : 8 + b + max(0, -x - 6) * 0.7), 6, (x, _y, d) => (d ? (((x + 30) >> 2) + (d >> 1)) % 3 ? c[3] : c[2] : R.lacquer[2]));
  for (let i = 0; i < 12; i++) p.turn(11 + sin(i * 0.36) * 3, 0, 8 + b + i * 1.6, 11 + b + i * 1.6, () => 2.2 - i * 0.05, c, 3);
  orb(p, 11, 0, 25 + b, 3.2, c, 3);
  p.box(13, -1, 27 + b, 17, 1, 29 + b, R.lamp, 1);
  p.dot(13, 3, 29 + b, R.bark[0]);
  for (const y of [-3, 3]) p.turn(-3, y, 9 + b, 15 + b, () => 1.8, [R.lacquer, R.water][y > 0 ? 1 : 0], 2);
}, { frames: 4, fps: 2, room: 18 });
export const comet: Make = (v, mirror) => draw("people.comet", [1, 1], 48, mirror, [[8, 0, 16, 34]], (p, f) => {
  const b = 9 + [0, 1, 2, 1][f % 4];
  const c = [GOLD, MANA, ROSE][v % 3];
  for (let i = 0; i < 60; i++) {
    const t = i / 60;
    p.dot(5 - t * 30, sin(i * 2.4) * 6 * (1 - t), b + 6 + cos(i * 2.4) * 5 * (1 - t), i % 3 ? c : WHITE);
    p.dot(4 - t * 26, sin(i * 1.7) * 4 * (1 - t), b + 6 + cos(i * 1.7) * 4 * (1 - t), i % 2 ? c : WHITE);
  }
  orb(p, 7, 0, b, 7, [R.tile[2], c, WHITE], 1.3);
  p.box(-1, -4, b + 9, 7, 4, b + 13, R.lacquer, 2);
}, { frames: 4, fps: 6, room: 22 });
export const paperbird: Make = (v, mirror) => draw("people.paperbird", [1, 1], 48, mirror, [], (p, f) => {
  const z = 16 + [0, 1, 2, 1][f % 4];
  const c = PAINT[v % 4];
  const up = [9, 5, 1, 5][f % 4];
  p.field(-6, 7, -18, 18, (x, y) => { const b = abs(y + 0.5) / 18; return x < -6 + b * 7 || x > 7 - b * 5 ? NaN : z + 2 + b * up; }, 1, (_x, y) => (y < 0 ? WHITE : abs(y) % 7 === 0 ? c[1] : c[3]));
  for (let i = 0; i < 11; i++) p.box(6 + i, -1, round(z + i), 8 + i, 1, round(z + 3 + i * 0.7), c, 2);
  for (let i = 0; i < 9; i++) p.box(-8 - i, -1, round(z + i * 1.2), -6 - i, 1, round(z + 2 + i * 1.2), c, 3);
  p.turn(0, 0, z - 4, z + 4, (t) => t * 4, R.plaster, 3);
}, { frames: 4, fps: 4, room: 20 });
export const cloudtram: Make = (v, mirror) => draw("people.cloudtram", [1, 1], 48, mirror, [[14, 0, 12, 24]], (p, f) => {
  const b = [0, 1, 1, 0][f % 4];
  for (const x of [-14, -5, 4, 13]) for (const y of [-4, 4]) puff(p, 2, x, y, 0, 3.2);
  p.box(-19, -6, 6 + b, 18, 6, 22 + b, PAINT[v % 4], 2, (q, a, z) => (q === "top" ? 0 : z === 9 + b ? WHITE : z > 12 + b && z < 19 + b && (a + 60) % 6 > 1 ? PAPER_LIT[2] : 0));
  p.field(-20, 19, -7, 7, (_x, y) => 22 + b + 4 * sqrt(max(0, 1 - ((y + 0.5) / 7) ** 2)), 2, (x, _y, d) => (d ? GOLD : BOWS[((x + 40) >> 2) % 6]));
}, { frames: 4, fps: 3, room: 22 });

// Animals

export const pick = (v: number, ...of: Ink[]) => of[v % of.length];
export const puppy: Make = (v, mirror) => beast("animal.cloudpuppy", [`
  ...bbbbb.........
  .ddbbbbbdd.....bb
  .ddebbebdd....bbb
  .ddbbnbbdd....bb.
  ...bbrbb.b.bb.b..
  ...bbbbbbbbbbbbb.
  ...bbbbbbbbbbbbb.
  ....bbb.bbbb.bb..
`, `
  ...bbbbb......bb.
  .ddbbbbbdd....bbb
  .ddebbebdd.....bb
  .ddbbnbbdd....bb.
  ...bbbbb.b.bb.b..
  ...bbbbbbbbbbbbb.
  ...bbbbbbbbbbbbb.
  ....bbb.bbbb.bb..
`], SHORT_LEGS, 15, { b: pick(v, [R.plaster, 3], [R.sakura, 5], [R.water, 5]), d: pick(v, [R.water, 4], [R.lacquer, 3], [R.water, 3]), r: ROSE }, 3)(v, mirror);
export const lion: Make = (v, mirror) => beast("animal.sunlion", [`
  ..z.zz.z...............
  .zyzyyzyz..............
  zyyyyyyyyz...........z.
  .ybbbbbyyyz.........zyz
  zbebbebyyybbbbbbbb...b.
  .bbnbbbyyybbbbbbbbbb.b.
  zybwwbbyyybbbbbbbbbbbb.
  .zybbbyyybbbbbbbbbbbb..
  ..zyyyyyzbbbbbbbbbbbb..
  ...z.zz.bbbbb..bbbbbb..
`], ["\n  .......bbb.....bbb.\n  .......bb......bb..\n  ......dbb.....dbb..\n", "\n  .....bbb.bb...bbbb.\n  .....bb...bb.bb.bb.\n  ....dbb..dbb.b..dbb\n", "\n  .......bbbb...bbb..\n  ........bbb...bb...\n  .......dbb...dbb...\n"], 12, { b: pick(v, [R.lamp, 1], [R.plaster, 2]), y: pick(v, [R.lamp, 0], [R.lacquer, 3]), z: FIRE[1], d: [R.wood, 2] })(v, mirror);
export const stardeer: Make = (v, mirror) => beast("animal.stardeer", [`
  z...z..z............
  .g.gz.gg............
  ..gg.gg.............
  ...ggg..............
  ..bbbb..............
  .bebbbb.............
  nbbbbbb.............
  ....bbbb............
  ....bbbbbbbbbbbb....
  ....bbzbbbbzbbbbbw..
  .....bbbbzbbbbzbbw..
  .....bbbbbbbbbbbb...
  .....bbbb...bbbbb...
`], ["\n  .....b..b....b.b...\n  .....b..b....b.b...\n  .....b..b....b.b...\n  .....z..z....z.z...\n", "\n  ....b...b...b...b..\n  ....b....b..b...b..\n  ...b.....b.b.....b.\n  ...z.....z.z.....z.\n", "\n  ......bb.....bb....\n  ......bb.....bb....\n  ......bb.....bb....\n  ......zz.....zz....\n"], 14, { b: pick(v, [R.tile, 2], [R.water, 2], [R.stone, 2]), g: GOLD, z: GOLD })(v, mirror);
export const goat: Make = (v, mirror) => beast("animal.thundergoat", [`
  .yy.................
  .y.yy...............
  ..bbyy..............
  .bebbb..............
  nbbbbbbb.bbb.bb.....
  .wbbbbbbbbbbbbbbb...
  .w.bbbbbbbbbbbbbbb..
  .w.bbbbbbbbbbbbbbb..
  ...bbbbbbbbbbbbbb...
  ....bbbbb..bbbbb....
`], ["\n  ....bb.b....bb.b..\n  ....b..b....b..b..\n  ....z..z....z..z..\n", "\n  ...bb..b...bb..bb.\n  ...b....b..b....b.\n  ..z.....z.z.....z.\n", "\n  .....bbb.....bbb..\n  ......bb......bb..\n  ......zz......zz..\n"], 14, { b: pick(v, [R.stone, 3], [R.tile, 3]), y: GOLD, z: GOLD, w: WHITE })(v, mirror);
export const parrot: Make = (v, mirror) => float("animal.rainbowparrot", [rows(`
  ..rrr..........
  .rwrrr...bb....
  nnrrrrr.bbbg...
  .nrrrooobbbgg..
  ...roooyyybbg..
  ....ooyyyggg...
  .....yyygg.....
  .......bbvvvv..
  .........vvvvvv
`), rows(`
  ..rrr..........
  .rwrrr.........
  nnrrrrr........
  .nrrroooo......
  ...roooyyyy....
  ....ooyyyggbb..
  .....yygggbbb..
  .......gbbvvv..
  ........bbvvvvv
`)], { r: pick(v, [R.lacquer, 2], [R.water, 3]), o: FIRE[1], y: GOLD, g: [R.foliage, 4], b: MANA, v: pick(v, [R.water, 2], [R.lacquer, 2]), n: R.lamp[0] }, 15)(v, mirror);
const LONG = (d: number) => rows(`
  ...yy.y.................................
  ..yyyy..................................
  .bbbbbbz......${d ? "........" : ".zzzzz.."}........${d ? ".zzz..." : "......."}...
  bbebbbbzz....${d ? "zzzzz...." : "zbbbbbz.."}......${d ? "zzbbbzz." : "zzzz...."}...
  nbbbbbbbz...${d ? "zbbbbbz..." : "zbbbbbbbz."}....${d ? "zbbbbbbbz" : "zbbbbzz.."}...
  .wwbbbbbbzzzbbbb${d ? "bbbbz." : "wwbbbz"}...zbbbb${d ? "wwbbbz" : "bbbbbz"}..z
  m..wbbbbbbbbbbww${d ? "wbbbbbz" : "..wbbbz"}zbbbbw${d ? "...wbbz" : "wwwwbbz"}zz
  .m..wwbbbbbbww..${d ? "..wbbbb" : "...wbbb"}bbbww.${d ? "....wbb" : "....wbb"}bz
  .....wwwwwww....${d ? "...wwbb" : "....wbb"}www...${d ? ".....ww" : ".....ww"}w.
`);
export const dragon: Make = (v, mirror) => float("animal.skydragon", [LONG(0), LONG(1)], { b: pick(v, [R.foliage, 3], [R.lacquer, 2], [R.water, 3]), z: pick(v, GOLD, GOLD, WHITE), y: GOLD, w: [R.sand, 4], m: GOLD }, 14)(v, mirror);
export const jelly: Make = (v, mirror) => float("animal.skyjelly", [rows(`
  ....bbbbb....
  ..bbbbbbbbb..
  .bbwbbbbwbbb.
  .bbbbbbbbbbb.
  bbebbbbbebbbb
  bbbbbbbbbbbbb
  zzzzzzzzzzzzz
  .d..d..d..d..
  .d..d..d..d..
  ..d..d..d..d.
  ..d..d..d..d.
  .d..d..d..d..
  .d..d.....d..
  .....d.......
`), rows(`
  .............
  ...bbbbbbb...
  .bbbbbbbbbbb.
  bbwbbbbbwbbbb
  bbebbbbbebbbb
  bbbbbbbbbbbbb
  zzzzzzzzzzzzz
  ..d..d..d..d.
  ..d..d..d..d.
  .d..d..d..d..
  .d..d..d..d..
  ..d..d..d..d.
  ..d.....d....
  .............
`)], { b: pick(v, [R.lacquer, 3], [R.water, 4], [R.lamp, 2]), d: pick(v, ROSE, MANA, GOLD), z: WHITE }, 12)(v, mirror);
export const manta: Make = (v, mirror) => float("animal.cloudmanta", [rows(`
  ..........bbbb..........
  ........bbbbbbbb........
  ..bbb.bbbbzbbzbbbb.bbb..
  bbbbbbbbbbbbbbbbbbbbbbbb
  ..bebbbzbbbbbbbbzbbbbbdd
  .....wwwwwbbbbbbbbb...d.
  ........wwwwbbbb.....d..
`), rows(`
  bb....................bb
  bbbb....bbbbbbbb....bbbb
  .bbbbbbbbbzbbzbbbbbbbbb.
  ..bbbbbbbbbbbbbbbbbbbb..
  ..bebbbzbbbbbbbbzbbbb.dd
  ...wwwwwwwbbbbbbbb....d.
  ........wwwwbbbb.....d..
`)], { b: pick(v, [R.tile, 3], [R.water, 3], [R.lacquer, 3]), d: R.tile[2], z: WHITE }, 15)(v, mirror);
export const butterfly: Make = (v, mirror) => float("animal.sunbutterfly", [rows(`
  zz.........zz
  zyyz.....zyyz
  zybyyz.zyybyz
  .zybbyeybbyz.
  .zyyyyeyyyyz.
  ..zyyyeyyyz..
  .zybbzezbbyz.
  .zyyz.e.zyyz.
  ..zz.....zz..
`), rows(`
  ...zz...zz...
  ...zyz.zyz...
  ...zyyzyyz...
  ...zbyeybz...
  ...zyyeyyz...
  ...zyyeyyz...
  ...zbyeybz...
  ....zyezyz...
  .....z.z.....
`)], { z: pick(v, FIRE[0], R.water[2], R.lacquer[2]), y: pick(v, GOLD, MANA, ROSE), b: WHITE }, 16)(v, mirror);
export const starturtle: Make = (v, mirror) => beast("animal.starturtle", [`
  .......dddddd.....
  .....ddddgdddddd..
  ....ddgdddddgdddd.
  .bbbdddddgddddddd.
  bebbddgdddddgddddd
  bbbbdddddddddddddd
  ..bbwwwwwwwwwwwww.
`], ["\n  .....bb.....bb..\n  ....bbb....bbb..\n", "\n  ....bb.....bbb..\n  ...bbb......bbb.\n", "\n  ......bb...bb...\n  .....bbb..bbb...\n"], 15, { b: pick(v, [R.foliage, 3], [R.water, 4]), d: pick(v, [R.tile, 1], [R.water, 1]), g: GOLD, w: [R.sand, 3] })(v, mirror);
export const elephant: Make = (v, mirror) => beast("animal.cloudelephant", [`
  ....bbbbb.................
  ..bbbbbbddd..bbbbbbb......
  .bbbbbbddddddbbbbbbbbbb...
  .bbebbbddddddbbbbbbbbbbb..
  .bbbbbbddddddbbbbbbbbbbbb.
  bbbbbbbddddddbbbbbbbbbbbbb
  bbwwbbbbddddbbbbbbbbbbbb.b
  bb...bbbbddbbbbbbbbbbbbb.b
  bb....bbbbbbbbbbbbbbbbbb..
  bb.....bbbbbbbbbbbbbbbbb..
  .bb....bbbbbb...bbbbbbb...
`], ["\n  .......bbbb.....bbbb....\n  .......bbbb.....bbbb....\n  .......bbb......bbb.....\n  .......zzz......zzz.....\n", "\n  ......bbbbbb...bbbbbb...\n  ......bbb.bbb..bb..bbb..\n  .....bbb..bbb.bbb..bbb..\n  .....zzz..zz..zzz..zz...\n", "\n  ........bbbbb..bbbbb....\n  .........bbbb..bbbb.....\n  .........bbb...bbb......\n  .........zzz...zzz......\n"], 11, { b: pick(v, [R.plaster, 2], [R.water, 4], [R.sakura, 4]), d: pick(v, [R.sakura, 4], [R.water, 3], [R.lacquer, 3]), z: GOLD })(v, mirror);
export const suncrane: Make = (v, mirror) => beast("animal.suncrane", [`
  .rrg...........
  nbeb...........
  n.bb...........
  ..bb...........
  ...bb..........
  ....bbbbbb.....
  ....bbbbbbbgg..
  ....bbbbbbbbggg
  .....bbbbbb..gg
`, `
  ...............
  .rrg...........
  nbeb...........
  n.bbb..........
  ...bb..........
  ....bbbbbb..gg.
  ....bbbbbbbggg.
  ....bbbbbbbbg..
  .....bbbbbb....
`], ["\n  ......d.d......\n  ......d.d......\n  ......d.d......\n  .....dd.dd.....\n", "\n  .....d...d.....\n  .....d...d.....\n  ....d.....d....\n  ...dd....dd....\n", "\n  .......dd......\n  .......dd......\n  .......dd......\n  ......ddd......\n"], 17, { b: pick(v, [R.plaster, 3], [R.sakura, 5]), g: pick(v, GOLD, FIRE[1]), r: R.lacquer[2], d: R.lamp[0], n: R.lamp[0] })(v, mirror);
export const raiju: Make = (v, mirror) => beast("animal.raiju", [`
  .b..b.............z
  .bb.bb..........zz.
  .bbbbb...z.....zyz.
  bebbbbbbbbzbbb..zyz
  nbbbbzbbbbbbzbbzy..
  .wwbbbbzbbbbbbbb...
  ...bbbbbbbzbbbb....
`, `
  .b..b............z.
  .bb.bb...........zz
  .bbbbb.....z....zyz
  bebbbbbbbbbbzb.zyz.
  nbbbbbzbbzbbbbbbzy.
  .wwbbzbbbbbbbbbb...
  ...bbbbbbzbbbbb....
`], ["\n  ...bb.b...b.bb.\n  ...z..z...z..z.\n", "\n  ..bb...b.b...b.\n  .z.....z.z....z\n", "\n  ....bbb...bbb..\n  .....zz...zz...\n"], 15, { b: pick(v, [R.tile, 2], [R.water, 2], [R.stone, 3]), z: GOLD, y: WHITE }, 5)(v, mirror);
export const swan: Make = (v, mirror) => figure("animal.snowswan", { idle: [0, 1].map((d) => lay([rows(`
  ..bbb...........
  .bebbb..........
  nn..bb..........
  ....bb..........
  ...bb......bb...
  ..bbb..bbbbbbbb.
  ..bbbbbbbdbbdbbb
  ..bbbbbbbbdbbbb.
  ...bbbbbbbbbbb..
  ....wwwwwwwww...
`), 16, 38 + d])), inks: { b: pick(v, [R.plaster, 3], [R.tile, 1], [R.sakura, 5]), d: pick(v, R.stone[4], R.tile[2], R.sakura[3]), e: v % 3 === 1 ? WHITE : R.bark[0], n: R.lamp[0], w: R.water[5] } }, mirror, { fps: 1 });
export const tapir: Make = (v, mirror) => beast("animal.dreamtapir", [`
  .....b.b..........
  ...bbbbbb.........
  .bbbebbbbwwwwwbb..
  bbbbbbbbwwwzwwbbb.
  bb..bbbbwwwwwwbbbb
  .b..bbbbwzwwwwbbbb
  ....bbbbwwwwzwbbbb
  .....bbbwwwwwwbbb.
`], ["\n  ....bbb....bbb..\n  ....bb.....bb...\n", "\n  ...bbbbb..bbbb..\n  ...bb.bb.bb.bb..\n", "\n  .....bbb..bbb...\n  .....bb...bb....\n"], 15, { b: pick(v, [R.tile, 1], [R.water, 1], [R.lacquer, 1]), w: pick(v, [R.plaster, 3], [R.water, 5], [R.sakura, 5]), z: GOLD })(v, mirror);
export const panda: Make = (v, mirror) => beast("animal.cloudpanda", [`
  .dd..dd...........
  .dwwwwd...........
  wwwwwwwwwwwwww....
  wdewdewwwwwwwwww..
  wwwnwwwwddwwwwwww.
  .wwwwwwdddwwwwwwww
  ...ddddddwwwwwwwww
  ...ddddddwwwwwwww.
  ...dddddwwwwwwwww.
`], ["\n  ...ddd.....ddd...\n  ..dddd....dddd...\n", "\n  ..dddddd..ddddd..\n  ..ddd.ddd.dd.ddd.\n", "\n  ....dddd..ddd....\n  ....ddd...ddd....\n"], 15, { w: [R.plaster, 3], d: pick(v, [R.tile, 2], [R.lacquer, 2], [R.water, 2]), e: WHITE })(v, mirror);
export const skykoi: Make = (v, mirror) => float("animal.skykoi", [rows(`
  ......zz.........
  ...bbbbbbbb....zz
  .bbbrrbbbrrbb.zz.
  bebbbrbbbbrrbbz..
  nbbbbbbbrbbbbbz..
  .wwbbbbbbbbbb.zz.
  ....zz..zz.....zz
`), rows(`
  ......zz.......z.
  ...bbbbbbbb...zz.
  .bbbrrbbbrrbb.zz.
  bebbbrbbbbrrbbz..
  nbbbbbbbrbbbbbzz.
  .wwbbbbbbbbbb..zz
  .....zz..zz.....z
`)], { b: pick(v, [R.plaster, 3], [R.lamp, 1], [R.water, 3]), r: pick(v, R.lacquer[2], WHITE, GOLD), z: pick(v, ROSE, WHITE, MANA) }, 16)(v, mirror);
export const rainbowhorse: Make = (v, mirror) => beast("animal.rainbowhorse", [`
  ....b.b................
  ...rbbb................
  ..robbbb...............
  .rybebbbb..............
  .oygbbbbb..............
  .yg.bbbbbb.............
  ..v..bbbbbb...www......
  .....bbbbbbbbwwwwwb.r..
  .....bbbbbbbwwwwwbbbro.
  ......bbbbbbbwwwbbbbroy
  ......bbbbbbbbbbbbbb.og
  ......bbbbb...bbbbbb.yg
`], ["\n  .......bb.b....bb.b..\n  .......b..b....b..b..\n  .......b..b....b..b..\n  .......z..z....z..z..\n", "\n  ......bb..bb..bb..bb.\n  .....bb....b..b....b.\n  .....b.....bbb.....bb\n  .....z.....zz......z.\n", "\n  .........bbb...bbb...\n  .........bbb...bb....\n  ..........bb...bb....\n  ..........zz...zz....\n"], 13, { b: pick(v, [R.plaster, 3], [R.sakura, 5], [R.water, 5]), w: [R.stone, 4], r: ROSE, o: FIRE[1], y: GOLD, g: R.foliage[4], v: MANA, z: GOLD })(v, mirror);
