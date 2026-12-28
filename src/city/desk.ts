import type { Aid } from "../art/sprites/alarm";
import type { SpriteKey } from "../art/registry";
import { gossip } from "./civic";
import { ageOf } from "./eras";
import { farewell } from "./life";
import { SERVICES, Zone, type Need } from "./rules";
import type { EventKind } from "./state";
import type { Town } from "./town";

/** The emergency desk: what goes wrong right now, the seconds that are left, and whoever drives there. It only runs while somebody plays, never in the books of the town. */

export type Sort = "fire" | "ill" | "thief" | "crash" | "rubble" | "pipe" | "dark" | "hole" | "storm" | "water" | "rite";

export interface Alarm {
  id: number;
  sort: Sort;
  at: number;
  lot?: number;
  /** Real seconds until it is too late, and how many there were. */
  left: number;
  of: number;
  /** Nobody was called, help is on its way, or help is there. */
  state: "open" | "coming" | "work";
  work: number;
  /** The nearest building of those who help, where the sign for the mayor hangs. */
  home?: number;
  /** A fire jumps over only once. */
  spread?: boolean;
}

/** Somebody with a siren. `gone` counts tiles along the way. */
export interface Car {
  id: number;
  aid: Aid;
  way: number[];
  gone: number;
  pace: number;
  /** The alarm it drives to, until it goes home. */
  alarm: number | null;
  /** Comes from the town next door. */
  guest: boolean;
  foot: boolean;
}

interface Job {
  /** Who comes. Nobody drives to a warning. */
  aid?: Aid;
  secs: number;
  work: number;
  name: string;
  call: string;
  /** What somebody there shouts. */
  cries: string[];
  lost: string;
  saved: string;
  /** Picture in the bubble. */
  sign: number;
}

export const JOBS: Record<Sort, Job> = {
  fire: { aid: "fire", secs: 45, work: 5, name: "Fire!", call: "Call the fire brigade", sign: 1, cries: ["Fire! Somebody help!", "My house! Call the fire brigade!", "It spreads so fast!", "The children are out, but the house..."], lost: "Nobody came in time. The building has burnt down.", saved: "The fire is out. The building still stands." },
  ill: { aid: "medic", secs: 40, work: 3, name: "Somebody collapsed!", call: "Call the ambulance", sign: 5, cries: ["Ouch, it hurts so much...", "He does not wake up! Help!", "I cannot breathe...", "She has a terrible fever. Quick!"], lost: "The ambulance came too late. Somebody has died.", saved: "The patient was taken to the doctor and will live." },
  thief: { aid: "guard", secs: 32, work: 3, name: "Thieves!", call: "Call the police", sign: 16, cries: ["Stop, thief!", "They took everything in the till!", "He runs that way! The one with the sack!"], lost: "The thieves got away with {n} mon.", saved: "The thieves are caught, and everything is back." },
  crash: { aid: "medic", secs: 42, work: 4, name: "Accident on the road!", call: "Call the ambulance", sign: 21, cries: ["Two carts have crashed!", "Do not film, help!", "Somebody is trapped in there!"], lost: "Nobody came to the accident. Somebody has died.", saved: "The hurt are cared for, and the road is free again." },
  rubble: { aid: "fire", secs: 60, work: 6, name: "People under the rubble!", call: "Send the rescue team", sign: 21, cries: ["I hear somebody under the stones!", "We are down here!", "Knock three times if you hear us!"], lost: "The rescue came too late for those under the rubble.", saved: "Everybody was pulled out of the rubble alive." },
  pipe: { aid: "crew", secs: 60, work: 5, name: "A water main has burst!", call: "Send the plumbers", sign: 0, cries: ["The whole street is a pool!", "No water in the tap, but plenty in my living room.", "I was all soaped up!"], lost: "The water ran into {n} buildings before somebody closed the main.", saved: "The main is mended, and the taps run again." },
  dark: { aid: "crew", secs: 75, work: 6, name: "The power is out!", call: "Send the electricians", sign: 21, cries: ["Lights out again?", "My rice cooker!", "I had not saved my homework!", "The bill is always on time. The power is not."], lost: "The dark lasted so long that shops lost {n} mon.", saved: "The lights are on again." },
  hole: { aid: "crew", secs: 80, work: 4, name: "A hole in the road!", call: "Send the road crew", sign: 9, cries: ["I nearly fell in!", "We planted a banana tree in it. Now it is a park.", "Is this a road or a fish pond?"], lost: "Somebody drove into the hole.", saved: "The hole is closed. It took one phone call, not three years." },
  storm: { secs: 26, work: 1, name: "A typhoon is coming!", call: "Sound the warning", sign: 21, cries: ["Look at that sky...", "Bring the washing in!", "Is it safe to stay here?"], lost: "Nobody was warned, and the typhoon hit with full force.", saved: "Everybody was warned in time, and far less broke." },
  water: { secs: 26, work: 1, name: "The water is rising!", call: "Bring sandbags", sign: 0, cries: ["The river is at my door!", "Carry the rice upstairs!", "It never came this high before!"], lost: "Nobody brought sandbags, and the water came in.", saved: "Sandbags kept most of the water out." },
  rite: { aid: "guard", secs: 55, work: 5, name: "The Black Candle gathers!", call: "Call the police", sign: 16, cries: ["The candle sees you...", "Give up your purse and be free.", "Tonight the light goes out.", "Join us. There are snacks."], lost: "The Black Candle held its rite. {n} mon are gone, and families have fled.", saved: "The rite was broken up. The leader sold the candles at three times the price." },
};

