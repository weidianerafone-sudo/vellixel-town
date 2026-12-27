import { COSTUMED, MOVERS, type SpriteKey } from "../art/registry";
import { SEAFOLK } from "../art/sprites/seafolk";
import { tilesUnder } from "../world/edit";
import { isWet, type Placed, type World } from "../world/types";
import { along } from "./way";

/** Walking speed in pixels a second. Whoever is not listed stays put. */
const PACE: Partial<Record<SpriteKey, number>> = {
  "people.samurai": 11, "people.guard": 9, "people.rider": 20, "people.lady": 8, "people.maiden": 9, "people.monk": 8, "people.ninja": 24, "people.sumo": 7,
  "people.farmer": 10, "people.peddler": 11, "people.child": 18, "people.pupil": 16, "people.healer": 12, "people.fireman": 14, "people.trashcart": 8, "people.mourner": 6, "animal.shiba": 17, "animal.cat": 13, "animal.deer": 12, "animal.fox": 16, "animal.tanuki": 10,
  "animal.macaque": 12, "animal.horse": 16, "animal.rabbit": 20, "animal.crane": 7, "animal.chicken": 11, "animal.turtle": 3, "animal.duck": 7, "animal.koi": 9,
  "people.elf": 11, "people.dwarf": 8, "people.mage": 9, "people.beast": 13, "animal.wisp": 7,
  "people.witch": 18, "people.runeknight": 9, "people.fairy": 14, "people.golem": 5, "people.goblin": 13, "people.alchemist": 9, "people.druid": 8, "people.bard": 11, "people.nightlord": 9,
  "people.fairyqueen": 8, "people.centaur": 19, "people.ghost": 6, "animal.unicorn": 17, "animal.griffin": 12, "animal.phoenix": 16, "animal.slime": 6, "animal.jackalope": 20, "animal.wingcat": 14,
  "animal.spiritdeer": 12, "animal.ninetails": 15, "animal.captoad": 6, "animal.manafish": 9,
  "people.herald": 10, "people.sunpriest": 7, "people.painter": 10, "people.ribbondancer": 13, "people.stargazer": 7, "people.starfisher": 9, "people.drummer": 10, "people.raincaller": 8, "people.shepherd": 9, "people.waterer": 9, "people.baker": 10, "people.skyguard": 9, "people.skyqueen": 7, "people.skyking": 8, "people.harpist": 8, "people.cloudchild": 17, "people.weaver": 8, "people.skypost": 16, "people.windmonk": 9, "people.archer": 13, "people.moonmaiden": 7, "people.stormknight": 10, "people.cloudspirit": 8, "people.kiteflyer": 14, "people.frostling": 12, "people.emberkin": 13, "people.mermaid": 8, "people.angel": 9, "people.starkeeper": 8, "people.moonrabbit": 14, "people.cloudsailor": 11, "people.puppet": 9, "people.gent": 9, "people.dame": 8, "people.clerk": 12, "people.office": 11, "people.youth": 14, "people.nova": 12, "people.robot": 8,
  "animal.cloudpuppy": 17, "animal.sunlion": 10, "animal.stardeer": 13, "animal.thundergoat": 12, "animal.rainbowparrot": 14, "animal.skydragon": 15, "animal.skyjelly": 5, "animal.cloudmanta": 9, "animal.sunbutterfly": 9, "animal.starturtle": 3, "animal.cloudelephant": 7, "animal.suncrane": 7, "animal.raiju": 19, "animal.snowswan": 7, "animal.dreamtapir": 8, "animal.cloudpanda": 8, "animal.skykoi": 9, "animal.rainbowhorse": 18, "animal.boar": 12, "animal.bear": 9, "animal.squirrel": 18, "animal.frog": 9, "animal.crow": 10, "animal.skywhale": 7, "animal.seahorse": 7, "animal.salamander": 9, "animal.snowbear": 9, "animal.cloudsheep": 8,
};
/** Those of the sea floor, costumes, and everything that is ridden or driven. */
for (const k of Object.keys(SEAFOLK)) PACE[`people.${k}` as SpriteKey] = 9;
for (const k of COSTUMED) PACE[k] = 10;
for (const k of MOVERS) if (/^people\.(fleet|mount)/.test(k)) PACE[k] = k.includes("mount") ? 15 : 18;
for (const [k, v] of Object.entries({ dolphin: 16, shark: 13, octopus: 8, crab: 9, seaturtle: 7, mantaray: 11, narwhal: 11, clownfish: 12, lanternfish: 8, lobster: 7, seaotter: 12, seal: 9, penguin: 11, electriceel: 12, nautilus: 6, pufferfish: 7, seadragon: 13, bluewhale: 6 })) PACE[`animal.${k}` as SpriteKey] = v;
/** Length of one tile on screen. */
const TILE = 18;
/** Tiles that somebody strays from home at most. */
const LEASH = 9;
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Tiles that stand in front of one, and hide it when they are higher. */
const AHEAD = [[1, 0], [0, 1], [1, 1], [1, 2], [2, 1], [2, 2]] as const;
const SWIMMERS: SpriteKey[] = ["animal.duck", "animal.koi", "animal.manafish", "animal.snowswan"];

