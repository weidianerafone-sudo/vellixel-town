import { defOf, footprintOf } from "../art/registry";
import type { Deal } from "../city/town";
import type { Edit } from "./edit";
import { PIER } from "./pier";
import type { Placed, World } from "./types";

/**
 * Turns an island a quarter clockwise, together with everything that stands, lies or happens on it.
 *
 * The picture always looks the same way, so what is behind a house comes to the front when the island itself turns.
 * Every building shows one of its two fronts from each side, so no house is ever seen from behind.
 */

const EDGE = 1e-6;

/** A number of tiles from the top corner, along the side that x follows after the turn. A point on a border stays with its tile. */
export const spinPoint = (n: number, x: number, y: number): [number, number] => [n - y, x];
export const spinTile = (n: number, k: number) => (k % n) * n + (n - 1 - Math.floor(k / n));

export function spinThing<T extends Pick<Placed, "key" | "facing" | "x" | "y"> & { variant?: number }>(n: number, o: T): T {
  const [w, d] = footprintOf(o.key, o.facing);
  const facing = defOf(o.key).facings > 1 ? 1 - o.facing : 0;
  // The dock looks out to sea, which now lies on the next side.
  if (o.key === PIER) return { ...o, facing, variant: o.facing ? o.variant : 1 - ((o.variant ?? 0) % 2), x: n - o.y + d, y: o.x };
  // What covers more than one tile is placed by its front corner, the rest by its middle.
  if (w > 1 || d > 1) return { ...o, facing, x: n - o.y + d, y: o.x };
  const x = n - o.y;
  return { ...o, facing, x: Math.abs(x - Math.round(x)) < EDGE ? x + 0.02 : x, y: o.x };
}

function spinGrid(n: number, grid: Uint8Array): Uint8Array {
  const out = new Uint8Array(grid.length);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) out[x * n + (n - 1 - y)] = grid[k];
  return out;
}

/** Changes the island itself. Objects keep their numbers, but are new objects. */
export function spinWorld(world: World): void {
  const n = world.size;
  const tile = (k: number) => spinTile(n, k);
  world.turn = ((world.turn ?? 0) + 1) % 4;
  world.mat = spinGrid(n, world.mat);
  world.level = spinGrid(n, world.level);
  world.taken = spinGrid(n, world.taken);
  world.objects = world.objects.map((o) => spinThing(n, o));
  if (world.joy?.plan) world.joy.plan.at = tile(world.joy.plan.at);
  if (world.joy) world.joy.gifts = world.joy.gifts.map(([k, good]) => [tile(k), good]);
  const { city } = world;
  if (!city) return;
  city.zones = spinGrid(n, city.zones);
  for (const e of city.events) {
    if (e.at !== undefined) e.at = tile(e.at);
    if (e.fields) e.fields = e.fields.map(tile);
  }
  for (const f of city.favours.list) f.at = tile(f.at);
  city.heaven.stars = city.heaven.stars.map(([k, day]) => [tile(k), day]);
  city.abyss.breaches = city.abyss.breaches.map(([k, day]) => [tile(k), day]);
  city.annals.signs = city.annals.signs.map((s) => ({ ...s, x: n - 1 - s.y, y: s.x }));
}

/** Steps that can be undone turn along with the island. */
export const spinEdit = (n: number, e: Edit): Edit => ({
  tiles: e.tiles.map(([k, a, b, c, d]) => [spinTile(n, k), a, b, c, d]), add: e.add.map((o) => spinThing(n, o)), remove: e.remove.map((o) => spinThing(n, o)),
});
export const spinDeal = (n: number, d: Deal): Deal => ({ ...d, ...spinEdit(n, d), zones: d.zones.map(([k, a, b]) => [spinTile(n, k), a, b]) });

/** Where a place of the island as it was made lies now. */
export function spunFrom(world: World, at: [number, number]): [number, number] {
  let [x, y] = at;
  for (let i = 0; i < (world.turn ?? 0); i++) [x, y] = spinPoint(world.size, x, y);
  return [x, y];
}
