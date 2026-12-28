import { OLD_DOCK, PIER } from "../world/pier";
import type { CityItem } from "./rules";
import { NEEDS, SERVICES, workOf, Zone, type Need } from "./rules";
import { tradeOf } from "./mana";
import { KINS, type Land as Place } from "./realm";
import { REALM_IDS, realmOf, type Realm } from "../joy/goods";
import { PART_IDS } from "./abyss";
import { beasts, built, ferries, floats, held, joined, kinds, many, grounded, nets, sorts, stars, tally, watts } from "./lessons";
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
  /** For its own sake: food, rides, animals, trains and festivals. These have a list of their own. */
  fun?: boolean;
}

/** The thing itself, or a finer one that does the same: who builds a hospital need not go back for a doctor's house. */
const things = (key: string) => {
  const s = SERVICES[key as keyof typeof SERVICES];
  const finer = s && NEEDS.includes(s.need as Need) ? new Set(Object.entries(SERVICES).filter(([, q]) => q!.need === s.need && q!.price >= s.price).map(([k]) => k)) : null;
  return (t: Town) => {
    if (!finer) return tally(t).get(key) ?? 0;
    let c = 0;
    for (const [k, n] of tally(t)) if (finer.has(k)) c += n;
    return c;
  };
};
const lots = (tier: number, zone?: Zone) => (t: Town) => {
  let c = 0;
  for (const l of t.city.lots.values()) if (l.tier >= tier && (!zone || l.zone === zone)) c++;
  return c;
};
const people = (t: Town) => t.pop;
const folk = (t: Town) => KINS.reduce((s, k) => s + t.city.gate.kin[k], 0);
const rank = (t: Town) => t.city.rank;

const airs = (test: RegExp) => (t: Town) => {
  let c = 0;
  for (const [k, n] of tally(t)) if (k.startsWith("air.") && test.test(k)) c += n;
  return c;
};
const been = (place: Place) => (t: Town) => (t.city.place === place || t.city.sisters.some((s) => s.id === place) ? 1 : 0);

