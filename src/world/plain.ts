import { footingOf, isPlant } from "../art/catalog";
import { tilesUnder, waterUnder, type Edit } from "./edit";
import { isWet, Mat, type World } from "./types";

/** What goes: trees, rocks and hills, or lakes and rivers as well, or everything but the magic gate. */
export type Plain = "hills" | "water" | "bare";

/** Turns the whole island into level ground in one step. Buildings and roads stay where they are, only lower, unless it is to be bare. */
export function plainEdit(world: World, what: Plain): Edit {
  const { mat, level, size: n } = world;
  const remove = world.objects.filter((o) => (what === "bare" ? o.key !== "building.moongate" : isPlant(o.key) && !o.mine));
  const gone = new Set(remove.map((o) => o.id));
  // Mills, boats and ducks keep the water that they need.
  const wet = new Set<number>();
  if (what !== "hills")
    for (const o of world.objects) {
      if (gone.has(o.id)) continue;
      const near = footingOf(o.key) === "water" ? 2 : /watermill|harbor|fishery|landing/.test(o.key) ? 4 : 0;
      if (near) for (const k of tilesUnder(world, o)) for (let b = -near; b <= near; b++) for (let a = -near; a <= near; a++) wet.add(k + b * n + a);
    }
  const keep = new Set<number>();
  if (what === "bare") for (const o of world.objects) if (!gone.has(o.id)) for (const k of tilesUnder(world, o)) keep.add(k);
  const tiles: Edit["tiles"] = [];
  mat.forEach((m, k) => {
    if (m === Mat.Water) return;
    let to = m;
    if (isWet(m)) to = what === "hills" || wet.has(k) ? m : Mat.Grass;
    else if (m === Mat.Deck) to = what === "bare" && !keep.has(k) ? waterUnder(world, k) : m;
    else if (what === "bare" && m !== Mat.Sand && !keep.has(k)) to = Mat.Grass;
    if (to !== m || (level[k] && m !== Mat.Deck)) tiles.push([k, m, level[k], to, 0]);
  });
  return { tiles, add: [], remove };
}
