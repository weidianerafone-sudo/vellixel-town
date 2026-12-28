import { illOf } from "./eras";
import { BEDS, bedPay, bedsOf } from "./procession";
import { cargoName, roomOf, workOf } from "./market";
import { realmOf } from "../joy/goods";
import type { SpriteKey } from "../art/registry";
import { Zone, type Need } from "./rules";
import type { Lot } from "./state";
import type { Town } from "./town";
import { boost, gradeOf } from "./upgrades";

/** Everyday life: rubbish, illness, death and learning. The numbers are small, so that they are felt and never ruin a town. */

/** Something that people carry through the town, for the picture only. */
export interface Errand {
  kind: "trash" | "funeral" | "doctor" | "fire" | "lord" | "trade";
  from: number;
  to: number;
}

export interface Life {
  /** How full each bin is, 0 to 100, by its id. */
  bins: Map<number, number>;
  /** Rubbish in front of a building, 0 to 100, and people who are ill there. Both by the id of the lot. */
  trash: Map<number, number>;
  ill: Map<number, number>;
  /** Rubbish on the dumps, in cartloads. */
  dump: number;
  /** People who wait for their grave, and graves that are taken. */
  dead: number;
  graves: number;
  /** What the town has learnt, 0 to 100. */
  wits: number;
  /** Counted since the beginning. */
  healed: number;
  died: number;
  hauled: number;
  /** What people think of the mayor, how many follow the Black Candle, prices (100 is normal), and envelopes that nobody has found yet. 0 to 100 each but the prices. */
  trust: number;
  cult: number;
  price: number;
  greed: number;
  /** File on the desk of the mayor, the day of the next one, and the day of the vote. */
  file: number;
  due: number;
  vote: number;
}

export const newLife = (): Life => ({ bins: new Map(), trash: new Map(), ill: new Map(), dump: 0, dead: 0, graves: 0, wits: 0, healed: 0, died: 0, hauled: 0, trust: 55, cult: 0, price: 100, greed: 0, file: 0, due: 0, vote: 0 });

/** The same as plain numbers. Buildings are named by their place in the list of the island. */
export interface LifeData {
  bins: number[];
  trash: number[];
  ill: number[];
  sums: number[];
}
const SUMS = ["dump", "dead", "graves", "wits", "healed", "died", "hauled", "trust", "cult", "price", "greed", "file", "due", "vote"] as const;

export function packLife(l: Life, place: Map<number, number>): LifeData {
  const list = (m: Map<number, number>) => [...m].filter(([id, v]) => place.has(id) && v >= 0.5).flatMap(([id, v]) => [place.get(id)!, Math.round(v)]);
  return { bins: list(l.bins), trash: list(l.trash), ill: list(l.ill), sums: SUMS.map((q) => Math.round(l[q] * 10) / 10) };
}

export function unpackLife(d: LifeData | undefined, places: (number | undefined)[], num: (v: unknown, lo: number, hi: number, whole?: boolean) => number): Life {
  const l = newLife();
  if (!d) return l;
  for (const q of ["bins", "trash", "ill"] as const) {
    const list = Array.isArray(d[q]) ? d[q] : [];
    for (let i = 0; i + 1 < list.length; i += 2) {
      const id = places[num(list[i], 0, places.length - 1, true)];
      if (id !== undefined) l[q].set(id, num(list[i + 1], 0, 200));
    }
  }
  SUMS.forEach((q, i) => (l[q] = num(d.sums?.[i] ?? l[q], 0, /^(wits|trust|cult|greed|file)$/.test(q) ? 100 : q === "price" ? 200 : 1e7)));
  return l;
}

