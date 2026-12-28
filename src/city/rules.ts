import { stopOf, type LineKind } from "../world/route";
import type { Plan } from "../world/plans";
import { towersIn } from "../art/sprites/skyline";
import { PLOTS } from "../world/plots";
import { quarterOf } from "../world/quarter";
import { isHouse, ITEMS, itemOf, OUTING, PORTALS, type Item } from "../art/catalog";
import { defOf, type SpriteKey } from "../art/registry";
import { Mat } from "../world/types";
import type { Realm } from "../joy/goods";
import type { Land as Place } from "./realm";

/** All numbers of the town in one place. `npm run sim` plays them for years; change them there first. */

export enum Zone { None, Home, Shop, Work, Farm }
export type Land = Zone.Home | Zone.Shop | Zone.Work | Zone.Farm;
export type Level = 1 | 2 | 3 | 4;
export const ZONES: Land[] = [Zone.Home, Zone.Shop, Zone.Work, Zone.Farm];
export const ZONE_NAME = ["", "Homes", "Shops", "Workshops", "Farms"] as const;

export const DAYS = 30;
/** Seconds that one day takes at normal speed. */
export const DAY_SECONDS = 10;
/** People move and builders build this many times a day, so that the streets do not wait for midnight. */
export const BEATS = 4;
/** The books are closed after this many days. */
export const WEEK = 7;
/** Days are longer while a festival is on, so that there is time to look at it. */
export const FEAST_PACE = 1;
/** How much faster than normal the calendar runs at each speed. */
export const PACES = [0, 1, 2, 4] as const;
/** The first day is the first of March. */
export const FIRST_MONTH = 2;

/** Buildings grow on tiles that have a road at most this many tiles away. */
export const ROAD_REACH = 3;

export interface Tier {
  /** Kinds of building at this level. The first is the smallest. Each comes in many designs. */
  keys: SpriteKey[];
  name: string;
  /** Residents, or people at work. */
  cap: number;
  /** The same for a kind that differs. */
  caps?: Partial<Record<SpriteKey, number>>;
  /** Tax for each person in a month, at a tax of 10%. */
  tax: number;
  rank: number;
}

export const TIERS: Record<Land, Tier[]> = {
  [Zone.Home]: [
    { keys: ["building.hut", "building.rowhouse"], name: "Hut", cap: 5, caps: { "building.rowhouse": 8 }, tax: 0.55, rank: 0 },
    { keys: ["building.house", "building.cottage"], name: "House", cap: 20, caps: { "building.house": 15 }, tax: 0.7, rank: 1 },
    { keys: ["building.townhouse", "building.villa"], name: "Townhouse", cap: 44, caps: { "building.villa": 54 }, tax: 0.85, rank: 2 },
    { keys: ["building.compound"], name: "Town block", cap: 96, tax: 0.95, rank: 4 },
  ],
  [Zone.Shop]: [
    { keys: ["building.market"], name: "Market stall", cap: 3, tax: 0.9, rank: 0 },
    { keys: ["building.ramen"], name: "Ramen shop", cap: 8, tax: 1.05, rank: 1 },
    { keys: ["building.teahouse"], name: "Teahouse", cap: 22, tax: 1.25, rank: 2 },
    { keys: ["building.store"], name: "Grand store", cap: 46, tax: 1.4, rank: 4 },
  ],
  [Zone.Work]: [
    { keys: ["decor.rack"], name: "Cloth drying yard", cap: 4, tax: 0.7, rank: 0 },
    { keys: ["building.workshop"], name: "Craft workshop", cap: 14, tax: 0.85, rank: 1 },
    { keys: ["building.storehouse"], name: "Storehouse", cap: 26, tax: 1, rank: 2 },
    { keys: ["building.mill"], name: "Great workshop", cap: 54, tax: 1.15, rank: 4 },
  ],
  [Zone.Farm]: [
    { keys: ["building.plot"], name: "Vegetable field", cap: 4, tax: 0.5, rank: 0 },
    { keys: ["building.farm"], name: "Farm", cap: 9, tax: 0.6, rank: 1 },
    { keys: ["building.estate"], name: "Farm estate", cap: 15, tax: 0.75, rank: 2 },
  ],
};

/** The same steps in the magic world, with houses of its own. */
const abroad = (z: Land, names: string[], keys: SpriteKey[]): Tier[] => TIERS[z].map((t, i) => ({ ...t, keys: [keys[i]], name: names[i], caps: undefined }));
const MOON_TIERS: Record<Land, Tier[]> = {
  [Zone.Home]: abroad(Zone.Home, ["Mushroom hut", "Elf treehouse", "Rune hall", "Crystal spire"], ["building.shroom", "building.treehouse", "building.runehall", "building.spire"]),
  [Zone.Shop]: abroad(Zone.Shop, ["Charm stall", "Potion shop", "Dragon inn", "Magic bazaar"], ["building.charmstall", "building.potions", "building.dragoninn", "building.bazaar"]),
  [Zone.Work]: abroad(Zone.Work, ["Crystal dig", "Rune workshop", "Dwarf forge", "Golem works"], ["building.dig", "building.runeshop", "building.forge", "building.golemworks"]),
  [Zone.Farm]: abroad(Zone.Farm, ["Glow garden", "Mistberry farm", "Mistberry estate"], ["building.glowbed", "building.moonfarm", "building.moonestate"]),
};
export const tiersOf = (place: Place) => (place === "moon" ? MOON_TIERS : TIERS);

/** Rank of a home by its size: each asks for more than the one before. */
export const CLASSES = ["Commoners", "Merchants", "Nobles"] as const;
export const classOf = (tier: Level) => (tier <= 1 ? 0 : tier <= 3 ? 1 : 2);

export const capOfKey = (t: Tier, key: SpriteKey) => t.caps?.[key] ?? t.cap;

export type Need = "water" | "fire" | "faith" | "fun" | "clean" | "health" | "learn" | "safety";
export const NEEDS: Need[] = ["water", "fire", "faith", "fun", "clean", "health", "learn", "safety"];
export const NEED_NAME: Record<Need, string> = { water: "Water", fire: "Fire watch", faith: "Shrine or temple", fun: "Entertainment", clean: "Cleanliness", health: "Doctor", learn: "School", safety: "Night watch" };

export interface Service {
  need: Need | "work" | "ride" | "post" | "ward" | "rice" | "castle" | "food" | "trade" | "pride" | "power" | "gate" | "mana" | "folk" | "guild" | "trash" | "grave";
  /** Tiles from its middle. */
  range: number;
  price: number;
  upkeep: number;
  rank: number;
  /** Part of the trips from homes in reach that leave the roads, in percent. */
  share?: number;
}

