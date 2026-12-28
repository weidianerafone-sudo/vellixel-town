import { newAnnals, unpackAnnals, type Annals } from "./annals";
import { unpackCircle, type Notable } from "./circle";
import { newMarket, packMarket, unpackMarket, type Market } from "./market";
import { newAbyss, unpackAbyss, type Abyss } from "./abyss";
import { newHeaven, unpackHeaven, type Heaven } from "./heaven";
import type { World } from "../world/types";
import { COUNTRIES, EXPORTS, KINS, MOST_REP, newGate, ORDERS, STOCK, WARES, WAYS, type Gate, type Good, type Land as Place, type Sister, type Way } from "./realm";
import { unpackEras } from "./eras";
import { newUnrest, unpackUnrest, type Unrest, ratesOf } from "./unrest";
import { newFavours, unpackFavours, type Favours } from "./favours";
import { newLife, packLife, unpackLife, type Life, type LifeData } from "./life";
import { newTale, packTale, unpackTale, type Tale, type TaleData } from "./story";
import { DECREES, LEVIES, LEVY_NAMES, LOANS, RANKS, START_MONEY, TAX, TIERS, Zone, type Decree, type Land, type Level, type Levy } from "./rules";

/** A building that grew by itself. */
export interface Lot {
  /** Object on the island. */
  id: number;
  zone: Land;
  tier: Level;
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
  /** The player wants it to stay as it is. */
  keep?: boolean;
}

export interface Books {
  /** Work outside the zones: offices, restaurants, drivers, teachers. */
  jobs: number;
  homes: number;
  shops: number;
  works: number;
  services: number;
  roads: number;
  fields: number;
  office: number;
  farms: number;
  /** Harbours, relay stations and visitors. */
  trade: number;
  loans: number;
  decrees: number;
  /** What the gate sells, less what it buys. */
  gate: number;
  /** From the other towns. */
  region: number;
}
export interface Report extends Books {
  /** Months since the start. */
  month: number;
  money: number;
  pop: number;
  happy: number;
  /** Meals and trade goods in store. Not in the books of older towns. */
  rice?: number;
  wares?: number;
}

export type EventKind = "fire" | "harvest" | "typhoon" | "festival" | "quake" | "sick" | "flood" | "meteor" | "visitor" | "thief" | "rift" | "storm" | "dragon" | "leak" | "lord" | "protest";
export interface Happening {
  kind: EventKind;
  /** Day on which it is over. */
  until: number;
  /** Lots that it hit. */
  lots: number[];
  /** The player already did something about it. */
  handled?: boolean;
  /** Tile where it happens. */
  at?: number;
  /** Day on which it began. */
  from?: number;
  /** The dragon of the main story, which no gold sends away. */
  boss?: boolean;
  /** Fields under mud. */
  fields?: number[];
  /** Beds that great guests need, and whether they stay in town now. */
  need?: number;
  stays?: boolean;
  /** Everybody stays at home while an illness goes round. */
  shut?: boolean;
}

export interface City {
  money: number;
  day: number;
  /** On homes. */
  tax: number;
  /** On shops, and on workshops. */
  shopTax: number;
  workTax: number;
  /** On everything else that earns money. */
  rates: Record<Levy, number>;
  /** Money borrowed: which loan, and the months left to pay. */
  loans: { id: number; left: number }[];
  decrees: Set<Decree["id"]>;
  /** Names that the player gave to buildings. */
  names: Map<number, string>;
  rank: number;
  seed: number;
  zones: Uint8Array;
  lots: Map<number, Lot>;
  /** Services that the player shut to save money. */
  closed: Set<number>;
  /** How often each service was made better. Plain ones are not in here. */
  grades: Map<number, number>;
  rice: number;
  events: Happening[];
  disasters: boolean;
  /** Month before which nothing bad happens. */
  calm: number;
  /** Month of the last festival. */
  feast: number;
  /** Day until which people grumble about help from outside. */
  shame: number;
  /** Month in which great guests were last announced. */
  lord: number;
  /** Step of the guide, or -1 when it is over. */
  guide: number;
  reports: Report[];
  won: boolean;
  /** Missions whose reward was taken. */
  quests: Set<string>;
  /** Lessons that were learned, by world, the one that runs now, and its step. */
  lessons: Set<string>;
  lesson: string | null;
  lessonAt: number;
  /** Nothing costs anything and everything is open. */
  sandbox: boolean;
  /** Country that this town stands in. */
  place: Place;
  sisters: Sister[];
  /** Ways that lead from the home island to each other town. */
  links: Partial<Record<Place, Way[]>>;
  gate: Gate;
  /** The main story. */
  tale: Tale;
  life: Life;
  favours: Favours;
  unrest: Unrest;
  /** Day on which each age after Edo began. */
  eras: number[];
  /** Keepsakes that were won. */
  keeps: Set<string>;
  /** What was invented here. */
  finds: Set<string>;
  /** Star dust and the courts above the clouds. */
  heaven: Heaven;
  /** The town on the floor of the sea. */
  abyss: Abyss;
  /** Goods of the workshops, and the ship that buys them. */
  market: Market;
  /** People of note who work for the town now. */
  circle: Notable[];
  annals: Annals;
}

