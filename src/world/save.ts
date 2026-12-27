import { defOf, isSpriteKey } from "../art/registry";
import { packCity, unpackCity, type CityData } from "../city/state";
import { claimed } from "./edit";
import { OLD_SIZE, SIZE } from "./generate";
import { LAST } from "../city/eras";
import { packTime, unpackTime, type TimeData } from "./time";
import { packJoy, unpackJoy, type JoyData } from "../joy/joy";
import { BEYOND, MAT_COUNT, MAX_LEVEL, type Beyond, type Placed, type World } from "./types";

/** Island as plain JSON. Positions are in hundredths of a tile. */
export interface Snapshot {
  app: "vellixel";
  version: 1;
  /** Ages that the keys of this save know. Older saves have none, and call the future 4. */
  ages?: number;
  size: number;
  /** Runs of equal tiles: material + 16 * level, length, and so on. */
  ground: number[];
  keys: string[];
  /** Six numbers for each object: key, variant, facing, x, y, 1 when the player placed it. */
  objects: number[];
  /** A free island behind the magic gate. */
  place?: Beyond;
  joy?: JoyData;
  /** Quarter turns since it was made. Everything above is told the way it lies now. */
  turn?: number;
  /** The days of a free island. Not in older ones. */
  time?: TimeData;
  /** The town, when there is one. */
  city?: CityData;
  /** Other towns of the same player, each a snapshot written as text. */
  others?: Record<string, string>;
}

export function pack(world: World): Snapshot {
  const ground: number[] = [];
  for (let k = 0; k < world.mat.length; k++) {
    const v = packTile(world.mat[k], world.level[k]);
    if (ground.length && ground[ground.length - 2] === v) ground[ground.length - 1]++;
    else ground.push(v, 1);
  }
  const keys = [...new Set(world.objects.map((o) => o.key))];
  const index = new Map(keys.map((k, i) => [k, i]));
  const objects = world.objects.flatMap((o) => [index.get(o.key)!, o.variant, o.facing, Math.round(o.x * 100), Math.round(o.y * 100), o.mine ? 1 : 0]);
  return { app: "vellixel", version: 1, ages: LAST, size: world.size, ground, keys, objects, ...(world.turn ? { turn: world.turn } : {}), ...(world.place ? { place: world.place } : {}), ...(world.joy ? { joy: packJoy(world.joy) } : {}), ...(world.city ? { city: packCity(world, world.city) } : world.time ? { time: packTime(world) } : {}), ...(world.others && Object.keys(world.others).length ? { others: world.others } : {}) };
}

const whole = (v: unknown, below: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < below;

/** The first 16 materials keep the numbers they always had. Later ones follow in sets of their own. */
const FIRST = 16 * (MAX_LEVEL + 1);
const packTile = (mat: number, level: number) => FIRST * (mat >> 4) + (mat % 16) + 16 * level;
const matOf = (v: number) => (v % 16) + 16 * Math.floor(v / FIRST);

/** Reads a snapshot from a file or from storage. Throws a readable message when it is not a sound island. */
export function unpack(data: unknown): World {
  const s = data as Partial<Snapshot> | null;
  if (!s || typeof s !== "object" || s.app !== "vellixel") throw new Error("This file is not a Vellixel island.");
  if (s.version !== 1) throw new Error("This island was made by a newer version of Vellixel.");
  const damaged = new Error("This island file is damaged.");
  const { size, ground, keys, objects } = s;
  if ((size !== OLD_SIZE && size !== SIZE) || !Array.isArray(ground) || !Array.isArray(keys) || !Array.isArray(objects) || ground.length % 2 || objects.length % 6) throw damaged;
  const mat = new Uint8Array(size * size);
  const level = new Uint8Array(size * size);
  let k = 0;
  for (let i = 0; i < ground.length; i += 2) {
    const [v, run] = [ground[i], ground[i + 1]];
    if (!whole(v, FIRST * Math.ceil(MAT_COUNT / 16)) || matOf(v) >= MAT_COUNT || !whole(run, size * size + 1) || k + run > mat.length) throw damaged;
    mat.fill(matOf(v), k, k + run);
    level.fill((v % FIRST) >> 4, k, k + run);
    k += run;
  }
  if (k !== mat.length) throw damaged;
  // Reiwa came between Heisei and the future, so what an older save calls 4 is now 5.
  const known = s.ages ? keys : keys.map((k) => (typeof k === "string" ? k.replace(/^((?:ages|renew)\.)4(?=\.)|^(people\.r(?:ide|ail))4$/, "$1$25") : k));
  const list: Placed[] = [];
  const places: (number | undefined)[] = [];
  for (let i = 0; i < objects.length; i += 6) {
    const [q, variant, facing, x, y, mine] = objects.slice(i, i + 6);
    const key = known[q];
    // An item that no longer exists is left out; the rest of the island still opens.
    places.push(isSpriteKey(key) ? list.length : undefined);
    if (!isSpriteKey(key)) continue;
    const def = defOf(key);
    if (!whole(variant, 64) || !whole(facing, 2) || !whole(x, size * 100) || !whole(y, size * 100)) throw damaged;
    list.push({ id: list.length, key, variant: variant % def.variants, facing: facing % def.facings, x: x / 100, y: y / 100, ...(mine ? { mine: true } : {}) });
  }
  const others: Record<string, string> = {};
  for (const [id, text] of Object.entries(s.others ?? {})) if (typeof text === "string") others[id] = text;
  return { size, mat, level, taken: claimed(size, list), objects: list, ...(whole(s.turn, 4) && s.turn ? { turn: s.turn } : {}), ...(s.place && BEYOND.includes(s.place) && !s.city ? { place: s.place } : {}), ...(s.joy ? { joy: unpackJoy(s.joy, size * size) } : {}), ...(s.city ? { city: unpackCity(s.city, size, places) } : { time: unpackTime(s.time, list, places) }), ...(Object.keys(others).length ? { others } : {}) };
}
