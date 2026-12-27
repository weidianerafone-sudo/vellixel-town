import type { SpriteKey } from "../art/registry";
import { realmOf, type Realm } from "../joy/goods";
import { ageOf } from "./eras";
import type { Happening } from "./state";
import type { Town } from "./town";

/** Great guests with their following: a daimyo in Japan, and the crowned heads of the other worlds. They stay where there are beds enough. */

/** Beds in a plain inn. */
export const BEDS = 40;
/** Days from the messenger to the arrival, and days that they stay. */
export const NOTICE = 30;
export const STAY = 14;

export const LORDS: Record<Realm, { name: string; coming: string; here: string; gone: string; passed: string }> = {
  1: { name: "Daimyo procession", coming: "A daimyo is on the way with {n} people. They need beds in {d} days.", here: "The daimyo has arrived! {n} people stay at the inn.", gone: "The daimyo travels on and leaves {n} mon.", passed: "The daimyo passed by: there were beds for {m} of {n} people. An inn, or a better one, would have kept them." },
  2: { name: "Procession of the elf queen", coming: "The elf queen is on the way with {n} people. They need beds in {d} days.", here: "The elf queen has arrived! {n} people stay at the inn.", gone: "The elf queen travels on and leaves {n} mon.", passed: "The elf queen passed by: there were beds for {m} of {n} people. An inn, or a better one, would have kept them." },
  3: { name: "Procession of the cloud queen", coming: "The cloud queen is on the way with {n} people. They need beds in {d} days.", here: "The cloud queen has arrived! {n} people stay at the inn.", gone: "The cloud queen travels on and leaves {n} mon.", passed: "The cloud queen passed by: there were beds for {m} of {n} people. An inn, or a better one, would have kept them." },
  4: { name: "Procession of the sea king", coming: "The sea king is on the way with {n} people. They need beds in {d} days.", here: "The sea king has arrived! {n} people stay at the inn.", gone: "The sea king travels on and leaves {n} mon.", passed: "The sea king passed by: there were beds for {m} of {n} people. An inn, or a better one, would have kept them." },
};
/** Who walks in the column, the first in front. */
export const COLUMN: Record<Realm, [key: SpriteKey, variants: number][]> = {
  1: [["people.herald1", 2], ["people.herald1", 2], ["people.samurai", 3], ["people.samurai", 3], ["people.palanquin", 2], ["people.guard", 2], ["people.packhorse", 6], ["people.packhorse", 6], ["people.herald1", 2]],
  2: [["people.herald2", 2], ["people.herald2", 2], ["people.elf", 6], ["people.elf", 6], ["people.lord2", 2], ["people.mage", 3], ["people.beast", 3], ["people.packhorse", 6], ["people.herald2", 2]],
  3: [["people.herald3", 2], ["people.herald3", 2], ["people.angel", 3], ["people.starkeeper", 3], ["people.lord3", 2], ["people.angel", 3], ["people.moonrabbit", 3], ["people.cloudsailor", 3], ["people.herald3", 2]],
  4: [["people.herald4", 2], ["people.herald4", 2], ["people.mermaid", 3], ["people.mermaid", 3], ["people.lord4", 2], ["people.mermaid", 3], ["people.packhorse", 6], ["people.herald4", 2]],
};

/** Later ages of Japan have no daimyo. A minister comes by car. */
export const MINISTER = { name: "Visit of a minister", coming: "A minister is on the way with {n} people. They need beds in {d} days.", here: "The minister has arrived! {n} people stay at the hotel.", gone: "The minister travels on and leaves {n} mon.", passed: "The minister drove past: there were beds for {m} of {n} people. An inn, or a better one, would have kept them." };
export const lordOf = (t: Town) => (ageOf(t.city) ? MINISTER : LORDS[realmOf(t.city.place)]);
export const columnOf = (t: Town): [key: SpriteKey, variants: number][] => {
  const age = ageOf(t.city);
  if (!age) return COLUMN[realmOf(t.city.place)];
  const car = [`people.ride${age}`, 4] as [SpriteKey, number];
  return [age === 1 ? ["people.gent", 3] : ["people.clerk", 4], age === 1 ? ["people.gent", 3] : ["people.clerk", 4], car, car, car, ["people.office", 6]];
};

