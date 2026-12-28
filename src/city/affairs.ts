import { tilesUnder } from "../world/edit";
import { isWet, Mat, type Placed } from "../world/types";
import { Zone } from "./rules";
import { FUEL, KIN, KIN_SHARE, KINS, MOST_REP, ORDERS, STOCK, WARES } from "./realm";
import { tradeOf } from "./mana";
import { active } from "./circle";
import { raise } from "./desk";
import { DIG, drown, restore } from "./dikes";
import { announce, escort } from "./procession";
import { hear, hearPrice } from "./unrest";
import { strikes, tend } from "./story";
import type { EventKind, Happening, Lot } from "./state";
import type { Town } from "./town";

/** What happens to a town: disasters of both worlds, trade through the gate, and the folk who come with it. */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The most a disaster may damage, so that one bad day never ruins a town. */
const MOST_HIT = 40;

const placeOf = (t: Town, l: Lot) => t.tileOf(t.objectOf(l.id)!);
const far = (t: Town, a: number, b: number) => Math.hypot((a % t.n) - (b % t.n), Math.floor(a / t.n) - Math.floor(b / t.n));
const pick = <T,>(t: Town, list: T[]): T => list[Math.floor(t.random() * list.length)];

function some(t: Town, list: Lot[], count: number): Lot[] {
  const left = [...list];
  const out: Lot[] = [];
  if (t.braced) count /= 3;
  // Prayers and good advice keep half of the harm away.
  if (active(t.city, "monk")) count /= 2;
  while (out.length < Math.min(count, MOST_HIT) && left.length) out.push(...left.splice(Math.floor(t.random() * left.length), 1));
  return out;
}

function begin(t: Town, kind: EventKind, days: number, lots: Lot[] = [], more: Partial<Happening> = {}): Happening {
  // Days are long: what used to last a season is over in a week or two.
  const e: Happening = { kind, until: t.city.day + (days > 14 ? Math.max(8, Math.round(days / 5)) : days), from: t.city.day, lots: lots.map((l) => l.id), ...more };
  t.city.events.push(e);
  return e;
}

/** Adventurers and beastfolk, against what a rift lets out. */
export const strength = (t: Town) => t.might("building.guild") * 2 + t.city.gate.kin.beast / 40;
/** Strength that keeps every rift in check. */
export const threat = (t: Town) => 1 + Math.floor(t.pop / 1500);

const tall = (t: Town, lots: Lot[]) => [...lots].sort((a, b) => b.tier - a.tier || a.id - b.id);

/** Tells what storm and water did to the fields. */
function mud(t: Town, fields: number[]): void {
  if (fields.length) t.news.push({ kind: "bad", text: "Mud covers {n} paddies. A dike beside them would have kept it out.", with: { n: fields.length }, at: fields[0] });
  else if (t.paddyTiles.some((k) => t.dike[k])) t.news.push({ kind: "good", text: "The dikes held. The paddies behind them are safe." });
}