export interface Walker {
  o: Placed;
  /** Tile that they were put on. They never stray far from it. */
  home: number;
  here: number;
  /** Tile they came from, the one they walk to, and the one after that. */
  from: number | null;
  to: number | null;
  on: number | null;
  /** How far along the step is. */
  t: number;
  /** Direction of the last step chosen. */
  way: number;
  /** Steps left before the next rest. */
  more: number;
  wait: number;
  /** Share of the full pace: they start and stop gently. */
  go: number;
  /** Pixels walked, which drives the legs. */
  run: number;
  facing: number;
  /** Has left the place where they were put. */
  away: boolean;
}

/** Lets people and animals stroll around the tile they were put on. */
export class Walkers {
  readonly all = new Map<number, Walker>();
  /** Somebody who is picked stands and waits. */
  held: number | null = null;
  private world!: World;
  /** Tiles with something on them. Null when it has to be worked out again. */
  private full: Uint8Array | null = null;
  /** Tiles that somebody stands on or walks to. */
  private taken = new Set<number>();

  use(world: World): void {
    this.world = world;
    this.all.clear();
    this.taken.clear();
    this.held = null;
    this.full = null;
  }

  add(o: Placed): void {
    if (!PACE[o.key]) return;
    const home = Math.floor(o.y) * this.world.size + Math.floor(o.x);
    this.all.set(o.id, { o, home, here: home, from: null, to: null, on: null, t: 0, way: Math.floor(Math.random() * 4), more: 0, wait: Math.random() * 2.5, go: 0, run: 0, facing: o.facing, away: false });
    this.taken.add(home);
  }

  remove(id: number): void {
    const w = this.all.get(id);
    if (!w) return;
    this.halt(w);
    this.taken.delete(w.here);
    this.all.delete(id);
  }

  /** Something on the island changed. Whoever walks towards ground that was lifted stops. */
  changed(lifted: Set<number>): void {
    this.full = null;
    for (const w of this.all.values()) if ((w.to !== null && lifted.has(w.to)) || (w.on !== null && lifted.has(w.on))) this.halt(w);
  }

  /** Stops somebody on the nearest tile. */
  halt(w: Walker): void {
    if (w.on !== null && w.on !== w.here) this.taken.delete(w.on);
    if (w.to !== null) {
      const there = w.t > 0.5;
      this.taken.delete(there ? w.here : w.to);
      if (there) this.stand(w, w.to);
    }
    Object.assign(w, { from: null, to: null, on: null, t: 0, go: 0, more: 0, wait: 0.6 });
  }

  /** Place on the map, in tiles. */
  at(w: Walker): [x: number, y: number] {
    const n = this.world.size;
    if (w.to === null) return [(w.here % n) + 0.5, Math.floor(w.here / n) + 0.5];
    return along(n, w.from, w.here, w.to, w.on, w.t);
  }

  /** Part of them that may set out. The others stay where they stand, which costs next to nothing. */
  share = 1;

  step(dt: number): void {
    this.full ??= this.fill();
    for (const w of this.all.values()) {
      if (w.to === null && !this.rise(w, dt)) continue;
      // The last tile before a rest is walked more slowly.
      const goal = w.on === null && w.t > 0.4 ? 0.45 : 1;
      w.go += (goal - w.go) * Math.min(1, dt * 5);
      const px = PACE[w.o.key]! * Math.max(0.2, w.go) * dt;
      w.run += px;
      w.t += px / TILE;
      if (w.t >= 1) this.arrive(w);
    }
  }

