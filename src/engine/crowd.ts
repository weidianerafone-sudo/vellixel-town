import type { SpriteKey } from "../art/registry";
import type { Town } from "../city/town";
import { LEVEL_H } from "../art/iso";

/** People on the roads: who they are and how fast they walk, in pixels a second. */
const KINDS: [key: SpriteKey, variants: number, pace: number][] = [
  ["people.farmer", 2, 12], ["people.lady", 3, 10], ["people.peddler", 2, 12], ["people.child", 2, 18], ["people.samurai", 3, 13], ["people.lady", 3, 11], ["people.farmer", 2, 13], ["people.monk", 2, 10],
];
const TILE = 18;
/** Tiles beside the middle of the road, so those who meet pass each other. */
const LANE = 0.2;
export const MOST = 150;

export interface Passer {
  key: SpriteKey;
  variant: number;
  pace: number;
  path: number[];
  /** Step of the path, and how far along it is. */
  i: number;
  t: number;
  run: number;
  facing: number;
}

/** Residents who walk between homes, work and shops. They are only a picture of the town: the rules never look at them. */
export class Crowd {
  readonly all: Passer[] = [];

  /** Walks everybody. Returns false for somebody whose road is gone. */
  step(dt: number, town: Town, hour: number, near: (k: number) => boolean): void {
    const awake = hour > 6 && hour < 20 ? 1 : 0.35;
    const want = town.trips.length ? Math.min(MOST, Math.ceil((town.pop / 5) * awake)) : 0;
    if (this.all.length < want && Math.random() < 0.3) {
      const p = this.fresh(town, true, near);
      if (p) this.all.push(p);
    }
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      p.run += p.pace * dt;
      p.t += (p.pace * dt) / TILE;
      if (p.t < 1) continue;
      p.t = 0;
      p.i++;
      if (p.i < p.path.length - 1 && town.isRoadAt(p.path[p.i + 1]) && town.isRoadAt(p.path[p.i])) {
        this.face(p, town.world.size);
        continue;
      }
      const next = this.all.length > want ? null : this.fresh(town, false, near);
      if (next) Object.assign(p, next);
      else this.all.splice(q, 1);
    }
  }

  /** Most of them walk where somebody looks. */
  private fresh(town: Town, anywhere: boolean, near: (k: number) => boolean): Passer | null {
    const { trips } = town;
    let path = trips[Math.floor(Math.random() * trips.length)];
    for (let q = 0; q < 5 && path && !near(path[path.length >> 1]); q++) path = trips[Math.floor(Math.random() * trips.length)];
    if (!path || path.length < 3 || path.some((k) => !town.isRoadAt(k))) return null;
    if (Math.random() < 0.5) path = [...path].reverse();
    const [key, variants, pace] = KINDS[Math.floor(Math.random() * KINDS.length)];
    const p: Passer = { key, variant: Math.floor(Math.random() * variants), pace: pace * (0.9 + Math.random() * 0.25), path, i: anywhere ? Math.floor(Math.random() * (path.length - 1)) : 0, t: 0, run: 0, facing: 0 };
    this.face(p, town.world.size);
    return p;
  }

  private face(p: Passer, n: number): void {
    const d = p.path[p.i + 1] - p.path[p.i];
    // Down-right and up-right are to the right on screen.
    p.facing = d === 1 || d === -n ? 1 : 0;
  }

  /** Place in tiles, and height in pixels. */
  at(p: Passer, town: Town): [x: number, y: number, lift: number] {
    const n = town.world.size;
    const [a, b] = [p.path[p.i], p.path[p.i + 1]];
    const [ax, ay, bx, by] = [a % n, Math.floor(a / n), b % n, Math.floor(b / n)];
    const { level } = town.world;
    const lift = (level[a] + (level[b] - level[a]) * p.t) * LEVEL_H;
    return [ax + (bx - ax) * p.t + 0.5 - (by - ay) * LANE, ay + (by - ay) * p.t + 0.5 + (bx - ax) * LANE, Math.round(lift)];
  }

  clear(): void {
    this.all.length = 0;
  }
}
