import type { CityItem } from "./rules";
import { Zone } from "./rules";
import type { Town } from "./town";

/** One lesson for a new player. It ends by doing the thing, never by pressing "next". */
export interface Step {
  id: "look" | "road" | "home" | "fast" | "well" | "pause" | "shop" | "tax";
  item?: CityItem["id"];
  /** Tiles that the guide points at. */
  room?: [number, number];
  done: (t: Town) => boolean;
}

const zoned = (t: Town, z: Zone) => {
  let c = 0;
  for (const q of t.city.zones) if (q === z) c++;
  return c;
};
const mine = (t: Town, key: string) => t.world.objects.some((o) => o.mine && o.key === key);

export const GUIDE: Step[] = [
  { id: "look", done: (t) => t.seen.moved || t.roadsBuilt > 0 },
  { id: "road", item: "ground.path", room: [1, 9], done: (t) => t.roadsBuilt > 4 },
  // The hamlet begins with 8 tiles of homes and 2 of shops.
  { id: "home", item: "zone.home", room: [3, 6], done: (t) => zoned(t, Zone.Home) >= 8 + 12 },
  { id: "fast", done: (t) => t.seen.fast },
  { id: "well", item: "decor.well", room: [1, 1], done: (t) => mine(t, "decor.well") },
  { id: "pause", done: (t) => t.seen.paused },
  { id: "shop", item: "zone.shop", room: [3, 3], done: (t) => zoned(t, Zone.Shop) >= 2 + 4 },
  { id: "tax", done: (t) => t.seen.tax },
];

/** A goal with a reward, for after the guide. They come three at a time, in this order. */
export interface Quest {
  id: string;
  text: string;
  with?: Record<string, string | number>;
  need: number;
  have: (t: Town) => number;
  gift: number;
  /** Card that helps. */
  item?: CityItem["id"];
}

const things = (key: string) => (t: Town) => t.world.objects.reduce((c, o) => c + (o.mine && o.key === key ? 1 : 0), 0);
const lots = (tier: number, zone?: Zone) => (t: Town) => {
  let c = 0;
  for (const l of t.city.lots.values()) if (l.tier >= tier && (!zone || l.zone === zone)) c++;
  return c;
};
const people = (t: Town) => t.pop;
const rank = (t: Town) => t.city.rank;

export const QUESTS: Quest[] = [
  { id: "pop25", text: "Welcome {n} residents", need: 25, have: people, gift: 150, item: "zone.home" },
  { id: "paddy", text: "Have {n} tiles of paddy", need: 32, have: (t) => t.paddies, gift: 150, item: "ground.paddy" },
  { id: "shops", text: "Have {n} shops", need: 3, have: lots(1, Zone.Shop), gift: 200, item: "zone.shop" },
  { id: "pray", text: "Build a wayside shrine", need: 1, have: things("decor.hokora"), gift: 120, item: "decor.hokora" },
  { id: "village", text: "Become a {rank}", with: { rank: "Village" }, need: 1, have: rank, gift: 300 },
  { id: "bell", text: "Build a bell tower", need: 1, have: things("building.bell"), gift: 250, item: "building.bell" },
  { id: "better", text: "Let {n} buildings reach level 2", need: 4, have: lots(2), gift: 400 },
  { id: "fun", text: "Build a garden pavilion", need: 1, have: things("building.gazebo"), gift: 250, item: "building.gazebo" },
  { id: "pop150", text: "Welcome {n} residents", need: 150, have: people, gift: 500, item: "zone.home" },
  { id: "happy", text: "Reach happiness {n}", need: 65, have: (t) => (t.pop >= 50 ? t.happy : 0), gift: 500 },
  { id: "post", text: "Become a {rank}", with: { rank: "Post town" }, need: 2, have: rank, gift: 800 },
  { id: "bath", text: "Build a hot spring", need: 1, have: things("building.hotspring"), gift: 700, item: "building.hotspring" },
  { id: "pop500", text: "Welcome {n} residents", need: 500, have: people, gift: 1200, item: "zone.home" },
  { id: "best", text: "Let {n} buildings reach level 3", need: 5, have: lots(3), gift: 1500 },
  { id: "merchant", text: "Become a {rank}", with: { rank: "Merchant town" }, need: 3, have: rank, gift: 2000 },
  { id: "temple", text: "Build a temple", need: 1, have: things("building.temple"), gift: 2000, item: "building.temple" },
  { id: "castle", text: "Build the castle", need: 1, have: things("building.castle"), gift: 4000, item: "building.castle" },
  { id: "pop2000", text: "Welcome {n} residents", need: 2000, have: people, gift: 8000, item: "zone.home" },
  { id: "province", text: "Become a {rank}", with: { rank: "Provincial capital" }, need: 5, have: rank, gift: 12000 },
  { id: "capital", text: "Become a {rank}", with: { rank: "Great capital" }, need: 6, have: rank, gift: 30000 },
];
