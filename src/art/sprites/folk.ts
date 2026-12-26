import type { Sprite } from "../canvas";
import { figure, lay, rows, stamp, castSheet, type Inks, type Rows } from "../figure";
import { MARK, R } from "../palette";
import { piece } from "../piece";
import { EYES, foxBody, FOX_LEGS, gait, HORSE, HORSE_INKS, legged, stand } from "./animals";
import { SHINE, sparks } from "./glade";
import { ARMOUR, BOB, BUN, cloth, EARS, FACE, GOWN, HAKAMA, HAT, KABUTO, LEGS, person, slide, TORSO, trousers, WAND } from "./people";

/** People and animals of the magic world. */

type Make = (variant: number, mirror: boolean) => Sprite;
const [ROSE, GOLD, , MANA] = MARK;
const WHITE = R.plaster[3];
const lift = (sheet: Rows, d: number): Rows => [...sheet.slice(d), ...Array<string>(d).fill(".".repeat(sheet[0].length))];

/** A figure that hangs in the air, with light around it. */
const hovering = (key: string, poses: Rows[], inks: Inks, up: number, glow: number[] | null = null): Make => (_v, mirror) =>
  piece({
    key, size: [1, 1], height: 62, mirror, frames: 4, fps: 5, lamps: glow ? [[0, 0, up + 8, 26]] : [],
    draw: (p, f) => {
      const rise = up + [0, 1, 2, 1][f];
      stamp(p, poses[f % poses.length], inks, mirror, 0, 0, rise);
      castSheet(p, poses[0], mirror);
      if (glow) sparks(p, 0, 0, 9, rise, 16, 5, f, glow);
    },
  });

const BROOM = rows(`
  ........................yyyy...
  .......................yyyyyyyy
  bbbbbbbbbbbbbbbbbbbbbbbryyyyyyy
  .bbbbbbbbbbbbbbbbbbbbbbryyyyyyy
  .......................yyyyyyyy
  ........................yyyy...
`);
/** Rides through the air on a broom. */
export const witch: Make = (v, mirror) => {
  const c = [R.tile, R.lacquer, R.foliage][v % 3];
  const pose = (d: number) => lay(
    [rows(`
  ..kkkkkkkk....
  .kkkkkkkkkkk..
  .kkkk.kkkkkkk.
  .fff....kkkkkk
`), 19, 41], [BROOM, 8, 40], [TORSO, 18, 33], [FACE, 19, 28], [HAT, 17, 25], d ? [rows("k..\n.kk\n..k"), 31, 39] : [rows("kk.\n..k\n..k"), 31, 39]);
  return hovering("people.witch", [pose(0), pose(1)], { s: [R.sand, 3], e: R.bark[0], c: R.sand[2], f: R.bark[1], w: WHITE, ...cloth(c, 1), o: GOLD, h: [c, 1], g: GOLD, x: [[R.lamp, 0], [R.plaster, 2], [R.lacquer, 2]][v % 3] as never, b: [R.wood, 2], y: [R.sand, 2], r: R.lacquer[2] }, 12, SHINE[v % 3] as number[])(v, mirror);
};

const SHIELD = rows(`
  mmmmmmm
  mzzzzzm
  mzzgzzm
  mzgggzm
  mzzgzzm
  .mzzzm.
  ..mmm..
`);
const BLADE = rows(`
  .q
  .q
  .q
  .q
  .q
  .q
  .q
  .q
  ggg
  .b
`);
/** Knight in armour with signs that glow. */
export const runeknight: Make = (v, mirror) =>
  figure("people.runeknight", person({ legs: HAKAMA, torso: ARMOUR.map((l) => l.replace(/r/g, "z")), hair: [KABUTO, 0, 0], back: [BLADE, 12, -14], front: [SHIELD, -5, -6], inks: { ...cloth([R.tile, R.wood, R.stone][v % 3], 3), ...trousers(R.tile, 1), o: MANA, h: [R.tile, 3], H: R.tile[2], g: GOLD, m: [R.tile, 3], z: [[R.water, 2], [R.lacquer, 1], [R.foliage, 2]][v % 3] as never, q: MANA, r: [R.lacquer, 2], v: R.tile[4], n: R.bark[0] } }), mirror);

