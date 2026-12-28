import { PixelCanvas, type Sprite } from "./canvas";
import { FIRE, MARK, PAPER_LIT, R } from "./palette";
import type { Pen } from "./piece";
import { draw } from "./sprites/homes";

/** What a service gets around it each time it is made better: flowers, lamps, a string of flags, and gold. */

const BUDS = [R.sakura[3], R.plaster[3], MARK[0], FIRE[1]];
const FLAGS = [R.lacquer[2], R.plaster[3], R.water[3], R.lamp[0]];

/** Edges of the ground in the pixels of a pen. Things of one tile have their middle at 0. */
const edges = ([w, d]: readonly [number, number]) => (w === 1 && d === 1 ? [-8, -8, 8, 8] : [0, 0, w * 16, d * 16]);

function front(p: Pen, size: readonly [number, number], grade: number): void {
  const [x0, y0, x1, y1] = edges(size);
  const small = x1 - x0 < 20;
  // Gold on the kerb lies under everything else.
  if (grade > 3) {
    p.box(x0, y1 - 1, 0, x1, y1, 2, R.lamp, 1);
    p.box(x1 - 1, y0, 0, x1, y1, 2, R.lamp, 1);
  }
  const bed = (a: number, along: "x" | "y") => {
    const [q0, q1] = [a, a + 5];
    if (along === "x") p.box(q0, y1 - 3, 0, q1, y1, 3, R.wood, 1);
    else p.box(x1 - 3, q0, 0, x1, q1, 3, R.wood, 1);
    for (let i = 0; i < 5; i++) {
      const [x, y] = along === "x" ? [q0 + i, y1 - 2 + (i % 2)] : [x1 - 2 + (i % 2), q0 + i];
      p.dot(x, y, 4, R.foliage[3]);
      p.dot(x, y, 5, i % 2 ? R.foliage[4] : BUDS[a % 4]);
      if (i % 2 === 0) p.dot(x, y, 6, BUDS[a % 4]);
    }
  };
  // The way to the door stays free.
  const middle = (x0 + x1) / 2;
  if (!small) for (let y = y0 + 5; y + 6 < y1 - 3; y += 9) bed(y, "y");
  for (let x = x0 + (small ? 1 : 5); x + 5 < x1 - (small ? 0 : 4); x += 9) if (small || Math.abs(x + 2.5 - middle) > 7) bed(x, "x");
  if (grade < 2) return;
  const posts: [number, number][] = small ? [[x1 - 1, y1 - 1]] : [[x1 - 1, y0 + 1], [x0 + 1, y1 - 1], [x1 - 1, y1 - 1]];
  for (const [x, y] of posts) {
    p.post(x, y, 0, 14, grade > 3 ? R.lamp : R.stone, 1);
    p.turn(x, y, 14, 19, (t) => (t > 0.8 ? 0.8 : 2.1), PAPER_LIT, 1.4, (t) => (t > 0.8 || t < 0.15 ? (grade > 3 ? R.lamp[1] : R.stone[1]) : 0));
  }
  if (grade < 3 || small) return;
  const [side, left, right] = posts;
  for (const [a, b] of [[left, right], [right, side]]) {
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
    p.line([a[0], a[1], 14], [b[0], b[1], 14], R.bark[1], 3);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const [sx, sy] = p.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 14);
      const y = sy + Math.round(Math.sin(t * Math.PI) * 3);
      const c = FLAGS[i % 4];
      for (const [dx, dy] of [[-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3], [1, 3], [0, 4], [0, 5]]) p.c.set(sx + dx, y + dy, c);
    }
  }
}

/** A tall banner with gold behind the building. */
function back(p: Pen, size: readonly [number, number], f: number): void {
  const [x0, y0] = edges(size);
  const [x, y] = [x0 + 2, y0 + 2];
  const h = 30 + Math.max(...size) * 11;
  p.post(x, y, 0, h, R.lamp, 1);
  p.cloth(y, x + 1, x + 13, h - 12, h - 1, (u, z) => {
    if (z + (u + f > 7 ? 1 : 0) > 10) return 0;
    const star = Math.abs(u - 5) + Math.abs(z - 5) < 3 || (u === 5 && Math.abs(z - 5) < 4) || (z === 5 && Math.abs(u - 5) < 4);
    return star ? R.lamp[1] : R.lacquer[z < 2 ? 1 : 2];
  });
  p.turn(x, y, h, h + 5, (t) => 2.2 - Math.abs(t - 0.5) * 3, R.lamp, 1.5);
}

