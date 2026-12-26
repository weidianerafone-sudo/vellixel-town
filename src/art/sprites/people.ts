import type { Sprite } from "../canvas";
import { castSheet, figure, lay, rows, stamp, type Inks, type Look, type Rows } from "../figure";
import { MARK, R } from "../palette";
import { piece } from "../piece";
import { HORSE, HORSE_INKS } from "./animals";

type Make = (variant: number, mirror: boolean) => Sprite;

/** Inks that everyone shares. */
export const SKIN: Inks = {
  s: [R.sand, 3], e: R.bark[0], c: R.sand[2], h: [R.tile, 0], f: R.bark[1], w: R.plaster[3], b: [R.wood, 2], d: R.bark[1], m: R.stone[3], g: R.lamp[1], r: [R.lacquer, 2], y: [R.sand, 3],
};

export const FACE = rows(`
  .ssssss.
  ssssssss
  ssssssss
  sessesss
  csssscs.
  .sssss..
`);
export const TOPKNOT = rows(`
  .....hh..
  ....hhh..
  ..hhhhhh.
  .hhhhhhhh
  .s.hhhhhh
  ......hhh
  ......sh.
  .......h.
`);
export const BUN = rows(`
  .....hhh.
  ...ghhhhh
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  h.....hhh
  ......hhh
  .......h.
`);
export const BOB = rows(`
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  hhhhhhhhh
  h.....hhh
  ......hhh
  ......hh.
`);
/** Wide straw hat. */
export const KASA = rows(`
  ......yy......
  ....yyyyyy....
  ..yyyyyyyyyy..
  yyyyyyyyyyyyyy
  .dddddddddddd.
`);

/** Kimono top with both sleeves. The front hand rests at the belt. */
export const TORSO = rows(`
  ...kkwskkk..
  ..kkkwwkkkk.
  .kkkkkwkkkkk
  .kkkkkkkkkkk
  kkkkkkkkkkkk
  kkkkkkkkKkkk
  .ssooooooKss
  ...oooooo...
`);
export const HAKAMA: Rows[] = [
  `
  ..pppppppp.
  ..pppppppp.
  .ppppPpppp.
  .ppppPppppp
  .pppp.pppp.
  .fff..fff..
`,
  `
  ..pppppppp.
  ..pppppppp.
  .pppppPppp.
  pppppPppppp
  pppp...pppp
  fff.....ff.
`,
  `
  ..pppppppp.
  ..pppppppp.
  ..ppppppp..
  ..pppPppp..
  ...pppppp..
  ...ffff....
`,
].map(rows);
/** Bare legs under a short work coat. */
export const LEGS: Rows[] = [
  `
  ..kkkkkkkk.
  ..kkkkkkkk.
  ..pppPppp..
  ..ppp.ppp..
  ..ppp.ppp..
  .fff.fff...
`,
  `
  ..kkkkkkkk.
  ..kkkkkkkk.
  ..pppPppp..
  .ppp..pppp.
  .pp.....pp.
  fff.....ff.
`,
  `
  ..kkkkkkkk.
  ..kkkkkkkk.
  ..pppppp...
  ...ppppp...
  ...pppp....
  ..fff......
`,
].map(rows);
/** Long narrow kimono down to the feet. */
export const GOWN: Rows[] = [
  `
  ..kkkkkkkk..
  ..kkkkkKkk..
  ..kkkkkKkkk.
  ..kkkkkKkkk.
  .kkkkkkKkkk.
  ..ff.ff.....
`,
  `
  ..kkkkkkkk..
  ..kkkkkKkk..
  ..kkkkKkkkk.
  .kkkkkKkkkk.
  .kkkkKkkkkk.
  .ff...ff....
`,
  `
  ..kkkkkkkk..
  ..kkkkkKkk..
  ..kkkkkKkk..
  ..kkkkkKkkk.
  ..kkkkkKkkk.
  ...ffff.....
`,
].map(rows);

const [X, FOOT] = [18, 42];

