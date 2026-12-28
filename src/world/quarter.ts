import { isPlant, itemOf } from "../art/catalog";
import { defOf, footprintOf, type SpriteKey } from "../art/registry";
import { tilesUnder, type Edit, type TileChange } from "./edit";
import type { Plan } from "./plans";
import { isWay, isWet, Mat, type Placed, type World } from "./types";

/** Turns a plan into ground and things, any way round, and finds out whether it fits on the island. */

export interface Quarter {
  /** A whole district: a town leaves out what it may not have yet. */
  big?: true;
  w: number;
  d: number;
  /** For each tile what is laid there: the id of a ground or a zone, or null for what grows there already. */
  ground: (string | null)[];
  /** Places count from the top corner of the quarter. */
  things: Omit<Placed, "id">[];
}

/** Tiles at the edge of the map that nothing may stand on. */
const MARGIN = 4;
const ZONES: Record<string, string> = { H: "zone.home", S: "zone.shop", W: "zone.work", F: "zone.farm" };

const known = new Map<string, Quarter>();

/** `town` leaves the houses to the people and draws zones for them. `turn` counts quarter turns. */
export function quarterOf(plan: Plan, town: boolean, turn = 0): Quarter {
  const name = `${plan.id}/${town}/${turn % 4}`;
  const old = known.get(name);
  if (old) return old;
  const [W, D] = plan.size;
  const ink: Record<string, string | null> = {
    "=": town ? plan.way : plan.road, "+": town ? null : plan.square, "~": "ground.water", p: "ground.paddy", ".": null,
    ...(town ? ZONES : { H: null, S: null, W: null, F: null }),
  };
  let ground = Array<string | null>(W * D).fill(null);
  for (const part of plan.ground.split("; ")) {
    const [sort, ...at] = part.split(" ");
    const [x, y, w, d] = at.map(Number);
    if (!(sort in ink) || x < 0 || y < 0 || x + w > W || y + d > D) throw new Error(`plan ${plan.id}: ${part}`);
    for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) ground[j * W + i] = ink[sort];
  }
  let things = [plan.things, town ? "" : plan.houses].filter(Boolean).flatMap((list) => list.split("; ")).map((part) => {
    const [key, x, y, facing = 0, variant = 0] = part.split(" ").map((v, i) => (i ? Number(v) : v)) as [SpriteKey, number, number, number?, number?];
    const { variants, facings } = defOf(key);
    const f = facing % facings;
    const [w, d] = footprintOf(key, f);
    if (x < 0 || y < 0 || x + w > W || y + d > D) throw new Error(`plan ${plan.id}: ${part}`);
    return { key, variant: variant % variants, facing: f, x, y, w, d };
  });
  let [w, d] = [W, D];
  for (let t = 0; t < turn % 4; t++) {
    const [ow, od] = [w, d];
    const was = ground;
    ground = Array.from({ length: ow * od }, (_, k) => {
      const [x, y] = [k % od, Math.floor(k / od)];
      return was[(od - 1 - x) * ow + y];
    });
    things = things.map((o) => ({ ...o, x: od - o.y - o.d, y: o.x, w: o.d, d: o.w, facing: defOf(o.key).facings > 1 ? 1 - o.facing : 0 }));
    [w, d] = [od, ow];
  }
  const made: Quarter = {
    w, d, ground, ...(plan.big ? { big: true as const } : {}),
    // What covers more than one tile is placed by its front corner, the rest by its middle.
    things: things.map((o) => ({ key: o.key, variant: o.variant, facing: o.facing, x: o.w > 1 || o.d > 1 ? o.x + o.w : o.x + 0.5, y: o.w > 1 || o.d > 1 ? o.y + o.d : o.y + 0.5, mine: true })),
  };
  known.set(name, made);
  return made;
}

/** What laying a quarter would do. `bad` are the tiles in the way, with the reason in `why`. */
export interface Laid {
  why: string | null;
  bad: number[];
  /** Every tile of the quarter that lies on the map. */
  tiles: number[];
  /** Roads and water, for the outline. */
  drawn: number[];
  edit: Edit;
}