/** Tiles from a bin to the houses that use it. */
export const BIN_REACH = 7;
/** Cartloads that a dump holds, and graves in a graveyard. */
export const DUMP_ROOM = 220;
export const GRAVES = 60;

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Where bins, dumps and graveyards stand. Worked out once for each look at the island. */
interface Sites {
  at: number;
  bins: [id: number, k: number][];
  dumps: number[];
  graves: number[];
  yards: number[];
  doctors: number[];
  /** The bin of each lot, or nothing. */
  binOf: Map<number, number>;
}
const known = new WeakMap<Town, Sites>();
export function sites(t: Town): Sites {
  t.fresh();
  const was = known.get(t);
  if (was?.at === t.looked) return was;
  const s: Sites = { at: t.looked, bins: [], dumps: [], graves: [], yards: [], doctors: [], binOf: new Map() };
  for (const o of t.world.objects) {
    if (t.city.closed.has(o.id)) continue;
    const k = o.key;
    if (k === "decor.trashbin") s.bins.push([o.id, t.tileOf(o)]);
    else if (k === "building.dump") s.dumps.push(o.id);
    else if (k === "building.graveyard") s.graves.push(o.id);
    else if (k === "building.wasteyard") s.yards.push(o.id);
    else if (k === "building.clinic" || k === "building.hospital") s.doctors.push(o.id);
  }
  if (s.bins.length)
    for (const l of t.city.lots.values()) {
      const o = t.objects.get(l.id);
      if (!o) continue;
      const k = t.tileOf(o);
      let [best, far] = [-1, BIN_REACH + 0.5];
      for (const [id, b] of s.bins) {
        const d = Math.hypot((k % t.n) - (b % t.n), Math.floor(k / t.n) - Math.floor(b / t.n));
        if (d < far) [best, far] = [id, d];
      }
      if (best >= 0) s.binOf.set(l.id, best);
    }
  known.set(t, s);
  return s;
}

const graveMost = (t: Town) => t.might("building.graveyard") * GRAVES;
const dumpMost = (t: Town) => t.might("building.dump") * DUMP_ROOM;
export const graveRoom = (t: Town) => graveMost(t) - t.city.life.graves;
export const dumpRoom = (t: Town) => dumpMost(t) - t.city.life.dump;

/** How far something is filled, as one of the four designs of its picture. */
export function fillOf(t: Town, key: SpriteKey, id: number): number {
  const { life } = t.city;
  if (key === "decor.trashbin") {
    const v = life.bins.get(id) ?? 0;
    return v < 12 ? 0 : v < 55 ? 1 : v < 99 ? 2 : 3;
  }
  const part = key === "building.dump" ? life.dump / Math.max(1, dumpMost(t)) : life.graves / Math.max(1, graveMost(t));
  return key === "building.dump" ? clamp(Math.floor(part * 4), 0, 3) : life.graves < 1 ? 0 : clamp(1 + Math.floor(part * 3), 1, 3);
}

/** What rubbish, illness and waiting graves take from the mood of a home. */
export function gloom(t: Town, l: Lot): number {
  const { life } = t.city;
  const trash = life.trash.get(l.id) ?? 0;
  const ill = life.ill.get(l.id) ?? 0;
  return Math.min(9, Math.max(0, trash - 35) * 0.14) + Math.min(9, l.pop > 0.5 ? (ill / l.pop) * 30 : 0) + Math.min(7, Math.max(0, life.dead - 2) * 0.7);
}

function errand(t: Town, e: Errand): void {
  if (t.errands.length < 8) t.errands.push(e);
}

const tileOf = (t: Town, id: number) => t.tileOfId(id) ?? -1;
const any = <T,>(t: Town, list: T[]): T => list[Math.floor(t.chance() * list.length)];

