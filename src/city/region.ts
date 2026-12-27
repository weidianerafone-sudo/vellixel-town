import { OLD_DOCK, PIER } from "../world/pier";
import { footprintOf, type SpriteKey } from "../art/registry";
import { HEART, makeCountry, type Abroad } from "../world/country";
import { claimed, nextId, tilesUnder } from "../world/edit";
import { shiftOf } from "../world/generate";
import { pack, unpack } from "../world/save";
import { spunFrom } from "../world/spin";
import { BEYOND, Mat, placeOf, type Beyond, type Placed, type World } from "../world/types";
import { carry } from "../joy/joy";
import { countryOf, WAYS, type Land as Place, type Way } from "./realm";
import { RANKS, tiersOf, Zone } from "./rules";
import { newCity, type City } from "./state";
import { Town } from "./town";

/** Several towns of one player: founding them, going there, and the ways between them. Only the town on screen lives day by day. */

/** Where the eye goes first in a town. */
export const heartOf = (world: World): [number, number] => {
  if (placeOf(world) !== "home") return spunFrom(world, HEART);
  const [sx, sy] = shiftOf(world.size);
  return spunFrom(world, [121 + sx, 140 + sy]);
};

/** What belongs to the player and not to one town. */
const SHARED = ["money", "day", "rank", "loans", "decrees", "feast", "calm", "shame", "guide", "won", "quests", "lessons", "lesson", "lessonAt", "sandbox", "sisters", "links", "gate", "tale", "disasters", "reports", "eras", "finds", "heaven", "abyss", "circle", "keeps"] as const satisfies readonly (keyof City)[];

const FIRST: [zone: Zone.Home | Zone.Shop | Zone.Work, x: number, y: number][] = [
  [Zone.Home, 93, 99], [Zone.Home, 96, 99], [Zone.Home, 99, 99], [Zone.Shop, 104, 99], [Zone.Work, 107, 99],
];

/** Turns an untouched country into a hamlet with a few settlers. */
export function settleCountry(world: World, place: Abroad, seed: number): City {
  const n = world.size;
  const city = newCity(n, seed);
  city.place = place;
  city.guide = -1;
  let id = nextId(world);
  const put = (key: SpriteKey, facing: number, x: number, y: number): Placed => {
    const o: Placed = { id: id++, key, variant: 0, facing, x, y };
    const under = new Set(tilesUnder(world, o));
    world.objects = world.objects.filter((q) => !tilesUnder(world, q).some((k) => under.has(k)));
    world.objects.push(o);
    return o;
  };
  const tiers = tiersOf(place);
  for (const [zone, x, y] of FIRST) {
    const [key] = tiers[zone][0].keys;
    const o = put(key, 0, x, y);
    for (const k of tilesUnder(world, o)) city.zones[k] = zone;
    city.lots.set(o.id, { id: o.id, zone, tier: 1, pop: zone === Zone.Home ? 4 : 0, happy: 50, age: 0, empty: 0, burn: 0, hurt: 0 });
  }
  put("decor.well", 0, 97.5, 102.5);
  if (place === "moon") {
    // The way back. It stands at the end of the road and costs nothing to keep.
    const [w, d] = footprintOf("building.moongate", 0);
    put("building.moongate", 0, 102 + w, 104 + d);
    put("decor.hokora", 0, 98.5, 105.5);
  }
  if (place === "sky") {
    // The rocket that brought everybody waits for the way home.
    const [w, d] = footprintOf("building.rocket", 0);
    put("building.rocket", 0, 102 + w, 104 + d);
    put("decor.hokora", 0, 98.5, 105.5);
  }
  if (place === "deep") {
    // The submarine that brought everybody waits at its dock.
    const [w, d] = footprintOf("building.subdock", 0);
    put("building.subdock", 0, 102 + w, 104 + d);
    put("decor.hokora", 0, 98.5, 105.5);
  }
  world.taken = claimed(n, world.objects);
  world.city = city;
  return city;
}

