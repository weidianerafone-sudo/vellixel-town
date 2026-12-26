import { defOf, footprintOf, type SpriteKey } from "../art/registry";
import { isPlant, itemOf } from "../art/catalog";
import { applyEdit, canPlace, isEmpty, nextId, shapeGround, tilesUnder, type Edit, type TileChange } from "../world/edit";
import { shiftOf } from "../world/generate";
import { isWet, Mat, type Placed, type World } from "../world/types";
import { charm, cityItem, DAYS, FIRST_MONTH, NEEDS, RANKS, RICE, ROAD, ROAD_REACH, SERVICES, SHOP_SHARE, TAX, TIERS, WORKERS, WORK_SHARE, Zone, ZONE_PRICE, zoneOf, type Need } from "./rules";
import { GUIDE, QUESTS, type Quest } from "./guide";
import type { Books, City, EventKind, Happening, Lot } from "./state";

/** Text with its values, in English. The interface translates it. */
export interface Line {
  text: string;
  with?: Record<string, string | number>;
}

export interface News extends Line {
  /** "step" is a finished step of the guide, which says nothing. */
  kind: "good" | "bad" | "info" | "step";
  /** Tile to look at. */
  at?: number;
  /** A new rank was reached. */
  rank?: number;
}

/** A building that is not there yet. */
export type Spot = Pick<Placed, "key" | "variant" | "facing" | "x" | "y">;

export interface Advice extends Line {
  /** Card in the building menu that helps. */
  item?: string;
  open?: "money";
  at?: number;
}

/**
 * One step of the player: what changes on the island, in the zones and among the buildings, and what each part costs.
 * It has an exact opposite, so undo gives back what was paid for the parts that can still be undone.
 */
export interface Deal {
  tiles: TileChange[];
  tilePrice: number[];
  add: Placed[];
  addPrice: number;
  remove: Placed[];
  removePrice: number;
  zones: [k: number, before: number, after: number][];
  zonePrice: number;
  /** Buildings that come back with `add` or leave with `remove`. */
  lots: Lot[];
}

/** What the player gets for finishing the guide. */
export const GUIDE_GIFT = 300;

export const noDeal = (): Deal => ({ tiles: [], tilePrice: [], add: [], addPrice: 0, remove: [], removePrice: 0, zones: [], zonePrice: 0, lots: [] });
export const flip = (d: Deal): Deal => ({
  tiles: d.tiles.map(([k, a, b, c, e]) => [k, c, e, a, b]), tilePrice: d.tilePrice.map((p) => -p),
  add: d.remove, addPrice: -d.removePrice, remove: d.add, removePrice: -d.addPrice,
  zones: d.zones.map(([k, a, b]) => [k, b, a]), zonePrice: -d.zonePrice, lots: d.lots,
});
/** The four ways, each a quarter turn from the last. */
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

export const costOf = (d: Deal) => d.tilePrice.reduce((a, b) => a + b, 0) + d.add.length * d.addPrice + d.remove.length * d.removePrice + d.zones.length * d.zonePrice;
const nothing = (d: Deal) => !d.tiles.length && !d.add.length && !d.remove.length && !d.zones.length;

export type Offer = { ok: true; deal: Deal; cost: number } | { ok: false; why: string };

const isRoad = (m: number) => ROAD[m as Mat] !== undefined;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** The first thing to build for each need. */
const HELPS: Record<string, string> = { water: "decor.well", "a place to pray": "decor.hokora", "a fire watch": "building.bell", entertainment: "building.gazebo" };

/** What a home or shop has and what it misses, for its card. */
export interface Checkup {
  lot: Lot;
  cap: number;
  name: string;
  has: { need: string; ok: boolean }[];
  /** Why it does not grow. Null when it is at its best or about to grow. */
  waits: Line | null;
}

export interface Budget extends Books {
  income: number;
  costs: number;
  net: number;
}

/**
 * The rules of the town. It knows nothing about the screen: changes to the island go out through `commit`,
 * which the engine draws and a test simply applies.
 */
export class Town {
  readonly city: City;
  news: News[] = [];
  /** Wish for more of each zone, -1 to 1. */
  demand: [none: number, home: number, shop: number, work: number] = [0, 0, 0, 0];
  /** 0 to 100, over all residents. */
  happy = 50;
  pop = 0;
  /** Jobs that exist, by zone. */
  jobs = { shop: 0, work: 0 };
  employed = 1;
  /** Share of the rice that the town needs and gets. */
  fed = 1;
  /** Share of trips on crowded roads. */
  crowded = 0;
  /** People on each road tile in a month. */
  load: Float32Array;
  /** Ways that people take, as road tiles. */
  trips: number[][] = [];
  /** Goes up when the zones change. */
  zoneRevision = 0;

  private n: number;
  /** Id + 1 of whatever stands on a tile, plants aside. */
  private full: Int32Array;
  private objects = new Map<number, Placed>();
  /** Nearest road tile within reach, or -1. */
  private door: Int32Array;
  private doorFar: Uint8Array;
  private cover: Record<Need, Uint8Array>;
  private charm: Float32Array;
  private wood: Uint8Array;
  private ids: number;
  private roads = 0;
  private roadUpkeep = 0;
  paddies = 0;
  /** Freshly painted zones, whose first building comes at once. */
  private eager = new Set<Zone>();
  /** What the player has seen or done since the island was opened. Only the guide asks. */
  readonly seen = { moved: false, fast: false, paused: false, tax: false };
  private granaries = 0;
  private stale = true;
  private surveys = 0;
  private staleTrips = true;
  private readonly employedOf = new Map<number, number>();
  private readonly crowdOf = new Map<number, number>();

  constructor(readonly world: World, private commit: (e: Edit) => void = (e) => applyEdit(world, e), private newId?: () => number) {
    if (!world.city) throw new Error("No town here");
    this.city = world.city;
    this.n = world.size;
    const n2 = this.n * this.n;
    this.full = new Int32Array(n2);
    this.door = new Int32Array(n2);
    this.doorFar = new Uint8Array(n2);
    this.load = new Float32Array(n2);
    this.charm = new Float32Array(n2);
    this.wood = new Uint8Array(n2);
    this.cover = Object.fromEntries(NEEDS.map((q) => [q, new Uint8Array(n2)])) as Record<Need, Uint8Array>;
    this.ids = nextId(world);
    this.survey();
    this.travel();
    this.census(0);
  }

  private id(): number {
    return this.newId?.() ?? this.ids++;
  }

  // Calendar

  get month(): number {
    return Math.floor(this.city.day / DAYS);
  }
  /** 0 for January. */
  get monthOfYear(): number {
    return (this.month + FIRST_MONTH) % 12;
  }
  get year(): number {
    return 1 + Math.floor((this.month + FIRST_MONTH) / 12);
  }

