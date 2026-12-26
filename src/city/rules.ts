import { ITEMS, itemOf, type Item } from "../art/catalog";
import { defOf, type SpriteKey } from "../art/registry";
import { Mat } from "../world/types";

/** All numbers of the town in one place. `npm run sim` plays them for years; change them there first. */

export enum Zone { None, Home, Shop, Work }
export const ZONES = [Zone.Home, Zone.Shop, Zone.Work] as const;
export const ZONE_NAME = ["", "Homes", "Shops", "Workshops"] as const;

export const DAYS = 30;
/** Seconds that one day takes at normal speed. */
export const DAY_SECONDS = 1;
/** How much faster than normal the calendar runs at each speed. */
export const PACES = [0, 1, 2, 4] as const;
/** The first day is the first of March. */
export const FIRST_MONTH = 2;

/** Buildings grow on tiles that have a road at most this many tiles away. */
export const ROAD_REACH = 3;

export interface Tier {
  keys: SpriteKey[];
  name: string;
  /** Residents, or people at work. */
  cap: number;
  /** Tax for each person in a month, at a tax of 10%. */
  tax: number;
  rank: number;
}

export const TIERS: Record<1 | 2 | 3, [Tier, Tier, Tier]> = {
  [Zone.Home]: [
    { keys: ["building.hut"], name: "Hut", cap: 5, tax: 0.55, rank: 0 },
    { keys: ["building.cottage"], name: "House", cap: 20, tax: 0.7, rank: 1 },
    { keys: ["building.townhouse"], name: "Townhouse", cap: 44, tax: 0.85, rank: 2 },
  ],
  [Zone.Shop]: [
    { keys: ["building.market"], name: "Market stall", cap: 3, tax: 0.9, rank: 0 },
    { keys: ["building.ramen"], name: "Ramen shop", cap: 8, tax: 1.05, rank: 1 },
    { keys: ["building.teahouse"], name: "Teahouse", cap: 22, tax: 1.25, rank: 2 },
  ],
  [Zone.Work]: [
    { keys: ["decor.rack"], name: "Cloth drying yard", cap: 4, tax: 0.7, rank: 0 },
    { keys: ["building.workshop"], name: "Craft workshop", cap: 14, tax: 0.85, rank: 1 },
    { keys: ["building.storehouse"], name: "Storehouse", cap: 26, tax: 1, rank: 2 },
  ],
};

export type Need = "water" | "fire" | "faith" | "fun";
export const NEEDS: Need[] = ["water", "fire", "faith", "fun"];
export const NEED_NAME: Record<Need, string> = { water: "Water", fire: "Fire watch", faith: "Shrine or temple", fun: "Entertainment" };

export interface Service {
  need: Need | "rice" | "castle";
  /** Tiles from its middle. */
  range: number;
  price: number;
  upkeep: number;
  rank: number;
}

export const SERVICES: Partial<Record<SpriteKey, Service>> = {
  "decor.well": { need: "water", range: 9, price: 90, upkeep: 5, rank: 0 },
  "building.watermill": { need: "water", range: 20, price: 900, upkeep: 35, rank: 1 },
  "building.bell": { need: "fire", range: 14, price: 350, upkeep: 22, rank: 1 },
  "decor.hokora": { need: "faith", range: 9, price: 120, upkeep: 6, rank: 0 },
  "building.shrine": { need: "faith", range: 16, price: 1400, upkeep: 48, rank: 2 },
  "building.temple": { need: "faith", range: 24, price: 5000, upkeep: 144, rank: 3 },
  "building.pagoda": { need: "faith", range: 30, price: 14000, upkeep: 256, rank: 4 },
  "building.gazebo": { need: "fun", range: 10, price: 420, upkeep: 22, rank: 1 },
  "building.hotspring": { need: "fun", range: 18, price: 2200, upkeep: 80, rank: 2 },
  "building.granary": { need: "rice", range: 0, price: 400, upkeep: 13, rank: 1 },
  "building.castle": { need: "castle", range: 0, price: 20000, upkeep: 416, rank: 3 },
};

export interface Rank {
  name: string;
  pop: number;
  happy: number;
  /** Paid on arrival. */
  gift: number;
  /** What running a place of this size costs in a month. */
  office: number;
}
export const RANKS: Rank[] = [
  { name: "Hamlet", pop: 0, happy: 0, gift: 0, office: 0 },
  { name: "Village", pop: 80, happy: 45, gift: 600, office: 15 },
  { name: "Post town", pop: 300, happy: 52, gift: 1500, office: 90 },
  { name: "Merchant town", pop: 700, happy: 56, gift: 3500, office: 330 },
  { name: "Castle town", pop: 1200, happy: 60, gift: 10000, office: 650 },
  { name: "Provincial capital", pop: 3500, happy: 61, gift: 20000, office: 1500 },
  { name: "Great capital", pop: 6000, happy: 62, gift: 50000, office: 3200 },
];

export const START_MONEY = 3000;
export const TAX = { start: 10, most: 25 };

/** People that use a road tile in a month before it is crowded. */
export const ROAD: Partial<Record<Mat, { cap: number; price: number; upkeep: number }>> = {
  [Mat.Path]: { cap: 90, price: 6, upkeep: 0.06 },
  [Mat.Flag]: { cap: 340, price: 24, upkeep: 0.2 },
  [Mat.Board]: { cap: 220, price: 40, upkeep: 0.4 },
  [Mat.Gravel]: { cap: 90, price: 6, upkeep: 0.06 },
};
export const ZONE_PRICE = 3;
/** Tiles that one click paints: room for the first building and for a better one later. */
export const PLOT: Record<1 | 2 | 3, [number, number]> = { [Zone.Home]: [4, 4], [Zone.Shop]: [3, 3], [Zone.Work]: [3, 3] };

