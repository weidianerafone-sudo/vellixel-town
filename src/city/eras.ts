import { districtOf, inDome } from "./abyss";
import { boon, courtOf, inCloud } from "./heaven";
import { isElsewhere } from "./realm";
import { RENEWED, type Renewed } from "../art/sprites/renew";
import { AGED, defOf, type Aged, type SpriteKey } from "../art/registry";
import type { Placed } from "../world/types";
import { DAYS } from "./rules";
import type { City, Lot } from "./state";
import type { Town } from "./town";

/** The town grows out of the age of samurai: brick and steam, neon, glass, and what may come after. The rules stay the same, but the town changes its looks and earns more. */

export type Age = 0 | 1 | 2 | 3 | 4 | 5;
/** The age that nothing comes after. */
export const LAST = 5;

export interface Finding {
  id: string;
  name: string;
  about: string;
}
export interface Epoch {
  name: string;
  years: string;
  /** Told when it begins. */
  tale: string;
  perk: string;
  /** To enter it. */
  price: number;
  pop: number;
  wits: number;
  builds: [key: SpriteKey, n: number][];
  /** What clever heads come up with while it lasts. */
  finds: Finding[];
}

export const EPOCHS: [Epoch, Epoch, Epoch, Epoch, Epoch, Epoch] = [
  { name: "Edo", years: "1603 to 1868", tale: "", perk: "Where everything begins", price: 0, pop: 0, wits: 0, builds: [], finds: [] },
  {
    name: "Meiji", years: "1868 to 1912", price: 8000, pop: 700, wits: 30, builds: [["building.school", 1], ["building.clinic", 1]],
    tale: "Black ships lie in the bay, and nobody is afraid of them any more. Brick houses rise between the old roofs, gas lamps light the streets, and gentlemen in bowler hats greet monks in straw hats.",
    perk: "Steam engines: shops and workshops earn 12% more",
    finds: [
      { id: "telegraph", name: "Telegraph", about: "News from the capital arrives before the horse has eaten." },
      { id: "camera", name: "Photography", about: "The whole street stands still for one minute, and nobody dares to laugh." },
      { id: "beefpot", name: "Beef hotpot", about: "Grandmother says no. Grandmother asks for a second bowl." },
      { id: "gramophone", name: "Gramophone", about: "A box that sings. The cat has not come home since." },
    ],
  },
  {
    name: "Showa", years: "1926 to 1989", price: 30000, pop: 1500, wits: 45, builds: [["building.hospital", 1], ["building.station", 1], ["building.expo", 1]],
    tale: "Radios play in every window. Neon signs light up at dusk, small cars honk their way through the lanes, and the smell of noodles hangs under the electric wires.",
    perk: "Medicine: people fall ill half as often",
    finds: [
      { id: "television", name: "Television", about: "Forty neighbours watch the wrestling at the only house that has one." },
      { id: "instant", name: "Instant noodles", about: "Ready in three minutes. The students have never been so happy." },
      { id: "bullet", name: "Bullet train", about: "Tea served at the start is still hot at the end." },
      { id: "arcade", name: "Arcade machine", about: "All the coins of the town are missing. We know where they are." },
    ],
  },
  {
    name: "Heisei", years: "1989 to 2019", price: 60000, pop: 2800, wits: 60, builds: [["building.academy", 1], ["building.windmill", 3], ["building.radiotower", 1]],
    tale: "Glass towers mirror the old temple. Trams glide without a sound, shops never close, and everyone looks at a small light in their hand. In the garden behind the station an old man still rakes the gravel.",
    perk: "Apartment towers: homes hold 25% more people",
    finds: [
      { id: "phone", name: "Mobile phone", about: "The monks have a group chat. It is very quiet." },
      { id: "karaoke", name: "Karaoke box", about: "The walls are thick. They are not thick enough." },
      { id: "recycling", name: "Seven kinds of rubbish", about: "Nobody knows where the lid of the yoghurt goes." },
      { id: "mascot", name: "Town mascot", about: "A round fox with a tie. It now has more fans than the mayor." },
    ],
  },
  {
    name: "Reiwa", years: "2019 to 2026", price: 100000, pop: 4500, wits: 75, builds: [["building.theatre", 1], ["building.magistrate", 1], ["building.wheel", 1]],
    tale: "Towers of steel and glass stand shoulder to shoulder, with small helicopters on their roofs. Electric cars hum along the avenues, parcels arrive before you have ordered them, and between two skyscrapers the old shrine still has its fox.",
    perk: "Digital services: services cost 30% less",
    finds: [
      { id: "watch", name: "Clever watch", about: "It says you should stand up. You were just getting comfortable." },
      { id: "courier", name: "Delivery robot", about: "It waits politely at every red light, and at the green ones too." },
      { id: "class", name: "Lessons by screen", about: "Everybody can hear the cat of the teacher." },
      { id: "boba", name: "Bubble tea", about: "The queue is longer than the straw." },
    ],
  },
  {
    name: "The Future", years: "2027 and later", price: 180000, pop: 6000, wits: 80, builds: [["building.rocket", 1], ["building.radiotower", 1], ["building.academy", 1]],
    tale: "White towers climb through the clouds with trees on every floor. Cars float a hand above the road, robots sweep under the cherry trees, and at night the whole town glows. Nobody knows what comes next, so you may decide.",
    perk: "Towers above the clouds: homes hold another 25% more people",
    finds: [
      { id: "robotcat", name: "Robot cat", about: "It ignores you just like the real one." },
      { id: "cloudtea", name: "Tea grown in the clouds", about: "Tastes a little of rain." },
      { id: "dreams", name: "Dream recorder", about: "Most of the dreams are about noodles." },
      { id: "fusion", name: "A sun in a jar", about: "The jar must not be opened. There is a sign." },
    ],
  },
];

