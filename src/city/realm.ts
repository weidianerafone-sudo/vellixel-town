import type { SpriteKey } from "../art/registry";
import type { Town } from "./town";

/** Everything about the gate to the magic world: trade, mana, the folk who come through, and what follows them. */

/** Kinds of country a town can stand in. */
export type Land = "home" | "bay" | "snow" | "valley" | "moon" | "sky" | "deep";

export interface Country {
  id: Land;
  name: string;
  about: string;
  /** Price to found a town there, and the rank that allows it. */
  price: number;
  rank: number;
  /** Ways that can lead there. */
  ways: Way[];
}
export type Way = "road" | "sea" | "rail" | "gate" | "rocket" | "sub";
/** Worlds that ages and seasons do not reach. */
export const isElsewhere = (place: Land) => place === "moon" || place === "sky" || place === "deep";

export const COUNTRIES: Country[] = [
  { id: "home", name: "Home island", about: "Where it all began", price: 0, rank: 0, ways: [] },
  { id: "bay", name: "Pearl Bay", about: "Islets full of fish. Harbours earn half as much again", price: 6000, rank: 2, ways: ["sea"] },
  { id: "valley", name: "Rice Valley", about: "Wide plains. Fields give a third more", price: 9000, rank: 3, ways: ["road", "rail", "sea"] },
  { id: "snow", name: "Snow Country", about: "High terraces and hot springs. Visitors spend twice as much", price: 14000, rank: 4, ways: ["road", "rail"] },
  { id: "moon", name: "Magic World", about: "Beyond the gate: elves, dwarfs, crystals and dragons", price: 5000, rank: 3, ways: ["gate"] },
  { id: "sky", name: "Cloud Kingdom", about: "Above the clouds: falling stars, four proud courts and a broken sun", price: 12000, rank: 5, ways: ["rocket"] },
  { id: "deep", name: "Abyssal Dome", about: "On the floor of the sea: glass domes, trenches full of treasure, and pressure on every wall", price: 14000, rank: 5, ways: ["sub"] },
];
export const countryOf = (id: Land) => COUNTRIES.find((c) => c.id === id)!;

/** A road, a sea route or rails between a town and the home island: its price, and what it adds to the trade between both. */
export const WAYS: Record<Way, { name: string; price: number; share: number; rank: number }> = {
  sea: { name: "Sea route", price: 3000, share: 0.1, rank: 2 },
  road: { name: "Mountain road", price: 4000, share: 0.1, rank: 2 },
  rail: { name: "Tram line", price: 12000, share: 0.18, rank: 4 },
  gate: { name: "Magic gate", price: 0, share: 0.15, rank: 3 },
  rocket: { name: "Rocket line", price: 0, share: 0.2, rank: 5 },
  sub: { name: "Submarine line", price: 0, share: 0.2, rank: 5 },
};

/** A town of the player that is not on screen. */
export interface Sister {
  id: Land;
  name: string;
  pop: number;
  happy: number;
  /** What it earned in a month when the player left it. */
  net: number;
}

export type Good = "rice" | "cloth" | "water" | "medicine" | "books" | "paving";
export interface Export {
  id: Good;
  name: string;
  /** Where it comes from. */
  about: string;
  price: number;
  /** Units that the town can spare in a month. */
  makes: (t: Town) => number;
}
export const EXPORTS: Export[] = [
  { id: "cloth", name: "Silk and cloth", about: "Made in workshops", price: 2.2, makes: (t) => t.staff.work * 0.5 },
  { id: "rice", name: "Rice and sake", about: "What nobody here eats", price: 1.1, makes: (t) => Math.max(0, t.harvest - t.pop) * 0.6 },
  { id: "water", name: "Spring water", about: "Bottled at watermills and bathhouses", price: 2, makes: (t) => t.might("building.watermill") * 26 + t.might("building.bathhouse") * 18 },
  { id: "medicine", name: "Medicine", about: "Mixed by doctors", price: 5, makes: (t) => t.might("building.clinic") * 16 + t.might("building.hospital") * 60 },
  { id: "books", name: "Paper and books", about: "Written in schools", price: 4.5, makes: (t) => t.might("building.school") * 14 + t.might("building.academy") * 52 },
  { id: "paving", name: "Road builders", about: "Lent out by towns with stone roads", price: 4, makes: (t) => Math.min(120, t.paved * 0.12) },
];
/** Goods that may go through the gate at once, before caravan yards and landing pads add more. */
export const TRADE_SLOTS = 2;
export const MOST_REP = 1000;

export type Ware = "crystal" | "ore" | "spice";
export const WARES: { id: Ware; name: string; about: string; price: number }[] = [
  { id: "crystal", name: "Mana crystals", about: "Fuel for the mana works", price: 7 },
  { id: "ore", name: "Magic steel", about: "For pylons, towers and quake-proof houses", price: 13 },
  { id: "spice", name: "Spices and potions", about: "Makes noble homes happier", price: 9 },
];
/** Units ordered in a month at each step. */
export const ORDERS = [0, 10, 25, 60] as const;
export const STOCK = 300;

