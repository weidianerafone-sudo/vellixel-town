import type { World } from "../world/types";
import { RANKS, START_MONEY, TAX, Zone } from "./rules";

/** A building that grew by itself. */
export interface Lot {
  /** Object on the island. */
  id: number;
  zone: 1 | 2 | 3;
  tier: 1 | 2 | 3;
  /** Residents, or people at work. */
  pop: number;
  happy: number;
  /** Days since it was built. */
  age: number;
  /** Days that it stood empty. */
  empty: number;
  /** Days that it has been on fire. */
  burn: number;
  /** Days until storm damage is repaired. */
  hurt: number;
}

export interface Books {
  homes: number;
  shops: number;
  works: number;
  services: number;
  roads: number;
  fields: number;
  office: number;
}
export interface Report extends Books {
  /** Months since the start. */
  month: number;
  money: number;
  pop: number;
}

export type EventKind = "fire" | "harvest" | "typhoon" | "festival";
export interface Happening {
  kind: EventKind;
  /** Day on which it is over. */
  until: number;
  /** Lots that it hit. */
  lots: number[];
  /** The player already did something about it. */
  handled?: boolean;
}

export interface City {
  money: number;
  day: number;
  tax: number;
  rank: number;
  seed: number;
  zones: Uint8Array;
  lots: Map<number, Lot>;
  /** Services that the player shut to save money. */
  closed: Set<number>;
  rice: number;
  events: Happening[];
  disasters: boolean;
  /** Month before which nothing bad happens. */
  calm: number;
  /** Month of the last festival. */
  feast: number;
  /** Day until which people grumble about help from outside. */
  shame: number;
  /** Step of the guide, or -1 when it is over. */
  guide: number;
  reports: Report[];
  won: boolean;
  /** Missions whose reward was taken. */
  quests: Set<string>;
}

export const newCity = (size: number, seed: number): City => ({
  money: START_MONEY, day: 0, tax: TAX.start, rank: 0, seed: seed >>> 0, zones: new Uint8Array(size * size), lots: new Map(), closed: new Set(),
  rice: 60, events: [], disasters: true, calm: 14, feast: -12, shame: 0, guide: 0, reports: [], won: false, quests: new Set(),
});

/** The town as plain JSON. Objects are named by their place in the list of the island. */
export interface CityData {
  version: 1;
  money: number;
  day: number;
  tax: number;
  rank: number;
  seed: number;
  rice: number;
  disasters: boolean;
  calm: number;
  feast: number;
  shame: number;
  guide: number;
  won: boolean;
  /** Not in towns from before there were missions. */
  quests?: string[];
  /** Runs of equal zones. */
  zones: number[];
  /** Nine numbers for each lot. */
  lots: number[];
  closed: number[];
  events: Happening[];
  reports: Report[];
}

const tenth = (v: number) => Math.round(v * 10) / 10;

export function packCity(world: World, c: City): CityData {
  const place = new Map(world.objects.map((o, i) => [o.id, i]));
  const zones: number[] = [];
  for (const z of c.zones) {
    if (zones.length && zones[zones.length - 2] === z) zones[zones.length - 1]++;
    else zones.push(z, 1);
  }
  const { day, tax, rank, seed, disasters, calm, feast, shame, guide, won } = c;
  return {
    version: 1, day, tax, rank, seed, disasters, calm, feast, shame, guide, won, quests: [...c.quests], money: tenth(c.money), rice: tenth(c.rice), zones,
    lots: [...c.lots.values()].filter((l) => place.has(l.id)).flatMap((l) => [place.get(l.id)!, l.zone, l.tier, tenth(l.pop), tenth(l.happy), l.age, l.empty, l.burn, l.hurt]),
    closed: [...c.closed].filter((id) => place.has(id)).map((id) => place.get(id)!),
    events: c.events.map((e) => ({ ...e, lots: e.lots.filter((id) => place.has(id)).map((id) => place.get(id)!) })),
    reports: c.reports.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, tenth(v)])) as unknown as Report),
  };
}