const MAIN: Quest[] = [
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
  { id: "riders", text: "Move {n} trips off the roads", need: 60, have: (t) => t.riders, gift: 600, item: "building.kago" },
  { id: "shoal3", text: "Catch {n} shoals of fish: tap where they leap", need: 3, have: nets, gift: 400 },
  { id: "ferry2", text: "Join {n} ferry piers on the same water", need: 2, have: ferries, gift: 900, item: "tide.1.ferry" },
  { id: "crafts", text: "Open {n} workshops that make trade goods", need: 2, have: (t) => t.world.objects.filter((o) => o.mine && /^craft\.\d\.(?!inn)/.test(o.key) && !t.city.closed.has(o.id)).length, gift: 600, item: "craft.1.lumber" },
  { id: "ships", text: "Sell goods to {n} trade ships", need: 3, have: (t) => t.city.market.served, gift: 1200 },
  { id: "afloat", text: "Bring life to the water: {n} things", need: 5, have: (t) => kinds("tide")(t, 1), gift: 1200, item: "tide.1.yakata" },
  { id: "power", text: "Build a windmill", need: 1, have: things("building.windmill"), gift: 500, item: "building.windmill" },
  { id: "town2", text: "Found a second town in the region", need: 1, have: (t) => t.city.sisters.length, gift: 1500 },
  { id: "bath", text: "Build a hot spring", need: 1, have: things("building.hotspring"), gift: 700, item: "building.hotspring" },
  { id: "pop500", text: "Welcome {n} residents", need: 500, have: people, gift: 1200, item: "zone.home" },
  { id: "harbor", text: "Build a harbour", need: 1, have: things("building.harbor"), gift: 900, item: "building.harbor" },
  { id: "traders", text: "Let {n} trading ships drop anchor", need: 2, have: things("tide.1.trader"), gift: 1800, item: "tide.1.trader" },
  { id: "yard", text: "Build a shipyard", need: 1, have: things("tide.1.shipyard"), gift: 1500, item: "tide.1.shipyard" },
  { id: "best", text: "Let {n} buildings reach level 3", need: 5, have: lots(3), gift: 1500 },
  { id: "merchant", text: "Become a {rank}", with: { rank: "Merchant town" }, need: 3, have: rank, gift: 2000 },
  { id: "kites", text: "Residents want to see kites in the sky: lay out a kite field", need: 1, have: airs(/kites|balloon|strip|airport|skyport/), gift: 500, item: "air.1.kites" },
  { id: "span1", text: "Build a bridge over the water: {n} tiles", need: 6, have: (t) => t.bridged, gift: 700, item: "ground.bridge" },
  { id: "clerks", text: "Residents want other work than in fields and shops: open {n} workplaces", need: 3, have: (t) => kinds("job")(t, 1), gift: 900, item: "job.1.office" },
  { id: "gate", world: 2, text: "Build a magic gate", need: 1, have: things("building.moongate"), gift: 2500, item: "building.moongate" },
  { id: "visit", world: 2, text: "Step through the gate to the magic world", need: 1, have: (t) => (t.city.sisters.some((s) => s.id === "moon") || t.city.place === "moon" ? 1 : 0), gift: 3000 },
  { id: "sold", world: 2, text: "Earn {n} mon a week at the gate", need: 200, have: (t) => tradeOf(t).earns, gift: 1500 },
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
  { id: "cruise", text: "Welcome a cruise ship", need: 1, have: things("tide.1.liner"), gift: 15000, item: "tide.1.liner" },
  { id: "strip", text: "Residents want to fly: build an airstrip", need: 1, have: airs(/strip|airport|skyport/), gift: 6000, item: "air.1.strip" },
  { id: "fast", text: "Lay {n} tiles of fast track for the express train", need: 12, have: (t) => built("rail.1.fast")(t, 1), gift: 7000, item: "rail.1.fast" },
  { id: "age3", text: "Begin the age of {name}", with: { name: "Heisei" }, need: 3, have: (t) => t.city.eras.length, gift: 20000 },
  { id: "wheel", text: "Build the Ferris wheel", need: 1, have: things("building.wheel"), gift: 20000, item: "building.wheel" },
  { id: "airport", text: "Welcome guests from the whole world: build an airport", need: 1, have: airs(/airport|skyport/), gift: 25000, item: "air.1.airport" },
  { id: "age4", text: "Begin the age of {name}", with: { name: "Reiwa" }, need: 4, have: (t) => t.city.eras.length, gift: 40000 },
  { id: "age5", text: "Begin the age of {name}", with: { name: "The Future" }, need: 5, have: (t) => t.city.eras.length, gift: 70000 },
  { id: "finds", text: "See {n} inventions made here", need: 16, have: (t) => t.city.finds.size, gift: 50000 },
  { id: "rocket", world: 3, text: "Build the rocket base", need: 1, have: things("building.rocket"), gift: 40000, item: "building.rocket" },
  { id: "skytown", world: 3, text: "Found a town above the clouds", need: 1, have: been("sky"), gift: 10000 },
  { id: "wishes", world: 3, text: "Grant {n} wishes of the courts", need: 3, have: (t) => Object.values(t.city.heaven.courts).reduce((s, n) => s + n, 0), gift: 8000 },
  { id: "signs", world: 3, text: "Light {n} stars in the constellations", need: 6, have: (t) => Object.values(t.city.heaven.signs).reduce((s, n) => s + n, 0), gift: 10000 },
  { id: "sunback", world: 3, text: "Bring the sun back above the clouds", need: 1, have: (t) => +t.city.heaven.sun, gift: 50000 },
  { id: "dock", world: 4, text: "Build a submarine dock", need: 1, have: (t) => t.count(PIER) + t.count(OLD_DOCK), gift: 8000, item: "building.subpier" },
  { id: "deeptown", world: 4, text: "Found a town on the sea floor", need: 1, have: been("deep"), gift: 10000 },
  { id: "pearls", world: 4, text: "Keep {n} pearls in store", need: 60, have: (t) => t.city.abyss.pearls, gift: 6000 },
  { id: "sealed", world: 4, text: "Seal {n} cracks in the walls", need: 3, have: (t) => t.city.abyss.sealed, gift: 10000 },
  { id: "stronger", world: 4, text: "Strengthen the domes {n} times", need: 4, have: (t) => PART_IDS.reduce((s, id) => s + t.city.abyss[id], 0), gift: 20000 },
];

