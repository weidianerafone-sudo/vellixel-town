import type { SpriteKey } from "../art/registry";
import { LEVEL_H } from "../art/iso";
import type { Season } from "../art/palette";
import type { Age } from "../city/eras";
import type { Realm } from "../joy/goods";
import { Mat, type World } from "../world/types";
import type { Extra } from "./parade";

/** Farmers who stand in the paddies, and children who play beside the houses. The same on every island. */

interface Farmer { who: Extra; at: number; to: number; t: number; rest: number }
interface Game { kids: Extra[]; x: number; y: number; lift: number; left: number; turn: number; way: number }

const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const blank = { t: 0, i: 0, run: 0, yard: false, path: [] as number[], pace: 0, facing: 0 };
const CHILD: Record<Realm, SpriteKey> = { 1: "people.child", 2: "people.child", 3: "people.cloudchild", 4: "people.finchild" };
/** Tiles a second that a farmer wades. */
const WADE = 0.28;

export class Hands {
  private farmers: Farmer[] = [];
  private games: Game[] = [];
  private paddies: number[] = [];
  private open: (k: number) => boolean = () => false;

  constructor(private all: Extra[]) {}

  /** Reads the fields after the island changed. */
  learn(world: World, open: (k: number) => boolean): void {
    this.paddies = [];
    for (let k = 0; k < world.mat.length; k++) if (world.mat[k] === Mat.Paddy) this.paddies.push(k);
    this.open = open;
    for (const g of [...this.games]) if (!this.room(world, Math.floor(g.y) * world.size + Math.floor(g.x))) this.over(g);
  }

  clear(): void {
    this.farmers = [];
    this.games = [];
  }

  private drop(p: Extra): void {
    const i = this.all.indexOf(p);
    if (i >= 0) this.all.splice(i, 1);
  }
  private over(g: Game): void {
    g.kids.forEach((k) => this.drop(k));
    this.games.splice(this.games.indexOf(g), 1);
  }