  private stand(w: Walker, k: number): void {
    w.here = k;
    // On a free island they belong where they are, so they can be picked up and built around. A town keeps books of its places.
    if (!this.world.city) [w.o.x, w.o.y] = [(k % this.world.size) + 0.5, Math.floor(k / this.world.size) + 0.5];
  }

  private arrive(w: Walker): void {
    // Whoever turns round comes back to this tile and keeps it.
    if (w.on !== w.here) this.taken.delete(w.here);
    const from = w.here;
    this.stand(w, w.to!);
    const on = w.on;
    Object.assign(w, { from, to: on, on: null, t: on === null ? 0 : w.t - 1 });
    if (on === null) {
      w.go = 0;
      // Most of them only look around for a moment.
      w.wait = Math.random() < 0.75 ? 0.4 + Math.random() * 1.2 : 1.5 + Math.random() * 2;
      return;
    }
    w.more--;
    this.face(w);
    this.ahead(w);
  }

  /** Sets out after a rest. False when somebody stays where they are. */
  private rise(w: Walker, dt: number): boolean {
    w.wait -= dt;
    if (w.wait > 0 || this.held === w.o.id) return false;
    if (w.o.id % 20 >= this.share * 20) {
      w.wait = 3 + Math.random() * 3;
      return false;
    }
    // Somebody on a bridge or a boat has nowhere to go.
    const k = this.open(w.here, w) ? this.choose(w, w.here, null) : null;
    if (k === null) {
      w.wait = 2 + Math.random() * 2;
      return false;
    }
    Object.assign(w, { from: null, to: k, on: null, t: 0, more: 7 + Math.floor(Math.random() * 14), away: true });
    this.taken.add(k);
    this.face(w);
    this.ahead(w);
    return true;
  }

  /** Decides early where the way goes on, so that corners can be round. */
  private ahead(w: Walker): void {
    if (w.more <= 0 || this.held === w.o.id) return;
    w.on = this.choose(w, w.to!, w.here);
    if (w.on !== null) this.taken.add(w.on);
  }

  /** The next tile: mostly straight on, and towards home from too far away. */
  private choose(w: Walker, at: number, back: number | null): number | null {
    const n = this.world.size;
    const far = (k: number) => Math.max(Math.abs((k % n) - (w.home % n)), Math.abs(Math.floor(k / n) - Math.floor(w.home / n)));
    const side = Math.random() < 0.5 ? 1 : 3;
    const turns = Math.random() < 0.78 ? [0, side, 4 - side] : [side, 0, 4 - side];
    for (const turn of [...turns, 2]) {
      const way = (w.way + turn) % 4;
      const k = at + WAYS[way][1] * n + WAYS[way][0];
      if (k !== back && (this.taken.has(k) || this.full![k] || !this.open(k, w) || (far(k) > LEASH && far(k) >= far(at)))) continue;
      w.way = way;
      return k;
    }
    return null;
  }

  private face(w: Walker): void {
    const d = w.to! - w.here;
    // Figures look left as drawn. Down-right and up-right are to the right on screen.
    w.facing = d === 1 || d === -this.world.size ? 1 : 0;
  }

  /** Ground of the right kind, as high as here, with nothing higher in front that would hide the feet. */
  private open(k: number, w: Walker): boolean {
    const { mat, level, size: n } = this.world;
    const [x, y] = [k % n, Math.floor(k / n)];
    if (x < 4 || y < 4 || x > n - 5 || y > n - 5) return false;
    return isWet(mat[k]) === SWIMMERS.includes(w.o.key) && level[k] === level[w.here] && AHEAD.every(([a, b]) => level[k + b * n + a] <= level[k]);
  }

  /** What stands still. Those who walk keep out of each other's way by themselves. */
  private fill(): Uint8Array {
    const full = new Uint8Array(this.world.size ** 2);
    for (const o of this.world.objects) if (!this.all.has(o.id)) for (const k of tilesUnder(this.world, o)) full[k] = 1;
    return full;
  }
}