/** As small as a hand, with four wings. */
export const fairy: Make = (v, mirror) => {
  const c = [R.sakura, R.foliage, R.lamp][v % 3];
  const body = rows(`
  ..hhhh..
  .hhhhhh.
  .ssshhh.
  .seshhh.
  ..sss...
  ..kkk...
  .skkks..
  s.kkk.s.
  ..kkkk..
  .kkkkk..
  .kkkkkk.
  ...s.s..
  ...s.s..
`);
  const open = rows(`
  .......ww..
  .....wwwww.
  ..wwwwwwww.
  wwwwwwwww..
  .wwwwwww...
  ...zzzz....
  ..zzzzzz...
  ...zzzz....
`);
  const shut = rows(`
  ...ww......
  ..wwww.....
  ..wwww.....
  .wwwww.....
  .wwww......
  .zzz.......
  .zzz.......
  ..z........
`);
  const pose = (w: Rows) => lay([w, 24, 35], [w.map((l) => [...l].reverse().join("")), 12, 34], [body, 19, 33]);
  return hovering("people.fairy", [pose(open), pose(shut)], { s: [R.sand, 3], e: R.bark[0], h: [[R.lamp, 1], [R.sakura, 2], [R.water, 3]][v % 3] as never, k: [c, 2], w: [[R.water, 4], [R.plaster, 3], [R.sakura, 5]][v % 3] as never, z: SHINE[v % 3][1] }, 14, SHINE[v % 3] as number[])(v, mirror);
};

/** Made of rock and moss, with a light in its chest. */
export const golem: Make = (v, mirror) => {
  const top = rows(`
  .......gggg.......
  ......rrrrrr......
  .....rrrrrrrr.....
  .....rzzrzzrr.....
  .....rrrrrrrr.....
  ..ggrrrrrrrrrrgg..
  .rrrrrrrrrrrrrrrr.
  rrrrrrrzzrrrrrrrrr
  rrrr.rzzzzrrr.rrrr
  rrrr.rrzzrrrr.rrrr
  rrrr.rrrrrrrr.rrrr
  rrrr.grrrrrrr.rrrr
  rrrr..rrrrrr..rrrr
  .rrrr.rrrrrr.rrrr.
`);
  const legs = ["......rrr..rrr....\n......rrr..rrr....\n.....rrrr.rrrr....", ".....rrr....rrr...\n....rrr.....rrr...\n...rrrr....rrrr...", ".......rrrrr......\n.......rrrrr......\n......rrrrrr......"].map(rows);
  return figure("people.golem", { idle: [legged(top, legs[0], 15), legged(top, legs[0], 15, 1)], walk: [legged(top, legs[1], 15), legged(top, legs[0], 15, -1), legged(top, legs[2], 15), legged(top, legs[0], 15, -1)], inks: { r: [[R.stone, 3], [R.earth, 2], [R.tile, 2]][v % 3] as never, g: R.foliage[3], z: [MANA, GOLD, ROSE][v % 3] } }, mirror, { fps: 1.2 });
};

/** Small, green and always after a bargain. */
export const goblin: Make = (v, mirror) => {
  const top = rows(`
  .....ggggg.......
  g...ggggggg...g..
  gggggggggggggg...
  .gggeggegggg.....
  ..nggggggg..zzz..
  ...gwwwgg..zzzzz.
  ...kkkkkk.zzzzzzz
  ..gkkkkkkgzzzzzzz
  .gg.kkkkkkzzzzzzz
  .g..ooooo..zzzzz.
  ....ppppp........
`);
  const legs = ["....pp.pp........\n....gg.gg........\n...ggg.ggg.......", "...pp...pp.......\n..gg.....gg......\n.ggg....ggg......", ".....ppp.........\n.....ggg.........\n....gggg........."].map(rows);
  return figure("people.goblin", { idle: [legged(top, legs[0], 17), legged(top, legs[0], 17, 1)], walk: [legged(top, legs[1], 17), legged(top, legs[0], 17, -1), legged(top, legs[2], 17), legged(top, legs[0], 17, -1)], inks: { g: [[R.foliage, 3], [R.crop, 1], [R.water, 3]][v % 3] as never, n: R.foliage[2], e: GOLD, w: WHITE, k: [[R.wood, 1], [R.lacquer, 1], [R.tile, 1]][v % 3] as never, o: GOLD, p: [R.bark, 2], z: [R.sand, 2] } }, mirror, { fps: 2 });
};