export const innOf = (t: Town): SpriteKey => `craft.${realmOf(t.city.place)}.inn`;
/** People that all open inns can take. */
export const bedsOf = (t: Town): number => Math.floor(t.might(innOf(t)) * BEDS);
/** What travellers pay in a month. More come as the town has more to show, and while great guests stay. */
export const bedPay = (t: Town): number => Math.min(bedsOf(t), t.pop * 0.12 + 6) * 3.2 * (guestsIn(t) ? 1.5 : 1);
/** Beds that a visit asks for in a town of this rank. */
export const wantOf = (t: Town): number => Math.min(140, 30 + Math.max(0, t.city.rank - 2) * 20);
export const giftOf = (t: Town, e: Happening): number => Math.round((250 + (e.need ?? 0) * 14 + t.pop * 0.5) / 10) * 10;
export const guestsIn = (t: Town): boolean => t.city.events.some((e) => e.kind === "lord" && e.stays);

/** A messenger comes first, so that there is time to build. */
export function announce(t: Town, days = NOTICE): string | null {
  const { city } = t;
  const need = wantOf(t);
  city.lord = t.month;
  city.events.push({ kind: "lord", from: city.day, until: city.day + days + STAY, need, lots: [] });
  t.news.push({ kind: "info", text: lordOf(t).coming, with: { n: need, d: days } });
  return null;
}
/** Days until they arrive. */
export const wayOf = (t: Town, e: Happening): number => Math.max(0, e.until - STAY - t.city.day);

const innAt = (t: Town): number => {
  const o = t.world.objects.find((q) => q.key === innOf(t) && !t.city.closed.has(q.id));
  return o ? t.tileOf(o) : -1;
};
/** The end of the road that lies furthest away, where strangers come in. */
export function farEnd(t: Town, from: number): number {
  const { n, world } = t;
  const back = new Set([from]);
  let last = from;
  for (const k of back) {
    last = k;
    if (back.size > 6000) break;
    for (const d of [1, -1, n, -n]) if (t.isRoadAt(k + d) && Math.abs(world.level[k + d] - world.level[k]) <= 1) back.add(k + d);
  }
  return last;
}

/** Every day of a visit. */
export function escort(t: Town, e: Happening): void {
  const { city } = t;
  if (e.handled) return;
  const say = lordOf(t);
  const walk = (home: boolean) => {
    t.fresh();
    const at = innAt(t);
    const door = at >= 0 ? t.doorOf(t.objectOf(t.full[at] - 1)!) : (t.trips[0]?.[0] ?? -1);
    if (door < 0) return;
    const far = farEnd(t, door);
    const other = at >= 0 ? door : farEnd(t, far);
    if (far !== other) t.errands.push({ kind: "lord", from: home ? other : far, to: home ? far : other });
    e.at = at >= 0 ? at : door;
  };
  if (!e.stays) {
    if (wayOf(t, e) > 0) return;
    const [beds, need] = [bedsOf(t), e.need ?? 0];
    walk(false);
    if (beds >= need) {
      e.stays = true;
      t.news.push({ kind: "good", text: say.here, with: { n: need }, at: e.at });
    } else {
      e.handled = true;
      e.until = city.day + 6;
      t.news.push({ kind: "bad", text: say.passed, with: { n: need, m: beds }, at: e.at });
    }
  } else if (e.until <= city.day + 1) {
    e.handled = true;
    e.stays = false;
    walk(true);
    const gift = giftOf(t, e);
    t.pay(-gift);
    city.gate.rep = Math.min(1000, city.gate.rep + 8);
    t.news.push({ kind: "good", text: say.gone, with: { n: gift } });
  }
}