/** The inn and the workshops that every world has in a dress of its own. */
const CRAFTS: Record<string, { price: number; upkeep: number; rank: number }> = {
  inn: { price: 1600, upkeep: 44, rank: 2 }, lumber: { price: 260, upkeep: 12, rank: 0 }, quarry: { price: 420, upkeep: 16, rank: 1 }, brew: { price: 1400, upkeep: 34, rank: 3 }, weave: { price: 900, upkeep: 26, rank: 2 },
  kiln: { price: 800, upkeep: 24, rank: 2 }, tea: { price: 700, upkeep: 20, rank: 2 }, smoke: { price: 620, upkeep: 20, rank: 1 }, smith: { price: 1200, upkeep: 32, rank: 3 },
};
const CRAFT_ABOUT: Record<string, string> = {
  inn: "Beds for 40 guests: travellers bring money, and great lords stay", lumber: "Makes timber, more of it among trees", quarry: "Breaks stone", brew: "Turns rice that is left over into a fine drink", weave: "Makes cloth. Needs farms",
  kiln: "Makes pottery and tiles. Needs timber", tea: "Grows and dries leaves", smoke: "Smokes fish. Needs a fishing hut and timber", smith: "Makes tools from stone and timber",
};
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
  "building.wasteyard": { need: "clean", range: 16, price: 260, upkeep: 14, rank: 1 },
  "building.bathhouse": { need: "clean", range: 22, price: 1600, upkeep: 52, rank: 2 },
  "decor.trashbin": { need: "trash", range: 7, price: 30, upkeep: 1, rank: 0 },
  "building.dump": { need: "trash", range: 0, price: 900, upkeep: 26, rank: 1 },
  "building.graveyard": { need: "grave", range: 0, price: 500, upkeep: 8, rank: 1 },
  "building.funeral": { need: "grave", range: 0, price: 1300, upkeep: 30, rank: 2 },
  "building.watchhouse": { need: "safety", range: 13, price: 240, upkeep: 14, rank: 1 },
  "building.magistrate": { need: "safety", range: 30, price: 7500, upkeep: 180, rank: 4 },
  "building.clinic": { need: "health", range: 15, price: 650, upkeep: 28, rank: 2 },
  "building.hospital": { need: "health", range: 30, price: 6500, upkeep: 170, rank: 4 },
  "building.school": { need: "learn", range: 15, price: 800, upkeep: 32, rank: 2 },
  "building.academy": { need: "learn", range: 30, price: 7000, upkeep: 175, rank: 4 },
  "building.firetower": { need: "fire", range: 24, price: 1500, upkeep: 52, rank: 3 },
  "building.park": { need: "fun", range: 15, price: 1500, upkeep: 40, rank: 2 },
  "building.sumo": { need: "fun", range: 22, price: 3500, upkeep: 100, rank: 3 },
  "building.theatre": { need: "fun", range: 28, price: 6000, upkeep: 160, rank: 3 },
  "building.fishery": { need: "food", range: 0, price: 380, upkeep: 14, rank: 1 },
  "building.relay": { need: "trade", range: 0, price: 1500, upkeep: 30, rank: 2 },
  "building.harbor": { need: "trade", range: 0, price: 5500, upkeep: 90, rank: 3 },
  "building.observatory": { need: "pride", range: 0, price: 16000, upkeep: 150, rank: 4 },
  "building.goldhall": { need: "pride", range: 0, price: 40000, upkeep: 260, rank: 5 },
  "building.expo": { need: "pride", range: 0, price: 12000, upkeep: 120, rank: 3 },
  "building.radiotower": { need: "pride", range: 0, price: 24000, upkeep: 190, rank: 4 },
  "building.wheel": { need: "fun", range: 34, price: 32000, upkeep: 240, rank: 4 },
  "building.rocket": { need: "pride", range: 0, price: 70000, upkeep: 400, rank: 5 },
  "building.subdock": { need: "pride", range: 0, price: 55000, upkeep: 360, rank: 5 },
  "building.subpier": { need: "pride", range: 0, price: 55000, upkeep: 360, rank: 5 },
  // Traffic.
  "building.cornerpost": { need: "post", range: 8, price: 150, upkeep: 8, rank: 1 },
  "building.mound": { need: "post", range: 4, price: 350, upkeep: 4, rank: 1 },
  "building.tollgate": { need: "trade", range: 0, price: 900, upkeep: 18, rank: 2 },
  "building.kago": { need: "ride", range: 10, price: 300, upkeep: 20, rank: 2, share: 25 },
  "building.landing": { need: "ride", range: 14, price: 900, upkeep: 36, rank: 2, share: 40 },
  "building.station": { need: "ride", range: 18, price: 3500, upkeep: 90, rank: 4, share: 60 },
  "building.warpstone": { need: "ride", range: 18, price: 9000, upkeep: 60, rank: 5, share: 75 },
  // Power.
  "building.windmill": { need: "power", range: 0, price: 700, upkeep: 16, rank: 1 },
  "building.kiln": { need: "power", range: 0, price: 1100, upkeep: 34, rank: 2 },
  // The gate and what comes through it.
  "building.moongate": { need: "gate", range: 0, price: 6000, upkeep: 90, rank: 3 },
  "building.caravanserai": { need: "gate", range: 0, price: 1200, upkeep: 36, rank: 3 },
  "building.moonmarket": { need: "fun", range: 20, price: 4500, upkeep: 110, rank: 4 },
  "building.dragonpad": { need: "gate", range: 0, price: 9000, upkeep: 130, rank: 5 },
  "building.manaworks": { need: "mana", range: 0, price: 7500, upkeep: 110, rank: 4 },
  "decor.conduit": { need: "mana", range: 0, price: 60, upkeep: 1, rank: 3 },
  "building.tavern": { need: "folk", range: 0, price: 900, upkeep: 30, rank: 3 },
  "building.grove": { need: "folk", range: 0, price: 1200, upkeep: 24, rank: 3 },
  "building.lodge": { need: "folk", range: 0, price: 1000, upkeep: 28, rank: 3 },
  "building.magetower": { need: "folk", range: 0, price: 2600, upkeep: 60, rank: 3 },
  "building.guild": { need: "guild", range: 0, price: 2800, upkeep: 80, rank: 3 },
  "building.pylon": { need: "ward", range: 18, price: 3500, upkeep: 30, rank: 4 },
};
/** Tiles that count for the price and the guests of an attraction. Much of a very large one is lawn and paths. */
const worthOf = (key: SpriteKey) => {
  const size = defOf(key).size[0] * defOf(key).size[1];
  return Math.round(Math.min(size, 40) + Math.max(0, size - 40) * 0.4);
};
/** Rank from which a town may build a zoo of each size. */
const GREAT: Record<string, number> = { zoo: 2, great: 3, safari: 4 };
// What every world has in a dress of its own: fun for the people around it, guests, and goods.
for (const { id } of ITEMS) {
  const made = /^craft\.[1-4]\.(\w+)$/.exec(id);
  if (made) SERVICES[id as SpriteKey] = { need: "trade", range: 0, ...CRAFTS[made[1]] };
  const m = /^(zoo|waterpark|rides|ranch|fishing|dining|transit)\.[1-4]\.(\w+)$/.exec(id);
  if (!m) continue;
  const [w, d] = defOf(id as SpriteKey).size;
  const size = worthOf(id as SpriteKey);
  if (m[1] === "transit") {
    if (m[2] === "station") SERVICES[id as SpriteKey] = { need: "ride", range: 13, price: 2600, upkeep: 60, rank: 2, share: 45 };
    if (m[2] === "halt") SERVICES[id as SpriteKey] = { need: "ride", range: 12, price: 1500, upkeep: 38, rank: 2, share: 40 };
    if (m[2] === "metro") SERVICES[id as SpriteKey] = { need: "ride", range: 11, price: 1600, upkeep: 40, rank: 3, share: 40 };
  } else if (size >= 4) SERVICES[id as SpriteKey] = { need: "fun", range: Math.min(24, 7 + w + d), price: 130 * size, upkeep: 5 + size * 3, rank: GREAT[m[2]] ?? (size > 9 ? 3 : size > 4 ? 2 : 1) };
}