/** Missions that every world has, with its own things. */
const fun = (r: Realm): Quest[] => {
  const q = (id: string, text: string, need: number, have: (t: Town, r: Realm) => number, gift: number, item: string): Quest => ({ id: `${id}.${r}`, world: r, fun: true, text, need, have: (t) => have(t, r), gift, item: item.replace("{r}", String(r)) });
  const joy = (t: Town) => t.world.joy;
  /** Shops or workshops that stand in this world. */
  const open = (z: Zone) => (t: Town) => {
    if (realmOf(t.city.place) !== r) return 0;
    let c = lots(1, z)(t);
    // A restaurant is a shop, and a quarry is a workshop.
    for (const [k, n] of tally(t)) if (workOf(k) && workOf(k)!.shop === (z === Zone.Shop)) c += n;
    return c;
  };
  return [
    q("shop6", "Residents want {n} shops", 6, open(Zone.Shop), 250, "zone.shop"),
    q("work6", "Residents want {n} workshops", 6, open(Zone.Work), 250, "zone.work"),
    q("crop3", "Residents want {n} different kinds of vegetables and fruit", 3, sorts("crop"), 250, "crop.{r}.melon"),
    q("tree25", "Residents want shade: plant {n} trees", 25, many(/^tree\./), 200, ["tree.sakura", "tree.spirit", "tree.cloudtree", "tree.kelptree"][r - 1]),
    q("play1", "Children want {n} playgrounds", 2, many(/playground|swing/), 250, "decor.playground"),
    q("lamp12", "Residents want light at night: {n} lamps", 12, many(/^light\./), 250, "light.post"),
    q("learn1", "Children want {n} schools", 1, many(/school|academy/), 400, "building.school"),
    q("heal1", "Residents want {n} doctors", 1, many(/clinic|hospital/), 400, "building.clinic"),
    q("eat3", "Residents want {n} restaurants", 3, kinds("dining"), 300, "dining.{r}.cart"),
    q("star1", "Residents want great festivals: earn {n} stars", 2, stars, 400, "festival.{r}.stage"),
    q("fish3", "Residents want to fish: build {n} things for it", 3, kinds("fishing"), 300, "fishing.{r}.pier"),
    q("afloat4", "Residents want life on the water: {n} things", 4, kinds("tide"), 500, "tide.{r}.yakata"),
    q("ferries2", "Residents want to cross the water: join {n} ferry piers", 2, ferries, 700, "tide.{r}.ferry"),
    q("shoal10", "Fishers ask for help: catch {n} shoals of fish", 10, nets, 600, "fishing.{r}.pier"),
    q("meals3", "Residents want fresh fish: {n} oyster rafts, fish farms or cormorant boats", 3, many(/^tide\.\d\.(oysters|nets|ukai)$/), 600, "tide.{r}.oysters"),
    q("wish5", "Residents want lights on the water: let {n} groups of lanterns float", 5, many(/^tide\.\d\.wish$/), 300, "tide.{r}.wish"),
    q("craft2", "Residents want work: open {n} workshops", 3, kinds("craft"), 500, "craft.{r}.quarry"),
    q("jobs4", "Residents want new kinds of work: open {n} offices, studios or stands", 4, kinds("job"), 600, "job.{r}.office"),
    q("bridge12", "Residents want to walk to the next island: {n} tiles of bridge", 12, (t) => t.bridged, 700, "ground.bridge"),
    q("care3", "Residents want to be looked after: put up {n} new services", 3, kinds("care"), 700, "care.{r}.pharmacy"),
    q("stall6", "Residents want stalls: put up {n} things for festivals", 6, kinds("festival"), 400, "festival.{r}.photo"),
    q("zoo3", "Residents want to see {n} kinds of animals", 3, beasts, 700, "zoo.{r}.zoo"),
    q("fun3", "Residents want {n} rides", 3, kinds("rides"), 600, "rides.{r}.carousel"),
    q("bin6", "Residents want clean streets: {n} trash bins", 6, many(/^decor\.trashbin$/), 250, "decor.trashbin"),
    q("bed60", "Residents want full baskets: sow {n} beds of vegetables and fruit", 60, (t) => t.beds, 500, "crop.{r}.carrot"),
    q("shop20", "Residents want {n} shops", 20, open(Zone.Shop), 800, "zone.shop"),
    q("work20", "Residents want {n} workshops", 20, open(Zone.Work), 800, "zone.work"),
    q("pets8", "Children want {n} animals in the streets", 8, many(/^animal\./), 400, ["animal.cat", "animal.jackalope", "animal.cloudsheep", "animal.seaotter"][r - 1]),
    q("line2", "Residents want trains: join {n} elevated stations", 2, joined, 900, "transit.{r}.station"),
    q("ride4", "Residents want to splash: open {n} things in a water park", 4, kinds("waterpark"), 700, "waterpark.{r}.spiral"),
    q("over8", "Residents want a ride above the roofs: {n} tiles of floating track", 8, floats, 1000, "rail.{r}.span"),
    q("farm5", "Residents want milk and wool: build {n} things for a ranch", 5, kinds("ranch"), 700, "ranch.{r}.dairy"),
    q("find12", "Residents are curious: find {n} kinds of goods for the collection", 12, (t) => joy(t)?.found.size ?? 0, 800, "dining.{r}.ramen"),
    q("garden4", "Residents want quiet gardens: lay out {n} of them", 4, kinds("garden"), 700, "garden.{r}.arbor"),
    q("crop8", "Residents want {n} different kinds of vegetables and fruit", 8, sorts("crop"), 900, "crop.{r}.pumpkin"),
    q("fun8", "Residents want {n} rides", 8, kinds("rides"), 2000, "rides.{r}.coaster"),
    q("park3", "Residents want {n} parks to rest in", 3, many(/^building\.(park|gazebo)$/), 900, "building.park"),
    q("learn4", "Children want {n} schools", 4, many(/school|academy/), 1500, "building.school"),
    q("heal4", "Residents want {n} doctors", 4, many(/clinic|hospital/), 1500, "building.clinic"),
    q("eat8", "Residents want {n} restaurants", 8, kinds("dining"), 1200, "dining.{r}.sushi"),
    q("afloat12", "Residents want a floating town: {n} things on the water", 12, kinds("tide"), 2500, "tide.{r}.teahouse"),
    q("ferries5", "Residents want ferries everywhere: join {n} piers", 5, ferries, 1800, "tide.{r}.ferry"),
    q("star6", "Residents want great festivals: earn {n} stars", 6, stars, 1500, "festival.{r}.photo"),
    q("dig2", "Residents want a railway: join {n} stations on the ground", 2, grounded, 1500, "line.{r}.ground"),
    q("mount1", "Couriers want something to ride: give a mount to {n} of them", 1, (t) => Object.keys(joy(t)?.mounts ?? {}).length, 1000, "ranch.{r}.stable"),
    q("zoo8", "Residents want to see {n} kinds of animals", 8, beasts, 2500, "zoo.{r}.great"),
    q("ride10", "Residents want to splash: open {n} things in a water park", 10, kinds("waterpark"), 2500, "waterpark.{r}.wave"),
    q("beast1", "Residents want to sleep in peace: beat the yearly beast {n} times", 1, (t, w) => joy(t)?.wins[w] ?? 0, 2000, "decor.banner"),
    q("fly2", "Residents want to fly: build {n} things for the air", 2, kinds("air"), 1500, "air.{r}.kites"),
    q("fast20", "Residents want to travel fast: {n} tiles of fast track", 20, (t, w) => built("rail.{r}.fast")(t, w), 2500, "rail.{r}.fast"),
    q("jobs10", "Residents want new kinds of work: open {n} offices, studios or stands", 10, kinds("job"), 3000, "job.{r}.bank"),
    q("fly5", "Residents want to fly: build {n} things for the air", 5, kinds("air"), 9000, "air.{r}.airport"),
    q("line4", "Residents want trains: join {n} elevated stations", 4, joined, 3000, "transit.{r}.station"),
    q("dig4", "Residents want a railway: join {n} stations on the ground", 4, grounded, 3500, "line.{r}.ground"),
    q("bus3", "Residents want to ride a bus: put up {n} stops", 3, built("transit.{r}.shelter"), 700, "line.{r}.bus"),
    q("watt300", "Residents want light and trains: bring {n} kW into the town", 300, watts, 2000, "grid.{r}.plant"),
    q("mast5", "The electricians ask for {n} power masts", 5, built("grid.{r}.mast"), 1200, "grid.{r}.mast"),
    q("pump1", "Residents want clean water from the tap: build {n} waterworks", 1, built("grid.{r}.pump"), 2500, "grid.{r}.pump"),
    q("watt1200", "Residents want light and trains: bring {n} kW into the town", 1200, watts, 8000, "grid.{r}.substation"),
    q("hold5", "Residents want to dance: hold all {n} festivals of this world", 5, held, 4000, "festival.{r}.stage"),
    q("craft6", "Residents want work: open {n} workshops", 6, kinds("craft"), 3000, "craft.{r}.weave"),
    q("shop50", "Residents want {n} shops", 50, open(Zone.Shop), 3000, "zone.shop"),
    q("work50", "Residents want {n} workshops", 50, open(Zone.Work), 3000, "zone.work"),
    q("tree150", "Residents want shade: plant {n} trees", 150, many(/^tree\./), 1500, ["tree.sakura", "tree.spirit", "tree.cloudtree", "tree.kelptree"][r - 1]),
    q("crop16", "Residents want all {n} kinds of vegetables and fruit", 16, sorts("crop"), 3000, "crop.{r}.sunflower"),
    q("safari1", "Residents want {n} safari park", 1, built("zoo.{r}.safari"), 4000, "zoo.{r}.safari"),
    q("bed300", "Residents want full baskets: sow {n} beds of vegetables and fruit", 300, (t) => t.beds, 2500, "crop.{r}.corn"),
    q("fun20", "Residents want all {n} rides of the funfair", 20, kinds("rides"), 8000, "rides.{r}.flume"),
    q("find40", "Residents are curious: find {n} kinds of goods for the collection", 40, (t) => joy(t)?.found.size ?? 0, 5000, "dining.{r}.buffet"),
    q("eat16", "Residents want to taste everything: open {n} restaurants", 16, kinds("dining"), 6000, "dining.{r}.buffet"),
    q("tower1", "Residents want to look over the roofs: build {n} tower", 1, kinds("tower"), 800, "tower.{r}.lookout"),
    q("tower6", "Residents want a skyline: build {n} towers", 6, kinds("tower"), 5000, "tower.{r}.glass"),
    q("tower12", "Residents want a skyline: build {n} towers", 12, kinds("tower"), 12000, "tower.{r}.white"),
    q("tower20", "Residents want a skyline: build {n} towers", 20, kinds("tower"), 30000, "tower.{r}.needle"),
    q("road4", "Residents want livelier streets: put up {n} things at the roadside", 4, kinds("street"), 900, "street.{r}.bikes"),
    q("road10", "Residents want livelier streets: put up {n} things at the roadside", 10, kinds("street"), 3000, "street.{r}.hologram"),
    q("star15", "Residents want the best festivals of all: earn all {n} stars", 15, stars, 10000, "festival.{r}.stage"),
  ];
};
export const QUESTS: Quest[] = [...MAIN, ...REALM_IDS.flatMap(fun)];
