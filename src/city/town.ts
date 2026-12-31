import { isDock, OLD_DOCK, PIER } from "../world/pier";
import { layLine, lineOf, stopOf, trackOf, type Laid as LaidLine, type Line as Route } from "../world/route";
import { isOver, linkedMetros, METRO } from "../world/rails";
import { FERRY, linkedFerries, suits } from "../world/shores";
import { GOODS, REALM_IDS, type Realm } from "../joy/goods";
import { lay, type Laid, type Quarter } from "../world/quarter";
import { defOf, footprintOf, type SpriteKey } from "../art/registry";
import { footingOf, isCrop, isPlant, itemOf } from "../art/catalog";
import { applyEdit, canPlace, isEmpty, nextId, shapeGround, tilesUnder, type Edit, type TileChange, snap } from "../world/edit";
import { shiftOf } from "../world/generate";
import { spunFrom } from "../world/spin";
import { isWet, Mat, type Placed, type World } from "../world/types";
import { boost, gradeOf, reachOf, shareOf, upkeepAt } from "./upgrades";
import { CATCH, workOf, capOfKey, charm, cityItem, CROP, CROSSING, DAYS, WEEK, LEAST, DECREE_SLOTS, DECREES, DIRT, DIRT_RANGE, FARM_FOOD, FIRST_MONTH, FISH_FOOD, LEVY_NAMES, LOANS, NEED_NAME, NEEDS, RANKS, RICE, ROAD, ROAD_REACH, SERVICES, SHOP_SHARE, TAX, tiersOf, TOLL, TRACK, TRADE, VISITS, YARD, WORKERS, WORK_SHARE, yieldOf, Zone, ZONE_PRICE, ZONES, zoneOf, type CityItem, type Decree, type Land, type Level, type Levy, type Need, type Tier } from "./rules";
import { remember, reward } from "./annals";
import { active, circlePay, lift, serve } from "./circle";
import { labour, storeOf } from "./market";
import { gain, guestsOf, joyOf, moodOf, worldRealm } from "../joy/joy";
import { press, seaMood } from "./abyss";
import { altarBarred, ALTAR, boon, shine } from "./heaven";
import { appetite, dampness, dryOnes, farmsNow, farmTax, fieldsNow, homeTax, now as season, priceNow, thirst, turn } from "./seasons";
import { bedPay, guestsIn } from "./procession";
import { DIKE, DIKE_REACH, restore } from "./dikes";
import { craftOf, ponder, roomOf, upkeepOf } from "./eras";
import { daily, fixPriceOf, monthly, settleEvent, unleash } from "./affairs";
import { KINS, ORE, WAYS, drawOf } from "./realm";
import { flowOf, tradeOf, type Flow } from "./mana";
import { realmOf } from "../joy/goods";
import { progress, tellOf, tendFavours } from "./favours";
import { causesOf, ratesOf, simmer, smart, willing } from "./unrest";
import { facesOf, itemFor, lacking, wishOf } from "./wishes";
import { newDesk, type Alarm, type Desk } from "./desk";
import { civic, temper, weekly, type Said } from "./civic";
import { gloom, live, skill, type Errand } from "./life";
import { GUIDE, QUESTS, type Quest } from "./guide";
import { forWorld, lessonKey, lessonOf, lessonsOf, type Lesson } from "./lessons";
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
  /** Age that begins. */
  age?: number;
  /** The sun came back above the clouds. */
  sun?: boolean;
}

/** A building that is not there yet. */
export type Spot = Pick<Placed, "key" | "variant" | "facing" | "x" | "y">;

export interface Advice extends Line {
  /** Card in the building menu that helps. */
  item?: string;
  open?: "money" | "gate" | "mood";
  /** A lesson that Kon offers. */
  learn?: string;
  at?: number;
  /** Request of a resident that this is about. */
  ask?: number;
  /** What people miss, in a few words. */
  title?: string;
  /** Somebody of the town says it, not Kon. */
  face?: SpriteKey;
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
  /** Magic steel that it takes. */
  ore?: number;
  /** A building that stands somewhere else now: its number before and after. */
  moved?: [from: number, to: number];
}

/** What the player gets for finishing the guide. */
export const GUIDE_GIFT = 300;

/** What grows on tiles that are too narrow for a building. The first is for farms. */
const GARDEN: Record<"home" | "moon", SpriteKey[]> = {
  home: ["nature.vegetables", "nature.flowers", "nature.azalea", "nature.bush"],
  moon: ["nature.stargrass", "nature.moonflower", "nature.glowcap", "nature.starbloom"],
};

export const noDeal = (): Deal => ({ tiles: [], tilePrice: [], add: [], addPrice: 0, remove: [], removePrice: 0, zones: [], zonePrice: 0, lots: [] });
export const flip = (d: Deal): Deal => ({
  tiles: d.tiles.map(([k, a, b, c, e]) => [k, c, e, a, b]), tilePrice: d.tilePrice.map((p) => -p),
  add: d.remove, addPrice: -d.removePrice, remove: d.add, removePrice: -d.addPrice,
  zones: d.zones.map(([k, a, b]) => [k, b, a]), zonePrice: -d.zonePrice, lots: d.lots, ore: -(d.ore ?? 0), ...(d.moved ? { moved: [d.moved[1], d.moved[0]] as [number, number] } : {}),
});
/** The four ways, each a quarter turn from the last. */
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

export const costOf = (d: Deal) => d.tilePrice.reduce((a, b) => a + b, 0) + d.add.length * d.addPrice + d.remove.length * d.removePrice + d.zones.length * d.zonePrice;
const nothing = (d: Deal) => !d.tiles.length && !d.add.length && !d.remove.length && !d.zones.length;

export type Offer = { ok: true; deal: Deal; cost: number } | { ok: false; why: string };

const isRoad = (m: number) => ROAD[m as Mat] !== undefined;
/** Rails and caravan lanes: nobody lives beside them, but they are ways too. */
const isTrack = (m: number) => TRACK[m as Mat] !== undefined;
export interface LessonView { id: string; name: string; text: string; item?: string; open?: "eras" | "heaven" | "abyss" | "market" | "worlds" | "fish"; at: number; of: number; have: number; need: number }

export type Reach = Need | "ride" | "post" | "ward";
const REACHES: Reach[] = [...NEEDS, "ride", "post", "ward"];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const WAYS4 = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

const LATER_NEEDS: Need[] = ["clean", "health", "learn", "safety"];

/** The first thing to build for each need. */
const HELPS: Record<string, string> = { water: "decor.well", "a place to pray": "decor.hokora", "a fire watch": "building.bell", entertainment: "building.gazebo", cleanliness: "building.wasteyard", "a doctor": "building.clinic", "a school": "building.school", "a night watch": "building.watchhouse", "turning power": "building.windmill" };
/** How the needs are called inside a sentence. */
export const PHRASE: Record<Need, string> = { water: "water", fire: "a fire watch", faith: "a place to pray", fun: "entertainment", clean: "cleanliness", health: "a doctor", learn: "a school", safety: "a night watch" };

/** What a home or shop has and what it misses, for its card. */
export interface Checkup {
  lot: Lot;
  cap: number;
  name: string;
  has: { need: string; ok: boolean }[];
  /** Why it does not grow. Null when it is at its best or about to grow. */
  waits: Line | null;
  /** Levels that this kind of building has. */
  levels: number;
  given?: string;
}

export interface Budget extends Books {
  income: number;
  costs: number;
  net: number;
  /** Where the tax on work outside the zones comes from, the largest first. */
  paths: { name: string; people: number; sum: number }[];
}

/**
 * The rules of the town. It knows nothing about the screen: changes to the island go out through `commit`,
 * which the engine draws and a test simply applies.
 */
/** Stone road that a building lays round itself is one of planks where it lies on a platform. */
const planked = (tiles: Edit["tiles"]): Edit["tiles"] => tiles.map((t) => (t[1] === Mat.Deck ? [t[0], t[1], t[2], Mat.Board, t[4]] : t));

export class Town {
  readonly city: City;
  news: News[] = [];
  /** Wish for more of each zone, -1 to 1. */
  demand: [none: number, home: number, shop: number, work: number, farm: number] = [0, 0, 0, 0, 0];
  /** 0 to 100, over all residents. */
  happy = 50;
  pop = 0;
  /** Jobs that exist, by zone. */
  jobs = { shop: 0, work: 0, farm: 0 };
  /** People at work in services, restaurants, offices and on boats, by building. */
  readonly posts = new Map<number, number>();
  /** Jobs that those have, and how many are taken. */
  extra = { jobs: 0, staff: 0 };
  /** Tiles of bridge that stand over water. */
  bridged = 0;
  /** What Kon gave for a lesson, until the player has seen it. */
  prize: { name: string; mon: number; goods: string[] } | null = null;
  /** What keeps new people away: no work, no empty homes, bad mood or hunger. */
  brake: "work" | "full" | "mood" | "rice" = "work";
  /** People at work, by zone. */
  staff = { shop: 0, work: 0, farm: 0 };
  /** Residents by class: commoners, merchants, nobles. */
  classes: [number, number, number] = [0, 0, 0];
  /** Meals that a month brings. */
  harvest = 0;
  /** The same without the season. */
  usual = 0;
  /** Trips that leave the roads for palanquins, boats, trams and warp stones. */
  riders = 0;
  /** Mana and turning power: what there is and what is asked for. */
  flow: Flow = { groups: [], live: new Set(), mana: [0, 0], power: [0, 0], grid: { asked: 0, made: 0, carried: 0, there: 0 }, linked: new Set() };
  /** Stone road and highway of the town, in tiles. */
  paved = 0;
  employed = 1;
  /** Share of the rice that the town needs and gets. */
  fed = 1;
  /** Share of trips on crowded roads. */
  crowded = 0;
  /** People on each road tile in a month. */
  load: Float32Array;
  /** Ways that people take, as road tiles. */
  trips: number[][] = [];
  /** Ways of the caravans to and from the gate, and of the trams along their rails. */
  caravans: number[][] = [];
  rails: number[][] = [];
  /** Goes up when the zones change. */
  zoneRevision = 0;

  readonly n: number;
  /** Id + 1 of whatever stands on a tile, plants aside. */
  full: Int32Array;
  objects = new Map<number, Placed>();
  /** Nearest road tile within reach, or -1. */
  private door: Int32Array;
  private doorFar: Uint8Array;
  cover: Record<Reach, Uint8Array>;
  /** Dirt from workshops and kilns. */
  dirt: Float32Array;
  private roadCap: Float32Array;
  /** How many of each kind are open. */
  private opened = new Map<SpriteKey, number>();
  /** The same with each one counted for as much as it was made better. */
  private weighed = new Map<SpriteKey, number>();
  /** A building was made better, and the picture does not show it yet. */
  restyled = false;
  private tolls: [door: number, lift: number][] = [];
  private laned = false;
  readonly charm: Float32Array;
  wood: Uint8Array;
  private ids: number;
  private roads = 0;
  private roadUpkeep = 0;
  paddies = 0;
  /** People that vegetables and fruit feed, tiles of them, and how many kinds there are. */
  greens = 0;
  /** Meals in a month out of the water. */
  caught = 0;
  beds = 0;
  crops = 0;
  /** Those far from any water, which suffer in summer. */
  dryPaddies = 0;
  /** All tiles of paddies, for whoever works on them. */
  paddyTiles: number[] = [];
  /** Tiles that a dike keeps from storm and flood. */
  dike: Uint8Array;
  /** Open water. */
  shore: Uint8Array;
  /** Freshly painted zones, whose first building comes at once. */
  private eager = new Set<Zone>();
  /** What the player has seen or done since the island was opened. Only the guide asks. */
  readonly seen = { moved: false, fast: false, paused: false, tax: false };
  private granaries = 0;
  stale = true;
  /** What people carry through the streets now. The picture takes them from here. */
  errands: Errand[] = [];
  /** What goes wrong right now, those of it that are new, and what people write to each other. None of it is saved. */
  desk: Desk = newDesk();
  alarmed: Alarm[] = [];
  chat: Said[] = [];
  /** People were warned of what comes now. */
  braced = false;
  /** The artist waits for the picture to be made. */
  sitting = false;
  /** Homes that somebody left for the last time, until the funeral. */
  farewells: number[] = [];
  private luck: number;
  private surveys = 0;
  private staleTrips = true;
  private readonly employedOf = new Map<number, number>();
  private readonly crowdOf = new Map<number, number>();

  constructor(readonly world: World, readonly commit: (e: Edit) => void = (e) => applyEdit(world, e), private newId?: () => number) {
    if (!world.city) throw new Error("No town here");
    this.city = world.city;
    this.luck = this.city.seed ^ 0x51f15e;
    this.n = world.size;
    const n2 = this.n * this.n;
    this.full = new Int32Array(n2);
    this.door = new Int32Array(n2);
    this.doorFar = new Uint8Array(n2);
    this.load = new Float32Array(n2);
    this.charm = new Float32Array(n2);
    this.wood = new Uint8Array(n2);
    this.dirt = new Float32Array(n2);
    this.dike = new Uint8Array(n2);
    this.shore = new Uint8Array(n2);
    this.roadCap = new Float32Array(n2);
    this.cover = Object.fromEntries(REACHES.map((q) => [q, new Uint8Array(n2)])) as Record<Reach, Uint8Array>;
    this.ids = nextId(world);
    this.survey();
    this.travel();
    this.census(0);
  }

  /** The island was turned: this is still the same town, and numbers of buildings are never used twice. */
  inherit(was: Town): void {
    this.ids = Math.max(this.ids, was.ids);
    this.luck = was.luck;
    Object.assign(this.seen, was.seen);
    this.roadsBuilt = was.roadsBuilt;
    this.sitting = was.sitting;
    this.news.push(...was.news);
    for (const z of was.eager) this.eager.add(z);
  }

