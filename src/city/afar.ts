import { pack, unpack } from "../world/save";
import type { Land } from "./realm";
import { Town } from "./town";
import { upgrade, upgradesOf, upkeepAt, type Upgrade } from "./upgrades";

/** The services of the player's other towns, which can grow without going there. */

export type Afar = Partial<Record<Land, Upgrade[]>>;

/** Towns that were read from the save, for as long as the list of services is open. */
const open = new Map<Land, { raw: string; town: Town }>();
export const closeAfar = () => open.clear();

function townAt(t: Town, land: Land): Town | null {
  const raw = t.world.others?.[land];
  if (!raw || land === t.city.place) return null;
  const known = open.get(land);
  if (known?.raw === raw) return known.town;
  const world = unpack(JSON.parse(raw));
  if (!world.city) return null;
  const town = new Town(world);
  open.set(land, { raw, town });
  return town;
}
/** The purse is one for all towns. */
function share(t: Town, there: Town): void {
  there.city.money = t.city.money;
  there.city.sandbox = t.city.sandbox;
  there.city.loans = t.city.loans;
}

export function afarOf(t: Town): Afar {
  const out: Afar = {};
  for (const { id } of t.city.sisters) {
    const there = townAt(t, id);
    if (!there) continue;
    share(t, there);
    out[id] = upgradesOf(there);
  }
  return out;
}

/** Makes a service in another town better. Returns why not. */
export function upgradeAfar(t: Town, land: Land, id: number): string | null {
  const there = townAt(t, land);
  const o = there?.objectOf(id);
  if (!there || !o) return "This cannot be upgraded";
  share(t, there);
  const before = there.city.money;
  const was = there.city.grades.get(id) ?? 0;
  const why = upgrade(there, id);
  if (why) return why;
  t.pay(before - there.city.money);
  t.news.push(...there.hear());
  const raw = JSON.stringify(pack({ ...there.world, others: undefined }));
  t.world.others = { ...t.world.others, [land]: raw };
  open.set(land, { raw, town: there });
  t.city.sisters = t.city.sisters.map((s) => (s.id === land ? { ...s, net: s.net - (upkeepAt(o.key, was + 1) - upkeepAt(o.key, was)) } : s));
  return null;
}