/** One day of it. */
export function live(t: Town): void {
  const { city } = t;
  const { life } = city;
  const s = sites(t);
  for (const q of ["trash", "ill"] as const) for (const id of life[q].keys()) if (!city.lots.has(id)) life[q].delete(id);
  for (const id of life.bins.keys()) if (!t.objects.has(id)) life.bins.delete(id);
  // A hamlet has no such worries yet.
  if (city.rank < 1 && !s.bins.length && city.place === "home") return learn(t);
  const winter = t.monthOfYear < 2 || t.monthOfYear > 10;
  const plague = t.hasEvent("sick");
  const shut = city.events.some((e) => e.kind === "sick" && e.shut);
  if (plague) infect(t, shut);
  const homes: Lot[] = [];
  for (const l of city.lots.values()) {
    const o = t.objects.get(l.id);
    if (!o || l.pop < 0.5) continue;
    const at = t.tileOf(o);
    rubbish(t, l, at, s);
    if (l.zone !== Zone.Home) continue;
    homes.push(l);
    let ill = life.ill.get(l.id) ?? 0;
    const doctor = t.cover.health[at] > 0;
    // A better doctor heals faster.
    const care = 1 + Math.max(0, t.cover.health[at] - 1) * 0.35;
    const risk = 0.0007 * l.pop * (1 + (life.trash.get(l.id) ?? 0) / 45 + (t.cover.water[at] ? 0 : 0.8) + (life.dead > 4 ? 0.8 : 0)) * (doctor ? 0.7 : 1) * (winter ? 1.5 : 1) * (plague ? (shut ? 1.5 : 6) : 1) * illOf(city);
    if (t.chance() < risk && ill < l.pop * 0.4) {
      ill++;
      if (doctor && s.doctors.length && t.chance() < 0.5) errand(t, { kind: "doctor", from: tileOf(t, nearest(t, s.doctors, at)), to: at });
    }
    if (ill > 0) {
      if (t.chance() < Math.min(0.9, ill * (doctor ? (0.16 + life.wits / 1000) * care : 0.05))) {
        ill--;
        life.healed++;
      } else if (t.chance() < ill * (doctor ? 0.0015 / care : 0.007)) {
        ill--;
        farewell(t, l, at);
      }
    }
    // Some grow old and die in their bed.
    if (l.pop > 1 && t.chance() < l.pop * 0.00009) farewell(t, l, at);
    if (ill > 0) life.ill.set(l.id, ill);
    else life.ill.delete(l.id);
  }
  for (const l of city.lots.values())
    if (l.burn === 2) {
      const at = tileOf(t, l.id);
      const guards = t.world.objects.filter((o) => (o.key === "building.bell" || o.key === "building.firetower") && !city.closed.has(o.id)).map((o) => o.id);
      if (guards.length) errand(t, { kind: "fire", from: tileOf(t, nearest(t, guards, at)), to: at });
    }
  haul(t, s);
  bury(t, s);
  if (city.day % 7 === 0) {
    life.graves = Math.max(0, life.graves * 0.985);
    life.dump = Math.max(0, life.dump * 0.93);
    if (life.dead >= 3 && graveRoom(t) < 1) t.news.push({ kind: "bad", text: "{n} people wait for their last rest. Build a graveyard.", with: { n: life.dead } });
    else if (s.bins.length && !s.dumps.length && !s.yards.length) t.news.push({ kind: "bad", text: "The bins are full and nobody empties them. Build a dump." });
    else if (s.dumps.length && dumpRoom(t) < 5) t.news.push({ kind: "bad", text: "The dump is full. Build another one." });
  }
  learn(t);
}

const nearest = (t: Town, list: number[], at: number) =>
  list.reduce((best, id) => {
    const d = (q: number) => Math.hypot((tileOf(t, q) % t.n) - (at % t.n), Math.floor(tileOf(t, q) / t.n) - Math.floor(at / t.n));
    return d(id) < d(best) ? id : best;
  }, list[0]);

/** An illness goes from door to door, and much less so while people stay at home. */
function infect(t: Town, shut: boolean): void {
  const { life, lots } = t.city;
  const near = (a: number, b: number) => Math.abs((a % t.n) - (b % t.n)) < 6 && Math.abs(Math.floor(a / t.n) - Math.floor(b / t.n)) < 6;
  for (const id of [...life.ill.keys()].slice(0, 8)) {
    if (t.chance() > (shut ? 0.04 : 0.22)) continue;
    const at = tileOf(t, id);
    const next = [...lots.values()].filter((l) => l.zone === Zone.Home && l.pop >= 1 && !life.ill.has(l.id) && !t.cover.health[tileOf(t, l.id)] && near(at, tileOf(t, l.id)));
    if (next.length) life.ill.set(any(t, next).id, 1);
  }
}

function rubbish(t: Town, l: Lot, at: number, s: Sites): void {
  const { life } = t.city;
  const made = (0.05 + l.pop * 0.011) * (l.zone === Zone.Shop ? 1.5 : l.zone === Zone.Farm ? 0.3 : 1);
  const heap = life.trash.get(l.id) ?? 0;
  const bin = s.binOf.get(l.id);
  let now = heap;
  if (bin !== undefined && (life.bins.get(bin) ?? 0) < 100) {
    life.bins.set(bin, Math.min(100, (life.bins.get(bin) ?? 0) + made * 1.6));
    now -= 1.5;
  } else now += made;
  // Sweepers of a waste yard keep the streets clean, also without bins.
  if (t.cover.clean[at]) now -= 0.9 + l.pop * 0.012;
  now = clamp(now, 0, 100);
  if (now > 0) life.trash.set(l.id, now);
  else life.trash.delete(l.id);
}