// Towers are landmarks: the higher they are, the farther they are seen.
for (const w of [1, 2, 3, 4] as const)
  for (const [id, k] of Object.entries(towersIn(w))) {
    const worth = k.floors * Math.sqrt(k.size[0] * k.size[1]);
    SERVICES[`tower.${w}.${id}`] = { need: "fun", range: Math.min(24, 8 + Math.round(k.floors / 2)), price: Math.round(worth * 9) * 10, upkeep: Math.round(5 + worth), rank: w === 1 ? [0, 2, 3, 3, 4, 5][k.age] : k.floors > 20 ? 5 : k.floors > 12 ? 4 : 3 };
  }

/** Workplaces that are built for the work itself. */
export const PLACES: Record<string, { n: number; pay: number; price: number; upkeep: number; rank: number; shop?: true; group?: Levy; about: string }> = {
  office: { n: 34, pay: 1.35, price: 1500, upkeep: 30, rank: 1, about: "34 clerks keep the books of the town" },
  bank: { n: 22, pay: 2.1, price: 3200, upkeep: 52, rank: 2, about: "22 people count money, and leave a good tax" },
  taxi: { n: 16, pay: 1.2, price: 620, upkeep: 14, rank: 0, group: "Drivers and stations", about: "16 drivers wait here for guests" },
  courier: { n: 24, pay: 1.15, price: 900, upkeep: 20, rank: 1, group: "Drivers and stations", about: "24 couriers carry parcels to every door" },
  depot: { n: 40, pay: 1.1, price: 1900, upkeep: 40, rank: 2, group: "Drivers and stations", about: "40 people load, drive and count crates" },
  press: { n: 20, pay: 1.3, price: 1200, upkeep: 26, rank: 1, about: "20 people write and print the news" },
  salon: { n: 10, pay: 1.2, price: 420, upkeep: 9, rank: 0, shop: true, about: "10 people cut hair and tell the gossip" },
  studio: { n: 26, pay: 1.5, price: 2600, upkeep: 46, rank: 2, about: "26 people make pictures that move everybody" },
  tailor: { n: 12, pay: 1.15, price: 460, upkeep: 10, rank: 0, shop: true, about: "12 people cut and sew the clothes of the town" },
  arcade: { n: 44, pay: 1.2, price: 2800, upkeep: 54, rank: 2, shop: true, about: "44 people sell in a covered street of little shops" },
  lab: { n: 30, pay: 1.8, price: 5200, upkeep: 90, rank: 3, about: "30 people look for things nobody knew yet" },
  callhall: { n: 60, pay: 1.25, price: 4200, upkeep: 76, rank: 3, about: "60 people at one long table, always in touch" },
};
/** More services, which every world has in a dress of its own. */
const CARE: Record<string, Service & { about: string }> = {
  spring: { need: "water", range: 11, price: 210, upkeep: 8, rank: 0, about: "Water for the streets around, and pretty" },
  watertower: { need: "water", range: 26, price: 2100, upkeep: 58, rank: 2, about: "Water far around, and no river needed" },
  library: { need: "learn", range: 13, price: 620, upkeep: 24, rank: 1, about: "Books for everybody nearby" },
  kinder: { need: "learn", range: 10, price: 380, upkeep: 16, rank: 1, about: "The smallest ones learn here" },
  pharmacy: { need: "health", range: 10, price: 340, upkeep: 15, rank: 1, about: "Medicine for the streets around" },
  ambulance: { need: "health", range: 21, price: 2300, upkeep: 74, rank: 3, about: "Fast help for a large district" },
  firehouse: { need: "fire", range: 19, price: 900, upkeep: 36, rank: 2, about: "Two engines that are never late" },
  policebox: { need: "safety", range: 10, price: 160, upkeep: 9, rank: 0, about: "Somebody is always awake here" },
  recycling: { need: "clean", range: 19, price: 760, upkeep: 26, rank: 1, about: "Turns rubbish into something new" },
  hall: { need: "fun", range: 16, price: 1150, upkeep: 32, rank: 1, about: "Dance, games and long evenings" },
  church: { need: "faith", range: 18, price: 1700, upkeep: 44, rank: 1, about: "Bells, songs and a place to pray for a district" },
  mosque: { need: "faith", range: 21, price: 2600, upkeep: 60, rank: 2, about: "A place to pray under a wide dome, for a large district" },
  prayer: { need: "faith", range: 13, price: 680, upkeep: 18, rank: 1, about: "Quiet for the streets around" },
};
/** Everything that flies. */
const AIR: Record<string, Service & { about: string }> = {
  kites: { need: "fun", range: 13, price: 520, upkeep: 14, rank: 0, about: "The first things that flew: fun and guests" },
  balloon: { need: "fun", range: 17, price: 1500, upkeep: 34, rank: 1, about: "Balloons rise over the town: fun and guests" },
  strip: { need: "trade", range: 0, price: 4200, upkeep: 84, rank: 2, about: "Small planes bring guests and carry goods" },
  hangar: { need: "trade", range: 0, price: 3000, upkeep: 60, rank: 2, about: "More planes in the air. It trades what workshops make" },
  tower: { need: "safety", range: 24, price: 4600, upkeep: 96, rank: 3, about: "Watches over the sky and a large district" },
  heliport: { need: "health", range: 30, price: 6800, upkeep: 150, rank: 3, about: "A doctor who comes by air" },
  airport: { need: "trade", range: 0, price: 26000, upkeep: 340, rank: 4, about: "Airliners bring guests from the whole world" },
  skyport: { need: "trade", range: 0, price: 48000, upkeep: 420, rank: 5, about: "Flying cars and shuttles of the future" },
};
for (const w of [1, 2, 3, 4]) {
  for (const [id, p] of Object.entries(PLACES)) SERVICES[`job.${w}.${id}` as SpriteKey] = { need: "work", range: 0, price: p.price, upkeep: p.upkeep, rank: p.rank };
  for (const [of, list] of [["care", CARE], ["air", AIR]] as const) for (const [id, { about: _, ...it }] of Object.entries(list)) SERVICES[`${of}.${w}.${id}` as SpriteKey] = it;
}

/** Power and water. What each of them carries or makes is in realm.ts. */
const GRID: Record<string, Service & { about: string }> = {
  plant: { need: "power", range: 0, price: 8200, upkeep: 150, rank: 3, about: "600 kW for trains and the whole town. Masts and substations carry it, and nobody wants to live beside it" },
  solar: { need: "power", range: 0, price: 2400, upkeep: 12, rank: 2, about: "120 kW from the sun, clean and quiet. Masts and substations carry it" },
  substation: { need: "power", range: 0, price: 1900, upkeep: 34, rank: 2, about: "Carries 600 kW from power stations into the town" },
  mast: { need: "power", range: 0, price: 240, upkeep: 4, rank: 1, about: "Carries 150 kW from power stations into the town" },
  pump: { need: "water", range: 30, price: 4800, upkeep: 86, rank: 3, about: "Clean water for a whole town. The pumps need 40 kW" },
};
for (const w of [1, 2, 3, 4]) for (const [id, { about: _, ...it }] of Object.entries(GRID)) SERVICES[`grid.${w}.${id}` as SpriteKey] = it;

