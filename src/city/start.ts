import type { SpriteKey } from "../art/registry";
import { claimed, nextId, tilesUnder } from "../world/edit";
import { isWet, Mat, type Placed, type World } from "../world/types";
import { Zone } from "./rules";
import { newCity, type City } from "./state";

/** The fields that are left of the old paddies. The rest is meadow to build on. */
const FIELD = { x0: 104, y0: 127, x1: 109, y1: 130 };

const FIRST: [zone: Zone.Home | Zone.Shop | Zone.Work, key: SpriteKey, variant: number, facing: number, x: number, y: number][] = [
  [Zone.Home, "building.hut", 0, 0, 122, 142], [Zone.Home, "building.hut", 0, 0, 125, 142], [Zone.Shop, "building.market", 0, 0, 128, 142], [Zone.Work, "decor.rack", 0, 0, 131, 142],
];

/** Turns a fresh island into the hamlet that a town begins with. */
export function foundTown(world: World, seed: number): City {
  const n = world.size;
  for (let k = 0; k < world.mat.length; k++) {
    if (world.mat[k] !== Mat.Paddy) continue;
    const [i, j] = [k % n, Math.floor(k / n)];
    if (i < FIELD.x0 || i > FIELD.x1 || j < FIELD.y0 || j > FIELD.y1) world.mat[k] = Mat.Grass;
  }
  // Walkers on the roads take the place of the villagers. The farmhouse stays as the home of the headman.
  world.objects = world.objects.filter((o) => !o.key.startsWith("people.") && o.key !== "building.cottage" && o.key !== "building.storehouse" && !(o.key.startsWith("animal.") && o.x > 100 && o.x < 142 && o.y > 103 && !isWet(world.mat[Math.floor(o.y) * n + Math.floor(o.x)])));
  const city = newCity(n, seed);
  let id = nextId(world);
  for (const [zone, key, variant, facing, x, y] of FIRST) {
    const o: Placed = { id: id++, key, variant, facing, x, y };
    const under = new Set(tilesUnder(world, o));
    world.objects = world.objects.filter((q) => !tilesUnder(world, q).some((k) => under.has(k)));
    world.objects.push(o);
    for (const k of under) city.zones[k] = zone;
    city.lots.set(o.id, { id: o.id, zone, tier: 1, pop: zone === Zone.Home ? 4 : 0, happy: 50, age: 0, empty: 0, burn: 0, hurt: 0 });
  }
  world.taken = claimed(n, world.objects);
  world.city = city;
  return city;
}