/** Why a town cannot be founded there yet, or null. */
export function barred(t: Town, to: Place): string | null {
  const c = countryOf(to);
  if (to === t.city.place) return "You are here already";
  // A town that was founded once can be reached from every world.
  if (t.city.sisters.some((s) => s.id === to)) return null;
  if (to === "sky" || t.city.place === "sky") {
    const why = rocketBarred(t, to);
    if (why) return why;
  }
  if (to === "deep" || t.city.place === "deep") {
    const why = subBarred(t, to);
    if (why) return why;
  }
  if (!t.allows(c.rank)) return `Opens at ${RANKS[c.rank].name}`;
  if (t.city.place === "moon") return "Go home first";
  if (to === "moon" && gateBarred(t)) return gateBarred(t);
  return t.affords(c.price) ? null : "Not enough money";
}
/** The magic world is only reached through an open gate. */
const gateBarred = (t: Town) => (t.city.place === "moon" || t.open("building.moongate") ? null : t.city.place === "home" ? "Build a magic gate first" : "Go home first");

/** Rockets only fly between the home island and the clouds. */
const rocketBarred = (t: Town, to: Place) => (t.city.place === "sky" ? (to === "home" ? null : "Go home first") : t.city.place !== "home" ? "Go home first" : t.open("building.rocket") ? null : "Build a rocket base first");

/** Submarines dive from the home island only, and come up there again. */
const subBarred = (t: Town, to: Place) => (t.city.place === "deep" ? (to === "home" ? null : "Go home first") : t.city.place !== "home" ? "Go home first" : t.open(PIER) || t.open(OLD_DOCK) ? null : "Build a submarine dock first");

/** What a town earns by itself in a month, for as long as nobody looks after it. */
export function ownNet(t: Town): number {
  const b = t.budget();
  return b.net - b.region + b.loans + b.decrees;
}

/**
 * Leaves the town on `world` for another country and returns the world there, with the same purse and calendar.
 * The town left behind goes on earning what it earned. Throws when the other town cannot be read.
 */
export function travel(t: Town, to: Place, seed: number): World {
  const { world, city } = t;
  const others = { ...world.others };
  const known = others[to];
  const next = known ? unpack(JSON.parse(known)) : makeCountry(to as Abroad);
  if (!known) {
    settleCountry(next, to as Abroad, seed);
    t.pay(countryOf(to).price);
  }
  const there = next.city!;
  city.sisters = [...city.sisters.filter((s) => s.id !== to && s.id !== city.place), { id: city.place, name: nameOf(city), pop: Math.round(t.pop), happy: Math.round(t.happy), net: ownNet(t) }];
  if (!city.links[to] && to !== "home") city.links[to] = to === "moon" ? ["gate"] : to === "sky" ? ["rocket"] : to === "deep" ? ["sub"] : [];
  others[city.place] = JSON.stringify(pack({ ...world, others: undefined }));
  delete others[to];
  Object.assign(there, Object.fromEntries(SHARED.map((k) => [k, city[k]])));
  there.guide = -1;
  // Stars go out while nobody is there to see them.
  there.heaven = { ...city.heaven, stars: [] };
  // Teams left behind had time enough to seal every wall.
  there.abyss = { ...city.abyss, breaches: [] };
  // Time went on here while nobody was looking: what was happening is long over.
  if (known) there.events = there.events.filter((e) => e.kind === "rift");
  next.others = others;
  next.joy = carry(world.joy);
  return next;
}

const isBeyond = (p: Place): p is Beyond => (BEYOND as Place[]).includes(p);

/** Folk who live around the gate of a free island, with the tile they stand on. */
const FOLK: Record<Beyond, [key: SpriteKey, variant: number, x: number, y: number][]> = {
  moon: [  ["people.elf", 0, 95, 101], ["people.elf", 3, 101, 103], ["people.dwarf", 0, 105, 101], ["people.mage", 1, 98, 101], ["people.beast", 0, 108, 102], ["people.beast", 2, 94, 100], ["animal.wisp", 0, 102, 97], ["animal.wisp", 1, 91, 103]],
  deep: [["people.diver", 0, 95, 101], ["people.bubblehead", 1, 101, 103], ["people.captain", 0, 105, 101], ["people.pearldiver", 0, 98, 101], ["people.finchild", 0, 108, 102], ["people.merman", 1, 94, 100], ["animal.clownfish", 0, 102, 97], ["animal.seaturtle", 0, 91, 104], ["animal.nautilus", 0, 107, 97], ["animal.octopus", 0, 90, 97]],
  sky: [["people.angel", 0, 95, 101], ["people.angel", 2, 101, 103], ["people.starkeeper", 0, 105, 101], ["people.cloudsailor", 1, 98, 101], ["people.moonrabbit", 0, 108, 102], ["people.moonrabbit", 2, 94, 100], ["animal.cloudsheep", 0, 101, 96], ["animal.skywhale", 1, 90, 103]],
};
/** What the first houses of a free island look like in the clouds and on the sea floor. */
const IN_SKY: Partial<Record<SpriteKey, SpriteKey>> = { "building.hut": "kingdom.4.hut", "building.rowhouse": "kingdom.4.rowhouse", "building.market": "kingdom.4.market", "decor.rack": "kingdom.4.rack" };
const IN_DEEP: Partial<Record<SpriteKey, SpriteKey>> = { "decor.well": "decor.divebell", "decor.hokora": "decor.amphora", "building.hut": "deep.1.hut", "building.rowhouse": "deep.2.rowhouse", "building.market": "deep.1.market", "decor.rack": "deep.1.rack" };