/** Lines that are built in one go, from stop to stop. The price is that of one stop, and the way in between is added. */
const LINES: Record<LineKind, { label: string; rank: number; about: string }> = {
  train: { label: "Elevated line", rank: 2, about: "Click where it begins, then each stop. Stations and track on pillars come by themselves, also over the sea" },
  ground: { label: "Railway line", rank: 2, about: "Click where it begins, then each stop. An ordinary train on the ground, with crossings where it meets a road" },
  bus: { label: "Bus line", rank: 1, about: "Click where it begins, then each stop. Buses follow the road, and missing road is laid" },
  plane: { label: "Flight line", rank: 2, about: "Click the first airfield, then the next. Planes fly between them, also to other islands" },
};
const lines: CityItem[] = ([1, 2, 3, 4] as Realm[]).flatMap((realm) => (Object.keys(LINES) as LineKind[]).map((k): CityItem => ({ id: `line.${realm}.${k}`, label: LINES[k].label, tab: "Traffic", price: SERVICES[stopOf({ kind: k, realm })]?.price ?? 90, rank: LINES[k].rank, realm, about: LINES[k].about })));

/** Life on the water. */
const TIDE: Record<string, Omit<Service, "need"> & { need: Service["need"]; about: string }> = {
  ferry: { need: "ride", range: 14, price: 1100, upkeep: 34, rank: 1, share: 45, about: "Ferries sail once two piers lie on the same water. They take 45% of the trips nearby off the roads" },
  yakata: { need: "fun", range: 10, price: 480, upkeep: 18, rank: 1, about: "Dinner under lanterns: fun and guests. Likes lakes and rivers" },
  paddle: { need: "fun", range: 11, price: 760, upkeep: 24, rank: 1, about: "Swans and carps to pedal: fun and guests. Likes lakes and rivers" },
  teahouse: { need: "fun", range: 13, price: 1300, upkeep: 38, rank: 2, about: "Tea with the feet over the water: fun and guests. Likes lakes and rivers" },
  lotus: { need: "fun", range: 8, price: 360, upkeep: 7, rank: 0, about: "A walk between flowers. Likes lakes and rivers" },
  jet: { need: "fun", range: 9, price: 540, upkeep: 16, rank: 1, about: "Everybody stops to look. Likes lakes and rivers" },
  marina: { need: "fun", range: 17, price: 5200, upkeep: 120, rank: 3, about: "Yachts set out from here, and rich guests come" },
  liner: { need: "fun", range: 24, price: 24000, upkeep: 260, rank: 4, about: "A hotel that swims: guests from the whole world. Likes the sea" },
  ukai: { need: "food", range: 0, price: 300, upkeep: 10, rank: 1, about: "Tame cormorants fish by firelight: 40 meals. Likes lakes and rivers" },
  oysters: { need: "food", range: 0, price: 440, upkeep: 13, rank: 1, about: "Oysters grow on ropes: 60 meals. Likes the sea" },
  nets: { need: "food", range: 0, price: 820, upkeep: 22, rank: 2, about: "Fish in round nets: 110 meals. Likes the sea" },
  trader: { need: "trade", range: 0, price: 2600, upkeep: 52, rank: 2, about: "Sells abroad what workshops make. Likes the sea" },
  market: { need: "trade", range: 0, price: 1900, upkeep: 40, rank: 2, about: "Shops sell from boat to boat. Likes lakes and rivers" },
  divers: { need: "trade", range: 0, price: 700, upkeep: 16, rank: 1, about: "Pearls bring money every week. Likes the sea" },
  shipyard: { need: "trade", range: 0, price: 3400, upkeep: 70, rank: 2, about: "Builds ships: all trade on the water earns 25% more" },
  rescue: { need: "safety", range: 14, price: 520, upkeep: 20, rank: 1, about: "Keeps bathers and streets nearby safe" },
  isle: { need: "faith", range: 15, price: 1500, upkeep: 28, rank: 2, about: "Prayer for a district, on an island of its own" },
  turbine: { need: "power", range: 0, price: 3800, upkeep: 34, rank: 4, about: "120 power from the wind. Likes the sea" },
};
const tideAbout = (id: string) => TIDE[id.split(".")[2]]?.about ?? "Pretty on the water, and pretty at night";
for (const { id } of ITEMS) if (id.startsWith("tide.")) {
  const it = TIDE[id.split(".")[2]];
  if (it) {
    const { about: _, ...s } = it;
    SERVICES[id as SpriteKey] = s;
  }
}
/** Meals in a month from what is caught and grown in the water. */
export const CATCH: Partial<Record<SpriteKey, number>> = Object.fromEntries([1, 2, 3, 4].flatMap((w) => [[`tide.${w}.ukai`, 40], [`tide.${w}.oysters`, 60], [`tide.${w}.nets`, 110]]));
/** What a shipyard adds to trade on the water. */
export const YARD = 0.25;

/** What trade brings in a month: a share for each worker of a kind, up to a limit, for each building. */
export const TRADE: Partial<Record<SpriteKey, { of: "shop" | "work"; each: number; most: number }>> = {
  "building.relay": { of: "shop", each: 0.4, most: 160 },
  "building.harbor": { of: "work", each: 0.5, most: 480 },
};
for (const w of [1, 2, 3, 4]) {
  TRADE[`tide.${w}.trader` as SpriteKey] = { of: "work", each: 0.22, most: 200 };
  TRADE[`air.${w}.strip` as SpriteKey] = { of: "work", each: 0.18, most: 180 };
  TRADE[`air.${w}.hangar` as SpriteKey] = { of: "work", each: 0.2, most: 160 };
  TRADE[`air.${w}.airport` as SpriteKey] = { of: "work", each: 0.6, most: 900 };
  TRADE[`air.${w}.skyport` as SpriteKey] = { of: "shop", each: 0.7, most: 1100 };
  TRADE[`tide.${w}.market` as SpriteKey] = { of: "shop", each: 0.22, most: 160 };
}
/** Visitors who come to see a landmark spend this much for each resident in a month. */
export const VISITS: Partial<Record<SpriteKey, number>> = { "building.observatory": 0.05, "building.goldhall": 0.11, "building.expo": 0.06, "building.radiotower": 0.09, "building.wheel": 0.07, "building.rocket": 0.1, "decor.buddha": 0.03 };
VISITS["building.subdock"] = VISITS["building.subpier"] = 0.08;
for (const w of [1, 2, 3, 4] as const) for (const [id, k] of Object.entries(towersIn(w))) VISITS[`tower.${w}.${id}`] = 0.0012 * k.floors * Math.sqrt(k.size[0] * k.size[1]);
for (const { id } of ITEMS) if (/^(zoo|waterpark|rides|ranch|fishing|dining)\./.test(id) && SERVICES[id as SpriteKey]) VISITS[id as SpriteKey] = 0.0028 * worthOf(id as SpriteKey);
for (const w of [1, 2, 3, 4]) for (const [id, of] of Object.entries({ yakata: 0.009, paddle: 0.012, teahouse: 0.018, lotus: 0.005, jet: 0.006, marina: 0.04, liner: 0.075, divers: 0.02, isle: 0.012 })) VISITS[`tide.${w}.${id}` as SpriteKey] = of;
for (const w of [1, 2, 3, 4]) for (const [id, of] of Object.entries({ kites: 0.008, balloon: 0.02, strip: 0.035, airport: 0.12, skyport: 0.15 })) VISITS[`air.${w}.${id}` as SpriteKey] = of;
/** Meals in a month from each farm worker, and from each hut of fishers. */
export const FARM_FOOD = 12;
export const FISH_FOOD = 70;
/** People that a tile of vegetables or fruit feeds, and how much more each further kind of crop adds. */
export const CROP = { yield: 4, price: 18, mix: 0.04 } as const;