const START: Record<EventKind, (t: Town, lots: Lot[]) => string | null> = {
  fire(t, lots) {
    const open = lots.filter((l) => !t.cover.fire[placeOf(t, l)]);
    const l = pick(t, open.length && t.random() < 0.8 ? open : lots);
    l.burn = 1;
    begin(t, "fire", 5, [l]);
    t.news.push({ kind: "bad", text: "Fire! A building is burning.", at: placeOf(t, l) });
    return null;
  },
  typhoon(t, lots) {
    const weak = lots.filter((l) => t.nearby(t.wood, placeOf(t, l), 4) < 2);
    const hit = some(t, weak, Math.min(12, Math.ceil(lots.length * 0.06)));
    for (const l of hit) l.hurt = 100;
    const fields = drown(t, 0.25);
    begin(t, "typhoon", hit.length || fields.length ? 100 : 6, hit, { handled: !hit.length && !fields.length, ...(fields.length ? { fields } : {}) });
    mud(t, fields);
    t.news.push(hit.length ? { kind: "bad", text: "A typhoon has damaged {n} buildings. Trees nearby shelter them.", with: { n: hit.length }, at: placeOf(t, hit[0]) } : { kind: "info", text: "A typhoon passed. The trees sheltered every building." });
    return null;
  },
  harvest(t) {
    begin(t, "harvest", 150);
    t.news.push({ kind: "bad", text: "The harvest is poor. Granaries help until the spring." });
    return null;
  },
  festival(t) {
    t.feast(10);
    return null;
  },
  quake(t, lots) {
    const firm = t.rules("brace") && t.city.gate.stock.ore > 0;
    const hit = some(t, lots.filter((l) => l.tier > 1), Math.ceil(lots.length * (firm ? 0.02 : 0.09)));
    for (const l of hit) l.hurt = 80;
    if (t.desk.on) for (const l of hit.filter((q) => q.zone === Zone.Home && q.pop >= 1).slice(0, 3)) raise(t, "rubble", placeOf(t, l), l.id);
    begin(t, "quake", hit.length ? 80 : 6, hit, { handled: !hit.length });
    t.news.push(!hit.length ? { kind: "info", text: "The ground shook, but every house still stands." } : firm ? { kind: "info", text: "An earthquake! The magic steel braces held almost everywhere." } : { kind: "bad", text: "An earthquake has damaged {n} buildings.", with: { n: hit.length }, at: hit[0] && placeOf(t, hit[0]) });
    return null;
  },
  flood(t, lots) {
    const { mat, level } = t.world;
    const low = lots.filter((l) => {
      const at = placeOf(t, l);
      if (level[at] > 2 || t.dike[at]) return false;
      for (let b = -4; b <= 5; b++) for (let a = -4; a <= 5; a++) if (isWet(mat[at + a + b * t.n]) && level[at + a + b * t.n] >= level[at] - 1) return true;
      return false;
    });
    const hit = some(t, low, Math.ceil(lots.length * 0.1));
    for (const l of hit) l.hurt = 60;
    const fields = drown(t, 0.5, (k) => level[k] <= 2 && t.nearby(t.shore, k, 5) > 0);
    begin(t, "flood", hit.length || fields.length ? 60 : 8, hit, { handled: !hit.length && !fields.length, ...(fields.length ? { fields } : {}) });
    mud(t, fields);
    t.news.push(hit.length ? { kind: "bad", text: "The water rose and flooded {n} buildings.", with: { n: hit.length }, at: placeOf(t, hit[0]) } : { kind: "info", text: "The water rose, but no building stands close to it." });
    return null;
  },
  sick(t, lots) {
    begin(t, "sick", 70);
    // It starts in a few homes that have no doctor.
    const homes = lots.filter((l) => l.zone === Zone.Home && l.pop >= 1);
    const open = homes.filter((l) => !t.cover.health[placeOf(t, l)]);
    for (let q = 0; q < 6 && homes.length; q++) t.city.life.ill.set(pick(t, open.length ? open : homes).id, 1);
    t.news.push({ kind: "bad", text: "An illness goes from door to door! Homes near a doctor get well quickly." });
    return null;
  },
  thief(t, lots) {
    const open = lots.filter((l) => l.zone !== Zone.Farm && !t.cover.safety[placeOf(t, l)]);
    if (!open.length) return "Night watches keep the thieves away";
    const l = pick(t, open);
    if (t.desk.on) {
      raise(t, "thief", placeOf(t, l), l.id);
      return null;
    }
    const loss = Math.round(Math.min(t.city.money * 0.08, 60 + t.pop * 1.2) / 10) * 10;
    if (loss > 0) t.pay(loss);
    begin(t, "thief", 6, [], { handled: true });
    t.news.push({ kind: "bad", text: "Thieves took {n} mon. A watch house nearby would have stopped them.", with: { n: Math.max(0, loss) }, at: placeOf(t, l) });
    return null;
  },
  meteor(t, lots) {
    const l = pick(t, lots);
    const at = placeOf(t, l);
    if (t.cover.ward[at]) {
      begin(t, "meteor", 5, [], { at, handled: true });
      t.news.push({ kind: "good", text: "A falling star burst on the dome of a pylon. Nobody was hurt.", at });
      return null;
    }
    const near = lots.filter((q) => q !== l && far(t, placeOf(t, q), at) < 5).slice(0, 8);
    t.ruin(t.objects.get(l.id)!);
    for (const q of near) q.hurt = 60;
    // The star itself is worth something.
    t.city.gate.stock.ore = Math.min(STOCK, t.city.gate.stock.ore + 12);
    begin(t, "meteor", near.length ? 60 : 6, near, { at, handled: !near.length });
    t.news.push({ kind: "bad", text: "A falling star hit the town. It left 12 magic steel behind.", at });
    return null;
  },
  visitor(t, lots) {
    const homes = lots.filter((l) => l.zone === Zone.Home && l.pop > 1);
    if (!homes.length) return "Nobody lives here yet";
    const at = placeOf(t, pick(t, homes));
    begin(t, "visitor", 14, homes.filter((l) => far(t, placeOf(t, l), at) < 7).slice(0, 12), { at });
    t.news.push({ kind: "info", text: "A hollow ship floats over the town, round like a rice pot. What does it want?", at });
    return null;
  },
  rift(t, lots) {
    const { n, world } = t;
    for (let q = 0; q < 400; q++) {
      const from = placeOf(t, pick(t, lots));
      const [x, y] = [(from % n) + Math.floor(t.random() * 33) - 16, Math.floor(from / n) + Math.floor(t.random() * 33) - 16];
      if (x < 8 || y < 8 || x > n - 8 || y > n - 8) continue;
      const o: Placed = { id: 0, key: "decor.rift", variant: 0, facing: 0, x, y };
      const under = tilesUnder(world, o);
      if (!under.length || under.some((k) => t.full[k] || t.city.zones[k] || t.isRoadAt(k) || isWet(world.mat[k]) || world.mat[k] === Mat.Paddy || world.level[k] !== world.level[under[0]])) continue;
      o.id = t.id();
      t.commit({ tiles: [], add: [o], remove: world.objects.filter((p) => (p.key.startsWith("tree.") || p.key.startsWith("nature.")) && Math.abs(p.x - x + 1) < 1.6 && Math.abs(p.y - y + 1) < 1.6) });
      t.stale = true;
      begin(t, "rift", 60, [], { at: under[0] });
      t.news.push({ kind: "bad", text: "A rift has opened! Adventurers will close it, or you can pay mages to do it.", at: under[0] });
      return null;
    }
    return "There is no open ground for a rift";
  },
  lord: (t) => announce(t, 10),
  storm(t) {
    begin(t, "storm", 18);
    t.stale = true;
    t.news.push({ kind: "bad", text: "A mana storm! Mills stand still and the gate is almost shut for some days." });
    return null;
  },
  dragon(t, lots) {
    const [l] = tall(t, lots);
    begin(t, "dragon", 14, [], { at: placeOf(t, l) });
    t.news.push({ kind: "bad", text: "A wild dragon! It goes for the greatest houses that no dome protects.", at: placeOf(t, l) });
    return null;
  },
  protest(t) {
    t.city.unrest.heat = Math.max(t.city.unrest.heat, 70);
    return null;
  },
  leak(t) {
    const works = t.world.objects.filter((o) => o.key === "building.manaworks" || o.key === "building.moongate");
    if (!works.length) return "There is no mana in this town";
    const at = t.tileOf(pick(t, works));
    begin(t, "leak", 16, [], { at });
    t.city.gate.calm = Math.max(0, t.city.gate.calm - 15);
    t.news.push({ kind: "bad", text: "Mana is leaking! Things around it float and little spirits play tricks.", at });
    return null;
  },
};

