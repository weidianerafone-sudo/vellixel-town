import { getSprite } from "../art/registry";
import { order } from "../engine/depth";
import { levelUnder, standing, toScreen } from "./place";
import { MAX_LEVEL, type World } from "./types";

/** Baked ground of one chunk. X0, Y0 is the world pixel of its first cell. */
export interface Ground {
  w: number;
  X0: number;
  Y0: number;
  /** Ground pixel shown at each screen pixel. */
  source: Int32Array;
  /** Tile position of each ground pixel. */
  U: Float32Array;
  V: Float32Array;
}

type Run = { x: number; y: number; w: number; h: number };

/**
 * Finds terrace edges that rise in front of an object, within a baked rectangle.
 * The engine draws those pixels again right after the object. Returns object id, x, y, w, h.
 */
export function findCovers(world: World, s: Ground, origin: { ox: number; oy: number }, left: number, top: number, wide: number, high: number): Int32Array {
  const out: number[] = [];
  const n = world.size;
  world.objects.forEach((o) => {
    const near = toScreen(o.x, o.y, origin);
    if (near.x < left - 150 || near.x > left + wide + 150 || near.y < top - 60 || near.y > top + high + 340) return;
    const level = levelUnder(world, o);
    let higher = false;
    for (let b = -1; b <= MAX_LEVEL; b++)
      for (let a = -1; a <= MAX_LEVEL; a++) higher ||= world.level[(Math.floor(o.y) + b) * n + Math.floor(o.x) + a] > level;
    if (!higher) return;

    const art = getSprite(o.key, o.variant, o.facing);
    const { box, at, lift } = standing(world, o);
    const p = toScreen(at[0], at[1], origin);
    const f = art.frames[0];
    const x0 = Math.max(p.x - f.ox, left);
    const x1 = Math.min(p.x - f.ox + f.w, left + wide);
    const y0 = Math.max(p.y - f.oy - lift, top);
    const y1 = Math.min(p.y - f.oy - lift + f.h, top + high);
    const hides = (x: number, y: number) => {
      if (!art.frames.some((c) => c.get(x - p.x, y - p.y + lift))) return false;
      const g = s.source[(y - s.Y0) * s.w + x - s.X0];
      // Height of the ground drawn here, from how far it was lifted.
      const z = Math.floor(g / s.w) + s.Y0 - y;
      return z > lift + 1 && order({ x0: s.U[g], y0: s.V[g], x1: s.U[g], y1: s.V[g] }, box) > 0;
    };

    let open: Run[] = [];
    const close = (r: Run) => out.push(o.id, r.x, r.y, r.w, r.h);
    for (let x = x0; x < x1; x++) {
      const next: Run[] = [];
      for (let y = y0; y < y1; y++) {
        if (!hides(x, y)) continue;
        const from = y;
        while (y < y1 && hides(x, y)) y++;
        // A run that repeats the one to its left widens that rectangle.
        const same = open.find((q) => q.y === from && q.h === y - from);
        if (same) {
          same.w++;
          open = open.filter((q) => q !== same);
          next.push(same);
        } else next.push({ x, y: from, w: 1, h: y - from });
      }
      open.forEach(close);
      open = next;
    }
    open.forEach(close);
  });
  return Int32Array.from(out);
}