export interface Loan {
  name: string;
  sum: number;
  /** Paid back in this many months. */
  months: number;
  pay: number;
  rank: number;
}
export const LOANS: Loan[] = [
  { name: "Rice merchant", sum: 1500, months: 18, pay: 95, rank: 0 },
  { name: "Money changer", sum: 5000, months: 30, pay: 200, rank: 1 },
  { name: "Temple fund", sum: 12000, months: 40, pay: 360, rank: 2 },
  { name: "Merchant house", sum: 30000, months: 48, pay: 760, rank: 3 },
];

/** Rules that the town may give itself. Each costs something every month, for each resident. */
export interface Decree {
  id: "drill" | "market" | "green" | "store" | "curfew" | "guild" | "books" | "sweep" | "brace";
  name: string;
  about: string;
  each: number;
  rank: number;
}
export const DECREES: Decree[] = [
  { id: "green", name: "Green streets", about: "Happiness +3 in every home", each: 0.05, rank: 1 },
  { id: "drill", name: "Fire drills", about: "Fires go out by themselves and never spread", each: 0.04, rank: 1 },
  { id: "store", name: "Rice reserve", about: "Bad harvests take only half as much", each: 0.03, rank: 1 },
  { id: "market", name: "Night market", about: "Shops earn 15% more, but thieves come more often", each: 0.05, rank: 2 },
  { id: "curfew", name: "Curfew", about: "No thieves, but happiness -2", each: 0, rank: 2 },
  { id: "sweep", name: "Street sweepers", about: "Half as much dirt from workshops", each: 0.04, rank: 2 },
  { id: "guild", name: "Craft guilds", about: "Workshops earn 15% more", each: 0.05, rank: 3 },
  { id: "books", name: "Free lessons", about: "Happiness +4 near schools", each: 0.05, rank: 3 },
  { id: "brace", name: "Magic steel braces", about: "Houses stand firm in earthquakes. Uses 6 magic steel a week", each: 0.02, rank: 4 },
];
/** Rules that may be in force at once, by rank. */
export const DECREE_SLOTS = [0, 1, 2, 3, 3, 4, 5, 6];

/** Dirt that a workshop spreads, by its level, and how far. */
export const DIRT = [0, 0, 3, 5, 8];
export const DIRT_RANGE = 5;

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
  { name: "Castle town", pop: 1200, happy: 60, gift: 6000, office: 700 },
  { name: "Provincial capital", pop: 3500, happy: 61, gift: 9000, office: 1700 },
  { name: "Great capital", pop: 6000, happy: 62, gift: 15000, office: 3600 },
  { name: "Capital of the east", pop: 10000, happy: 64, gift: 25000, office: 6400 },
];

export const START_MONEY = 3000;
export const TAX = { start: 10, most: 25 };
/** What has a tax of its own besides homes, shops and workshops, by its name in the money book. In older towns it was part of the tax on shops or on workshops. */
export const LEVIES = {
  "Farms": "work", "Offices and shops": "work", "Restaurants": "shop", "Drivers and stations": "work", "Trade and crafts": "work", "Boats and fishing": "work",
  "Shows and outings": "shop", "Schools, doctors and guards": "work", "Harbours, tolls and visitors": null,
} as const;
export type Levy = keyof typeof LEVIES;
export const LEVY_NAMES = Object.keys(LEVIES) as Levy[];
/** What a tax brings in, where 1 is the usual one. A high one keeps guests and customers away, so more than about 16% brings less again. */
export const yieldOf = (rate: number): number => (rate / TAX.start) * Math.max(0.1, 1 - 0.02 * Math.max(0, rate - TAX.start) - 0.08 * Math.max(0, rate - 15));

/** People that use a road tile in a month before it is crowded. */
export const ROAD: Partial<Record<Mat, { cap: number; price: number; upkeep: number }>> = {
  [Mat.Path]: { cap: 90, price: 6, upkeep: 0.06 },
  [Mat.Flag]: { cap: 340, price: 24, upkeep: 0.2 },
  [Mat.Board]: { cap: 420, price: 40, upkeep: 0.4 },
  [Mat.Grand]: { cap: 950, price: 70, upkeep: 0.7 },
  [Mat.Gravel]: { cap: 90, price: 6, upkeep: 0.06 },
};
/** Ground that only trams or caravans use. */
export const TRACK: Partial<Record<Mat, { price: number }>> = { [Mat.Rail]: { price: 36 }, [Mat.Lane]: { price: 14 } };
/** What a crossing passes on of its road, on its own and with somebody to direct it. */
export const CROSSING = { bare: 0.8, post: 1.5 };
export const TOLL = { each: 0.14, most: 260 };
export const ZONE_PRICE = 3;
/** The side of the smallest zone for each kind: one small building fits. */
export const LEAST: Record<Land, number> = { [Zone.Home]: 2, [Zone.Shop]: 2, [Zone.Work]: 2, [Zone.Farm]: 3 };

export const RICE = {
  /** Meals for a month from one paddy tile. */
  yield: 5,
  price: 14,
  upkeep: 0.25,
  /** Stock that the town keeps without a granary, and what each granary adds. */
  store: 80,
  /** What each resident keeps in the kitchen. */
  kitchen: 0.5,
  granary: 700,
};

/** Share of residents who work, and jobs that each resident asks for. */
export const WORKERS = 0.5;
export const SHOP_SHARE = 0.2;
export const WORK_SHARE = 0.31;

export type CityTab = "Roads" | "Traffic" | "Power and water" | "Zones" | "Services" | "Leisure" | "Trade" | "Magic" | "Magic decor" | "Far decor" | "Skyline" | "On the water" | "Attractions" | "Restaurants" | "Festival" | "Portals" | "Story" | "Fields" | "Nature" | "Decor" | "Lights" | "Animals";
export const CITY_TABS: CityTab[] = ["Roads", "Traffic", "Power and water", "Zones", "Services", "Leisure", "Skyline", "On the water", "Attractions", "Restaurants", "Festival", "Portals", "Trade", "Magic", "Magic decor", "Far decor", "Story", "Fields", "Nature", "Decor", "Lights", "Animals"];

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
  /** Chapter of the main story that brings it. */
  chapter?: number;
  /** Age that brings it. */
  era?: number;
  /** Needs the four pieces of the sun. */
  sun?: boolean;
  /** Only built in this world. */
  realm?: Realm;
  /** Wins against the yearly beast of that world. */
  wins?: number;
  /** Keepsake that has to be won first. */
  keep?: string;
  /** Stands in older games, and is on no shelf any more. */
  old?: true;
}