  /** A square of three by three where nothing stands. */
  private room(world: World, k: number): boolean {
    const n = world.size;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!this.open(k + a + b * n) || world.level[k + a + b * n] !== world.level[k]) return false;
    return true;
  }

  step(dt: number, world: World, doors: number[], s: { realm: Realm; age: Age; hour: number; season: Season; amount: number; near: (k: number) => boolean }): void {
    this.field(dt, world, s);
    this.play(dt, world, doors, s);
  }

  private field(dt: number, world: World, s: Parameters<Hands["step"]>[3]): void {
    const n = world.size;
    const { mat, level } = world;
    // Nobody stands in the mud at night or in the snow.
    const day = s.hour > 5.5 && s.hour < 18.8 && s.season !== "winter";
    const want = day && s.amount ? Math.min(16, Math.ceil((this.paddies.length / 6) * s.amount)) : 0;
    if (this.farmers.length < want && Math.random() < 0.2) {
      let at = -1;
      for (let q = 0; q < 10 && at < 0; q++) {
        const k = any(this.paddies);
        if (s.near(k) && !this.farmers.some((f) => f.at === k || f.to === k)) at = k;
      }
      if (at >= 0) {
        // Green seedlings in spring and summer, and ripe rice in autumn.
        const who: Extra = { ...blank, key: "people.planter", gait: "field", variant: Math.floor(Math.random() * 2) + (s.season === "autumn" ? 2 : 0), facing: Math.floor(Math.random() * 2), spot: [(at % n) + 0.5, Math.floor(at / n) + 0.5, level[at] * LEVEL_H], run: Math.random() * 9 };
        this.all.push(who);
        this.farmers.push({ who, at, to: at, t: 0, rest: 2 + Math.random() * 6 });
      }
    }
    for (let q = this.farmers.length - 1; q >= 0; q--) {
      const f = this.farmers[q];
      if (mat[f.at] !== Mat.Paddy || mat[f.to] !== Mat.Paddy || (!want && Math.random() < 0.02) || (!s.near(f.at) && Math.random() < 0.02)) {
        this.drop(f.who);
        this.farmers.splice(q, 1);
        continue;
      }
      const { who } = f;
      who.run += dt;
      if (f.rest > 0) {
        f.rest -= dt;
        who.frame = Math.floor(who.run * 1.6) % 4;
        if (f.rest > 0) continue;
        const next = [1, -1, n, -n].map((d) => f.at + d).filter((k) => mat[k] === Mat.Paddy && level[k] === level[f.at] && !this.farmers.some((o) => o !== f && (o.at === k || o.to === k)));
        if (!next.length) {
          f.rest = 5;
          continue;
        }
        [f.to, f.t] = [any(next), 0];
        who.facing = f.to - f.at === 1 || f.to - f.at === -n ? 1 : 0;
      }
      f.t = Math.min(1, f.t + dt * WADE);
      who.frame = 4 + (Math.floor(who.run * 2.4) % 2);
      const mix = (a: number, b: number) => a + (b - a) * f.t + 0.5;
      who.spot = [mix(f.at % n, f.to % n), mix(Math.floor(f.at / n), Math.floor(f.to / n)), level[f.at] * LEVEL_H];
      if (f.t >= 1) [f.at, f.rest] = [f.to, 4 + Math.random() * 8];
    }
  }

  private play(dt: number, world: World, doors: number[], s: Parameters<Hands["step"]>[3]): void {
    const n = world.size;
    const day = s.hour > 7 && s.hour < 18.2;
    const want = day && s.amount ? Math.min(4, Math.ceil(doors.length / 26)) : 0;
    if (this.games.length < want && Math.random() < 0.06) {
      for (let q = 0; q < 12; q++) {
        const door = any(doors);
        const k = door + Math.floor(Math.random() * 7 - 3) + n * Math.floor(Math.random() * 7 - 3);
        if (!s.near(k) || !this.room(world, k) || this.games.some((g) => Math.hypot(g.x - (k % n), g.y - Math.floor(k / n)) < 5)) continue;
        const [x, y, lift] = [(k % n) + 0.5, Math.floor(k / n) + 0.5, world.level[k] * LEVEL_H];
        // The ball of thread belongs to old Japan and to the magic world. Later and elsewhere they play catch.
        const ball = s.realm < 3 && s.age < 2;
        const runner = s.realm === 1 && s.age > 1 ? "people.pupil" : CHILD[s.realm];
        const kid = (key: SpriteKey, variant: number): Extra => ({ ...blank, key, gait: "play", variant, spot: [x, y, lift] });
        const kids = [...(ball ? [kid("people.temari", Math.floor(Math.random() * 4))] : []), kid(runner, 0), kid(runner, 1), ...(ball ? [] : [kid(runner, 0)])];
        this.all.push(...kids);
        this.games.push({ kids, x, y, lift, left: 40 + Math.random() * 50, turn: Math.random() * 6, way: Math.random() < 0.5 ? 1 : -1 });
        break;
      }
    }
    for (let q = this.games.length - 1; q >= 0; q--) {
      const g = this.games[q];
      g.left -= dt;
      if (g.left < 0 || (!want && Math.random() < 0.02)) {
        this.over(g);
        continue;
      }
      g.turn += dt * 1.15 * g.way;
      if (Math.random() < dt * 0.09) g.way = -g.way;
      const ball = g.kids[0].key === "people.temari";
      g.kids.forEach((p, i) => {
        p.run += dt * (ball && !i ? 1 : 18);
        if (ball && !i) {
          p.frame = Math.floor(p.run * 6) % 4;
          return;
        }
        // They chase each other around, one close behind the other.
        const a = g.turn + i * 1.25;
        const [dx, dy] = [-Math.sin(a) * g.way, Math.cos(a) * g.way];
        p.spot = [g.x + Math.cos(a) * 1.05, g.y + Math.sin(a) * 1.05, g.lift];
        p.facing = dx - dy > 0 ? 1 : 0;
      });
    }
  }
}
