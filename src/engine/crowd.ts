import { facesOf } from "../city/wishes";
import type { SpriteKey } from "../art/registry";
import { settled, type Court } from "../city/heaven";
import { KINS, type Kin } from "../city/realm";
import { ageOf, type Age } from "../city/eras";
import { SEAFOLK } from "../art/sprites/seafolk";
import type { Errand } from "../city/life";
import { columnOf } from "../city/procession";
import { realmOf } from "../joy/goods";
import type { Town } from "../city/town";
import { LEVEL_H } from "../art/iso";
import { along } from "./way";

/** People on the roads: who they are and how fast they walk, in pixels a second. */
const KINDS: [key: SpriteKey, variants: number, pace: number][] = [
  ["people.farmer", 2, 12], ["people.lady", 3, 10], ["people.peddler", 2, 12], ["people.child", 2, 18], ["people.samurai", 3, 13], ["people.lady", 3, 11], ["people.farmer", 2, 13], ["people.monk", 2, 10],
];
/** Whoever carries or pulls something, on roads only. */
const GOODS: [key: SpriteKey, variants: number, pace: number][] = [["people.carter", 6, 9], ["people.packhorse", 6, 11], ["people.carter", 6, 10], ["people.packhorse", 6, 12]];
const PEOPLE: Record<Kin, [key: SpriteKey, variants: number, pace: number]> = { elf: ["people.elf", 6, 13], dwarf: ["people.dwarf", 3, 9], mage: ["people.mage", 3, 10], beast: ["people.beast", 3, 14] };
const BUILDER: [key: SpriteKey, variants: number, pace: number] = ["people.carpenter", 3, 12];
/** Who goes on each errand, the first in front, and how fast. */
const ERRANDS: Record<Exclude<Errand["kind"], "lord">, { pace: number; who: [key: SpriteKey, variants: number][] }> = {
  trash: { pace: 10, who: [["people.trashcart", 3]] },
  doctor: { pace: 19, who: [["people.healer", 2]] },
  fire: { pace: 26, who: [["people.fireman", 2], ["people.fireman", 2], ["people.fireman", 2]] },
  trade: { pace: 10, who: [["people.peddler", 2], ["people.packhorse", 6], ["people.carter", 6], ["people.packhorse", 6]] },
  funeral: { pace: 7, who: [["people.monk", 2], ["people.coffin", 2], ["people.mourner", 3], ["people.mourner", 3], ["people.mourner", 3]] },
};
/** Who walks the streets once the age of samurai is over, and what rolls there. */
const LATER: Record<1 | 2 | 3 | 4 | 5, [key: SpriteKey, variants: number, pace: number][]> = {
  1: [["people.gent", 3, 11], ["people.dame", 4, 9]],
  2: [["people.clerk", 4, 14], ["people.office", 6, 13], ["people.gent", 3, 11], ["people.youth", 6, 13]],
  3: [["people.clerk", 4, 14], ["people.office", 6, 13], ["people.youth", 6, 14], ["people.youth", 6, 12]],
  4: [["people.youth", 6, 13], ["people.youth", 6, 14], ["people.office", 6, 13], ["people.clerk", 4, 14]],
  5: [["people.nova", 6, 13], ["people.nova", 6, 11], ["people.youth", 6, 13], ["people.robot", 3, 12], ["people.clerk", 4, 13]],
};
/** Part of the people who dress in the way of the day. In the end everybody does. */
const KEEN = [0, 0.6, 0.92, 1, 1, 1];
const RIDES = { 1: ["people.ride1", 4, 22], 2: ["people.ride2", 4, 32], 3: ["people.ride3", 4, 36], 4: ["people.ride4", 4, 38], 5: ["people.ride5", 4, 42] } as const satisfies Record<number, [SpriteKey, number, number]>;
const RAILS = { 1: ["people.rail1", 3, 24], 2: ["people.rail2", 3, 30], 3: ["people.rail3", 3, 36], 4: ["people.rail4", 3, 40], 5: ["people.rail5", 3, 46] } as const satisfies Record<number, [SpriteKey, number, number]>;
/** Folk of the clouds, and those who come with each court. */
const CLOUDS: [key: SpriteKey, variants: number, pace: number][] = [["people.angel", 3, 11], ["people.cloudsailor", 3, 13], ["people.moonrabbit", 3, 15], ["people.starkeeper", 3, 10], ["people.angel", 3, 12]];
const COURTIERS: Record<Court, [key: SpriteKey, variants: number, pace: number]> = { 1: ["people.frostling", 3, 12], 2: ["people.emberkin", 3, 14], 3: ["people.mermaid", 3, 10], 4: ["people.puppet", 3, 11] };
/** Folk of the domes on the sea floor. */
const DIVERS: [key: SpriteKey, variants: number, pace: number][] = (Object.keys(SEAFOLK) as (keyof typeof SEAFOLK)[]).filter((k) => k !== "seaking" && k !== "seaqueen").map((k) => [`people.${k}`, 2, 11]);
const NIGHT = { 1: ["people.night1", 3, 10], 2: ["people.night2", 3, 10], 3: ["people.night3", 3, 10], 4: ["people.night4", 3, 10] } satisfies Record<number, [SpriteKey, number, number]>;
/** Part of the people who carry a light: after dark, and until the streets have lamps of their own. */
const lit = (realm: 1 | 2 | 3 | 4, age: Age, hour: number) => (hour > 6 && hour < 18 ? 0 : realm === 1 ? [0.5, 0.35, 0.08, 0, 0, 0][age] : 0.45);
/** Somebody who fits the world and its age. */
export const folkOf = (realm: 1 | 2 | 3 | 4, age: Age, hour = 12): [SpriteKey, number, number] =>
  Math.random() < lit(realm, age, hour) ? NIGHT[realm] : realm === 2 ? PEOPLE[any(KINS)] : realm === 3 ? (Math.random() < 0.6 ? any(CLOUDS) : COURTIERS[any([1, 2, 3, 4] as const)]) : realm === 4 ? any(DIVERS) : age && Math.random() < KEEN[age] ? any(LATER[age]) : any(KINDS);
