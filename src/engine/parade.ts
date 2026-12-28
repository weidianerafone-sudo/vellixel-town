import { COSTUMED, defOf, footprintOf, MOVERS, type SpriteKey } from "../art/registry";
import { LEVEL_H } from "../art/iso";
import type { Season } from "../art/palette";
import type { Age } from "../city/eras";
import { MOUNT_STATS, type Realm } from "../joy/goods";
import { joyOf, riding } from "../joy/joy";
import { revelOf, type Glitter, type Revel } from "../joy/revels";
import { tilesUnder } from "../world/edit";
import { standing } from "../world/place";
import { isOver, linkedMetros, LOW_TRACK, meets, railAt, rowOf, STATION, tracksOf } from "../world/rails";
import { isWay, isWet, Mat, type Placed, type World } from "../world/types";
import { folkOf, type Passer } from "./crowd";
import { Hands } from "./hands";
import { Flyers } from "./flyers";
import { Sailors } from "./sailors";
import { along } from "./way";

/**
 * What moves through the streets besides the residents of a town: trains on the tracks above, vehicles of every age and world,
 * riders, the guests and stalls of a festival, the yearly beast, and on free islands all the people too.
 * It only reads the island. Nothing in here is part of a save.
 */

type Box = { x0: number; y0: number; x1: number; y1: number };
export interface Extra extends Passer {
  /** Place in tiles, and height in pixels. */
  spot: [x: number, y: number, lift: number];
  box?: Box;
  /** Flies in front of everything. */
  air?: boolean;
  /** Frame that shows, where that is not the walk. */
  frame?: number;
  /** Runs above everything on its tile. */
  over?: boolean;
  /** Runs in a tunnel. */
  deep?: boolean;
  /** Train that somebody placed: its object on the island. */
  owner?: number;
  /** Tile of a gift. */
  gift?: number;
  /** Tile of a shoal of fish. */
  net?: number;
  life?: number;
  drift?: [x: number, y: number, up: number];
  /** On a platform or its stairs: the way, and the road it leads to. */
  steps?: Step[];
  on?: number;
  /** Seconds that a guest stays at the stalls. */
  stay?: number;
}
export interface Scene {
  realm: Realm;
  age: Age;
  hour: number;
  season: Season;
  /** 0 for nobody, 1 for the usual crowd. */
  amount: number;
  revel: Revel | null;
  /** A town brings its own residents. */
  town: boolean;
  near: (k: number) => boolean;
  /** Too little power: trains crawl. */
  dim?: boolean;
}
interface Train { deep: boolean; cars: Extra[]; type: number; w: Realm; trail: number[]; next: number; /** The tile after the next one. */ then: number; t: number; wait: number; stopped: number; stuck: number; owner?: number }
interface Net { tiles: Set<number>; stations: number[]; w: Realm; deep: boolean; /** Laid for the fast train. */ fast?: boolean }

/** A point in tiles, and its height in pixels. */
type Step = [x: number, y: number, z: number];
/** Way from the platform down to the street, and the road tiles beside it. */
interface Quay { steps: Step[]; doors: number[]; box: Extra["box"]; along: boolean }
function quayOf(world: World, o: Placed, under: number[]): Quay {
  const n = world.size;
  const [w, d] = footprintOf(o.key, o.facing);
  const [x0, y0] = [under[0] % n, Math.floor(under[0] / n)];
  const ground = world.level[under[0]] * LEVEL_H;
  // As it lies in its picture, in sixteenths of a tile.
  const high = o.key.endsWith(".station");
  const way: Step[] = high ? [[20, 20, 30], [8, 21, 30], [8, 27, 30], [46, 27, 3], [51, 27, 0]] : [[12, 19, 5], [39, 24, 5], [39, 34, 0]];
  const steps = way.map(([a, b, z]): Step => { const [i, j] = w > d ? [a, b] : [b, a]; return [x0 + i / 16, y0 + j / 16, ground + z]; });
  const doors: number[] = [];
  for (let i = 0; i < w; i++) for (const k of [under[0] + i - n, under[0] + i + d * n]) if (isWay(world.mat[k])) doors.push(k);
  for (let j = 0; j < d; j++) for (const k of [under[0] + j * n - 1, under[0] + j * n + w]) if (isWay(world.mat[k])) doors.push(k);
  const [ex, ey] = steps[steps.length - 1];
  const far = (k: number) => Math.hypot((k % n) + 0.5 - ex, Math.floor(k / n) + 0.5 - ey);
  doors.sort((a, b) => far(a) - far(b));
  return { steps, doors: doors.slice(0, 1), box: { x0: x0 + w, y0: y0 + d, x1: x0 + w + 0.1, y1: y0 + d + 0.1 }, along: w <= d };
}

const SHELTER = /^transit\.[1-4]\.shelter$/;
const COACH: Record<2 | 3 | 4, SpriteKey> = { 2: "people.fleet2snailbus" as SpriteKey, 3: "people.fleet3starbus" as SpriteKey, 4: "people.fleet4whalebus" as SpriteKey };
const TILE = 18;
const SPEED = [1.9, 2.7, 3.3, 5];
const CARS = [3, 3, 4, 5];
const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const blank = { t: 0, i: 0, run: 0, yard: false, path: [] as number[] };

const fleet = (w: Realm, ...of: string[]) => of.map((k) => `people.fleet${w}${k}` as SpriteKey);
/** Vehicles that belong to a time or a world, with their speed. */
const JAPAN: Record<Age, SpriteKey[]> = {
  0: [...fleet(1, "oxcart", "norimono"), "people.palanquin", "people.rickshaw", "people.packhorse", "people.rider"],
  1: [...fleet(1, "bicycle", "oxcart"), "people.rickshaw", "people.ride1"],
  2: [...fleet(1, "bicycle", "trike", "scooter", "taxi"), "people.ride2"],
  3: [...fleet(1, "scooter", "taxi", "decker", "bicycle"), "people.ride3"],
  4: [...fleet(1, "scooter", "taxi", "decker", "bicycle"), "people.ride4"],
  5: [...fleet(1, "pod", "taxi", "decker"), "people.ride5"],
};
const BEYOND: Record<2 | 3 | 4, SpriteKey[]> = {
  2: MOVERS.filter((k) => k.startsWith("people.fleet2")), 3: MOVERS.filter((k) => k.startsWith("people.fleet3")), 4: MOVERS.filter((k) => k.startsWith("people.fleet4")),
};
const paceOf = (key: SpriteKey) => (/oxcart|norimono|palanquin|snail|treant|whalebus|skychair|gondola/.test(key) ? 11 : /rickshaw|packhorse|frog|balloon|capsule/.test(key) ? 16 : /ride[1-5]|taxi|decker|pod|scooter|thunder|broom/.test(key) ? 32 : 23);
export const vehiclesOf = (realm: Realm, age: Age) => (realm === 1 ? JAPAN[age] : BEYOND[realm]);