export const newCity = (size: number, seed: number): City => ({
  money: START_MONEY, day: 0, tax: TAX.start, shopTax: TAX.start, workTax: TAX.start, rates: Object.fromEntries(LEVY_NAMES.map((q) => [q, TAX.start])) as Record<Levy, number>, loans: [], decrees: new Set(), names: new Map(), rank: 0, seed: seed >>> 0, zones: new Uint8Array(size * size), lots: new Map(), grades: new Map(), closed: new Set(),
  rice: 60, events: [], disasters: true, calm: 14, feast: -12, lord: -12, shame: 0, guide: 0, reports: [], won: false, quests: new Set(), lessons: new Set(), lesson: null, lessonAt: 0, sandbox: false, place: "home", sisters: [], links: {}, gate: newGate(), tale: newTale(), heaven: newHeaven(), market: newMarket(), circle: [], annals: newAnnals(), abyss: newAbyss(), life: newLife(), favours: newFavours(), unrest: newUnrest(), eras: [], keeps: new Set(), finds: new Set(),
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
  lord?: number;
  guide: number;
  won: boolean;
  /** These five are not in older towns. */
  taxes?: [shop: number, work: number];
  rates?: Partial<Record<Levy, number>>;
  loans?: [id: number, left: number][];
  decrees?: string[];
  names?: [place: number, name: string][];
  kept?: number[];
  sandbox?: boolean;
  place?: string;
  sisters?: Sister[];
  links?: Record<string, Way[]>;
  gate?: Gate;
  tale?: TaleData;
  life?: LifeData;
  /** Side quests, whose homes are named by their place in the list too. */
  favours?: Favours;
  unrest?: Unrest;
  eras?: number[];
  finds?: string[];
  keeps?: string[];
  heaven?: Heaven;
  abyss?: Abyss;
  market?: Market;
  circle?: string[];
  annals?: Annals;
  /** Not in towns from before there were missions. */
  quests?: string[];
  lessons?: string[];
  lesson?: [string, number];
  /** Runs of equal zones. */
  zones: number[];
  /** Nine numbers for each lot. */
  lots: number[];
  closed: number[];
  /** Not in older towns. */
  grades?: [place: number, grade: number][];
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
    version: 1, day, lord: c.lord, tax, rank, seed, disasters, calm, feast, shame, guide, won, quests: [...c.quests], lessons: [...c.lessons], ...(c.lesson ? { lesson: [c.lesson, c.lessonAt] as [string, number] } : {}), taxes: [c.shopTax, c.workTax], rates: { ...c.rates }, loans: c.loans.map((l) => [l.id, l.left]), decrees: [...c.decrees],
    names: [...c.names].filter(([id]) => place.has(id)).map(([id, n]) => [place.get(id)!, n]), kept: [...c.lots.values()].filter((l) => l.keep && place.has(l.id)).map((l) => place.get(l.id)!),
    sandbox: c.sandbox, place: c.place, sisters: c.sisters.map((s) => ({ ...s, net: tenth(s.net) })), links: structuredClone(c.links) as Record<string, Way[]>, gate: structuredClone(c.gate), tale: packTale(c.tale),
    life: packLife(c.life, place), eras: [...c.eras], finds: [...c.finds], keeps: [...c.keeps], market: packMarket(c.market), circle: [...c.circle], unrest: structuredClone(c.unrest), annals: structuredClone(c.annals), heaven: structuredClone(c.heaven), abyss: { ...structuredClone(c.abyss), pearls: tenth(c.abyss.pearls) }, favours: { ...structuredClone(c.favours), list: c.favours.list.filter((f) => place.has(f.lot)).map((f) => ({ ...f, lot: place.get(f.lot)! })) },
    money: tenth(c.money), rice: tenth(c.rice), zones,
    lots: [...c.lots.values()].filter((l) => place.has(l.id)).flatMap((l) => [place.get(l.id)!, l.zone, l.tier, tenth(l.pop), tenth(l.happy), l.age, l.empty, l.burn, l.hurt]),
    ...(c.grades.size ? { grades: [...c.grades].filter(([id]) => place.has(id)).map(([id, g]): [number, number] => [place.get(id)!, g]) } : {}),
    closed: [...c.closed].filter((id) => place.has(id)).map((id) => place.get(id)!),
    events: c.events.map((e) => ({ ...e, lots: e.lots.filter((id) => place.has(id)).map((id) => place.get(id)!) })),
    reports: c.reports.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, tenth(v)])) as unknown as Report),
  };
}

