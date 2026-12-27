import { LEVEL_H } from "../art/iso";
import { defOf, type SpriteKey } from "../art/registry";
import { tilesUnder } from "../world/edit";
import { FERRY } from "../world/shores";
import { isWet, type World } from "../world/types";
import type { Extra, Scene } from "./parade";
import { along } from "./way";

/** Boats that sail from quay to quay, out to the fish and back, and shoals of fish that wait for a net. The same on every island. */

type Trade = "ferry" | "fish" | "cargo" | "fun";
interface Port { at: number; trade: Trade; body: number }
interface Boat { who: Extra; trade: Trade; port: Port | null; rest: number; out: boolean; /** Seconds that it has waited for another one. */ held: number }

const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const blank = { t: 0, i: 0, run: 0, yard: false, facing: 0 };
const PORTS: [RegExp, Trade][] = [
  [FERRY, "ferry"], [/^building\.landing$/, "ferry"],
  [/^fishing\.\d\.(pier|deck|boathouse|boat|market)$|^building\.(fishery|jetty)$|^tide\.\d\.(nets|oysters|divers)$/, "fish"],
  [/^building\.harbor$|^tide\.\d\.(trader|shipyard|market)$|^fishing\.\d\.crane$/, "cargo"],
  [/^tide\.\d\.(marina|liner|yakata|teahouse|paddle)$/, "fun"],
];
/** Boats for each port of a kind. */
const EACH: Record<Trade, number> = { ferry: 0.7, fish: 0.8, cargo: 0.7, fun: 0.6 };
const MOST = 16;
/** Tiles a second. */
const PACE: Record<string, number> = { skiff: 1.1, lantern: 0.8, junk: 0.95, ferry: 1.5, cargo: 0.9, yacht: 1.9 };
/** Half the length of a boat, in tiles. */
const HALF: Record<string, number> = { skiff: 0.8, lantern: 1.1, junk: 1.5, ferry: 1.3, cargo: 1.75, yacht: 0.9 };
const TURN = 7;
const SHOALS = 3;

export class Sailors {
  private boats: Boat[] = [];
  private ports: Port[] = [];
  /** Water with room for a boat: which lake or sea it belongs to, from 1. */
  private body = new Int32Array(0);
  private tiles: number[][] = [[]];
  private cost = new Int32Array(0);
  private from = new Int32Array(0);
  private next = 6;
  private world!: World;

  constructor(private all: Extra[]) {}

  clear(): void {
    this.boats = [];
    this.ports = [];
    this.tiles = [[]];
    this.next = 6;
  }

  /** Reads the water after the island changed. `full` marks tiles where something stands. */
  learn(world: World, full: Uint8Array): void {
    this.world = world;
    const n = world.size;
    const wet = (k: number) => isWet(world.mat[k]) && !full[k];
    const open = new Uint8Array(n * n);
    for (let y = 5; y < n - 5; y++)
      for (let x = 5; x < n - 5; x++) {
        const k = y * n + x;
        open[k] = +(wet(k) && wet(k + 1) && wet(k - 1) && wet(k + n) && wet(k - n) && wet(k + n + 1) && wet(k - n - 1) && wet(k + n - 1) && wet(k - n + 1));
      }
    this.body = new Int32Array(n * n);
    if (this.cost.length !== n * n * 2) {
      this.cost = new Int32Array(n * n * 2);
      this.from = new Int32Array(n * n * 2);
    }
    this.tiles = [[]];
    for (let k = 0; k < open.length; k++) {
      if (!open[k] || this.body[k]) continue;
      const id = this.tiles.length;
      const list = [k];
      this.body[k] = id;
      for (const m of list) for (const d of [1, -1, n, -n]) if (open[m + d] && !this.body[m + d] && world.level[m + d] === world.level[m]) {
        this.body[m + d] = id;
        list.push(m + d);
      }
      this.tiles.push(list);
    }
    this.ports = [];
    for (const o of world.objects) {
      const trade = PORTS.find(([test]) => test.test(o.key))?.[1];
      if (!trade) continue;
      const at = this.berth(tilesUnder(world, o));
      if (at >= 0 && this.tiles[this.body[at]].length > 6) this.ports.push({ at, trade, body: this.body[at] });
    }
    // A boat whose way is built over goes home.
    for (const b of [...this.boats]) if (!b.who.path.every((k) => this.body[k]) || (b.port && !this.ports.some((p) => p.at === b.port!.at))) this.drop(b);
    for (let q = this.all.length - 1; q >= 0; q--) if (this.all[q].net !== undefined && !wet(this.all[q].net!)) this.all.splice(q, 1);
  }