/** Which rank opens each disaster of the menu. The gate brings its own. */
export const DISASTERS: { kind: EventKind; name: string; magic?: boolean }[] = [
  { kind: "fire", name: "Fire" }, { kind: "quake", name: "Earthquake" }, { kind: "flood", name: "Flood" }, { kind: "typhoon", name: "Typhoon" }, { kind: "meteor", name: "Falling star" }, { kind: "visitor", name: "Hollow ship" },
  { kind: "sick", name: "Illness" }, { kind: "harvest", name: "Poor harvest" }, { kind: "thief", name: "Thieves" }, { kind: "lord", name: "Great guests" }, { kind: "rift", name: "Rift with monsters", magic: true }, { kind: "storm", name: "Mana storm", magic: true }, { kind: "dragon", name: "Wild dragon", magic: true }, { kind: "leak", name: "Mana leak", magic: true },
];

/** While somebody plays, storm and water are seen before they come. */
const AHEAD: Partial<Record<EventKind, "storm" | "water">> = { typhoon: "storm", flood: "water" };
/** Calls it out first where there is time for that. False when it has to happen right away. */
function warn(t: Town, kind: EventKind, lots: Lot[]): boolean {
  const sort = AHEAD[kind];
  if (!t.desk.on || !sort || !lots.length || t.desk.alarms.some((a) => a.sort === sort)) return false;
  raise(t, sort, placeOf(t, pick(t, lots)));
  return true;
}

