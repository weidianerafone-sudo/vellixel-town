import type { SpriteKey } from "../art/registry";
import { defOf } from "../art/registry";
import { mix, renewedLook, LAST, type Age } from "../city/eras";
import { DAYS } from "../city/rules";
import { placeOf, type Placed, type World } from "./types";

/** The calendar of an island for free building. Days go by, ages follow each other, and what stands there changes with them. */
export interface Time {
  day: number;
  /** Days on which things grow older. They stand still while the player wants everything to stay as it is. */
  aged: number;
  age: Age;
  /** Value of `aged` when this age began. */
  since: number;
  /** Set when the player chose the age: everything follows within days. */
  leap?: boolean;
  /** Whether houses change with time, and seasons with the months. */
  change: boolean;
  seasons: boolean;
}

/** Days that an age lasts, that a building takes to follow by one age, and until everything has followed a leap. */
export const AGE_DAYS = 2 * DAYS;
const GROW = 40;
const LEAP = 8;

export const newTime = (): Time => ({ day: 0, aged: 0, age: 0, since: 0, change: true, seasons: true });

/** One more day. True when a new age begins with it. */
export function nextDay(t: Time, elsewhere: boolean): boolean {
  t.day++;
  if (!t.change) return false;
  t.aged++;
  if (elsewhere || t.age === LAST || t.aged - t.since < AGE_DAYS) return false;
  t.age++;
  t.since = t.aged;
  t.leap = false;
  return true;
}

/** Goes to an age at once, forwards or back. */
export function leapTo(t: Time, age: Age): void {
  t.age = age;
  t.since = t.aged;
  t.leap = true;
}

/** How far a thing has come. Each has its own pace, so a street changes house by house. */
export function stageOf(t: Time, o: Pick<Placed, "x" | "y" | "born">): number {
  const own = Math.max(0, t.aged - (o.born ?? 0));
  const stage = Math.floor(own / GROW + mix(o.x, o.y, 5) * 0.7);
  return t.leap && t.aged - t.since >= mix(o.x, o.y, 6) * LEAP ? LAST : stage;
}

/** Houses of the magic world and of the clouds, which know no ages. They are done up instead. */
const HOUSE = /^(building|cloud|kingdom)\./;
const FIXED = /^building\.(moongate|rocket|subdock|subpier|dragonpad|dump|graveyard|landing|konstatue|storystone|heroes|worldbell)|bridge|gate$/;

/** How a thing on a free island looks today, or null when it looks as it was placed. */
export function lookNow(w: World, o: Pick<Placed, "key" | "variant" | "x" | "y" | "born">): { key: SpriteKey; variant: number; grade?: number } | null {
  const t = w.time;
  if (!t) return null;
  if (placeOf(w) === "home") return renewedLook(o, Math.min(t.age, stageOf(t, o)) as Age);
  if (!HOUSE.test(o.key) || FIXED.test(o.key)) return null;
  const def = defOf(o.key);
  if (def.size[0] * def.size[1] < 4) return null;
  const stage = Math.min(4, Math.floor(Math.max(0, t.aged - (o.born ?? 0)) / (GROW * 1.5) + mix(o.x, o.y, 5) * 0.7));
  return stage ? { key: o.key, variant: (o.variant + (stage >> 1)) % def.variants, grade: stage } : null;
}

export interface TimeData {
  day: number;
  aged: number;
  age: number;
  since: number;
  leap?: boolean;
  change: boolean;
  seasons: boolean;
  /** Place in the list and day of whatever was not there from the beginning. */
  born: number[];
}

export const packTime = (w: World): TimeData | undefined => w.time && { ...w.time, born: w.objects.flatMap((o, i) => (o.born ? [i, o.born] : [])) };

/** Reads the calendar. Anything odd in it starts it anew: it is never worth losing an island for. */
export function unpackTime(d: unknown, list: Placed[], places: (number | undefined)[]): Time {
  const t = newTime();
  const s = d as Partial<TimeData> | null | undefined;
  const ok = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e7;
  if (!s || typeof s !== "object" || !ok(s.day) || !ok(s.aged) || !ok(s.since) || !ok(s.age) || s.age > LAST) return t;
  Object.assign(t, { day: s.day, aged: s.aged, since: Math.min(s.since, s.aged), age: s.age, leap: s.leap === true, change: s.change !== false, seasons: s.seasons !== false });
  const born = Array.isArray(s.born) ? s.born : [];
  for (let i = 0; i + 1 < born.length; i += 2) {
    const o = list[places[born[i]] ?? -1];
    if (o && ok(born[i + 1])) o.born = Math.min(born[i + 1], t.aged);
  }
  return t;
}