  /** The open water closest to a thing. */
  private berth(under: number[]): number {
    const n = this.world.size;
    for (let r = 0; r < 6; r++) {
      for (const k of under) for (const [a, b] of [[r, 0], [0, r], [-r, 0], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) if (this.body[k + b * n + a]) return k + b * n + a;
    }
    return -1;
  }

  private drop(b: Boat): void {
    this.boats.splice(this.boats.indexOf(b), 1);
    const i = this.all.indexOf(b.who);
    if (i >= 0) this.all.splice(i, 1);
  }

  /** A way over the water with few turns. */
  private route(a: number, b: number): number[] | null {
    if (a === b || !this.body[a] || this.body[a] !== this.body[b]) return null;
    const n = this.world.size;
    const { cost, from } = this;
    cost.fill(0);
    // A tile is known by the way in which it is crossed: 0 along x, 1 along y.
    const rings: number[][] = [[a * 2, a * 2 + 1]];
    cost[a * 2] = cost[a * 2 + 1] = 1;
    from[a * 2] = from[a * 2 + 1] = -1;
    let seen = 0;
    for (let c = 0; c < rings.length && seen < 60000; c++)
      for (const s of rings[c] ?? []) {
        if (cost[s] !== c + 1) continue;
        seen++;
        const k = s >> 1;
        if (k === b) {
          const path: number[] = [];
          for (let q = s; q >= 0; q = from[q]) if (path[path.length - 1] !== q >> 1) path.push(q >> 1);
          return path.length > 3 ? path.reverse() : null;
        }
        const add = (to: number, price: number) => {
          if (cost[to] && cost[to] <= price + 1) return;
          cost[to] = price + 1;
          from[to] = s;
          (rings[price] ??= []).push(to);
        };
        for (const d of s & 1 ? [n, -n] : [1, -1]) if (this.body[k + d]) add((k + d) * 2 + (s & 1), c + 1);
        add(s ^ 1, c + TURN);
      }
    return null;
  }

  private far = (a: number, b: number) => Math.abs((a % this.world.size) - (b % this.world.size)) + Math.abs(Math.floor(a / this.world.size) - Math.floor(b / this.world.size));

  /** Where a boat goes next. */
  private goal(b: Boat, at: number): number {
    const body = this.body[at];
    if (b.trade === "ferry") {
      const others = this.ports.filter((p) => p.trade === "ferry" && p.body === body && this.far(p.at, at) > 3);
      if (others.length) return any(others).at;
    }
    if (b.port && b.out) return b.port.at;
    // Cargo comes from far away, everybody else stays in sight of the town.
    let [best, most] = [-1, -Infinity];
    for (let q = 0; q < 12; q++) {
      const k = any(this.tiles[body]);
      const d = this.far(k, at);
      const good = b.trade === "cargo" ? d : -Math.abs(d - 14 - Math.random() * 10);
      if (good > most && d > 3) [best, most] = [k, good];
    }
    return best;
  }

  private send(b: Boat): boolean {
    const at = b.who.path[b.who.path.length - 1];
    const to = this.goal(b, at);
    const path = to >= 0 ? this.route(at, to) : null;
    if (!path) return false;
    b.out = !(b.port && to === b.port.at);
    Object.assign(b.who, { path, i: 0, t: 0 });
    return true;
  }

  /** Whether another boat crosses close to the bow. The one that comes from the right goes first, as at sea. */
  private blocked(b: Boat): boolean {
    const { who: p } = b;
    const n = this.world.size;
    const [k, m] = [p.path[p.i], p.path[Math.min(p.i + 1, p.path.length - 1)]];
    const [dx, dy] = [(m % n) - (k % n), Math.floor(m / n) - Math.floor(k / n)];
    const mine = HALF[p.key.slice(12)] ?? 1;
    return this.boats.some((q) => {
      if (q === b) return false;
      const [x, y] = [q.who.spot[0] - p.spot[0], q.who.spot[1] - p.spot[1]];
      const ahead = x * dx + y * dy;
      const aside = Math.abs(x * dy - y * dx);
      const other = HALF[q.who.key.slice(12)] ?? 1;
      const along = q.who.facing === p.facing;
      if (ahead <= 0 || ahead > mine + (along ? other : 0.5) + 1 || aside > (along ? 0.9 : other + 0.6)) return false;
      // Both wait for each other: the first of them goes.
      return q.held === 0 || this.boats.indexOf(q) < this.boats.indexOf(b);
    });
  }

  private launch(s: Scene): void {
    const have = (p: Port) => this.boats.reduce((c, b) => c + (b.port === p || b.port?.at === p.at ? 1 : 0), 0);
    const free = this.ports.filter((p) => !have(p));
    let port: Port | null = free.length ? any(free) : null;
    let from = port?.at ?? -1;
    if (!port) {
      // A few sails pass by even where nobody has built a quay.
      const sea = this.tiles.reduce((a, b) => (b.length > a.length ? b : a));
      if (sea.length < 150) return;
      from = any(sea);
    }
    const trade: Trade = port?.trade ?? (Math.random() < 0.6 ? "fish" : "cargo");
    const modern = s.realm === 1 && s.age >= 2;
    const kind = trade === "fish" ? "skiff" : trade === "cargo" ? (modern ? "cargo" : "junk") : trade === "ferry" ? (s.realm === 1 && s.age < 1 ? "lantern" : "ferry") : modern && Math.random() < 0.7 ? "yacht" : "lantern";
    const key = `people.boat${s.realm}${kind}` as SpriteKey;
    const who: Extra = { ...blank, key, gait: "sail", variant: Math.floor(Math.random() * defOf(key).variants), pace: PACE[kind], path: [from], spot: [0, 0, 0] };
    const boat: Boat = { who, trade, port, rest: 0, out: false, held: 0 };
    if (!this.send(boat)) return;
    this.boats.push(boat);
    this.all.push(who);
    this.place(boat);
  }

  private place(b: Boat): void {
    const { who: p } = b;
    const n = this.world.size;
    const last = p.i >= p.path.length - 1;
    const [a, to] = last ? [p.path[p.path.length - 2] ?? p.path[0], p.path[p.path.length - 1]] : [p.path[p.i], p.path[p.i + 1]];
    const [x, y] = a === to ? [(a % n) + 0.5, Math.floor(a / n) + 0.5] : along(n, last ? null : p.path[p.i - 1] ?? null, a, to, last ? null : p.path[p.i + 2] ?? null, last ? 1 : p.t, 0);
    if (a !== to) p.facing = Math.abs(to - a) === 1 ? 0 : 1;
    p.spot = [x, y, this.world.level[a] * LEVEL_H];
    const half = HALF[p.key.slice(12)] ?? 1;
    const [hx, hy] = p.facing ? [0.4, half] : [half, 0.4];
    p.box = { x0: x - hx, y0: y - hy, x1: x + hx, y1: y + hy };
    p.frame = Math.floor(p.run * 1.6) % 2;
  }

  step(dt: number, s: Scene): void {
    if (!this.world || !dt) return;
    const count: Record<Trade, number> = { ferry: 0, fish: 0, cargo: 0, fun: 0 };
    for (const p of this.ports) count[p.trade]++;
    const quays = (Object.keys(count) as Trade[]).reduce((c, k) => c + Math.ceil(count[k] * EACH[k]), 0);
    const want = s.amount ? Math.min(MOST, quays + 2) : 0;
    if (this.boats.length > want) this.drop(this.boats[this.boats.length - 1]);
    else if (this.boats.length < want && Math.random() < dt * 0.8) this.launch(s);
    for (const b of [...this.boats]) {
      const p = b.who;
      p.run += dt;
      if (p.i >= p.path.length - 1) {
        b.rest -= dt;
        if (b.rest <= 0 && !this.send(b)) {
          this.drop(b);
          continue;
        }
      } else {
        if (this.blocked(b) && b.held < 6) {
          b.held += dt;
          this.place(b);
          continue;
        }
        // Whoever waited for too long goes on until the way is clear again.
        if (b.held) b.held = b.held >= 6 ? Math.min(14, b.held + dt) % 14 : 0;
        // They start and land gently.
        const left = p.path.length - 1 - p.i - p.t;
        const gone = p.i + p.t;
        p.t += dt * p.pace * Math.min(1, 0.25 + Math.min(left, gone) * 0.5);
        while (p.t >= 1 && p.i < p.path.length - 1) {
          p.t -= 1;
          p.i++;
        }
        if (p.i >= p.path.length - 1) b.rest = b.trade === "ferry" ? 3 : b.out ? (b.trade === "fish" ? 7 : 3) : 5;
      }
      this.place(b);
    }
    this.shoals(dt, s);
  }

  /** Fish gather here and there for a while. */
  private shoals(dt: number, s: Scene): void {
    let c = 0;
    for (let q = this.all.length - 1; q >= 0; q--) {
      const p = this.all[q];
      if (p.net === undefined) continue;
      c++;
      if ((p.life = (p.life ?? 0) - dt) <= 0) this.all.splice(q, 1);
    }
    this.next -= dt;
    if (this.next > 0 || c >= SHOALS || !s.amount) return;
    this.next = 9 + Math.random() * 12;
    const seas = this.tiles.filter((l) => l.length > 3);
    if (!seas.length) return;
    // Rather where the player looks, and in a small lake as often as in the sea.
    let k = -1;
    for (let q = 0; q < 60 && !(k >= 0 && s.near(k)); q++) k = any(any(seas));
    if (this.all.some((p) => p.net !== undefined && this.far(p.net, k) < 8)) return;
    const n = this.world.size;
    this.all.push({ ...blank, key: "fx.shoal", variant: Math.floor(Math.random() * 4), pace: 0, gait: "shoal", path: [], net: k, life: 40 + Math.random() * 20, spot: [(k % n) + 0.5, Math.floor(k / n) + 0.5, this.world.level[k] * LEVEL_H] });
  }

  /** Takes a shoal out of the water. */
  haul(at: number): boolean {
    const i = this.all.findIndex((p) => p.net === at);
    if (i < 0) return false;
    this.all.splice(i, 1);
    return true;
  }
  /** Tile of a shoal, or -1. */
  get leaping(): number {
    return this.all.find((p) => p.net !== undefined)?.net ?? -1;
  }
  /** Tests ask for the state of the fleet. */
  get report() {
    return { ports: this.ports.length, boats: this.boats.map((b) => ({ key: b.who.key, trade: b.trade, at: b.who.spot })), seas: this.tiles.slice(1).map((l) => l.length) };
  }
}