  private random(): number {
    const c = this.city;
    c.seed = (c.seed + 0x6d2b79f5) >>> 0;
    let t = c.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Maps of the town

  objectOf(id: number): Placed | undefined {
    this.fresh();
    return this.objects.get(id);
  }

  private tileOf(o: Placed): number {
    const [w, d] = footprintOf(o.key, o.facing);
    const large = w > 1 || d > 1;
    return Math.floor(large ? o.y - d / 2 : o.y) * this.n + Math.floor(large ? o.x - w / 2 : o.x);
  }

  tileOfId(id: number): number | undefined {
    const o = this.objectOf(id);
    return o && this.tileOf(o);
  }

  private fresh(): void {
    if (this.stale) this.survey();
  }

  /** Reads the island again: what stands where, roads, services and beauty. */
  private survey(): void {
    this.surveys++;
    this.stale = false;
    this.staleTrips = true;
    const { world, n, city } = this;
    this.full.fill(0);
    this.charm.fill(0);
    this.wood.fill(0);
    this.objects.clear();
    for (const q of NEEDS) this.cover[q].fill(0);
    this.granaries = 0;
    for (const o of world.objects) {
      this.objects.set(o.id, o);
      const at = this.tileOf(o);
      const nice = charm(o.key);
      if (nice) this.charm[at] += nice;
      if (o.key.startsWith("tree.")) this.wood[at]++;
      if (!isPlant(o.key)) for (const k of tilesUnder(world, o)) this.full[k] = o.id + 1;
      const s = SERVICES[o.key];
      if (!s || city.closed.has(o.id)) continue;
      if (s.need === "rice") this.granaries++;
      else if (s.need !== "castle") this.spread(this.cover[s.need], at, s.range);
    }
    for (const id of city.lots.keys()) if (!this.objects.has(id)) city.lots.delete(id);
    for (const id of city.closed) if (!this.objects.has(id)) city.closed.delete(id);

    this.door.fill(-1);
    this.doorFar.fill(255);
    this.roads = this.roadUpkeep = this.paddies = 0;
    for (let k = 0; k < world.mat.length; k++) {
      const m = world.mat[k];
      if (m === Mat.Paddy) this.paddies++;
      const road = ROAD[m as Mat];
      if (!road) continue;
      this.roads++;
      const [i, j] = [k % n, Math.floor(k / n)];
      // The old paths over the hills are not the town's to keep.
      if (this.inTown(k)) this.roadUpkeep += road.upkeep;
      for (let b = -ROAD_REACH; b <= ROAD_REACH; b++)
        for (let a = -ROAD_REACH; a <= ROAD_REACH; a++) {
          const [x, y] = [i + a, j + b];
          if (x < 0 || y < 0 || x >= n || y >= n) continue;
          const q = y * n + x;
          const far = Math.max(Math.abs(a), Math.abs(b)) * 2 + (a && b ? 1 : 0);
          if (far < this.doorFar[q] && Math.abs(world.level[q] - world.level[k]) <= 1) {
            this.doorFar[q] = far;
            this.door[q] = k;
          }
        }
    }
  }

  /** A road counts as the town's when a zone or a building is close to it. */
  private inTown(k: number): boolean {
    const { n } = this;
    const { zones } = this.city;
    for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) if (zones[k + b * n + a]) return true;
    return false;
  }

  private spread(map: Uint8Array, at: number, range: number): void {
    this.within(at, range, (k) => (map[k] = 1));
  }

  /** Tiles around one, as far as a service reaches. */
  within(at: number, range: number, fn: (k: number) => void): void {
    const { n } = this;
    const [i, j] = [at % n, Math.floor(at / n)];
    for (let b = -range; b <= range; b++)
      for (let a = -range; a <= range; a++) {
        const [x, y] = [i + a, j + b];
        if (x >= 0 && y >= 0 && x < n && y < n && a * a + b * b <= (range + 0.5) ** 2) fn(y * n + x);
      }
  }

  covers(need: Need, k: number): boolean {
    this.fresh();
    return this.cover[need][k] === 1;
  }

  hasRoad(k: number): boolean {
    this.fresh();
    return this.door[k] >= 0;
  }

  lotAt(k: number): Lot | undefined {
    this.fresh();
    return this.city.lots.get(this.full[k] - 1);
  }

  /** Roads and open ground, where nothing stands and nothing grows on a field. */
  canWalk(k: number): boolean {
    const m = this.world.mat[k];
    return isRoad(m) || (!this.full[k] && !this.wood[k] && !isWet(m) && m !== Mat.Paddy);
  }

  /** An open tile at the foot of some building of the town, on a side that can be seen. Or -1. */
  yardOf(): number {
    const lots = [...this.city.lots.keys()];
    const o = this.objects.get(lots[Math.floor(Math.random() * lots.length)]);
    if (!o) return -1;
    const tiles = tilesUnder(this.world, o);
    const last = tiles[tiles.length - 1];
    const [w, d] = [(last % this.n) - (tiles[0] % this.n), Math.floor(last / this.n) - Math.floor(tiles[0] / this.n)];
    const k = Math.random() < 0.5 ? last + 1 - this.n * Math.floor(Math.random() * (d + 1)) : last + this.n - Math.floor(Math.random() * (w + 1));
    return this.canWalk(k) ? k : -1;
  }

  /** A short walk from a tile, mostly straight on and never over itself. */
  stroll(from: number): number[] | null {
    const path = [from];
    let way = Math.floor(Math.random() * 4);
    const long = 5 + Math.floor(Math.random() * 10);
    while (path.length < long) {
      const here = path[path.length - 1];
      const side = Math.random() < 0.5 ? 1 : 3;
      const turn = (Math.random() < 0.75 ? [0, side, 4 - side] : [side, 0, 4 - side]).find((q) => {
        const [dx, dy] = STEPS[(way + q) % 4];
        const k = here + dx + dy * this.n;
        // Nobody strays far from the houses.
        return this.canWalk(k) && !path.includes(k) && this.world.level[k] === this.world.level[here] && (isRoad(this.world.mat[k]) || this.homely(k));
      });
      if (turn === undefined) break;
      way = (way + turn) % 4;
      path.push(here + STEPS[way][0] + STEPS[way][1] * this.n);
    }
    return path.length > 2 ? path : null;
  }

  private homely(k: number): boolean {
    const x = k % this.n;
    if (x < 5 || x > this.n - 6 || k < this.n * 5 || k > this.n * (this.n - 5)) return false;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (this.city.lots.has(this.full[k + b * this.n + a] - 1)) return true;
    return false;
  }

  isRoadAt(k: number): boolean {
    return isRoad(this.world.mat[k]);
  }

  /** 1 is as much as the road can take. */
  roadUse(k: number): number {
    return this.load[k] / (ROAD[this.world.mat[k] as Mat]?.cap ?? 1);
  }

  private nearby(map: Float32Array | Uint8Array, at: number, range: number): number {
    const { n } = this;
    const [i, j] = [at % n, Math.floor(at / n)];
    let sum = 0;
    for (let y = Math.max(0, j - range); y <= Math.min(n - 1, j + range); y++) for (let x = Math.max(0, i - range); x <= Math.min(n - 1, i + range); x++) sum += map[y * n + x];
    return sum;
  }

  // What the player does

  private change(d: Deal): void {
    const { city } = this;
    for (const [k, , z] of d.zones) city.zones[k] = z;
    if (d.zones.length) this.zoneRevision++;
    for (const z of d.zones) if (z[2]) this.eager.add(z[2]);
    const e: Edit = { tiles: d.tiles, add: d.add, remove: d.remove };
    for (const o of d.remove) city.lots.delete(o.id);
    if (!isEmpty(e)) this.commit(e);
    const back = new Set(d.add.map((o) => o.id));
    for (const l of d.lots) if (back.has(l.id)) city.lots.set(l.id, l);
    this.stale = true;
  }

  /** Pays for a deal and carries it out. */
  buy(d: Deal): string | null {
    const cost = costOf(d);
    if (cost > 0 && cost > this.city.money) return this.city.money < 0 ? "The town is in debt. Fix the budget first." : "Not enough money";
    // The buildings as they are now, so that undo brings the same people back.
    d.lots = d.remove.flatMap((o) => this.city.lots.get(o.id) ?? []);
    this.city.money -= cost;
    this.change(d);
    this.census(0);
    return null;
  }

  /** The part of a deal that can still happen. Whatever has grown since is left alone. */
  private still(d: Deal): Deal {
    this.fresh();
    const { world, city } = this;
    const remove = d.remove.filter((o) => this.objects.has(o.id));
    const free = new Set(remove.flatMap((o) => tilesUnder(world, o)));
    const open = (k: number) => !this.full[k] || free.has(k);
    const tiles: TileChange[] = [];
    const tilePrice: number[] = [];
    d.tiles.forEach((t, i) => {
      const [k, m, l] = t;
      if (world.mat[k] !== m || world.level[k] !== l || !open(k)) return;
      tiles.push(t);
      tilePrice.push(d.tilePrice[i]);
    });
    const after = new Map(tiles.map((t) => [t[0], t]));
    const add = d.add.filter((o) => {
      const under = tilesUnder(world, o);
      const mat = (k: number) => after.get(k)?.[3] ?? world.mat[k];
      const level = (k: number) => after.get(k)?.[4] ?? world.level[k];
      const wet = under.filter((k) => isWet(mat(k))).length;
      const footing = itemOf(o.key);
      const suits = !footing || "ground" in footing || footing.footing === "any" || (footing.footing === "water" ? wet === under.length : !wet);
      return !this.objects.has(o.id) && suits && under.every((k) => open(k) && level(k) === level(under[0]) && (!isRoad(mat(k)) || !isPlant(o.key)));
    });
    // A tile under a building keeps its zone.
    const zones = d.zones.filter(([k, z]) => city.zones[k] === z && (!city.lots.has(this.full[k] - 1) || free.has(k)));
    return { ...d, tiles, tilePrice, add, remove, zones };
  }