/** Puts a person together. `front` and `back` are held things, with offsets from the belt. */
export function person(o: { legs: Rows[]; hair: [Rows, number, number]; back?: [Rows, number, number]; front?: [Rows, number, number]; torso?: Rows; face?: Rows; inks: Inks }): Look {
  const torso = o.torso ?? TORSO;
  const pose = (leg: number, dip: number) => {
    const top = FOOT - torso.length + dip;
    const held = (h?: [Rows, number, number]) => (h ? ([h[0], X + h[1], FOOT + h[2] + dip] as const) : null);
    return lay(held(o.back), [o.legs[leg], X, FOOT], [torso, X, top], [o.face ?? FACE, X + 1, top - 5], [o.hair[0], X + 1 + o.hair[1], top - 7 + o.hair[2]], held(o.front));
  };
  return { idle: [pose(0, 0), pose(0, 1)], walk: [pose(1, 0), pose(0, -1), pose(2, 0), pose(0, -1)], inks: { ...SKIN, ...o.inks } };
}

export const cloth = (ramp: readonly number[], step: number): Inks => ({ k: [ramp, step], K: ramp[Math.max(0, step - 2)] });
export const trousers = (ramp: readonly number[], step: number): Inks => ({ p: [ramp, step], P: ramp[Math.max(0, step - 1)] });

/** Sword in its sheath, with the hilt in front. */
const KATANA = rows(`
  dg...............
  .dd..............
  ...gg............
  ....ddd..........
  ......nnn........
  .........nnn.....
  ............nnn..
  ...............nn
`);
export const samurai: Make = (v, mirror) =>
  figure("people.samurai", person({
    legs: HAKAMA,
    hair: [TOPKNOT, 0, 0],
    front: [KATANA, -4, -5],
    inks: { ...[cloth(R.tile, 2), cloth(R.lacquer, 1), cloth(R.plaster, 2)][v], ...[trousers(R.stone, 2), trousers(R.tile, 1), trousers(R.tile, 2)][v], o: R.plaster[3], n: R.bark[0] },
  }), mirror);

/** Helmet with a gold crest and neck guard. */
export const KABUTO = rows(`
  g.....g....
  gg...gg....
  .gg.gghhh..
  ..gggHhhhh.
  .hhhhhhhhhh
  hhhhhhhhhhh
  rr......hhh
  ........rhh
  ........hh.
`);
export const ARMOUR = rows(`
  .kkkkwskkkk.
  kkkkkkkkkkkk
  KKKkkkkkkKKK
  kkkggggggkkk
  KKKkkkkkkKKK
  .kkKKKKKKkk.
  .ssooooooKss
  ..kkkkkkkk..
`);
export const SPEAR = rows(`
  .v.
  vvv
  vvv
  .v.
  rrr
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
`);
export const guard: Make = (v, mirror) =>
  figure("people.guard", person({
    legs: HAKAMA,
    torso: ARMOUR,
    hair: [KABUTO, -1, -1],
    front: [SPEAR, -2, -22],
    inks: { ...[cloth(R.lacquer, 2), cloth(R.tile, 2)][v], ...[trousers(R.tile, 1), trousers(R.lacquer, 1)][v], o: R.lamp[1], h: [R.tile, 1], H: R.lamp[1], v: R.tile[4] },
  }), mirror);

/** Paper umbrella held over the shoulder. */
const WAGASA = rows(`
  .........dd.........
  ......uuuuuuuu......
  ...uuuuUuuuuUuuuu...
  .uuuuUuuuuuuuUuuuuu.
  wwwwwwwwwwwwwwwwwwww
  uuuUuuuuUuuuuUuuuuUu
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
  .........b..........
`);
export const lady: Make = (v, mirror) =>
  figure("people.lady", person({
    legs: GOWN,
    hair: [BUN, 0, 0],
    back: v === 2 ? undefined : [WAGASA, -8, -21],
    inks: { ...[cloth(R.sakura, 2), cloth(R.water, 3), cloth(R.lacquer, 2)][v], o: [R.lamp[1], R.lacquer[2], R.lamp[2]][v], u: [[R.lacquer, 2], [R.tile, 2], [R.lacquer, 2]][v] as [number[], number], U: [R.lacquer[1], R.tile[1], 0][v], s: [R.plaster, 3], c: R.lacquer[3] },
  }), mirror, { fps: 1.5 });