const FLASK = rows(`
  .cc.
  .ww.
  .zz.
  zzzz
  zzzz
  .zz.
`);
/** Goggles, apron and a flask that glows. */
export const alchemist: Make = (v, mirror) =>
  figure("people.alchemist", person({ legs: v % 2 ? GOWN : HAKAMA, hair: [rows(`
  ..hhhh.hh
  .hhhhhhhh
  hhhhhhhhh
  gwwgwwghh
  hggs.gghh
  ......hhh
  ......hh.
`), 0, 0], front: [FLASK, -3, -7], inks: { ...cloth([R.plaster, R.foliage, R.earth][v % 3], 2), ...trousers(R.bark, 2), o: R.wood[1], h: [[R.lamp, 0], [R.stone, 3], [R.bark, 2]][v % 3] as never, g: R.wood[2], w: MANA, c: R.wood[2], z: SHINE[v % 3][1] } }), mirror);

const ANTLERS = rows(`
  a..a...a..a
  .aa.....aa.
  ..a.hhh.a..
  ..ahhhhha..
  ..hhhhhhhh.
  .hhhhhhhhh.
  .h....hhhh.
  .......hhh.
  .......hh..
`);
const CROOK = rows(`
  .bbb
  b..b
  bz.b
  ...b
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
  ..b.
`);
/** Speaks with trees. */
export const druid: Make = (v, mirror) =>
  figure("people.druid", person({ legs: GOWN, hair: [ANTLERS, -1, -2], front: [CROOK, -4, -9], inks: { ...cloth([R.foliage, R.bark, R.water][v % 3], 2), o: R.wood[2], a: R.sand[1], h: [[R.bark, 2], [R.plaster, 2], [R.foliage, 3]][v % 3] as never, z: MANA } }), mirror);

const LUTE = rows(`
  ...........bb
  .........bb..
  ..yyyy.bb....
  .yyyyybb.....
  yyydyyy......
  yydddyy......
  yyydyyy......
  .yyyyy.......
`);
export const bard: Make = (v, mirror) =>
  figure("people.bard", person({ legs: LEGS, hair: [rows(`
  ........r..
  .......rr..
  ...ggggrg..
  ..gggggggg.
  ggggggggggg
  ..h..hhhh..
  ......hhh..
  ......hh...
`), -1, -1], front: [LUTE, -3, -9], inks: { ...cloth([R.lacquer, R.water, R.sakura][v % 3], 2), ...trousers([R.tile, R.wood, R.foliage][v % 3], 2), o: GOLD, g: [[R.foliage, 2], [R.lacquer, 1], [R.tile, 1]][v % 3] as never, r: R.lacquer[3], h: [R.wood, 1], y: [R.wood, 3], d: R.bark[0] } }), mirror);

const CAPE = rows(`
  .r......r....
  rrr....rrrr..
  .rkkkkkkrrrr.
  .kkkkkkkkrrr.
  .kkkkkkkkkrr.
  .kkkkkkkkkkr.
  .kkkkkkkkkkk.
  kkkkkkkkkkkk.
  kkkkkkkkkkkkk
  kkkkkkkkkkkkk
  kkkkkkkkkkkkk
  .kk.kkkk.kkk.
`);
/** Noble who comes out after dark, in a high collar. */
export const nightlord: Make = (v, mirror) =>
  figure("people.nightlord", person({ legs: GOWN, hair: [BOB, 0, 0], back: [CAPE, 0, -9], inks: { ...cloth([R.tile, R.bark, R.lacquer][v % 3], 1), o: ROSE, s: [R.plaster, 3], c: R.plaster[2], e: R.lacquer[2], h: [[R.tile, 0], [R.plaster, 2], [R.lacquer, 1]][v % 3] as never, r: [R.lacquer, 2] } }), mirror);