/** Everybody that `folkOf` can bring, without the lights. */
export const streetsOf = (realm: 1 | 2 | 3 | 4, age: Age): SpriteKey[] => (realm === 2 ? Object.values(PEOPLE) : realm === 3 ? [...CLOUDS, ...Object.values(COURTIERS)] : realm === 4 ? DIVERS : age ? LATER[age] : []).map(([k]) => k);
/** Lies along its way. Most designs count twice: towards the viewer and away. */
const rolls = (key: SpriteKey) => /^people\.(tram|ride|rail|craft)/.test(key);
const HOODED: [key: SpriteKey, variants: number, pace: number] = ["people.hooded", 3, 8];
const PUPIL: [key: SpriteKey, variants: number, pace: number] = ["people.pupil", 4, 16];
const PETS: SpriteKey[] = ["animal.cat", "animal.shiba", "animal.rabbit"];
/** Everybody who may turn up, so that their pictures are ready. */
export const FACES: [key: SpriteKey, variants: number][] = [...[...KINDS, ...GOODS.slice(0, 2), BUILDER, PUPIL, HOODED].map(([k, v]): [SpriteKey, number] => [k, v]), ...Object.values(ERRANDS).flatMap((e) => e.who), ...Object.values(NIGHT).slice(0, 1).map(([k, v]): [SpriteKey, number] => [k, v]), ["people.planter", 4], ["people.temari", 4], ...PETS.map((k): [SpriteKey, number] => [k, 1])];
const TILE = 18;
/** Tiles beside the middle of the road, so those who meet pass each other. */
const LANE = 0.2;
export const MOST = 150;

/** On foot, looking over a plot, in a caravan, on rails, or something that came out of a rift. */
type Gait = "field" | "play" | "walk" | "plan" | "caravan" | "tram" | "haunt" | "mob" | "errand" | "pet" | "stall" | "air" | "gift" | "foe" | "sail" | "shoal" | "steps";

