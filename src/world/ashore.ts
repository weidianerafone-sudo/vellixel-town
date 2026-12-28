import type { SpriteKey } from "../art/registry";
import { isWet, type World } from "./types";

/** Built out from the shore: people walk onto these from land, so they cannot begin in the middle of the water. */
const FROM_SHORE = /^building\.(jetty|watermill|harbor|fishery|landing)$|^tide\.\d\.(ferry|marina|shipyard|rescue|teahouse|paddle|lotus)$|^fishing\.\d\.(pier|deck|boathouse|lighthouse)$|^decor\.(\w*bridge)$/;
/** Ships and wheels need water, so these cannot stand far inland either. */
const BESIDE_WATER = /^building\.(watermill|harbor|fishery|landing)$|^tide\.\d\.(ferry|marina|shipyard|rescue)$/;
/** Planks that people can walk on, so that the next thing may join on to them. */
const WALKWAY = /^building\.jetty$|^decor\.\w*bridge$|^fishing\.\d\.(pier|deck)$/;

export const fromShore = (key: SpriteKey) => FROM_SHORE.test(key);
export const isWalkway = (key: SpriteKey) => WALKWAY.test(key);

const around = (n: number, tiles: number[]) => tiles.flatMap((k) => [k, k + 1, k - 1, k + n, k - n]);

/** Whether some land, a platform or a road touches the tiles. `at` can tell how the ground will be after a change. */
export const touchesLand = (world: World, tiles: number[], at: (k: number) => [mat: number, level: number] = (k) => [world.mat[k], world.level[k]]): boolean => {
  const [, level] = at(tiles[0]);
  return around(world.size, tiles).some((k) => {
    const [m, l] = at(k);
    return !isWet(m) && Math.abs(l - level) < 2;
  });
};

/** What a thing at the shore still misses at a place, or null. `planks` are the tiles of walkways. */
export function shoreNeeds(world: World, key: SpriteKey, tiles: number[], planks: () => Set<number>): string | null {
  if (!FROM_SHORE.test(key)) return null;
  const { mat, size: n } = world;
  if (BESIDE_WATER.test(key) && !tiles.some((k) => [-2, -1, 0, 1, 2].some((b) => [-2, -1, 0, 1, 2].some((a) => isWet(mat[k + b * n + a]))))) return "Needs to stand beside water";
  if (touchesLand(world, tiles)) return null;
  const walk = planks();
  return around(n, tiles).some((k) => walk.has(k)) ? null : "Has to touch land, a platform or a bridge";
}