export interface Desk {
  on: boolean;
  alarms: Alarm[];
  cars: Car[];
  /** Seconds until something small happens by itself, and until the next patient of a plague. */
  rest: number;
  sick: number;
  /** And until somebody writes in the group. */
  talk: number;
  id: number;
}
export const newDesk = (): Desk => ({ on: false, alarms: [], cars: [], rest: 150, sick: 6, talk: 8, id: 1 });

const NEED: Record<Aid, string[]> = { fire: ["fire"], medic: ["health"], guard: ["safety"], crew: ["power", "clean"] };
/** Tiles a second: on foot, and with an engine. */
const PACE = [3.2, 4.4, 5.2, 5.8, 6.2, 6.8];
const OUTSIDE = 44;

/** Money that hurts a town of this size a little. */
export const coin = (t: Town, part: number) => Math.round((part * (60 + t.pop * 0.9)) / 10) * 10;
/** Part of the people who live out of reach of a service, 0 to 1. */
export function bare(t: Town, need: Need): number {
  let [all, out] = [0, 0];
  for (const l of t.city.lots.values()) {
    if (l.zone !== Zone.Home || l.pop < 0.5) continue;
    const o = t.objects.get(l.id);
    if (!o) continue;
    all += l.pop;
    if (!t.cover[need][t.tileOf(o)]) out += l.pop;
  }
  return all ? out / all : 0;
}
/** What people think of whoever runs the town. */
export const trust = (t: Town, by: number) => void (t.city.life.trust = Math.max(0, Math.min(100, t.city.life.trust + by)));

/** What the town next door asks for its engine. Your own costs nothing. */
export const guestPrice = (t: Town) => 40 * (1 + t.city.rank);

const roadNear = (t: Town, at: number, reach = 9): number => {
  const { n } = t;
  let [best, far] = [-1, reach + 0.5];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
    const k = at + x + y * n;
    const d = Math.hypot(x, y);
    if (d < far && k >= 0 && k < n * n && Math.abs((k % n) - (at % n)) <= reach && t.isRoadAt(k)) [best, far] = [k, d];
  }
  return best;
};

/** From the nearest house of helpers, or else from the edge of town. */
export function wayFor(t: Town, at: number, aid: Aid, lot?: number): { way: number[]; guest: boolean; foot: boolean } {
  const { n, world } = t;
  const o = lot === undefined ? undefined : t.objects.get(lot);
  const door = o ? t.doorOf(o) : -1;
  const goal = door >= 0 ? door : roadNear(t, at);
  if (goal < 0) {
    // No road goes there: they run across the fields.
    const back = Math.floor(at / n) > 14 ? -n : n;
    return { way: Array.from({ length: 12 }, (_, i) => at + back * (11 - i)), guest: true, foot: true };
  }
  const homes = new Set<number>();
  for (const q of world.objects) {
    const s = SERVICES[q.key];
    if (!s || !NEED[aid].includes(s.need) || t.city.closed.has(q.id)) continue;
    const d = t.doorNear(q);
    if (d >= 0) homes.add(d);
  }
  const back = new Map<number, number>([[goal, -1]]);
  const far = new Map<number, number>([[goal, 0]]);
  const queue = [goal];
  let [from, out] = [-1, goal];
  for (let q = 0; q < queue.length && q < 12000; q++) {
    const k = queue[q];
    const d = far.get(k)!;
    if (homes.has(k)) {
      from = k;
      break;
    }
    if (d <= OUTSIDE && d >= far.get(out)!) out = k;
    for (const m of [k + 1, k - 1, k + n, k - n]) {
      if (back.has(m) || !t.isRoadAt(m) || Math.abs(world.level[m] - world.level[k]) > 1) continue;
      back.set(m, k);
      far.set(m, d + 1);
      queue.push(m);
    }
  }
  const way: number[] = [];
  for (let m = from < 0 ? out : from; m >= 0; m = back.get(m)!) way.push(m);
  if (way.length < 2) way.unshift(way[0]);
  return { way, guest: from < 0, foot: false };
}