const CROWN = rows(`
  ..z.z.z..
  ..ggggg..
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  h.....hhh
  h.....hhh
  ......hhh
  .....hhhh
  .....hhhh
  .....hhh.
`);
const WINGS = rows(`
  ......wwww
  ...wwwwwww
  .wwwwwwww.
  wwwwwwww..
  .wwwww....
  ..zzzzz...
  ...zzzzz..
  ....zzz...
`);
/** Queen of the fairies. */
export const fairyqueen: Make = (v, mirror) =>
  figure("people.fairyqueen", person({ legs: GOWN, hair: [CROWN, 0, -1], back: [WINGS, 9, -13], front: [WAND, -3, -8], inks: { ...cloth([R.water, R.sakura, R.plaster][v % 3], 3), o: GOLD, g: GOLD, h: [[R.plaster, 2], [R.lamp, 1], [R.sakura, 3]][v % 3] as never, z: SHINE[v % 3][1], w: [R.water, 4] } }), mirror);

/** Half horse, with a bow. */
export const centaur: Make = (v, mirror) => {
  const pose = (h: Rows, dip: number) => lay(
    [h.map((l, j) => (j < 40 ? ".".repeat(18) + l.slice(18) : l)), 0, 0],
    [TORSO.map((l) => l.replace(/K/g, "k")), 11, 29 + dip], [FACE, 12, 24 + dip], [v % 2 ? EARS : BUN, 12, 22 + dip],
    [rows(`
  .y..
  yq..
  y.q.
  y..q
  y..q
  y.q.
  yq..
  .y..
`), 6, 29 + dip]);
  return figure("people.centaur", { idle: HORSE.idle.map((h, i) => pose(h, i)), walk: HORSE.walk.map((h, i) => pose(h, i & 1 ? -1 : 0)), inks: { s: [R.sand, 3], c: R.sand[2], w: WHITE, g: GOLD, ...HORSE_INKS[v % 3], ...cloth([R.foliage, R.lacquer, R.water][v % 3], 2), o: GOLD, h: [[R.bark, 2], [R.lamp, 1], [R.plaster, 2]][v % 3] as never, y: [R.wood, 3], q: MANA, e: R.bark[0] } }, mirror);
};

/** Friendly spirit that only wants company. */
export const ghost: Make = (v, mirror) => {
  const pose = (tail: string) => stand(rows(`
  ....wwwwww....
  ..wwwwwwwwww..
  .wwwwwwwwwwww.
  .wwwwwwwwwwww.
  .weewweewwwww.
  .weewweewwwww.
  .wcwwwwcwwwww.
  wwwwoowwwwwwww
  wwwwwwwwwwwwww
  .wwwwwwwwwwww.
  .wwwwwwwwwwww.
  .wwwwwwwwwwww.
  ${tail}
`), 17);
  return hovering("people.ghost", [pose(".www.wwww.www.\n  ..w...ww...w.."), pose(".wwww.www.wwww\n  ..ww...w...ww.")], { w: [[R.plaster, 3], [R.water, 5], [R.sakura, 5]][v % 3] as never, e: R.tile[0], c: ROSE, o: R.tile[1] }, 9, SHINE[v % 3] as number[])(v, mirror);
};

// Animals

const HORN = rows("z...\n.z..\n.zz.\n..z.");
export const unicorn: Make = (v, mirror) => {
  const pose = (h: Rows, i: number) => lay([h, 0, 0], [HORN, 12, 26 + (i === 1 ? 0 : 0)]);
  return figure("animal.unicorn", { idle: HORSE.idle.map(pose), walk: HORSE.walk.map(pose), inks: { b: [[R.plaster, 3], [R.sakura, 5], [R.tile, 1]][v % 3] as never, a: [[R.sakura, 3], [R.water, 4], [R.water, 4]][v % 3] as never, d: [R.plaster[1], R.sakura[3], R.tile[0]][v % 3], e: R.bark[0], n: R.sakura[2], m: GOLD, z: v % 3 === 2 ? MANA : GOLD } }, mirror, { fps: 1.5 });
};