/** The age the town lives in. The other worlds have a time of its own. */
export const ageOf = (c: City): Age => (isElsewhere(c.place) ? 0 : (c.eras.length as Age));

/** How the roads are paved: by the age, or in the way of the clouds. */
export const roadsOf = (c: City): number => (c.place === "sky" ? 6 : c.place === "deep" ? 7 : ageOf(c));

/** Days in an age before the next can begin. */
const LEAST = DAYS;
/** Days that the last buildings take to follow. */
const SPREAD = 3 * DAYS;

/** A number from 0 to 1 that belongs to a place. */
export const mix = (x: number, y: number, q: number) => {
  let h = Math.imul(Math.round(x * 2) + 1, 374761393) ^ Math.imul(Math.round(y * 2) + 7, 668265263) ^ Math.imul(q + 3, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const LOOKS = new Map<SpriteKey, Aged>((Object.keys(AGED) as Aged[]).map((k) => [(k === "rack" ? "decor.rack" : `building.${k}`) as SpriteKey, k]));
/** Everything else that the ages change, by what it turns into. */
const ONES: Partial<Record<Renewed, string[]>> = { well: ["decor.well"], hokora: ["decor.hokora"], cart: ["decor.cart"], boat: ["decor.boat"], sign: ["decor.sign"], rice: ["decor.rice"], sake: ["decor.sake"], firewood: ["decor.firewood"], fence: ["decor.fence", "decor.planks", "decor.redfence"], wall: ["decor.wall", "decor.plaster"] };
const RENEW = new Map((Object.keys(RENEWED) as Renewed[]).flatMap((k) => (ONES[k] ?? [`building.${k}`]).map((q) => [q as SpriteKey, k] as const)));
/** Inns and workshops take over the houses of the day. A quarry stays a quarry. */
const CRAFTED: Partial<Record<SpriteKey, (age: 1 | 2 | 3 | 4 | 5) => SpriteKey>> = {
  "craft.1.inn": (a) => `ages.${a}.villa`, "craft.1.lumber": (a) => `ages.${a}.workshop`, "craft.1.brew": (a) => `ages.${a}.storehouse`, "craft.1.weave": (a) => `ages.${a}.storehouse`,
  "job.1.office": (a) => `ages.${a}.store`, "job.1.courier": (a) => `ages.${a}.storehouse`,
  "care.1.library": (a) => `ages.${a}.school`, "care.1.policebox": (a) => `ages.${a}.watchhouse`,
  "craft.1.tea": (a) => `ages.${a}.plot`, "craft.1.smoke": (a) => `ages.${a}.workshop`, "craft.1.smith": (a) => `ages.${a}.workshop`,
};
const LAMPS: SpriteKey[] = ["light.post", "light.street", "decor.lantern", "light.garden", "light.andon", "light.bamboo", "light.torch"];
/** Who somebody becomes: on foot, or on wheels. */
const FOLK: Record<1 | 2 | 3 | 4 | 5, SpriteKey[]> = { 1: ["people.gent", "people.dame"], 2: ["people.clerk", "people.office", "people.youth"], 3: ["people.office", "people.youth", "people.clerk"], 4: ["people.youth", "people.office", "people.youth", "people.clerk"], 5: ["people.nova", "people.robot", "people.youth"] };
const WALKERS: SpriteKey[] = ["people.samurai", "people.guard", "people.lady", "people.maiden", "people.farmer", "people.carpenter", "people.peddler", "people.fisher", "people.ninja"];
const RIDERS: SpriteKey[] = ["people.rider", "people.rickshaw", "people.palanquin", "people.packhorse", "people.carter"];
const changes = (key: SpriteKey) => LOOKS.has(key) || RENEW.has(key) || LAMPS.includes(key) || WALKERS.includes(key) || RIDERS.includes(key) || !!CRAFTED[key];

/** Everything follows the age, one after the other. Only what the player wants to stay as it is stays. */
export function dressAge(c: City, o: Pick<Placed, "key" | "x" | "y"> & { id?: number }): Age {
  if (!c.eras.length || isElsewhere(c.place)) return 0;
  const lot: Lot | undefined = o.id === undefined ? undefined : c.lots.get(o.id);
  if (lot?.keep) return 0;
  let age: Age = 0;
  c.eras.forEach((from, i) => {
    // New buildings are built in the style of the day.
    if (c.day >= from + mix(o.x, o.y, i) * SPREAD || (lot && c.day - lot.age >= from)) age = (i + 1) as Age;
  });
  return age;
}

/** How a thing of Edo looks in a later age, or null when that is the same. */
export function renewedLook(o: Pick<Placed, "key" | "variant" | "x" | "y">, age: Age): { key: SpriteKey; variant: number } | null {
  if (!age || !changes(o.key)) return null;
  const dice = Math.floor(mix(o.x, o.y, 5) * 60);
  const [aged, renewed] = [LOOKS.get(o.key), RENEW.get(o.key)];
  const key: SpriteKey = CRAFTED[o.key] ? CRAFTED[o.key]!(age) : aged ? `ages.${age}.${aged}` : renewed ? (`renew.${age}.${renewed}` as SpriteKey) : LAMPS.includes(o.key) ? `ages.${age}.lamp` : RIDERS.includes(o.key) ? `people.ride${age}` : FOLK[age][dice % FOLK[age].length];
  return { key, variant: (o.variant * 5 + dice) % defOf(key).variants };
}

/** What people call the things that the ages turn into something else. The rest keep their names. */
const CALLED: Partial<Record<Renewed, [string, string, string, string, string]>> = {
  well: ["Hand pump", "Red water pump", "Drinking tap", "Drinking tap", "Water spring"],
  cart: ["Parked car", "Parked car", "Parked car", "Parked car", "Parked car"],
  sake: ["Sake barrels", "Drinks machines", "Drinks machines", "Drinks machines", "Drinks machines"],
  rice: ["Rice crate", "Snack machine", "Snack machine", "Snack machine", "Snack machine"],
  firewood: ["Stacked crates", "Parcels", "Parcels", "Parcels", "Parcels"],
  granary: ["Brick granary", "Grain silos", "Grain silos", "Grain silos", "Grain silos"],
  kiln: ["Coal power station", "Coal power station", "Cooling tower power station", "Cooling tower power station", "Fusion power station"],
  watermill: ["Brick waterworks", "Water treatment works", "Water treatment works", "Water treatment works", "Water treatment works"],
  relay: ["Coach station", "Bus and parcel centre", "Bus and parcel centre", "Bus and parcel centre", "Bus and parcel centre"],
  kago: ["Taxi stand", "Taxi stand", "Taxi stand", "Taxi stand", "Taxi stand"],
  fishery: ["Fish hall", "Fish hall", "Fish hall", "Fish hall", "Fish hall"],
  wasteyard: ["Recycling yard", "Recycling yard", "Recycling yard", "Recycling yard", "Recycling yard"],
  cornerpost: ["Crossing lamp", "Traffic light", "Traffic light", "Traffic light", "Traffic light"],
};
const STREETS: Record<string, [string, string][]> = {
  "ground.flag": [["Cobbled street", "ground.setts"], ["Asphalt road", "ground.asphalt"], ["Asphalt road", "ground.asphalt"], ["Asphalt road", "ground.asphalt"], ["Light street", "ground.glide"]],
  "ground.grand": [["Wide cobbled street", "ground.setts"], ["Avenue", "ground.avenue"], ["Avenue", "ground.avenue"], ["Avenue", "ground.avenue"], ["Avenue of light", "ground.glide"]],
};
/** Name of a thing as it looks now, or null where it keeps its own. */
export function nowCalled(key: SpriteKey, look: SpriteKey): string | null {
  const m = /^renew\.([1-5])\.(\w+)$/.exec(look);
  if (m) return CALLED[m[2] as Renewed]?.[Number(m[1]) - 1] ?? null;
  if (/^(craft|care|job)\./.test(key)) return null;
  return /^(ages\.\d\.|cloud|kingdom)/.test(look) ? defOf(look).label : null;
}
/** What a card builds in this age: its name and its picture, so that nobody gets something else than what they picked. */
export function cardNow(id: string, age: Age): { label?: string; face: string } {
  if (!age) return { face: id };
  const street = STREETS[id]?.[age - 1];
  if (street) return { label: street[0], face: street[1] };
  if (id.startsWith("ground.") || id.startsWith("zone.") || id.startsWith("plan.") || id.startsWith("line.")) return { face: id };
  const look = renewedLook({ key: id as SpriteKey, variant: 0, x: 0, y: 0 }, age);
  if (!look || id.startsWith("people.")) return { face: id };
  const label = nowCalled(id as SpriteKey, look.key);
  return { ...(label ? { label } : {}), face: `${look.key}#${look.variant}` };
}

/** How an object looks in the age of the town, or null when it looks as it always did. */
export function lookOf(c: City, o: Pick<Placed, "key" | "variant" | "x" | "y"> & { id?: number }): { key: SpriteKey; variant: number } | null {
  if (c.place === "deep") {
    const kind = LOOKS.get(o.key);
    const key = kind && inDome(districtOf(c.abyss, mix(o.x, o.y, 11)), kind);
    return key ? { key, variant: (o.variant * 5 + Math.floor(mix(o.x, o.y, 5) * 60)) % defOf(key).variants } : null;
  }
  if (c.place !== "sky") return changes(o.key) ? renewedLook(o, dressAge(c, o)) : null;
  const kind = LOOKS.get(o.key);
  const lamp = o.key === "light.post" || o.key === "light.street";
  if (!kind && !lamp) return null;
  const court = courtOf(c.heaven, mix(o.x, o.y, 11));
  const key: SpriteKey = lamp ? `light.beacon${court}` : inCloud(court, kind!);
  return { key, variant: (o.variant * 5 + Math.floor(mix(o.x, o.y, 5) * 60)) % defOf(key).variants };
}

/** Shops and workshops earn more with steam, and with everything that was found since. */
export const craftOf = (c: City) => 1 + (c.eras.length > 0 ? 0.12 : 0) + c.finds.size * 0.01 + boon(c, "crane") / 100;
export const illOf = (c: City) => (c.eras.length > 1 ? 0.5 : 1) * (1 - boon(c, "phoenix") / 100);
export const roomOf = (c: City) => (isElsewhere(c.place) ? 1 : c.eras.length > 4 ? 1.5 : c.eras.length > 2 ? 1.25 : 1) * (1 + boon(c, "whale") / 100);
export const upkeepOf = (c: City) => (c.eras.length > 3 ? 0.7 : 1) * (1 - boon(c, "turtle") / 100);

export interface EraNeed {
  text: string;
  with: Record<string, string | number>;
  have: number;
  need: number;
  item?: string;
}
export interface EraView {
  now: Age;
  /** Part of the buildings that follow the age already, in percent. */
  changed: number;
  needs: EraNeed[];
  price: number;
  /** Why the next age cannot begin. */
  why: string | null;
  finds: string[];
}

function needsOf(t: Town): EraNeed[] {
  const { city } = t;
  const next = EPOCHS[city.eras.length + 1];
  if (!next) return [];
  const since = city.eras.at(-1);
  return [
    { text: "{n} residents in all towns", with: { n: next.pop }, have: Math.round(t.everyone), need: next.pop },
    { text: "Intelligence {n}", with: { n: next.wits }, have: Math.round(city.life.wits), need: next.wits, item: "building.school" },
    ...next.builds.map(([key, n]) => ({ text: n > 1 ? "{n} times: {what}" : "{what}", with: { n, what: defOf(key).label }, have: t.count(key), need: n, item: key })),
    ...(since === undefined ? [] : [{ text: "{n} months in this age", with: { n: LEAST / DAYS }, have: Math.floor((city.day - since) / DAYS), need: LEAST / DAYS }]),
  ].map((q) => ({ ...q, have: Math.min(q.have, q.need) }));
}

const barredBy = (t: Town, needs: EraNeed[]): string | null => {
  const next = EPOCHS[t.city.eras.length + 1];
  if (!next) return "This is the last age";
  if (isElsewhere(t.city.place)) return "The other worlds have a time of their own";
  if (t.city.sandbox) return null;
  if (needs.some((q) => q.have < q.need)) return "Something is still missing";
  return t.affords(next.price) ? null : "Not enough money";
};

export function eraView(t: Town): EraView {
  const { city } = t;
  const needs = needsOf(t);
  let [all, done] = [0, 0];
  for (const o of t.world.objects)
    if (changes(o.key)) {
      all++;
      if (dressAge(city, o) === city.eras.length) done++;
    }
  return { now: city.eras.length as Age, changed: all ? Math.round((100 * done) / all) : 100, needs, price: EPOCHS[city.eras.length + 1]?.price ?? 0, why: barredBy(t, needs), finds: [...city.finds] };
}

/** Lets the next age begin. Returns why not. */
export function advance(t: Town): string | null {
  const why = barredBy(t, needsOf(t));
  if (why) return why;
  t.pay(EPOCHS[t.city.eras.length + 1].price);
  t.city.eras.push(t.city.day);
  t.stale = true;
  t.news.push({ kind: "good", age: t.city.eras.length, text: "A new age begins: {name}!", with: { name: EPOCHS[t.city.eras.length].name } });
  return null;
}

/** Once a month somebody clever may find something. */
export function ponder(t: Town): void {
  const { city } = t;
  const open = EPOCHS.slice(1, city.eras.length + 1).flatMap((e) => e.finds).filter((f) => !city.finds.has(f.id));
  if (!open.length || t.chance() > 0.12 + city.life.wits / 300) return;
  const f = open[Math.floor(t.chance() * open.length)];
  city.finds.add(f.id);
  t.pay(-400 * city.eras.length);
  t.news.push({ kind: "good", text: "Invented here: {what}. Everyone earns 1% more.", with: { what: f.name } });
}

/** Reads what a save says about it. */
export function unpackEras(eras: unknown, finds: unknown, num: (v: unknown, lo: number, hi: number, whole?: boolean) => number): Pick<City, "eras" | "finds"> {
  const known = new Set(EPOCHS.flatMap((e) => e.finds.map((f) => f.id)));
  return {
    eras: (Array.isArray(eras) ? eras.slice(0, EPOCHS.length - 1) : []).map((d) => num(d, 0, 1e7, true)),
    finds: new Set((Array.isArray(finds) ? finds.slice(0, 100) : []).filter((f): f is string => typeof f === "string" && known.has(f))),
  };
}