/** The building of your own helpers that is nearest to a place. */
export function stationOf(t: Town, aid: Aid | undefined, at: number): number | undefined {
  if (!aid) return undefined;
  let [best, far]: [number | undefined, number] = [undefined, Infinity];
  for (const q of t.world.objects) {
    const s = SERVICES[q.key];
    if (!s || !NEED[aid].includes(s.need) || t.city.closed.has(q.id) || q.key.endsWith(".mast")) continue;
    const k = t.tileOf(q);
    const d = Math.hypot((k % t.n) - (at % t.n), Math.floor(k / t.n) - Math.floor(at / t.n));
    if (d < far) [best, far] = [q.id, d];
  }
  return best;
}

export function raise(t: Town, sort: Sort, at: number, lot?: number, secs = JOBS[sort].secs): Alarm {
  const a: Alarm = { id: t.desk.id++, sort, at, ...(lot === undefined ? {} : { lot }), left: secs, of: secs, state: "open", work: JOBS[sort].work };
  const home = stationOf(t, JOBS[sort].aid, at);
  if (home !== undefined) a.home = home;
  t.desk.alarms.push(a);
  t.alarmed.push(a);
  return a;
}

/** The player calls for help. Without an id everybody who is still waiting gets some. */
export function rescue(t: Town, id?: number): string | null {
  const list = t.desk.alarms.filter((a) => a.state === "open" && (id === undefined || a.id === id));
  if (!list.length) return "Nobody waits for help right now";
  for (const a of list) {
    const { aid } = JOBS[a.sort];
    if (!aid) {
      a.state = "work";
      continue;
    }
    const { way, guest, foot } = wayFor(t, a.at, aid, a.lot);
    if (guest) t.pay(guestPrice(t));
    a.state = "coming";
    t.desk.cars.push({ id: t.desk.id++, aid, way, gone: 0, pace: foot ? 3 : PACE[t.city.place === "home" ? ageOf(t.city) : 3] * (guest ? 0.85 : 1), alarm: a.id, guest, foot });
  }
  return null;
}

/** Somebody lives or works in one of these. */
const lotsOf = (t: Town, ok: (l: { id: number; zone: Zone; pop: number; burn: number }) => boolean) => [...t.city.lots.values()].filter((l) => ok(l) && !t.desk.alarms.some((a) => a.lot === l.id) && t.objects.has(l.id));
const any = <T,>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const busyRoad = (t: Town): number | undefined => {
  const path = any(t.trips.filter((p) => p.length > 4));
  return path && path[Math.floor(path.length / 2)];
};

/** Starts one of them by hand, or because its time has come. */
export function strike(t: Town, sort: Sort): string | null {
  const here = (ok: Parameters<typeof lotsOf>[1]) => {
    const l = any(lotsOf(t, ok));
    if (l) raise(t, sort, t.tileOf(t.objects.get(l.id)!), l.id);
    return l ? null : "There is nothing here to hit yet";
  };
  switch (sort) {
    case "ill":
      return here((l) => l.zone === Zone.Home && l.pop >= 1);
    case "thief":
      return here((l) => l.zone === Zone.Shop && l.pop >= 1) && here((l) => l.zone !== Zone.Farm);
    case "rubble":
      return here((l) => l.zone === Zone.Home && l.pop >= 1);
    case "dark": {
      const s = t.world.objects.find((o) => SERVICES[o.key]?.need === "power");
      if (!s) return here((l) => l.zone !== Zone.Farm);
      raise(t, "dark", t.tileOf(s));
      return null;
    }
    case "fire": {
      const l = any(lotsOf(t, (q) => !q.burn));
      if (!l) return "There is nothing here to hit yet";
      return t.unleash("fire");
    }
    default: {
      // Not every yard has room to stand, so a gathering looks at a few of them and else takes the road.
      let at: number | undefined = -1;
      for (let q = 0; sort === "rite" && at < 0 && q < 12; q++) at = t.yardOf();
      if (at < 0) at = busyRoad(t);
      if (at === undefined || at < 0) return "There is nothing here to hit yet";
      raise(t, sort, at);
      return null;
    }
  }
}

