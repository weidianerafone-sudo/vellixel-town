import { active } from "./circle";
import type { SpriteKey } from "../art/registry";
import { Mat } from "../world/types";
import type { Happening } from "./state";
import type { Town } from "./town";

/** Dikes keep storm and high water off the fields and the low houses behind them. */
export const DIKE: SpriteKey = "decor.dike";
export const DIKE_REACH = 4;
/** Most fields that one bad day takes. */
const MOST = 40;
/** Mon for each field that is dug out again. */
export const DIG = 6;

/** Covers some of the open fields with mud, near each other, the way water comes in. Returns the tiles. */
export function drown(t: Town, share: number, only: (k: number) => boolean = () => true): number[] {
  if (active(t.city, "monk")) share /= 2;
  const open = t.paddyTiles.filter((k) => !t.dike[k] && only(k));
  const n = Math.min(MOST, Math.ceil(open.length * share));
  if (!n) return [];
  const from = open[Math.floor(t.random() * open.length)];
  const far = (k: number) => Math.hypot((k % t.n) - (from % t.n), Math.floor(k / t.n) - Math.floor(from / t.n));
  const hit = open.sort((a, b) => far(a) - far(b) || a - b).slice(0, n);
  const { mat, level } = t.world;
  t.commit({ tiles: hit.map((k) => [k, mat[k], level[k], Mat.Dry, level[k]]), add: [], remove: [] });
  t.stale = true;
  return hit;
}

/** The fields are dug out, wherever nothing else was put in the meantime. */
export function restore(t: Town, e: Happening): void {
  if (!e.fields?.length) return;
  t.fresh();
  const { mat, level } = t.world;
  const back = e.fields.filter((k) => mat[k] === Mat.Dry && !t.full[k]);
  if (back.length) t.commit({ tiles: back.map((k) => [k, Mat.Dry, level[k], Mat.Paddy, level[k]]), add: [], remove: [] });
  e.fields = [];
  t.stale = true;
}