/** The top corner that puts the middle of a quarter under a tile point, always inside the map. */
export function cornerOf(q: Quarter, size: number, tx: number, ty: number): [x: number, y: number] {
  const keep = (v: number, long: number) => Math.max(MARGIN, Math.min(size - MARGIN - long, Math.round(v - long / 2)));
  return [keep(tx, q.w), keep(ty, q.d)];
}

/** Levels the ground, clears trees and rocks, and puts everything in its place. `keeps` marks tiles that must stay as they are. */
export function lay(world: World, q: Quarter, x0: number, y0: number, keeps: (k: number, to: string | null) => string | null = () => null): Laid {
  const n = world.size;
  const { mat, level } = world;
  const flat = level[(y0 + (q.d >> 1)) * n + x0 + (q.w >> 1)];
  const out: Laid = { why: null, bad: [], tiles: [], drawn: [], edit: { tiles: [], add: [], remove: [] } };
  const refuse = (k: number, why: string) => {
    out.bad.push(k);
    out.why ??= why;
  };
  const inside = (k: number) => k % n >= x0 && k % n < x0 + q.w && Math.floor(k / n) >= y0 && Math.floor(k / n) < y0 + q.d;
  for (const o of world.objects) {
    if (o.x < x0 - 1 || o.y < y0 - 1 || o.x > x0 + q.w + 9 || o.y > y0 + q.d + 9) continue;
    const under = tilesUnder(world, o).filter(inside);
    if (!under.length) continue;
    if (isPlant(o.key)) out.edit.remove.push(o);
    else for (const k of under) refuse(k, "Something is already here");
  }
  q.ground.forEach((to, i) => {
    const k = (y0 + Math.floor(i / q.w)) * n + x0 + (i % q.w);
    out.tiles.push(k);
    const item = itemOf(to);
    const tool = item && "ground" in item ? item.ground : null;
    const water = tool?.op === "water";
    if (tool) out.drawn.push(k);
    const why = isWet(mat[k]) && !water ? "Needs dry land" : keeps(k, to);
    if (why) return refuse(k, why);
    const wish = water ? (isWet(mat[k]) ? mat[k] : Mat.Fresh) : tool && "mat" in tool ? tool.mat : isWay(mat[k]) || mat[k] === Mat.Paddy || mat[k] === Mat.Sand ? Mat.Grass : mat[k];
    // On a platform roads are of planks, and turf stays away.
    const next = mat[k] !== Mat.Deck ? wish : wish === Mat.Grass ? Mat.Deck : isWay(wish) ? Mat.Board : wish;
    if (next !== mat[k] || flat !== level[k]) out.edit.tiles.push([k, mat[k], level[k], next, flat] as TileChange);
  });
  out.edit.add = placedAt(q, x0, y0).map((o) => ({ ...o, id: -1 }));
  return out;
}

/** The place nearest to a tile where a quarter fits, or null when the island has none. */
export function roomFor(world: World, q: Quarter, tx: number, ty: number, keeps: (k: number) => boolean = () => false): [number, number] | null {
  const n = world.size;
  const full = new Uint8Array(n * n);
  world.mat.forEach((m, k) => (full[k] = Number(isWet(m) || keeps(k))));
  for (const o of world.objects) if (!isPlant(o.key)) for (const k of tilesUnder(world, o)) full[k] = 1;
  // How much is full in the rectangle from the corner to each tile.
  const m = n + 1;
  const sum = new Int32Array(m * m);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sum[(y + 1) * m + x + 1] = full[y * n + x] + sum[y * m + x + 1] + sum[(y + 1) * m + x] - sum[y * m + x];
  let best: [number, number] | null = null;
  let least = Infinity;
  const [cx, cy] = cornerOf(q, n, tx, ty);
  for (let y = 0; y + q.d <= n; y++)
    for (let x = 0; x + q.w <= n; x++) {
      const far = (x - cx) ** 2 + (y - cy) ** 2;
      if (far >= least || sum[(y + q.d) * m + x + q.w] - sum[y * m + x + q.w] - sum[(y + q.d) * m + x] + sum[y * m + x]) continue;
      least = far;
      best = [x, y];
    }
  return best;
}

export const placedAt = (q: Quarter, x0: number, y0: number): Omit<Placed, "id">[] => q.things.map((o) => ({ ...o, x: o.x + x0, y: o.y + y0 }));
