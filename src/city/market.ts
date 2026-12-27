import { realmOf, type Realm, type Shape } from "../joy/goods";
import { sourcesOf } from "../joy/joy";
import type { SpriteKey } from "../art/registry";
import type { Placed } from "../world/types";
import { farEnd } from "./procession";
import { DAYS } from "./rules";
import type { Town } from "./town";
import { boost, gradeOf } from "./upgrades";

/** What the workshops of a town make, the store that it lies in, and the ships that come to buy it. */

export type Cargo = "timber" | "stone" | "drink" | "cloth" | "pottery" | "tea" | "fish" | "tools";
export interface CargoFacts {
  id: Cargo;
  /** Its name in each world. */
  names: Record<Realm, string>;
  /** Last part of the key of the workshop that makes it. */
  shop: string;
  /** Pieces that a plain workshop makes in a month. */
  makes: number;
  /** Pieces of other goods for one piece. */
  takes: [Cargo, number][];
  /** Mon for one piece from an ordinary buyer. Merchants in town pay less, and ships that ask for it pay more. */
  value: number;
  shape: Shape;
  tones: [string, string, string];
}
const four = (a: string, b: string, c: string, d: string): Record<Realm, string> => ({ 1: a, 2: b, 3: c, 4: d });
export const CARGO: CargoFacts[] = [
  { id: "timber", names: four("Timber", "Glowwood", "Cloudwood", "Kelpwood"), shop: "lumber", makes: 8, takes: [], value: 6, shape: "log", tones: ["#e0a070", "#a56a44", "#6b4034"] },
  { id: "stone", names: four("Cut stone", "Moonstone", "Cloudstone", "Pearlstone"), shop: "quarry", makes: 7, takes: [], value: 9, shape: "block", tones: ["#dfe4e0", "#aab5be", "#6b7488"] },
  { id: "fish", names: four("Smoked fish", "Dried moonfish", "Dried skyfish", "Dried deep-sea fish"), shop: "smoke", makes: 8, takes: [["timber", 0.25]], value: 11, shape: "fish", tones: ["#e0a070", "#9c5a3c", "#5c3030"] },
  { id: "tea", names: four("Tea", "Moon tea", "Cloud tea", "Kelp tea"), shop: "tea", makes: 7, takes: [], value: 12, shape: "leaf", tones: ["#c4c058", "#7a9a44", "#447040"] },
  { id: "pottery", names: four("Pottery", "Rune pots", "Sunglass", "Coral ware"), shop: "kiln", makes: 7, takes: [["timber", 0.5]], value: 16, shape: "vase", tones: ["#a6d4b2", "#4a9296", "#2f5a78"] },
  { id: "cloth", names: four("Cloth", "Spellcloth", "Cloud silk", "Sea silk"), shop: "weave", makes: 6, takes: [], value: 17, shape: "bolt", tones: ["#fbd3cc", "#cf4035", "#95243b"] },
  { id: "drink", names: four("Sake", "Moon mead", "Sun nectar", "Pearl nectar"), shop: "brew", makes: 7, takes: [], value: 19, shape: "cask", tones: ["#ffe193", "#d49a62", "#6b4034"] },
  { id: "tools", names: four("Iron tools", "Rune tools", "Sky steel tools", "Dome steel tools"), shop: "smith", makes: 6, takes: [["stone", 0.7], ["timber", 0.5]], value: 32, shape: "hammer", tones: ["#dfe4e0", "#aab5be", "#6b4034"] },
];
const byShop = new Map(CARGO.map((c) => [c.shop, c]));
export const cargoOf = (id: Cargo) => CARGO.find((c) => c.id === id)!;
export const cargoName = (id: Cargo, realm: Realm) => cargoOf(id).names[realm];
export const makerKey = (id: Cargo, realm: Realm) => `craft.${realm}.${cargoOf(id).shop}` as SpriteKey;

/** Who comes to buy. Each world has its own way to travel. */
export const TRADERS: Record<Realm, { name: string; here: string; gone: string; idle: string }> = {
  1: { name: "Trade ship", here: "A trade ship is here and asks for {a}, {b} and {c}.", gone: "The trade ship has left. It paid {n} mon.", idle: "The trade ship has left without buying anything." },
  2: { name: "Moon caravan", here: "A moon caravan is here and asks for {a}, {b} and {c}.", gone: "The moon caravan has left. It paid {n} mon.", idle: "The moon caravan has left without buying anything." },
  3: { name: "Cloud galleon", here: "A cloud galleon is here and asks for {a}, {b} and {c}.", gone: "The cloud galleon has left. It paid {n} mon.", idle: "The cloud galleon has left without buying anything." },
  4: { name: "Trade submarine", here: "A trade submarine is here and asks for {a}, {b} and {c}.", gone: "The trade submarine has left. It paid {n} mon.", idle: "The trade submarine has left without buying anything." },
};

