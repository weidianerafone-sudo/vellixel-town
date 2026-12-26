import type { SpriteKey } from "../art/registry";
import type { City } from "../city/state";

export enum Mat {
  Water,
  Sand,
  Grass,
  /** Ponds and streams: no surf, may sit on any terrace. */
  Fresh,
  Paddy,
  Path,
  /** Stone paving. */
  Flag,
  Gravel,
  /** Stepping stones in turf. */
  Step,
  Board,
  Moss,
}
export const MAT_COUNT = 11;

export const isWet = (m: number) => m === Mat.Water || m === Mat.Fresh;
export const isTurf = (m: number) => m !== Mat.Water && m !== Mat.Fresh && m !== Mat.Sand;
/** Surfaces to walk on. They turn into steps where they meet a terrace. */
export const isWay = (m: number) => m === Mat.Path || m === Mat.Flag || m === Mat.Gravel || m === Mat.Board;
/** Materials whose edges follow the tile grid instead of bending. */
export const ON_GRID = Uint8Array.from({ length: MAT_COUNT }, (_, m) => +[Mat.Paddy, Mat.Flag, Mat.Gravel, Mat.Step, Mat.Board].includes(m));

export interface Placed {
  /** Never reused within a world. */
  id: number;
  key: SpriteKey;
  variant: number;
  facing: number;
  /** Front corner for footprints, centre for single-tile items. In tiles. */
  x: number;
  y: number;
  /** Set on what the player put down, as opposed to what grew on the island. */
  mine?: boolean;
}

export interface World {
  size: number;
  mat: Uint8Array;
  level: Uint8Array;
  /** Tiles that ground cover must leave free. */
  taken: Uint8Array;
  objects: Placed[];
  /** The town on it. Without one, the island is for building freely. */
  city?: City;
}

export const MAX_LEVEL = 6;