/** Carts empty the fullest bins and the worst heaps, as long as there is room on a dump. */
function haul(t: Town, s: Sites): void {
  const { life } = t.city;
  if (t.city.day % 2 || !(s.dumps.length + s.yards.length)) return;
  const teams = Math.round(t.might("building.wasteyard") + t.might("building.dump") * 3);
  const full = [...life.bins].filter(([, v]) => v >= 60).sort((a, b) => b[1] - a[1]);
  const heaps = [...life.trash].filter(([, v]) => v >= 40).sort((a, b) => b[1] - a[1]);
  for (let q = 0; q < teams; q++) {
    const bin = full.shift();
    const at = bin ?? (s.dumps.length ? heaps.shift() : undefined);
    if (!at) return;
    if (s.dumps.length && dumpRoom(t) < 1) return;
    (bin ? life.bins : life.trash).set(at[0], 0);
    if (s.dumps.length) life.dump += at[1] / 50;
    life.hauled++;
    const from = tileOf(t, at[0]);
    errand(t, { kind: "trash", from, to: tileOf(t, nearest(t, s.dumps.length ? s.dumps : s.yards, from)) });
  }
}

const GONE = ["Grandma {name} fell asleep for good. The whole street says goodbye.", "Old {name} has died after a long life.", "{name} is no longer with us. The family thanks the town for its kindness."];
export const NAMES = ["Sato", "Hana", "Kenji", "Yuki", "Taro", "Aiko", "Haru", "Mio", "Ren", "Emi", "Goro", "Nana", "Jiro", "Sakura", "Kazu", "Michi", "Riku", "Tomo", "Umeko", "Daichi"];
export const MAGIC_NAMES = ["Elandra", "Borin", "Fenn", "Mirel", "Thordak", "Lyssa", "Orrin", "Quill", "Sylwen", "Dagna", "Pip", "Zephyr"];
export const FAREWELLS = GONE;

export function farewell(t: Town, l: Lot, at: number): void {
  const { life } = t.city;
  l.pop = Math.max(0.5, l.pop - 1);
  life.dead++;
  life.died++;
  t.farewells.push(at);
  if (t.farewells.length > 12) t.farewells.shift();
  // The first ones are told by name. In a large town that would be all that people hear.
  if (life.died < 4 || t.chance() < 8 / Math.max(8, t.pop / 8)) t.news.push({ kind: "info", text: any(t, GONE), with: { name: any(t, t.city.place === "home" ? NAMES : [...NAMES, ...MAGIC_NAMES]) }, at });
}

function bury(t: Town, s: Sites): void {
  const { life } = t.city;
  if (!life.dead || !s.graves.length || graveRoom(t) < 1) return;
  const halls = Math.round(t.might("building.funeral"));
  if (!halls && t.city.day % 2) return;
  for (let q = 0; q < 1 + halls * 2 && life.dead >= 1 && graveRoom(t) >= 1; q++) {
    life.dead--;
    life.graves++;
    const from = t.farewells.shift() ?? -1;
    if (from >= 0) errand(t, { kind: "funeral", from, to: tileOf(t, nearest(t, s.graves, from)) });
  }
}

/** Schools make a town clever over the years. */
function learn(t: Town): void {
  const { life } = t.city;
  if (t.city.day % 5) return;
  const goal = clamp(taught(t) * 78 + Math.min(14, t.might("building.academy") * 7) + better(t, "learn") * 4 + (t.rules("books") ? 8 : 0), 0, 100);
  life.wits = clamp(life.wits + clamp(goal - life.wits, -0.4, 0.7), 0, 100);
}

/** How much better than plain a service is where people live, on average. */
function better(t: Town, need: Need): number {
  let [all, more] = [0, 0];
  for (const l of t.city.lots.values()) {
    if (l.zone !== Zone.Home || !t.objects.has(l.id)) continue;
    all += l.pop;
    more += l.pop * Math.max(0, t.cover[need][t.tileOf(t.objects.get(l.id)!)] - 1);
  }
  return all ? more / all : 0;
}