export interface Want { cargo: Cargo; /** Pieces that it still takes, and that it asked for. */ left: number; all: number; /** Mon for each piece. */ price: number }
export interface Market {
  stock: Record<Cargo, number>;
  ship: { until: number; wants: Want[]; paid: number } | null;
  /** Day from which the next one may come. */
  rest: number;
  /** Ships that bought something, and what trade has brought in so far. */
  served: number;
  earned: number;
  /** Sells to every ship what it asks for, without being told. */
  auto: boolean;
}
export const newMarket = (): Market => ({ stock: { timber: 0, stone: 0, fish: 0, tea: 0, pottery: 0, cloth: 0, drink: 0, tools: 0 }, ship: null, rest: 0, served: 0, earned: 0, auto: false });

/** Pieces of each kind that fit into the store. A harbour has sheds for more. */
export const roomOf = (t: Town) => 60 + Math.floor(t.might("building.harbor") * 30);
/** Merchants in town take anything at any time, for less. */
export const LOCAL = 0.6;
/** Days that a ship stays, and days between two of them. */
export const DOCKED = 24;
export const APART = 36;
/** Farm workers that keep one loom busy, and rice in a cask of drink. */
const LOOM = 5;
const GRAIN = 2;

export interface Work {
  cargo: Cargo;
  /** Pieces in a month, if nothing is missing. */
  makes: number;
  why: null | "Shut" | "The store is full" | "Needs {what}" | "Needs more farms" | "Needs a fishing hut" | "Waits for rice that is left over";
  /** Goods that are missing. */
  lacks?: Cargo;
}
const isShop = (key: string) => byShop.get(/^craft\.[1-4]\.(\w+)$/.exec(key)?.[1] ?? "");
const craftKeys = (t: Town): Placed[] => t.world.objects.filter((o) => o.mine && isShop(o.key));

/** What one workshop makes now, or why it stands still. */
export function workOf(t: Town, o: Placed): Work | null {
  const c = isShop(o.key);
  if (!c) return null;
  const { city } = t;
  const { stock } = city.market;
  let makes = c.makes * boost(gradeOf(city, o.id));
  // Woodcutters like to work among trees.
  if (c.id === "timber") makes *= 0.6 + Math.min(1, t.nearby(t.wood, t.tileOf(o), 6) / 16);
  const say = (why: Work["why"], lacks?: Cargo): Work => ({ cargo: c.id, makes, why, lacks });
  if (city.closed.has(o.id)) return say("Shut");
  if (stock[c.id] >= roomOf(t)) return say("The store is full");
  if (c.id === "cloth") {
    const looms = t.might(o.key) * LOOM;
    if (t.staff.farm < 1) return say("Needs more farms");
    makes *= Math.min(1, t.staff.farm / looms);
  }
  if (c.id === "fish" && !t.open("building.fishery") && !sourcesOf(t.world).fishing.length && !t.caught) return say("Needs a fishing hut");
  if (c.id === "drink" && city.rice < t.pop * 0.5 + 10) return say("Waits for rice that is left over");
  const lacks = c.takes.find(([q, n]) => stock[q] < (n * makes) / DAYS)?.[0];
  return say(lacks ? "Needs {what}" : null, lacks);
}

/** A day in the workshops, and at the pier. */
export function labour(t: Town): void {
  const { city } = t;
  const { market } = city;
  const { stock } = market;
  const shops = craftKeys(t);
  const room = roomOf(t);
  for (const o of shops) {
    const w = workOf(t, o);
    if (!w || w.why) continue;
    const n = w.makes / DAYS;
    for (const [q, k] of cargoOf(w.cargo).takes) stock[q] = Math.max(0, stock[q] - n * k);
    if (w.cargo === "drink") city.rice = Math.max(0, city.rice - n * GRAIN);
    stock[w.cargo] = Math.min(room, stock[w.cargo] + n);
  }
  const { ship } = market;
  if (ship) {
    if (market.auto) for (const w of ship.wants) vend(t, w.cargo, w.left);
    if (city.day < ship.until) return;
    const say = TRADERS[realmOf(city.place)];
    t.news.push(ship.paid > 0 ? { kind: "good", text: say.gone, with: { n: Math.round(ship.paid) } } : { kind: "info", text: say.idle });
    walk(t, true);
    market.ship = null;
    market.rest = city.day + APART + Math.floor(t.chance() * 20);
  } else if (city.day >= market.rest && city.rank >= 1 && (shops.length || total(market) >= 1)) arrive(t);
}
const total = (m: { stock: Market["stock"] }) => Object.values(m.stock).reduce((a, b) => a + b, 0);
export const storeOf = total;