/** How far it stands above the street: each step gets a higher base of stone. */
const lifted = (grade: number, small: boolean) => (small ? [0, 0, 1, 2, 3] : [0, 0, 3, 5, 7])[grade];
const base = (p: Pen, size: readonly [number, number], grade: number, h: number) => {
  const [x0, y0, x1, y1] = edges(size);
  p.box(x0, y0, 0, x1, y1, h, grade > 3 ? R.plaster : R.stone, 3, (_q, i, e) => (e === h - 1 && grade > 2 ? R.lamp[1] : (i + (e >> 1) * 3) % 7 === 0 ? (grade > 3 ? R.plaster[1] : R.stone[2]) : 0));
};
/** Finer roofs: copper from the third star, and an edge of silver, then of gold, along the outline of the house. */
function gild(c: PixelCanvas, grade: number, roofs: boolean): PixelCanvas {
  const out = new PixelCanvas(c.w, c.h, c.ox, c.oy);
  out.px.set(c.px);
  let top = c.h;
  for (let k = 0; k < c.px.length && top === c.h; k++) if (c.px[k]) top = Math.floor(k / c.w);
  const end = top + (c.oy - top) * 0.55;
  const roof = new Map<number, number>();
  const to = grade > 3 ? R.lacquer : R.water;
  if (grade > 2 && roofs) R.tile.forEach((q, i) => roof.set(q, to[Math.min(i, to.length - 1)]));
  if (roof.size) for (let k = 0; k < c.px.length; k++) out.px[k] = roof.get(c.px[k]) ?? c.px[k];
  const trim = grade > 2 ? [R.lamp[1], R.lamp[0]] : [R.stone[4], R.stone[3]];
  for (let x = 1; x < c.w - 1; x++) for (let y = top; y < end; y++) if (c.px[y * c.w + x]) {
    // Thin things such as poles and ropes stay as they are.
    if (!c.px[(y + 3) * c.w + x] || !c.px[(y + 2) * c.w + x - 1] || !c.px[(y + 2) * c.w + x + 1]) break;
    out.px[y * c.w + x] = trim[0];
    if (grade > 3) out.px[(y + 1) * c.w + x] = trim[1];
    break;
  }
  return out;
}

/** The same picture with what it was given in `grade` steps, from 1 to 4. */
export function adorn(s: Sprite, plain: readonly [number, number], facing: number, grade: number, /** Not where the same colour lies on the ground. */ roofs = true): Sprite {
  if (grade < 1) return s;
  const [x0, y0, x1, y1] = edges(plain);
  const lamps: [number, number, number, number][] = grade < 2 ? [] : x1 - x0 < 20 ? [[x1 - 1, y1 - 1, 16, 12]] : [[x1 - 1, y0 + 1, 16, 13], [x0 + 1, y1 - 1, 16, 13], [x1 - 1, y1 - 1, 16, 13]];
  const over = draw("adorn", [plain[0], plain[1]], 24, facing > 0, lamps, (p) => front(p, plain, grade));
  const behind = grade > 3 ? draw("adorn", [plain[0], plain[1]], 48 + Math.max(...plain) * 12, facing > 0, [], (p) => back(p, plain, 0)) : null;
  const small = x1 - x0 < 20;
  const lift = lifted(grade, small);
  const foot = lift ? draw("adorn", [plain[0], plain[1]], 24, facing > 0, [], (p) => base(p, plain, grade, lift)).frames[0] : null;
  const up = (c: PixelCanvas): PixelCanvas => {
    const out = new PixelCanvas(c.w, c.h, c.ox, c.oy + lift);
    out.px.set(c.px);
    return out;
  };
  const layers = (c: PixelCanvas) => [...(foot ? [foot] : []), ...(behind ? [up(behind.frames[0])] : []), up(grade > 1 && !small ? gild(c, grade, roofs) : c), up(over.frames[0])];
  const stack = (list: PixelCanvas[]): PixelCanvas => {
    const [ox, oy] = [Math.max(...list.map((c) => c.ox)), Math.max(...list.map((c) => c.oy))];
    const out = new PixelCanvas(ox + Math.max(...list.map((c) => c.w - c.ox)), oy + Math.max(...list.map((c) => c.h - c.oy)), ox, oy);
    for (const c of list) for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (c.px[y * c.w + x]) out.set(x - c.ox, y - c.oy, c.px[y * c.w + x]);
    return out;
  };
  const shades = [s.shadow, over.shadow].filter((c) => c !== undefined);
  return { ...s, frames: s.frames.map((c) => stack(layers(c))), ...(shades.length ? { shadow: stack(shades) } : {}), glows: [...(s.glows ?? []), ...(over.glows ?? [])] };
}