const say = (t: Town, kind: "good" | "bad", text: string, at: number, n?: number) => t.news.push({ kind, text, at, ...(n === undefined ? {} : { with: { n } }) });

function end(t: Town, a: Alarm, saved: boolean): void {
  const { city } = t;
  const { life } = city;
  const l = a.lot === undefined ? undefined : city.lots.get(a.lot);
  let n: number | undefined;
  t.desk.alarms = t.desk.alarms.filter((q) => q !== a);
  if (saved) {
    trust(t, 1.5);
    if (a.sort === "fire" && l) [l.burn, l.hurt] = [0, Math.max(l.hurt, Math.round(8 + 50 * (1 - a.left / a.of)))];
    else if (a.sort === "ill" && l) [life.healed] = [life.healed + 1, void life.ill.set(l.id, Math.max(0, (life.ill.get(l.id) ?? 0) - 2))];
    else if (a.sort === "rite") life.cult = Math.max(0, life.cult - 35);
  } else {
    trust(t, a.sort === "storm" || a.sort === "water" ? -1 : -3);
    if (a.sort === "fire" && l) t.ruin(t.objects.get(l.id)!);
    else if ((a.sort === "ill" || a.sort === "rubble") && l) farewell(t, l, a.at);
    else if (a.sort === "crash") life.dead++;
    else if (a.sort === "hole") {
      say(t, "bad", JOBS.hole.lost, a.at);
      return void raise(t, "crash", a.at);
    } else if (a.sort === "pipe") {
      const wet = [...city.lots.values()].filter((q) => { const k = t.tileOfId(q.id); return k !== undefined && Math.hypot((k % t.n) - (a.at % t.n), Math.floor(k / t.n) - Math.floor(a.at / t.n)) < 5; }).slice(0, 6);
      for (const q of wet) q.hurt = Math.max(q.hurt, 14);
      n = wet.length;
    } else if (a.sort === "thief" || a.sort === "dark" || a.sort === "rite") {
      n = Math.max(0, Math.round(Math.min(Math.max(0, city.money) * 0.12, coin(t, a.sort === "rite" ? 1.4 : 0.8))));
      if (n) t.pay(n);
      if (a.sort === "rite") for (let q = 0; q < 2; q++) { const h = any(lotsOf(t, (p) => p.zone === Zone.Home && p.pop > 1)); const lot = h && city.lots.get(h.id); if (lot) lot.pop *= 0.3; }
    }
  }
  if (a.sort === "storm" || a.sort === "water") {
    // The harm comes now, and much less of it where people were warned.
    t.braced = saved;
    t.unleash(a.sort === "storm" ? "typhoon" : "flood");
    t.braced = false;
  }
  say(t, saved ? "good" : "bad", JOBS[a.sort][saved ? "saved" : "lost"], a.at, n);
  t.stale = true;
}

/** Small things that go wrong by themselves, sooner where nobody looks after it. */
function mishap(t: Town): void {
  const { city } = t;
  const age = ageOf(city);
  const m = t.monthOfYear;
  const late = city.place !== "home" || age >= 2;
  const odds: [Sort, number][] = [
    ["fire", 0.5 + bare(t, "fire") * 1.2 + (m > 5 && m < 9 ? 0.3 : 0)],
    ["ill", 0.6 + bare(t, "health") * 0.9],
    ["thief", 0.4 + bare(t, "safety") * 1.1 + Math.max(0, 1 - t.employed) * 1.5],
    ["crash", 0.3 + Math.min(1.2, t.crowded * 3)],
    ["hole", city.rank >= 1 ? 0.8 : 0.2],
    ["pipe", city.rank >= 2 ? 0.6 : 0],
    ["dark", late && city.rank >= 1 ? 0.5 + (t.dim ? 2 : 0) : 0],
  ];
  let dice = Math.random() * odds.reduce((c, [, v]) => c + v, 0);
  for (const [sort, v] of odds) if ((dice -= v) < 0) return void strike(t, sort);
}