export type Kin = "elf" | "dwarf" | "mage" | "beast";
export const KINS: Kin[] = ["elf", "dwarf", "mage", "beast"];
export const KIN: Record<Kin, { name: string; home: SpriteKey; room: number; about: string }> = {
  elf: { name: "Elves", home: "building.grove", room: 40, about: "Clean the air and make places beautiful" },
  dwarf: { name: "Dwarfs", home: "building.tavern", room: 45, about: "Do the work of two in workshops" },
  mage: { name: "Mages", home: "building.magetower", room: 24, about: "Run mana works and pylons" },
  beast: { name: "Beastfolk", home: "building.lodge", room: 45, about: "Strong on farms and against monsters" },
};
/** At most this part of the residents comes from the other world. */
export const KIN_SHARE = 0.4;
/** Mages that one of these needs to work at its best. */
export const MAGES = 4;

/** Mana: what gives it, what uses it, and how far it reaches from post to post. */
export const MANA_GIVE: Partial<Record<SpriteKey, number>> = { "building.moongate": 40, "building.manaworks": 160 };
export const MANA_USE: Partial<Record<SpriteKey, number>> = { "building.pylon": 25, "building.magetower": 10, "building.warpstone": 20, "building.dragonpad": 10, "light.mana": 1 };
export const MANA_LINK = 7;
export const isMana = (key: SpriteKey) => key === "decor.conduit" || MANA_GIVE[key] !== undefined || MANA_USE[key] !== undefined;
/** Crystals that one mana works burns in a month. */
export const FUEL = 8;

const ofEach = (id: string, n: number) => Object.fromEntries([1, 2, 3, 4].map((w) => [`grid.${w}.${id}`, n])) as Partial<Record<SpriteKey, number>>;
/** Turning power, for the large workshops and stores. */
export const POWER_GIVE: Partial<Record<SpriteKey, number>> = { "building.watermill": 40, "building.kiln": 90, "building.windmill": 30, "building.manaworks": 260, "tide.1.turbine": 120, "tide.2.turbine": 120, "tide.3.turbine": 120, "tide.4.turbine": 120, ...ofEach("solar", 120), ...ofEach("plant", 600) };
/** What masts and substations carry, in kW. Without them only a little leaves a power station. The old mills and wheels stand in the town and need none. */
export const CARRY: Partial<Record<SpriteKey, number>> = { ...ofEach("mast", 150), ...ofEach("substation", 600) };
export const LINE_LEAST = 100;
/** What trains, planes and large buildings use, in kW. */
const DRAW: [RegExp, number][] = [
  [/^transit\.\d\.station$/, 20], [/^transit\.\d\.(halt|metro|depot|hall)$/, 12], [/^building\.station$/, 12], [/^rail\.\d\.fast$/, 0.6], [/^rail\.\d(\.span|\.ground)?$/, 0.25],
  [/^air\.\d\.(strip|hangar|heliport|tower)$/, 10], [/^air\.\d\.airport$/, 60], [/^air\.\d\.skyport$/, 90], [/^grid\.\d\.pump$/, 40], [/^building\.(hospital|radiotower|wheel)$/, 12], [/^building\.rocket$/, 80], [/^job\.\d\.(lab|callhall|studio)$/, 15],
];
const draws = new Map<string, number>();
export function drawOf(key: SpriteKey): number {
  let kw = draws.get(key);
  if (kw === undefined) draws.set(key, (kw = DRAW.find(([test]) => test.test(key))?.[1] ?? 0));
  return kw;
}

/** Magic steel that a building takes. */
export const ORE: Partial<Record<SpriteKey, number>> = { "building.pylon": 15, "building.guild": 10, "building.dragonpad": 30, "building.magetower": 10, "building.warpstone": 20 };

export interface Gate {
  out: Good[];
  /** Step of each order, 0 to 3. */
  orders: Record<Ware, number>;
  stock: Record<Ware, number>;
  rep: number;
  /** 0 to 100. */
  calm: number;
  kin: Record<Kin, number>;
}
export const newGate = (): Gate => ({ out: ["cloth", "rice"], orders: { crystal: 0, ore: 0, spice: 0 }, stock: { crystal: 20, ore: 20, spice: 0 }, rep: 0, calm: 90, kin: { elf: 0, dwarf: 0, mage: 0, beast: 0 } });
export const REP_NAME = ["Stranger", "Guest", "Friend", "Ally", "Legend"] as const;
export const repName = (rep: number) => REP_NAME[rep >= 800 ? 4 : rep >= 400 ? 3 : rep >= 150 ? 2 : rep >= 40 ? 1 : 0];