  /** Levels of each zone in this country. */
  get tiers(): Record<Land, Tier[]> {
    return tiersOf(this.city.place);
  }
  /** Everybody, here and in the other towns. */
  get everyone(): number {
    return this.pop + this.city.sisters.reduce((s, q) => s + q.pop, 0);
  }
  /** A thing for this rank may be built. */
  allows(rank: number): boolean {
    return this.city.sandbox || rank <= this.city.rank;
  }
  /** Open buildings of a kind. */
  open(key: SpriteKey): number {
    this.fresh();
    return this.opened.get(key) ?? 0;
  }
  /** What the open buildings of a kind do together, where a plain one counts as 1. */
  might(key: SpriteKey): number {
    this.fresh();
    return this.weighed.get(key) ?? 0;
  }
  /** How far one service reaches. */
  reach(o: Placed): number {
    return Math.round(reachOf(o.key, gradeOf(this.city, o.id)) * lift(this.city, o.key));
  }
  /** Whether one of a kind has the mana that it needs. */
  live(key: SpriteKey): boolean {
    this.fresh();
    return this.world.objects.some((o) => o.key === key && this.flow.live.has(o.id));
  }
  id(): number {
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

  /** Everything new since the last look. What people will talk about for years goes into the chronicle. */
  hear(): News[] {
    const list = this.news.splice(0);
    for (const n of list) remember(this.city, n);
    return list;
  }

  /** Dice for small things, apart from those of the great ones. */
  chance(): number {
    this.luck = (Math.imul(this.luck, 1664525) + 1013904223) >>> 0;
    const v = this.luck ^ (this.luck >>> 15);
    return ((v ^ (v << 7)) >>> 0) / 4294967296;
  }

  random(): number {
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

  tileOf(o: Omit<Placed, "id">): number {
    const [w, d] = footprintOf(o.key, o.facing);
    const large = w > 1 || d > 1;
    return Math.floor(large ? o.y - d / 2 : o.y) * this.n + Math.floor(large ? o.x - w / 2 : o.x);
  }

  tileOfId(id: number): number | undefined {
    const o = this.objectOf(id);
    return o && this.tileOf(o);
  }

  /** Goes up whenever the island was read again. */
  get looked(): number {
    return this.surveys;
  }
  /** Part of the people of a home who found work, and of their trips on crowded roads. */
  jobOf(id: number): number {
    return this.employedOf.get(id) ?? 1;
  }
  crowdAt(id: number): number {
    return this.crowdOf.get(id) ?? 0;
  }

  /** Does the slow parts of looking at the town again, one for each call. True once nothing is left. */
  ready(): boolean {
    if (this.stale) return this.survey(), false;
    if (this.narrow.at !== this.surveys) return this.leftovers(), false;
    return true;
  }
  fresh(): void {
    if (this.stale) this.survey();
  }

  /** Reads the island again: what stands where, roads, services and beauty. */
  /** Metro stations that no tunnel joins to another one. */
  idle: number[] = [];
  private survey(): void {
    this.surveys++;
    this.stale = false;
    this.staleTrips = true;
    const { world, n, city } = this;
    this.full.fill(0);
    this.charm.fill(0);
    this.wood.fill(0);
    this.objects.clear();
    for (const q of REACHES) this.cover[q].fill(0);
    this.dirt.fill(0);
    this.dike.fill(0);
    this.opened.clear();
    this.weighed.clear();
    const stations: number[] = [];
    const tollgates: Placed[] = [];
    const mana: Placed[] = [];
    let gate: Placed | null = null;
    // Trains that lack power come late, and fewer people take them.
    const dim = this.dim;
    let metros: Map<number, number> | null = null;
    let ferries: Set<number> | null = null;
    this.idle = [];
    this.granaries = this.caught = 0;
    const grown = new Map<string, number>();
    for (const o of world.objects) {
      if (isCrop(o.key)) grown.set(o.key, (grown.get(o.key) ?? 0) + 1);
      this.objects.set(o.id, o);
      const at = this.tileOf(o);
      const nice = charm(o.key);
      if (nice) this.charm[at] += nice;
      if (o.key.startsWith("tree.")) this.wood[at]++;
      if (!isPlant(o.key) && !isOver(o.key)) for (const k of tilesUnder(world, o)) this.full[k] = o.id + 1;
      if (o.key === DIKE) this.within(at, DIKE_REACH, (k) => (this.dike[k] = 1));
      const s = SERVICES[o.key];
      const lot = city.lots.get(o.id);
      if (lot?.zone === Zone.Work) this.soil(at, DIRT[lot.tier]);
      if (!s && o.key !== "light.mana") continue;
      if (city.closed.has(o.id)) continue;
      this.opened.set(o.key, (this.opened.get(o.key) ?? 0) + 1);
      const grade = gradeOf(city, o.id);
      this.weighed.set(o.key, (this.weighed.get(o.key) ?? 0) + boost(grade));
      if (o.key === "light.mana" || s!.need === "mana" || s!.need === "gate" || s!.need === "ward" || o.key === "building.magetower" || o.key === "building.warpstone") mana.push(o);
      if (CATCH[o.key]) this.caught += CATCH[o.key]! * boost(grade) * suits(world, o);
      if (o.key === "building.kiln") this.soil(at, 7);
      if (/^grid\.\d\.plant$/.test(o.key)) this.soil(at, 9);
      if (!s) continue;
      if (o.key === "building.moongate") gate = o;
      if (o.key === "building.station") stations.push(o.id);
      else if (o.key === "building.tollgate") tollgates.push(o);
      else if (s.need === "rice") this.granaries += boost(grade);
      // A metro station without a tunnel to another one leads nowhere.
      else if (METRO.test(o.key) && !(metros ??= linkedMetros(world)).has(o.id)) this.idle.push(o.id);
      // Neither does a ferry pier with no other one on its water.
      else if (FERRY.test(o.key) && !(ferries ??= linkedFerries(world)).has(o.id)) this.idle.push(o.id);
      else if (s.need === "ride" && o.key !== "building.warpstone") this.serve("ride", at, this.reach(o), shareOf(o.key, grade) * (dim && drawOf(o.key) ? 0.6 : 1));
      else if (s.need !== "ward" && s.need in this.cover) this.spread(this.cover[s.need as Reach], at, this.reach(o), 1 + grade);
    }
    this.beds = [...grown.values()].reduce((a, b) => a + b, 0);
    this.crops = grown.size;
    this.greens = this.beds * CROP.yield * (1 + CROP.mix * Math.max(0, grown.size - 1));
    this.flow = flowOf(this, mana);
    for (const o of mana) {
      if (!this.flow.live.has(o.id)) continue;
      const s = SERVICES[o.key];
      if (s?.need === "ward") this.spread(this.cover.ward, this.tileOf(o), this.reach(o));
      if (o.key === "building.warpstone") this.serve("ride", this.tileOf(o), this.reach(o), shareOf(o.key, gradeOf(city, o.id)));
    }
    this.track(stations);
    for (const id of city.lots.keys()) if (!this.objects.has(id)) city.lots.delete(id);
    for (const id of city.closed) if (!this.objects.has(id)) city.closed.delete(id);

    this.layRoads();
    this.roadUpkeep = this.paved = this.bridged = 0;
    for (let q = 0; q < this.roadTiles.length; q++) {
      const k = this.roadTiles[q];
      const m = world.mat[k];
      const road = ROAD[m as Mat]!;
      if (m === Mat.Board && [1, -1, world.size, -world.size].some((d) => isWet(world.mat[k + d]))) this.bridged++;
      // The old paths over the hills are not the town's to keep.
      if (this.inTown(k)) {
        this.roadUpkeep += road.upkeep;
        if (m === Mat.Flag || m === Mat.Grand) this.paved++;
      }
      this.roadCap[k] = road.cap * (this.crossing[q] ? (this.cover.post[k] ? CROSSING.post : CROSSING.bare) : 1);
    }
    this.paddies = this.paddyTiles.length;
    this.dryPaddies = this.paddies ? dryOnes(this, this.paddyTiles, this.damp) : 0;
    this.tolls = tollgates.map((o) => [this.doorOf(o), boost(gradeOf(city, o.id))]);
    this.gateDoor = gate ? this.doorOf(gate) : -1;
    this.laned = false;
    if (gate) {
      let lane = 0;
      this.within(this.tileOf(gate), 9, (k) => (lane += world.mat[k] === Mat.Lane ? 1 : 0));
      this.laned = lane >= 12;
    }
  }
  /** Road at the gate, or -1. */
  private gateDoor = -1;

  /** The ground as it was when its roads were last read. Most days nobody digs, and then all of this still holds. */
  private ground: { mat: Uint8Array; level: Uint8Array } | null = null;
  private roadTiles: number[] = [];
  /** Where roads meet, by place in the list of roads. */
  private crossing: boolean[] = [];

  /** Finds the roads, the way from every tile to the nearest one, fields and shores. */
  private layRoads(): void {
    const { world, n } = this;
    const { mat, level } = world;
    const was = this.ground;
    if (was && was.mat.length === mat.length) {
      let k = 0;
      while (k < mat.length && was.mat[k] === mat[k] && was.level[k] === level[k]) k++;
      if (k === mat.length) return;
    }
    this.ground = { mat: Uint8Array.from(mat), level: Uint8Array.from(level) };
    this.door.fill(-1);
    this.doorFar.fill(255);
    this.roadTiles = [];
    this.crossing = [];
    this.paddyTiles = [];
    for (let k = 0; k < mat.length; k++) {
      const m = mat[k];
      if (m === Mat.Paddy) this.paddyTiles.push(k);
      this.shore[k] = isWet(m) ? 1 : 0;
      if (!ROAD[m as Mat]) continue;
      this.roadTiles.push(k);
      const [i, j] = [k % n, Math.floor(k / n)];
      // Where roads meet, people wait for each other, unless somebody waves them through.
      const arms = m === Mat.Board ? 0 : WAYS4.reduce((c, [a, b]) => c + (isRoad(mat[k + a + b * n]) ? 1 : 0), 0);
      const inner = arms === 4 && isRoad(mat[k + 1 + n]) && isRoad(mat[k - 1 - n]) && isRoad(mat[k + 1 - n]) && isRoad(mat[k - 1 + n]);
      this.crossing.push(arms > 2 && !inner);
      for (let b = -ROAD_REACH; b <= ROAD_REACH; b++)
        for (let a = -ROAD_REACH; a <= ROAD_REACH; a++) {
          const [x, y] = [i + a, j + b];
          if (x < 0 || y < 0 || x >= n || y >= n) continue;
          const q = y * n + x;
          const far = Math.max(Math.abs(a), Math.abs(b)) * 2 + (a && b ? 1 : 0);
          if (far < this.doorFar[q] && Math.abs(level[q] - level[k]) <= 1) {
            this.doorFar[q] = far;
            this.door[q] = k;
          }
        }
    }
    this.roads = this.roadTiles.length;
    this.damp = dampness(this, isWet);
  }
  private damp: Uint8Array = new Uint8Array(0);

  /** Workshops spread dirt, most of it close by. */
  private soil(at: number, much: number): void {
    if (much) this.within(at, DIRT_RANGE, (k) => (this.dirt[k] += much * (1 - Math.hypot((k % this.n) - (at % this.n), Math.floor(k / this.n) - Math.floor(at / this.n)) / (DIRT_RANGE + 1))));
  }

  private serve(what: Reach, at: number, range: number, share: number): void {
    const map = this.cover[what];
    this.within(at, range, (k) => (map[k] = Math.max(map[k], share)));
  }

  /** Stations help once rails join them to another one. */
  private track(stations: number[]): void {
    this.rails = [];
    if (stations.length < 2) return;
    const { n } = this;
    const { mat } = this.world;
    const starts = stations.map((id) => {
      const o = this.objects.get(id)!;
      for (const k of tilesUnder(this.world, o)) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (mat[k + a + b * n] === Mat.Rail) return k + a + b * n;
      return -1;
    });
    const joined = new Set<number>();
    starts.forEach((from, i) => {
      if (from < 0) return;
      const back = new Map([[from, -1]]);
      const queue = [from];
      for (let q = 0; q < queue.length; q++)
        for (const [a, b] of WAYS4) {
          const k = queue[q] + a + b * n;
          if (mat[k] === Mat.Rail && !back.has(k)) {
            back.set(k, queue[q]);
            queue.push(k);
          }
        }
      starts.forEach((to, j) => {
        if (j <= i || to < 0 || !back.has(to)) return;
        joined.add(i).add(j);
        const path: number[] = [];
        for (let k = to; k >= 0; k = back.get(k)!) path.push(k);
        this.rails.push(path);
      });
    });
    for (const i of joined) {
      const o = this.objects.get(stations[i])!;
      this.serve("ride", this.tileOf(o), this.reach(o), shareOf(o.key, gradeOf(this.city, o.id)));
    }
  }

  /** A road counts as the town's when a zone or a building is close to it. */
  private inTown(k: number): boolean {
    const { n } = this;
    const { zones } = this.city;
    for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) if (zones[k + b * n + a]) return true;
    return false;
  }

  /** Better services leave a higher number behind. */
  private spread(map: Uint8Array, at: number, range: number, grade = 1): void {
    this.within(at, range, (k) => (map[k] = Math.max(map[k], grade)));
  }

  /** Tiles around one, as far as a service reaches. */
  within(at: number, range: number, fn: (k: number) => void): void {
    const { n } = this;
    const i = at % n;
    const j = Math.floor(at / n);
    const far = (range + 0.5) ** 2;
    for (let b = -range; b <= range; b++) {
      const y = j + b;
      if (y < 0 || y >= n) continue;
      for (let a = -range; a <= range; a++) {
        const x = i + a;
        if (x >= 0 && x < n && a * a + b * b <= far) fn(y * n + x);
      }
    }
  }

  covers(need: Reach, k: number): boolean {
    this.fresh();
    return this.cover[need][k] > 0;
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
    return isRoad(m) || isTrack(m) || (!this.full[k] && !this.wood[k] && !isWet(m) && m !== Mat.Paddy);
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

  /** A walk from a tile, mostly straight on and never over itself. With `came` it goes on in the same direction. */
  stroll(from: number, came?: number): number[] | null {
    const path = [from];
    let way = came === undefined ? Math.floor(Math.random() * 4) : Math.max(0, STEPS.findIndex(([x, y]) => x + y * this.n === from - came));
    const long = 8 + Math.floor(Math.random() * 14);
    while (path.length < long) {
      const here = path[path.length - 1];
      const side = Math.random() < 0.5 ? 1 : 3;
      const turn = (Math.random() < 0.75 ? [0, side, 4 - side] : [side, 0, 4 - side]).find((q) => {
        const [dx, dy] = STEPS[(way + q) % 4];
        const k = here + dx + dy * this.n;
        // Nobody strays far from the houses.
        return k !== came && this.canWalk(k) && !path.includes(k) && this.world.level[k] === this.world.level[here] && (isRoad(this.world.mat[k]) || this.homely(k));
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

  /** Roads, rails and lanes. */
  isWayAt(k: number): boolean {
    return isRoad(this.world.mat[k]) || isTrack(this.world.mat[k]);
  }

  isRoadAt(k: number): boolean {
    return isRoad(this.world.mat[k]);
  }

  /** 1 is as much as the road can take. */
  roadUse(k: number): number {
    return this.load[k] / (this.roadCap[k] || 1);
  }

  nearby(map: Float32Array | Uint8Array, at: number, range: number): number {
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
    // The name, the level and the shutters move along.
    if (d.moved && d.add.length) {
      const [from, to] = d.moved;
      const { names, grades, closed } = city;
      if (names.has(from)) names.set(to, names.get(from)!), names.delete(from);
      if (grades.has(from)) grades.set(to, grades.get(from)!), grades.delete(from);
      if (closed.delete(from)) closed.add(to);
    }
    if (!isEmpty(e)) this.commit(e);
    const back = new Set(d.add.map((o) => o.id));
    for (const l of d.lots) if (back.has(l.id)) city.lots.set(l.id, l);
    this.stale = true;
  }

  /** Pays for a deal and carries it out. */
  buy(d: Deal): string | null {
    const cost = Math.round(costOf(d));
    const free = this.city.sandbox;
    if (!free && (d.ore ?? 0) > this.city.gate.stock.ore) return "Needs magic steel from the gate";
    if (!free && cost > 0 && cost > this.city.money) return this.city.money < 0 ? "The town is in debt. Fix the budget first." : "Not enough money";
    // The buildings as they are now, so that undo brings the same people back.
    d.lots = d.remove.flatMap((o) => this.city.lots.get(o.id) ?? []);
    this.pay(cost, d.ore);
    this.change(d);
    this.census(0);
    return null;
  }

  /** Money goes out, or comes in when it is less than nothing. In a sandbox it stays as it is. */
  pay(sum: number, ore = 0): void {
    if (this.city.sandbox) return;
    this.city.money -= sum;
    this.city.gate.stock.ore = Math.max(0, this.city.gate.stock.ore - ore);
  }
  affords(sum: number): boolean {
    return this.city.sandbox || sum <= this.city.money;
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
      return !this.objects.has(o.id) && suits && under.every((k) => (isOver(o.key) || open(k)) && level(k) === level(under[0]) && (!isRoad(mat(k)) || !isPlant(o.key)));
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
    this.pay(costOf(back), back.ore);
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
    const road = "mat" in tool && (isRoad(tool.mat) || isTrack(tool.mat));
    const raised = road && tool.mat === Mat.Board;
    // Over water, and over a platform, a road becomes a raised one of planks.
    const over = (k: number) => isWet(world.mat[k]) || world.mat[k] === Mat.Deck;
    const deck = "mat" in tool && tool.mat === Mat.Deck;
    if (deck && !free.some((k) => isWet(world.mat[k]))) return { ok: false, why: "Needs water" };
    const dry = road && !raised ? free.filter((k) => !over(k)) : free;
    if ("mat" in tool && !road && !deck && tool.mat !== Mat.Paddy && dry.every((k) => isWet(world.mat[k]))) return { ok: false, why: "Needs dry land" };
    if ("mat" in tool && tool.mat === Mat.Paddy && dry.every((k) => isWet(world.mat[k]))) return { ok: false, why: "Needs dry land" };
    const parts: [Edit, number][] = [];
    const usable = "mat" in tool && !road && !deck ? dry.filter((k) => !(tool.mat === Mat.Grass ? over(k) : isWet(world.mat[k]))) : dry;
    // A road that is already good enough stays as it is.
    const fresh = road && tool.mat === Mat.Path ? usable.filter((k) => !isRoad(world.mat[k])) : usable;
    if (fresh.length) parts.push([shapeGround(world, tool, fresh, flat), priceNow(this, id, card.price)]);
    if (road && dry.length < free.length) parts.push([shapeGround(world, { op: "paint", mat: Mat.Board }, free.filter(over), flat), ROAD[Mat.Board]!.price]);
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

  /** Beds of one crop on every free tile of a drag. Another crop makes room for it. */
  offerField(key: SpriteKey, tiles: number[]): Offer {
    this.fresh();
    const card = cityItem(key);
    const why = this.barred(card);
    if (why || !card) return { ok: false, why: why ?? "Not here" };
    const { world, city } = this;
    const d = noDeal();
    d.addPrice = card.price;
    const bare = new Set<number>();
    let wet = false;
    for (const k of tiles) {
      const m = world.mat[k];
      const o = this.full[k] ? this.objects.get(this.full[k] - 1) : undefined;
      if (isWet(m)) wet = true;
      if (isWet(m) || isRoad(m) || isTrack(m) || m === Mat.Paddy || (o && (!isCrop(o.key) || o.key === key)) || (this.full[k] && !o)) continue;
      if (o) d.remove.push(o);
      bare.add(k);
      d.add.push({ key, id: -1, x: (k % this.n) + 0.5, y: Math.floor(k / this.n) + 0.5, variant: ((k % this.n) * 7 + Math.floor(k / this.n) * 5) % 4, facing: 0, mine: true });
      if (city.zones[k]) d.zones.push([k, city.zones[k], 0]);
    }
    if (!d.add.length) return { ok: false, why: wet ? "Needs dry land" : "Something is already here" };
    for (const o of world.objects) if (isPlant(o.key) && bare.has(this.tileOf(o))) d.remove.push(o);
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

  /** Zones together with the road between them, in one go. */
  offerStreet(id: string, tiles: number[], roads: number[], flat: number): Offer {
    const [homes, way] = [this.offerZone(id, tiles), this.offerGround("ground.path", roads, flat)];
    if (!homes.ok) return homes;
    // The road may lie there already.
    if (!way.ok) return roads.every((k) => isRoad(this.world.mat[k])) ? homes : way;
    const [a, b] = [homes.deal, way.deal];
    const deal: Deal = { ...b, zones: [...b.zones, ...a.zones], zonePrice: a.zonePrice, remove: [...new Map([...a.remove, ...b.remove].map((o) => [o.id, o])).values()] };
    return { ok: true, deal, cost: costOf(deal) };
  }

  /** The first buildings that would stand on tiles of a zone, for the picture that a drag shows. `roads` are about to be laid. */
  sketch(zone: Land, tiles: number[], roads: number[] = []): Spot[] {
    this.fresh();
    const { n, world, city } = this;
    const left = new Set(tiles.filter((k) => !this.full[k] && !isRoad(world.mat[k]) && !isWet(world.mat[k]) && world.mat[k] !== Mat.Paddy));
    const rows = [...left].sort((a, b) => this.doorFar[a] - this.doorFar[b] || a - b);
    const beside = new Set(roads.flatMap((k) => [-3, -2, -1, 1, 2, 3].flatMap((i) => [k + i, k + i * n])));
    return city.money < 0 && !city.sandbox ? [] : this.settle(zone, left, rows, n, (k) => world.level[k], (k) => this.door[k] >= 0 && this.sideRoad(k), (k) => this.door[k] >= 0 || (roads.length > 0 && beside.has(k)));
  }

  /** Puts small buildings side by side on free tiles, in this order. */
  private settle(zone: Land, left: Set<number>, rows: number[], n: number, level: (k: number) => number, side: (k: number) => boolean, road: (k: number) => boolean): Spot[] {
    const { keys } = this.tiers[zone][0];
    const out: Spot[] = [];
    for (const k of rows) {
      if (out.length >= 80) break;
      if (!left.has(k)) continue;
      // How far the free ground goes on, so that no strip of one tile is left.
      const run = (step: number) => {
        let q = 1;
        while (q < 6 && left.has(k + q * step)) q++;
        return q;
      };
      const [long, deep] = [run(1), run(n)];
      let best: { spot: Spot; here: number[]; strips: number } | null = null;
      for (const facing of side(k) ? [1, 0] : [0, 1])
        for (const key of keys) {
          const [w, d] = footprintOf(key, facing);
          const strips = +(long - w === 1) + +(deep - d === 1);
          if (best && strips >= best.strips) continue;
          const here: number[] = [];
          for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) here.push(k + j * n + i);
          if (here.every((q) => left.has(q) && level(q) === level(k)) && here.some(road)) best = { spot: { key, variant: 0, facing, x: (k % n) + w, y: Math.floor(k / n) + d }, here, strips };
        }
      if (!best) continue;
      for (const q of best.here) left.delete(q);
      out.push(best.spot);
    }
    return out;
  }

  /** The first buildings on a ready-made plot that lies there. */
  sketchPlot(q: Quarter, x: number, y: number): Spot[] {
    const { n } = this;
    return ZONES.flatMap((zone) => {
      const tiles = q.ground.flatMap((id, i) => (zoneOf(id) === zone ? [(y + Math.floor(i / q.w)) * n + x + (i % q.w)] : []));
      return tiles.length ? this.settle(zone, new Set(tiles), tiles, n, () => 0, () => false, () => true) : [];
    });
  }

  /** A building on this tile of a zone can still have a road near it. */
  reaches(k: number, zone: Land): boolean {
    this.fresh();
    const r = LEAST[zone] - 1;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (this.door[k + b * this.n + a] >= 0) return true;
    return false;
  }

  private narrow: { at: number; tiles: Set<number> } = { at: -1, tiles: new Set() };
  /** Zoned tiles near a road where even the smallest building finds no room. They become gardens. */
  leftovers(): Set<number> {
    this.fresh();
    if (this.narrow.at === this.surveys) return this.narrow.tiles;
    const { n } = this;
    const tiles = new Set<number>();
    for (const zone of ZONES) {
      const sizes = [...new Set(this.tiers[zone][0].keys.flatMap((key) => [0, 1].map((f) => footprintOf(key, f).join())))].map((s) => s.split(",").map(Number));
      const roomy = new Set<number>();
      const open: number[] = [];
      this.city.zones.forEach((z, k) => z === zone && !this.full[k] && this.reaches(k, zone) && open.push(k));
      for (const k of open)
        if (!roomy.has(k))
          search: for (const [w, d] of sizes)
            for (let b = 0; b < d; b++)
              for (let a = 0; a < w; a++) {
                const spot = this.fits(zone, (k % n) - a, Math.floor(k / n) - b, w, d, null);
                if (!spot) continue;
                for (const q of spot.tiles) roomy.add(q);
                break search;
              }
      for (const k of open) if (!roomy.has(k)) tiles.add(k);
    }
    this.narrow = { at: this.surveys, tiles };
    return tiles;
  }

  /** Why nothing stands on a zoned tile yet, or null where that is no question. */
  whyEmpty(k: number): string | null {
    this.fresh();
    const zone = this.city.zones[k] as Zone;
    if (!zone || this.full[k]) return null;
    if (!this.reaches(k, zone)) return "Too far from a road. Buildings stand within 3 tiles of one.";
    if (this.leftovers().has(k)) return "Too narrow or uneven for a building, so it becomes a garden.";
    if (this.city.money < 0 && !this.city.sandbox) return "The town is in debt, so nobody builds.";
    if (this.demand[zone] <= 0.02) {
      if (zone !== Zone.Home) return "There are enough jobs of this kind. This plot waits until more people live here.";
      return { work: "Nobody moves in, because there is too little work. Build restaurants, offices or other workplaces.", full: "Many homes are still empty. This plot is next when they fill up.", mood: "Nobody moves in, because people are unhappy. Look at the feelings at the left.", rice: "Nobody moves in, because there is too little food. Sow rice or vegetables." }[this.brake];
    }
    return "This plot is ready. Builders come little by little.";
  }

  /** The nearest road runs along x and not along y. */
  private sideRoad(k: number): boolean {
    const d = this.door[k];
    const { n } = this;
    return Math.abs((d % n) - (k % n)) > Math.abs(Math.floor(d / n) - Math.floor(k / n));
  }

  /** Whether the age that brings a thing has begun. */
  reached(id: string | undefined): boolean {
    return this.city.sandbox || (cityItem(id ?? null)?.era ?? 0) <= this.city.eras.length;
  }

  mayBuild(key: SpriteKey): boolean {
    return !this.barred(cityItem(key));
  }
  /** A place for a thing with its middle about there, on free ground and without tearing anything down. */
  placeFor(key: SpriteKey, facing: number, x: number, y: number): { x: number; y: number; facing: number } | null {
    if (facing && defOf(key).facings < 2) return null;
    const at = snap(key, facing, x + 0.5, y + 0.5);
    return this.offerThing({ key, variant: 0, facing, ...at, mine: true }).ok ? { ...at, facing } : null;
  }

  /**
   * The best free place for a thing near a tile: beside a road where people pass, on ground that nobody has plans for.
   * In a full quarter it looks further and further away, so there is an answer as long as the island has room.
   */
  siteFor(key: SpriteKey, near: number): { x: number; y: number; facing: number; far: number } | null {
    this.fresh();
    const { n, city, world } = this;
    const [x0, y0] = [near % n, Math.floor(near / n)];
    const [w, d] = footprintOf(key, 0);
    const wet = footingOf(key) === "water";
    let best: { x: number; y: number; facing: number; far: number } | null = null;
    let score = -Infinity;
    for (let r = 0; r < n; r++) {
      // A little further away is fine, much further is not worth it.
      if (best && r > best.far + 5) break;
      for (let b = -r; b <= r; b++)
        for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r || 1) {
          const [x, y] = [x0 + a, y0 + b];
          const k = y * n + x;
          if (x < 5 || y < 5 || x > n - 6 || y > n - 6 || this.full[k] || isRoad(world.mat[k]) || isTrack(world.mat[k]) || isWet(world.mat[k]) !== wet && footingOf(key) !== "any") continue;
          const s = this.placeFor(key, 0, x, y) ?? (w === d ? null : this.placeFor(key, 1, x, y));
          if (!s) continue;
          const plot = city.zones[k] ? 2.5 : 0;
          const road = this.doorFar[k] < 9 ? this.doorFar[k] * 0.4 : wet ? 0 : 4;
          const v = -r - plot - road;
          if (v > score) [best, score] = [{ ...s, far: r }, v];
        }
    }
    return best;
  }

  /** The same for a key, or that the purse is too light. */
  whyNot(key: SpriteKey): string | null {
    const card = cityItem(key);
    return this.barred(card) ?? (this.affords(card!.price) ? null : "Not enough money");
  }

  /** Why the town may not have a thing yet. */
  private barred(card: CityItem | undefined): string | null {
    if (!card) return "Not here";
    if (card.realm && card.realm !== worldRealm(this.world)) return "It only stands in its own world";
    if (card.wins && !this.city.sandbox && (this.world.joy?.wins[card.realm!] ?? 0) < card.wins) return "Win against the yearly beast first";
    if (!this.allows(card.rank)) return "Still locked";
    if (card.keep && !this.city.sandbox && !this.city.keeps.has(card.keep)) return "A mission or a festival brings this";
    if (card.chapter && !this.city.sandbox && this.city.tale.at < card.chapter) return "The main story brings this";
    if (!this.reached(card.id)) return "A later age brings this";
    return null;
  }

  /** A whole quarter in one go: roads, zones, services and everything that makes it pretty. */
  offerQuarter(q: Quarter, x: number, y: number): Offer & { laid: Laid } {
    this.fresh();
    const { city, world } = this;
    const laid = lay(world, q, x, y, (k, to) => {
      const item = itemOf(to);
      const road = !!item && "ground" in item && "mat" in item.ground && isRoad(item.ground.mat);
      return this.full[k] ? "Something is already here" : (isRoad(world.mat[k]) || isTrack(world.mat[k])) && !road ? "The road has to stay free" : null;
    });
    const d = noDeal();
    let things = 0;
    if (q.big) laid.edit.add = laid.edit.add.filter((o) => !this.barred(cityItem(o.key)));
    for (const o of laid.edit.add) {
      const card = cityItem(o.key);
      const why = this.barred(card) ?? (o.key === "building.castle" && this.count(o.key) ? "The town has its castle" : null);
      if (why) return { ok: false, why, laid };
      things += card!.price;
      d.ore = (d.ore ?? 0) + (ORE[o.key] ?? 0);
    }
    if (laid.why) return { ok: false, why: laid.why, laid };
    const n = this.n;
    const wants = (k: number) => q.ground[(Math.floor(k / n) - y) * q.w + (k % n) - x];
    for (const t of laid.edit.tiles) {
      const [k, m0, l0, , l1] = t;
      // A road that is better already stays as it is.
      const stays = isRoad(m0) && !!wants(k);
      const to: TileChange = stays ? [k, m0, l0, m0, l1] : t;
      if (to[1] === to[3] && l0 === l1) continue;
      d.tiles.push(to);
      const ground = zoneOf(wants(k)) === null ? cityItem(wants(k)) : undefined;
      d.tilePrice.push((to[1] !== to[3] ? (ground?.price ?? 0) : 0) + (l0 !== l1 ? cityItem("ground.flatten")!.price : 0));
    }
    d.add = laid.edit.add;
    d.addPrice = d.add.length ? things / d.add.length : 0;
    d.remove = laid.edit.remove;
    d.zonePrice = ZONE_PRICE;
    for (const k of laid.tiles) {
      const to = zoneOf(wants(k)) ?? Zone.None;
      if (city.zones[k] !== to) d.zones.push([k, city.zones[k], to]);
    }
    if (nothing(d)) return { ok: false, why: "Nothing to change here", laid };
    return { ok: true, deal: d, cost: Math.round(costOf(d)), laid };
  }

  /** A service or a decoration in another place, for a part of its price. */
  offerMove(o: Placed, spot: Omit<Placed, "id">): Offer {
    this.fresh();
    if (!this.objects.has(o.id) || !this.movable(o)) return { ok: false, why: "This has to stay where it is" };
    const offer = this.offerThing(spot, o);
    if (!offer.ok) return offer;
    offer.deal.remove = [o, ...offer.deal.remove.filter((q) => q.id !== o.id)];
    offer.deal.addPrice = this.movePrice(o.key);
    offer.deal.ore = 0;
    offer.deal.moved = [o.id, -1];
    return { ...offer, cost: costOf(offer.deal) };
  }
  movePrice(key: SpriteKey): number {
    return Math.round((cityItem(key)?.price ?? 0) * 0.15);
  }
  /** Homes, shops and workshops belong to their plots, and a roundabout to its road. */
  movable(o: Placed): boolean {
    return !this.city.lots.has(o.id) && !!o.mine && (!!cityItem(o.key) || o.key === OLD_DOCK) && o.key !== "building.mound" && !o.key.startsWith("rail.") && !isCrop(o.key);
  }

  offerThing(spot: Omit<Placed, "id">, moves?: Placed): Offer {
    this.fresh();
    const card = cityItem(spot.key);
    const why = moves ? null : this.barred(card);
    if (why || (!card && !moves)) return { ok: false, why: why ?? "Not here" };
    if (spot.key === ALTAR && !moves) {
      const why = this.city.place === "sky" ? altarBarred(this.city) : "Only above the clouds";
      if (why || this.count(ALTAR)) return { ok: false, why: why ?? "One altar is enough" };
    }
    if (!moves && isDock(spot.key) && this.count(PIER) + this.count(OLD_DOCK)) return { ok: false, why: "One submarine dock is enough" };
    if (!moves && spot.key === "building.rocket" && this.count("building.rocket")) return { ok: false, why: "One rocket base is enough" };
    const verdict = canPlace(this.world, spot, moves?.id);
    if (!verdict.ok) return verdict;
    const under = tilesUnder(this.world, spot as Placed);
    if (under.some((k) => isRoad(this.world.mat[k])) && !["decor.lantern", "building.torii", "building.smalltorii", "light.string"].includes(spot.key) && !spot.key.startsWith("rail.")) return { ok: false, why: "The road has to stay free" };
    if (!moves && spot.key === "building.castle" && this.count("building.castle")) return { ok: false, why: "The town has its castle" };
    if (!moves && spot.key === "building.moongate" && this.count("building.moongate")) return { ok: false, why: "One gate is enough" };
    if (spot.key === "building.tollgate" && !under.some((k) => this.door[k] >= 0 && this.doorFar[k] <= 2)) return { ok: false, why: "Needs to stand right beside a road" };
    const d = noDeal();
    d.add = [{ ...spot, id: -1 }];
    d.addPrice = card?.price ?? 0;
    d.ore = ORE[spot.key] ?? 0;
    d.remove = verdict.clears;
    d.zones = under.filter((k) => this.city.zones[k] && !isPlant(spot.key) && !isOver(spot.key)).map((k) => [k, this.city.zones[k], 0]);
    if (spot.key === "building.mound") this.ring(d, under);
    return { ok: true, deal: d, cost: costOf(d) };
  }

  /** A whole line from stop to stop: stations, what lies between them, and the road where a bus finds none. */
  offerLine(line: Route, points: number[]): Offer & { laid: LaidLine } {
    this.fresh();
    const { world, city } = this;
    const laid = layLine(world, line, points, isRoad);
    const track = trackOf(line);
    const why = this.barred(cityItem(`line.${line.realm}.${line.kind}`)) ?? (track && this.barred(cityItem(track))) ?? laid.why;
    if (why) return { ok: false, why, laid };
    const d = noDeal();
    d.add = laid.add.map((o) => ({ ...o, id: -1 }));
    d.addPrice = d.add.length ? d.add.reduce((s, o) => s + (cityItem(o.key)?.price ?? 0), 0) / d.add.length : 0;
    d.remove = laid.clears;
    if (laid.roads.length) {
      const e = shapeGround(world, { op: "paint", mat: Mat.Flag }, laid.roads, 0);
      d.tiles = planked(e.tiles);
      d.tilePrice = e.tiles.map(() => ROAD[Mat.Flag]!.price);
      d.remove = [...d.remove, ...e.remove.filter((o) => !d.remove.includes(o))];
    }
    d.zones = laid.tiles.filter((k) => city.zones[k]).map((k): [number, number, number] => [k, city.zones[k], 0]);
    return { ok: true, deal: d, cost: Math.round(costOf(d)), laid };
  }

  /** A roundabout lays its own ring of stone road, wherever the ground allows it. */
  private ring(d: Deal, under: number[]): void {
    const { n, world, city } = this;
    const [a, b] = [under[0], under[under.length - 1]];
    const tiles: number[] = [];
    for (let y = Math.floor(a / n) - 1; y <= Math.floor(b / n) + 1; y++)
      for (let x = (a % n) - 1; x <= (b % n) + 1; x++) {
        const k = y * n + x;
        if (!under.includes(k) && !this.full[k] && !isWet(world.mat[k]) && world.level[k] === world.level[a]) tiles.push(k);
      }
    const e = shapeGround(world, { op: "paint", mat: Mat.Flag }, tiles.filter((k) => ![Mat.Flag, Mat.Grand, Mat.Board].includes(world.mat[k])), 0);
    d.tiles = planked(e.tiles);
    d.tilePrice = e.tiles.map(() => ROAD[Mat.Flag]!.price);
    d.remove = [...d.remove, ...e.remove.filter((o) => !d.remove.includes(o))];
    d.zones = [...d.zones, ...e.tiles.filter((t) => city.zones[t[0]] && !under.includes(t[0])).map((t): [number, number, number] => [t[0], city.zones[t[0]], 0])];
  }

  /** Gives the new thing its number. Call it just before `buy`. */
  name(d: Deal): Deal {
    const add = d.add.map((o) => (o.id < 0 ? { ...o, id: this.id() } : o));
    return { ...d, add, ...(d.moved ? { moved: [d.moved[0], add[0].id] as [number, number] } : {}) };
  }

  /** Takes away buildings and things, and the road or field where nothing stands. */
  offerClear(objects: Placed[], tiles: number[]): Offer {
    this.fresh();
    const { world, city } = this;
    const d = noDeal();
    // A rift does not go away by itself, and its tiles are nobody's.
    d.remove = objects.filter((o) => o.key !== "decor.rift");
    const zones = new Set<number>();
    for (const o of objects) if (city.lots.has(o.id)) for (const k of tilesUnder(world, o)) if (city.zones[k]) zones.add(k);
    const bare = tiles.filter((k) => !this.full[k]);
    const e = shapeGround(world, { op: "paint", mat: Mat.Grass }, bare.filter((k) => isRoad(world.mat[k]) || isTrack(world.mat[k]) || [Mat.Paddy, Mat.Moss, Mat.Step, Mat.Deck].includes(world.mat[k])), 0);
    d.tiles = e.tiles;
    // Bridges give the water back, and a road across a platform the platform.
    d.tiles = d.tiles.map((t) => (t[1] === Mat.Board && WAYS4.filter(([a, b]) => world.mat[t[0] + a + b * this.n] === Mat.Deck).length > 1 ? [t[0], t[1], t[2], Mat.Deck, t[4]] : t));
    d.tiles = d.tiles.map(([k, m, l, to, l1]) => [k, m, l, m === Mat.Board && to !== Mat.Deck && WAYS4.some(([a, b]) => isWet(world.mat[k + a + b * this.n])) ? (l ? Mat.Fresh : Mat.Water) : to, l1]);
    d.tilePrice = d.tiles.map(() => 0);
    for (const k of bare) if (city.zones[k]) zones.add(k);
    d.zones = [...zones].map((k) => [k, city.zones[k], 0]);
    if (nothing(d)) return { ok: false, why: "Nothing to take away" };
    return { ok: true, deal: d, cost: 0 };
  }

  count(key: SpriteKey): number {
    return this.world.objects.reduce((c, o) => c + (o.key === key ? 1 : 0), 0);
  }

  /** Sets the tax of one zone or of one kind of work, or all of them. */
  setTax(v: number, on?: Zone | Levy): void {
    const { city } = this;
    const to = clamp(Math.round(v), 0, TAX.most);
    if (typeof on === "string") return void (city.rates[on] = to);
    const zone = on;
    if (!zone || zone === Zone.Home) city.tax = to;
    if (!zone || zone === Zone.Shop) city.shopTax = to;
    if (!zone || zone === Zone.Work) city.workTax = to;
    for (const q of LEVY_NAMES) if (!zone || (zone === Zone.Farm && q === "Farms")) city.rates[q] = to;
  }

  borrow(id: number): string | null {
    const { city } = this;
    const loan = LOANS[id];
    if (!loan || city.loans.some((l) => l.id === id)) return "This loan is running already";
    if (!this.allows(loan.rank)) return "Still locked";
    city.loans.push({ id, left: loan.months });
    this.pay(-loan.sum);
    this.news.push({ kind: "info", text: "Borrowed {n} mon. {pay} mon go back every week.", with: { n: loan.sum, pay: loan.pay } });
    return null;
  }

  /** What is left of a loan without the interest that was still to come. */
  loanRest(id: number): number {
    const l = this.city.loans.find((q) => q.id === id);
    const loan = LOANS[id];
    return l ? Math.round((loan.sum * l.left) / loan.months / 10) * 10 : 0;
  }

  repay(id: number): string | null {
    const { city } = this;
    const rest = this.loanRest(id);
    if (!rest) return null;
    if (!this.affords(rest)) return "Not enough money";
    this.pay(rest);
    city.loans = city.loans.filter((l) => l.id !== id);
    return null;
  }

  get decreeSlots(): number {
    return this.city.sandbox ? DECREES.length : DECREE_SLOTS[this.city.rank];
  }

  decree(id: Decree["id"]): string | null {
    const { decrees } = this.city;
    const d = DECREES.find((q) => q.id === id);
    if (!d || decrees.delete(id)) return null;
    if (!this.allows(d.rank)) return "Still locked";
    if (decrees.size >= this.decreeSlots) return "Another rule has to go first";
    decrees.add(id);
    return null;
  }
  rules(id: Decree["id"]): boolean {
    return this.city.decrees.has(id);
  }

  nameBuilding(id: number, name: string): void {
    const text = name.trim().slice(0, 24);
    if (text) this.city.names.set(id, text);
    else this.city.names.delete(id);
  }

  /** The player wants a building to stay as it is, or lets it grow again. */
  protect(id: number): void {
    const l = this.city.lots.get(id);
    if (l) l.keep = !l.keep;
  }

  /** Another design of the same building, with the same people in it. */
  redesign(id: number): void {
    this.fresh();
    const { city } = this;
    const o = this.objects.get(id);
    const lot = city.lots.get(id);
    if (!o || defOf(o.key).variants < 2) return;
    const now: Placed = { ...o, id: this.id(), variant: (o.variant + 1) % defOf(o.key).variants };
    const [name, shut, grade] = [city.names.get(id), city.closed.has(id), city.grades.get(id)];
    city.lots.delete(id);
    this.commit({ tiles: [], add: [now], remove: [o] });
    if (lot) city.lots.set(now.id, { ...lot, id: now.id, keep: true });
    if (name) city.names.set(now.id, name);
    if (shut) city.closed.add(now.id);
    if (grade) city.grades.set(now.id, grade);
    city.grades.delete(id);
    for (const e of city.events) e.lots = e.lots.map((q) => (q === id ? now.id : q));
    this.stale = true;
    this.changed = now.id;
  }
  /** Building that took the place of the one that was picked. */
  changed = -1;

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
    if (this.month - city.feast < 2) return "The last festival was only just now";
    if (!this.affords(this.feastPrice)) return "Not enough money";
    this.pay(this.feastPrice);
    this.feast(12);
    return null;
  }

  feast(days: number): void {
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
    city.shame = city.day + 40;
    this.news.push({ kind: "info", text: "The lord has paid the debt. People are less happy for half a year." });
    return null;
  }

  /** What it costs to deal with something that is happening. */
  fixPrice(e: Happening): number {
    return fixPriceOf(this, e);
  }

  fix(kind: EventKind): string | null {
    const e = this.city.events.find((q) => q.kind === kind && !q.handled && !q.boss);
    if (!e) return "It is over already";
    const price = this.fixPrice(e);
    if (!this.affords(price)) return "Not enough money";
    this.pay(price);
    e.handled = true;
    settleEvent(this, e);
    return null;
  }

  /** A road so full that nothing gets through quickly. */
  jam(k: number): boolean {
    return this.load[k] > 60;
  }

  /** The player calls something down on the town. `ahead` leaves time for a warning. */
  unleash(kind: EventKind, ahead = false): string | null {
    this.fresh();
    if (this.city.events.some((e) => e.kind === kind)) return "This is happening already";
    return unleash(this, kind, ahead);
  }

  calmFire(id: number): void {
    const l = this.city.lots.get(id);
    if (l) l.burn = 0;
  }

  // Time

  private beats = 0;
  /** A part of a day: people move in and out, and builders go on. */
  beat(): void {
    for (const part of this.hour()) part();
  }
  /** The same in parts, which may follow one after another. */
  hour(): (() => void)[] {
    return [() => this.census(1), () => ++this.beats % 2 === 0 && this.grow()];
  }

  /** One day. */
  step(): void {
    this.dawn();
    this.dusk();
  }

  /** The first half of the day: ways to work and everyone's needs. */
  dawn(): void {
    for (const part of this.morning()) part();
  }
  /** The second half: what is built, and what happens. */
  dusk(): void {
    for (const part of this.evening()) part();
  }

  /** The day in parts, so that no picture has to wait for all of it in a large town. */
  morning(): (() => void)[] {
    const { city } = this;
    return [
      () => {
        const before = season(this);
        city.day++;
        turn(this, before);
        this.fresh();
        // Mana follows the crystals and the mages, not only what stands on the island.
        if (city.day % 5 === 0 && this.flow.linked.size) this.stale = true;
      },
      () => this.fresh(),
      () => (this.staleTrips || city.day % 3 === 0) && this.travel(),
      () => {
        simmer(this);
        this.census(1);
      },
    ];
  }

  evening(): (() => void)[] {
    const { city } = this;
    return [
      () => this.burn(),
      () => city.day % 2 === 0 && this.grow(),
      () => this.fresh(),
      () => {
        daily(this);
        labour(this);
      },
      () => {
        live(this);
        civic(this);
        tendFavours(this);
      },
      () => {
        shine(this);
        press(this);
        city.events = city.events.filter((e) => {
          if (e.until > city.day) return true;
          restore(this, e);
          if (e.kind === "harvest") this.news.push({ kind: "good", text: "The fields give a full harvest again." });
          return false;
        });
      },
      () => {
        if (city.day % WEEK === 0) this.closeWeek();
        this.rise();
        if (city.day % 5 === 0) reward(this);
      },
    ];
  }

  /** Finds work and shops for everyone along the roads, and counts who walks where. */
  private travel(): void {
    this.staleTrips = false;
    const { city, n, world } = this;
    const { mat, level } = world;
    const next = new Float32Array(this.load.length);
    const spare = new Map<number, number>();
    type Post = { id: number; zone: Zone };
    const at = new Map<number, Post[]>();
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
    // Cooks, teachers, drivers and clerks work outside the zones.
    const posts: [number, number][] = [];
    this.extra.jobs = 0;
    for (const o of world.objects) {
      const job = o.mine ? workOf(o.key) : null;
      if (!job || city.closed.has(o.id)) continue;
      const door = this.doorNear(o);
      if (door < 0) continue;
      const cap = Math.round(job.n * boost(gradeOf(city, o.id)));
      this.extra.jobs += cap;
      posts.push([o.id, cap]);
      spare.set(o.id, cap);
      const post = { id: o.id, zone: job.shop ? Zone.Shop : Zone.None };
      const list = at.get(door);
      if (list) list.push(post);
      else at.set(door, [post]);
    }
    const trips: number[][] = [];
    const seen = new Int32Array(n * n).fill(-1);
    const from = new Int32Array(n * n);
    // Each home looks along the roads, so this runs over the same tiles many hundred times and keeps to plain arrays.
    const queue = new Int32Array(n * n);
    const doors = new Uint8Array(n * n);
    for (const k of at.keys()) doors[k] = 1;
    const ways4 = WAYS4.map(([dx, dy]) => dx + dy * n);
    const open = new Uint8Array(n * n);
    for (const k of this.roadTiles) open[k] = 1;
    let [workers, placed, riders] = [0, 0, 0];
    const turn = homes.length ? city.day % homes.length : 0;
    const ways: { lot: number; path: number[]; people: number }[] = [];
    homes.forEach((_, h) => {
      const [home, door] = homes[(h + turn) % homes.length];
      const seek = home.pop * WORKERS;
      let left = seek;
      let shop = home.pop * 0.4;
      workers += seek;
      queue[0] = door;
      let end = 1;
      seen[door] = h;
      from[door] = -1;
      const ride = this.cover.ride[door] / 100;
      const go = (k: number, all: number) => {
        riders += all * ride;
        const people = all * (1 - ride);
        const path: number[] = [];
        for (let q = k; q >= 0; q = from[q]) path.push(q);
        path.reverse();
        for (const q of path) next[q] += people;
        ways.push({ lot: home.id, path, people });
        if (path.length > 2) trips.push(path);
      };
      for (let q = 0; q < end && (left > 0.05 || shop > 0); q++) {
        const k = queue[q];
        let carried = 0;
        if (doors[k]) for (const l of at.get(k)!) {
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
        for (let w = 0; w < 4; w++) {
          const m = k + ways4[w];
          if (seen[m] === h || !open[m] || Math.abs(level[m] - level[k]) > 1) continue;
          seen[m] = h;
          from[m] = k;
          queue[end++] = m;
        }
      }
      placed += seek - left;
      this.employedOf.set(home.id, seek ? 1 - left / seek : 1);
    });
    this.riders = riders;
    this.caravans = this.haul(at, next);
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
    this.posts.clear();
    this.extra.staff = 0;
    for (const [id, cap] of posts) {
      const n = cap - spare.get(id)!;
      this.posts.set(id, n);
      this.extra.staff += n;
    }
    for (const l of city.lots.values()) if (l.zone !== Zone.Home && spare.has(l.id)) l.pop = this.capOf(l) - spare.get(l.id)!;
    this.trips = trips.length > 160 ? trips.filter((_, i) => i % Math.ceil(trips.length / 160) === 0) : trips;
  }

  /** Caravans go from the gate to the nearest shops and workshops. They fill the roads, unless a lane of their own leads there. */
  private haul(at: Map<number, unknown>, load: Float32Array): number[][] {
    const { n, world, gateDoor } = this;
    if (gateDoor < 0) return [];
    const carts = (tradeOf(this).units * (this.laned ? 0.1 : 0.4)) / 4;
    const back = new Map<number, number>();
    const out: number[][] = [];
    // A step on the road counts as three on the lane.
    const waves: [k: number, from: number][][] = [[[gateDoor, -1]]];
    for (let q = 0; q < waves.length && out.length < 4; q++)
      for (const [k, from] of waves[q] ?? []) {
        if (back.has(k) || out.length > 3) continue;
        back.set(k, from);
        if (at.has(k) && q > 8) {
          const path: number[] = [];
          for (let m = k; m >= 0; m = back.get(m)!) path.push(m);
          for (const m of path) if (isRoad(world.mat[m])) load[m] += carts;
          out.push(path);
        }
        for (const [dx, dy] of WAYS4) {
          const m = k + dx + dy * n;
          const lane = world.mat[m] === Mat.Lane;
          if (back.has(m) || (!lane && !isRoad(world.mat[m])) || Math.abs(world.level[m] - world.level[k]) > 1) continue;
          (waves[q + (lane ? 1 : 3)] ??= []).push([m, k]);
        }
      }
    return out;
  }
  /** Caravans have a lane of their own at the gate. */
  get lane(): boolean {
    return this.laned;
  }

  /** The door of a service. Piers and parks may lie a little further from the road than a house. */
  doorNear(o: Placed): number {
    const door = this.doorOf(o);
    if (door >= 0) return door;
    const at = this.tileOf(o);
    let [best, far] = [-1, 99];
    this.within(at, 9, (k) => {
      const d = Math.hypot((k % this.n) - (at % this.n), Math.floor(k / this.n) - Math.floor(at / this.n));
      if (d < far && this.isRoadAt(k)) [best, far] = [k, d];
    });
    return best;
  }

  doorOf(o: Placed): number {
    let best = -1;
    let far = 255;
    for (const k of tilesUnder(this.world, o)) if (this.doorFar[k] < far) [best, far] = [this.door[k], this.doorFar[k]];
    return best;
  }

  /** The building that somebody on a road most likely belongs to. */
  nearestLot(k: number): Lot | undefined {
    let best: Lot | undefined;
    let far = 8;
    for (const l of this.city.lots.values()) {
      const o = this.objects.get(l.id);
      if (!o || l.pop < 0.5) continue;
      const d = Math.abs(o.x - (k % this.n)) + Math.abs(o.y - Math.floor(k / this.n)) - (l.zone === Zone.Home ? 1.5 : 0);
      if (d < far) [best, far] = [l, d];
    }
    return best;
  }

  /** The way along the roads from one building to another, or null when no road joins them. */
  route(from: number, to: number): number[] | null {
    this.fresh();
    const doorAt = (k: number) => {
      const o = this.full[k] ? this.objects.get(this.full[k] - 1) : undefined;
      return o ? this.doorOf(o) : this.door[k];
    };
    const [a, b] = [doorAt(from), doorAt(to)];
    if (a === undefined || b === undefined || a < 0 || b < 0 || a === b) return null;
    const { world, n } = this;
    const back = new Map<number, number>([[a, -1]]);
    const queue = [a];
    for (let q = 0; q < queue.length && q < 9000; q++) {
      const k = queue[q];
      if (k === b) {
        const path: number[] = [];
        for (let m = k; m >= 0; m = back.get(m)!) path.push(m);
        return path.reverse();
      }
      for (const [dx, dy] of WAYS4) {
        const m = k + dx + dy * n;
        if (back.has(m) || !isRoad(world.mat[m]) || Math.abs(world.level[m] - world.level[k]) > 1) continue;
        back.set(m, k);
        queue.push(m);
      }
    }
    return null;
  }

  capOf(l: Lot): number {
    const o = this.objects.get(l.id);
    const tier = this.tiers[l.zone][l.tier - 1];
    return (o ? capOfKey(tier, o.key) : tier.cap) * (l.hurt ? 0.5 : 1) * (l.zone === Zone.Home ? roomOf(this.city) : 1);
  }

  /** Rice that the town can keep: a jar in every kitchen, and the granaries. */
  get store(): number {
    return RICE.store + this.pop * RICE.kitchen + this.granaries * RICE.granary;
  }

  hasEvent(kind: EventKind): boolean {
    return this.city.events.some((e) => e.kind === kind);
  }

  /** Part of the residents that came through the gate, of one people. */
  kinShare(q: (typeof KINS)[number]): number {
    if (!this.opened.get("building.moongate")) return 0;
    return this.pop > 1 ? Math.min(1, this.city.gate.kin[q] / this.pop) : 0;
  }

  /** How happy the people of a home are, 0 to 100. */
  mood(l: Lot, at: number): number {
    const { city, cover } = this;
    const water = cover.water[at];
    const [fire, faith, fun] = [cover.fire[at], cover.faith[at], cover.fun[at]];
    const work = this.employedOf.get(l.id) ?? 1;
    let h = 36;
    h += water ? 12 : (l.tier === 1 ? -4 : -14) - thirst(this);
    h += this.fed >= 1 ? 8 : 8 - (1 - this.fed) * 34;
    h += fire ? 5 : 0;
    // People in better homes expect more.
    h += faith ? 9 : l.tier > 1 ? -6 : 0;
    h += fun ? 10 : l.tier > 2 ? -8 : 0;
    // Doctors, schools, watchmen and clean streets are welcome everywhere. Merchants miss them, nobles take them for granted.
    for (const q of LATER_NEEDS) h += cover[q][at] ? 2 : l.tier > 3 ? -5 : l.tier > 2 ? -2 : 0;
    h -= Math.min(8, this.dirt[at] * (cover.clean[at] ? 0.15 : 1) * (this.rules("sweep") ? 0.5 : 1) * (1 - Math.min(0.6, this.kinShare("elf") * 3)));
    // Better services make people a little prouder of their street.
    let better = 0;
    for (const q of NEEDS) better += Math.max(0, cover[q][at] - 1);
    h += Math.min(9, better * 0.6);
    if (this.rules("green")) h += 3;
    if (this.rules("books") && cover.learn[at]) h += 4;
    if (this.rules("curfew")) h -= 2;
    if (l.tier > 2 && city.gate.stock.spice > 0) h += 4;
    if (this.hasEvent("sick") && !cover.health[at]) h -= 14;
    h += work * 18 - 10;
    h += Math.min(10, this.nearby(this.charm, at, 4) * 0.8);
    const over = city.tax - TAX.start;
    // A little more is borne, much more drives people away.
    h -= over > 0 ? over * 2.2 + over * over * 0.18 : over * 1.6;
    h -= smart(this, l.tier);
    // Cheap meals, rides and evenings out please everybody.
    h += Math.max(0, TAX.start - ratesOf(city)[4]) * 0.5;
    h -= Math.min(22, (this.crowdOf.get(l.id) ?? 0) * 30);
    if (this.hasEvent("festival")) h += 9;
    if (guestsIn(this)) h += 4;
    if (city.shame > city.day) h -= 9;
    if (l.hurt) h -= 12;
    h -= gloom(this, l);
    h += temper(this, cover.faith[at] > 0);
    h += boon(city, "lantern") + seaMood(city, this.pop) + moodOf(this.world, city.day);
    return clamp(h, 0, 100);
  }

  /** Counts the people and works out what the town wishes for. With `days`, they also move in and out. */
  private census(days: number): void {
    this.fresh();
    const { city } = this;
    let [pop, homes, mood, shop, work, farm] = [0, 0, 0, 0, 0, 0];
    const staff = { shop: 0, work: 0, farm: 0 };
    const classes: [number, number, number] = [0, 0, 0];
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
          else if (l.pop > want) l.pop = Math.max(want, l.pop - 0.06 - cap * 0.012);
          l.empty = l.pop < 0.5 ? l.empty + 1 : 0;
        }
        pop += l.pop;
        homes += cap;
        mood += l.happy * l.pop;
        classes[l.tier === 1 ? 0 : l.tier < 4 ? 1 : 2] += l.pop;
      } else {
        if (l.zone === Zone.Shop) [shop, staff.shop] = [shop + cap, staff.shop + l.pop];
        else if (l.zone === Zone.Work) [work, staff.work] = [work + cap, staff.work + l.pop];
        else [farm, staff.farm] = [farm + cap, staff.farm + l.pop];
        const goal = l.pop / Math.max(1, cap);
        l.happy = clamp(l.happy + clamp(goal * 100 - l.happy, -2, 2) * (days ? 1 : 0), 0, 100);
        if (days) l.empty = l.pop < 0.5 && this.pop > 5 ? l.empty + 1 : 0;
      }
    }
    this.pop = pop;
    this.happy = pop ? mood / pop : 50;
    this.jobs = { shop, work, farm };
    this.staff = staff;
    this.classes = classes;
    const poor = this.hasEvent("harvest") ? (this.rules("store") ? 0.68 : 0.35) : 1;
    // What the land gives in a year, by the month, and what it gives in this season.
    const crop = (fields: number, farms: number) => ((this.paddies * RICE.yield + this.greens) * fields + staff.farm * FARM_FOOD * farms * (1 + this.kinShare("beast") * 1.5)) * poor * (city.place === "valley" ? 1.33 : 1) * (1 + boon(city, "carp") / 100) + (this.might("building.fishery") * FISH_FOOD + this.caught) * (city.place === "bay" ? 1.5 : 1);
    const usual = crop(1, 1);
    const paddies = crop(fieldsNow(this), farmsNow(this));
    this.harvest = paddies;
    this.usual = usual;
    // Rice: what the fields give goes to the people first, and the rest into the store.
    const needs = pop * appetite(this);
    const eat = needs || 1;
    if (days) {
      city.rice = clamp(city.rice + ((paddies - needs) * days) / DAYS, 0, Math.max(this.store, Math.min(city.rice, pop * 3)));
    }
    this.fed = paddies >= needs || city.rice > pop * 0.1 ? 1 : clamp(paddies / eat, 0, 1);
    const workers = pop * WORKERS;
    const room = homes - pop;
    const full = clamp(1 - (room - 6) / (homes * 0.2 + 10), -1, 1);
    const tax = (v: number) => clamp((v - TAX.start) / 12, -0.4, 1.4) * 0.6;
    const other = this.extra.jobs;
    // Some people always come on the chance of finding something.
    const call = (shop + work + farm + other + 24 - workers) / (8 + workers * 0.1);
    const liked = clamp((this.happy - 30) / 12, -1, 1);
    const food = this.fed < 0.8 ? 0.1 : 1;
    const least = Math.min(call, full, liked, food);
    this.brake = least === liked ? "mood" : least === full ? "full" : least === food && food < 1 ? "rice" : "work";
    this.demand = [
      0,
      clamp(least, -1, 1),
      clamp((pop * SHOP_SHARE + 2.5 - shop) / (3 + pop * 0.03) - tax(city.shopTax), -1, 1),
      clamp((pop * WORK_SHARE + 3 - work - farm * 0.5 - other * 0.35) / (4 + pop * 0.035) - tax(city.workTax), -1, 1),
      // Farms are wanted while food is short and there are hands to work them.
      pop < 12 ? 0 : clamp(Math.min((pop * 1.2 - usual) / (8 + pop * 0.1), (workers - (shop + work + farm) * 0.8) / (4 + workers * 0.1) + 0.4) - tax(city.rates.Farms), -1, 1),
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
          if (!l || !self || l.burn || (l !== self && (l.tier > self.tier || l.keep))) return null;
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
    const put = (key: SpriteKey, zone: Land, tier: Level, x: number, y: number, facing: number, tiles: number[], gives: Lot[], pop: number, happy: number) => {
      const [w, d] = footprintOf(key, facing);
      const spot = { key, variant: Math.floor(this.random() * defOf(key).variants), facing, x: x + w, y: y + d };
      const out = gives.map((l) => this.objects.get(l.id)!);
      const gone = new Set(out.map((o) => o.id));
      const here = new Set(tiles);
      // Plants whose leaves would reach into the walls go too.
      const plants = world.objects.filter((o) => isPlant(o.key) && (Math.abs(o.x - x - w / 2) < w / 2 + 0.31 && Math.abs(o.y - y - d / 2) < d / 2 + 0.31));
      if (world.objects.some((o) => !isPlant(o.key) && !isOver(o.key) && !gone.has(o.id) && tilesUnder(world, o).some((k) => here.has(k)))) return false;
      const o: Placed = { ...spot, id: this.id() };
      add.push(o);
      remove.push(...out, ...plants.filter((q) => !remove.includes(q)));
      for (const l of gives) city.lots.delete(l.id);
      fresh.push({ id: o.id, zone, tier, pop, happy, age: 0, empty: 0, burn: 0, hurt: 0 });
      for (const k of tiles) taken.add(k);
      return true;
    };

    // A master builder has everybody work faster.
    const pace = active(city, "builder") ? 1.5 : 1;
    // New buildings on empty ground.
    for (const zone of ZONES) {
      const wish = this.demand[zone];
      if (wish <= 0.02) continue;
      let tries = wish * (0.5 + Math.sqrt(this.pop) / 28) * pace;
      tries = Math.floor(tries) + (this.random() < tries % 1 ? 1 : 0);
      if (this.eager.delete(zone)) tries = Math.max(1, tries);
      const open = tries > 0 ? this.openTiles(zone) : [];
      const [tier] = this.tiers[zone];
      for (; tries > 0 && open.length; tries--) {
        const first = Math.floor(this.random() * tier.keys.length);
        let best: { key: SpriteKey; score: number; strip: number; x: number; y: number; facing: number; tiles: number[] } | null = null;
        // Another kind of house takes the place when this one finds none, or would leave a strip where nothing fits.
        for (let q = 0; q < 30 * tier.keys.length; q++) {
          const key = tier.keys[(first + Math.floor(q / 30)) % tier.keys.length];
          if (q % 30 === 0 && best && !best.strip) break;
          const k = open[Math.floor(this.random() * open.length)];
          const facing = this.random() < 0.5 ? 1 : 0;
          const [w, d] = footprintOf(key, facing);
          const [x, y] = [k % n, Math.floor(k / n)];
          const spot = this.fits(zone, x, y, w, d, null);
          if (!spot || spot.tiles.some((t) => taken.has(t))) continue;
          // Close to the road and snug against what is there, so no odd gaps are left.
          let score = -Math.min(...spot.tiles.map((t) => this.doorFar[t])) * 0.8 + this.random();
          for (let i = -1; i <= w; i++) for (const j of [-1, d]) score += this.edge(zone, (y + j) * n + x + i) ? 0.7 : 0;
          for (let j = 0; j < d; j++) for (const i of [-1, w]) score += this.edge(zone, (y + j) * n + x + i) ? 0.7 : 0;
          let strip = 0;
          const gap = (a: number, b: number) => !this.edge(zone, a) && !taken.has(a) && (this.edge(zone, b) || taken.has(b));
          for (let i = 0; i < w; i++) strip += +gap((y - 1) * n + x + i, (y - 2) * n + x + i) + +gap((y + d) * n + x + i, (y + d + 1) * n + x + i);
          for (let j = 0; j < d; j++) strip += +gap((y + j) * n + x - 1, (y + j) * n + x - 2) + +gap((y + j) * n + x + w, (y + j) * n + x + w + 1);
          score -= strip * 1.1;
          if (!best || score > best.score) best = { key, score, strip, x, y, facing: w === d ? this.faceOf(x, y, w, d) : facing, tiles: spot.tiles };
        }
        if (best) put(best.key, zone, 1, best.x, best.y, best.facing, best.tiles, [], zone === Zone.Home ? 1 : 0, 50);
      }
    }

    // Better buildings in place of small ones.
    const lots = [...city.lots.values()];
    const looks = Math.ceil(lots.length * 0.03 * pace);
    for (let q = 0; q < looks; q++) {
      const l = lots[Math.floor(this.random() * lots.length)];
      if (!city.lots.has(l.id) || l.keep || l.tier >= this.tiers[l.zone].length || this.waits(l)) continue;
      const o = this.objects.get(l.id)!;
      const tier = (l.tier + 1) as Level;
      const next = this.tiers[l.zone][tier - 1];
      const own = tilesUnder(world, o);
      const [ox, oy] = [own[0] % n, Math.floor(own[0] / n)];
      const [ow, od] = footprintOf(o.key, o.facing);
      let best: { key: SpriteKey; score: number; x: number; y: number; facing: number; tiles: number[]; gives: Lot[] } | null = null;
      // Any of its kinds will do, but the dice favour one.
      const first = Math.floor(this.random() * next.keys.length);
      for (const [f, key] of next.keys.flatMap((_, i) => [0, 1].map((f): [number, SpriteKey] => [f, next.keys[(first + i) % next.keys.length]]))) {
        if (best && best.key !== key) break;
        const facing = f;
        const [w, d] = footprintOf(key, facing);
        for (let y = oy - d + 1; y < oy + od; y++)
          for (let x = ox - w + 1; x < ox + ow; x++) {
            const spot = this.fits(l.zone, x, y, w, d, l);
            if (!spot || !spot.gives.includes(l) || spot.tiles.some((t) => taken.has(t))) continue;
            if (spot.gives.reduce((s, g) => s + this.capOf(g), 0) > capOfKey(next, key) * 1.3) continue;
            const kept = own.filter((k) => spot.tiles.includes(k)).length;
            const waste = spot.gives.reduce((s, g) => s + tilesUnder(world, this.objects.get(g.id)!).filter((k) => !spot.tiles.includes(k)).length, 0);
            const score = kept * 0.5 - waste - (w !== d && facing !== this.faceOf(x, y, w, d) ? 0.5 : 0);
            if (!best || score > best.score) best = { key, score, x, y, facing: w === d ? this.faceOf(x, y, w, d) : facing, tiles: spot.tiles, gives: spot.gives };
          }
      }
      if (best) put(best.key, l.zone, tier, best.x, best.y, best.facing, best.tiles, best.gives, l.zone === Zone.Home ? Math.min(capOfKey(next, best.key), best.gives.reduce((s, g) => s + g.pop, 0)) : 0, l.happy);
    }

    this.garden(add, taken);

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

  /** Neighbours plant flowers where no building fits. */
  private garden(add: Placed[], taken: Set<number>): void {
    const { n, world, city } = this;
    const beside = (k: number) => [1, -1, n, -n].some((d) => city.lots.has(this.full[k + d] - 1));
    const bare = [...this.leftovers()].filter((k) => !taken.has(k) && !isRoad(world.mat[k]) && beside(k));
    if (!bare.length) return;
    const grown = new Set(world.objects.filter((o) => isPlant(o.key)).map((o) => Math.floor(o.y) * n + Math.floor(o.x)));
    const free = bare.filter((k) => !grown.has(k));
    for (let q = 0; q < 3 && free.length; q++) {
      const [k] = free.splice(Math.floor(this.random() * free.length), 1);
      const key = GARDEN[city.place === "moon" ? "moon" : "home"][city.zones[k] === Zone.Farm ? 0 : Math.floor(this.random() * 4)];
      add.push({ id: this.id(), key, variant: Math.floor(this.random() * defOf(key).variants), facing: 0, x: (k % n) + 0.5, y: Math.floor(k / n) + 0.5 });
    }
  }

  private edge(zone: Zone, k: number): boolean {
    return this.full[k] > 0 || this.city.zones[k] !== zone;
  }

  private lands: { at: number; tiles: number[][] } = { at: -1, tiles: [] };
  /** Whether another small building finds a place in a zone. */
  private hasRoom(zone: Land): boolean {
    const { n } = this;
    return this.openTiles(zone).some((k) => [0, 1].some((f) => this.fits(zone, k % n, Math.floor(k / n), ...footprintOf(this.tiers[zone][0].keys[0], f), null)));
  }

  /** Free tiles of a zone near a road, until something changes. */
  private openTiles(zone: Zone): number[] {
    if (this.lands.at !== this.surveys) {
      const tiles: number[][] = [[], [], [], [], []];
      this.city.zones.forEach((z, k) => z && !this.full[k] && this.door[k] >= 0 && tiles[z].push(k));
      this.lands = { at: this.surveys, tiles };
    }
    return this.lands.tiles[zone];
  }

  /** Some plot that waits for its building, or -1. */
  site(): number {
    const zone = ZONES[Math.floor(Math.random() * ZONES.length)];
    const open = this.openTiles(zone);
    return open.length ? open[Math.floor(Math.random() * open.length)] : -1;
  }

  /** What a building of a zone needs around it before it leaves a level. */
  asks(zone: Zone, tier: number): Need[] {
    const list: Need[] = ["water"];
    if (zone === Zone.Farm) return list;
    if (zone === Zone.Home) list.push("faith");
    if (tier > 1) list.push("fire");
    if (tier > 1 && zone !== Zone.Work) list.push("fun");
    if (tier > 2) list.push("safety", "clean");
    if (tier > 2 && zone === Zone.Home) list.push("health", "learn");
    return list;
  }

  /** The lights are out until somebody mends the lines. */
  get dark(): boolean {
    return this.desk.alarms.some((a) => a.sort === "dark");
  }

  /** Trains, stations and the rest get less power than they ask for. */
  get dim(): boolean {
    const grid = this.flow?.grid;
    return (!!grid && grid.asked > grid.there + 0.5) || this.dark;
  }

  /** Part of the turning power that is asked for and there, 0 to 1. */
  get drive(): number {
    const [asked, there] = this.flow.power;
    return asked ? Math.min(1, there / asked) : there ? 1 : 0;
  }

  /** The worst that is wrong with a building, for the sign over its roof. */
  trouble(l: Lot): Need | "road" | "work" | "rice" | null {
    const o = this.objects.get(l.id);
    if (!o) return null;
    if (this.doorOf(o) < 0) return "road";
    const at = this.tileOf(o);
    if (l.zone === Zone.Home) {
      if (l.happy > 48) return null;
      if (!this.cover.water[at]) return "water";
      if (this.fed < 0.8) return "rice";
      if ((this.employedOf.get(l.id) ?? 1) < 0.5) return "work";
      if (this.hasEvent("sick") && !this.cover.health[at]) return "health";
      return this.asks(l.zone, Math.max(1, l.tier - 1)).find((q) => !this.cover[q][at]) ?? null;
    }
    return l.age > 60 && l.pop < 0.5 ? "work" : null;
  }

  /** Why a building does not get better yet. */
  waits(l: Lot): Line | null {
    if (l.keep) return { text: "You asked for it to stay like this" };
    if (l.tier >= this.tiers[l.zone].length) return null;
    const { city, cover } = this;
    const next = this.tiers[l.zone][l.tier];
    const at = this.tileOf(this.objects.get(l.id)!);
    if (!this.allows(next.rank)) return { text: "Grows when this is a {rank}", with: { rank: RANKS[next.rank].name } };
    if (l.burn || l.hurt) return { text: "Has to be repaired first" };
    for (const need of this.asks(l.zone, l.tier)) if (!cover[need][at]) return { text: "Needs {what}", with: { what: PHRASE[need] } };
    if (l.tier === 3 && l.zone !== Zone.Home && this.drive < 1) return { text: "Needs {what}", with: { what: "turning power" } };
    if (l.zone === Zone.Home) {
      const least = [54, 64, 68][l.tier - 1];
      if (l.happy < least) return { text: "Needs happiness of {n}", with: { n: least } };
      if (l.pop < this.capOf(l) * 0.7) return { text: "Waits until it is lived in" };
      if (this.demand[Zone.Home] < 0.05) return { text: "Waits until more people want to come" };
    } else {
      if (l.pop < this.capOf(l) * 0.65) return { text: "Needs more workers" };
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
    for (const q of NEEDS) {
      if (q === "water" || q === "faith" || lot.zone === Zone.Farm || (lot.zone === Zone.Work && (q === "fun" || q === "health" || q === "learn")) || (lot.zone === Zone.Shop && (q === "health" || q === "learn"))) continue;
      // Small houses are not asked about what only the great ones want.
      if (LATER_NEEDS.includes(q) && lot.tier < 3 && !this.cover[q][at]) continue;
      has.push({ need: NEED_NAME[q], ok: !!this.cover[q][at] });
    }
    if (lot.zone === Zone.Home) has.push({ need: "Calm roads", ok: (this.crowdOf.get(id) ?? 0) < 0.1 }, { need: "Clean air", ok: this.dirt[at] * (this.cover.clean[at] ? 0.15 : 1) < 3 });
    if (lot.tier > 2 && (lot.zone === Zone.Work || lot.zone === Zone.Shop)) has.push({ need: "Turning power", ok: this.drive >= 1 });
    return { lot, cap: this.capOf(lot), name: this.tiers[lot.zone][lot.tier - 1].name, has, waits: this.waits(lot), levels: this.tiers[lot.zone].length, given: this.city.names.get(id) };
  }

  // Trouble

  private burn(): void {
    const { city } = this;
    const fire = city.events.find((e) => e.kind === "fire");
    if (!fire) return;
    const burning = [...city.lots.values()].filter((l) => l.burn);
    // While somebody plays, seconds count and not days.
    if (this.desk.on) return void (fire.until = burning.length ? city.day + 5 : city.day);
    for (const l of burning) {
      l.burn++;
      const o = this.objects.get(l.id)!;
      const at = this.tileOf(o);
      // A better brigade is there sooner, and less burns. Without one nearby, the others come late.
      const watch = this.cover.fire[at];
      const far = !watch && this.might("building.bell") + this.might("building.firetower") > 0;
      const out = watch ? Math.max(2, 6 - watch) : this.rules("drill") ? 8 : far ? 11 : 99;
      if (l.burn >= out) {
        l.burn = 0;
        l.hurt = Math.max(l.hurt, watch ? Math.max(6, 30 - 6 * watch) : 60);
        this.news.push(watch ? { kind: "good", text: "The hikeshi have put the fire out. Only the roof needs repair.", at } : { kind: "info", text: "The fire is out, but it took long. A watchtower nearby would have saved more.", at });
      } else if (l.burn === 9 && !this.rules("drill") && this.random() < 0.6) {
        const next = [...city.lots.values()].find((q) => !q.burn && Math.abs(this.objects.get(q.id)!.x - o.x) < 5 && Math.abs(this.objects.get(q.id)!.y - o.y) < 5 && !this.cover.fire[this.tileOf(this.objects.get(q.id)!)]);
        if (next && fire.lots.length < 4) {
          next.burn = 1;
          fire.lots.push(next.id);
        }
      } else if (l.burn > 14) {
        this.ruin(o);
        this.news.push({ kind: "bad", text: "A building has burnt down. A fire tower nearby would have saved it.", at });
      }
    }
    if (!burning.some((l) => l.burn && city.lots.has(l.id))) fire.until = city.day;
    else fire.until = city.day + 5;
  }

  /** A building is gone, and leaves ashes on some of its tiles. */
  ruin(o: Placed): void {
    const under = tilesUnder(this.world, o);
    this.city.lots.delete(o.id);
    this.city.closed.delete(o.id);
    this.city.grades.delete(o.id);
    const ash = under.filter((_, i) => i % 2 === 0).slice(0, 6).map((k, i): Placed => ({ id: this.id(), key: "nature.ash", variant: i % 4, facing: 0, x: (k % this.n) + 0.5, y: Math.floor(k / this.n) + 0.5 }));
    this.commit({ tiles: [], add: ash, remove: [o] });
    this.stale = true;
    this.fresh();
  }

  // Money

  budget(): Budget {
    this.fresh();
    const { city } = this;
    const b: Books = { jobs: 0, homes: 0, shops: 0, works: 0, farms: 0, trade: 0, gate: 0, region: 0, services: 0, roads: this.roadUpkeep, fields: this.paddies * RICE.upkeep, office: RANKS[city.rank].office * (city.place === "home" ? 1 : 0.35 * Math.min(1, this.pop / 900)), loans: 0, decrees: 0 };
    // People who trust their mayor pay honestly, and the others find a way around it.
    const honest = 1 + Math.max(-0.08, Math.min(0.08, (city.life.trust - 50) * 0.003));
    const [home, shop, work] = [city.tax, city.shopTax, city.workTax].map((v) => v / TAX.start);
    const lift = 1 + 0.2 * this.drive;
    const clever = skill(this) * craftOf(city);
    const robots = upkeepOf(city) * (1 + Math.max(0, city.life.price - 104) / 100);
    const market = (this.hasEvent("festival") ? 1.4 : 1) * (city.events.some((e) => e.shut) ? 0.6 : 1) * (this.rules("market") ? 1.15 : 1);
    const craft = (this.rules("guild") ? 1.15 : 1) * (1 + Math.min(0.5, this.kinShare("dwarf") * 2));
    const calm = [willing(this, Zone.Home), willing(this, Zone.Shop)];
    for (const l of city.lots.values()) {
      const t = l.pop * this.tiers[l.zone][l.tier - 1].tax;
      if (l.zone === Zone.Home) b.homes += t * home * homeTax(this) * calm[0] * honest;
      else if (l.zone === Zone.Shop) b.shops += t * calm[1] * shop * market * clever * (l.tier > 2 ? lift : 1);
      else if (l.zone === Zone.Farm) b.farms += t * calm[1] * (city.rates.Farms / TAX.start) * farmTax(this);
      else b.works += t * calm[1] * work * craft * clever * (l.tier > 2 ? lift : 1);
    }
    const paths = new Map<string, { people: number; sum: number }>();
    for (const [id, n] of this.posts) {
      const o = this.objects.get(id);
      const job = o && workOf(o.key);
      if (!job) continue;
      const sum = n * job.pay * calm[1] * yieldOf(city.rates[job.group]) * clever * (job.shop ? market : 1);
      b.jobs += sum;
      const p = paths.get(job.group) ?? { people: 0, sum: 0 };
      paths.set(job.group, { people: p.people + n, sum: p.sum + sum });
    }
    const yard = 1 + YARD * Math.min(2, [1, 2, 3, 4].reduce((c, w) => c + this.open(`tide.${w}.shipyard`), 0));
    for (const o of this.world.objects) {
      const s = SERVICES[o.key];
      // What stood on the island before the town needs no money.
      if (!s || !o.mine) continue;
      const shut = city.closed.has(o.id);
      const grade = gradeOf(city, o.id);
      b.services += upkeepAt(o.key, grade) * robots * (shut ? 0.25 : 1);
      if (shut) continue;
      const trade = TRADE[o.key];
      const wet = o.key.startsWith("tide.") ? suits(this.world, o) * (s.need === "trade" ? yard : 1) : 1;
      if (trade) b.trade += wet * Math.min(trade.most, trade.each * (trade.of === "shop" ? this.staff.shop : this.staff.work)) * boost(grade) * (o.key === "building.harbor" && city.place === "bay" ? 1.5 : 1);
      b.trade += (VISITS[o.key] ?? 0) * wet * boost(grade) * this.pop * (city.place === "snow" ? 2 : 1);
      if (o.key === "building.moonmarket") b.trade += Math.min(400, KINS.reduce((c, q) => c + city.gate.kin[q], 0) * 1.6 + this.staff.shop * 0.2) * boost(grade);
    }
    // Travellers fill the beds of the inns as far as the town has something to show.
    b.trade += bedPay(this);
    // Festivals, good meals and fast couriers bring guests, who spend money.
    b.trade += (this.pop * 0.22 * guestsOf(this.world, city.day)) / 100;
    for (const [k, more] of this.tolls) if (k >= 0) b.trade += Math.min(TOLL.most, this.load[k] * TOLL.each) * more;
    b.trade *= yieldOf(city.rates["Harbours, tolls and visitors"]);
    b.gate = tradeOf(this).net;
    for (const q of city.sisters) {
      // Every way starts at the home island, so two towns abroad only trade through it.
      const links = q.id === "home" ? city.links[city.place] : city.place === "home" ? city.links[q.id] : undefined;
      b.region += q.net * 0.8 + (links ?? []).reduce((c, w) => c + WAYS[w].share, 0) * Math.min(this.pop, q.pop);
    }
    b.services += circlePay(city);
    for (const l of city.loans) b.loans += LOANS[l.id].pay;
    for (const d of DECREES) if (city.decrees.has(d.id)) b.decrees += d.each * this.pop;
    const income = b.jobs + b.homes + b.shops + b.works + b.farms + b.trade + Math.max(0, b.gate) + Math.max(0, b.region);
    const costs = b.services + b.roads + b.fields + b.office + b.loans + b.decrees + Math.max(0, -b.gate) + Math.max(0, -b.region);
    return { ...b, income, costs, net: income - costs, paths: [...paths].map(([name, p]) => ({ name, people: Math.round(p.people), sum: p.sum })).sort((p, q) => q.sum - p.sum) };
  }

  private closeWeek(): void {
    const { city } = this;
    const { income: _i, costs: _c, paths: _p, net, ...books } = this.budget();
    const was = city.money;
    this.pay(-net);
    city.reports.push({ ...books, month: Math.floor(city.day / WEEK) - 1, money: city.money, pop: this.everyone, happy: this.happy, rice: city.rice, wares: storeOf(city.market) });
    if (city.reports.length > 240) city.reports.shift();
    for (const l of city.loans) l.left--;
    if (city.loans.some((l) => l.left <= 0)) {
      city.loans = city.loans.filter((l) => l.left > 0);
      this.news.push({ kind: "good", text: "A loan is paid back." });
    }
    if (city.money < 0 && was >= 0) this.news.push({ kind: "bad", text: "The town is in debt. Open the money book to fix it." });
    monthly(this);
    weekly(this);
    ponder(this);
    serve(this);
  }

  /** What is missing for the next rank. */
  nextRank(): { name: string; pop: number; happy: number; castle: boolean } | null {
    const r = RANKS[this.city.rank + 1];
    return r ? { name: r.name, pop: r.pop, happy: r.happy, castle: this.city.rank === 3 && !this.city.won } : null;
  }

  private rise(): void {
    const { city } = this;
    const next = this.nextRank();
    if (!next || this.everyone < next.pop || this.happy < next.happy || (next.castle && !this.count("building.castle"))) return;
    city.rank++;
    const { gift, name } = RANKS[city.rank];
    this.pay(-gift);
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
    if (city.unrest.stage === 2) {
      const [cause] = causesOf(this);
      if (cause?.id === "tax") return { text: "The people are angry about the tax. Lower it, or listen to them.", open: "money" };
      if (cause) return { text: "The people are angry. See what they miss most.", open: "mood" };
    }
    const { grid } = this.flow;
    if (this.dim && homes.length && city.day % 14 < 7) {
      const r = worldRealm(this.world);
      const wires = grid.made > grid.there + 1;
      const item = wires ? `grid.${r}.mast` : [`grid.${r}.plant`, `grid.${r}.solar`, "building.windmill"].find((q) => this.mayBuild(q as SpriteKey));
      return { text: wires ? "The power stations make enough, but the lines are too thin. Put up power masts or a substation." : "Trains and workshops ask for {n} kW, and only {m} kW are there. Build a power station.", with: { n: Math.round(grid.asked), m: Math.round(grid.there) }, item };
    }
    if (!homes.length && !this.hasRoom(Zone.Home)) return { text: "Paint a home zone beside a road.", item: "zone.home" };
    const dry = lacks("water");
    if (most(dry, 0.25)) return { text: "Homes have no water. Build a well near them.", item: "decor.well", at: spot(dry[0]) };
    if (this.fed < 1 || (this.usual < this.pop && city.rice < this.pop)) return { text: "Rice is running short. Lay out {n} more paddies.", with: { n: Math.max(4, Math.ceil((this.pop * 1.1 - this.usual) / RICE.yield)) }, item: "ground.paddy" };
    if (season(this) === "autumn" && this.pop > 60 && this.store < this.pop * 0.6 && city.rice < this.pop * 0.6) return { text: "Winter is near. A granary keeps the harvest until spring.", item: "building.granary" };
    if (season(this) === "summer" && this.dryPaddies > Math.max(8, this.paddies * 0.4)) return { text: "{n} paddies are drying out. A well beside them helps.", with: { n: this.dryPaddies }, item: "decor.well" };
    if (b.net < 0 && city.money < -b.net * 12) return { text: "The town spends more than it earns. Look at the money book.", open: "money" };
    const round = Math.floor(city.day / 12);
    // Residents come first: the line at the top tells who wants what, one after the other, and who has a gift ready.
    const asks = city.favours.list;
    if (asks.length && city.guide < 0) {
      const f = asks.find((q) => progress(this, q) >= q.want) ?? asks[round % asks.length];
      return { text: tellOf(f).text, ask: f.id };
    }
    // Everyday wishes take turns with what the town as a whole needs, so that the same few things are not asked for all year.
    // Now and then Kon offers to explain something new.
    if (city.guide < 0 && !city.lesson && round % 4 === 1) {
      const next = this.nextLesson();
      if (next) return { text: "Shall I show you something new? Lesson: {name}", with: { name: next.name }, learn: next.id };
    }
    if (this.pop > 25 && round % 6) {
      const lacks = lacking(this).slice(0, 12);
      const lack = lacks[round % Math.max(1, lacks.length)];
      const wish = wishOf(lack?.id);
      if (wish) {
        const faces = facesOf(realmOf(city.place), wish.who);
        return { title: wish.title, text: wish.text, with: { n: Math.min(4, Math.max(wish.want ?? 1, 2)) }, item: itemFor(wish, realmOf(city.place)), face: faces[round % faces.length] };
      }
    }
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
    const more = this.realmAdvice();
    if (more) return more;
    // What keeps the most buildings from getting better.
    const held = new Map<string, number[]>();
    for (const l of lots) {
      const what = this.waits(l)?.with?.what;
      if (typeof what === "string") held.set(what, [...(held.get(what) ?? []), spot(l)]);
    }
    const [worst] = [...held].sort((p, q) => q[1].length - p[1].length);
    // Room to grow and better houses take turns.
    const crowdedOut = demand[Zone.Home] > 0.3 && !this.hasRoom(Zone.Home) && this.month % 2 === 1;
    if (!crowdedOut && worst && worst[1].length > Math.max(3, Math.min(14, lots.length * 0.08))) {
      const [what, spots] = worst;
      return { text: "{n} buildings could grow, but need {what}.", with: { n: spots.length, what }, item: HELPS[what], at: spots[0] };
    }
    if (demand[Zone.Home] > 0.3 && !this.hasRoom(Zone.Home)) return { text: "People want to move here. Paint more home zones.", item: "zone.home" };
    if (city.tax > 13 && this.happy < 60) return { text: "The tax is high. A lower one makes people happier.", open: "money" };
    const next = this.nextRank();
    if (next) {
      const land = ([[Zone.Home, "zone.home"], [Zone.Shop, "zone.shop"], [Zone.Work, "zone.work"], [Zone.Farm, "zone.farm"]] as const).filter(([z]) => demand[z] >= 0.05 && !this.hasRoom(z)).sort((p, q) => demand[q[0]] - demand[p[0]])[0];
      if (this.everyone < next.pop) return { item: land?.[1], text: "Grow to {n} residents to become a {rank}.", with: { n: next.pop, rank: next.name } };
      if (this.happy < next.happy) return { text: "Raise happiness to {n} to become a {rank}.", with: { n: next.happy, rank: next.name } };
      if (next.castle) return { text: "The town is ready for its castle. It costs {n} mon.", with: { n: SERVICES["building.castle"]!.price }, item: "building.castle" };
    }
    return { text: "The town is doing well. Make it beautiful, or hold a festival.", open: "money" };
  }

  /** The gate, mana and guards, once the town is large enough for them. */
  private realmAdvice(): Advice | null {
    const { city } = this;
    const at = (key: SpriteKey) => {
      const o = this.world.objects.find((q) => q.key === key);
      return o && this.tileOf(o);
    };
    if (city.rank >= 3 && !this.count("building.moongate") && city.money > SERVICES["building.moongate"]!.price * 1.2) return { text: "Something glows in the hills. Build a magic gate to another world.", item: "building.moongate" };
    if (!this.open("building.moongate")) return null;
    const [asked, there] = this.flow.mana;
    if (asked > there && there > 0) return { text: "The mana lines are overloaded. Build another mana works, or shut something.", item: "building.manaworks", at: at("building.manaworks") };
    if (this.open("building.manaworks") && city.gate.stock.crystal < 8) return { text: "The mana works runs out of crystals. Order some at the gate.", open: "gate" };
    // It takes turns with other advice, for a town can live with an unsteady gate.
    if (city.gate.calm < 35 && this.month % 3 === 0) return { text: "The gate is unsteady. Keep workshops away from it, or plant trees around it.", at: at("building.moongate"), open: "gate" };
    if (city.rank >= 4 && !this.open("building.guild") && city.disasters) return { text: "Rifts may open soon. An adventurers' guild fights what comes out.", item: "building.guild" };
    return null;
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
      this.pay(-GUIDE_GIFT);
      this.news.push({ kind: "good", text: "Well done! Here are {n} mon to go on with. Missions bring more.", with: { n: GUIDE_GIFT } });
    } else this.news.push({ kind: "step", text: "" });
  }

  /** Where the thing of a lesson fits, near what the player looks at. A line has two ends. */
  lessonSpot(item: string, near: number): { from: number; to: number; tiles?: number[] } | null {
    const { n, world } = this;
    const line = lineOf(item);
    const key = line ? stopOf(line) : itemOf(item) && !("ground" in itemOf(item)!) && !isCrop(item) && !item.startsWith("rail.") ? (item as SpriteKey) : null;
    if (!key) return null;
    const find = (at: number) => {
      const s = this.siteFor(key, at);
      const under = s ? tilesUnder(world, { key, facing: s.facing, x: s.x, y: s.y }) : [];
      return under.length ? { mid: Math.floor(s!.y - footprintOf(key, s!.facing)[1] / 2) * n + Math.floor(s!.x - footprintOf(key, s!.facing)[0] / 2), under } : null;
    };
    const a = find(near);
    if (!a) return null;
    if (!line) return { from: a.mid, to: a.mid, tiles: a.under };
    // The other end a good way off, towards the middle of the island.
    const [x, y] = [a.mid % n, Math.floor(a.mid / n)];
    const side = x < n / 2 ? 16 : -16;
    const b = find(y * n + x + side) ?? find((y + (y < n / 2 ? 16 : -16)) * n + x);
    return b && b.mid !== a.mid ? { from: a.mid, to: b.mid, tiles: [...a.under, ...b.under] } : { from: a.mid, to: a.mid, tiles: a.under };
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
    // The guide only runs on the home island.
    const [sx, sy] = shiftOf(n);
    const [cx, cy] = spunFrom(this.world, [122 + sx, 135 + sy]).map(Math.floor);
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
  quests(): { id: string; text: string; with: Record<string, string | number>; have: number; need: number; gift: number; item?: string; world: Realm }[] {
    this.fresh();
    // Three of the great ones and three for fun at a time in every world.
    // Whatever is already finished comes on top, however far down the list it stands.
    const had = new Map<Quest, number>();
    const have = (q: Quest) => had.get(q) ?? (had.set(q, q.have(this)), had.get(q)!);
    const here = realmOf(this.city.place);
    const open = (w: Realm, fun: boolean) => {
      const left = QUESTS.filter((q) => (q.world ?? 1) === w && !!q.fun === fun && !this.city.quests.has(q.id));
      const ready = w === here ? left.filter((q) => have(q) >= q.need) : [];
      return [...ready, ...left.filter((q) => !ready.includes(q) && this.reached(q.item) && (!fun || Math.max(1, cityItem(q.item!)?.rank ?? 0) <= this.city.rank)).slice(0, 3)];
    };
    return REALM_IDS.flatMap((w) => {
      const all = [...open(w, false), ...open(w, true)];
      const done = w === here ? all.filter((q) => have(q) >= q.need) : [];
      return [...done, ...all.filter((q) => !done.includes(q))];
    }).map((q: Quest) => {
      const need = q.need;
      return { id: q.id, text: q.text, with: { n: need, ...q.with }, have: Math.min(need, Math.floor(have(q))), need, gift: q.gift, item: q.item, world: q.world ?? 1 };
    });
  }

  // Lessons

  /** The step of the lesson that Kon gives now. */
  lesson(): LessonView | null {
    const lesson = lessonOf(this.city.lesson);
    const r = realmOf(this.city.place);
    if (!lesson || (lesson.only && lesson.only !== r)) return null;
    const at = Math.min(lesson.steps.length - 1, this.city.lessonAt);
    const step = lesson.steps[at];
    return { id: lesson.id, name: lesson.name, text: step.text, item: step.item && forWorld(step.item, r), open: step.open, at, of: lesson.steps.length, have: Math.min(step.need, step.have(this, r)), need: step.need };
  }
  /** Whether the town can build everything that a lesson asks for. */
  teaches(q: Lesson): boolean {
    const r = realmOf(this.city.place);
    return q.steps.every((s) => !s.item || this.reached(forWorld(s.item, r)));
  }
  /** Begins a lesson, or ends it early. */
  learn(id: string | null): string | null {
    const lesson = lessonOf(id);
    if (id && !lesson) return "Not here";
    if (lesson && lesson.rank > this.city.rank) return "The town is still too small for this lesson";
    if (lesson && !this.teaches(lesson)) return "A later age brings this lesson";
    this.city.lesson = id;
    this.city.lessonAt = 0;
    return null;
  }
  /** Goes on as soon as a step is done. */
  teach(): void {
    const { city } = this;
    const lesson = lessonOf(city.lesson);
    const r = realmOf(city.place);
    if (!lesson || (lesson.only && lesson.only !== r)) return;
    const from = city.lessonAt;
    while (city.lessonAt < lesson.steps.length && lesson.steps[city.lessonAt].have(this, r) >= lesson.steps[city.lessonAt].need) city.lessonAt++;
    if (city.lessonAt < lesson.steps.length) {
      if (city.lessonAt > from) {
        const once = !city.lessons.has(lessonKey(lesson.id, r));
        const mon = Math.round(lesson.gift / 10) * (city.lessonAt - from);
        if (once) this.pay(-mon);
        this.news.push({ kind: "good", text: once ? "Well done! {n} mon from Kon. On to the next step." : "Well done! Kon knows what comes next.", with: { n: mon } });
      }
      return;
    }
    const once = !city.lessons.has(lessonKey(lesson.id, r));
    [city.lesson, city.lessonAt] = [null, 0];
    city.lessons.add(lessonKey(lesson.id, r));
    if (once) {
      const mon = lesson.gift * 2;
      this.pay(-mon);
      // Three things for the collection, the rare ones less often.
      const bag = GOODS.filter((g) => g.luck > 0 && (g.realm === null || g.realm === r));
      const goods = [0, 1, 2].map((i) => bag[(lesson.id.length * 7 + city.day * 13 + i * 31) % bag.length].id);
      const joy = joyOf(this.world);
      for (const id of goods) gain(joy, id);
      this.prize = { name: lesson.name, mon, goods };
    }
    this.news.push({ kind: "good", text: once ? "Lesson learned: {name}! {n} mon for you." : "Lesson learned: {name}!", with: { name: lesson.name, n: lesson.gift * 2 } });
  }
  /** The next lesson that this town has not had yet. */
  nextLesson(): Lesson | undefined {
    const r = realmOf(this.city.place);
    return lessonsOf(r).find((q) => q.rank <= this.city.rank && this.teaches(q) && !this.city.lessons.has(lessonKey(q.id, r)));
  }

  /** Takes the reward of a finished mission. */
  claim(id: string): string | null {
    const q = this.quests().find((x) => x.id === id);
    if (!q || q.have < q.need) return "This mission is not finished yet";
    this.city.quests.add(id);
    this.pay(-q.gift);
    this.news.push({ kind: "good", text: "Mission done! {n} mon from the lord.", with: { n: q.gift } });
    return null;
  }
}