export function unleash(t: Town, kind: EventKind, ahead = false): string | null {
  const lots = [...t.city.lots.values()].filter((l) => !l.burn);
  if (!lots.length) return "There is nothing here to hit yet";
  if (ahead && warn(t, kind, lots)) return null;
  return START[kind](t, lots);
}

export function fixPriceOf(t: Town, e: Happening): number {
  const { rank } = t.city;
  const lots = e.lots.filter((id) => t.city.lots.has(id)).length;
  switch (e.kind) {
    case "fire":
      return 40 * Math.max(1, lots) * (1 + rank);
    case "typhoon":
    case "quake":
    case "flood":
    case "meteor":
      return Math.round((30 * lots + DIG * (e.fields?.length ?? 0)) * (1 + rank * 0.5));
    case "harvest":
      return Math.round((80 + t.pop * 1.1) / 10) * 10;
    case "sick":
      return Math.round((60 + t.pop * 0.8) / 10) * 10;
    case "rift":
      return 500 + rank * 300;
    case "dragon":
      return 800 + rank * 500;
    case "protest":
      return hearPrice(t);
    case "leak":
      return 300 + rank * 150;
    default:
      return 0;
  }
}

/** The player paid: it ends well. */
export function settleEvent(t: Town, e: Happening): void {
  const { city } = t;
  const mend = () => {
    for (const id of e.lots) {
      const l = city.lots.get(id);
      if (l) l.hurt = 0;
    }
    restore(t, e);
    e.until = city.day;
  };
  const say = (text: string) => t.news.push({ kind: "good", text });
  switch (e.kind) {
    case "fire":
      for (const id of e.lots) t.calmFire(id);
      say("The fire is out.");
      e.until = city.day;
      break;
    case "typhoon":
      say("The storm damage is repaired.");
      mend();
      break;
    case "quake":
    case "flood":
    case "meteor":
      say("Everything is repaired.");
      mend();
      break;
    case "harvest":
      city.rice += t.pop * 3;
      say("Rice has arrived from other towns.");
      break;
    case "sick":
      say("Doctors from other towns have come. Everyone is getting better.");
      e.until = city.day;
      break;
    case "rift":
      close(t, e, "The mages have closed the rift.");
      break;
    case "dragon":
      say("The dragon took the gold and flew away.");
      e.until = city.day;
      break;
    case "protest":
      say("You brought rice and tea, and listened to everyone. The people calm down.");
      hear(t);
      e.until = city.day;
      break;
    case "leak":
      say("The mana flows as it should again.");
      e.until = city.day;
      break;
    default:
  }
  t.stale = true;
}

function close(t: Town, e: Happening, text: string): void {
  t.commit({ tiles: [], add: [], remove: t.world.objects.filter((o) => o.key === "decor.rift") });
  t.stale = true;
  e.until = t.city.day;
  e.handled = true;
  if (t.city.tale.on) t.city.tale.got.add("rift");
  t.news.push({ kind: "good", text });
}