const griffinBody = (wing: string) => rows(`
  ..ww..................
  .wwwww................
  wwewwww....${wing}
  yywwwwww..aaaaaaaaa...
  y.wwwwwwwaaaaaaaaaa...
  ..wwwwwwwwaaaaaaabbb.b
  ....wwwwwwbbbbbbbbbb.b
  .....wwwwbbbbbbbbbbbbb
  .....wwwbbbbbbbbbbbb..
`);
export const griffin: Make = (v, mirror) => {
  const a = griffinBody("....aaaaa..");
  const g = gait([a, a], [
    ".....yy..yy..bb..bb...\n.....yy..yy..bb..bb...\n....yyy.yyy.bbb.bbb...", "....yy....yybb....bb..\n...yy.....yybb.....bb.\n..yyy....yyybb....bbb.", "......yyyy....bbbb....\n......yyyy....bbbb....\n.....yyyy....bbbb.....",
  ], 13);
  const up = lay([g.idle[0], 0, 0], [rows(`
  ........aaa
  .....aaaaaa
  ...aaaaaaa.
  ..aaaaaaa..
  .aaaaaaa...
  aaaaaaa....
`), 23, 32]);
  return figure("animal.griffin", { idle: [g.idle[0], up], walk: g.walk, inks: { w: [[R.plaster, 3], [R.stone, 3], [R.water, 4]][v % 3] as never, e: R.bark[0], y: R.lamp[1], a: [[R.wood, 2], [R.tile, 2], [R.water, 2]][v % 3] as never, b: [[R.sand, 1], [R.stone, 2], [R.sand, 2]][v % 3] as never } }, mirror, { fps: 1 });
};

/** Bird of fire. */
export const phoenix: Make = (v, mirror) => {
  const bird = (wing: Rows, dy: number) => lay([rows(`
  ..rr............................
  ..orr...........................
  .oooo...........................
  yoeoo...........................
  .yooooo.........................
  ...oooooooo...rr................
  ....oooooooooorrrryy............
  .....ooooooooorrrrrryyyy........
  .......ooooo...rrrryyyyyyzz.....
  .................rr..yyyy..zz...
  ....................rr..yy......
`), 8, 28], [wing, 13, dy]);
  const upW = rows(`
  .......y.....
  .....yyr.....
  ...yyrrr.y...
  ..yrrrooyr...
  .yrroooorr...
  .rroooooo....
  .rooooooo....
  ..oooooo.....
`);
  const downW = rows(`
  .oooooooo....
  .ooooooorr...
  ..ooooorrryy.
  ...oorrryyy..
  ....rrryy....
  .....yy......
`);
  const cold = v % 2;
  return hovering("animal.phoenix", [bird(upW, 25), bird(rows(".ooooooorryy.\n..oooorrryyy.\n...oorrryy...\n....rrr......"), 32), bird(downW, 33), bird(rows(".ooooooorryy.\n..oooorrryyy.\n...oorrryy...\n....rrr......"), 32)], { o: cold ? [R.water, 3] : [R.lamp, 1], r: cold ? [R.water, 2] : [R.lacquer, 2], y: cold ? MANA : GOLD, z: cold ? WHITE : R.lamp[2], e: R.bark[0] }, 12, [cold ? MANA : GOLD, cold ? WHITE : R.lacquer[3]])(v, mirror);
};

export const slime: Make = (v, mirror) =>
  piece({
    key: "animal.slime", size: [1, 1], height: 26, mirror, frames: 4, fps: 4, lamps: [[0, 0, 6, 18]],
    draw: (p, f) => {
      const hop = [0, 2, 5, 2][f];
      const wide = [8.4, 7, 6, 7][f];
      const s = [R.water, R.sakura, R.foliage, R.lamp][v % 4];
      const n = [10, 12, 13, 12][f];
      p.turn(0, 0, hop, hop + n, (t) => wide * Math.sqrt(Math.max(0.05, 1 - t ** 2.4)), s, 2.8, (t, a) => (Math.hypot(a + 0.45, t - 0.72) < 0.17 ? WHITE : 0));
      const [x, y] = p.at(0, 0, hop + 5);
      const side = mirror ? 1 : -1;
      for (const d of [-3, 2]) (p.c.set(x + d + side, y, R.bark[0]), p.c.set(x + d + side, y + 1, R.bark[0]));
      for (const d of [-1, 0]) p.c.set(x + d + side, y + 3, R.bark[0]);
    },
  });