const BROOM = rows(`
  .......bb
  ......bb.
  .....bb..
  ....bb...
  ...bb....
  ..bb.....
  .bb......
  dd.......
  yyy......
  yyyy.....
  yy.y.....
`);
export const maiden: Make = (_v, mirror) =>
  figure("people.maiden", person({
    legs: HAKAMA, hair: [rows(`
  ..hhhhhh.
  .hhhhhhhh
  hhhhhhhhh
  hhhhhhhhh
  h.....hhh
  ......hhh
  ......whh
  .......hh
  .......hh
  .......hh
  .......hh
`), 0, 0], front: [BROOM, -5, -5], inks: { ...cloth(R.plaster, 2), ...trousers(R.lacquer, 2), o: R.lacquer[2] },
  }), mirror);

const STAFF = rows(`
  gg.
  g.g
  gg.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
`);
export const monk: Make = (v, mirror) =>
  figure("people.monk", person({
    legs: GOWN, hair: v ? [rows(`
  ..ssssss.
  .ssssssss
  .ssssssss
`), 0, 1] : [KASA, -3, -1], front: [STAFF, -2, -16], inks: { ...[cloth(R.tile, 1), cloth(R.lamp, 1)][v], K: [R.tile[0], R.lamp[0]][v], o: [R.lamp[0], R.lacquer[2]][v] },
  }), mirror);

const HOE = rows(`
  mm..............
  .mbb............
  .m..bb..........
  ......bb........
  ........bb......
  ..........bb....
  ............bb..
`);
export const farmer: Make = (v, mirror) =>
  figure("people.farmer", person({
    legs: LEGS, hair: [KASA, -3, -1], back: [HOE, -3, -12], inks: { ...[cloth(R.tile, 2), cloth(R.earth, 2)][v], ...[trousers(R.tile, 1), trousers(R.stone, 1)][v], o: R.plaster[2] },
  }), mirror);

/** A mallet, held high, brought down, and carried. */
const MALLET: Record<"up" | "down" | "carried", [Rows, number, number]> = {
  up: [rows(`
  mmmm...
  mmmm...
  mmmm...
  ..bb...
  ...bb..
  ....bb.
  .....ss
`), -5, -19],
  down: [rows(`
  mmm....
  mmmbbb.
  mmm..ss
  mmm....
`), -6, -11],
  carried: [rows(`
  mmmm.
  mmmm.
  .bb..
  .bb..
  .ss..
`), -3, -12],
};
/** Builds the houses of the town. Hammers while standing. */
export const carpenter: Make = (v, mirror) => {
  const look = (front: [Rows, number, number]) => person({
    legs: LEGS, hair: [rows(`
  ....hh...
  ..hhhhhh.
  .wwwwwwww
  .s.hhhhhw
  ......hhw
  ......sh.
`), 0, 1], front, inks: { ...[cloth(R.tile, 2), cloth(R.lacquer, 2), cloth(R.water, 1)][v], ...[trousers(R.plaster, 2), trousers(R.tile, 1), trousers(R.stone, 3)][v], o: R.plaster[3], m: [R.wood, 3] },
  });
  const [up, down, walk] = [look(MALLET.up), look(MALLET.down), look(MALLET.carried)];
  return figure("people.carpenter", { ...walk, idle: [up.idle[0], down.idle[1]] }, mirror);
};

/** Two baskets on a carrying pole. */
export const POLE = rows(`
  ...bbbbbbbbbbbbbbbbbbbbbb...
  ..bd....................db..
  ...d....................d...
  ..d.d..................d.d..
  .d...d................d...d.
  .d...d................d...d.
  qqqqqqq..............qqqqqqq
  aqaqaqa..............aqaqaqa
  yyyyyyy..............yyyyyyy
  .ddddd................ddddd.
`);
export const peddler: Make = (v, mirror) =>
  figure("people.peddler", person({
    legs: LEGS, hair: [rows(`
  ..wwwwww.
  .wwwwwwwww
  kwkwkwkwww
  .......hh.
  .......h..
`), 0, 1], front: [POLE, -8, -8], inks: { ...[cloth(R.water, 2), cloth(R.lacquer, 1)][v], ...trousers(R.stone, 3), o: R.plaster[3], q: [R.lacquer[3], R.water[4]][v], a: [R.lamp[1], R.tile[4]][v] },
  }), mirror);