/** What a thing means to the streets. An island has thousands of things of a few hundred kinds, so each kind is looked at once. */
const kinds = new Map<string, { alive: boolean; craft: boolean; plant: boolean; rail: Realm | 0; tube: Realm | 0; station: Realm | 0; house: boolean }>();
function kindOf(key: string) {
  let k = kinds.get(key);
  if (!k)
    kinds.set(key, (k = {
      alive: /^(people|animal)\./.test(key),
      craft: /^people\.sky\d\d$/.test(key),
      plant: /^(tree|nature)\./.test(key),
      rail: Number(/^rail\.([1-4])(\.span|\.fast|\.ground)?$/.exec(key)?.[1] ?? 0) as Realm | 0,
      tube: Number(/^rail\.([1-4])\.tube$/.exec(key)?.[1] ?? 0) as Realm | 0,
      station: Number(STATION.exec(key)?.[1] ?? 0) as Realm | 0,
      house: /^(building|ages|kingdom|cloud|deep|renew|zoo|waterpark|rides|ranch|fishing|tide|dining|transit|job|care|air|grid)\./.test(key),
    }));
  return k;
}

export class Parade {
  readonly all: Extra[] = [];
  private world!: World;
  private version = -1;
  private waited = 0;
  private trains: Train[] = [];
  /** Tiles of the fast track. */
  private swift = new Set<number>();
  private nets: Net[] = [];
  /** How high the track runs on each tile. */
  private high = new Map<number, number>();
  /** Road tiles at the feet of buildings, and those at stations. */
  private doors: number[] = [];
  private halls: number[] = [];
  /** Tiles of road on the island: a small square never fills up. */
  private roads = 0;
  private full = new Uint8Array(0);
  private back = new Int32Array(0);
  private seen = new Int32Array(0);
  private stamp = 0;
  /** Middle of the festival, and how far every road tile is from it. */
  private hub = -1;
  private far = new Int32Array(0);
  private feast = "";
  private stalls: Extra[] = [];
  private hands = new Hands(this.all);
  readonly sailors = new Sailors(this.all);
  readonly flyers = new Flyers(this.all, (k, s) => this.getOff(k, s, 4));
  /** Tiles where something grows. */
  private grown = new Set<number>();
  /** Seconds until the next rocket of a summer night, and how many are left of this show. */
  private fuse = 6;
  private rockets = 0;
  private since = 0;
  private sparkle = 0;
  /** Trains on the island that run instead of standing still. */
  readonly adopted = new Set<number>();

  use(world: World): void {
    this.world = world;
    this.clear();
  }
  clear(): void {
    this.all.length = 0;
    this.trains = [];
    this.lines = [];
    this.nets = [];
    this.stalls = [];
    this.hands.clear();
    this.fresh = true;
    this.later = [];
    this.sailors.clear();
    this.flyers.clear();
    this.adopted.clear();
    this.feast = "";
    this.version = -1;
  }

  /** Guests in costume who are all on their way at once, because a wish of the festival came true. */
  crowdIn = 0;

  /** Where a festival of this island would be held. */
  plaza(): number {
    return this.middle();
  }
  get square(): number {
    return this.hub;
  }

  step(dt: number, version: number, s: Scene): void {
    // Reading the whole island again waits a few frames, so that it does not fall together with the work of a new day.
    if (version !== this.version && (this.version < 0 || ++this.waited > 4)) this.learn(version);
    else this.later.shift()?.();
    this.party(s.revel, s.realm);
    if (!s.revel) this.crowdIn = 0;
    this.rails(dt, s);
    this.climb(dt);
    if (dt) this.buses(dt, s);
    this.streets(dt, s);
    this.air(dt, s);
    if (dt) this.hands.step(dt, this.world, this.doors, s);
    this.sailors.step(dt, s);
    this.flyers.step(dt, s);
    this.presents();
    this.beast(s.realm);
  }