  /** Takes a step back. Returns what was really undone, to redo it later. */
  undo(d: Deal): { deal: Deal; whole: boolean } | null {
    const back = this.keepRoads(this.still(flip(d)));
    if (nothing(back)) return null;
    // Lots that stand now on what goes away again belong to the opposite deal.
    const lots = back.remove.flatMap((o) => this.city.lots.get(o.id) ?? []);
    this.city.money -= costOf(back);
    this.change(back);
    this.census(0);
    const size = (q: Deal) => q.tiles.length + q.add.filter((o) => !isPlant(o.key)).length + q.remove.length + q.zones.length;
    return { deal: { ...flip(back), lots: lots.length ? lots : back.lots }, whole: size(back) === size(flip(d)) };
  }

  /** Leaves the road in place that a building would lose its way out by. */
  private keepRoads(d: Deal): Deal {
    const { world, n } = this;
    const gone = new Set(d.tiles.filter((t) => isRoad(t[1]) && !isRoad(t[3])).map((t) => t[0]));
    if (!gone.size) return d;
    const leaving = new Set(d.remove.map((o) => o.id));
    const keep = new Set<number>();
    for (const id of this.city.lots.keys()) {
      if (leaving.has(id)) continue;
      const lost: number[] = [];
      let other = false;
      for (const k of tilesUnder(world, this.objects.get(id)!))
        for (let b = -ROAD_REACH; b <= ROAD_REACH; b++)
          for (let a = -ROAD_REACH; a <= ROAD_REACH; a++) {
            const q = k + b * n + a;
            if (!isRoad(world.mat[q]) || Math.abs(world.level[q] - world.level[k]) > 1) continue;
            if (gone.has(q)) lost.push(q);
            else other = true;
          }
      if (!other) for (const q of lost) keep.add(q);
    }
    if (!keep.size) return d;
    const stays = d.tiles.map((t) => !keep.has(t[0]));
    return { ...d, tiles: d.tiles.filter((_, i) => stays[i]), tilePrice: d.tilePrice.filter((_, i) => stays[i]), zones: d.zones.filter(([k]) => !keep.has(k)) };
  }

  redo(d: Deal): Deal | string {
    const again = this.still(d);
    if (nothing(again)) return "Nothing left to redo";
    return this.buy(again) ?? again;
  }

  /** What painting a kind of ground on some tiles would do and cost. */
  offerGround(id: string, tiles: number[], flat: number): Offer {
    this.fresh();
    const item = itemOf(id);
    const card = cityItem(id);
    if (!item || !("ground" in item) || !card) return { ok: false, why: "Not here" };
    const { world, city } = this;
    const free = tiles.filter((k) => !this.full[k]);
    if (!free.length) return { ok: false, why: "Something is already here" };
    const tool = item.ground;
    const road = "mat" in tool && isRoad(tool.mat);
    const dry = road ? free.filter((k) => !isWet(world.mat[k])) : free;
    if ("mat" in tool && tool.mat === Mat.Paddy && dry.every((k) => isWet(world.mat[k]))) return { ok: false, why: "Needs dry land" };
    const parts: [Edit, number][] = [];
    const usable = "mat" in tool && !road ? dry.filter((k) => !isWet(world.mat[k])) : dry;
    // A road that is already good enough stays as it is.
    const fresh = road && tool.mat === Mat.Path ? usable.filter((k) => !isRoad(world.mat[k])) : usable;
    if (fresh.length) parts.push([shapeGround(world, tool, fresh, flat), card.price]);
    if (road && dry.length < free.length) parts.push([shapeGround(world, { op: "paint", mat: Mat.Board }, free.filter((k) => isWet(world.mat[k])), flat), ROAD[Mat.Board]!.price]);
    const d = noDeal();
    for (const [e, price] of parts) {
      d.tiles.push(...e.tiles);
      d.tilePrice.push(...e.tiles.map(() => price));
      d.remove.push(...e.remove);
    }
    const used = new Set(d.tiles.map((t) => t[0]));
    d.zones = [...used].filter((k) => city.zones[k] && ("mat" in tool ? tool.mat !== Mat.Grass && tool.mat !== Mat.Moss : tool.op === "water")).map((k) => [k, city.zones[k], 0]);
    if (!d.tiles.length) return { ok: false, why: "Nothing to change here" };
    return { ok: true, deal: d, cost: costOf(d) };
  }

  offerZone(id: string, tiles: number[]): Offer {
    this.fresh();
    const z = zoneOf(id);
    if (z === null) return { ok: false, why: "Not here" };
    const { world, city } = this;
    const d = noDeal();
    d.zonePrice = z ? ZONE_PRICE : 0;
    for (const k of tiles) {
      const m = world.mat[k];
      if (city.zones[k] === z || this.full[k]) continue;
      if (z && (isWet(m) || isRoad(m) || m === Mat.Paddy)) continue;
      d.zones.push([k, city.zones[k], z]);
    }
    if (!d.zones.length) return { ok: false, why: z ? "Zones need free, dry ground" : "No empty zone here" };
    return { ok: true, deal: d, cost: costOf(d) };
  }