/** Part of the residents with a school nearby. */
export const taught = (t: Town) => share(t, "learn");
export function share(t: Town, need: Need): number {
  let [all, has] = [0, 0];
  for (const l of t.city.lots.values()) {
    if (l.zone !== Zone.Home || !t.objects.has(l.id)) continue;
    all += l.pop;
    if (t.cover[need][t.tileOf(t.objects.get(l.id)!)]) has += l.pop;
  }
  return all ? has / all : 0;
}

/** Clever people earn more in shops and workshops. */
export const skill = (t: Town) => 1 + t.city.life.wits * 0.0022;

export interface LifeView {
  /** Days since the beginning. */
  day: number;
  wits: number;
  health: number;
  safety: number;
  clean: number;
  ill: number;
  dead: number;
  graves: [taken: number, room: number];
  bins: [full: number, all: number];
  dump: [used: number, room: number];
  healed: number;
  died: number;
  hauled: number;
  /** What somebody at work earns in a month, on average. */
  pay: number;
}

/** What one worker earns in a month. */
export const wage = (t: Town, l: Lot) => Math.round(t.tiers[l.zone][l.tier - 1].tax * 14 * (l.zone === Zone.Home ? 1 : skill(t)));

export function lifeView(t: Town): LifeView {
  const { life, lots } = t.city;
  const s = sites(t);
  let [ill, trash, places, pay, hands] = [0, 0, 0, 0, 0];
  for (const v of life.ill.values()) ill += v;
  for (const v of life.trash.values()) trash += v;
  for (const l of lots.values()) {
    places++;
    if (l.zone === Zone.Home) continue;
    pay += wage(t, l) * l.pop;
    hands += l.pop;
  }
  const full = [...life.bins.values()].filter((v) => v >= 99).length;
  return {
    day: t.city.day, wits: Math.round(life.wits), ill: Math.round(ill), dead: Math.round(life.dead),
    health: Math.round(clamp(55 + share(t, "health") * 45 - (t.pop ? (ill / t.pop) * 500 : 0) - Math.min(20, life.dead * 2), 0, 100)),
    safety: Math.round((share(t, "fire") * 0.55 + share(t, "safety") * 0.45) * 100),
    clean: Math.round(clamp(100 - trash / Math.max(1, places) - (s.bins.length ? (full / s.bins.length) * 30 : 0), 0, 100)),
    graves: [Math.round(life.graves), graveMost(t)], bins: [full, s.bins.length], dump: [Math.round(life.dump), dumpMost(t)],
    healed: Math.round(life.healed), died: Math.round(life.died), hauled: Math.round(life.hauled), pay: hands ? Math.round(pay / hands) : 0,
  };
}

/** How the people in a home, shop or workshop are doing. */
export function stateOf(t: Town, id: number): { text: string; with?: Record<string, string | number>; bad?: boolean }[] {
  const l = t.city.lots.get(id);
  if (!l) return [];
  const { life } = t.city;
  const out: ReturnType<typeof stateOf> = [];
  if (l.zone === Zone.Home) {
    const ill = Math.round(life.ill.get(id) ?? 0);
    if (ill) out.push({ text: "{n} people are ill at home", with: { n: ill }, bad: true });
    out.push({ text: "Work for {p}% of those who seek it", with: { p: Math.round(t.jobOf(id) * 100) } });
  } else if (l.pop >= 0.5) out.push({ text: "Each worker earns {n} mon a week. The town gets {t} mon of tax from here.", with: { n: wage(t, l), t: Math.round(l.pop * t.tiers[l.zone][l.tier - 1].tax * (l.zone === Zone.Shop ? t.city.shopTax : l.zone === Zone.Farm ? t.city.rates.Farms : t.city.workTax) / 10) } });
  const trash = Math.round(life.trash.get(id) ?? 0);
  if (trash > 5) out.push({ text: "Rubbish at the door: {p}%", with: { p: trash }, bad: trash > 45 });
  return out;
}

/** What a service does right now, in one or two lines. */
/** Why a workshop stands still, as a sentence for its card. */
export const WHY_STILL: Record<string, string> = {
  Shut: "It is shut.", "The store is full": "It stands still: the store is full. Sell something first.", "Needs more farms": "It stands still: a loom needs farms with people at work.",
  "Needs a fishing hut": "It stands still: no fishing hut in this town.", "Waits for rice that is left over": "It stands still: the town needs all of its rice.",
};