const KINDS: EventKind[] = ["fire", "harvest", "typhoon", "festival", "quake", "sick", "flood", "meteor", "visitor", "thief", "rift", "storm", "dragon", "leak", "lord", "protest"];
const REPORT: (keyof Report)[] = ["month", "money", "pop", "homes", "shops", "works", "services", "roads", "fields", "office"];
/** Not in the books of older towns. */
const LATER: (keyof Report)[] = ["jobs", "farms", "trade", "loans", "decrees", "gate", "region", "happy", "rice", "wares"];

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
  [c.shopTax, c.workTax] = [c.tax, c.tax];
  if (d.taxes !== undefined) [c.shopTax, c.workTax] = [num(d.taxes?.[0], 0, TAX.most, true), num(d.taxes?.[1], 0, TAX.most, true)];
  for (const q of LEVY_NAMES) c.rates[q] = num(d.rates?.[q] ?? (LEVIES[q] ? (LEVIES[q] === "shop" ? c.shopTax : c.workTax) : TAX.start), 0, TAX.most, true);
  for (const l of list<[number, number]>(d.loans ?? [], LOANS.length)) c.loans.push({ id: num(l?.[0], 0, LOANS.length - 1, true), left: num(l?.[1], 1, 1000, true) });
  for (const q of list<string>(d.decrees ?? [], 50)) if (DECREES.some((x) => x.id === q)) c.decrees.add(q as Decree["id"]);
  c.rank = num(d.rank, 0, RANKS.length - 1, true);
  c.rice = num(d.rice, 0, 1e7);
  c.calm = num(d.calm, 0, 1e6, true);
  c.feast = num(d.feast, -12, 1e6, true);
  if (d.lord !== undefined) c.lord = num(d.lord, -12, 1e6, true);
  for (const q of list<string>(d.keeps ?? [], 40)) if (typeof q === "string" && q.length < 20) c.keeps.add(q);
  c.shame = num(d.shame, 0, 1e7, true);
  c.guide = num(d.guide, -1, 20, true);
  if (d.quests !== undefined) for (const q of list<string>(d.quests, 600)) if (typeof q === "string" && q.length < 40) c.quests.add(q);
  // The first guide had four steps.
  if (d.lessons !== undefined) for (const q of list<string>(d.lessons, 400)) if (typeof q === "string" && q.length < 40) c.lessons.add(q);
  if (Array.isArray(d.lesson) && typeof d.lesson[0] === "string" && d.lesson[0].length < 40) [c.lesson, c.lessonAt] = [d.lesson[0], Math.max(0, Math.min(9, Math.floor(Number(d.lesson[1])) || 0))];
  if (d.quests === undefined && c.guide >= 0) c.guide = [1, 2, 4, 7][c.guide] ?? -1;
  c.sandbox = d.sandbox === true;
  if (d.place !== undefined) {
    if (!COUNTRIES.some((x) => x.id === d.place)) throw damaged;
    c.place = d.place as Place;
  }
  for (const s of list<Sister>(d.sisters ?? [], COUNTRIES.length)) {
    if (!s || !COUNTRIES.some((x) => x.id === s.id) || typeof s.name !== "string") throw damaged;
    c.sisters.push({ id: s.id, name: s.name.slice(0, 24), pop: num(s.pop, 0, 1e6), happy: num(s.happy, 0, 100), net: num(s.net, -1e6, 1e6) });
  }
  for (const { id } of COUNTRIES) if (d.links?.[id] !== undefined) c.links[id] = list<Way>(d.links[id], 9).filter((w) => Object.hasOwn(WAYS, w));
  if (d.gate !== undefined) {
    const { gate } = c;
    gate.out = list<Good>(d.gate?.out, 20).filter((g) => EXPORTS.some((x) => x.id === g));
    for (const { id } of WARES) {
      gate.orders[id] = num(d.gate.orders?.[id], 0, ORDERS.length - 1, true);
      gate.stock[id] = num(d.gate.stock?.[id], 0, STOCK);
    }
    gate.rep = num(d.gate.rep, 0, MOST_REP);
    gate.calm = num(d.gate.calm, 0, 100);
    for (const q of KINS) gate.kin[q] = num(d.gate.kin?.[q], 0, 1e5);
  }
  if (d.tale !== undefined) c.tale = unpackTale(d.tale ?? {}, num);
  c.life = unpackLife(d.life, places, num);
  c.unrest = unpackUnrest(d.unrest, num, ratesOf(c));
  c.favours = unpackFavours(d.favours, places, num, size * size);
  Object.assign(c, unpackEras(d.eras, d.finds, num));
  c.heaven = unpackHeaven(d.heaven, num, size * size);
  c.abyss = unpackAbyss(d.abyss, num, size * size);
  c.market = unpackMarket(d.market, num);
  c.circle = unpackCircle(d.circle);
  c.annals = unpackAnnals(d.annals, size, num);
  c.disasters = d.disasters !== false;
  c.won = d.won === true;
  const zones = list<number>(d.zones, size * size * 2);
  let k = 0;
  for (let i = 0; i < zones.length; i += 2) {
    const z = num(zones[i], 0, Zone.Farm, true);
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
    const land = num(zone, 1, Zone.Farm, true) as Land;
    c.lots.set(id, {
      id, zone: land, tier: num(tier, 1, TIERS[land].length, true) as Level, pop: num(pop, 0, 200), happy: num(happy, 0, 100),
      age: num(age, 0, 1e7, true), empty: num(empty, 0, 1e7, true), burn: num(burn, 0, 1000, true), hurt: num(hurt, 0, 1000, true),
    });
  }
  for (const q of list<[number, string]>(d.names ?? [], places.length)) {
    const id = places[num(q?.[0], 0, places.length - 1, true)];
    if (id !== undefined && typeof q[1] === "string") c.names.set(id, q[1].slice(0, 24));
  }
  for (const at of list<number>(d.kept ?? [], places.length)) {
    const l = c.lots.get(places[num(at, 0, places.length - 1, true)] ?? -1);
    if (l) l.keep = true;
  }
  for (const at of list<number>(d.closed, places.length)) {
    const id = places[num(at, 0, places.length - 1, true)];
    if (id !== undefined) c.closed.add(id);
  }
  for (const q of list<[number, number]>(d.grades ?? [], places.length)) {
    const id = places[num(q?.[0], 0, places.length - 1, true)];
    if (id !== undefined) c.grades.set(id, num(q[1], 1, 4, true));
  }
  for (const e of list<Happening>(d.events, 100)) {
    if (!e || !KINDS.includes(e.kind)) throw damaged;
    c.events.push({ kind: e.kind, until: num(e.until, 0, 1e7, true), handled: e.handled === true, ...(e.boss === true ? { boss: true } : {}), ...(e.stays === true ? { stays: true } : {}), ...(e.shut === true ? { shut: true } : {}), ...(e.need === undefined ? {} : { need: num(e.need, 0, 1000, true) }), ...(e.fields === undefined ? {} : { fields: list<number>(e.fields, 200).map((k) => num(k, 0, size * size - 1, true)) }), ...(e.at === undefined ? {} : { at: num(e.at, 0, size * size - 1, true) }), ...(e.from === undefined ? {} : { from: num(e.from, 0, 1e7, true) }), lots: list<number>(e.lots, places.length).map((at) => places[num(at, 0, places.length - 1, true)]).filter((id) => id !== undefined) });
  }
  for (const r of list<Report>(d.reports, 1000)) c.reports.push(Object.fromEntries([...REPORT, ...LATER].map((q) => [q, num(r?.[q] ?? (LATER.includes(q) ? 0 : undefined), -1e9, 1e9)])) as unknown as Report);
  return c;
}
