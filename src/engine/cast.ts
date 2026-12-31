import { ageOf } from "../city/eras";
import type { Town } from "../city/town";
import { defOf, type SpriteKey } from "../art/registry";
import { worldRealm } from "../joy/joy";
import type { World } from "../world/types";
import { streetsOf } from "./crowd";
import { vehiclesOf } from "./parade";

/** Who and what is likely on the streets of a town, so that all of it is painted while the island opens and not one by one later. */
export function castOf(world: World, town: Town): [key: SpriteKey, variants: number][] {
  const [realm, age] = [worldRealm(world), ageOf(town.city)];
  return [...new Set([...streetsOf(realm, age), ...vehiclesOf(realm, age)])].map((k) => [k, defOf(k).variants]);
}
