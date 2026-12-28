import type { Joy } from "../joy/joy";
import type { Time } from "./time";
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
  /** Rails for ox trams, and later for trams that run on mana. */
  Rail,
  /** Soft ground between ropes, where caravans keep out of the way. */
  Lane,
  /** Wide highway of cut slabs. */
  Grand,
  // What follows belongs to the magic world, and only a free island can have it.
  Crystal,
  Rune,
  /** The night sky under your feet. */
  Star,
  /** Mushrooms to step on, set in turf. */
  Glowstep,
  Cloud,
  Scale,
  Root,
  /** Tiles with a line of mana that joins up with its neighbours. */
  Mana,
  Dust,
  Violet,
  Lume,
  Pool,
  // Streets of the later ages. In a town the old roads turn into these by themselves.
  /** Setts between curbs, for carriages. */
  Setts,
  Asphalt,
  Avenue,
  /** Pale street with lines of light. */
  Glide,
  /** Small bricks for whoever walks. */
  Paver,
  // More paths and land for free islands.
  Ice,
  Ember,
  Shell,
  Rainbow,
  Gear,
  Lava,
  Frost,
  Coral,
  CloudSea,
  Leaves,
  Dry,
  Snow,
  /** Rolled clay with white lines, for games. */
  Court,
  // Ways above the clouds
  Feather,
  Dawn,
  Prism,
  Zodiac,
  Slate,
  Puffs,
  Ribbon,
  Moon,
  Glass,
  Petals,
  Breeze,
  Aurora,
  Chime,
  // and the land there
  Mint,
  Rose,
  Gilded,
  Storm,
  Night,
  Cotton,
  Rainpool,
  Dew,
  // Ways on the floor of the sea
  Nacre,
  Tidal,
  Kelpway,
  Girder,
  Porthole,
  Basalt,
  Ventway,
  Pearled,
  Barnacle,
  Wreck,
  Current,
  Bonewalk,
  Abyssal,
  // and the land there
  Seabed,
  Reefbed,
  Meadow,
  Ooze,
  Vents,
  Brine,
  Kelpbed,
  Glowbed,
  /** Planks on posts in the water. It counts as dry land, so anything may stand on it. */
  Deck,
}
export const MAT_COUNT = 87;

/** What a road looks like in each age after Edo (a dirt road stays one), then above the clouds and on the sea floor. */
export const REPAVED: Partial<Record<Mat, [Mat, Mat, Mat, Mat, Mat, Mat, Mat]>> = {
  [Mat.Path]: [Mat.Path, Mat.Path, Mat.Path, Mat.Path, Mat.Path, Mat.Shell, Mat.Nacre],
  [Mat.Flag]: [Mat.Setts, Mat.Asphalt, Mat.Asphalt, Mat.Asphalt, Mat.Glide, Mat.Glide, Mat.Porthole],
  [Mat.Grand]: [Mat.Setts, Mat.Avenue, Mat.Avenue, Mat.Avenue, Mat.Glide, Mat.Rainbow, Mat.Pearled],
};
export const seenAs = (m: Mat, age: number | undefined): Mat => (age ? (REPAVED[m]?.[age - 1] ?? m) : m);

export const isWet = (m: number) => m === Mat.Water || m === Mat.Fresh;
export const isTurf = (m: number) => m !== Mat.Water && m !== Mat.Fresh && m !== Mat.Sand && m !== Mat.Deck;
/** Surfaces to walk on. They turn into steps where they meet a terrace. */
export const isWay = (m: number) => m === Mat.Path || m === Mat.Flag || m === Mat.Gravel || m === Mat.Board || m === Mat.Rail || m === Mat.Lane || m === Mat.Grand || (m >= Mat.Crystal && m <= Mat.Mana && m !== Mat.Glowstep) || (m >= Mat.Setts && m <= Mat.Gear) || (m >= Mat.Feather && m <= Mat.Chime && m !== Mat.Puffs) || (m >= Mat.Nacre && m <= Mat.Abyssal);
/** Materials whose edges follow the tile grid instead of bending. */
export const ON_GRID = Uint8Array.from({ length: MAT_COUNT }, (_, m) => +(m >= Mat.Crystal || [Mat.Paddy, Mat.Flag, Mat.Gravel, Mat.Step, Mat.Board, Mat.Rail, Mat.Lane, Mat.Grand].includes(m)));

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
  /** Day of the free island on which it was placed. */
  born?: number;
}

/** Worlds of their own, which free building reaches too. */
export type Beyond = "moon" | "sky" | "deep";
export const BEYOND: Beyond[] = ["moon", "sky", "deep"];

export interface World {
  size: number;
  mat: Uint8Array;
  level: Uint8Array;
  /** Tiles that ground cover must leave free. */
  taken: Uint8Array;
  objects: Placed[];
  /** The town on it. Without one, the island is for building freely. */
  city?: City;
  /** Age that the roads are paved in. Only a picture of the town's age: it is never saved. */
  age?: number;
  /** The calendar of an island without a town. */
  time?: Time;
  /** Set on the free island behind the magic gate. A town knows its own country. */
  place?: Beyond;
  /** Collection, festivals and beasts, which belong to the player. */
  joy?: Joy;
  /** Quarter turns that the player gave the island, 0 to 3. Its data lie the way it is seen. */
  turn?: number;
  /** The other towns of the player, packed, by the country they stand in. */
  others?: Record<string, string>;
}

/** The country that an island lies in. */
export const placeOf = (w: Pick<World, "city" | "place">) => w.city?.place ?? w.place ?? "home";

export const MAX_LEVEL = 6;