export const ninja: Make = (v, mirror) =>
  figure("people.ninja", person({
    legs: LEGS, face: rows(`
  .hhhhhh.
  hhhhhhhh
  hhhhhhhh
  sessesHh
  hhhhhhh.
  .hhhhh..
`), hair: [rows(`
  ..hhhhhh.
  .hhhhhhhh
  .mmmmhhhhrr
  .......hh.rr
`), 0, 1], back: [rows(`
  ..............dd
  .............dd.
  ............g...
  ...........nn...
  .........nn.....
`), -2, -13], inks: { ...[cloth(R.tile, 1), cloth(R.lacquer, 1)][v], ...[trousers(R.tile, 1), trousers(R.lacquer, 1)][v], h: [[R.tile, 1], [R.lacquer, 1]][v] as [number[], number], H: R.tile[0], o: [R.lacquer[2], R.tile[1]][v], n: R.bark[0], w: R.tile[2] },
  }), mirror);

export const child: Make = (v, mirror) => {
  const pose = (leg: Rows, dip: number, spin: number) =>
    lay(
      [leg, 19, 44],
      [rows(`
  ..kkwkkk..
  .kkkkkkkk.
  .kkkkkkkk.
  kkkooooKkk
  s.kkkkkk.s
`), 19, 39 + dip],
      [FACE, 20, 34 + dip],
      [v ? BUN : BOB, 20, (v ? 32 : 33) + dip],
      [rows("b\nb\nb\nb\nb\nb"), 17, 39 + dip],
      [rows(spin ? "r.g\n.w.\ng.r" : ".r.\ngwg\n.r."), 16, 36 + dip],
    );
  const legs = ["..kkkkkk..\n..sss.sss.\n..ss..ss..\n.fff.fff..", "..kkkkkk..\n.sss..sss.\n.ss....ss.\nfff....ff.", "..kkkkkk..\n...sssss..\n...ssss...\n...fff...."].map(rows);
  return figure("people.child", { idle: [pose(legs[0], 0, 0), pose(legs[0], 0, 1)], walk: [pose(legs[1], 0, 0), pose(legs[0], -1, 1), pose(legs[2], 0, 0), pose(legs[0], -1, 1)], inks: { ...SKIN, ...[cloth(R.lamp, 1), cloth(R.lacquer, 2)][v], K: [R.lamp[0], R.lacquer[0]][v], o: [R.tile[2], R.lamp[2]][v], r: R.lacquer[2] } }, mirror, { fps: 3 });
};

/** Sits on a stump with a rod over the water. */
export const fisher: Make = (_v, mirror) => {
  const pose = (dip: number) =>
    lay(
      [rows(`
  .bbbbbbbb.
  .bbbbbbbb.
  .bbbbbbbb.
`), 20, 45],
      [rows(`
  ..pppppppp
  .ppppppppp
  .ppp.kkkkk
  .ppp......
  .fff......
`), 18, 43],
      [TORSO, X, 36],
      [FACE, X + 1, 31],
      [KASA, X - 2, 28],
      [rows(`
  bb................
  l.bb..............
  l...bb............
  l.....bb..........
  l.......bb........
  l.........bb......
  l...........bb....
  l.............bb..
  l.................
  l.................
`), 2, 34 + dip],
      [rows("l\nl\nr\nw"), 2, 43 + dip],
    );
  return figure("people.fisher", { idle: [pose(0), pose(1)], inks: { ...SKIN, ...cloth(R.water, 2), ...trousers(R.tile, 1), o: R.plaster[2], l: R.tile[4], r: R.lacquer[2] } }, mirror, { fps: 1 });
};

export const sumo: Make = (_v, mirror) => {
  const LEG = [`
  .rrrrrrrrrrrr.
  .ssrrrrrrrrss.
  .sssssrrsssss.
  .ssss.rr.ssss.
  .ssss....ssss.
  .sss......sss.
`, `
  .rrrrrrrrrrrr.
  .ssrrrrrrrrss.
  sssssrrrrsssss
  sssss.rr.sssss
  ssss......ssss
  sss........sss
`].map(rows);
  const pose = (leg: number, dip: number) =>
    lay([LEG[leg], 17, 42], [rows(`
  ...sssssssss...
  .ssssssssssssss
  sssssssssssssss
  ssscsssscssssss
  sscssssssscssss
  .sssssssssssss.
  .ssssssssssssss
  ..rrrrrrrrrrrr.
`), 16, 34 + dip], [FACE, 19, 29 + dip], [TOPKNOT, 19, 27 + dip]);
  return figure("people.sumo", { idle: [pose(0, 0), pose(0, 1)], walk: [pose(1, 0), pose(0, -1)], inks: { ...SKIN, r: [R.lacquer, 1] } }, mirror, { fps: 1.5 });
};