/** One picture on the screen: `dt` seconds went by for the player, whatever the speed of the days. */
export function tick(t: Town, dt: number, calm = false): void {
  const { desk, city } = t;
  desk.on = true;
  // Every burning house has a clock of its own, also those of an old save.
  for (const l of city.lots.values()) if (l.burn && !desk.alarms.some((a) => a.sort === "fire" && a.lot === l.id)) {
    const at = t.tileOfId(l.id);
    // Buckets are at hand where somebody watches.
    if (at !== undefined) raise(t, "fire", at, l.id, JOBS.fire.secs + (t.cover.fire[at] ? 15 : 0));
  }
  for (const c of [...desk.cars]) {
    const a = desk.alarms.find((q) => q.id === c.alarm);
    if (a?.state === "work") continue;
    if (!a && c.alarm !== null) {
      // Done: back the same way.
      [c.alarm, c.gone] = [null, Math.max(0, c.way.length - 1 - c.gone)];
      c.way = [...c.way].reverse();
      c.pace *= 0.6;
    }
    // A crowded street holds up an engine too.
    c.gone += dt * c.pace * (t.jam(c.way[Math.floor(c.gone)]) ? 0.6 : 1);
    if (c.gone < c.way.length - 1) continue;
    c.gone = c.way.length - 1;
    if (a) a.state = "work";
    else desk.cars.splice(desk.cars.indexOf(c), 1);
  }
  for (const a of [...desk.alarms]) {
    if (a.lot !== undefined && (!city.lots.has(a.lot) || (a.sort === "fire" && !city.lots.get(a.lot)!.burn))) {
      desk.alarms.splice(desk.alarms.indexOf(a), 1);
      continue;
    }
    if (a.state === "work") {
      if ((a.work -= dt) <= 0) end(t, a, true);
      continue;
    }
    if (a.state === "coming") continue;
    a.left -= dt;
    if (a.sort === "fire" && !a.spread && a.left < a.of * 0.4) {
      a.spread = true;
      const near = desk.alarms.filter((q) => q.sort === "fire").length < 4 && !t.rules("drill") ? [...city.lots.values()].find((q) => { const k = t.tileOfId(q.id); return !q.burn && k !== undefined && !t.cover.fire[k] && Math.max(Math.abs((k % t.n) - (a.at % t.n)), Math.abs(Math.floor(k / t.n) - Math.floor(a.at / t.n))) < 5; }) : undefined;
      if (near) near.burn = 1;
    }
    if (a.left <= 0) end(t, a, false);
  }
  if ((desk.talk -= dt) < 0) {
    desk.talk = t.hasEvent("sick") ? 2.5 + Math.random() * 3 : 12 + Math.random() * 14;
    gossip(t);
  }
  if (calm || !city.disasters || t.pop < 40) return;
  const open = desk.alarms.filter((a) => a.state === "open").length;
  if (t.hasEvent("sick")) {
    const shut = city.events.some((e) => e.kind === "sick" && e.shut);
    if ((desk.sick -= dt) < 0) {
      desk.sick = (shut ? 30 : 13) + Math.random() * 10;
      if (open < 3) strike(t, "ill");
    }
  }
  if (city.guide >= 0 || open || (desk.rest -= dt) > 0) return;
  desk.rest = 100 + Math.random() * 110;
  mishap(t);
}

export interface AlarmView {
  /** The station with the sign. Without one the sign hangs over the place itself. */
  home?: number;
  id: number;
  sort: Sort;
  at: number;
  left: number;
  of: number;
  state: Alarm["state"];
  /** Seconds until help is there. */
  eta?: number;
}
export const alarmsOf = (t: Town): AlarmView[] =>
  t.desk.alarms.map((a) => {
    const c = t.desk.cars.find((q) => q.alarm === a.id);
    return { id: a.id, sort: a.sort, ...(a.home !== undefined && t.objects.has(a.home) ? { home: a.home } : {}), at: a.at, left: Math.ceil(a.left), of: a.of, state: a.state, ...(c && a.state === "coming" ? { eta: Math.max(1, Math.ceil((c.way.length - 1 - c.gone) / c.pace)) } : {}) };
  });
export const AID_KEY = (w: 1 | 2 | 3 | 4, aid: Aid) => `people.aid${w}${aid}` as SpriteKey;

/** What lasts for days and has a place gets its sign there. The rest is told in words at the top. */
const PLACED: EventKind[] = ["typhoon", "quake", "flood", "meteor", "sick", "rift", "dragon", "protest", "leak"];
export const onSpot = (e: { kind: EventKind; at?: number; home?: number; boss: boolean; lots: number; fields?: number; handled: boolean }): boolean =>
  !e.boss && (e.at ?? e.home) !== undefined && PLACED.includes(e.kind) && (e.kind === "sick" || !e.handled) && (!["typhoon", "quake", "flood", "meteor"].includes(e.kind) || !!e.lots || !!e.fields);
/** Who looks after damage and illness. Everything else has its sign where it happens. */
export const CARER: Partial<Record<EventKind, Aid>> = { typhoon: "crew", quake: "crew", flood: "crew", meteor: "crew", sick: "medic" };