const ground = (id: string, tab: CityTab, price: number, rank: number, label?: string, about?: string): CityItem => ({ id, label: label ?? itemOf(id)!.label, tab, price, rank, each: true, about });
const SERVICE_ORDER: SpriteKey[] = ["decor.well", "building.watermill", "decor.hokora", "building.shrine", "building.temple", "building.pagoda", "building.bell", "building.firetower", "decor.trashbin", "building.dump", "building.wasteyard", "building.bathhouse", "building.watchhouse", "building.magistrate", "building.clinic", "building.hospital", "building.school", "building.academy", "building.graveyard", "building.funeral"];
const LEISURE: SpriteKey[] = ["building.gazebo", "building.hotspring", "building.park", "building.sumo", "building.theatre", "building.observatory", "building.goldhall", "building.expo", "building.radiotower", "building.wheel"];
const TRADES: SpriteKey[] = ["building.granary", "building.relay", "building.castle"];
const POWER: SpriteKey[] = ["building.windmill", "building.kiln"];
const TRAFFIC: SpriteKey[] = ["building.cornerpost", "building.mound", "building.tollgate", "building.kago", "building.station", "building.warpstone"];
const QUAYS: SpriteKey[] = ["building.landing", "building.fishery", "building.harbor"];
const MAGIC: SpriteKey[] = ["building.caravanserai", "building.moonmarket", "building.tavern", "building.grove", "building.lodge", "building.magetower", "building.guild", "decor.conduit", "building.manaworks", "building.pylon", "building.dragonpad"];

/** Things that only make a place nicer: price for each, and the rank that opens it. */
const priceOf = (i: Item & { id: SpriteKey }): [number, number] => {
  const [w, d] = defOf(i.id).size;
  if (i.realm !== "Japanese" && i.category !== "Animals") return [(/^(building|cloud)\./.test(i.id) ? 120 : i.category === "Nature" ? 14 : i.category === "Lights" ? 60 : 45) * w * d, i.realm === "Cloud" || i.realm === "Abyss" ? 4 : 3];
  if (i.category === "Nature") return i.id.startsWith("tree.") ? [20, 0] : [8 * w * d, 0];
  if (i.category === "Animals") return i.realm === "Cloud" || i.realm === "Abyss" ? [60, 4] : [40, 1];
  if (i.id === "light.mana") return [90, 3];
  if (i.category === "Lights") return [45 * w * d, i.id === "light.street" || i.id === "light.string" ? 2 : 0];
  if (i.id === "decor.buddha") return [6000, 4];
  if (i.id === "building.seatorii") return [4500, 3];
  if (i.id === "building.gate") return [2400, 3];
  if (i.id === "building.torii") return [700, 1];
  if (i.category === "Shrines") return [70 * w * d, 1];
  return [28 * w * d, i.category === "Garden" ? 0 : w * d > 1 ? 1 : 0];
};

/** Wins that open the trophy, the statue and the monument of a beast. */
export const TROPHY: Record<string, number> = { trophy: 1, statue: 2, monument: 4 };
/** Monuments of the main story, in the order of its chapters. */
export const PRIZES: SpriteKey[] = ["building.elflight", "building.konstatue", "building.storystone", "building.elfharp", "building.runeanvil", "building.heroes", "building.manaprism", "building.worldbell"];

/** Things of Japan that only a later age brings: 1 Meiji, 2 Showa, 3 Heisei, 4 Reiwa, 5 the future. */
const BROUGHT: Record<1 | 2 | 3 | 4 | 5, RegExp> = {
  1: /^(building\.(expo|station)|job\.1\.(press|bank|depot)|care\.1\.(watertower|church|mosque)|air\.1\.balloon|ground\.rail|rail\.1|rail\.1\.ground|line\.1\.(train|ground|bus)|grid\.1\.(plant|mast|pump)|transit\.1\.(station|halt|hall|depot|tower|stand)|people\.sky10|decor\.(postbox|fountain)|rides\.1\.(carousel|circus|train|wheel|balloons|floss|helter|swings)|dining\.1\.(steak|bakery|icecream|coffee)|zoo\.1\.(great|tank|reptile)|fishing\.1\.lighthouse|festival\.1\.photo|street\.1\.news)$/,
  2: /^(rail\.1\.fast|line\.1\.plane|grid\.1\.substation|job\.1\.(arcade|studio)|care\.1\.ambulance|air\.1\.(strip|hangar)|people\.plane10|building\.(radiotower|subdock|subpier)|rail\.1\.tube|transit\.1\.metro|tide\.1\.(liner|marina|paddle)|people\.sky11|decor\.(vending|phonebox|playground)|light\.(neon|signal)|rides\.1\.(coaster|bumpers|cups|planes|ship)|waterpark\.1\.(?!racer|funnel|wave)\w+|dining\.1\.(buffet|juice)|zoo\.1\.safari|fishing\.1\.crane|festival\.1\.confetti|street\.1\.(telly|cooler))$/,
  3: /^(job\.1\.callhall|care\.1\.recycling|air\.1\.(tower|heliport|airport)|people\.plane1[123]|building\.wheel|tide\.1\.turbine|rail\.1\.span|people\.sky12|rides\.1\.(drop|flume|arcade)|waterpark\.1\.(racer|funnel|wave)|street\.1\.(bikes|map))$/,
  4: /^(job\.1\.lab|grid\.1\.solar|building\.rocket|people\.sky13|street\.1\.(charger|screen|lockers|courier))$/,
  5: /^(air\.1\.skyport|street\.1\.(hologram|drones|floater|capsule|watcher))$/,
};
export function eraOf(id: string): number | undefined {
  if (id.startsWith("tower.1.")) return towersIn(1)[id.slice(8)]?.age;
  for (const era of [1, 2, 3, 4, 5] as const) if (BROUGHT[era].test(id)) return era;
}
const withEra = (i: CityItem): CityItem => { const era = eraOf(i.id); return era ? { ...i, era } : i; };

