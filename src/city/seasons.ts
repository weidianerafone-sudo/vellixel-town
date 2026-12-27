import type { Season } from "../art/palette";
import { Mat } from "../world/types";
import { isElsewhere, type Land } from "./realm";
import type { Town } from "./town";

/** The four seasons and what they do to a town. The other worlds have none. */

const SEASON: Season[] = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
/** Winter lasts for eight months in the Snow Country, and never comes to the magic world. */
export const seasonOf = (place: Land, month: number): Season => (isElsewhere(place) ? "spring" : place === "snow" ? (month < 5 || month > 8 ? "winter" : month < 6 ? "spring" : month < 8 ? "summer" : "autumn") : SEASON[month]);

type Year = "spring" | "summer" | "autumn" | "winter";
export interface SeasonFacts {
  id: Year;
  name: string;
  /** What it is called in a farmer's calendar. */
  work: string;
  look: string;
  effects: string[];
  /** Said when it begins. */
  news: string;
}
export const SEASON_FACTS: SeasonFacts[] = [
  { id: "spring", name: "Spring", work: "Planting time", look: "Cherry blossoms", effects: ["New paddies cost half", "Farmers plant rice by hand"], news: "Spring! It is planting time: new paddies cost half." },
  { id: "summer", name: "Summer", work: "Thirsty months", look: "Fireworks and cicadas", effects: ["Homes without water are much unhappier", "Paddies far from water or a well give 30% less"], news: "Summer! Everybody needs more water. Paddies far from water or a well give less." },
  { id: "autumn", name: "Autumn", work: "Harvest and taxes", look: "Red maple leaves", effects: ["Paddies and farms give 35% more food", "Farm tax +50%, home tax +10%"], news: "Autumn! The harvest comes in, and with it the taxes." },
  { id: "winter", name: "Winter", work: "Living off the store", look: "Snow on the roofs", effects: ["People eat 20% more", "Rice in the store has to last until spring"], news: "Winter! Snow lies on the roofs, and the rice runs out faster." },
];

/** Tiles from open water within which a paddy stays wet in summer. */
export const WET_REACH = 5;
export const DROUGHT = 0.7;
const PLENTY = 1.35;

/** The season here, or null where time knows none. */
export const now = (t: Town): Year | null => (isElsewhere(t.city.place) ? null : (seasonOf(t.city.place, t.monthOfYear) as Year));

/** Part of the usual food that the paddies give now, and the farms. */
export const fieldsNow = (t: Town): number => {
  const s = now(t);
  return s === "autumn" ? PLENTY : s === "summer" && t.paddies ? 1 - (1 - DROUGHT) * (t.dryPaddies / t.paddies) : 1;
};
export const farmsNow = (t: Town): number => (now(t) === "autumn" ? PLENTY : 1);
/** How much more people eat. In the Snow Country they are used to the cold. */
export const appetite = (t: Town): number => (now(t) !== "winter" ? 1 : t.city.place === "snow" ? 1.05 : 1.2);
export const homeTax = (t: Town): number => (now(t) === "autumn" ? 1.1 : 1);
export const farmTax = (t: Town): number => (now(t) === "autumn" ? 1.5 : 1);
/** What a home without water loses on top. */
export const thirst = (t: Town): number => (now(t) === "summer" ? 6 : 0);
/** Seedlings are cheap in spring. */
export const priceNow = (t: Town, id: string, price: number): number => (id === "ground.paddy" && now(t) === "spring" ? price / 2 : price);

/** Tiles close to a stream, a pond or the sea. */
export function dampness(t: Town, wet: (m: Mat) => boolean): Uint8Array {
  const { mat } = t.world;
  const { n } = t;
  // How far each tile is from water, spread out step by step.
  const near = new Uint8Array(mat.length);
  let edge: number[] = [];
  for (let k = 0; k < mat.length; k++) if (wet(mat[k])) near[k] = 1;
  for (let k = 0; k < mat.length; k++) if (near[k]) edge.push(k);
  for (let q = 0; q < WET_REACH; q++) {
    const next: number[] = [];
    for (const k of edge) for (const d of [1, -1, n, -n]) if (near[k + d] === 0) (near[k + d] = 1), next.push(k + d);
    edge = next;
  }
  return near;
}

/** Counts the paddies that dry out in summer. Water means a well, or damp ground. */
export function dryOnes(t: Town, paddies: number[], near: Uint8Array): number {
  return paddies.reduce((c, k) => c + (near[k] || t.cover.water[k] ? 0 : 1), 0);
}

/** Tells about the season once, on its first day. */
export function turn(t: Town, before: Year | null): void {
  const s = now(t);
  if (!s || s === before) return;
  t.news.push({ kind: "info", text: SEASON_FACTS.find((q) => q.id === s)!.news });
}
