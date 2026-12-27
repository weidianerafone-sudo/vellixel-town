import type { CityItem } from "./rules";
import { Zone } from "./rules";
import { tradeOf } from "./mana";
import { KINS, type Land as Place } from "./realm";
import type { Realm } from "../joy/goods";
import { PART_IDS } from "./abyss";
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
  /** The world it belongs to. Japan when nothing is said. */
  world?: Realm;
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
const folk = (t: Town) => KINS.reduce((s, k) => s + t.city.gate.kin[k], 0);
const rank = (t: Town) => t.city.rank;

const been = (place: Place) => (t: Town) => (t.city.place === place || t.city.sisters.some((s) => s.id === place) ? 1 : 0);

export const QUESTS: Quest[] = [
  { id: "pop25", text: "Welcome {n} residents", need: 25, have: people, gift: 150, item: "zone.home" },
  { id: "paddy", text: "Have {n} tiles of paddy", need: 32, have: (t) => t.paddies, gift: 150, item: "ground.paddy" },
  { id: "shops", text: "Have {n} shops", need: 3, have: lots(1, Zone.Shop), gift: 200, item: "zone.shop" },
  { id: "farms", text: "Have {n} farms", need: 3, have: lots(1, Zone.Farm), gift: 200, item: "zone.farm" },
  { id: "pray", text: "Build a wayside shrine", need: 1, have: things("decor.hokora"), gift: 120, item: "decor.hokora" },
  { id: "village", text: "Become a {rank}", with: { rank: "Village" }, need: 1, have: rank, gift: 300 },
  { id: "bell", text: "Build a bell tower", need: 1, have: things("building.bell"), gift: 250, item: "building.bell" },
  { id: "better", text: "Let {n} buildings reach level 2", need: 4, have: lots(2), gift: 400 },
  { id: "fun", text: "Build a garden pavilion", need: 1, have: things("building.gazebo"), gift: 250, item: "building.gazebo" },
  { id: "clean", text: "Build a waste yard", need: 1, have: things("building.wasteyard"), gift: 250, item: "building.wasteyard" },
  { id: "rule", text: "Put a town rule in force", need: 1, have: (t) => t.city.decrees.size, gift: 200 },
  { id: "watch", text: "Build a watch house", need: 1, have: things("building.watchhouse"), gift: 300, item: "building.watchhouse" },
  { id: "pop150", text: "Welcome {n} residents", need: 150, have: people, gift: 500, item: "zone.home" },
  { id: "happy", text: "Reach happiness {n}", need: 65, have: (t) => (t.pop >= 50 ? t.happy : 0), gift: 500 },
  { id: "clinic", text: "Build a doctor's house", need: 1, have: things("building.clinic"), gift: 400, item: "building.clinic" },
  { id: "school", text: "Build a school", need: 1, have: things("building.school"), gift: 400, item: "building.school" },
  { id: "post", text: "Become a {rank}", with: { rank: "Post town" }, need: 2, have: rank, gift: 800 },
  { id: "riders", text: "Move {n} trips a month off the roads", need: 60, have: (t) => t.riders, gift: 600, item: "building.kago" },
  { id: "crafts", text: "Open {n} workshops that make trade goods", need: 2, have: (t) => t.world.objects.filter((o) => o.mine && /^craft\.\d\.(?!inn)/.test(o.key) && !t.city.closed.has(o.id)).length, gift: 600, item: "craft.1.lumber" },
  { id: "ships", text: "Sell goods to {n} trade ships", need: 3, have: (t) => t.city.market.served, gift: 1200 },
  { id: "power", text: "Build a windmill", need: 1, have: things("building.windmill"), gift: 500, item: "building.windmill" },
  { id: "town2", text: "Found a second town in the region", need: 1, have: (t) => t.city.sisters.length, gift: 1500 },
  { id: "bath", text: "Build a hot spring", need: 1, have: things("building.hotspring"), gift: 700, item: "building.hotspring" },
  { id: "pop500", text: "Welcome {n} residents", need: 500, have: people, gift: 1200, item: "zone.home" },
  { id: "harbor", text: "Build a harbour", need: 1, have: things("building.harbor"), gift: 900, item: "building.harbor" },
  { id: "best", text: "Let {n} buildings reach level 3", need: 5, have: lots(3), gift: 1500 },
  { id: "merchant", text: "Become a {rank}", with: { rank: "Merchant town" }, need: 3, have: rank, gift: 2000 },
  { id: "gate", world: 2, text: "Build a magic gate", need: 1, have: things("building.moongate"), gift: 2500, item: "building.moongate" },
  { id: "visit", world: 2, text: "Step through the gate to the magic world", need: 1, have: (t) => (t.city.sisters.some((s) => s.id === "moon") || t.city.place === "moon" ? 1 : 0), gift: 3000 },
  { id: "sold", world: 2, text: "Earn {n} mon a month at the gate", need: 200, have: (t) => tradeOf(t).earns, gift: 1500 },
  { id: "kin", world: 2, text: "Let {n} folk from over there settle", need: 40, have: folk, gift: 2000, item: "building.tavern" },
  { id: "temple", text: "Build a temple", need: 1, have: things("building.temple"), gift: 2000, item: "building.temple" },
  { id: "mana", world: 2, text: "Build mana works", need: 1, have: things("building.manaworks"), gift: 3000, item: "building.manaworks" },
  { id: "dome", world: 2, text: "Protect the town with a barrier pylon", need: 1, have: things("building.pylon"), gift: 2500, item: "building.pylon" },
  { id: "guild", world: 2, text: "Build an adventurers' guild", need: 1, have: things("building.guild"), gift: 2500, item: "building.guild" },
  { id: "castle", text: "Build the castle", need: 1, have: things("building.castle"), gift: 4000, item: "building.castle" },
  { id: "tram", text: "Build {n} tram stations", need: 2, have: things("building.station"), gift: 4000, item: "building.station" },
  { id: "dragon", world: 2, text: "Build a dragon landing pad", need: 1, have: things("building.dragonpad"), gift: 5000, item: "building.dragonpad" },
  { id: "pop2000", text: "Welcome {n} residents", need: 2000, have: people, gift: 4000, item: "zone.home" },
  { id: "ally", world: 2, text: "Become an ally in the magic world", need: 400, have: (t) => t.city.gate.rep, gift: 8000 },
  { id: "nobles", text: "Let {n} nobles live here", need: 300, have: (t) => t.classes[2], gift: 8000, item: "zone.home" },
  { id: "all", text: "Found a town in all {n} countries", need: 5, have: (t) => 1 + t.city.sisters.length, gift: 20000 },
  { id: "province", text: "Become a {rank}", with: { rank: "Provincial capital" }, need: 5, have: rank, gift: 6000 },
  { id: "capital", text: "Become a {rank}", with: { rank: "Great capital" }, need: 6, have: rank, gift: 12000 },
  { id: "age1", text: "Begin the age of {name}", with: { name: "Meiji" }, need: 1, have: (t) => t.city.eras.length, gift: 3000 },
  { id: "expo", text: "Build the exhibition palace", need: 1, have: things("building.expo"), gift: 5000, item: "building.expo" },
  { id: "finds3", text: "See {n} inventions made here", need: 3, have: (t) => t.city.finds.size, gift: 4000 },
  { id: "age2", text: "Begin the age of {name}", with: { name: "Showa" }, need: 2, have: (t) => t.city.eras.length, gift: 8000 },
  { id: "radio", text: "Build the radio tower", need: 1, have: things("building.radiotower"), gift: 12000, item: "building.radiotower" },
  { id: "age3", text: "Begin the age of {name}", with: { name: "Heisei" }, need: 3, have: (t) => t.city.eras.length, gift: 20000 },
  { id: "wheel", text: "Build the Ferris wheel", need: 1, have: things("building.wheel"), gift: 20000, item: "building.wheel" },
  { id: "age4", text: "Begin the age of {name}", with: { name: "Reiwa and beyond" }, need: 4, have: (t) => t.city.eras.length, gift: 40000 },
  { id: "finds", text: "See {n} inventions made here", need: 16, have: (t) => t.city.finds.size, gift: 50000 },
  { id: "rocket", world: 3, text: "Build the rocket base", need: 1, have: things("building.rocket"), gift: 40000, item: "building.rocket" },
  { id: "skytown", world: 3, text: "Found a town above the clouds", need: 1, have: been("sky"), gift: 10000 },
  { id: "wishes", world: 3, text: "Grant {n} wishes of the courts", need: 3, have: (t) => Object.values(t.city.heaven.courts).reduce((s, n) => s + n, 0), gift: 8000 },
  { id: "signs", world: 3, text: "Light {n} stars in the constellations", need: 6, have: (t) => Object.values(t.city.heaven.signs).reduce((s, n) => s + n, 0), gift: 10000 },
  { id: "sunback", world: 3, text: "Bring the sun back above the clouds", need: 1, have: (t) => +t.city.heaven.sun, gift: 50000 },
  { id: "dock", world: 4, text: "Build a submarine dock", need: 1, have: things("building.subdock"), gift: 8000, item: "building.subdock" },
  { id: "deeptown", world: 4, text: "Found a town on the sea floor", need: 1, have: been("deep"), gift: 10000 },
  { id: "pearls", world: 4, text: "Keep {n} pearls in store", need: 60, have: (t) => t.city.abyss.pearls, gift: 6000 },
  { id: "sealed", world: 4, text: "Seal {n} cracks in the walls", need: 3, have: (t) => t.city.abyss.sealed, gift: 10000 },
  { id: "stronger", world: 4, text: "Strengthen the domes {n} times", need: 4, have: (t) => PART_IDS.reduce((s, id) => s + t.city.abyss[id], 0), gift: 20000 },
];