/** Samurai on horseback. */
export const rider: Make = (v, mirror) => {
  const pose = (horse: Rows, dip: number) =>
    lay([horse, 0, 0], [rows(`
  .rrrrrrrr.
  .rrpppprr.
  ..pppppr..
  ..pppp....
  ..ppp.....
  ..fff.....
`), 19, 34 + dip], [ARMOUR, X + 1, 27 + dip], [FACE, X + 2, 22 + dip], [KABUTO, X + 1, 19 + dip], [rows(`
  ....dd
  ..dd..
  dd....
`), 14, 33 + dip], v ? [SPEAR, 17, 13 + dip] : [KATANA, 18, 32 + dip]);
  return figure("people.rider", {
    idle: HORSE.idle.map((h, i) => pose(h, i ? 1 : 0)),
    walk: HORSE.walk.map((h, i) => pose(h, i & 1 ? -1 : 0)),
    inks: { ...SKIN, ...HORSE_INKS[v ? 2 : 0], ...cloth(v ? R.tile : R.lacquer, 2), ...trousers(R.tile, 1), o: R.lamp[1], h: [R.tile, 1], H: R.lamp[1], n: R.bark[0], v: R.tile[4], r: [R.lacquer, 1] },
  }, mirror);
};

/** Rickshaw with its runner in front, empty or with a passenger. */
export const rickshaw: Make = (v, mirror) => {
  const runner = person({ legs: LEGS, hair: [KASA, -3, -1], inks: { ...cloth(R.tile, 2), ...trousers(R.plaster, 2), o: R.lacquer[2] } });
  const guest = person({ legs: GOWN, hair: [BUN, 0, 0], inks: { ...cloth(R.water, 3), o: R.lamp[1], s: [R.plaster, 3], c: R.lacquer[3] } });
  const wheel = (p: Parameters<Parameters<typeof piece>[0]["draw"]>[0], y: number) => {
    const r = 7;
    p.iso.planeY(y, 9 - r, 9 + r + 1, 0, r * 2 + 1, (x, z) => {
      const [a, b] = [x - 9, z - r];
      const q = Math.hypot(a, b);
      if (q > r + 0.3) return 0;
      return q > r - 1.3 ? R.bark[0] : q < 1.8 ? R.lamp[1] : Math.abs(a) < 0.6 || Math.abs(b) < 0.6 || Math.abs(Math.abs(a) - Math.abs(b)) < 0.6 ? R.lacquer[2] : 0;
    });
  };
  const hood = (x: number) => 21 + Math.sqrt(Math.max(0, 1 - ((x - 8) / 9) ** 2)) * 14;
  return piece({
    key: "people.rickshaw", size: [2, 1], height: 40, room: 14, mirror, frames: 2, fps: 1.5,
    draw: (p, f) => {
      wheel(p, 1);
      p.box(2, 3, 8, 17, 13, 11, R.lacquer, 1);
      p.box(2, 3, 11, 5, 13, 22, R.lacquer, 2);
      p.box(5, 3, 11, 14, 13, 14, R.lacquer, 2);
      // Folding hood behind and over the seat.
      p.field(0, 12, 2, 14, hood, 3, (x, _y, d) => (d === 2 ? R.lacquer[1] : x % 4 === 0 ? R.tile[0] : x < 4 ? R.tile[1] : R.tile[2]));
      p.iso.planeY(14, 0, 12, 13, 36, (x, z) => (z > hood(x) - 1 || z < 13 + x * 0.9 ? 0 : (x * 2 + z) % 9 < 1 ? R.tile[0] : R.tile[mirror ? 0 : 1]));
      p.cast(0, 2, 11, 12, 14, 32);
      if (v) stamp(p, guest.idle[f].map((l, i) => (i > 43 ? ".".repeat(l.length) : l)), guest.inks, !mirror, 13, 8, 10);
      p.line([17, 3, 9], [33, 3, 11], R.bark[1]);
      wheel(p, 15);
      p.cast(2, 14, 0, 16, 15, 14);
      stamp(p, runner.idle[f], runner.inks, !mirror, 29, 8);
      castSheet(p, runner.idle[0], !mirror, 29, 8);
      p.line([17, 13, 9], [35, 13, 11], R.bark[2]);
    },
  });
};