/** Steps through the gate of a free island: to the magic world, or back. Both islands stay as they were left. Throws when the other one cannot be read. */
export function crossFree(world: World, to: Place): World {
  const here = placeOf(world);
  const others = { ...world.others };
  let next: World;
  if (others[to]) next = unpack(JSON.parse(others[to]));
  else if (!isBeyond(to)) throw new Error("There is no island behind this gate.");
  else {
    // The same hamlet that a town starts with, but without its rules.
    next = makeCountry(to);
    settleCountry(next, to, 1);
    delete next.city;
    next.place = to;
    if (to === "sky") for (const o of next.objects) if (IN_SKY[o.key]) o.key = IN_SKY[o.key]!;
    if (to === "deep") {
      for (const o of next.objects) if (IN_DEEP[o.key]) o.key = IN_DEEP[o.key]!;
      next.mat.forEach((m, k) => m === Mat.Path && (next.mat[k] = Mat.Nacre));
    }
    if (to === "sky") next.mat.forEach((m, k) => m === Mat.Path && (next.mat[k] = Mat.Shell));
    let id = nextId(next);
    for (const [key, variant, x, y] of FOLK[to]) next.objects.push({ id: id++, key, variant, facing: 0, x: x + 0.5, y: y + 0.5 });
    next.taken = claimed(next.size, next.objects);
  }
  others[here] = JSON.stringify(pack({ ...world, others: undefined }));
  delete others[to];
  next.others = others;
  next.joy = carry(world.joy);
  return next;
}

const nameOf = (c: City) => c.annals.title || countryOf(c.place).name;

export interface Stop {
  id: Place;
  /** Undefined while there is no town. */
  town?: { pop: number; happy: number; net: number };
  here: boolean;
  why: string | null;
  links: Way[];
  offers: { way: Way; price: number; why: string | null }[];
}

/** Everything that the map of the region shows. */
export function regionOf(t: Town, places: Place[]): Stop[] {
  const { city } = t;
  return places.map((id) => {
    const here = id === city.place;
    const sister = city.sisters.find((s) => s.id === id);
    const links = city.links[id] ?? [];
    return {
      id, here, links, why: here ? null : barred(t, id),
      town: here ? { pop: t.pop, happy: t.happy, net: ownNet(t) } : sister && { pop: sister.pop, happy: sister.happy, net: sister.net },
      offers: here || sister ? countryOf(id).ways.filter((w) => w !== "gate" && w !== "rocket" && w !== "sub" && !links.includes(w)).map((way) => ({ way, price: WAYS[way].price, why: linkBarred(t, id, way) })) : [],
    };
  });
}

function linkBarred(t: Town, to: Place, way: Way): string | null {
  const { price, rank } = WAYS[way];
  if (!t.allows(rank)) return `Opens at ${RANKS[rank].name}`;
  return t.affords(price) ? null : "Not enough money";
}

/** Joins a town to the home island by land, rails or sea. */
export function link(t: Town, to: Place, way: Way): string | null {
  const c = countryOf(to);
  const links = t.city.links[to] ?? [];
  if (!c.ways.includes(way) || links.includes(way) || way === "gate" || way === "rocket" || way === "sub") return "Not here";
  const why = linkBarred(t, to, way);
  if (why) return why;
  t.pay(WAYS[way].price);
  t.city.links[to] = [...links, way];
  t.news.push({ kind: "good", text: "{way} to {place}: both towns trade more now.", with: { way: WAYS[way].name, place: c.name } });
  return null;
}
