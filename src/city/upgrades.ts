import { defOf, type SpriteKey } from "../art/registry";
import type { Placed } from "../world/types";
import { CARRY, MANA_GIVE, POWER_GIVE } from "./realm";
import { CATCH, FISH_FOOD, RICE, SERVICES, workOf, type Service } from "./rules";
import type { City } from "./state";
import type { Town } from "./town";

/** Services can be made better in four steps. Each step reaches further, holds more, costs more to keep, and looks nicer. */

export const BEST = 4;
/** These have their own way to grow, or nothing about them that could. */
const FIXED = new Set<SpriteKey>(["building.castle", "building.moongate", "building.rocket", "building.subdock", "building.subpier", "building.caravanserai", "building.dragonpad", "decor.conduit", "decor.trashbin"]);
export const grows = (key: SpriteKey) => SERVICES[key] !== undefined && !FIXED.has(key);

export const gradeOf = (c: City, id: number) => c.grades.get(id) ?? 0;
/** How much more it holds and does than a plain one. */
export const boost = (grade: number) => 1 + 0.5 * grade;
export const reachOf = (key: SpriteKey, grade: number) => Math.round((SERVICES[key]?.range ?? 0) * (1 + 0.25 * grade));
export const shareOf = (key: SpriteKey, grade: number) => Math.min(95, (SERVICES[key]?.share ?? 0) + 6 * grade);
export const upkeepAt = (key: SpriteKey, grade: number) => Math.round((SERVICES[key]?.upkeep ?? 0) * (1 + 0.35 * grade));
export const upgradePrice = (key: SpriteKey, grade: number) => Math.ceil(((SERVICES[key]?.price ?? 0) * (0.6 + 0.4 * grade)) / 10) * 10;

/** What a service is asked about in the list, in the order of the list. */
export const GROUPS: { name: string; needs: Service["need"][] }[] = [
  { name: "Water", needs: ["water"] },
  { name: "Health", needs: ["health", "grave"] },
  { name: "School", needs: ["learn"] },
  { name: "Safety", needs: ["fire", "safety", "ward", "guild"] },
  { name: "Cleanliness", needs: ["clean", "trash"] },
  { name: "Faith and fun", needs: ["faith", "fun"] },
  { name: "Food", needs: ["rice", "food"] },
  { name: "Traffic", needs: ["ride", "post"] },
  { name: "Power and mana", needs: ["power", "mana"] },
  { name: "Workplaces", needs: ["work"] },
  { name: "Trade and pride", needs: ["trade", "pride", "folk"] },
];

/** A number that the next step changes. */
export interface Gain {
  text: string;
  now: number;
  next: number | null;
  unit: "" | "%";
}
export interface Upgrade {
  id: number;
  key: SpriteKey;
  at: number;
  grade: number;
  gains: Gain[];
  /** For the next step, or null when there is none. */
  price: number | null;
  why: string | null;
  given?: string;
}

/** What one kind holds as built, where that can be counted in things. */
const HOLDS: Partial<Record<SpriteKey, [text: string, n: number]>> = {
  "building.granary": ["Room for rice", RICE.granary],
  "building.fishery": ["Meals", FISH_FOOD],
  "building.dump": ["Cartloads", 220],
  "building.graveyard": ["Graves", 60],
};

export function upgradeOf(t: Town, o: Placed): Upgrade | null {
  if (!grows(o.key) || !o.mine) return null;
  const { city } = t;
  const grade = gradeOf(city, o.id);
  const next = grade < BEST ? grade + 1 : null;
  const gain = (text: string, of: (g: number) => number, unit: Gain["unit"] = ""): Gain => ({ text, now: of(grade), next: next === null ? null : of(next), unit });
  const gains: Gain[] = [];
  const s = SERVICES[o.key]!;
  if (s.range) gains.push(gain("Reach in tiles", (g) => reachOf(o.key, g)));
  const power = POWER_GIVE[o.key];
  const wires = CARRY[o.key];
  const holds = HOLDS[o.key] ?? (CATCH[o.key] ? (["Meals", CATCH[o.key]!] as const) : undefined) ?? (power ? (["Power in kW", power] as const) : wires ? (["Carries kW", wires] as const) : undefined);
  if (holds) gains.push(gain(holds[0], (g) => Math.round(holds[1] * boost(g))));
  else if (s.share) gains.push(gain("Trips off the roads", (g) => shareOf(o.key, g), "%"));
  else if (s.need !== "work" && o.key !== "building.cornerpost" && o.key !== "building.mound") gains.push(gain("Space and effect", (g) => boost(g) * 100, "%"));
  const job = workOf(o.key);
  if (job) gains.push(gain("Jobs", (g) => Math.round(job.n * boost(g))));
  if (MANA_GIVE[o.key]) gains.push(gain("Mana", (g) => Math.round(MANA_GIVE[o.key]! * boost(g))));
  gains.push(gain("Costs a week", (g) => upkeepAt(o.key, g)));
  const price = next === null ? null : upgradePrice(o.key, grade);
  return { id: o.id, key: o.key, at: t.tileOf(o), grade, gains, price, why: price !== null && !t.affords(price) ? "Not enough money" : null, given: city.names.get(o.id) };
}

/** Every service of the player that can grow, the least grown first. */
export function upgradesOf(t: Town): Upgrade[] {
  t.fresh();
  const out: Upgrade[] = [];
  for (const o of t.world.objects) {
    if (!o.mine || !grows(o.key)) continue;
    out.push(upgradeOf(t, o)!);
  }
  return out.sort((a, b) => a.grade - b.grade || a.id - b.id);
}

/** Makes one service better. Returns why not. */
export function upgrade(t: Town, id: number): string | null {
  const o = t.objectOf(id);
  const u = o && upgradeOf(t, o);
  if (!u) return "This cannot be upgraded";
  if (u.price === null) return "This is as good as it gets";
  if (u.why) return u.why;
  t.pay(u.price);
  t.city.grades.set(id, u.grade + 1);
  t.stale = true;
  t.restyled = true;
  t.news.push({ kind: "good", text: "{what} is now at level {n}.", with: { what: u.given ?? defOf(o.key).label, n: u.grade + 2 } });
  return null;
}

/** What it costs to bring some services from where they are to their best. */
export function restPrice(list: Upgrade[]): number {
  let sum = 0;
  for (const u of list) for (let g = u.grade; u.price !== null && g < BEST; g++) sum += upgradePrice(u.key, g);
  return sum;
}
/** Makes services better, the least grown and cheapest first, for as long as the money lasts. Returns the steps taken and what they cost. */
export function uplift(t: Town, ids: number[]): { steps: number; sum: number } {
  const all = new Set(ids);
  const keys = new Map(t.world.objects.filter((o) => all.has(o.id) && o.mine && grows(o.key)).map((o) => [o.id, o.key]));
  let [steps, sum] = [0, 0];
  for (let g = 0; g < BEST; g++)
    for (const [id, key] of [...keys].filter(([q]) => gradeOf(t.city, q) === g).sort((a, b) => upgradePrice(a[1], g) - upgradePrice(b[1], g))) {
      const price = upgradePrice(key, g);
      if (!t.affords(price)) continue;
      t.pay(price);
      t.city.grades.set(id, g + 1);
      steps++;
      sum += price;
    }
  if (steps) t.stale = t.restyled = true;
  return { steps, sum };
}
