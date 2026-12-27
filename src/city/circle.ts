import type { SpriteKey } from "../art/registry";
import { GOODS, realmOf, type Realm } from "../joy/goods";
import { gain, joyOf } from "../joy/joy";
import { SERVICES } from "./rules";
import type { City } from "./state";
import type { Town } from "./town";

/** People of note whom a town can take on. Only a few of them work at the same time. */

export type Notable = "builder" | "pedlar" | "monk" | "chief" | "artist";
export interface NotableFacts {
  id: Notable;
  names: Record<Realm, string>;
  face: Record<Realm, SpriteKey>;
  about: string;
  fee: number;
  pay: number;
}
const four = <T,>(a: T, b: T, c: T, d: T): Record<Realm, T> => ({ 1: a, 2: b, 3: c, 4: d });
export const NOTABLES: NotableFacts[] = [
  { id: "builder", names: four("Master carpenter", "Dwarven master builder", "Cloud architect", "Dome builder"), face: four<SpriteKey>("people.carpenter", "people.dwarf", "people.cloudsailor", "people.engineer"), about: "Homes, shops and workshops go up and grow half as fast again", fee: 700, pay: 60 },
  { id: "pedlar", names: four("Travelling merchant", "Goblin trader", "Star merchant", "Bubble merchant"), face: four<SpriteKey>("people.peddler", "people.goblin", "people.moonrabbit", "people.bubbleseller"), about: "Brings a rare find for your collection every month", fee: 600, pay: 45 },
  { id: "monk", names: four("Wandering monk", "Druid", "Wind monk", "Tide priest"), face: four<SpriteKey>("people.monk", "people.druid", "people.windmonk", "people.tidepriest"), about: "Disasters hit only half as many buildings and fields", fee: 800, pay: 55 },
  { id: "chief", names: four("Fire chief", "Rune knight", "Storm knight", "Trench guard"), face: four<SpriteKey>("people.fireman", "people.runeknight", "people.stormknight", "people.trenchguard"), about: "Fire watches reach a third further", fee: 600, pay: 45 },
  { id: "artist", names: four("Ukiyo-e artist", "Alchemist of colours", "Cloud painter", "Pearl painter"), face: four<SpriteKey>("people.dame", "people.alchemist", "people.painter", "people.mapmaker"), about: "Makes a print of your town for the album every month", fee: 500, pay: 40 },
];
export const notableOf = (id: Notable) => NOTABLES.find((q) => q.id === id)!;
/** Rank that opens the door to them. */
export const CIRCLE_RANK = 1;
export const placesOf = (c: City) => (c.sandbox ? NOTABLES.length : c.rank >= 4 ? 3 : 2);
export const active = (c: City, id: Notable) => c.circle.includes(id);
/** What they cost together in a month. */
export const circlePay = (c: City) => c.circle.reduce((s, id) => s + notableOf(id).pay, 0);
/** How far a service reaches with the help of a chief. */
export const lift = (c: City, key: SpriteKey) => (SERVICES[key]?.need === "fire" && active(c, "chief") ? 1.34 : 1);

/** Takes somebody on, or lets them go. Returns why not. */
export function invite(t: Town, id: Notable): string | null {
  const { city } = t;
  const q = notableOf(id);
  if (!q) return "Not here";
  if (active(city, id)) city.circle = city.circle.filter((x) => x !== id);
  else {
    if (!t.allows(CIRCLE_RANK)) return "Still locked";
    if (city.circle.length >= placesOf(city)) return "Say goodbye to somebody first";
    if (!t.affords(q.fee)) return "Not enough money";
    t.pay(q.fee);
    city.circle.push(id);
    t.news.push({ kind: "good", text: "{who} works for your town now.", with: { who: q.names[realmOf(city.place)] } });
  }
  t.stale = true;
  return null;
}

/** What they do at the end of a month. */
export function serve(t: Town): void {
  const { city } = t;
  if (active(city, "pedlar")) {
    const realm = realmOf(city.place);
    const rare = GOODS.filter((g) => g.realm === realm && g.luck > 0);
    const g = rare[Math.floor(t.chance() * rare.length)];
    if (g) {
      gain(joyOf(t.world), g.id);
      t.news.push({ kind: "good", text: "{who} has brought a rare find: {what}.", with: { who: notableOf("pedlar").names[realm], what: g.name } });
    }
  }
  if (active(city, "artist")) t.sitting = true;
}

export const circleView = (t: Town) => ({ realm: realmOf(t.city.place), active: [...t.city.circle], places: placesOf(t.city), open: t.allows(CIRCLE_RANK), pay: circlePay(t.city) });
export type CircleView = ReturnType<typeof circleView>;
export const unpackCircle = (data: unknown): Notable[] => (Array.isArray(data) ? NOTABLES.filter((q) => data.includes(q.id)).map((q) => q.id) : []);
