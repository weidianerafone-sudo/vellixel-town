import { SPRITES, type Aged, type SpriteKey } from "../art/registry";
import type { City } from "./state";
import type { Town } from "./town";

/**
 * The Abyssal Dome: a town on the floor of the sea, reached by submarine. The player chooses how deep it lies.
 * Deeper water gives more pearls, but presses harder on the hull. Walls can break, heat has to be kept in balance,
 * and submarines queue at the airlock when the dock is too small.
 */

export type Depth = 1 | 2 | 3;
export const LAYERS: Record<Depth, { name: string; metres: number; hull: number; pearls: number; about: string }> = {
  1: { name: "Shallow Reef", metres: 40, hull: 1, pearls: 1, about: "Sunlight, corals and gentle water" },
  2: { name: "Twilight Trench", metres: 600, hull: 3, pearls: 2.2, about: "Twice the pearls, and heavy water" },
  3: { name: "Abyssal Floor", metres: 4000, hull: 5, pearls: 4, about: "Treasure everywhere, and the sea leans on every wall" },
};
export type Part = "hull" | "pumps" | "dock";
export const PARTS: Record<Part, { name: string; most: number; about: string; price: (n: number) => [mon: number, pearls: number] }> = {
  hull: { name: "Ribbed hull", most: 6, about: "Holds the pressure. Deeper layers need a stronger one", price: (n) => [3000 * n, 12 * n * n] },
  pumps: { name: "Ballast pumps", most: 5, about: "Repair teams dry out a breach sooner", price: (n) => [1800 * (n + 1), 8 * (n + 1)] },
  dock: { name: "Docking bay", most: 5, about: "More submarines pass the airlock each day", price: (n) => [2400 * n, 10 * n] },
};
export const PART_IDS = Object.keys(PARTS) as Part[];
export const HEATS = 5;
/** Mon for one pearl. */
export const PEARL = 45;
const MOST_BREACHES = 4;

export interface Abyss {
  depth: Depth;
  hull: number;
  pumps: number;
  dock: number;
  /** Step of the reactor, 1 to 5. */
  heat: number;
  pearls: number;
  /** Tile of each broken wall and the day on which it broke. */
  breaches: [tile: number, day: number][];
  sealed: number;
}
export const newAbyss = (): Abyss => ({ depth: 1, hull: 1, pumps: 1, dock: 1, heat: 3, pearls: 0, breaches: [], sealed: 0 });

/** The style in which a building of the domes is built: the depth decides which districts mix. */
export function districtOf(a: Abyss, luck: number): 1 | 2 | 3 | 4 {
  const near = luck < 0.62;
  return a.depth === 1 ? (near ? 1 : 2) : a.depth === 2 ? (near ? 2 : 3) : near ? 3 : 4;
}
/** Not every district has a building of every kind: then a neighbour lends its own. */
export const inDome = (d: 1 | 2 | 3 | 4, base: Aged): SpriteKey | null => ([d, 2, 3, 1, 4].map((q) => `deep.${q}.${base}`).find((k) => k in SPRITES) as SpriteKey | undefined) ?? null;

/** How hard the water presses, from 0 to 100, where 100 is more than the hull bears. */
export const strain = (a: Abyss) => Math.round(Math.min(100, 62 + (LAYERS[a.depth].hull - a.hull) * 19));
/** Degrees in the streets. People warm it, deep water cools it. */
export const degrees = (a: Abyss, pop: number) => Math.round(4 + a.heat * 7 - a.depth * 3 + Math.min(9, pop / 160));
export const COMFORT: [cold: number, hot: number] = [14, 25];
export type Climate = "cold" | "good" | "hot";
export const climateOf = (a: Abyss, pop: number): Climate => {
  const d = degrees(a, pop);
  return d < COMFORT[0] ? "cold" : d > COMFORT[1] ? "hot" : "good";
};
/** Submarines that arrive in a day, and those that the airlock can let in. */
export const arrivals = (pop: number) => 2 + Math.floor(pop / 120);
export const berths = (a: Abyss) => 2 + a.dock * 2;
/** Part of the goods that reaches the town. */
export const supply = (a: Abyss, pop: number) => Math.min(1, berths(a) / arrivals(pop));

/** What life under this much water does to the mood of homes. */
export const seaMood = (c: City, pop: number) => {
  if (c.place !== "deep") return 0;
  const a = c.abyss;
  return -a.breaches.length * 4 - (climateOf(a, pop) === "good" ? 0 : 7) - (1 - supply(a, pop)) * 14 - (strain(a) > 90 ? 5 : 0);
};
/** Pearls that divers find in a day. */
export const harvestOf = (t: Town) => {
  const a = t.city.abyss;
  const hot = climateOf(a, t.pop) === "hot" ? 0.6 : 1;
  return LAYERS[a.depth].pearls * (0.25 + t.pop / 900) * supply(a, t.pop) * hot;
};