const outings: CityItem[] = ITEMS.flatMap((i): CityItem[] => {
  const m = OUTING.exec(i.id);
  if (!m || "ground" in i) return [];
  const [w, d] = defOf(i.id).size;
  const [kind, realm] = [m[1], Number(m[2]) as Realm];
  const base = { id: i.id, label: i.label, realm, ...(i.old ? { old: true as const } : {}) };
  if (kind === "trophy") return [{ ...base, tab: "Story", price: 0, rank: 0, wins: TROPHY[i.id.split(".")[2]] ?? 1, about: "Everybody around it is proud" }];
  if (kind === "keep") return [{ ...base, tab: "Story", price: 0, rank: 0, keep: i.id.split(".")[2], about: "A keepsake that nobody sells. Its story is in the town chronicle" }];
  if (kind === "crop") return [{ ...base, tab: "Fields", price: CROP.price, rank: 0, each: true, about: "Feeds 4 people a tile, and more the more kinds you grow" }];
  if (kind === "garden" || kind === "street") return [{ ...base, tab: "Decor", price: 30 * w * d, rank: 0 }];
  if (kind === "craft") return [{ ...base, tab: "Trade", price: SERVICES[i.id]!.price, rank: SERVICES[i.id]!.rank, about: CRAFT_ABOUT[i.id.split(".")[2]] }];
  if (kind === "rail") {
    const sort = i.id.split(".")[2];
    if (sort === "span") return [{ ...base, tab: "Traffic", price: 160, rank: 2, about: "No pillars: it climbs up from an elevated track and crosses over houses and roads" }];
    if (sort === "fast") return [{ ...base, tab: "Traffic", price: 180, rank: 2, about: "Twice as fast. Drag it over land or right across the water to another island, with a station at each end" }];
    if (sort === "ground") return [{ ...base, tab: "Traffic", price: 40, rank: 2, about: "An ordinary train on the ground. Roads cross it, and everybody waits while a train passes" }];
    if (sort === "tube") return [{ ...base, tab: "Traffic", price: 120, rank: 3, about: "Runs below everything. It joins two metro entrances, and shows only while you work on it" }];
    return [{ ...base, tab: "Traffic", price: 70, rank: 2, about: "On pillars, over streets and over water. Trains run once a station joins it" }];
  }
  const s = SERVICES[i.id];
  const sort = i.id.split(".")[2];
  if (kind === "job") return [{ ...base, tab: "Zones", price: s!.price, rank: s!.rank, about: PLACES[sort].about }];
  if (kind === "care") return [{ ...base, tab: "Services", price: s!.price, rank: s!.rank, about: CARE[sort].about }];
  if (kind === "air") return [{ ...base, tab: "Traffic", price: s!.price, rank: s!.rank, about: AIR[sort].about }];
  if (kind === "grid") return [{ ...base, tab: "Power and water", price: s!.price, rank: s!.rank, about: GRID[sort].about }];
  if (kind === "tide") return [{ ...base, tab: "On the water", price: s?.price ?? 60 * w * d, rank: s?.rank ?? 0, about: tideAbout(i.id) }];
  if (kind === "tower") return [{ ...base, tab: "Skyline", price: s!.price, rank: s!.rank, about: "A landmark that everybody sees: fun around it, and guests who come for the view" }];
  const about = kind === "transit" && i.id.endsWith(".metro") ? "Trains below the streets. Join two of these with a tunnel" : kind === "transit" && i.id.endsWith(".halt") ? "Trains on the ground stop here. Join two of these with railway track" : s?.need === "ride" ? "Trains above the streets take the crowds off the roads" : s ? "Fun for a district, guests, and goods for your collection" : undefined;
  return [{ ...base, tab: kind === "transit" ? "Traffic" : kind === "dining" ? "Restaurants" : kind === "festival" ? "Festival" : kind === "fishing" ? "On the water" : "Attractions", price: s?.price ?? 45 * w * d, rank: s?.rank ?? 1, about }];
});

const extras: CityItem[] = ITEMS.flatMap((i) => {
  if ("ground" in i || SERVICES[i.id] || isHouse(i.category) || i.category === "People" || i.category === "Vehicles" || i.id.startsWith("ages.") || i.id === "decor.rack" || i.id === "decor.rift" || i.id === "building.sunaltar" || PRIZES.includes(i.id) || i.id === "decor.dike" || OUTING.test(i.id) || PORTALS.includes(i.id)) return [];
  const tab: CityTab = i.realm === "Abyss" || i.realm === "Cloud" ? "Far decor" : i.realm === "Magic" && i.id !== "animal.wyvern" && i.id !== "animal.wisp" ? "Magic decor" : i.category === "Nature" ? "Nature" : i.category === "Lights" ? "Lights" : i.category === "Animals" ? "Animals" : "Decor";
  const [price, rank] = priceOf(i as Item & { id: SpriteKey });
  return [{ id: i.id, label: i.label, tab, price, rank }];
});

const ABOUT: Partial<Record<SpriteKey, string>> = {
  "decor.well": "Water nearby", "building.watermill": "Water far around, beside water", "decor.hokora": "A place to pray", "building.shrine": "Prayer for a district", "building.temple": "Prayer for a large district",
  "building.pagoda": "Prayer for a whole town", "building.bell": "Hikeshi firemen put fires out", "building.gazebo": "Rest and fun", "building.hotspring": "Fun for a district", "building.granary": "Keeps rice for bad years", "building.castle": "Makes a castle town",
  "building.firetower": "Sees fires from far away", "building.wasteyard": "Carts the dirt away", "decor.trashbin": "For the rubbish of 7 tiles around", "building.dump": "Three carts empty the bins into it", "building.graveyard": "A last rest for 60 people", "building.funeral": "Leads families to the graveyard", "building.bathhouse": "Keeps a district clean", "building.watchhouse": "Keeps thieves away", "building.magistrate": "Law for a whole district",
  "building.clinic": "Heals the sick nearby", "building.hospital": "Heals a whole district", "building.school": "Children learn to read", "building.academy": "Learning for a whole district",
  "building.park": "Pond, bridge and trees", "building.sumo": "Wrestlers draw a crowd", "building.theatre": "Plays for a whole town", "building.observatory": "Visitors come to see the stars", "building.goldhall": "Visitors come from everywhere",
  "building.expo": "All the wonders of steam under one roof", "building.radiotower": "The whole region listens to your town", "building.wheel": "Fun for a whole town, with a view", "building.rocket": "Leads above the clouds", "building.subpier": "Stands at the sea, with a submarine that dives to the domes on the sea floor", "building.subdock": "Submarines dive to the domes on the sea floor",
  "building.fishery": "Fish for 70 people, beside water", "building.relay": "Travellers bring money to shops", "building.harbor": "Ships sell what workshops make, beside water",
  "building.windmill": "30 kW without smoke", "building.kiln": "90 kW, but it smokes",
  "building.cornerpost": "Crossings nearby pass twice as many", "building.mound": "A roundabout with its ring of road", "building.tollgate": "Earns from everyone on the road beside it",
  "building.kago": "A quarter of the trips nearby leave the road", "building.landing": "Boats take 40% of the trips, beside water", "building.station": "Takes 60% of the trips. Join two with rails", "building.warpstone": "Takes 75% of the trips. Needs mana",
  "building.moongate": "Opens the way to the magic world", "building.caravanserai": "One more kind of goods through the gate", "building.moonmarket": "Folk of both worlds trade and have fun",
  "building.dragonpad": "Dragon couriers: two more goods, and wild dragons stay away", "building.manaworks": "160 mana and 260 kW from crystals", "decor.conduit": "Carries mana 7 tiles further",
  "building.tavern": "45 dwarfs settle here", "building.grove": "40 elves settle here", "building.lodge": "45 beastfolk settle here", "building.magetower": "24 mages settle here", "building.guild": "Adventurers fight what comes out of rifts",
  "building.pylon": "A dome against monsters and dragons. Needs mana",
};