export interface Passer {
  key: SpriteKey;
  variant: number;
  pace: number;
  path: number[];
  gait: Gait;
  /** Strolls between the houses, off the roads too. */
  yard: boolean;
  /** Step of the path, and how far along it is. */
  i: number;
  t: number;
  run: number;
  facing: number;
  /** Tiles that those in front are ahead at the start. */
  late?: number;
  /** The first tile of the path only says where they came from. */
  led?: boolean;
  /** Side quest that this pet belongs to. */
  favour?: number;
  /** What makes them the same person whenever they are asked, and where they live. */
  soul?: number;
  home?: number;
  /** The camera follows them, so they do not go home yet. */
  kept?: boolean;
  /** Building that goes up here, while it does. */
  site?: number;
}

const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** Residents who walk between homes, work and shops, and what rolls among them. They are only a picture of the town: the rules never look at them. */
export class Crowd {
  readonly all: Passer[] = [];
  private since = 0;
  private amount = 1;
  private hour = 12;

  /** Walks everybody. Returns false for somebody whose road is gone. */
  step(dt: number, town: Town, hour: number, near: (k: number) => boolean, busy: (id: number) => boolean, amount = 1): void {
    this.amount = amount;
    this.hour = hour;
    const awake = hour > 6 && hour < 20 ? 1 : 0.5;
    const want = town.pop >= 1 ? Math.ceil(Math.min(MOST, (11 + town.pop * 0.28) * awake) * amount * (town.city.events.some((e) => e.shut) ? 0.3 : 1)) : 0;
    if (!amount) for (let q = this.all.length - 1; q >= 0; q--) if (this.all[q].gait === "walk" || this.all[q].gait === "plan") this.all.splice(q, 1);
    const walkers = this.all.reduce((c, p) => c + (p.gait === "walk" ? 1 : 0), 0);
    if (walkers < want && Math.random() < 0.3) {
      const p = this.fresh(town, true, near);
      if (p) this.all.push(p);
    }
    this.since += dt;
    if (this.since > 0.7) {
      this.since = 0;
      this.special(town, near);
    }
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      p.run += p.pace * dt;
      if (p.gait === "pet") {
        if (!town.city.favours.list.some((f) => f.id === p.favour && !f.done)) this.all.splice(q, 1);
        continue;
      }
      if (p.site !== undefined) {
        if (busy(p.site)) continue;
        // The work is done, and the builders go home.
        const way = town.stroll(p.path[0]);
        if (!way) this.all.splice(q, 1);
        else {
          Object.assign(p, { path: way, i: 0, t: 0, yard: true, site: undefined });
          this.face(p, town.world.size);
        }
        continue;
      }
      if (p.late && p.late > 0) {
        p.late -= (p.pace * dt) / TILE;
        continue;
      }
      // A train passes.
      if (this.closed?.size && p.t > 0.2 && p.t < 0.45 && this.closed.has(p.path[p.i + 1]) && !this.closed.has(p.path[p.i])) continue;
      p.t += (p.pace * dt) / TILE;
      if (p.t < 1) continue;
      p.t -= 1;
      p.i++;
      if (p.gait === "walk" && (p.kept || walkers <= want)) this.extend(p, town, near);
      const ok = (k: number) => (p.yard ? town.canWalk(k) : town.isWayAt(k));
      if (p.i < p.path.length - 1 && ok(p.path[p.i + 1]) && ok(p.path[p.i])) {
        this.face(p, town.world.size);
        continue;
      }
      if (p.gait !== "walk") {
        const back = p.i >= p.path.length - 1 && this.goesOn(p, town);
        if (back) {
          // The tile before the turn stays in front, so that the turn itself is round.
          const way = [...p.path].reverse();
          if (p.led) way.pop();
          Object.assign(p, { path: [way[1], ...way], i: 1, led: true });
          this.face(p, town.world.size);
        } else this.all.splice(q, 1);
        continue;
      }
      const next = walkers > want ? null : this.fresh(town, false, near);
      if (next) this.all[q] = next;
      else this.all.splice(q, 1);
    }
  }

  /** Whoever is still in view gets a new way before the old one ends, and so does not stop or vanish. */
  private extend(p: Passer, town: Town, near: (k: number) => boolean): void {
    const last = p.path.length - 1;
    if (p.i !== last - 1 || (!p.kept && !near(p.path[last])) || (!p.kept && Math.random() < 0.08)) return;
    const goods = GOODS.some(([k]) => k === p.key) || rolls(p.key) || p.key === "people.palanquin";
    const more = (!goods && town.canWalk(p.path[last]) && town.stroll(p.path[last], p.path[last - 1])) || p.path.slice(-9).reverse();
    if (!goods) p.yard = true;
    const cut = Math.max(0, p.i - 1);
    p.path = [...p.path.slice(cut), ...more.slice(1)];
    p.i -= cut;
  }

  /** Builders with mallets come to a building that goes up, on the sides that can be seen. */
  build(id: number, tiles: number[], town: Town): void {
    if (!this.amount || this.all.reduce((c, p) => c + (p.site !== undefined ? 1 : 0), 0) > 24) return;
    const n = town.world.size;
    const here = new Set(tiles);
    const feet = tiles.flatMap((k) => [[k + 1, 0], [k + n, 1]]).filter(([k]) => !here.has(k) && town.canWalk(k));
    for (let q = Math.min(3, 1 + (tiles.length >> 1)); q > 0 && feet.length; q--) {
      const [[k, facing]] = feet.splice(Math.floor(Math.random() * feet.length), 1);
      const p = this.born("walk", BUILDER, [k, k], town);
      this.all.push(Object.assign(p, { site: id, facing, run: Math.random() * 12 }));
    }
  }

  private goesOn(p: Passer, town: Town): boolean {
    if (p.gait === "errand") return false;
    if (p.gait === "plan") return town.site() >= 0;
    if (p.gait === "caravan") return town.caravans.length > 0;
    return p.gait === "tram" ? town.rails.some((r) => r.includes(p.path[0])) : town.hasEvent(p.key === "fx.imp" ? "rift" : "leak");
  }

  /** Trams, caravans and unwelcome guests come by numbers of their own. */
  private special(town: Town, near: (k: number) => boolean): void {
    const age = ageOf(town.city);
    const count = (g: Gait) => this.all.reduce((c, p) => c + (p.gait === g ? 1 : 0), 0);
    const cars = town.rails.slice(0, 5).reduce((c, r) => c + Math.min(2, Math.ceil(r.length / 24)), 0);
    if (count("tram") < cars) {
      const path = any(town.rails);
      const p = this.born("tram", age ? [...RAILS[age]] : ["people.tram", 3, 17], Math.random() < 0.5 ? path : [...path].reverse(), town);
      p.i = Math.floor(Math.random() * Math.max(1, path.length - 2));
      this.face(p, town.world.size);
      this.all.push(p);
    }
    for (const f of town.city.favours.list)
      if (f.kind === "pet" && f.on && !f.done && !this.all.some((p) => p.favour === f.id)) this.all.push({ ...this.born("pet", [PETS[f.id % PETS.length], 1, 0], [f.at, f.at], town), favour: f.id });
    for (const e of town.errands.splice(0)) {
      if (count("errand") > 24) break;
      const path = town.route(e.from, e.to);
      if (!path || path.length < 3 || (e.kind !== "lord" && e.kind !== "trade" && !path.some(near))) continue;
      const { pace, who } = e.kind === "lord" ? { pace: 8, who: columnOf(town) } : ERRANDS[e.kind];
      who.forEach(([key, variants], q) => {
        const p = this.born("errand", [key, variants, pace], path, town);
        // One behind the other: whoever is further back leaves a little later.
        p.pace = pace;
        p.t = 0;
        p.late = q * (e.kind === "lord" ? 1.15 : 0.8);
        this.all.push(p);
      });
    }
    if (town.caravans.length && count("caravan") < Math.min(12, town.caravans.length * 3)) {
      const path = any(town.caravans);
      const back = Math.random() < 0.5 ? path : [...path].reverse();
      const beast = town.city.place === "moon" || Math.random() < 0.3;
      // A leader and two horses behind.
      for (let q = 0; q < 3 && back.length > 5; q++) {
        const p = this.born("caravan", q || !beast ? ["people.packhorse", 6, 11] : ["people.dwarf", 3, 11], back, town);
        [p.i, p.pace] = [2 - q, 11];
        this.face(p, town.world.size);
        this.all.push(p);
      }
    }
    // Plots that wait are looked over, so it shows that somebody is coming to build.
    if (this.amount && count("plan") < 4) {
      const at = town.site();
      const path = at >= 0 && near(at) ? this.prowl(town, at, 2) : null;
      if (path) this.all.push({ ...this.born("plan", BUILDER, path, town), yard: true });
    }
    // Angry people stand together in the square. On a strike it is twice as many.
    const angry = town.city.events.find((e) => e.kind === "protest" && !e.handled && e.at !== undefined);
    if (angry && near(angry.at!)) {
      for (let q = 0; q < 3 && count("mob") < (town.city.unrest.stage === 4 ? 28 : 14); q++) {
        const path = this.prowl(town, angry.at!, 3);
        if (path) this.all.push({ ...this.born("mob", [any(facesOf(realmOf(town.city.place))), 1, 5], path, town), yard: true });
      }
    } else if (!angry) for (let q = this.all.length - 1; q >= 0; q--) if (this.all[q].gait === "mob") this.all.splice(q, 1);
    const rift = town.city.events.find((e) => (e.kind === "rift" || e.kind === "leak") && !e.handled && e.at !== undefined);
    if (rift && count("haunt") < 7 && near(rift.at!)) {
      const path = this.prowl(town, rift.at!);
      if (path) this.all.push({ ...this.born("haunt", rift.kind === "rift" ? ["fx.imp", 3, 12] : ["animal.wisp", 2, 9], path, town), yard: true });
    }
  }

  /** A wandering way around a tile. */
  private prowl(town: Town, at: number, wide = 4): number[] | null {
    const n = town.world.size;
    let here = at + Math.floor(Math.random() * (2 * wide + 1) - wide) + n * Math.floor(Math.random() * (2 * wide + 1) - wide);
    if (!town.canWalk(here)) return null;
    const path = [here];
    let way = any([1, -1, n, -n]);
    for (let q = 0; q < 14; q++) {
      if (Math.random() < 0.4) way = any([1, -1, n, -n]);
      const k = here + way;
      if (!town.canWalk(k) || town.world.level[k] !== town.world.level[here] || k === path[path.length - 2]) {
        way = any([1, -1, n, -n]);
        continue;
      }
      path.push((here = k));
    }
    return path.length > 3 ? path : null;
  }

  /** Most of them walk where somebody looks. */
  private fresh(town: Town, anywhere: boolean, near: (k: number) => boolean): Passer | null {
    const { trips } = town;
    if (!trips.length || Math.random() < 0.45) {
      let from = -1;
      for (let q = 0; q < 6 && (from < 0 || !near(from)); q++) from = town.yardOf();
      const path = from < 0 ? null : town.stroll(from);
      if (path) return this.start({ ...this.born("walk", this.who(town), path, town), yard: true }, anywhere, town);
    }
    let path = any(trips);
    for (let q = 0; q < 5 && path && !near(path[path.length >> 1]); q++) path = any(trips);
    if (!path || path.length < 3 || path.some((k) => !town.isRoadAt(k))) return null;
    const dice = Math.random();
    const age = ageOf(town.city);
    const who: [SpriteKey, number, number] = town.city.place === "sky" && dice < 0.22 ? [`people.craft${any(settled(town.city.heaven))}0`, 4, 20] : age && dice < 0.3 + age * 0.06 ? [...RIDES[age]] : dice < 0.14 && town.staff.work > 6 ? any(GOODS) : !age && dice > 0.93 && town.open("building.kago") ? ["people.palanquin", 2, 15] : this.who(town);
    return this.start(this.born("walk", who, Math.random() < 0.5 ? [...path].reverse() : path, town), anywhere, town);
  }

  /** One of the townsfolk, from this world or the other. */
  private who(town: Town): [SpriteKey, number, number] {
    const realm = realmOf(town.city.place);
    if (Math.random() < lit(realm, ageOf(town.city), this.hour)) return NIGHT[realm];
    if (town.city.place === "moon" && Math.random() < 0.75) return PEOPLE[any(KINS)];
    if (town.city.place === "deep") return any(DIVERS);
    if (town.city.place === "sky" && Math.random() < 0.85) return Math.random() < 0.5 ? any(CLOUDS) : COURTIERS[any(settled(town.city.heaven))];
    if (Math.random() < Math.min(0.5, (town.city.life.cult - 25) / 130)) return HOODED;
    let dice = Math.random();
    for (const q of KINS) if ((dice -= town.kinShare(q)) < 0) return PEOPLE[q];
    if (town.open("building.school") + town.open("building.academy") && Math.random() < 0.14) return PUPIL;
    const age = ageOf(town.city);
    return age && Math.random() < KEEN[age] ? any(LATER[age]) : any(KINDS);
  }

  private born(gait: Gait, [key, variants, pace]: [SpriteKey, number, number], path: number[], town: Town): Passer {
    const p: Passer = { key, gait, variant: Math.floor(Math.random() * variants), pace: pace * (0.9 + Math.random() * 0.25), path, yard: false, i: 0, t: 0, run: 0, facing: 0 };
    this.face(p, town.world.size);
    return p;
  }

  private start(p: Passer, anywhere: boolean, town: Town): Passer {
    if (anywhere) p.i = Math.floor(Math.random() * (p.path.length - 1));
    this.face(p, town.world.size);
    return p;
  }

  private face(p: Passer, n: number): void {
    const d = p.path[p.i + 1] - p.path[p.i];
    if (rolls(p.key)) {
      // What rolls lies along its way, with the ox or the nose in front.
      if (!d) return;
      if (p.key.startsWith("people.craft")) return void (p.facing = Math.abs(d) === 1 ? 0 : 1);
      const half = p.key.startsWith("people.ride") ? 4 : 3;
      p.facing = Math.abs(d) === 1 ? 0 : 1;
      p.variant = (p.variant % half) + (d < 0 ? half : 0);
      return;
    }
    // Down-right and up-right are to the right on screen.
    p.facing = d === 1 || d === -n ? 1 : 0;
  }

  /** Place in tiles, and height in pixels. */
  at(p: Passer, town: Town): [x: number, y: number, lift: number] {
    const n = town.world.size;
    if (p.gait === "pet") return [(p.path[0] % n) + 0.5, Math.floor(p.path[0] / n) + 0.5, town.world.level[p.path[0]] * LEVEL_H];
    if (p.site !== undefined) {
      // Close to the wall.
      const k = p.path[0];
      return [(k % n) + (p.facing ? 0.5 : 0.25), Math.floor(k / n) + (p.facing ? 0.25 : 0.5), town.world.level[k] * LEVEL_H];
    }
    const [a, b] = [p.path[p.i], p.path[p.i + 1]];
    const { level } = town.world;
    const lift = (level[a] + (level[b] - level[a]) * p.t) * LEVEL_H;
    const [x, y] = along(n, p.path[p.i - 1] ?? null, a, b, p.path[p.i + 2] ?? null, p.t, p.gait === "tram" ? 0 : LANE);
    return [x, y, Math.round(lift)];
  }

  /** Level crossings where a train passes. */
  closed: ReadonlySet<number> | null = null;

  clear(): void {
    this.all.length = 0;
  }
}