export const slide = (sheet: Rows, d: number): Rows => sheet.map((l) => (d < 0 ? l.slice(-d) + ".".repeat(-d) : ".".repeat(d) + l.slice(0, l.length - d)));

/** Litter that two men carry on a pole. */
export const palanquin: Make = (v, mirror) => {
  const man = person({ legs: LEGS, hair: [TOPKNOT, 0, 0], inks: { ...cloth(v ? R.foliage : R.tile, 2), ...trousers(R.sand, 3), o: R.plaster[3] } });
  const box = rows(`
  xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ...............xx....xx.................
  ............zzzzzzzzzzzzzz..............
  ...........zzzzzzzzzzzzzzzz.............
  ............vvvvvvvvvvvvvv..............
  ............vqqqqvvvvqqqqv..............
  ............vqqqqvvvvqqqqv..............
  ............vqqqqvvvvqqqqv..............
  ............vqqqqvvvvqqqqv..............
  ............vvvvvvvvvvvvvv..............
  ............vjvvjvvjvvjvvv..............
  ............vvvvvvvvvvvvvv..............
  ............zzzzzzzzzzzzzz..............
`);
  const pose = (a: Rows, dip: number) => lay([slide(a, -16), 0, 0], [slide(a, 13), 0, 0], [box, 4, 31 + dip]);
  return figure("people.palanquin", {
    idle: man.idle.map((m, i) => pose(m, i)), walk: man.walk!.map((m, i) => pose(m, i & 1 ? -1 : 0)),
    inks: { ...man.inks, x: [R.wood, 2], z: R.bark[0], v: v ? [R.lacquer, 1] : [R.tile, 1], q: R.plaster[3], j: R.lamp[1] },
  }, mirror);
};

/** Horse with bales on its back. */
export const packhorse: Make = (v, mirror) => {
  const load = rows(`
  ..zzzzzzz..
  .zzzxzzzzz.
  zzzzxzzzzzz
  zzzzxzzzzzz
  .zzzxzzzzz.
  ..zzxzzzz..
`);
  const pose = (horse: Rows, dip: number) => lay([horse, 0, 0], [load, 22, 31 + dip]);
  return figure("people.packhorse", {
    idle: HORSE.idle.map((h, i) => pose(h, i ? 1 : 0)), walk: HORSE.walk.map((h, i) => pose(h, i & 1 ? -1 : 0)),
    inks: { ...HORSE_INKS[v % 3], z: v % 2 ? [R.lacquer, 2] : [R.sand, 2], x: R.bark[1] },
  }, mirror);
};

/** Man who pulls a cart full of goods. */
export const carter: Make = (v, mirror) => {
  const man = person({ legs: LEGS, hair: v ? [KASA, -3, -1] : [TOPKNOT, 0, 0], inks: { ...cloth([R.tile, R.earth, R.foliage][v % 3], 2), ...trousers(R.plaster, 2), o: R.lacquer[2] } });
  const cart = rows(`
  .........gg..gggg..gg....
  ........gggggggggggggggg.
  .......gggGgggggGgggggggg
  ..........................
  xxxxxxxxxxxxxxxxxxxxxxxxxx
  .......xxxxxxxxxxxxxxxxxx.
  ............zzzzz.........
  ...........zz.z.zz........
  ...........z..z..z........
  ...........zzzxzzz........
  ...........z..z..z........
  ...........zz.z.zz........
  ............zzzzz.........
`);
  const pose = (m: Rows) => lay([slide(m, -13), 0, 0], [cart, 18, 35]);
  return figure("people.carter", {
    idle: man.idle.map(pose), walk: man.walk!.map(pose),
    inks: { ...man.inks, x: [R.wood, 2], z: R.bark[0], g: [[R.sand, R.wood, R.foliage][v % 3], 2], G: R.bark[1] },
  }, mirror);
};

// Folk of the magic world