/** Every day in the domes. */
export function press(t: Town): void {
  const { city } = t;
  if (city.place !== "deep") return;
  const a = city.abyss;
  a.pearls += harvestOf(t);
  const lots = [...city.lots.keys()];
  const risk = 0.004 + Math.max(0, strain(a) - 45) * 0.0009;
  if (city.disasters && city.day >= city.calm * 30 && a.breaches.length < MOST_BREACHES && lots.length > 6 && t.chance() < risk) {
    const k = t.tileOfId(lots[Math.floor(t.chance() * lots.length)]);
    if (k !== undefined) {
      a.breaches.push([k, city.day]);
      t.stale = true;
      t.news.push({ kind: "bad", text: "A wall is leaking! The bulkheads are closed until a repair team has dried it out.", at: k });
    }
  }
  const days = 15 - a.pumps * 2;
  const dry = a.breaches.filter(([, day]) => city.day - day >= days);
  if (dry.length) {
    a.breaches = a.breaches.filter((b) => !dry.includes(b));
    a.sealed += dry.length;
    t.stale = true;
    t.news.push({ kind: "good", text: "The repair team sealed the wall. The bulkheads are open again." });
  }
}

/** Dives deeper or rises. Returns why not. */
export function dive(t: Town, to: Depth): string | null {
  const a = t.city.abyss;
  if (t.city.place !== "deep") return "Dive to the Abyssal Dome first";
  if (!t.city.sandbox && a.hull < LAYERS[to].hull) return "The hull is not strong enough for this depth";
  if (a.depth === to) return null;
  a.depth = to;
  t.stale = true;
  t.news.push({ kind: "good", text: "The domes settle at {n} metres: {place}.", with: { n: LAYERS[to].metres, place: LAYERS[to].name } });
  return null;
}
export const partPrice = (a: Abyss, p: Part) => (a[p] >= PARTS[p].most ? null : PARTS[p].price(a[p]));
export function strengthen(t: Town, p: Part): string | null {
  const a = t.city.abyss;
  const price = partPrice(a, p);
  if (!price) return "It cannot get any better";
  if (!t.city.sandbox) {
    if (a.pearls < price[1]) return "Not enough pearls";
    if (!t.affords(price[0])) return "Not enough money";
    a.pearls -= price[1];
    t.pay(price[0]);
  }
  a[p]++;
  t.stale = true;
  return null;
}
export function warm(t: Town, to: number): void {
  t.city.abyss.heat = Math.max(1, Math.min(HEATS, Math.round(to)));
  t.stale = true;
}
export const sealPrice = (a: Abyss) => 400 * a.depth;
/** Sends every team to the oldest breach at once. */
export function seal(t: Town): string | null {
  const a = t.city.abyss;
  if (!a.breaches.length) return "Every wall is tight";
  if (!t.affords(sealPrice(a))) return "Not enough money";
  t.pay(sealPrice(a));
  a.breaches.shift();
  a.sealed++;
  t.stale = true;
  return null;
}
export function sellPearls(t: Town): string | null {
  const a = t.city.abyss;
  const n = Math.floor(a.pearls);
  if (!n) return "Not enough pearls";
  a.pearls -= n;
  t.pay(-n * PEARL);
  return null;
}

export interface AbyssView {
  known: boolean;
  here: boolean;
  why: string | null;
  depth: Depth;
  strain: number;
  degrees: number;
  climate: Climate;
  heat: number;
  pearls: number;
  daily: number;
  queue: [arrive: number, berths: number];
  breaches: [x: number, y: number, days: number][];
  sealed: number;
  parts: { id: Part; level: number; price: [mon: number, pearls: number] | null }[];
  sealing: number;
}
export function abyssView(t: Town, why: string | null): AbyssView {
  const { city } = t;
  const a = city.abyss;
  const here = city.place === "deep";
  return {
    known: here || city.sisters.some((s) => s.id === "deep"), here, why, depth: a.depth, strain: strain(a), degrees: degrees(a, t.pop), climate: climateOf(a, t.pop), heat: a.heat, pearls: Math.floor(a.pearls), daily: here ? harvestOf(t) : 0,
    queue: [arrivals(t.pop), berths(a)], breaches: here ? a.breaches.map(([k, day]) => [(k % t.n) + 0.5, Math.floor(k / t.n) + 0.5, Math.max(0, 15 - a.pumps * 2 - (city.day - day))]) : [], sealed: a.sealed,
    parts: PART_IDS.map((id) => ({ id, level: a[id], price: partPrice(a, id) })), sealing: sealPrice(a),
  };
}

/** What a save says about it. */
export function unpackAbyss(d: Partial<Abyss> | undefined, num: (v: unknown, lo: number, hi: number, whole?: boolean) => number, tiles: number): Abyss {
  const a = newAbyss();
  if (!d || typeof d !== "object") return a;
  a.depth = num(d.depth ?? 1, 1, 3, true) as Depth;
  for (const p of PART_IDS) a[p] = num(d[p] ?? 1, 0, PARTS[p].most, true);
  a.heat = num(d.heat ?? 3, 1, HEATS, true);
  a.pearls = num(d.pearls ?? 0, 0, 1e7);
  a.sealed = num(d.sealed ?? 0, 0, 1e6, true);
  if (Array.isArray(d.breaches)) for (const b of d.breaches.slice(0, MOST_BREACHES)) a.breaches.push([num(b?.[0], 0, tiles - 1, true), num(b?.[1], 0, 1e7, true)]);
  return a;
}