  /** Reads roads, doors and tracks after the island changed. */
  private fresh = true;
  private later: (() => void)[] = [];
  private learn(version: number): void {
    this.version = version;
    this.waited = 0;
    const { world } = this;
    this.roads = 0;
    for (const m of world.mat) if (isWay(m)) this.roads++;
    const n = world.size;
    if (this.full.length !== n * n) {
      this.full = new Uint8Array(n * n);
      this.back = new Int32Array(n * n);
      this.seen = new Int32Array(n * n);
      this.far = new Int32Array(n * n);
      this.stamp = 0;
    } else this.full.fill(0);
    this.grown.clear();
    this.swift.clear();
    const doors = new Set<number>();
    const halls = new Set<number>();
    const track = new Map<number, Realm>();
    const tunnel = new Map<number, Realm>();
    const stops: number[] = [];
    this.quays.clear();
    const shelters: number[][] = [];
    const metros = linkedMetros(world);
    const placed: Placed[] = [];
    for (const o of world.objects) {
      const kind = kindOf(o.key);
      if (kind.alive) {
        if (kind.craft) placed.push(o);
        continue;
      }
      if (kind.plant) this.grown.add(Math.floor(o.y) * n + Math.floor(o.x));
      const under = tilesUnder(world, o);
      if (kind.rail) {
        for (const k of under) track.set(k, kind.rail);
        if (o.key.endsWith(".fast")) for (const k of under) this.swift.add(k);
        if (!isOver(o.key) && !LOW_TRACK.test(o.key)) for (const k of under) this.full[k] = 1;
        else if (LOW_TRACK.test(o.key)) for (const k of under) this.grown.add(k);
        continue;
      }
      if (kind.tube) {
        for (const k of under) tunnel.set(k, kind.tube);
        continue;
      }
      for (const k of under) this.full[k] = 1;
      const [w, d] = footprintOf(o.key, o.facing);
      if (SHELTER.test(o.key)) shelters.push(under);
      const { station } = kind;
      if (station) {
        // The track runs along the back of the platform.
        const row = rowOf(world, o);
        for (const k of row) track.set(k, station);
        stops.push(row[row.length >> 1]);
        this.quays.set(row[row.length >> 1], quayOf(world, o, under));
      }
      if (w * d < 4 || !kind.house) continue;
      const first = under[0];
      if (first === undefined) continue;
      for (let i = 0; i < w; i++) for (const k of [first + i - n, first + i + d * n]) if (isWay(world.mat[k])) (station || metros.has(o.id) ? halls : doors).add(k);
      for (let j = 0; j < d; j++) for (const k of [first + j * n - 1, first + j * n + w]) if (isWay(world.mat[k])) (station || metros.has(o.id) ? halls : doors).add(k);
    }
    this.doors = [...doors];
    this.halls = [...halls];
    this.busStops = shelters.flatMap((under) => under.flatMap((k) => [k + n, k + 1, k - 1, k - n]).find((k) => isWay(world.mat[k])) ?? []);
    const first = this.fresh;
    this.fresh = false;
    this.later = [() => this.hands.learn(world, (k) => !this.full[k] && !this.grown.has(k) && !isWet(world.mat[k]) && !isWay(world.mat[k]) && world.mat[k] !== Mat.Paddy), () => this.sailors.learn(world, this.full), () => this.flyers.learn(world)];
    // On a new island everything has to be known at once, later one part a frame is enough.
    if (first) for (const part of this.later.splice(0)) part();
    this.high = tracksOf(world);
    this.nets = [...this.link(track, stops), ...this.link(tunnel, [...metros.values()], true)];
    this.plant(placed);
    // Whoever walks on a road that is gone leaves.
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      if (p.path.length && p.gait === "walk" && !p.path.every((k) => isWay(world.mat[k]))) this.all.splice(q, 1);
    }
    this.feast = "";
  }

  private link(track: Map<number, Realm>, stops: number[], deep = false): Net[] {
    const { size: n } = this.world;
    const left = new Set(track.keys());
    const nets: Net[] = [];
    for (const from of track.keys()) {
      if (!left.delete(from)) continue;
      const tiles = new Set([from]);
      for (const k of tiles) for (const d of [1, -1, n, -n]) if (track.has(k + d) && (deep || meets(this.world, this.high, k, k + d)) && left.delete(k + d)) tiles.add(k + d);
      nets.push({ tiles, stations: stops.filter((k) => tiles.has(k)), w: track.get(from)!, deep, fast: !deep && [...tiles].filter((k) => this.swift.has(k)).length * 2 > tiles.size });
    }
    return nets;
  }

  // Trains

  private plant(placed: Placed[]): void {
    const n = this.world.size;
    this.adopted.clear();
    const keep: Train[] = [];
    const wants: { net: Net; owner?: number; type: number; w: Realm; at: number; variant: number }[] = [];
    for (const o of placed) {
      const at = Math.floor(o.y) * n + Math.floor(o.x);
      const net = this.nets.find((q) => !q.deep && q.tiles.has(at));
      if (net) wants.push({ net, owner: o.id, w: Number(o.key[10]) as Realm, type: Number(o.key[11]), at, variant: o.variant });
    }
    for (const net of this.nets) if (net.stations.length && net.tiles.size >= 6) for (let q = 0; q < Math.min(3, 1 + Math.floor(net.tiles.size / 45)); q++) wants.push({ net, w: net.w, type: -1, at: net.stations[q % net.stations.length], variant: q });
    const old = [...this.trains];
    for (const w of wants.slice(0, 14)) {
      const i = old.findIndex((t) => t.owner === w.owner && t.w === w.w && t.deep === w.net.deep && t.trail.every((k) => w.net.tiles.has(k)) && w.net.tiles.has(t.next));
      if (i >= 0) keep.push(...old.splice(i, 1));
      else keep.push({ deep: w.net.deep, cars: [], type: w.type, w: w.w, trail: [w.at], next: this.onward(w.net, w.at, null), then: -1, t: 0, wait: keep.length * 1.5, stopped: 0, stuck: 0, owner: w.owner });
      if (w.owner !== undefined) this.adopted.add(w.owner);
    }
    const gone = new Set(old.flatMap((t) => t.cars));
    for (let q = this.all.length - 1; q >= 0; q--) if (gone.has(this.all[q])) this.all.splice(q, 1);
    this.trains = keep.filter((t) => t.next >= 0);
  }

  /** The next tile: straight on where that is possible. -1 at the end of the line. */
  private onward(net: Net, at: number, from: number | null): number {
    const n = this.world.size;
    const open = [1, n, -1, -n].map((d) => at + d).filter((k) => k !== from && net.tiles.has(k) && (net.deep || meets(this.world, this.high, at, k)));
    if (!open.length) return -1;
    const straight = from === null ? undefined : open.find((k) => k - at === at - from);
    return straight !== undefined && (open.length === 1 || Math.random() < 0.6) ? straight : any(open);
  }

  /** Level crossings with a train on them or close by. Whoever comes there waits. */
  readonly closed = new Set<number>();

  private rails(dt: number, s: Scene): void {
    const n = this.world.size;
    const { level } = this.world;
    const busy = new Map<number, Train>();
    for (const t of this.trains) for (const k of t.trail) busy.set(t.deep ? -k : k, t);
    this.closed.clear();
    for (const t of this.trains) if ((this.high.get(t.next) ?? 0) < 0 && !t.deep) {
      for (const k of t.trail) this.closed.add(k);
      if (t.wait < 0.6) this.closed.add(t.next).add(t.then);
    }
    for (const t of this.trains) {
      const net = this.nets.find((q) => q.deep === t.deep && q.tiles.has(t.trail[0]));
      if (!net) continue;
      const type = t.type >= 0 ? t.type : net.fast ? 3 : t.w === 1 ? [0, 0, 1, 2, 2, 3][s.age] : net.tiles.size < 16 ? 0 : net.tiles.size < 30 ? 1 : net.tiles.size < 60 ? 2 : 3;
      const cars = Math.max(1, Math.min(CARS[type], Math.floor(net.tiles.size / 4)));
      const key = `people.sky${t.w}${type}` as SpriteKey;
      while (t.cars.length > cars) this.all.splice(this.all.indexOf(t.cars.pop()!), 1);
      while (t.cars.length < cars) {
        const paint = t.cars[0] ? Math.floor(t.cars[0].variant / 3) : Math.floor(Math.random() * (defOf(key).variants / 3));
        const c: Extra = { ...blank, key, variant: paint * 3, pace: 20, gait: "tram", facing: 0, spot: [0, 0, 0], owner: t.owner };
        t.cars.push(c);
        this.all.push(c);
      }
      const long = (cars - 1) * 3 + 2;
      if (dt) {
        if (t.wait > 0) t.wait -= dt;
        else {
          const other = busy.get(t.deep ? -t.next : t.next);
          if (other && other !== t && t.t === 0) {
            if ((t.stuck += dt) > 2.5) this.turnBack(t, net);
          } else {
            t.stuck = 0;
            t.t += dt * SPEED[type] * (net.fast ? 1.5 : 1) * (s.dim && (s.realm !== 1 || s.age > 1) ? 0.45 : 1);
          }
        }
        while (t.t >= 1) {
          t.t -= 1;
          t.trail.unshift(t.next);
          if (t.trail.length > long) t.trail.length = long;
          t.stopped++;
          const next = net.tiles.has(t.then) ? t.then : this.onward(net, t.trail[0], t.trail[1] ?? null);
          if (next < 0) {
            this.turnBack(t, net);
            break;
          }
          t.next = next;
          t.then = this.onward(net, next, t.trail[0]);
          if (net.stations.includes(t.trail[0]) && t.stopped > 5) {
            [t.wait, t.stopped, t.t] = [2.2, 0, 0];
            this.alight(t.trail[0], s);
            break;
          }
        }
      }
      t.cars.forEach((c, i) => {
        c.key = key;
        const { x, y, z, over, dx, dy } = this.onTrack(t, i * 2);
        c.spot = [x, y, z];
        // On the high track, and down in a tunnel, nothing that stands there hides it.
        c.over = t.deep || over;
        c.deep = t.deep;
        const ahead = dx ? dx > 0 : dy > 0;
        const part = cars === 1 ? (ahead ? 1 : 2) : i === 0 ? (ahead ? 1 : 2) : i === cars - 1 ? (ahead ? 2 : 1) : 0;
        c.facing = dx ? 0 : 1;
        // On a slant it shows its side, or its nose.
        const slant = !dx || !dy ? 0 : dx > 0 === dy > 0 ? 12 : 6;
        c.variant = (Math.floor(c.variant / 3) % 2) * 3 + part + slant;
        c.run += dt * 20;
      });
    }
  }

  /** Where a train is, `back` tiles behind its head, and which way it goes there. Bends are cut, as the track is. */
  private onTrack(t: Train, back: number): { x: number; y: number; z: number; over: boolean; dx: number; dy: number; at: number } {
    const n = this.world.size;
    const { level } = this.world;
    const way = [t.next, ...t.trail];
    const step = (a: number, b: number): [number, number] => (a < 0 || b < 0 || a === b ? [0, 0] : [Math.sign((b % n) - (a % n)), Math.sign(Math.floor(b / n) - Math.floor(a / n))]);
    const sides = (i: number) => {
      let out = step(way[i], i ? way[i - 1] : t.then);
      let into = step(way[i + 1] ?? -1, way[i]);
      if (!out[0] && !out[1]) out = into;
      if (!into[0] && !into[1]) into = out;
      return { into, out, long: into[0] === out[0] && into[1] === out[1] ? 1 : Math.SQRT1_2 };
    };
    let i = t.t < 0.5 ? 1 : 0;
    let u = t.t < 0.5 ? t.t + 0.5 : t.t - 0.5;
    let at = sides(i);
    while (back > u * at.long && i < way.length - 1) {
      back -= u * at.long;
      at = sides(++i);
      u = 1;
    }
    u = Math.max(0.5 * +(i === way.length - 1), u - back / at.long);
    const k = way[i];
    const { into, out } = at;
    const mix = (from: number, to: number) => 0.5 - (from / 2) * (1 - u) + (to / 2) * u;
    const [a, b, q] = u < 0.5 ? [way[i + 1] ?? k, k, u + 0.5] : [k, i ? way[i - 1] : t.then >= 0 ? t.then : k, u - 0.5];
    const rail = t.deep ? 1 : railAt(this.high, a, b, q);
    return {
      x: (k % n) + mix(into[0], out[0]), y: Math.floor(k / n) + mix(into[1], out[1]), z: Math.round((level[a] + (level[b] - level[a]) * q) * LEVEL_H + rail),
      over: (this.high.get(a) ?? 0) > 0 || (this.high.get(b) ?? 0) > 0, dx: into[0] + out[0], dy: into[1] + out[1], at: Math.max(0, i - 1),
    };
  }

  private turnBack(t: Train, net: Net): void {
    // Its last car leads now, from where it stands.
    t.trail.length = Math.min(t.trail.length, this.onTrack(t, (t.cars.length - 1) * 2).at + 1);
    const [a, b] = [t.trail[t.trail.length - 1], t.trail[t.trail.length - 2]];
    t.trail.reverse();
    t.next = this.onward(net, a, b ?? null);
    if (t.next < 0) t.next = b ?? a;
    t.then = t.next === a ? -1 : this.onward(net, t.next, a);
    [t.t, t.wait, t.stuck] = [0, 1.2, 0];
  }

  /** Where people get on and off at each stop, by the tile where the train halts. */
  private quays = new Map<number, Quay>();
  /** Some passengers leave the train, go down the stairs and walk into town, and others come to get on. */
  private alight(at: number, s: Scene): void {
    const quay = this.quays.get(at);
    if (!quay || !s.amount || !s.near(at)) return;
    const door = quay.doors.length ? any(quay.doors) : -1;
    const crowd = 3 + Math.floor(Math.random() * 3);
    for (let q = 0; q < crowd; q++) {
      const on = q > 2;
      const [key, variants, pace] = this.guest(s);
      // They leave by different doors of the train, and keep their distance on the stairs.
      const [[x, y, z], ...rest] = quay.steps;
      const from: Step = [x + (quay.along ? 0 : (q % 3) * 0.55), y + (quay.along ? (q % 3) * 0.55 : 0), z];
      const steps = [from, ...rest];
      const p = this.walker([key, variants, pace], [at]);
      Object.assign(p, { gait: "steps", steps: on ? steps.reverse() : steps, t: -q * 0.7, spot: steps[0], box: quay.box, on: on ? -1 : door });
      this.all.push(p);
    }
  }

  /** Those on the platforms and the stairs. */
  private climb(dt: number): void {
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      if (p.gait !== "steps" || !p.steps) continue;
      if (p.t < 0) {
        p.t += dt;
        continue;
      }
      const [a, b] = [p.steps[p.i], p.steps[p.i + 1]];
      if (!b) {
        // Down on the street. Whoever has somewhere to go walks on, and the others are at their door.
        const path = p.on !== undefined && p.on >= 0 ? this.route(p.on, any(this.doors) ?? -1) : null;
        if (path) this.all[q] = this.walker([p.key, defOf(p.key).variants, p.pace], path), (this.all[q].variant = p.variant);
        else this.all.splice(q, 1);
        continue;
      }
      const long = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1]));
      p.t += (p.pace * dt) / TILE / long;
      p.run += p.pace * dt;
      const u = Math.min(1, p.t);
      p.spot = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.round(a[2] + (b[2] - a[2]) * u)];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy > 0 ? 0 : 1;
      if (p.t >= 1) [p.t, p.i] = [0, p.i + 1];
    }
  }

  // Buses

  /** Road tiles in front of the coach shelters. */
  private busStops: number[] = [];
  private lines: { who: Extra; to: number }[] = [];
  /** Buses go from stop to stop as long as roads join them. People get off at each. */
  private buses(dt: number, s: Scene): void {
    for (let q = this.lines.length - 1; q >= 0; q--) {
      const b = this.lines[q];
      const on = this.all.includes(b.who);
      if (on && this.busStops.includes(b.to)) continue;
      if (on) {
        this.all.splice(this.all.indexOf(b.who), 1);
        this.lines.splice(q, 1);
        continue;
      }
      // It has arrived, or its road is gone.
      const here = b.who.path[b.who.path.length - 1];
      if (here === b.to && s.near(here)) this.getOff(here, s, 3);
      this.lines.splice(q, 1);
      if (here === b.to) this.send(here, b.who, s);
    }
    if (this.busStops.length > 1 && s.amount && this.lines.length < Math.min(8, this.busStops.length)) this.send(any(this.busStops), null, s);
  }
  private send(from: number, old: Extra | null, s: Scene): void {
    const next = this.busStops.filter((k) => k !== from);
    const to = any(next);
    const path = this.route(from, to);
    if (!path) return;
    const key = s.realm === 1 ? (["people.fleet1oxcart", "people.ride1", "people.fleet1decker", "people.fleet1decker", "people.fleet1decker", "people.fleet1pod"] as SpriteKey[])[s.age] : COACH[s.realm];
    const who = this.walker([key, defOf(key).variants, 24], path);
    who.gait = "caravan";
    if (old?.key === key) who.variant = old.variant % 4;
    // It waits a moment, while people get on and off.
    if (old) who.t = -3;
    who.spot = old?.spot ?? [(from % this.world.size) + 0.5, Math.floor(from / this.world.size) + 0.5, this.world.level[from] * LEVEL_H];
    this.look(who);
    this.all.push(who);
    this.lines.push({ who, to });
  }
  /** People who step out of a bus or a plane, and walk into town. */
  getOff(k: number, s: Scene, n: number): void {
    for (let q = 0; q < n; q++) {
      const path = this.route(k, any(this.doors) ?? -1);
      if (!path) continue;
      const p = this.walker(this.guest(s), path);
      p.t = -q * 0.5;
      p.spot = [(k % this.world.size) + 0.5, Math.floor(k / this.world.size) + 0.5, this.world.level[k] * LEVEL_H];
      this.all.push(p);
    }
  }

  // Streets

  /** Shortest way along the roads, or null. */
  private route(from: number, to: number): number[] | null {
    if (from === undefined || to === undefined || from < 0 || to < 0 || from === to) return null;
    const { size: n, mat, level } = this.world;
    const mark = ++this.stamp;
    const queue = [from];
    this.seen[from] = mark;
    this.back[from] = -1;
    for (let q = 0; q < queue.length && q < 7000; q++) {
      const k = queue[q];
      if (k === to) {
        const path: number[] = [];
        for (let m = k; m >= 0; m = this.back[m]) path.push(m);
        return path.length > 2 ? path.reverse() : null;
      }
      for (const d of [1, -1, n, -n]) {
        const m = k + d;
        if (this.seen[m] === mark || !isWay(mat[m]) || mat[m] === Mat.Rail || Math.abs(level[m] - level[k]) > 1) continue;
        this.seen[m] = mark;
        this.back[m] = k;
        queue.push(m);
      }
    }
    return null;
  }

  private guest(s: Scene): [SpriteKey, number, number] {
    // Every wish that came true draws more people in costume.
    if (s.revel && Math.random() < Math.min(0.92, s.revel.dress + (joyOf(this.world).plan?.done.length ?? 0) * 0.16)) {
      const key = any(COSTUMED);
      return [key, defOf(key).variants, 11];
    }
    return folkOf(s.realm, s.age, s.hour);
  }

  private walker([key, variants, pace]: [SpriteKey, number, number], path: number[]): Extra {
    const v = variants || defOf(key).variants;
    const p: Extra = { ...blank, key, gait: "walk", variant: Math.floor(Math.random() * v), pace: pace * (0.9 + Math.random() * 0.25), path, facing: 0, spot: [0, 0, 0] };
    this.look(p);
    return p;
  }

  private look(p: Extra): void {
    const n = this.world.size;
    const d = p.path[p.i + 1] - p.path[p.i];
    if (!d) return;
    if (/^people\.ride[1-5]/.test(p.key)) {
      p.facing = Math.abs(d) === 1 ? 0 : 1;
      p.variant = (p.variant % 4) + (d < 0 ? 4 : 0);
    } else if (/^people\.(fleet|craft|seacoach|seasled)/.test(p.key)) p.facing = Math.abs(d) === 1 ? 0 : 1;
    else p.facing = d === 1 || d === -n ? 1 : 0;
  }

  private streets(dt: number, s: Scene): void {
    const n = this.world.size;
    const { level, mat } = this.world;
    const riders = riding(joyOf(this.world), s.realm);
    let [walkers, wheels, guests] = [0, 0, 0];
    for (const p of this.all) {
      if (p.stay !== undefined) guests++;
      else if (p.gait === "walk") walkers++;
      else if (p.gait === "caravan") wheels++;
    }
    const wake = s.hour > 6 && s.hour < 21 ? 1 : 0.5;
    const { doors } = this;
    const want = {
      walkers: s.town ? 0 : Math.min(90, doors.length * 0.7, this.roads * 0.07) * wake * s.amount,
      wheels: Math.min(s.town ? 40 : 44, doors.length * 0.22, this.roads * 0.03) * s.amount * (0.6 + wake * 0.4),
      guests: s.revel && this.hub >= 0 ? Math.min(64, 14 + doors.length * 0.4, 8 + this.roads * 0.06) * (0.6 + 0.25 * (joyOf(this.world).plan?.done.length ?? 0)) * s.amount : 0,
    };
    if (doors.length > 1 && s.amount) {
      if (this.crowdIn > 0 && s.revel && this.hub >= 0) {
        this.crowdIn--;
        this.invite(s, true);
      } else if (guests < want.guests && Math.random() < 0.5) this.invite(s);
      else if (wheels < want.wheels && Math.random() < 0.25) {
        const key = any(vehiclesOf(s.realm, s.age));
        const path = this.trip(s);
        if (path) {
          // Vehicles show their front, so they rather come towards the viewer.
          const up = path.reduce((c, k, i) => c + (i ? Math.sign(k - path[i - 1]) : 0), 0) < 0;
          const p = this.walker([key, defOf(key).variants, paceOf(key)], up && !/ride[1-5]/.test(key) ? path.reverse() : path);
          p.gait = "caravan";
          this.all.push(p);
        }
      } else if (walkers < want.walkers && Math.random() < 0.4) {
        const path = this.trip(s, true);
        if (path) this.all.push(this.walker(this.guest(s), path));
      }
      for (const [, key] of riders) {
        if (this.all.some((p) => p.key === key && p.gait === "errand")) continue;
        const path = this.trip(s);
        if (path) this.all.push({ ...this.walker([key, defOf(key).variants, 10 + MOUNT_STATS[key][0] * 5], path), gait: "errand" });
      }
    }
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      if (p.gait !== "walk" && p.gait !== "caravan" && p.gait !== "errand") continue;
      if (p.gait === "errand" && !riders.some(([, key]) => key === p.key)) {
        this.all.splice(q, 1);
        continue;
      }
      if (p.stay !== undefined && p.i >= p.path.length - 1) {
        // Stands at the stalls for a while, and then goes home.
        p.stay -= dt;
        p.frame = Math.floor(p.run / 12) % 2;
        p.run += dt * 6;
        if (p.stay > 0 && s.revel) continue;
        this.all[q] = { ...p, path: [...p.path].reverse(), i: 0, t: 0, stay: undefined, frame: undefined };
        this.look(this.all[q]);
        continue;
      }
      if (p.t < 0) {
        // Not out of the door yet.
        p.t = Math.min(0, p.t + dt);
        continue;
      }
      if (this.closed.size && p.t < 0.45 && p.t > 0.2 && this.closed.has(p.path[p.i + 1]) && !this.closed.has(p.path[p.i])) continue;
      p.run += p.pace * dt;
      p.t += (p.pace * dt) / TILE;
      while (p.t >= 1 && p.i < p.path.length - 1) {
        p.t -= 1;
        p.i++;
        if (p.i < p.path.length - 1) this.look(p);
      }
      if (p.i >= p.path.length - 1) {
        p.t = 0;
        if (p.stay !== undefined) continue;
        const on = p.kept ? (this.route(p.path[p.i], any(doors)) ?? this.route(p.path[p.i], any(doors))) : null;
        if (on) {
          Object.assign(p, { path: on, i: 0 });
          this.look(p);
          continue;
        }
        this.all.splice(q, 1);
        continue;
      }
      const [a, b] = [p.path[p.i], p.path[p.i + 1]];
      if (!isWay(mat[a]) || !isWay(mat[b])) {
        if (p.stay === undefined || !this.free(b)) this.all.splice(q, 1);
        else p.spot = [(a % n) + 0.5, Math.floor(a / n) + 0.5, level[a] * LEVEL_H];
        continue;
      }
      const [x, y] = along(n, p.path[p.i - 1] ?? null, a, b, p.path[p.i + 2] ?? null, p.t, p.gait === "walk" ? 0.28 : 0.14);
      p.spot = [x, y, Math.round((level[a] + (level[b] - level[a]) * p.t) * LEVEL_H)];
    }
  }

  private free = (k: number) => !this.full[k] && !isWet(this.world.mat[k]);

  /** A way through the part of the island that is on screen. Some lead to a station. */
  private trip(s: Scene, foot = false): number[] | null {
    const { doors, halls } = this;
    let from = any(doors);
    for (let q = 0; q < 8 && !s.near(from); q++) from = any(doors);
    const n = this.world.size;
    let to = foot && halls.length && Math.random() < 0.25 ? any(halls) : any(doors);
    for (let q = 0; q < 6 && (Math.abs((to % n) - (from % n)) + Math.abs(Math.floor(to / n) - Math.floor(from / n)) > 46 || to === from); q++) to = any(doors);
    return this.route(from, to);
  }

  // Festivals

  private party(revel: Revel | null, realm: Realm): void {
    const { plan } = joyOf(this.world);
    const soon = !revel && plan ? revelOf(plan.id) ?? null : null;
    const now = revel ? `${revel.id}${plan?.at}` : soon ? `soon ${soon.id}${plan!.at}` : "none";
    if (now === this.feast) return;
    this.feast = now;
    const old = new Set(this.stalls);
    for (let q = this.all.length - 1; q >= 0; q--) if (old.has(this.all[q]) || (!revel && this.all[q].key.startsWith("fx."))) this.all.splice(q, 1);
    this.stalls = [];
    const kept = plan && isWay(this.world.mat[plan.at]) ? plan.at : -1;
    this.hub = revel || soon ? (kept >= 0 ? kept : this.middle()) : -1;
    if (!(revel || soon) || this.hub < 0) return;
    const { world } = this;
    const n = world.size;
    // How far each road tile is from the middle.
    this.far.fill(-1);
    const queue = [this.hub];
    this.far[this.hub] = 0;
    for (let q = 0; q < queue.length && q < 14000; q++)
      for (const d of [1, -1, n, -n]) {
        const [k, m] = [queue[q], queue[q] + d];
        if (this.far[m] >= 0 || !isWay(world.mat[m]) || Math.abs(world.level[m] - world.level[k]) > 1) continue;
        this.far[m] = this.far[k] + 1;
        queue.push(m);
      }
    const used = new Set<number>();
    const [hx, hy] = [this.hub % n, Math.floor(this.hub / n)];
    const spots: [d: number, x: number, y: number][] = [];
    for (let y = hy - 13; y <= hy + 13; y++) for (let x = hx - 13; x <= hx + 13; x++) if (x > 6 && y > 6 && x < n - 6 && y < n - 6) spots.push([Math.hypot(x - hx, y - hy), x, y]);
    spots.sort((a, b) => a[0] - b[0]);
    const put = (key: SpriteKey, wet = false) => {
      for (const [, x, y] of spots)
        for (const facing of [0, 1]) {
          const [w, d] = footprintOf(key, facing);
          const o = { key, variant: Math.floor(Math.random() * 97) % defOf(key).variants, facing, x: w * d > 1 ? x + w : x + 0.5, y: w * d > 1 ? y + d : y + 0.5 };
          const tiles = tilesUnder(world, o);
          const level = world.level[tiles[0]];
          if (!tiles.length || tiles.some((k) => used.has(k) || this.full[k] || isWay(world.mat[k]) || isWet(world.mat[k]) !== wet || world.mat[k] === Mat.Paddy || world.level[k] !== level)) continue;
          // One side touches a road, where the guests stand.
          if (!wet && !tiles.some((k) => [1, -1, n, -n].some((q) => isWay(world.mat[k + q])))) continue;
          for (const k of tiles) used.add(k);
          this.stalls.push({ ...blank, ...o, pace: 0, gait: "stall", spot: [o.x, o.y, level * LEVEL_H], box: standing(world, o).box });
          return;
        }
    };
    // Before it begins, the first flags show where it will be.
    for (const id of revel?.stalls ?? ["banner", "banner", "banner"]) put(`festival.${realm}.${id}` as SpriteKey);
    if (revel?.boats) for (let q = 0; q < 4; q++) put(`fishing.${realm}.boat` as SpriteKey, true);
    this.all.push(...this.stalls);
  }

  /** The road tile with the most doors around it. */
  private middle(): number {
    const n = this.world.size;
    let [best, most] = [-1, 0];
    const step = Math.max(1, Math.floor(this.doors.length / 160));
    for (let q = 0; q < this.doors.length; q += step) {
      const k = this.doors[q];
      const [x, y] = [k % n, Math.floor(k / n)];
      let c = 0;
      for (const m of this.doors) if (Math.abs((m % n) - x) < 9 && Math.abs(Math.floor(m / n) - y) < 9) c++;
      if (c > most) [best, most] = [k, c];
    }
    return best;
  }

  private invite(s: Scene, dressed = false): void {
    const n = this.world.size;
    let from = any(this.doors);
    for (let q = 0; q < 8 && (this.far[from] < 4 || this.far[from] > 70); q++) from = any(this.doors);
    if (this.far[from] < 2) return;
    const path = [from];
    const stop = 1 + Math.floor(Math.random() * 7);
    for (let k = from; this.far[k] > stop; path.push(k)) {
      const next = [1, -1, n, -n].map((d) => k + d).filter((m) => this.far[m] === this.far[k] - 1);
      if (!next.length) return;
      k = any(next);
    }
    if (path.length < 3) return;
    const key = any(COSTUMED);
    this.all.push({ ...this.walker(dressed ? [key, defOf(key).variants, 13] : this.guest(s), path), stay: 14 + Math.random() * 24 });
  }

  private air(dt: number, s: Scene): void {
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      if (!p.air) continue;
      p.life = (p.life ?? 0) - dt;
      if (p.life <= 0) {
        this.all.splice(q, 1);
        continue;
      }
      const [x, y, up] = p.drift!;
      p.spot = [p.spot[0] + x * dt, p.spot[1] + y * dt, p.spot[2] + up * dt];
      p.run += dt;
      p.frame = p.key === "fx.burst" ? Math.min(7, Math.floor((1.1 - p.life) * 7.3)) : Math.floor(p.run * 4);
    }
    this.summer(dt, s);
    this.lanes(dt, s);
    if (!s.revel || this.hub < 0 || !dt || !s.amount) return;
    this.sparkle -= dt;
    if (this.sparkle > 0) return;
    const n = this.world.size;
    const near = () => [(this.hub % n) + (Math.random() - 0.5) * 20, Math.floor(this.hub / n) + (Math.random() - 0.5) * 20] as [number, number];
    const base = this.world.level[this.hub] * LEVEL_H;
    const fly = (key: SpriteKey, variant: number, life: number, up: number, lift: number, wind = 0.25) => {
      const [x, y] = near();
      this.all.push({ ...blank, key, variant, pace: 0, gait: "air", facing: 0, spot: [x, y, base + lift], air: true, life, drift: [wind * (0.5 + Math.random()), -wind * (0.5 + Math.random()) * 0.6, up] });
    };
    const g: Glitter = s.revel.glitter;
    this.sparkle = g === "fireworks" ? 0.35 : g === "lanterns" ? 0.45 : 0.12;
    if (g === "fireworks") fly("fx.burst", Math.floor(Math.random() * 5), 1.08, -4, 85 + Math.random() * 70, 0);
    else if (g === "lanterns") fly("fx.skylantern", s.realm - 1, 15, 9 + Math.random() * 5, 12, 0.35);
    else if (g === "petals") fly("fx.bits", 0, 6, -11, 70, 0.7);
    else if (g === "confetti") fly("fx.bits", 1 + Math.floor(Math.random() * 3), 5, -15, 75, 0.3);
    else if (g === "mana") fly("fx.bits", 4, 5, 13, 4, 0.1);
    else if (g === "stars") fly("fx.bits", 5, 4, -22, 95, 0.9);
    else fly("fx.bits", 6, 6, 14, 4, 0.15);
  }

  /** In the future cars also fly between the towers, in rows that keep to a height and a way of their own. */
  private lanes(dt: number, s: Scene): void {
    if (s.age !== 5 || s.realm !== 1 || !dt || !s.amount || this.doors.length < 4) return;
    this.lane -= dt;
    if (this.lane > 0) return;
    this.lane = 0.5 + Math.random() * 0.8;
    if (this.all.reduce((c, p) => c + (p.air ? 1 : 0), 0) > 44) return;
    const n = this.world.size;
    let k = any(this.doors);
    for (let q = 0; q < 40 && !s.near(k); q++) k = any(this.doors);
    // Towers at the edge of the town stand far from its streets.
    for (let q = 0; q < 300 && !(s.near(k) && this.full[k]) && (q || !s.near(k)); q++) k = Math.floor(Math.random() * n * n);
    if (!s.near(k)) return;
    // Four ways, each at its own height, so that rows cross above each other.
    const way = Math.floor(Math.random() * 4);
    const [facing, back] = [way & 1, way > 1];
    const lift = 74 + way * 44 + Math.floor(Math.random() * 3) * 12;
    const pace = 4 + Math.random() * 1.5;
    const key = "people.ride5" as SpriteKey;
    const designs = Math.floor(defOf(key).variants / 2);
    const cars = 2 + Math.floor(Math.random() * 4);
    const step = back ? -pace : pace;
    const side = Math.floor(Math.random() * 5) - 2 + (back ? 0.75 : 0.25);
    const far = (back ? 1 : -1) * 13;
    for (let q = 0; q < cars; q++) {
      const along = far - Math.sign(step) * q * 2.4;
      const at: [number, number, number] = facing ? [(k % n) + side, Math.floor(k / n) + along, 0] : [(k % n) + along, Math.floor(k / n) + side, 0];
      at[2] = this.world.level[k] * LEVEL_H + lift;
      this.all.push({ ...blank, key, variant: Math.floor(Math.random() * designs) + (back ? designs : 0), pace: 0, gait: "air", facing, spot: at, air: true, life: 26 / pace + 1, drift: facing ? [0, step, 0] : [step, 0, 0] });
    }
  }

  /** Fireworks over the houses on summer nights, a dozen rockets at a time. */
  private lane = 0;
  private summer(dt: number, s: Scene): void {
    if (s.revel?.glitter === "fireworks" || s.realm !== 1 || s.season !== "summer" || (s.hour > 4 && s.hour < 18.7) || this.doors.length < 6 || !dt) return;
    this.fuse -= dt;
    if (this.fuse > 0) return;
    if (!this.rockets) this.rockets = 12;
    this.rockets--;
    this.fuse = this.rockets ? 0.35 + Math.random() * 0.8 : 16 + Math.random() * 18;
    let k = any(this.doors);
    for (let q = 0; q < 8 && !s.near(k); q++) k = any(this.doors);
    const n = this.world.size;
    this.all.push({ ...blank, key: "fx.burst", variant: Math.floor(Math.random() * 5), pace: 0, gait: "air", facing: 0, spot: [(k % n) + Math.random() * 5, Math.floor(k / n) + Math.random() * 5, this.world.level[k] * LEVEL_H + 80 + Math.random() * 60], air: true, life: 1.08, drift: [0, 0, -4] });
  }

  // Gifts and beasts

  private presents(): void {
    const n = this.world.size;
    const gifts = joyOf(this.world).gifts;
    for (let q = this.all.length - 1; q >= 0; q--) if (this.all[q].gift !== undefined && !gifts.some(([k]) => k === this.all[q].gift)) this.all.splice(q, 1);
    for (const [k] of gifts) {
      let p = this.all.find((e) => e.gift === k);
      if (!p) {
        p = { ...blank, key: "fx.gift", variant: k % 4, pace: 0, gait: "gift", facing: 0, spot: [0, 0, 0], gift: k };
        this.all.push(p);
      }
      p.spot = [(k % n) + 0.5, Math.floor(k / n) + 0.5, this.world.level[k] * LEVEL_H];
    }
  }
  /** Tiles where a gift may lie: on roads around the festival. */
  giftSpot(): number {
    if (this.hub < 0) return -1;
    const n = this.world.size;
    for (let q = 0; q < 30; q++) {
      const k = this.hub + Math.floor(Math.random() * 25 - 12) + n * Math.floor(Math.random() * 25 - 12);
      if (this.far[k] >= 0 && this.far[k] < 26) return k;
    }
    return this.hub;
  }

  private beast(realm: Realm): void {
    const { hunt } = joyOf(this.world);
    const i = this.all.findIndex((p) => p.gait === "foe");
    if (!hunt || hunt.realm !== realm) {
      if (i >= 0) this.all.splice(i, 1);
      return;
    }
    if (i >= 0) return;
    const { world } = this;
    const n = world.size;
    const from = this.doors.length ? this.middle() : (n >> 1) * n + (n >> 1);
    const [hx, hy] = [from % n, Math.floor(from / n)];
    // It waits at the edge of the houses, where there is room for it.
    for (let r = 9; r < 60; r += 2)
      for (let q = 0; q < 16; q++) {
        const a = (q / 16) * Math.PI * 2 + r;
        const [x, y] = [Math.round(hx + Math.cos(a) * r), Math.round(hy + Math.sin(a) * r)];
        const o = { key: `foe.${realm}` as SpriteKey, variant: hunt.great ? 1 : 0, facing: 0, x, y };
        if (x < 10 || y < 10 || x > n - 10 || y > n - 10) continue;
        const tiles = tilesUnder(world, o);
        const level = world.level[tiles[0]];
        if (tiles.length < 9 || tiles.some((k) => this.full[k] || isWay(world.mat[k]) || isWet(world.mat[k]) || world.level[k] !== level)) continue;
        this.all.push({ ...blank, ...o, pace: 0, gait: "foe", spot: [x, y, level * LEVEL_H], box: standing(world, o).box });
        return;
      }
  }
  get beastAt(): [number, number] | null {
    const p = this.all.find((q) => q.gait === "foe");
    return p ? [p.spot[0] - 1.5, p.spot[1] - 1.5] : null;
  }
}
