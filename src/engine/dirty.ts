import { LEVEL_H, UNIT } from "../art/iso";
import type { Edit } from "../world/edit";
import { levelUnder, standing, toScreen } from "../world/place";
import { isWet, MAX_LEVEL, type Placed, type World } from "../world/types";
import type { Rect } from "./depth";

type Origin = { ox: number; oy: number };

/** Tiles whose changes are redrawn together. */
const BLOCK = 6;

export function union(a: Rect, b: Rect): Rect {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/** The parts of `a` that lie outside `b`. */
export function subtract(a: Rect, b: Rect): Rect[] {
  const [l, t] = [Math.max(a.x, b.x), Math.max(a.y, b.y)];
  const [r, d] = [Math.min(a.x + a.w, b.x + b.w), Math.min(a.y + a.h, b.y + b.h)];
  if (l >= r || t >= d) return [a];
  return [
    { x: a.x, y: a.y, w: a.w, h: t - a.y },
    { x: a.x, y: d, w: a.w, h: a.y + a.h - d },
    { x: a.x, y: t, w: l - a.x, h: d - t },
    { x: r, y: t, w: a.x + a.w - r, h: d - t },
  ].filter((p) => p.w > 0 && p.h > 0);
}

/** Pixels around a group of tiles, at every height between two terraces. */
function around(i0: number, j0: number, i1: number, j1: number, low: number, high: number, o: Origin, mx: number, my: number): Rect {
  const x0 = (i0 - j1) * UNIT + o.ox - mx;
  const x1 = (i1 - j0) * UNIT + o.ox + mx;
  const y0 = ((i0 + j0) * UNIT) / 2 + o.oy - high * LEVEL_H - my;
  const y1 = ((i1 + j1) * UNIT) / 2 + o.oy - low * LEVEL_H + my;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function objectRect(world: World, o: Placed, origin: Origin, reach: Rect): Rect {
  const { box, at, lift } = standing(world, o);
  const l = lift / LEVEL_H;
  const [mx, my] = o.key === "tree.sakura" ? [100, 44] : o.key === "nature.rock" ? [40, 24] : [30, 24];
  const foot = around(Math.floor(box.x0) - 1, Math.floor(box.y0) - 1, Math.ceil(box.x1) + 1, Math.ceil(box.y1) + 1, l, l, origin, mx - 16, my - 8);
  const n = world.size;
  let higher = false;
  for (let b = -1; b <= MAX_LEVEL; b++) for (let a = -1; a <= MAX_LEVEL; a++) higher ||= world.level[(Math.floor(o.y) + b) * n + Math.floor(o.x) + a] > levelUnder(world, o);
  if (!higher) return foot;
  const p = toScreen(at[0], at[1], origin);
  return union(foot, { x: p.x + reach.x - 2, y: p.y + reach.y - lift - 2, w: reach.w + 4, h: reach.h + 4 });
}

/** Rectangles that hold every pixel of ground an edit can change. Call it after the edit, with the objects that stand on changed tiles. */
export function dirtyRects(world: World, e: Edit, moved: Placed[], origin: Origin, reachOf: (o: Placed) => Rect): Rect[] {
  const n = world.size;
  const blocks = new Map<number, { i0: number; j0: number; i1: number; j1: number; low: number; high: number; wet: boolean }>();
  for (const [k, m0, l0, m1, l1] of e.tiles) {
    const [i, j] = [k % n, Math.floor(k / n)];
    const key = Math.floor(j / BLOCK) * n + Math.floor(i / BLOCK);
    const b = blocks.get(key) ?? { i0: i, j0: j, i1: i, j1: j, low: MAX_LEVEL, high: 0, wet: false };
    blocks.set(key, {
      i0: Math.min(b.i0, i), j0: Math.min(b.j0, j), i1: Math.max(b.i1, i), j1: Math.max(b.j1, j),
      low: Math.min(b.low, l0, l1), high: Math.max(b.high, l0, l1), wet: b.wet || isWet(m0) !== isWet(m1),
    });
  }
  const rects = [...blocks.values()].map((b) => around(b.i0 - 1, b.j0 - 1, b.i1 + 2, b.j1 + 2, 0, b.high, origin, b.wet ? 84 : 56, b.wet ? 54 : 36));
  for (const o of [...e.remove, ...e.add, ...moved]) rects.push(objectRect(world, o, origin, reachOf(o)));
  if (rects.length > 40) return [rects.reduce(union)];
  return rects.map((r) => {
    const [x, y] = [Math.floor(r.x), Math.floor(r.y)];
    return { x, y, w: Math.ceil(r.x + r.w) - x, h: Math.ceil(r.y + r.h) - y };
  });
}
