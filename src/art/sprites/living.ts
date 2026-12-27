import type { Sprite } from "../canvas";
import { figure, lay, rows, type Rows } from "../figure";
import { FIRE, R } from "../palette";
import { GILT } from "./heavens";
import { MANA, ROSE, type World } from "./worlds";
import { BOB, BUN, cloth, FACE, GOWN, HAKAMA, KASA, LEGS, person, SKIN, TOPKNOT, trousers } from "./people";

/** People at work, at play and on their way home at night. */

type Make = (variant: number, mirror: boolean) => Sprite;

/** Bent over the field: one hand in the mud, and straightened a little with the seedlings held up. */
const BENT: Rows[] = [
  `
  ........kkkkkk....
  ......kkkkkkkkk...
  ..yyy.kkkkkkkkkk..
  .yyyyykkkkkkkKkk..
  yyyyyyyyk..KKkpp..
  .dddddd.s...pppp..
  ..sess..s...pppp..
  ...ss...s...pp.p..
  .......qq...pp.pp.
  ......qqqq..ff.ff.
`,
  `
  ..yyy.............
  .yyyyy.kkkkk......
  yyyyyyykkkkkkk....
  .ddddddkkkkkkkkk..
  ..sess.kkkkkkKkk..
  ..sss.sk...KKkpp..
  ..qq.ss.....pppp..
  .qqqq.......pppp..
  ..qq........pp.p..
  ............pp.pp.
  ............ff.ff.
`,
].map(rows);
/** Two designs plant green seedlings and two cut the ripe rice. */
export const planter: Make = (v, mirror) => {
  const pose = (n: number) => lay([BENT[n], 15, 48 - BENT[n].length]);
  const step = [rows(".fff.fff.."), rows("fff...ff..")];
  return figure("people.planter", {
    idle: [pose(0), pose(0), pose(1), pose(0)], walk: step.map((s, i) => lay([BENT[1].slice(0, 9), 15, 37 + i], [rows(i ? "pp...pp" : ".pp.pp."), 26, 45], [s, 25, 47])),
    inks: { ...SKIN, ...[cloth(R.tile, 2), cloth(R.earth, 2)][v % 2], ...[trousers(R.stone, 2), trousers(R.tile, 1)][v % 2], q: v < 2 ? [R.foliage, 3] : [R.lamp, 2] },
  }, mirror, { fps: 2 });
};

const LAMP = rows(`
  bbbbbbbb
  b.......
  xx......
  yyyy....
  gwwg....
  gwwg....
  yyyy....
  .xx.....
`);
/** Somebody who carries a light through the night, in the dress of each world. */
export const nightWalker = (w: World): Make => (v, mirror) => {
  const gown = v % 3 === 1;
  const look = person({
    legs: gown ? GOWN : v % 3 ? HAKAMA : LEGS,
    hair: gown ? [BUN, 0, 0] : v % 3 ? [TOPKNOT, 0, 0] : [KASA, -3, -1],
    front: [LAMP, -9, -7],
    inks: {
      ...cloth([[R.tile, R.lacquer, R.earth], [R.foliage, R.sakura, R.tile], [R.plaster, R.water, R.sakura], [R.water, R.lacquer, R.stone]][w - 1][v % 3], 2), ...trousers(R.stone, 2), m: R.stone[1],
      o: [R.lamp[2], MANA, GILT[2], ROSE][w - 1], x: R.bark[0], y: [[R.lacquer, 3], [R.water, 4], [GILT, 3], [R.sakura, 3]][w - 1] as [number[], number], g: [FIRE[1], MANA, GILT[3], ROSE][w - 1], w: R.plaster[3],
    },
  });
  const s = figure(`people.night${w}`, look, mirror);
  s.glows = [{ x: mirror ? 10 : -11, y: -7, r: 19 }];
  return s;
};

/** A child that bounces a ball and catches it again. */
export const ballChild: Make = (v, mirror) => {
  const pose = (ball: number, arm: number) => lay(
    [rows("..kkkkkk..\n..sss.sss.\n..ss..ss..\n.fff.fff.."), 21, 44],
    [rows(arm ? "..kkwkkk..\n.kkkkkkkk.\nskkkkkkkk.\nskkooooKkk\n..kkkkkk.s" : "..kkwkkk..\n.kkkkkkkk.\n.kkkkkkkk.\nkkkooooKkk\ns.kkkkkk.s"), 21, 39],
    [FACE, 22, 34], [v % 2 ? BUN : BOB, 22, v % 2 ? 32 : 33],
    [rows(".rr.\nrgyr\nryyr\n.rr."), 15, 44 - ball],
  );
  const poses = [pose(6, 1), pose(3, 0), pose(0, 0), pose(3, 0)];
  return figure("people.temari", { idle: poses, walk: poses, inks: { ...SKIN, ...[cloth(R.lacquer, 2), cloth(R.tile, 2), cloth(R.sakura, 2), cloth(R.foliage, 2)][v], o: R.lamp[2], r: v % 2 ? R.lacquer[2] : R.water[3], y: R.lamp[2], g: R.plaster[3] } }, mirror, { fps: 4 });
};

const STANDARD = rows(`
  bccccc
  bccccc
  bcwwcc
  bcwwcc
  bccccc
  bcwwcc
  bcwwcc
  bccccc
  bccccc
  b.....
  b.....
  b.....
  b.....
  b.....
  b.....
  b.....
  b.....
  b.....
`);
/** Walks in front of a great guest with a tall flag. */
export const herald = (w: World): Make => (v, mirror) =>
  figure(`people.herald${w}`, person({
    legs: HAKAMA, hair: [KASA, -3, -1], front: [STANDARD, -3, -22],
    inks: { ...cloth([R.tile, R.foliage, R.plaster, R.water][w - 1], 2), ...trousers(R.stone, 2), o: R.plaster[3], c: [[R.lacquer, R.tile], [R.sakura, R.water], [GILT, R.water], [R.lacquer, R.water]][w - 1][v % 2][2], w: R.plaster[3] },
  }), mirror);

/** A lord on foot, for the worlds without a palanquin, under a parasol of state. */
export const sovereign = (w: World): Make => (v, mirror) => {
  const shade = rows(`
  .......gg.......
  ....cccccccc....
  ..cccwccccwccc..
  cccccccccccccccc
  c.g.c.g.c.g.c.g.
  .......b........
  .......b........
  .......b........
  .......b........
`);
  return figure(`people.lord${w}`, person({
    legs: GOWN, hair: [rows("..g.g.g..\n..ggggg..\n.hhhhhhh.\n.hhhhhhhh\nhhhhhhhhh\nh.....hhh\n......hhh"), 0, -1], back: [shade, -2, -24],
    inks: { ...cloth([R.lacquer, R.foliage, R.plaster, R.water][w - 1], 3), ...trousers(R.plaster, 2), o: GILT[3], g: GILT[3], c: [[R.lacquer, 2], [R.sakura, 3], [GILT, 2], [R.sakura, 3]][w - 1] as [number[], number], m: R.stone[1], w: R.plaster[3], h: v % 2 ? [R.stone, 3] : [R.bark, 0] },
  }), mirror);
};