export const EARS = rows(`
  .....hhhh..
  ...ghhhhhh.
  ..hhhhhhhhh
  .hhhhhhhhhh
  hhhhhhhhhhh
  h..s..hhhhh
  .....sshhhh
  ........hhh
  ........hhh
  ........hh.
`);
const BOW = rows(`
  .bb..
  ..bb.
  ...bb
  ....b
  ....b
  ....b
  ...bb
  ..bb.
  .bb..
`);
/** Tall, with long hair and pointed ears. */
export const elf: Make = (v, mirror) =>
  figure("people.elf", person({ legs: v % 2 ? GOWN : HAKAMA, hair: [EARS, 0, 0], back: v % 2 ? undefined : [BOW, 8, -8], inks: { ...cloth([R.foliage, R.water, R.plaster][v % 3], 2), ...trousers(R.sand, 2), o: R.lamp[1], h: [[R.lamp, 1], [R.plaster, 2], [R.water, 4]][v % 3] as never } }), mirror);

export const BEARD = rows(`
  ..hhhhhh..
  .hhhhhhhh.
  hhhhhhhhhh
  hsessesshh
  hhsssshhhh
  hhhhhhhhh.
  .hhhhhhh..
  ..hhhhh...
  ...hhh....
`);
const HELM = rows(`
  ....mm....
  ..mmmmmm..
  .mmmmmmmm.
  mgmmmmmmgm
`);
export const HAMMER = rows(`
  mmmm
  mmmm
  mmmm
  .bb.
  .bb.
  .bb.
  .bb.
  .bb.
`);
/** Short and broad, with a beard and a hammer. */
export const dwarf: Make = (v, mirror) => {
  const man = person({ legs: LEGS, hair: [HELM, 0, 3], face: BEARD, front: [HAMMER, -2, -7], inks: { ...cloth([R.lacquer, R.tile, R.earth][v % 3], 2), ...trousers(R.bark, 2), o: R.lamp[1], h: [[R.earth, 3], [R.stone, 3], [R.lamp, 0]][v % 3] as never, m: [R.tile, 3], g: R.lamp[1] } });
  // Two rows of the legs and two of the chest go, which makes them short.
  const short = (s: Rows) => {
    const cut = s.filter((_, i) => i !== 43 && i !== 44 && i !== 38 && i !== 39);
    return [...Array<string>(s.length - cut.length).fill(".".repeat(s[0].length)), ...cut];
  };
  return figure("people.dwarf", { ...man, idle: man.idle.map(short), walk: man.walk!.map(short) }, mirror);
};

export const HAT = rows(`
  .........hh..
  ........hhh..
  ......hhhh...
  .....hhhhh...
  ....hhghhh...
  ...hhhhhhhh..
  hhhhhhhhhhhhh
  ...x....xxx..
`);
export const WAND = rows(`
  .z.
  zzz
  .z.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
  .b.
`);
/** Robe, pointed hat and a staff with a light on it. */
export const mage: Make = (v, mirror) =>
  figure("people.mage", person({ legs: GOWN, hair: [HAT, -1, -1], front: [WAND, -3, -8], inks: { ...cloth([R.tile, R.lacquer, R.water][v % 3], 1), o: R.lamp[1], h: [[R.tile, 1], [R.lacquer, 1], [R.water, 1]][v % 3] as never, x: [R.plaster, 2], z: MARK[3] } }), mirror);

export const FOXEARS = rows(`
  .hh....hh.
  .hhh..hhh.
  .hhhhhhhh.
  hhhhhhhhhh
  hhhhhhhhhh
  h......hhh
  .......hh.
`);
const TAIL = rows(`
  ....hhh.
  ...hhhhh
  ..hhhhhh
  .hhhhhww
  hhhhh.w.
  hhh.....
`);
/** With the ears and the tail of a fox, a wolf or a cat. */
export const beast: Make = (v, mirror) =>
  figure("people.beast", person({ legs: LEGS, hair: [FOXEARS, -1, 0], back: [TAIL, 10, -4], inks: { ...cloth([R.foliage, R.earth, R.tile][v % 3], 2), ...trousers(R.sand, 1), o: R.bark[1], h: [[R.lamp, 0], [R.stone, 2], [R.plaster, 2]][v % 3] as never } }), mirror);