export const RICE = {
  /** Meals for a month from one paddy tile. */
  yield: 5,
  price: 14,
  upkeep: 0.25,
  /** Stock that the town keeps without a granary, and what each granary adds. */
  store: 80,
  granary: 700,
};

/** Share of residents who work, and jobs that each resident asks for. */
export const WORKERS = 0.5;
export const SHOP_SHARE = 0.2;
export const WORK_SHARE = 0.31;

export type CityTab = "Roads" | "Zones" | "Services" | "Fields" | "Nature" | "Decor" | "Lights" | "Animals";
export const CITY_TABS: CityTab[] = ["Roads", "Zones", "Services", "Fields", "Nature", "Decor", "Lights", "Animals"];

export interface CityItem {
  id: string;
  label: string;
  tab: CityTab;
  price: number;
  rank: number;
  /** What it does, in a few words. */
  about?: string;
  /** Charged for each tile. */
  each?: boolean;
}

const ground = (id: string, tab: CityTab, price: number, rank: number, label?: string, about?: string): CityItem => ({ id, label: label ?? itemOf(id)!.label, tab, price, rank, each: true, about });
const SERVICE_ORDER: SpriteKey[] = ["decor.well", "building.watermill", "decor.hokora", "building.shrine", "building.temple", "building.pagoda", "building.bell", "building.gazebo", "building.hotspring", "building.granary", "building.castle"];

/** Things that only make a place nicer: price for each, and the rank that opens it. */
const priceOf = (i: Item & { id: SpriteKey }): [number, number] => {
  const [w, d] = defOf(i.id).size;
  if (i.category === "Nature") return i.id.startsWith("tree.") ? [20, 0] : [8 * w * d, 0];
  if (i.category === "Animals") return [40, 1];
  if (i.category === "Lights") return [45 * w * d, i.id === "light.street" || i.id === "light.string" ? 2 : 0];
  if (i.id === "decor.buddha") return [6000, 4];
  if (i.id === "building.seatorii") return [4500, 3];
  if (i.id === "building.gate") return [2400, 3];
  if (i.id === "building.torii") return [700, 1];
  if (i.category === "Shrines") return [70 * w * d, 1];
  return [28 * w * d, i.category === "Garden" ? 0 : w * d > 1 ? 1 : 0];
};

const extras: CityItem[] = ITEMS.flatMap((i) => {
  if ("ground" in i || SERVICES[i.id] || i.category === "Houses" || i.category === "People" || i.id === "decor.rack") return [];
  const tab: CityTab = i.category === "Nature" ? "Nature" : i.category === "Lights" ? "Lights" : i.category === "Animals" ? "Animals" : "Decor";
  const [price, rank] = priceOf(i as Item & { id: SpriteKey });
  return [{ id: i.id, label: i.label, tab, price, rank }];
});

const ABOUT: Partial<Record<SpriteKey, string>> = {
  "decor.well": "Water nearby", "building.watermill": "Water far around, beside water", "decor.hokora": "A place to pray", "building.shrine": "Prayer for a district", "building.temple": "Prayer for a large district",
  "building.pagoda": "Prayer for a whole town", "building.bell": "Puts fires out", "building.gazebo": "Rest and fun", "building.hotspring": "Fun for a district", "building.granary": "Keeps rice for bad years", "building.castle": "Makes a castle town",
};

export const CITY_ITEMS: CityItem[] = [
  ground("ground.path", "Roads", ROAD[Mat.Path]!.price, 0, undefined, "Carries few people"),
  ground("ground.flag", "Roads", ROAD[Mat.Flag]!.price, 1, "Stone road", "Carries many people"),
  { id: "zone.home", label: "Homes", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "People live here" },
  { id: "zone.shop", label: "Shops", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "Trade and food" },
  { id: "zone.work", label: "Workshops", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "Work for many" },
  { id: "zone.none", label: "Clear zone", tab: "Zones", price: 0, rank: 0, each: true, about: "Empty tiles only" },
  ...SERVICE_ORDER.map((id): CityItem => ({ id, label: defOf(id).label, tab: "Services", price: SERVICES[id]!.price, rank: SERVICES[id]!.rank, about: ABOUT[id] })),
  ground("ground.paddy", "Fields", RICE.price, 0, undefined, "Feeds 5 people a tile"),
  ground("ground.flatten", "Fields", 10, 0, undefined, "Same height as the start"),
  ground("ground.raise", "Fields", 14, 1),
  ground("ground.lower", "Fields", 14, 1),
  ground("ground.water", "Fields", 12, 1),
  ground("ground.grass", "Fields", 4, 0),
  ground("ground.moss", "Fields", 5, 1),
  ...extras,
];

const byId = new Map(CITY_ITEMS.map((i) => [i.id, i]));
export const cityItem = (id: string | null) => (id ? byId.get(id) : undefined);
export const zoneOf = (id: string | null): Zone | null => ({ "zone.home": Zone.Home, "zone.shop": Zone.Shop, "zone.work": Zone.Work, "zone.none": Zone.None })[id ?? ""] ?? null;

/** How much nicer a thing makes the homes around it. */
export function charm(key: SpriteKey): number {
  if (key.startsWith("tree.")) return 0.5;
  if (key.startsWith("nature.")) return 0.35;
  if (key.startsWith("animal.")) return 0.8;
  const i = byId.get(key);
  return i && (i.tab === "Decor" || i.tab === "Lights") ? Math.min(12, 1 + i.price / 80) : 0;
}