/** Hare with the horns of a deer. */
export const jackalope: Make = (v, mirror) => {
  const sit = (ear: string) => rows(`
  .a.a..a.a...
  ..aa..aa....
  ...a.aa.....
  ${ear}
  ..bb.bb.....
  ..bbbbb.....
  .bbbbbb.....
  .bebbbbbbbb.
  nbbbbbbbbbbb
  .wbbbbbbbbbw
  ..wwbbbbbbww
  ..bbb.bbbb..
`);
  const [a, b] = [sit("..b...b....."), sit("..bb.bb.....")];
  return figure("animal.jackalope", { idle: [stand(a, 18), stand(b, 18)], walk: [stand(a, 18, 2), stand(b, 18, 4), stand(b, 18, 2), stand(a, 18)], inks: { ...EYES, a: R.sand[1], b: [[R.wood, 2], [R.plaster, 3], [R.tile, 3]][v % 3] as never, n: R.lacquer[3], e: [R.bark[0], ROSE, MANA][v % 3] } }, mirror, { fps: 1.4 });
};

/** Cat with the wings of a bat. */
export const wingcat: Make = (v, mirror) => {
  const pose = (wing: Rows, wy: number, tail: string) => lay([wing, 25, wy], [stand(rows(`
  .b...b.....
  .bb.bb.....
  bbbbbbb....
  bebbebb....
  bbnbbbb....
  .bbbbbbb...
  ..bbbbbbb..
  ..bbbbbbb.b
  ..bbbbbbb${tail}
  ..bbbbbbbbb
  .bb.bbbbb..
`), 18), 0, 0]);
  const open = rows(`
  ........w..
  ....ww.wwww
  ..wwwwwwww.
  .wwwwwwww..
  wwwwwww....
  wwwww......
`);
  const shut = rows(`
  ..ww....
  .wwwww..
  wwwwwww.
  wwwwwww.
  .ww.ww..
`);
  const poses = [pose(open, 33, ".b"), pose(shut, 38, "bb")];
  return figure("animal.wingcat", { idle: poses, walk: [slide(poses[0], 0), lift(poses[0], 3), lift(poses[1], 5), lift(poses[1], 2)], inks: { b: [[R.tile, 1], [R.plaster, 3], [R.bark, 2]][v % 3] as never, e: [GOLD, MANA, GOLD][v % 3], n: ROSE, w: [[R.tile, 2], [R.water, 4], [R.lacquer, 1]][v % 3] as never } }, mirror, { fps: 2 });
};

/** Stag with antlers of light. */
export const spiritdeer: Make = (v, mirror) => {
  const body = rows(`
  z..z..z..z........
  .z.zz.z.zz........
  ..zz...zz.........
  ...z..z...........
  b.bb.b............
  ..bbbbb...........
  .bebbbb...........
  nbbbbb............
  .wwbbbb...........
  ....bbbbbbbbbbb...
  ....bbbbzbbzbbbw..
  .....bbzbbzbbbbw..
  .....bbbbbbbbbb...
  ......wwwwwbbb....
`);
  const g = gait([body, body], [
    ".....bb.b..bb.b...\n.....b..b..b..b...\n.....b..b..b..b...\n.....b..b..b..b...\n.....z..z..z..z...", "....bb..b.bb..b...\n....b...b.b....b..\n...b....b.b....b..\n...b....b.b....b..\n...z....z.z....z..", "......bbb..bbb....\n......b.b..b.b....\n......bb....bb....\n......bb....bb....\n......zz....zz....",
  ], 16);
  return figure("animal.spiritdeer", { ...g, inks: { ...EYES, b: [[R.water, 3], [R.plaster, 3], [R.sakura, 3]][v % 3] as never, w: WHITE, z: SHINE[v % 3][1], e: WHITE } }, mirror, { fps: 1 });
};