/** Every day: what is going on goes on. */
export function daily(t: Town): void {
  const { city } = t;
  const { gate } = city;
  for (const e of [...city.events]) {
    const age = city.day - (e.from ?? city.day);
    const lots = () => [...city.lots.values()];
    if (e.kind === "lord") escort(t, e);
    if (e.kind === "rift" && !e.handled) {
      const brave = strength(t) >= threat(t);
      if (brave && age >= 12) {
        close(t, e, "The adventurers have closed the rift and brought back 8 crystals.");
        gate.stock.crystal = Math.min(STOCK, gate.stock.crystal + 8);
        gate.rep = Math.min(MOST_REP, gate.rep + 6);
      } else if (e.until <= city.day) close(t, e, "The rift has closed by itself.");
      else if (!brave && age > 8 && age % 6 === 0) {
        const near = lots().filter((l) => !l.hurt && !t.cover.ward[placeOf(t, l)]).sort((a, b) => far(t, placeOf(t, a), e.at!) - far(t, placeOf(t, b), e.at!));
        if (near[0] && far(t, placeOf(t, near[0]), e.at!) < 30) {
          near[0].hurt = 70;
          e.lots.push(near[0].id);
          t.news.push({ kind: "bad", text: "Monsters from the rift have damaged a building.", at: placeOf(t, near[0]) });
        }
      }
    }
    if (e.kind === "dragon" && !e.handled && (e.boss ? strikes(t, age) : age > 2 && age % 4 === 0)) {
      if (!e.boss && (t.live("building.dragonpad") || strength(t) >= threat(t) + 2)) {
        e.handled = true;
        e.until = city.day;
        gate.rep = Math.min(MOST_REP, gate.rep + 10);
        t.news.push({ kind: "good", text: "The dragon riders and adventurers have driven the dragon away." });
        continue;
      }
      const prey = tall(t, lots().filter((l) => !l.burn && !l.hurt && !t.cover.ward[placeOf(t, l)]))[0];
      if (prey) {
        e.at = placeOf(t, prey);
        prey.hurt = 60;
        if (!t.cover.fire[e.at] && t.random() < 0.5 && !city.events.some((q) => q.kind === "fire")) START.fire(t, [prey]);
        t.news.push({ kind: "bad", text: "The dragon has struck a great house.", at: e.at });
      }
    }
    if (e.kind === "visitor" && !e.handled && e.until <= city.day + 1) {
      e.handled = true;
      const gift = 200 + city.rank * 250;
      t.pay(-gift);
      gate.stock.crystal = Math.min(STOCK, gate.stock.crystal + 15);
      t.news.push({ kind: "good", text: "The hollow ship is gone. It left {n} mon and 15 glowing crystals as thanks.", with: { n: gift } });
    }
    if (e.kind === "sick" && age > 25 && city.lots.size) {
      const homes = lots().filter((l) => l.zone === Zone.Home);
      // Where most people have a doctor, it is over early.
      if (homes.filter((l) => t.cover.health[placeOf(t, l)]).length > homes.length * 0.6) e.until = city.day;
    }
    if (e.kind === "leak" && age === 4)
      for (const l of some(t, lots().filter((q) => far(t, placeOf(t, q), e.at!) < 6), 3)) {
        l.hurt = 30;
        e.lots.push(l.id);
      }
  }
  tend(t);
  if (!t.open("building.moongate")) return;
  // Folk come while there is room for them and the gate is steady, and go when there is not.
  const all = KINS.reduce((c, q) => c + gate.kin[q], 0);
  const most = t.pop * KIN_SHARE;
  for (const q of KINS) {
    const room = Math.min(t.might(KIN[q].home) * KIN[q].room, most);
    if (gate.kin[q] < room && all < most && gate.calm > 30) gate.kin[q] = Math.min(room, gate.kin[q] + 0.15 + gate.rep / 2500);
    else if (gate.kin[q] > room) gate.kin[q] = Math.max(room, gate.kin[q] - 0.4);
  }
}

