import type { SpriteKey } from "../art/registry";
import { fromShore } from "./ashore";
import { snap, tilesUnder } from "./edit";
import { isWet, Mat, type Placed, type World } from "./types";

/**
 * The submarine dock: a quay on the shore, two tiles deep, and three tiles of open sea in which the boat floats.
 * Its variant and facing say on which side the sea lies, so that it fits every shore.
 */
export const PIER: SpriteKey = "building.subpier";
/** The dock of older islands. It stood on dry land, and still stands where the sea is overhead. */
export const OLD_DOCK: SpriteKey = "building.subdock";
export const isDock = (key: string) => key === PIER || key === OLD_DOCK;
export const LONG = 6;
export const QUAY = 2;
export const BERTH = 3;

type Spot = Omit<Placed, "id">;

/** Null where it may stand, or what is missing there. */
export function pierNeeds(world: World, o: { x: number; y: number; facing: number; variant?: number }): string | null {
  const n = world.size;
  const deep = QUAY + BERTH;
  let dry = 0;
  for (let j = -1; j < deep; j++)
    for (let i = 0; i < LONG; i++) {
      // `j` counts from the back of the quay out to sea.
      const across = (o.variant ?? 0) % 2 ? deep - 1 - j : j;
      const [x, y] = o.facing === 1 ? [o.x - deep + across, o.y - LONG + i] : [o.x - LONG + i, o.y - deep + across];
      const m = world.mat[y * n + x];
      if (m === undefined || (j >= QUAY && m !== Mat.Water)) return "Half of it has to lie in the sea";
      if (j < QUAY && !isWet(m)) dry++;
    }
  return dry >= LONG / 2 ? null : "The quay has to touch the shore";
}

/** Turns the dock to the sea and pulls it to the shore when the pointer comes close to a good place. */
export function berth(world: World, spot: Spot, tx: number, ty: number, may: (s: Spot) => { ok: boolean }): Spot {
  if (spot.key !== PIER) return ashore(world, spot, tx, ty, may);
  if (may(spot).ok) return spot;
  let best: Spot | null = null;
  let score = Infinity;
  for (let q = 0; q < 4; q++) {
    const [variant, facing] = [q >> 1, q & 1];
    for (let b = -5; b <= 5; b++)
      for (let a = -5; a <= 5; a++) {
        const far = Math.hypot(a, b) + (variant === spot.variant && facing === spot.facing ? 0 : 1.5);
        if (far >= score) continue;
        const s = { ...spot, variant, facing, ...snap(PIER, facing, tx + a, ty + b) };
        if (pierNeeds(world, s) || !may(s).ok) continue;
        [best, score] = [s, far];
      }
  }
  return best ?? spot;
}

/** Pulls a jetty, a harbour and the like to the shore when the pointer is on the water close to it. */
function ashore(world: World, spot: Spot, tx: number, ty: number, may: (s: Spot) => { ok: boolean }): Spot {
  if (!fromShore(spot.key) || !tilesUnder(world, spot).some((k) => isWet(world.mat[k])) || may(spot).ok) return spot;
  const near: [number, number][] = [];
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) near.push([a, b]);
  near.sort(([a, b], [c, d]) => Math.hypot(a, b) - Math.hypot(c, d));
  for (const [a, b] of near) {
    const s = { ...spot, ...snap(spot.key, spot.facing, tx + a, ty + b) };
    if (tilesUnder(world, s).some((k) => isWet(world.mat[k])) && may(s).ok) return s;
  }
  return spot;
}