export function duty(t: Town, id: number): { text: string; with?: Record<string, string | number>; bad?: boolean }[] {
  const o = t.objects.get(id);
  if (!o) return [];
  const { life } = t.city;
  const at = t.tileOf(o);
  const range = t.reach(o);
  const more = boost(gradeOf(t.city, id));
  let [pop, ill, burn, trash, count] = [0, 0, 0, 0, 0];
  if (range)
    for (const l of t.city.lots.values()) {
      const q = t.objects.get(l.id);
      if (!q) continue;
      const k = t.tileOf(q);
      if (Math.hypot((k % t.n) - (at % t.n), Math.floor(k / t.n) - Math.floor(at / t.n)) > range + 0.5) continue;
      count++;
      if (l.zone === Zone.Home) pop += l.pop;
      ill += life.ill.get(l.id) ?? 0;
      burn += l.burn ? 1 : 0;
      trash += life.trash.get(l.id) ?? 0;
    }
  const n = Math.round(pop);
  switch (o.key) {
    case "building.school":
    case "building.academy":
      return [{ text: "{n} pupils learn here. The town's intelligence is {w} of 100.", with: { n: Math.round(pop * 0.22), w: Math.round(life.wits) } }, { text: "Clever people earn more: shops and workshops bring in {p}% more now.", with: { p: Math.round((skill(t) - 1) * 100) } }];
    case "building.clinic":
    case "building.hospital":
      return [{ text: "{n} people live in reach, {i} of them are ill. Healed in this town so far: {h}.", with: { n, i: Math.round(ill), h: Math.round(life.healed) } }];
    case "building.bell":
    case "building.firetower":
      return burn ? [{ text: "The firemen are out: {n} buildings are burning!", with: { n: burn } }] : [{ text: "The firemen watch over {n} buildings.", with: { n: count } }];
    case "building.watchhouse":
    case "building.magistrate":
      return [{ text: "The guards keep {n} people safe from thieves.", with: { n } }];
    case "building.wasteyard":
    case "building.bathhouse":
      return [{ text: "Keeps {n} buildings clean. Rubbish in front of them: {p}%.", with: { n: count, p: count ? Math.round(trash / count) : 0 } }];
    case "building.dump":
      return [{ text: "{n} of {m} cartloads lie here. Three teams empty the fullest bins.", with: { n: Math.round((life.dump * more) / Math.max(1, t.might("building.dump"))), m: DUMP_ROOM * more } }];
    case "building.graveyard":
      return [{ text: "{n} of {m} graves are taken. {d} people still wait.", with: { n: Math.round((life.graves * more) / Math.max(1, t.might("building.graveyard"))), m: GRAVES * more, d: Math.round(life.dead) } }];
    case "building.funeral":
      return [{ text: "Leads two more families a day to the graveyard. {n} people have died in this town so far.", with: { n: Math.round(life.died) } }];
    case "decor.trashbin":
      return [{ text: "The bin is {n}% full.", with: { n: Math.round(life.bins.get(id) ?? 0) } }];
    case "craft.1.inn":
    case "craft.2.inn":
    case "craft.3.inn":
    case "craft.4.inn":
      return [{ text: "Beds in this inn: {n}. All open inns together: {m}.", with: { n: Math.round(BEDS * more), m: bedsOf(t) } }, { text: "Travellers bring {n} mon a week to the inns.", with: { n: Math.round(bedPay(t)) } }];
    default: {
      const w = workOf(t, o);
      if (w) return [w.why ? { text: w.why === "Needs {what}" ? "It stands still: no {what} in store." : WHY_STILL[w.why], with: w.lacks && { what: cargoName(w.lacks, realmOf(t.city.place)) }, bad: true } : { text: "Makes {n} {what} a week.", with: { n: Math.round(w.makes), what: cargoName(w.cargo, realmOf(t.city.place)) } }, { text: "In store: {n} of {m}.", with: { n: Math.floor(t.city.market.stock[w.cargo]), m: roomOf(t) } }];
      return range && pop ? [{ text: "{n} people live in reach.", with: { n } }] : [];
    }
  }
}