/** A ship comes. It asks for three goods, more often for some that this town knows. */
export function arrive(t: Town): void {
  const { city } = t;
  const { market } = city;
  const realm = realmOf(city.place);
  const known = new Set(craftKeys(t).map((o) => isShop(o.key)!.id));
  const pool = CARGO.map((c) => ({ c, luck: known.has(c.id) || market.stock[c.id] >= 5 ? 5 : 1 }));
  const pier = Math.min(3, t.might("building.harbor"));
  const wants: Want[] = [];
  while (wants.length < 3) {
    let at = t.chance() * pool.reduce((s, p) => s + p.luck, 0);
    const i = Math.max(0, pool.findIndex((p) => (at -= p.luck) < 0));
    const [{ c }] = pool.splice(i, 1);
    const all = Math.round((10 + city.rank * 5) * (0.7 + t.chance() * 0.7) * (1 + pier * 0.4));
    wants.push({ cargo: c.id, all, left: all, price: Math.round(c.value * (1.3 + t.chance() * 1.1) * (pier ? 1.1 : 1)) });
  }
  market.ship = { until: city.day + DOCKED, wants, paid: 0 };
  walk(t, false);
  const [a, b, c] = wants.map((w) => cargoName(w.cargo, realm));
  t.news.push({ kind: "info", text: TRADERS[realm].here, with: { a, b, c } });
}
/** Porters walk between the pier, or the end of the road, and a workshop. */
function walk(t: Town, home: boolean): void {
  t.fresh();
  const pier = t.world.objects.find((o) => o.key === "building.harbor");
  const shop = craftKeys(t)[0];
  const door = shop ? t.doorOf(shop) : (t.trips[0]?.[0] ?? -1);
  if (door < 0) return;
  const from = pier && t.doorOf(pier) >= 0 ? t.doorOf(pier) : farEnd(t, door);
  if (from !== door) t.errands.push({ kind: "trade", from: home ? door : from, to: home ? from : door });
}

/** Sells to the ship if it asks for this, or else to merchants in town. Returns the money, or 0. */
export function vend(t: Town, id: Cargo, n: number, local = false): number {
  const { market } = t.city;
  const want = local ? undefined : market.ship?.wants.find((w) => w.cargo === id);
  if (!local && !want) return 0;
  const k = Math.min(Math.floor(n), Math.floor(market.stock[id]), want ? want.left : Infinity);
  if (k <= 0) return 0;
  const sum = Math.round(k * (want ? want.price : cargoOf(id).value * LOCAL));
  market.stock[id] -= k;
  market.earned += sum;
  if (want) {
    want.left -= k;
    if (!market.ship!.paid) market.served++;
    market.ship!.paid += sum;
  }
  t.pay(-sum);
  return sum;
}

export interface MarketView {
  realm: Realm;
  room: number;
  stock: Record<Cargo, number>;
  auto: boolean;
  served: number;
  earned: number;
  ship: { days: number; wants: Want[]; paid: number } | null;
  /** Days until the next ship can come, or null while nothing here is worth a journey. */
  next: number | null;
  works: { id: number; key: SpriteKey; at: number; given?: string; work: Work }[];
}
export function marketView(t: Town): MarketView {
  const { city } = t;
  const { market } = city;
  const works = craftKeys(t).map((o) => ({ id: o.id, key: o.key, at: t.tileOf(o), given: city.names.get(o.id), work: workOf(t, o)! }));
  return {
    realm: realmOf(city.place), room: roomOf(t), stock: { ...market.stock }, auto: market.auto, served: market.served, earned: market.earned, works,
    ship: market.ship && { days: Math.max(0, market.ship.until - city.day), wants: market.ship.wants.map((w) => ({ ...w })), paid: market.ship.paid },
    next: city.rank < 1 || (!works.length && total(market) < 1) ? null : Math.max(0, market.rest - city.day),
  };
}

type Num = (v: unknown, lo: number, hi: number, whole?: boolean) => number;
export const packMarket = (m: Market): Market => ({ ...structuredClone(m), stock: Object.fromEntries(Object.entries(m.stock).map(([k, v]) => [k, Math.round(v * 100) / 100])) as Market["stock"] });
export function unpackMarket(data: unknown, num: Num): Market {
  const m = newMarket();
  const d = data as Partial<Market> | null | undefined;
  if (!d || typeof d !== "object") return m;
  for (const { id } of CARGO) m.stock[id] = num(d.stock?.[id] ?? 0, 0, 1e5);
  m.rest = num(d.rest ?? 0, 0, 1e7, true);
  m.served = num(d.served ?? 0, 0, 1e6, true);
  m.earned = num(d.earned ?? 0, 0, 1e9);
  m.auto = d.auto === true;
  if (d.ship) {
    const wants = Array.isArray(d.ship.wants) ? d.ship.wants.slice(0, 5).filter((w) => CARGO.some((c) => c.id === w?.cargo)) : [];
    m.ship = { until: num(d.ship.until, 0, 1e7, true), paid: num(d.ship.paid, 0, 1e9), wants: wants.map((w) => ({ cargo: w.cargo, all: num(w.all, 0, 1e5, true), left: num(w.left, 0, 1e5, true), price: num(w.price, 0, 1e5) })) };
  }
  return m;
}
