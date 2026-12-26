import type { SpriteKey } from "../art/registry";
import { tilesUnder } from "../world/edit";
import { isWet, type Placed, type World } from "../world/types";

/** Walking speed in pixels a second. Whoever is not listed stays put. */
const PACE: Partial<Record<SpriteKey, number>> = {
  "people.samurai": 11, "people.guard": 9, "people.rider": 20, "people.lady": 8, "people.maiden": 9, "people.monk": 8, "people.ninja": 24, "people.sumo": 7,
  "people.farmer": 10, "people.peddler": 11, "people.child": 18, "animal.shiba": 17, "animal.cat": 13, "animal.deer": 12, "animal.fox": 16, "animal.tanuki": 10,
  "animal.macaque": 12, "animal.horse": 16, "animal.rabbit": 20, "animal.crane": 7, "animal.chicken": 11, "animal.turtle": 3, "animal.duck": 7, "animal.koi": 9,
  "people.elf": 11, "people.dwarf": 8, "people.mage": 9, "people.beast": 13, "animal.wisp": 7,
  "people.witch": 18, "people.runeknight": 9, "people.fairy": 14, "people.golem": 5, "people.goblin": 13, "people.alchemist": 9, "people.druid": 8, "people.bard": 11, "people.nightlord": 9,
  "people.fairyqueen": 8, "people.centaur": 19, "people.ghost": 6, "animal.unicorn": 17, "animal.griffin": 12, "animal.phoenix": 16, "animal.slime": 6, "animal.jackalope": 20, "animal.wingcat": 14,
  "animal.spiritdeer": 12, "animal.ninetails": 15, "animal.captoad": 6, "animal.manafish": 9,
};
/** Length of one tile on screen. */
const TILE = 18;
/** Tiles that somebody strays from home at most. */
const LEASH = 6;
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Tiles that stand in front of one, and hide it when they are higher. */
const AHEAD = [[1, 0], [0, 1], [1, 1], [1, 2], [2, 1], [2, 2]] as const;

export interface Walker {
  o: Placed;
  /** Tiles from home to here. */
  trail: number[];
  /** Tile being walked to, and how far along the step is. */
  to: number | null;
  t: number;
  way: number;
  /** Steps left before the next rest. */
  more: number;
  wait: number;
  /** Pixels walked, which drives the legs. */
  run: number;
  facing: number;
}

export const isAway = (w: Walker) => w.to !== null || w.trail.length > 1;

/** Lets people and animals stroll around the tile they were put on. */
export class Walkers {
  readonly all = new Map<number, Walker>();
  private world!: World;
  /** Tiles with something on them. Null when it has to be worked out again. */
  private full: Uint8Array | null = null;
  /** Tiles that somebody away from home stands on or walks to. */
  private held = new Set<number>();

  use(world: World): void {
    this.world = world;
    this.all.clear();
    this.held.clear();
    this.full = null;
  }

  add(o: Placed): void {
    if (!PACE[o.key]) return;
    const home = Math.floor(o.y) * this.world.size + Math.floor(o.x);
    this.all.set(o.id, { o, trail: [home], to: null, t: 0, way: 0, more: 0, wait: 0.5 + Math.random() * 4, run: 0, facing: o.facing });
  }

  remove(id: number): void {
    const w = this.all.get(id);
    if (!w) return;
    this.reset(w);
    this.all.delete(id);
  }

  /** Something on the island changed. */
  changed(): void {
    this.full = null;
  }

  /** Puts somebody straight back home. */
  reset(w: Walker): void {
    for (const k of [...w.trail, w.to]) if (k !== null) this.held.delete(k);
    Object.assign(w, { trail: [w.trail[0]], to: null, t: 0, more: 0, wait: 1, facing: w.o.facing });
  }

  /** Place on the map, in tiles. */
  at(w: Walker): [x: number, y: number] {
    const n = this.world.size;
    const here = w.trail[w.trail.length - 1];
    const next = w.to ?? here;
    const mix = (a: number, b: number) => a + (b - a) * w.t + 0.5;
    return [mix(here % n, next % n), mix(Math.floor(here / n), Math.floor(next / n))];
  }

  /** Moves everybody. With `home` they hurry back and wait there. */
  step(dt: number, home: boolean): void {
    this.full ??= this.fill();
    for (const w of this.all.values()) {
      if (w.to === null && !this.decide(w, dt, home)) continue;
      const pace = PACE[w.o.key]!;
      const px = (home ? Math.max(56, pace * 3) : pace) * dt;
      w.run += px;
      w.t += px / TILE;
      if (w.t >= 1) this.arrive(w, home);
    }
  }

  private arrive(w: Walker, home: boolean): void {
    this.held.delete(w.trail[w.trail.length - 1]);
    if (w.to === w.trail[w.trail.length - 2]) w.trail.pop();
    else w.trail.push(w.to!);
    w.to = null;
    w.t = 0;
    if (w.trail.length === 1) this.held.delete(w.trail[0]);
    if (home && w.trail.length === 1) w.facing = w.o.facing;
    if (--w.more <= 0) w.wait = 1 + Math.random() * 5;
  }

  /** Picks the next tile. False when the walker stays where it is. */
  private decide(w: Walker, dt: number, home: boolean): boolean {
    const n = this.world.size;
    const here = w.trail[w.trail.length - 1];
    const back = w.trail[w.trail.length - 2];
    if (home) {
      if (back === undefined) return false;
      w.more = 0;
      this.go(w, back, WAYS.findIndex(([x, y]) => here + y * n + x === back));
      return true;
    }
    if (w.more <= 0) {
      w.wait -= dt;
      if (w.wait > 0) return false;
      w.more = 1 + Math.floor(Math.random() * 4);
      w.way = Math.floor(Math.random() * 4);
    }
    if (w.trail.length === 1 && !this.open(here, w)) {
      w.wait = 20;
      w.more = 0;
      return false;
    }
    for (const turn of [0, 1, 3, 2]) {
      const way = (w.way + turn) % 4;
      const k = here + WAYS[way][1] * n + WAYS[way][0];
      if (this.held.has(k) || (k !== back && (w.trail.length > LEASH || (k !== w.trail[0] && this.full![k]) || !this.open(k, w)))) continue;
      this.go(w, k, way);
      return true;
    }
    w.wait = 3;
    w.more = 0;
    return false;
  }

  private go(w: Walker, k: number, way: number): void {
    w.to = k;
    w.t = 0;
    w.way = Math.max(0, way);
    // Figures look left as drawn. Down-right and up-right are to the right on screen.
    w.facing = way === 0 || way === 3 ? 1 : 0;
    this.held.add(k);
    this.held.add(w.trail[w.trail.length - 1]);
  }

  /** Ground of the right kind, as high as home, with nothing higher in front that would hide the feet. */
  private open(k: number, w: Walker): boolean {
    const { mat, level, size: n } = this.world;
    const [x, y] = [k % n, Math.floor(k / n)];
    if (x < 4 || y < 4 || x > n - 5 || y > n - 5) return false;
    const swims = w.o.key === "animal.duck" || w.o.key === "animal.koi";
    return isWet(mat[k]) === swims && level[k] === level[w.trail[0]] && AHEAD.every(([a, b]) => level[k + b * n + a] <= level[k]);
  }

  private fill(): Uint8Array {
    const full = new Uint8Array(this.world.size ** 2);
    for (const o of this.world.objects) for (const k of tilesUnder(this.world, o)) full[k] = 1;
    return full;
  }
}