/** Every month: what came through the gate, and perhaps a disaster. */
export function monthly(t: Town): void {
  const { city } = t;
  const { gate } = city;
  const trade = tradeOf(t);
  if (trade.open) {
    const before = Math.floor(gate.rep / 50);
    gate.rep = Math.min(MOST_REP, gate.rep + 1 + trade.earns / 90);
    if (Math.floor(gate.rep / 50) > before) t.news.push({ kind: "info", text: "Your name grows in the magic world. Goods sell for more." });
    for (const { id } of WARES) gate.stock[id] = clamp(gate.stock[id] + ORDERS[gate.orders[id]] * (t.hasEvent("storm") ? 0.3 : 1), 0, STOCK);
    // Dirt near the gate shakes it; trees and calm mend it.
    const at = t.world.objects.find((o) => o.key === "building.moongate");
    if (at) {
      const k = t.tileOf(at);
      const dirt = (t.nearby(t.dirt, k, 9) / 160) * (t.rules("sweep") ? 0.5 : 1);
      const green = t.nearby(t.wood, k, 7) / 3 + t.nearby(t.charm, k, 7) / 12;
      const [asked, there] = t.flow.mana;
      const goal = clamp(72 + Math.min(green, 6) * 6 - dirt * 6 - (asked > there && there > 0 ? 40 : 0), 0, 100);
      gate.calm = clamp(gate.calm + clamp(goal - gate.calm, -6, 4), 0, 100);
    }
  }
  const burning = t.open("building.manaworks");
  if (burning) gate.stock.crystal = Math.max(0, gate.stock.crystal - burning * FUEL);
  gate.stock.spice = Math.max(0, gate.stock.spice - Math.ceil(t.classes[2] / 40 + t.classes[1] / 160));
  if (t.rules("brace")) gate.stock.ore = Math.max(0, gate.stock.ore - 6);
  if (burning) t.stale = true;
  chance(t);
}

/** At most one thing goes wrong at a time, and seldom. */
function chance(t: Town): void {
  const { city } = t;
  const m = t.monthOfYear;
  if (m === 7 && t.happy >= 60 && t.month - city.feast >= 3 && t.pop > 60) t.feast(45);
  if (city.rank >= 2 && [3, 4, 9, 10].includes(m) && t.month - city.lord >= 2 && !t.hasEvent("lord") && t.random() < 0.6) announce(t);
  if (!city.disasters) return;
  const [asked, there] = t.flow.mana;
  if (asked > there && there > 0 && !t.hasEvent("leak") && t.random() < 0.35) START.leak(t, []);
  if (t.month < city.calm || city.events.some((e) => !["festival", "thief", "lord", "protest"].includes(e.kind))) return;
  const lots = [...city.lots.values()].filter((l) => !l.burn);
  if (lots.length < 12) return;
  const roll = t.random();
  const magic = t.open("building.moongate") > 0 || city.place === "moon";
  const big = city.rank >= 2;
  const start = (kind: EventKind, rest = 7) => {
    if (warn(t, kind, lots) || START[kind](t, lots) === null) city.calm = t.month + rest;
  };
  if ((m === 7 || m === 8) && roll < 0.1) start("typhoon");
  else if (m === 9 && roll < 0.14 && t.paddies) start("harvest");
  else if (roll > 1 - Math.min(0.05, 0.012 + lots.length * 0.0002)) start("fire");
  else if (big && roll < 0.115 && roll > 0.1) start("quake", 9);
  else if (big && (m === 5 || m === 6) && roll < 0.15) start("flood");
  else if (big && m < 2 && roll < 0.17) start("sick");
  else if (big && roll > 0.9 && roll < 0.9 + (t.rules("curfew") ? 0 : t.rules("market") ? 0.03 : 0.015)) start("thief", 3);
  else if (big && roll > 0.89 && roll < 0.896) start("visitor");
  else if (city.rank >= 4 && roll > 0.88 && roll < 0.885) start("meteor", 12);
  else if (magic && roll > 0.8 && roll < (city.gate.calm < 40 ? 0.88 : 0.825)) start("rift", 8);
  else if (magic && city.rank >= 4 && roll > 0.78 && roll < 0.79) start("storm");
  else if (magic && city.rank >= 5 && city.tale.end !== "friend" && roll > 0.76 && roll < 0.772) start("dragon", 12);
}