/** Fox with many tails. */
export const ninetails: Make = (v, mirror) => {
  const tails = (k: number) => rows(k ? `
  ......ww..ww
  ..ww.bbw.bbw
  .bbw.bb.bb..
  .bbbbbbbb.ww
  ..bbbbbbbbbw
  ..bbbbbbbb..
  ..bbbbbbbbww
  .bbbbbbbbbw.
` : `
  ...ww..ww...
  ww.bbw.bbw..
  bbw.bb.bb.ww
  .bbbbbbbbbbw
  ..bbbbbbbb..
  ..bbbbbbbbww
  ..bbbbbbbbw.
  .bbbbbb.....
`);
  const head = foxBody(0).map((l) => l.slice(0, 13));
  const pose = (l: string, k: number, dip = 0) => lay([tails(k), 23, 34 + dip], [legged(head, rows(l), 14, dip), 0, 0]);
  return figure("animal.ninetails", { idle: [pose(FOX_LEGS[0], 0), pose(FOX_LEGS[0], 1)], walk: [pose(FOX_LEGS[1], 0), pose(FOX_LEGS[0], 1, -1), pose(FOX_LEGS[2], 0), pose(FOX_LEGS[0], 1, -1)], inks: { ...EYES, b: [[R.plaster, 3], [R.lamp, 1], [R.tile, 2]][v % 3] as never, d: [R.plaster[1], R.bark[1], R.tile[0]][v % 3], w: [ROSE, WHITE, MANA][v % 3], n: R.bark[0], e: [R.lacquer[2], R.bark[0], MANA][v % 3] } }, mirror, { fps: 2 });
};

/** Toad with mushrooms on its back. */
export const captoad: Make = (v, mirror) => {
  const body = (throat: string) => rows(`
  ......cccc........
  ....ccdccdcc......
  ...ccccccccccccc..
  .......pp..cdcc...
  ..ee...pp...pp....
  .gnngggggggggggg..
  ggggggggggggggggg.
  gmmmmggggggggggggg
  ${throat}
  .ggg..gg....ggggg.
`);
  const [a, b] = [stand(body(".wwwwwgggggggggggg"), 15), stand(body("wwwwwwwgggggggggggg".slice(0, 18)), 15)];
  return figure("animal.captoad", { idle: [a, b], walk: [lift(a, 2), lift(a, 5), lift(a, 2), a], inks: { g: [[R.foliage, 3], [R.water, 3], [R.earth, 3]][v % 3] as never, e: GOLD, n: R.bark[0], m: R.bark[1], w: R.sand[3], c: [[R.lacquer, 2], [R.sakura, 3], [R.water, 2]][v % 3] as never, d: WHITE, p: R.plaster[2] } }, mirror, { fps: 1.3 });
};

/** Owl that carries letters. */
export const owl: Make = (v, mirror) => {
  const pose = (eye: string) => lay([rows(`
  ..b.....b..
  .bbbbbbbbb.
  .bwwwbwwwb.
  bbw${eye}wbw${eye}wbb
  bbwwwywwwbb
  .bbbbybbbb.
  abwbwbwbwba
  aabwbwbwbaa
  aawbwbwbwaa
  aabwbwbwbaa
  .aawbwbwaa.
  ..abbbbba..
  ...yy.yy...
`), 18, 31], [rows("ttttttt\nttttttt\n..ttt..\n..ttt.."), 20, 44], [rows("qqqqq\nqqrqq\nqqqqq"), 13, 41]);
  return figure("animal.owl", { idle: [pose("e"), pose("e"), pose("e"), pose("w")], inks: { b: [[R.wood, 1], [R.plaster, 3], [R.tile, 2]][v % 3] as never, a: [[R.bark, 2], [R.stone, 3], [R.tile, 1]][v % 3] as never, w: [R.sand[3], WHITE, R.tile[4]][v % 3], e: R.bark[0], y: GOLD, t: [R.bark, 2], q: WHITE, r: R.lacquer[2] } }, mirror, { fps: 1.5 });
};

/** Fish that shine through the water. */
export const manafish: Make = (v, mirror) => {
  const fish = (k: number) => rows(k ? `
  ....zz......
  ..zzbbz...z.
  zebbbbbbzzz.
  .zzbbzz..zz.
  ...zz.......
` : `
  ...zz.......
  .zzbbzz..zz.
  zebbbbbbzzz.
  ..zzbbz...z.
  ....zz......
`);
  const swim = (k: number) => lay([fish(k), 10, 33], [fish(1 - k), 24, 38], [fish(k), 13, 43]);
  return figure("animal.manafish", { idle: [swim(0), swim(1)], inks: { b: WHITE, z: SHINE[v % 3][1], e: R.tile[0] } }, mirror, { fps: 3, flat: true });
};
