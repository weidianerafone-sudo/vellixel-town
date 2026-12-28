import { LEVEL_H, UNIT } from "../art/iso";
import { footprintOf, type SpriteKey } from "../art/registry";
import type { Box } from "../engine/depth";
import { MAX_LEVEL, type Placed, type World } from "./types";

/** Half the ground width of single-tile items, in tiles. */
const RADIUS: Partial<Record<SpriteKey, number>> = { "nature.rock": 0.45, "nature.bush": 0.45, "decor.lantern": 0.35 };
const radius = (key: SpriteKey) => RADIUS[key] ?? (key.startsWith("tree") || key.startsWith("nature") ? 0.3 : 0.45);

export interface Standing {
  box: Box;
  /** Tile point that the sprite's origin sits on: the back corner of a footprint, or the centre of a single tile. */
  at: [number, number];
  /** Height of the terrace under it, in pixels. */
  lift: number;
}

export type Spot = Pick<Placed, "key" | "facing" | "x" | "y"> & { variant?: number };

export const levelUnder = (world: World, o: Spot) => world.level[Math.floor(o.y - 0.01) * world.size + Math.floor(o.x - 0.01)];

/** Where an object stands. The engine and the terrain baker both use this, so they agree on what hides what. */
export function standing(world: World, o: Spot): Standing {
  const [w, d] = footprintOf(o.key, o.facing);
  const large = w > 1 || d > 1;
  const r = radius(o.key);
  // Everybody walks over rails on the ground.
  if (o.key.endsWith(".ground") && o.key.startsWith("rail.")) return { box: { x0: o.x - 0.5, y0: o.y - 0.5, x1: o.x - 0.4, y1: o.y - 0.4 }, at: [o.x, o.y], lift: levelUnder(world, o) * LEVEL_H };
  return {
    box: large ? { x0: o.x - w, y0: o.y - d, x1: o.x, y1: o.y } : { x0: o.x - r, y0: o.y - r, x1: o.x + r, y1: o.y + r },
    at: large ? [o.x - w, o.y - d] : [o.x, o.y],
    lift: levelUnder(world, o) * LEVEL_H,
  };
}

type Origin = { ox: number; oy: number };

export const toScreen = (x: number, y: number, origin: Origin) => ({
  x: Math.round((x - y) * UNIT + origin.ox),
  y: Math.round(((x + y) * UNIT) / 2 + origin.oy),
});

/** Tile point under a ground pixel, before any terrace lifts it. */
export function toTile(px: number, py: number, origin: Origin): { x: number; y: number } {
  const sum = ((py - origin.oy) * 2) / UNIT;
  const diff = (px - origin.ox) / UNIT;
  return { x: (sum + diff) / 2, y: (sum - diff) / 2 };
}

/** Tile point that is visible at a pixel, looking through no terrace. */
export function pickTile(world: World, px: number, py: number, origin: Origin): { x: number; y: number } {
  const n = world.size;
  for (let l = MAX_LEVEL; l > 0; l--) {
    const t = toTile(px, py + l * LEVEL_H, origin);
    if (t.x >= 0 && t.y >= 0 && t.x < n && t.y < n && world.level[Math.floor(t.y) * n + Math.floor(t.x)] >= l) return t;
  }
  return toTile(px, py, origin);
}