export const zoneOf = (id: string | null): Zone | null => ({ "zone.home": Zone.Home, "zone.shop": Zone.Shop, "zone.work": Zone.Work, "zone.farm": Zone.Farm, "zone.none": Zone.None })[id ?? ""] ?? null;

/** What a ready-made plot costs on level ground. */
function plotPrice(p: Plan): number {
  const sum = quarterOf(p, true).ground.reduce((s, id) => s + (id === null ? 0 : zoneOf(id) ? ZONE_PRICE : id === "ground.paddy" ? RICE.price : ROAD[Mat.Path]!.price), 0);
  return Math.round(sum);
}

export const CITY_ITEMS: CityItem[] = ([
  ground("ground.path", "Roads", ROAD[Mat.Path]!.price, 0, undefined, "Carries few people"),
  ground("ground.flag", "Roads", ROAD[Mat.Flag]!.price, 1, "Stone road", "Carries many people"),
  ground("ground.grand", "Roads", ROAD[Mat.Grand]!.price, 3, "Highway", "Carries crowds"),
  ground("ground.bridge", "Roads", 18, 0, undefined, "Drag it straight over the water, from shore to shore. People and cars cross it at once"),
  ground("ground.deck", "Roads", 16, 0, undefined, "Lies on sea, lake or river. Houses, zones and anything else can stand on it"),
  ground("ground.board", "Roads", ROAD[Mat.Board]!.price, 2, "Raised road", "Runs above crossings, also over water"),
  ground("ground.rail", "Traffic", TRACK[Mat.Rail]!.price, 4, "Tram rails", "Joins tram stations"),
  ground("ground.lane", "Traffic", TRACK[Mat.Lane]!.price, 3, "Caravan lane", "Keeps caravans off the roads"),
  ...lines,
  { id: "zone.home", label: "Homes", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "People live here" },
  { id: "zone.shop", label: "Shops", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "Trade and food" },
  { id: "zone.work", label: "Workshops", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "Work for many" },
  { id: "zone.farm", label: "Farms", tab: "Zones", price: ZONE_PRICE, rank: 0, each: true, about: "Food and some work" },
  { id: "zone.none", label: "Clear zone", tab: "Zones", price: 0, rank: 0, each: true, about: "Empty tiles only" },
  ...outings.filter((i) => i.tab === "Zones"),
  ...PLOTS.map((p): CityItem => ({ id: `plan.${p.id}`, label: p.label, tab: "Zones", price: plotPrice(p), rank: 0, about: p.about })),
  ...([["Traffic", TRAFFIC], ["Services", SERVICE_ORDER], ["Leisure", LEISURE], ["Portals", PORTALS], ["Trade", TRADES], ["Power and water", POWER], ["On the water", QUAYS], ["Magic", MAGIC]] as [CityTab, SpriteKey[]][]).flatMap(([tab, keys]) => keys.map((id): CityItem => ({ id, label: defOf(id).label, tab, price: SERVICES[id]!.price, rank: SERVICES[id]!.rank, about: ABOUT[id] }))),
  ...PRIZES.map((id, i): CityItem => ({ id, label: defOf(id).label, tab: "Story", price: 250, rank: 0, chapter: i + 1, about: "Everybody around it is proud" })),
  { id: "building.sunaltar", label: defOf("building.sunaltar").label, tab: "Story", price: 30000, rank: 5, sun: true, about: "Brings the sun back above the clouds" },
  ground("ground.paddy", "Fields", RICE.price, 0, undefined, "Feeds 5 people a tile"),
  ...outings.filter((i) => i.tab === "Fields"),
  { id: "decor.dike", label: "Dike", tab: "Fields", price: 16, rank: 0, about: "Keeps storm and flood off paddies and low houses 4 tiles around" },
  ground("ground.flatten", "Fields", 10, 0, undefined, "Same height as the start"),
  ground("ground.raise", "Fields", 14, 1),
  ground("ground.lower", "Fields", 14, 1),
  ground("ground.water", "Fields", 12, 1),
  ground("ground.grass", "Fields", 4, 0),
  ground("ground.moss", "Fields", 5, 1),
  ...outings.filter((i) => i.tab !== "Fields" && i.tab !== "Zones"),
  ...extras,
] as CityItem[]).map(withEra);

const byId = new Map(CITY_ITEMS.map((i) => [i.id, i]));
export const cityItem = (id: string | null) => (id ? byId.get(id) : undefined);

/** How much nicer a thing makes the homes around it. */
export function charm(key: SpriteKey): number {
  if (key.startsWith("tree.")) return 0.5;
  if (key === "nature.ash") return -1;
  if (key === "building.park") return 8;
  if (key.startsWith("nature.")) return 0.35;
  if (key.startsWith("animal.")) return 0.8;
  const i = byId.get(key);
  if (i?.chapter || i?.wins || i?.keep) return 10;
  return i && (i.tab === "Decor" || i.tab === "Magic decor" || i.tab === "Far decor" || i.tab === "Festival" || i.tab === "Lights") ? Math.min(12, 1 + i.price / 80) : 0;
}

/** Work outside the zones: how many people, what the town gets for each of them, and in which part of the money book it stands. */
export interface Work { n: number; pay: number; shop: boolean; group: Levy }
const UNPAID = /^decor\.|\.(ukai|oysters|nets|lotus|jet|isle|wish|buoy)$/;
const known = new Map<string, Work | null>();
export function workOf(key: string): Work | null {
  let w = known.get(key);
  if (w === undefined) known.set(key, (w = findWork(key)));
  return w;
}
function findWork(key: string): Work | null {
  const place = /^job\.\d\.(\w+)$/.exec(key);
  if (place) {
    const p = PLACES[place[1]];
    return p ? { n: p.n, pay: p.pay, shop: !!p.shop, group: p.group ?? "Offices and shops" } : null;
  }
  const s = SERVICES[key as SpriteKey];
  if (!s || UNPAID.test(key)) return null;
  const [w, d] = defOf(key as SpriteKey).size;
  const area = w * d;
  const of = (n: number, pay: number, group: Levy, shop = false): Work => ({ n: Math.max(2, Math.round(n)), pay, shop, group });
  if (key.startsWith("dining.")) return of(3 + area * 1.5, 1, "Restaurants", true);
  if (key.startsWith("tower.")) return of(Math.min(110, s.price / 260), 1.25, "Offices and shops");
  if (key.startsWith("craft.")) return of(4 + area * 0.8, 0.9, "Trade and crafts");
  if (key.startsWith("air.")) return of(4 + area * 1.4, 1.4, "Drivers and stations");
  if (/^(tide|fishing)\./.test(key)) return of(1 + area * 0.7, 0.9, "Boats and fishing");
  if (s.need === "ride" || s.need === "post") return of(3 + area * 0.9, 1, "Drivers and stations");
  if (s.need === "fun") return of(2 + Math.min(area, 50) * 0.5, 0.9, "Shows and outings", true);
  if (["health", "learn", "safety", "fire", "clean", "trash", "grave", "faith"].includes(s.need)) return of(2 + area * 1.1, 0.7, "Schools, doctors and guards");
  return of(2 + area * 0.6, 0.9, "Trade and crafts");
}
