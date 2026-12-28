import { footprintOf } from "../art/registry";
import type { Placed } from "../world/types";
import { suits } from "../world/shores";
import { CARRY, drawOf, EXPORTS, isElsewhere, isMana, LINE_LEAST, MAGES, MANA_GIVE, MANA_LINK, MANA_USE, MOST_REP, ORDERS, POWER_GIVE, TRADE_SLOTS, WARES, type Good, type Ware } from "./realm";
import { Zone } from "./rules";
import type { Town } from "./town";
import { boost, gradeOf } from "./upgrades";

/** One net of mana: posts and buildings that stand close enough to pass it on. */
export interface Group {
  ids: number[];
  asked: number;
  there: number;
}

export interface Flow {
  groups: Group[];
  /** Buildings that get the mana they need. */
  live: Set<number>;
  /** Asked for, and there. */
  mana: [asked: number, there: number];
  power: [asked: number, there: number];
  /** All power in kW: what everything asks for, what the stations make, what the masts can carry, and what reaches the town. */
  grid: { asked: number; made: number; carried: number; there: number };
  /** Everything that has to do with mana. */
  linked: Set<number>;
}

/** Works out the mana nets and the turning power from what stands open on the island. */
export function flowOf(t: Town, nodes: Placed[]): Flow {
  const { gate } = t.city;
  const list = nodes.filter((o) => isMana(o.key));
  const storm = t.hasEvent("storm");
  // Mages look after the works first, then the pylons.
  const places = list.filter((o) => o.key === "building.manaworks").length + list.filter((o) => o.key === "building.pylon").length;
  const staffed = places ? Math.min(1, gate.kin.mage / (places * MAGES)) : 1;
  const fuel = gate.stock.crystal > 0 ? 1 : 0;
  const give = (o: Placed) => boost(gradeOf(t.city, o.id)) * (o.key === "building.manaworks" ? MANA_GIVE[o.key]! * fuel * (0.4 + 0.6 * staffed) : (MANA_GIVE[o.key] ?? 0) * (0.5 + gate.calm / 200));
  const groups: Group[] = [];
  const left = new Set(list);
  const middle = (o: Placed): [number, number, number] => {
    const [w, d] = footprintOf(o.key, o.facing);
    return w > 1 || d > 1 ? [o.x - w / 2, o.y - d / 2, Math.max(w, d) / 2] : [o.x, o.y, 0.5];
  };
  while (left.size) {
    const [first] = left;
    left.delete(first);
    const queue = [first];
    for (let q = 0; q < queue.length; q++) {
      const [x, y, r] = middle(queue[q]);
      for (const o of left) {
        const [a, b, s] = middle(o);
        // Lamps take mana but do not pass it on.
        if (Math.hypot(a - x, b - y) > MANA_LINK + r + s || (o.key === "light.mana" && queue[q].key === "light.mana")) continue;
        left.delete(o);
        queue.push(o);
      }
    }
    groups.push({ ids: queue.map((o) => o.id), asked: queue.reduce((c, o) => c + (MANA_USE[o.key] ?? 0), 0) * (storm ? 1.5 : 1), there: queue.reduce((c, o) => c + give(o), 0) });
  }
  const live = new Set<number>();
  for (const g of groups) if (g.there > 0 && g.there >= g.asked) for (const id of g.ids) live.add(id);
  let [asked, there, far, carried, use] = [0, 0, 0, LINE_LEAST, 0];
  for (const l of t.city.lots.values()) if ((l.zone === Zone.Work || l.zone === Zone.Shop) && l.tier > 2) asked += l.tier === 3 ? 2 : 7;
  for (const o of t.world.objects) {
    if (o.mine && !t.city.closed.has(o.id)) {
      use += drawOf(o.key);
      carried += (CARRY[o.key] ?? 0) * boost(gradeOf(t.city, o.id));
    }
    const p = POWER_GIVE[o.key];
    if (!p || t.city.closed.has(o.id) || !o.mine) continue;
    const kw = boost(gradeOf(t.city, o.id)) * (o.key === "building.manaworks" ? p * fuel * (0.4 + 0.6 * staffed) : p) * suits(t.world, o);
    if (o.key.startsWith("grid.")) far += kw;
    else there += kw;
  }
  if (storm) [there, far] = [there * 0.25, far * 0.8];
  const made = there + far;
  there += Math.min(far, carried);
  // Trains run on steam until the age of electricity.
  const extra = isElsewhere(t.city.place) || t.city.eras.length > 1 ? use : 0;
  return { groups, live, linked: new Set(list.map((o) => o.id)), mana: [groups.reduce((c, g) => c + g.asked, 0), groups.reduce((c, g) => c + g.there, 0)], power: [asked, there], grid: { asked: asked + extra, made, carried: carried > LINE_LEAST ? carried : LINE_LEAST, there } };
}

export interface Trade {
  open: boolean;
  /** Kinds of goods that may go out at once. */
  slots: number;
  out: { id: Good; units: number; earns: number; on: boolean }[];
  wares: { id: Ware; price: number; units: number }[];
  units: number;
  earns: number;
  pays: number;
  net: number;
}

/** What the gate sells and buys in a month as things stand. */
export function tradeOf(t: Town): Trade {
  const { gate } = t.city;
  const open = t.open("building.moongate") > 0;
  const slots = Math.min(EXPORTS.length, TRADE_SLOTS + t.open("building.caravanserai") + (t.live("building.dragonpad") ? 2 : 0));
  const good = (0.85 + (gate.rep / MOST_REP) * 0.75) * (0.4 + 0.6 * Math.min(1, gate.calm / 60)) * (t.lane ? 1.15 : 1) * (t.hasEvent("storm") ? 0.3 : 1);
  // The other side only buys so much of one thing. More once it knows the town.
  const most = 110 + gate.rep * 0.4;
  let used = 0;
  const out = EXPORTS.map(({ id, price, makes }) => {
    const units = most * (1 - Math.exp(-makes(t) / most));
    const on = gate.out.includes(id) && used++ < slots;
    return { id, units, earns: units * price * good, on };
  });
  // Dirt and trouble at the gate make crystals dear.
  const dear = 1 + Math.max(0, 70 - gate.calm) / 50;
  const wares = WARES.map(({ id, price }) => ({ id, price: price * (id === "crystal" ? dear : 1) * (1.1 - (gate.rep / MOST_REP) * 0.35) * (t.city.place === "moon" ? 0.5 : 1), units: ORDERS[gate.orders[id]] }));
  const units = open ? out.reduce((c, q) => c + (q.on ? q.units : 0), 0) : 0;
  const earns = open ? out.reduce((c, q) => c + (q.on ? q.earns : 0), 0) : 0;
  const pays = open ? wares.reduce((c, q) => c + q.units * q.price, 0) : 0;
  return { open, slots, out, wares, units, earns, pays, net: earns - pays };
}

