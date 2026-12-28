import { LEVEL_H } from "../art/iso";
import { defOf, type SpriteKey } from "../art/registry";
import { tilesUnder } from "../world/edit";
import { isWay, type World } from "../world/types";
import type { Extra, Scene } from "./parade";

/** Planes that take off from the airfields of the island and land there. They fly along the runway, straight over the town. */

interface Field { x: number; y: number; z: number; sort: number; w: string; facing: 0 | 1; /** Road tile at the airfield, or -1. */ door: number }
interface Plane { who: Extra; field: Field; home: boolean; gone: number; /** Where it lands on this island, and the corners of its way there. */ to?: { field: Field; way: [number, number][]; long: number } }

const FIELD = /^air\.([1-4])\.(strip|hangar|airport|heliport|skyport)$/;
const SORT: Record<string, number> = { strip: 0, hangar: 1, airport: 2, heliport: 3, skyport: 3 };
/** Tiles a second in the air. */
const PACE = [3.2, 4.4, 6.4, 3.4];
const TOP = [95, 125, 165, 110];
/** Tiles on the ground before it lifts off. */
const RUN = [2, 3, 3, 0];
const CLIMB = 13;
const MOST = 7;
const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export class Flyers {
  private fields: Field[] = [];
  private planes: Plane[] = [];
  private next = 2;
  private size = 0;

  /** `landed` lets people get out at the road of an airfield. */
  constructor(private all: Extra[], private landed: (k: number, s: Scene) => void = () => {}) {}

  clear(): void {
    this.fields = [];
    this.planes = [];
    this.next = 2;
  }
  learn(world: World): void {
    this.size = world.size;
    this.fields = [];
    for (const o of world.objects) {
      const m = FIELD.exec(o.key);
      if (!m) continue;
      const under = tilesUnder(world, o);
      if (!under.length) continue;
      const n = world.size;
      const [xs, ys] = [under.map((k) => k % n), under.map((k) => Math.floor(k / n))];
      const facing = (o.facing % 2) as 0 | 1;
      // The runway lies at the front of an airfield.
      const [x1, y1] = [Math.max(...xs) + 1, Math.max(...ys) + 1];
      const sort = SORT[m[2]];
      const mid: [number, number] = [(Math.min(...xs) + x1) / 2, (Math.min(...ys) + y1) / 2];
      const [x, y] = sort === 3 ? mid : facing ? [x1 - 1, mid[1]] : [mid[0], y1 - 1];
      this.fields.push({ x, y, z: world.level[under[0]] * LEVEL_H + (m[2] === "skyport" ? 92 : 1), sort, w: m[1], facing, door: under.flatMap((k) => [k + n, k + 1, k - 1, k - n]).find((k) => isWay(world.mat[k])) ?? -1 });
    }
  }
  /** Height over the field, `far` tiles after the start or before the landing. */
  private height(sort: number, far: number): number {
    const t = Math.min(1, Math.max(0, far - RUN[sort]) / CLIMB);
    return TOP[sort] * t * t * (3 - 2 * t);
  }
  /** The way from one airfield to another: straight off the runway, over, and straight onto the other. Planes only show their noses, so not every pair has one. */
  private between(a: Field, b: Field): Plane["to"] {
    if (a === b || a.sort === 3 || b.sort === 3 || b.x < a.x + 6 || b.y < a.y + 6) return undefined;
    const half: [number, number] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    const way: [number, number][] = [[a.x, a.y], ...(a.facing !== b.facing ? [(a.facing ? [a.x, b.y] : [b.x, a.y]) as [number, number]] : a.facing ? ([[a.x, half[1]], [b.x, half[1]]] as [number, number][]) : ([[half[0], a.y], [half[0], b.y]] as [number, number][])), [b.x, b.y]];
    return { field: b, way, long: Math.abs(b.x - a.x) + Math.abs(b.y - a.y) };
  }
  step(dt: number, s: Scene): void {
    if (!dt) return;
    this.next -= dt;
    if (this.fields.length && this.next <= 0 && s.amount && this.planes.length < Math.min(MOST, 1 + this.fields.length)) {
      let f = any(this.fields);
      let to: Plane["to"];
      for (let q = 0; q < 6 && !to && this.fields.length > 1; q++) if ((to = this.between(f, any(this.fields)))) break; else f = any(this.fields);
      const home = !to && Math.random() < 0.5;
      const key = `people.plane${f.w}${f.sort}` as SpriteKey;
      const far = home ? -Math.min(this.size, 46) : 0;
      const who: Extra = { t: 0, i: 0, run: 0, yard: false, path: [], key, variant: Math.floor(Math.random() * defOf(key).variants), pace: 0, gait: "air", facing: f.facing, spot: [f.x + (f.facing ? 0 : far), f.y + (f.facing ? far : 0), f.z + this.height(f.sort, Math.abs(far))], air: true, life: 999, drift: [0, 0, 0] };
      this.planes.push({ who, field: f, home, gone: far, to });
      this.all.push(who);
      this.next = 3 + Math.random() * 5;
    }
    for (const p of [...this.planes]) {
      const { field: f, who } = p;
      const near = Math.abs(p.gone);
      // Slow on the ground, fast in the air.
      const left = p.to ? p.to.long - p.gone : Infinity;
      p.gone += dt * PACE[f.sort] * Math.min(1, 0.25 + Math.min(near, left) / 5);
      if (!this.all.includes(who) || (p.home && p.gone > -0.1) || (p.to ? left < 0.1 : p.gone > this.size)) {
        const at = p.to?.field ?? (p.home ? f : null);
        if (at && at.door >= 0 && s.near(at.door)) this.landed(at.door, s);
        this.planes.splice(this.planes.indexOf(p), 1);
        who.life = 0;
        continue;
      }
      if (p.to) {
        let far = p.gone;
        const { way, long, field } = p.to;
        for (let i = 1; i < way.length; i++) {
          const [[ax, ay], [bx, by]] = [way[i - 1], way[i]];
          const part = Math.abs(bx - ax) + Math.abs(by - ay);
          if (far > part && i < way.length - 1) {
            far -= part;
            continue;
          }
          const u = Math.min(1, far / part);
          who.facing = bx !== ax ? 0 : 1;
          who.spot = [ax + (bx - ax) * u, ay + (by - ay) * u, f.z + (field.z - f.z) * (p.gone / long) + Math.min(this.height(f.sort, p.gone), this.height(f.sort, long - p.gone))];
          break;
        }
        continue;
      }
      who.spot = [f.x + (f.facing ? 0 : p.gone), f.y + (f.facing ? p.gone : 0), f.z + this.height(f.sort, Math.abs(p.gone))];
    }
  }
  /** Tests ask for it. */
  get report() {
    return { fields: this.fields.length, planes: this.planes.map((p) => ({ key: p.who.key, at: p.who.spot })) };
  }
}