  /** The first buildings that would stand on tiles of a zone, for the picture that a drag shows. */
  sketch(zone: 1 | 2 | 3, tiles: number[]): Spot[] {
    this.fresh();
    const { n, world, city } = this;
    const [key] = TIERS[zone][0].keys;
    const left = new Set(tiles.filter((k) => !this.full[k] && !isRoad(world.mat[k]) && !isWet(world.mat[k]) && world.mat[k] !== Mat.Paddy && this.door[k] >= 0));
    const out: Spot[] = [];
    const rows = [...left].sort((a, b) => this.doorFar[a] - this.doorFar[b] || a - b);
    for (const k of rows) {
      if (out.length >= 80) break;
      for (const facing of this.sideRoad(k) ? [1, 0] : [0, 1]) {
        const [w, d] = footprintOf(key, facing);
        const here: number[] = [];
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) here.push(k + j * n + i);
        if (!here.every((q) => left.has(q) && world.level[q] === world.level[k])) continue;
        for (const q of here) left.delete(q);
        out.push({ key, variant: 0, facing, x: (k % n) + w, y: Math.floor(k / n) + d });
        break;
      }
    }
    return city.money < 0 ? [] : out;
  }

  /** The nearest road runs along x and not along y. */
  private sideRoad(k: number): boolean {
    const d = this.door[k];
    const { n } = this;
    return Math.abs((d % n) - (k % n)) > Math.abs(Math.floor(d / n) - Math.floor(k / n));
  }

  offerThing(spot: Omit<Placed, "id">): Offer {
    this.fresh();
    const card = cityItem(spot.key);
    if (!card) return { ok: false, why: "Not here" };
    if (card.rank > this.city.rank) return { ok: false, why: "Still locked" };
    const verdict = canPlace(this.world, spot);
    if (!verdict.ok) return verdict;
    const under = tilesUnder(this.world, spot as Placed);
    if (under.some((k) => isRoad(this.world.mat[k])) && !["decor.lantern", "building.torii", "building.smalltorii", "light.string"].includes(spot.key)) return { ok: false, why: "The road has to stay free" };
    if (spot.key === "building.watermill" && !this.wetNear(under)) return { ok: false, why: "Needs to stand beside water" };
    if (spot.key === "building.castle" && this.count("building.castle")) return { ok: false, why: "The town has its castle" };
    const d = noDeal();
    d.add = [{ ...spot, id: -1 }];
    d.addPrice = card.price;
    d.remove = verdict.clears;
    d.zones = under.filter((k) => this.city.zones[k] && !isPlant(spot.key)).map((k) => [k, this.city.zones[k], 0]);
    return { ok: true, deal: d, cost: card.price };
  }

  /** Gives the new thing its number. Call it just before `buy`. */
  name(d: Deal): Deal {
    return { ...d, add: d.add.map((o) => (o.id < 0 ? { ...o, id: this.id() } : o)) };
  }

  private wetNear(tiles: number[]): boolean {
    const { mat } = this.world;
    return tiles.some((k) => [-2, -1, 0, 1, 2].some((b) => [-2, -1, 0, 1, 2].some((a) => isWet(mat[k + b * this.n + a]))));
  }

  /** Takes away buildings and things, and the road or field where nothing stands. */
  offerClear(objects: Placed[], tiles: number[]): Offer {
    this.fresh();
    const { world, city } = this;
    const d = noDeal();
    d.remove = [...objects];
    const zones = new Set<number>();
    for (const o of objects) if (city.lots.has(o.id)) for (const k of tilesUnder(world, o)) if (city.zones[k]) zones.add(k);
    const bare = tiles.filter((k) => !this.full[k]);
    const e = shapeGround(world, { op: "paint", mat: Mat.Grass }, bare.filter((k) => isRoad(world.mat[k]) || world.mat[k] === Mat.Paddy || world.mat[k] === Mat.Moss || world.mat[k] === Mat.Step), 0);
    d.tiles = e.tiles;
    // Bridges give the water back.
    d.tiles = d.tiles.map(([k, m, l, to, l1]) => [k, m, l, m === Mat.Board ? (l ? Mat.Fresh : Mat.Water) : to, l1]);
    d.tilePrice = d.tiles.map(() => 0);
    for (const k of bare) if (city.zones[k]) zones.add(k);
    d.zones = [...zones].map((k) => [k, city.zones[k], 0]);
    if (nothing(d)) return { ok: false, why: "Nothing to take away" };
    return { ok: true, deal: d, cost: 0 };
  }

  count(key: SpriteKey): number {
    return this.world.objects.reduce((c, o) => c + (o.key === key ? 1 : 0), 0);
  }

  setTax(v: number): void {
    this.city.tax = clamp(Math.round(v), 0, TAX.most);
  }

  /** Shuts a service, or opens it again. A shut one costs a quarter and helps nobody. */
  toggle(id: number): void {
    const { closed } = this.city;
    if (!closed.delete(id)) closed.add(id);
    this.stale = true;
  }

  get feastPrice(): number {
    return Math.round((150 + this.pop * 2) / 10) * 10;
  }

  /** A festival that the player pays for. Once a year. */
  holdFeast(): string | null {
    const { city } = this;
    if (this.month - city.feast < 12) return "One festival a year is enough";
    if (city.money < this.feastPrice) return "Not enough money";
    city.money -= this.feastPrice;
    this.feast(75);
    return null;
  }

  private feast(days: number): void {
    const { city } = this;
    city.feast = this.month;
    city.events.push({ kind: "festival", until: city.day + days, lots: [] });
    this.news.push({ kind: "good", text: "A festival! Homes are happier and shops earn more for a while." });
  }

  /** The lord pays the debt. People do not like to be in his hand. */
  askHelp(): string | null {
    const { city } = this;
    if (city.money >= 0) return "The town is not in debt";
    city.money = 300 + city.rank * 400;
    city.shame = city.day + 180;
    this.news.push({ kind: "info", text: "The lord has paid the debt. People are less happy for half a year." });
    return null;
  }

  /** What it costs to deal with something that is happening. */
  fixPrice(e: Happening): number {
    const lots = e.lots.filter((id) => this.city.lots.has(id));
    if (e.kind === "fire") return 40 * Math.max(1, lots.length) * (1 + this.city.rank);
    if (e.kind === "typhoon") return 30 * lots.length * (1 + this.city.rank * 0.5);
    if (e.kind === "harvest") return Math.round((80 + this.pop * 1.1) / 10) * 10;
    return 0;
  }

  fix(kind: EventKind): string | null {
    const { city } = this;
    const e = city.events.find((q) => q.kind === kind && !q.handled);
    if (!e) return "It is over already";
    const price = this.fixPrice(e);
    if (price > city.money) return "Not enough money";
    city.money -= price;
    e.handled = true;
    if (kind === "fire") {
      for (const id of e.lots) this.calmFire(id);
      this.news.push({ kind: "good", text: "The fire is out." });
      e.until = city.day;
    } else if (kind === "typhoon") {
      for (const id of e.lots) {
        const l = city.lots.get(id);
        if (l) l.hurt = 0;
      }
      this.news.push({ kind: "good", text: "The storm damage is repaired." });
      e.until = city.day;
    } else if (kind === "harvest") {
      city.rice += this.pop * 3;
      this.news.push({ kind: "good", text: "Rice has arrived from other towns." });
    }
    return null;
  }

  private calmFire(id: number): void {
    const l = this.city.lots.get(id);
    if (l) l.burn = 0;
  }

  // Time

  /** One day. */
  step(): void {
    const { city } = this;
    city.day++;
    this.fresh();
    if (city.day % 10 === 0 || (this.staleTrips && city.day % 3 === 0)) this.travel();
    this.census(1);
    this.burn();
    if (city.day % 2 === 0) this.grow();
    city.events = city.events.filter((e) => {
      if (e.until > city.day) return true;
      if (e.kind === "harvest") this.news.push({ kind: "good", text: "The fields give a full harvest again." });
      return false;
    });
    if (city.day % DAYS === 0) this.closeMonth();
    this.rise();
  }

  /** Finds work and shops for everyone along the roads, and counts who walks where. */
  private travel(): void {
    this.staleTrips = false;
    const { city, n, world } = this;
    const { mat, level } = world;
    const next = new Float32Array(this.load.length);
    const spare = new Map<number, number>();
    const at = new Map<number, Lot[]>();
    const homes: [Lot, number][] = [];
    for (const l of city.lots.values()) {
      const o = this.objects.get(l.id);
      const door = o ? this.doorOf(o) : -1;
      if (door < 0) {
        if (l.zone !== Zone.Home) l.pop = 0;
        this.employedOf.set(l.id, 0);
        this.crowdOf.set(l.id, 0);
        continue;
      }
      if (l.zone === Zone.Home) homes.push([l, door]);
      else {
        spare.set(l.id, this.capOf(l));
        const list = at.get(door);
        if (list) list.push(l);
        else at.set(door, [l]);
      }
    }
    const trips: number[][] = [];
    const seen = new Int32Array(n * n).fill(-1);
    const from = new Int32Array(n * n);
    let [workers, placed] = [0, 0];
    const turn = homes.length ? city.day % homes.length : 0;
    const ways: { lot: number; path: number[]; people: number }[] = [];
    homes.forEach((_, h) => {
      const [home, door] = homes[(h + turn) % homes.length];
      const seek = home.pop * WORKERS;
      let left = seek;
      let shop = home.pop * 0.4;
      workers += seek;
      const queue = [door];
      seen[door] = h;
      from[door] = -1;
      const go = (k: number, people: number) => {
        const path: number[] = [];
        for (let q = k; q >= 0; q = from[q]) path.push(q);
        path.reverse();
        for (const q of path) next[q] += people;
        ways.push({ lot: home.id, path, people });
        if (path.length > 2) trips.push(path);
      };
      for (let q = 0; q < queue.length && (left > 0.05 || shop > 0); q++) {
        const k = queue[q];
        let carried = 0;
        for (const l of at.get(k) ?? []) {
          const room = spare.get(l.id)!;
          const take = Math.min(left, room);
          if (take > 0) {
            spare.set(l.id, room - take);
            left -= take;
            carried += take;
          }
          if (l.zone === Zone.Shop && shop > 0) {
            carried += shop;
            shop = 0;
          }
        }
        if (carried) go(k, carried);
        for (const [dx, dy] of WAYS) {
          const m = k + dx + dy * n;
          if (seen[m] === h || !isRoad(mat[m]) || Math.abs(level[m] - level[k]) > 1) continue;
          seen[m] = h;
          from[m] = k;
          queue.push(m);
        }
      }
      placed += seek - left;
      this.employedOf.set(home.id, seek ? 1 - left / seek : 1);
    });
    for (let k = 0; k < next.length; k++) this.load[k] = next[k];
    // Crowding as each home meets it on its way.
    let [all, stuck] = [0, 0];
    const worst = new Map<number, [number, number]>();
    for (const w of ways) {
      const over = w.path.reduce((s, k) => s + clamp(this.roadUse(k) - 1, 0, 1.5), 0) / w.path.length;
      const [a, b] = worst.get(w.lot) ?? [0, 0];
      worst.set(w.lot, [a + over * w.people, b + w.people]);
      all += w.people;
      if (over > 0.1) stuck += w.people;
    }
    for (const [l] of homes) {
      const [a, b] = worst.get(l.id) ?? [0, 0];
      this.crowdOf.set(l.id, b ? a / b : 0);
    }
    this.crowded = all ? stuck / all : 0;
    this.employed = workers ? placed / workers : 1;
    for (const l of city.lots.values()) if (l.zone !== Zone.Home && spare.has(l.id)) l.pop = this.capOf(l) - spare.get(l.id)!;
    this.trips = trips.length > 160 ? trips.filter((_, i) => i % Math.ceil(trips.length / 160) === 0) : trips;
  }

  private doorOf(o: Placed): number {
    let best = -1;
    let far = 255;
    for (const k of tilesUnder(this.world, o)) if (this.doorFar[k] < far) [best, far] = [this.door[k], this.doorFar[k]];
    return best;
  }

  private capOf(l: Lot): number {
    return TIERS[l.zone][l.tier - 1].cap * (l.hurt ? 0.5 : 1);
  }

  private hasEvent(kind: EventKind): boolean {
    return this.city.events.some((e) => e.kind === kind);
  }

  /** How happy the people of a home are, 0 to 100. */
  private mood(l: Lot, at: number): number {
    const { city, cover } = this;
    const water = cover.water[at];
    const [fire, faith, fun] = [cover.fire[at], cover.faith[at], cover.fun[at]];
    const work = this.employedOf.get(l.id) ?? 1;
    let h = 36;
    h += water ? 12 : l.tier === 1 ? -4 : -14;
    h += this.fed >= 1 ? 8 : 8 - (1 - this.fed) * 34;
    h += fire ? 5 : 0;
    // People in better homes expect more.
    h += faith ? 9 : l.tier > 1 ? -6 : 0;
    h += fun ? 10 : l.tier > 2 ? -8 : 0;
    h += work * 18 - 10;
    h += Math.min(10, this.nearby(this.charm, at, 4) * 0.8);
    const over = city.tax - TAX.start;
    // A little more is borne, much more drives people away.
    h -= over > 0 ? over * 2.5 + over * over * 0.45 : over * 1.6;
    h -= Math.min(22, (this.crowdOf.get(l.id) ?? 0) * 30);
    if (this.hasEvent("festival")) h += 9;
    if (city.shame > city.day) h -= 9;
    if (l.hurt) h -= 12;
    return clamp(h, 0, 100);
  }

  /** Counts the people and works out what the town wishes for. With `days`, they also move in and out. */
  private census(days: number): void {
    this.fresh();
    const { city } = this;
    let [pop, homes, mood, shop, work] = [0, 0, 0, 0, 0];
    const paddies = this.paddies * RICE.yield * (this.hasEvent("harvest") ? 0.35 : 1);
    for (const l of city.lots.values()) {
      const cap = this.capOf(l);
      const o = this.objects.get(l.id)!;
      const at = this.tileOf(o);
      if (days) {
        l.age += days;
        if (l.hurt) l.hurt = Math.max(0, l.hurt - days);
      }
      if (l.zone === Zone.Home) {
        const road = this.doorOf(o) >= 0;
        const goal = road ? this.mood(l, at) : 10;
        l.happy += clamp(goal - l.happy, -1.5, 1.5) * (days ? 1 : 0);
        if (days && !l.burn) {
          const want = cap * clamp((l.happy - 22) / 26, 0, 1);
          // People only come while the town has something to offer. They leave on their own account.
          if (l.pop < want && this.demand[Zone.Home] > -0.15) l.pop = Math.min(want, l.pop + 0.12 + cap * 0.03);
          else if (l.pop > want) l.pop = Math.max(want, l.pop - 0.1 - cap * 0.02);
          l.empty = l.pop < 0.5 ? l.empty + 1 : 0;
        }
        pop += l.pop;
        homes += cap;
        mood += l.happy * l.pop;
      } else {
        if (l.zone === Zone.Shop) shop += cap;
        else work += cap;
        const goal = l.pop / Math.max(1, cap);
        l.happy = clamp(l.happy + clamp(goal * 100 - l.happy, -2, 2) * (days ? 1 : 0), 0, 100);
        if (days) l.empty = l.pop < 0.5 && this.pop > 5 ? l.empty + 1 : 0;
      }
    }
    this.pop = pop;
    this.happy = pop ? mood / pop : 50;
    this.jobs = { shop, work };
    // Rice: what the fields give goes to the people first, and the rest into the store.
    const eat = pop || 1;
    if (days) {
      const store = RICE.store + this.granaries * RICE.granary;
      city.rice = clamp(city.rice + ((paddies - pop) * days) / DAYS, 0, Math.max(store, Math.min(city.rice, pop * 3)));
    }
    this.fed = paddies >= pop || city.rice > pop * 0.1 ? 1 : clamp(paddies / eat, 0, 1);
    const workers = pop * WORKERS;
    const room = homes - pop;
    const full = clamp(1 - (room - 6) / (homes * 0.2 + 10), -1, 1);
    const call = (shop + work + 10 - workers) / (8 + workers * 0.1);
    const liked = clamp((this.happy - 32) / 14, -1, 1);
    this.demand = [
      0,
      clamp(Math.min(call, full, liked, this.fed < 0.8 ? 0.1 : 1), -1, 1),
      clamp((pop * SHOP_SHARE + 2.5 - shop) / (3 + pop * 0.03), -1, 1),
      clamp((pop * WORK_SHARE + 3 - work) / (4 + pop * 0.035), -1, 1),
    ];
  }

  // Growing

  /** Whether a building fits on some tiles of one zone. Smaller buildings of `giving` tier or less may make room. */
  private fits(zone: Zone, x: number, y: number, w: number, d: number, self: Lot | null): { gives: Lot[]; tiles: number[] } | null {
    const { n, world, city } = this;
    if (x < 4 || y < 4 || x + w > n - 4 || y + d > n - 4) return null;
    const level = world.level[y * n + x];
    const tiles: number[] = [];
    const gives = new Set<Lot>();
    for (let j = y; j < y + d; j++)
      for (let i = x; i < x + w; i++) {
        const k = j * n + i;
        if (city.zones[k] !== zone || world.level[k] !== level || isRoad(world.mat[k]) || isWet(world.mat[k]) || world.mat[k] === Mat.Paddy) return null;
        if (this.full[k]) {
          const l = city.lots.get(this.full[k] - 1);
          if (!l || !self || l.burn || (l !== self && l.tier > self.tier)) return null;
          gives.add(l);
        }
        tiles.push(k);
      }
    if (!tiles.some((k) => this.door[k] >= 0)) return null;
    return { gives: [...gives], tiles };
  }

  /** Faces the road where it can. Fronts look down-left or down-right. */
  private faceOf(x: number, y: number, w: number, d: number): number {
    const { n, world } = this;
    const road = (i: number, j: number) => (isRoad(world.mat[j * n + i]) ? 1 : 0);
    let [front, side] = [0, 0];
    for (let q = 1; q <= ROAD_REACH; q++) {
      for (let i = x; i < x + w; i++) front += road(i, y + d - 1 + q) / q;
      for (let j = y; j < y + d; j++) side += road(x + w - 1 + q, j) / q;
    }
    return side > front ? 1 : front > side ? 0 : this.random() < 0.5 ? 1 : 0;
  }

  private grow(): void {
    const { city, n, world } = this;
    const add: Placed[] = [];
    const remove: Placed[] = [];
    const fresh: Lot[] = [];
    const taken = new Set<number>();
    const put = (zone: 1 | 2 | 3, tier: 1 | 2 | 3, x: number, y: number, facing: number, tiles: number[], gives: Lot[], pop: number, happy: number) => {
      const { keys } = TIERS[zone][tier - 1];
      const key = keys[Math.floor(this.random() * keys.length)];
      const [w, d] = footprintOf(key, facing);
      const spot = { key, variant: Math.floor(this.random() * defOf(key).variants), facing, x: x + w, y: y + d };
      const out = gives.map((l) => this.objects.get(l.id)!);
      const gone = new Set(out.map((o) => o.id));
      const here = new Set(tiles);
      // Plants whose leaves would reach into the walls go too.
      const plants = world.objects.filter((o) => isPlant(o.key) && (Math.abs(o.x - x - w / 2) < w / 2 + 0.31 && Math.abs(o.y - y - d / 2) < d / 2 + 0.31));
      if (world.objects.some((o) => !isPlant(o.key) && !gone.has(o.id) && tilesUnder(world, o).some((k) => here.has(k)))) return false;
      const o: Placed = { ...spot, id: this.id() };
      add.push(o);
      remove.push(...out, ...plants.filter((q) => !remove.includes(q)));
      for (const l of gives) city.lots.delete(l.id);
      fresh.push({ id: o.id, zone, tier, pop, happy, age: 0, empty: 0, burn: 0, hurt: 0 });
      for (const k of tiles) taken.add(k);
      return true;
    };

    // New buildings on empty ground.
    for (const zone of [Zone.Home, Zone.Shop, Zone.Work] as const) {
      const wish = this.demand[zone];
      if (wish <= 0.02) continue;
      let tries = wish * (0.2 + Math.sqrt(this.pop) / 60);
      tries = Math.floor(tries) + (this.random() < tries % 1 ? 1 : 0);
      if (this.eager.delete(zone)) tries = Math.max(1, tries);
      const open = tries > 0 ? this.openTiles(zone) : [];
      const [tier] = TIERS[zone];
      for (; tries > 0 && open.length; tries--) {
        let best: { score: number; x: number; y: number; facing: number; tiles: number[] } | null = null;
        for (let q = 0; q < 30; q++) {
          const k = open[Math.floor(this.random() * open.length)];
          const facing = this.random() < 0.5 ? 1 : 0;
          const [w, d] = footprintOf(tier.keys[0], facing);
          const [x, y] = [k % n, Math.floor(k / n)];
          const spot = this.fits(zone, x, y, w, d, null);
          if (!spot || spot.tiles.some((t) => taken.has(t))) continue;
          // Close to the road and snug against what is there, so no odd gaps are left.
          let score = -Math.min(...spot.tiles.map((t) => this.doorFar[t])) * 0.8 + this.random();
          for (let i = -1; i <= w; i++) for (const j of [-1, d]) score += this.edge(zone, (y + j) * n + x + i) ? 0.7 : 0;
          for (let j = 0; j < d; j++) for (const i of [-1, w]) score += this.edge(zone, (y + j) * n + x + i) ? 0.7 : 0;
          if (!best || score > best.score) best = { score, x, y, facing: w === d ? this.faceOf(x, y, w, d) : facing, tiles: spot.tiles };
        }
        if (best) put(zone, 1, best.x, best.y, best.facing, best.tiles, [], zone === Zone.Home ? 1 : 0, 50);
      }
    }

    // Better buildings in place of small ones.
    const lots = [...city.lots.values()];
    const looks = Math.ceil(lots.length * 0.03);
    for (let q = 0; q < looks; q++) {
      const l = lots[Math.floor(this.random() * lots.length)];
      if (!city.lots.has(l.id) || l.tier > 2 || this.waits(l)) continue;
      const o = this.objects.get(l.id)!;
      const tier = (l.tier + 1) as 2 | 3;
      const next = TIERS[l.zone][tier - 1];
      const own = tilesUnder(world, o);
      const [ox, oy] = [own[0] % n, Math.floor(own[0] / n)];
      const [ow, od] = footprintOf(o.key, o.facing);
      let best: { score: number; x: number; y: number; facing: number; tiles: number[]; gives: Lot[] } | null = null;
      for (const facing of [0, 1]) {
        const [w, d] = footprintOf(next.keys[0], facing);
        for (let y = oy - d + 1; y < oy + od; y++)
          for (let x = ox - w + 1; x < ox + ow; x++) {
            const spot = this.fits(l.zone, x, y, w, d, l);
            if (!spot || !spot.gives.includes(l) || spot.tiles.some((t) => taken.has(t))) continue;
            if (spot.gives.reduce((s, g) => s + TIERS[g.zone][g.tier - 1].cap, 0) > next.cap * 1.3) continue;
            const kept = own.filter((k) => spot.tiles.includes(k)).length;
            const waste = spot.gives.reduce((s, g) => s + tilesUnder(world, this.objects.get(g.id)!).filter((k) => !spot.tiles.includes(k)).length, 0);
            const score = kept * 0.5 - waste - (w !== d && facing !== this.faceOf(x, y, w, d) ? 0.5 : 0);
            if (!best || score > best.score) best = { score, x, y, facing: w === d ? this.faceOf(x, y, w, d) : facing, tiles: spot.tiles, gives: spot.gives };
          }
      }
      if (best) put(l.zone, tier, best.x, best.y, best.facing, best.tiles, best.gives, l.zone === Zone.Home ? Math.min(next.cap, best.gives.reduce((s, g) => s + g.pop, 0)) : 0, l.happy);
    }

    // Houses that nobody wants fall down after a while.
    for (const l of city.lots.values()) {
      if (l.empty < (l.zone === Zone.Home ? 45 : 90) || l.age < 60) continue;
      remove.push(this.objects.get(l.id)!);
      city.lots.delete(l.id);
    }
    if (!add.length && !remove.length) return;
    this.commit({ tiles: [], add, remove });
    for (const l of fresh) city.lots.set(l.id, l);
    this.stale = true;
  }

  private edge(zone: Zone, k: number): boolean {
    return this.full[k] > 0 || this.city.zones[k] !== zone;
  }

  private open: { at: number; tiles: number[][] } = { at: -1, tiles: [] };
  /** Whether another small building finds a place in a zone. */
  private hasRoom(zone: Zone.Home | Zone.Shop | Zone.Work): boolean {
    const { n } = this;
    return this.openTiles(zone).some((k) => [0, 1].some((f) => this.fits(zone, k % n, Math.floor(k / n), ...footprintOf(TIERS[zone][0].keys[0], f), null)));
  }

  /** Free tiles of a zone near a road, until something changes. */
  private openTiles(zone: Zone): number[] {
    if (this.open.at !== this.surveys) {
      const tiles: number[][] = [[], [], [], []];
      this.city.zones.forEach((z, k) => z && !this.full[k] && this.door[k] >= 0 && tiles[z].push(k));
      this.open = { at: this.surveys, tiles };
    }
    return this.open.tiles[zone];
  }

  /** Why a building does not get better yet. */
  waits(l: Lot): Line | null {
    if (l.tier === 3) return null;
    const { city, cover } = this;
    const next = TIERS[l.zone][l.tier];
    const at = this.tileOf(this.objects.get(l.id)!);
    const misses = (need: Need, name: string): Line | null => (cover[need][at] ? null : { text: "Needs {what}", with: { what: name } });
    if (next.rank > city.rank) return { text: "Grows when this is a {rank}", with: { rank: RANKS[next.rank].name } };
    if (l.burn || l.hurt) return { text: "Has to be repaired first" };
    const services = misses("water", "water") ?? (l.zone === Zone.Home ? misses("faith", "a place to pray") : null) ?? (l.tier === 2 ? (misses("fire", "a fire watch") ?? (l.zone === Zone.Work ? null : misses("fun", "entertainment"))) : null);
    if (services) return services;
    if (l.zone === Zone.Home) {
      const least = l.tier === 1 ? 54 : 64;
      if (l.happy < least) return { text: "Needs happiness of {n}", with: { n: least } };
      if (l.pop < TIERS[1][l.tier - 1].cap * 0.7) return { text: "Waits until it is lived in" };
      if (this.demand[Zone.Home] < 0.05) return { text: "Waits until more people want to come" };
    } else {
      if (l.pop < TIERS[l.zone][l.tier - 1].cap * 0.65) return { text: "Needs more workers" };
      if (this.demand[l.zone] < 0.05) return { text: "Waits until there is more demand" };
    }
    return l.age < 60 ? { text: "Too new to grow yet" } : null;
  }

  checkup(id: number): Checkup | null {
    this.fresh();
    const lot = this.city.lots.get(id);
    const o = this.objects.get(id);
    if (!lot || !o) return null;
    const at = this.tileOf(o);
    const has: Checkup["has"] = [{ need: "Road", ok: this.doorOf(o) >= 0 }, { need: "Water", ok: !!this.cover.water[at] }];
    if (lot.zone === Zone.Home) has.push({ need: "Rice", ok: this.fed >= 1 }, { need: "Work", ok: (this.employedOf.get(id) ?? 1) > 0.8 }, { need: "Shrine or temple", ok: !!this.cover.faith[at] });
    has.push({ need: "Fire watch", ok: !!this.cover.fire[at] });
    if (lot.zone !== Zone.Work) has.push({ need: "Entertainment", ok: !!this.cover.fun[at] });
    if (lot.zone === Zone.Home) has.push({ need: "Calm roads", ok: (this.crowdOf.get(id) ?? 0) < 0.1 });
    return { lot, cap: this.capOf(lot), name: TIERS[lot.zone][lot.tier - 1].name, has, waits: this.waits(lot) };
  }

  // Trouble

  private burn(): void {
    const { city } = this;
    const fire = city.events.find((e) => e.kind === "fire");
    if (!fire) return;
    const burning = [...city.lots.values()].filter((l) => l.burn);
    for (const l of burning) {
      l.burn++;
      const o = this.objects.get(l.id)!;
      const at = this.tileOf(o);
      if (this.cover.fire[at] && l.burn > 4) {
        l.burn = 0;
        this.news.push({ kind: "good", text: "The fire watch has put the fire out.", at });
      } else if (l.burn === 9 && this.random() < 0.6) {
        const next = [...city.lots.values()].find((q) => !q.burn && Math.abs(this.objects.get(q.id)!.x - o.x) < 5 && Math.abs(this.objects.get(q.id)!.y - o.y) < 5 && !this.cover.fire[this.tileOf(this.objects.get(q.id)!)]);
        if (next && fire.lots.length < 4) {
          next.burn = 1;
          fire.lots.push(next.id);
        }
      } else if (l.burn > 14) {
        city.lots.delete(l.id);
        this.commit({ tiles: [], add: [], remove: [o] });
        this.stale = true;
        this.fresh();
        this.news.push({ kind: "bad", text: "A building has burnt down. A bell tower nearby would have saved it.", at });
      }
    }
    if (!burning.some((l) => l.burn && city.lots.has(l.id))) fire.until = city.day;
    else fire.until = city.day + 5;
  }

  /** At most one thing goes wrong at a time, and seldom. */
  private chance(): void {
    const { city } = this;
    const m = this.monthOfYear;
    if (m === 7 && this.happy >= 60 && this.month - city.feast >= 10 && this.pop > 60) this.feast(45);
    if (!city.disasters || this.month < city.calm || city.events.some((e) => e.kind !== "festival")) return;
    const lots = [...city.lots.values()];
    if (lots.length < 12) return;
    const roll = this.random();
    const spot = (l: Lot) => this.tileOf(this.objects.get(l.id)!);
    if ((m === 7 || m === 8) && roll < 0.1) {
      const weak = lots.filter((l) => this.nearby(this.wood, spot(l), 4) < 2);
      const hit: Lot[] = [];
      for (let i = 0; i < Math.min(12, Math.ceil(lots.length * 0.06)) && weak.length; i++) hit.push(...weak.splice(Math.floor(this.random() * weak.length), 1));
      for (const l of hit) l.hurt = 100;
      city.events.push({ kind: "typhoon", until: city.day + (hit.length ? 100 : 6), lots: hit.map((l) => l.id), handled: !hit.length });
      this.news.push(hit.length ? { kind: "bad", text: "A typhoon has damaged {n} buildings. Trees nearby shelter them.", with: { n: hit.length }, at: spot(hit[0]) } : { kind: "info", text: "A typhoon passed. The trees sheltered every building." });
    } else if (m === 9 && roll < 0.14 && this.paddies) {
      city.events.push({ kind: "harvest", until: city.day + 150, lots: [] });
      this.news.push({ kind: "bad", text: "The harvest is poor. Granaries help until the spring." });
    } else if (roll > 1 - Math.min(0.05, 0.012 + lots.length * 0.0002)) {
      const open = lots.filter((l) => !this.cover.fire[spot(l)]);
      const from = open.length && this.random() < 0.8 ? open : lots;
      const l = from[Math.floor(this.random() * from.length)];
      l.burn = 1;
      city.events.push({ kind: "fire", until: city.day + 5, lots: [l.id] });
      this.news.push({ kind: "bad", text: "Fire! A building is burning.", at: spot(l) });
    } else return;
    city.calm = this.month + 7;
  }

  // Money

  budget(): Budget {
    this.fresh();
    const { city } = this;
    const rate = city.tax / TAX.start;
    const b: Books = { homes: 0, shops: 0, works: 0, services: 0, roads: this.roadUpkeep, fields: this.paddies * RICE.upkeep, office: RANKS[city.rank].office };
    for (const l of city.lots.values()) {
      const t = l.pop * TIERS[l.zone][l.tier - 1].tax * rate;
      if (l.zone === Zone.Home) b.homes += t;
      else if (l.zone === Zone.Shop) b.shops += t * (this.hasEvent("festival") ? 1.4 : 1);
      else b.works += t;
    }
    for (const o of this.world.objects) {
      const s = SERVICES[o.key];
      // What stood on the island before the town needs no money.
      if (s && o.mine) b.services += s.upkeep * (city.closed.has(o.id) ? 0.25 : 1);
    }
    const income = b.homes + b.shops + b.works;
    const costs = b.services + b.roads + b.fields + b.office;
    return { ...b, income, costs, net: income - costs };
  }

  private closeMonth(): void {
    const { city } = this;
    const { income: _i, costs: _c, net, ...books } = this.budget();
    const was = city.money;
    city.money += net;
    city.reports.push({ ...books, month: this.month - 1, money: city.money, pop: this.pop });
    if (city.reports.length > 24) city.reports.shift();
    if (city.money < 0 && was >= 0) this.news.push({ kind: "bad", text: "The town is in debt. Open the money book to fix it." });
    this.chance();
  }

  /** What is missing for the next rank. */
  nextRank(): { name: string; pop: number; happy: number; castle: boolean } | null {
    const r = RANKS[this.city.rank + 1];
    return r ? { name: r.name, pop: r.pop, happy: r.happy, castle: this.city.rank === 3 } : null;
  }

  private rise(): void {
    const { city } = this;
    const next = this.nextRank();
    if (!next || this.pop < next.pop || this.happy < next.happy || (next.castle && !this.count("building.castle"))) return;
    city.rank++;
    const { gift, name } = RANKS[city.rank];
    city.money += gift;
    if (city.rank === 4) city.won = true;
    this.news.push({ kind: "good", rank: city.rank, text: "This is now a {rank}! A gift of {n} mon and new buildings.", with: { rank: name, n: gift } });
  }

  // Advice

  /** The one thing that the town needs most. */
  advice(): Advice {
    this.fresh();
    const { city, demand } = this;
    const b = this.budget();
    const lots = [...city.lots.values()];
    const homes = lots.filter((l) => l.zone === Zone.Home);
    const spot = (l: Lot) => this.tileOf(this.objects.get(l.id)!);
    const lacks = (need: Need, tier = 1) => homes.filter((l) => l.tier >= tier && !this.cover[need][spot(l)]);
    const most = (list: Lot[], part: number) => list.length > Math.max(1, homes.length * part);
    if (city.money < 0 && city.tax > 15 && this.happy < 55) return { text: "High taxes drive people away. Lower the tax and ask the lord to pay the debt.", open: "money" };
    if (city.money < 0) return { text: "The town is in debt. Raise the tax, shut a service, or ask the lord for help.", open: "money" };
    if (!homes.length && !this.hasRoom(Zone.Home)) return { text: "Paint a home zone beside a road.", item: "zone.home" };
    const dry = lacks("water");
    if (most(dry, 0.25)) return { text: "Homes have no water. Build a well near them.", item: "decor.well", at: spot(dry[0]) };
    if (this.fed < 1 || (this.paddies * RICE.yield < this.pop && city.rice < this.pop)) return { text: "Rice is running short. Lay out {n} more paddies.", with: { n: Math.max(4, Math.ceil((this.pop * 1.1 - this.paddies * RICE.yield) / RICE.yield)) }, item: "ground.paddy" };
    if (b.net < 0 && city.money < -b.net * 12) return { text: "The town spends more than it earns. Look at the money book.", open: "money" };
    if (this.employed < 0.85) {
      const zone = demand[Zone.Work] >= demand[Zone.Shop] ? Zone.Work : Zone.Shop;
      if (!this.hasRoom(zone)) return zone === Zone.Work ? { text: "People look for work. Paint a workshop zone.", item: "zone.work" } : { text: "People look for work. Paint a shop zone.", item: "zone.shop" };
    }
    if (demand[Zone.Shop] > 0.3 && !this.hasRoom(Zone.Shop)) return { text: "People want to buy things. Paint a shop zone.", item: "zone.shop" };
    if (demand[Zone.Work] > 0.3 && !this.hasRoom(Zone.Work)) return { text: "The town needs more workshops. Paint a workshop zone.", item: "zone.work" };
    if (this.crowded > 0.2) return { text: "The roads are crowded. Pave them with stone or build a second way.", item: "ground.flag" };
    const faith = lacks("faith");
    if (most(faith, 0.3) && homes.length > 5) return { text: "People want a place to pray.", item: "decor.hokora", at: spot(faith[0]) };
    if (city.rank >= 1) {
      const fires = lacks("fire");
      if (most(fires, 0.3)) return { text: "Nobody watches for fires. Build a bell tower.", item: "building.bell", at: spot(fires[0]) };
      const fun = lacks("fun", 2);
      if (fun.length > homes.length * 0.3) return { text: "People want some fun. Build a garden pavilion.", item: "building.gazebo", at: spot(fun[0]) };
    }
    // What keeps the most buildings from getting better.
    const held = new Map<string, number[]>();
    for (const l of lots) {
      const what = this.waits(l)?.with?.what;
      if (typeof what === "string") held.set(what, [...(held.get(what) ?? []), spot(l)]);
    }
    const [worst] = [...held].sort((p, q) => q[1].length - p[1].length);
    if (worst && worst[1].length > Math.max(3, lots.length * 0.08)) {
      const [what, spots] = worst;
      return { text: "{n} buildings could grow, but need {what}.", with: { n: spots.length, what }, item: HELPS[what], at: spots[0] };
    }
    if (demand[Zone.Home] > 0.3 && !this.hasRoom(Zone.Home)) return { text: "People want to move here. Paint more home zones.", item: "zone.home" };
    if (city.tax > 13 && this.happy < 60) return { text: "The tax is high. A lower one makes people happier.", open: "money" };
    const next = this.nextRank();
    if (next) {
      const land = ([[Zone.Home, "zone.home"], [Zone.Shop, "zone.shop"], [Zone.Work, "zone.work"]] as const).filter(([z]) => demand[z] >= 0.05 && !this.hasRoom(z)).sort((p, q) => demand[q[0]] - demand[p[0]])[0];
      if (this.pop < next.pop) return { item: land?.[1], text: "Grow to {n} residents to become a {rank}.", with: { n: next.pop, rank: next.name } };
      if (this.happy < next.happy) return { text: "Raise happiness to {n} to become a {rank}.", with: { n: next.happy, rank: next.name } };
      if (next.castle) return { text: "The town is ready for its castle. It costs {n} mon.", with: { n: SERVICES["building.castle"]!.price }, item: "building.castle" };
    }
    return { text: "The town is doing well. Make it beautiful, or hold a festival.", open: "money" };
  }

  // Guide for a new player

  guideStep(): void {
    const { city } = this;
    if (city.guide < 0) return;
    const at = city.guide;
    while (city.guide < GUIDE.length && GUIDE[city.guide].done(this)) city.guide++;
    if (city.guide === at) return;
    if (city.guide >= GUIDE.length) {
      city.guide = -1;
      city.money += GUIDE_GIFT;
      this.news.push({ kind: "good", text: "Well done! Here are {n} mon to go on with. Missions bring more.", with: { n: GUIDE_GIFT } });
    } else this.news.push({ kind: "step", text: "" });
  }

  /** Where the guide wants something built: the ends of a road, the corners of a zone, or one tile. */
  guideSpot(): { from: number; to: number } | null {
    const step = GUIDE[this.city.guide];
    if (!step?.room) return null;
    const { n } = this;
    const [w, d] = step.room;
    const { mat, level } = this.world;
    const tilesOf = (x: number, y: number, w: number, d: number) => Array.from({ length: w * d }, (_, i) => (y + Math.floor(i / w)) * n + x + (i % w));
    const ok = (tiles: number[]) => {
      if (!tiles.every((k) => !this.full[k] && !this.city.zones[k] && level[k] === level[tiles[0]] && !isWet(mat[k]) && !isRoad(mat[k]) && mat[k] !== Mat.Paddy)) return false;
      if (step.item === "ground.path") return isRoad(mat[tiles[tiles.length - 1] + n]);
      if (step.item === "decor.well") return this.near(tiles[0], 6) > 3;
      return tiles.every((k) => this.door[k] >= 0);
    };
    this.fresh();
    let best: { score: number; tiles: number[] } | null = null;
    const [sx, sy] = shiftOf(n);
    const [cx, cy] = [122 + sx, 135 + sy];
    // A zone may lie along a road in either direction.
    for (const [a, b] of w === d || w === 1 ? [[w, d]] : [[w, d], [d, w]])
      for (let y = cy - 22; y < cy + 16; y++)
        for (let x = cx - 24; x < cx + 26; x++) {
          let score = Math.hypot(x + a / 2 - cx, (y + b / 2 - cy) * 1.2);
          if (best && score >= best.score + (step.item === "decor.well" ? 30 : 0)) continue;
          const tiles = tilesOf(x, y, a, b);
          if (!ok(tiles)) continue;
          // A well is worth most where the most homes are.
          if (step.item === "decor.well") score -= this.near(tiles[0], 6) * 0.6;
          // Whatever stands in front would hide it.
          for (const k of tiles) for (let i = 1; i < 5; i++) if (this.full[k + i * (n + 1)]) score += 1.5;
          if (!best || score < best.score) best = { score, tiles };
        }
    if (!best) return null;
    const [first, last] = [best.tiles[0], best.tiles[best.tiles.length - 1]];
    // A road is drawn away from the road that is there.
    return step.item === "ground.path" ? { from: last, to: first } : { from: first, to: last };
  }

  /** Home tiles around a place. */
  private near(at: number, range: number): number {
    let c = 0;
    this.within(at, range, (k) => (c += this.city.zones[k] === Zone.Home ? 1 : 0));
    return c;
  }

  /** Road tiles that the player laid since the island was opened. */
  roadsBuilt = 0;

  // Missions

  /** The next few missions with how far they are. */
  quests(): { id: string; text: string; with: Record<string, string | number>; have: number; need: number; gift: number; item?: string }[] {
    this.fresh();
    return QUESTS.filter((q) => !this.city.quests.has(q.id)).slice(0, 3).map((q: Quest) => {
      const need = q.need;
      return { id: q.id, text: q.text, with: { n: need, ...q.with }, have: Math.min(need, Math.floor(q.have(this))), need, gift: q.gift, item: q.item };
    });
  }

  /** Takes the reward of a finished mission. */
  claim(id: string): string | null {
    const q = this.quests().find((x) => x.id === id);
    if (!q || q.have < q.need) return "This mission is not finished yet";
    this.city.quests.add(id);
    this.city.money += q.gift;
    this.news.push({ kind: "good", text: "Mission done! {n} mon from the lord.", with: { n: q.gift } });
    return null;
  }
}