const KINDS: EventKind[] = ["fire", "harvest", "typhoon", "festival"];
const REPORT: (keyof Report)[] = ["month", "money", "pop", "homes", "shops", "works", "services", "roads", "fields", "office"];

/** Reads a town. `places` gives the id of each object in the file, or undefined for one that was left out. */
export function unpackCity(data: unknown, size: number, places: (number | undefined)[]): City {
  const damaged = new Error("This island file is damaged.");
  const d = data as Partial<CityData> | null;
  if (!d || typeof d !== "object") throw damaged;
  if (d.version !== 1) throw new Error("This island was made by a newer version of Vellixel.");
  const num = (v: unknown, lo: number, hi: number, whole = false): number => {
    if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi || (whole && !Number.isInteger(v))) throw damaged;
    return v;
  };
  const list = <T,>(v: unknown, most: number): T[] => {
    if (!Array.isArray(v) || v.length > most) throw damaged;
    return v as T[];
  };
  const c = newCity(size, num(d.seed, 0, 0xffffffff, true));
  c.money = num(d.money, -1e9, 1e9);
  c.day = num(d.day, 0, 1e7, true);
  c.tax = num(d.tax, 0, TAX.most, true);
  c.rank = num(d.rank, 0, RANKS.length - 1, true);
  c.rice = num(d.rice, 0, 1e7);
  c.calm = num(d.calm, 0, 1e6, true);
  c.feast = num(d.feast, -12, 1e6, true);
  c.shame = num(d.shame, 0, 1e7, true);
  c.guide = num(d.guide, -1, 20, true);
  if (d.quests !== undefined) for (const q of list<string>(d.quests, 200)) if (typeof q === "string" && q.length < 40) c.quests.add(q);
  // The first guide had four steps.
  if (d.quests === undefined && c.guide >= 0) c.guide = [1, 2, 4, 7][c.guide] ?? -1;
  c.disasters = d.disasters !== false;
  c.won = d.won === true;
  const zones = list<number>(d.zones, size * size * 2);
  let k = 0;
  for (let i = 0; i < zones.length; i += 2) {
    const z = num(zones[i], 0, Zone.Work, true);
    const run = num(zones[i + 1], 1, size * size - k, true);
    c.zones.fill(z, k, (k += run));
  }
  if (k !== size * size) throw damaged;
  const lots = list<number>(d.lots, 9 * size * size);
  if (lots.length % 9) throw damaged;
  for (let i = 0; i < lots.length; i += 9) {
    const [at, zone, tier, pop, happy, age, empty, burn, hurt] = lots.slice(i, i + 9);
    const id = places[num(at, 0, places.length - 1, true)];
    if (id === undefined) continue;
    c.lots.set(id, {
      id, zone: num(zone, 1, 3, true) as Lot["zone"], tier: num(tier, 1, 3, true) as Lot["tier"], pop: num(pop, 0, 100), happy: num(happy, 0, 100),
      age: num(age, 0, 1e7, true), empty: num(empty, 0, 1e7, true), burn: num(burn, 0, 1000, true), hurt: num(hurt, 0, 1000, true),
    });
  }
  for (const at of list<number>(d.closed, places.length)) {
    const id = places[num(at, 0, places.length - 1, true)];
    if (id !== undefined) c.closed.add(id);
  }
  for (const e of list<Happening>(d.events, 100)) {
    if (!e || !KINDS.includes(e.kind)) throw damaged;
    c.events.push({ kind: e.kind, until: num(e.until, 0, 1e7, true), handled: e.handled === true, lots: list<number>(e.lots, places.length).map((at) => places[num(at, 0, places.length - 1, true)]).filter((id) => id !== undefined) });
  }
  for (const r of list<Report>(d.reports, 1000)) c.reports.push(Object.fromEntries(REPORT.map((q) => [q, num(r?.[q], -1e9, 1e9)])) as unknown as Report);
  return c;
}
