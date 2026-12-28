import type { SpriteKey } from "../art/registry";
import { isPlant } from "../art/catalog";
import { canPlace, snap, tilesUnder } from "./edit";
import { isOver, isSpan, isTube, LOW_TRACK, rowOf, trackLook, tracksOf, tubesOf } from "./rails";
import { isWay, isWet, type Placed, type World } from "./types";

/** Whole lines in one go: the player says where they stop, and the way in between is found here. */

export type LineKind = "train" | "fast" | "ground" | "bus" | "plane";
export interface Line { kind: LineKind; realm: number }
const LINE = /^line\.([1-4])\.(train|fast|ground|bus|plane)$/;
export const lineOf = (id: string | null | undefined): Line | null => {
  const m = LINE.exec(id ?? "");
  return m ? { realm: Number(m[1]), kind: m[2] as LineKind } : null;
};
/** What stands at each stop, and what lies in between. */
export const stopOf = ({ kind, realm }: Line) => `${{ train: "transit", fast: "transit", ground: "transit", bus: "transit", plane: "air" }[kind]}.${realm}.${{ train: "station", fast: "station", ground: "halt", bus: "shelter", plane: "strip" }[kind]}` as SpriteKey;
export const trackOf = ({ kind, realm }: Line) => (kind === "bus" || kind === "plane" ? null : (`rail.${realm}${kind === "train" ? "" : `.${kind}`}` as SpriteKey));

type Spot = Omit<Placed, "id">;
export interface Laid {
  add: Spot[];
  /** Plants that make room. */
  clears: Placed[];
  /** Tiles that become road, for buses. */
  roads: number[];
  /** Every tile that the line takes. */
  tiles: number[];
  why: string | null;
}

/** Tiles that a stop may lie away from where the player pointed. */
const SEEK = 5;
const MARGIN = 2;
const WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
const TURN = [0, 0.7, 3, 99, 99];
const FAR = 1e9;

/** The nodes with the least cost first. */
class Heap {
  private at: number[] = [];
  private cost: number[] = [];
  get size() {
    return this.at.length;
  }
  push(k: number, c: number): void {
    const { at, cost } = this;
    let i = at.length;
    at.push(k), cost.push(c);
    while (i) {
      const up = (i - 1) >> 1;
      if (cost[up] <= c) break;
      [at[i], cost[i]] = [at[up], cost[up]];
      i = up;
    }
    [at[i], cost[i]] = [k, c];
  }
  pop(): number {
    const { at, cost } = this;
    const first = at[0];
    const [k, c] = [at.pop()!, cost.pop()!];
    const n = at.length;
    if (!n) return first;
    let i = 0;
    for (;;) {
      let j = 2 * i + 1;
      if (j >= n) break;
      if (j + 1 < n && cost[j + 1] < cost[j]) j++;
      if (cost[j] >= c) break;
      [at[i], cost[i]] = [at[j], cost[j]];
      i = j;
    }
    [at[i], cost[i]] = [k, c];
    return first;
  }
}

/** Where a way begins or ends: the tile outside, and the direction that leads away from the stop. */
interface End { k: number; dir: number; more: number }

/**
 * The cheapest way between two stops. It likes to run straight, and cuts corners on a slant where `slant` allows it.
 * `price` tells what a tile costs, or nothing where the way cannot pass.
 */
function find(world: World, from: End[], to: End[], price: (k: number) => number | null, slant: boolean): number[] | null {
  const n = world.size;
  const { level } = world;
  const costs = new Float32Array(n * n * 8).fill(FAR);
  const before = new Int32Array(n * n * 8).fill(-1);
  const heap = new Heap();
  const goals = new Map(to.map((e) => [e.k, e]));
  const [gx, gy] = [to[0].k % n, Math.floor(to[0].k / n)];
  const guess = (k: number) => { const [a, b] = [Math.abs((k % n) - gx), Math.abs(Math.floor(k / n) - gy)]; return slant ? Math.max(a, b) + Math.min(a, b) * 0.5 : a + b; };
  for (const e of from) {
    const c = price(e.k);
    if (c === null) continue;
    costs[e.k * 8 + e.dir] = c + e.more;
    heap.push(e.k * 8 + e.dir, c + e.more + guess(e.k));
  }
  let best = FAR;
  let last = -1;
  const done = new Uint8Array(n * n * 8);
  while (heap.size) {
    const s = heap.pop();
    if (done[s]) continue;
    done[s] = 1;
    const [k, dir, c] = [s >> 3, s & 7, costs[s]];
    if (c + guess(k) * 0.4 > best) continue;
    const goal = goals.get(k);
    if (goal) {
      const bend = Math.abs(((goal.dir + 4) & 7) - dir);
      const all = c + goal.more + (slant ? TURN[Math.min(bend, 8 - bend)] : 0);
      if (all < best) [best, last] = [all, s];
      continue;
    }
    const [x, y] = [k % n, Math.floor(k / n)];
    for (let d = 0; d < 8; d += slant ? 1 : 2) {
      const bend = Math.abs(d - dir);
      const turn = TURN[Math.min(bend, 8 - bend)] * (slant ? 1 : 0.2);
      if (turn > 9) continue;
      const [dx, dy] = WAYS[d];
      const [i, j] = [x + dx, y + dy];
      if (i < MARGIN || j < MARGIN || i >= n - MARGIN || j >= n - MARGIN) continue;
      const m = j * n + i;
      let p = price(m);
      if (p === null || Math.abs(level[m] - level[k]) > 1) continue;
      if (d & 1) {
        // A slanted step passes the tile beside it, and needs flat ground.
        const side = price(y * n + i);
        if (side === null || level[m] !== level[k] || level[y * n + i] !== level[k]) continue;
        p = (p + side) * 0.75;
      } else if (level[m] !== level[k]) p += 1;
      const next = m * 8 + d;
      if (c + p + turn >= costs[next]) continue;
      costs[next] = c + p + turn;
      before[next] = s;
      heap.push(next, costs[next] + guess(m));
    }
  }
  if (last < 0) return null;
  const path: number[] = [];
  for (let s = last; s >= 0; s = before[s]) {
    const k = s >> 3;
    path.push(k);
    if (before[s] >= 0 && s & 1) path.push(Math.floor((before[s] >> 3) / n) * n + (k % n));
  }
  return path.reverse();
}

/** A stop on the island, new or old, and its place on the line. */
interface Stop { spot: Spot; under: number[]; ends: End[]; fresh: boolean }

/** Works out a whole line through these tiles. `isRoad` says which ground is a road. */
export function layLine(world: World, line: Line, points: number[], isRoad: (m: number) => boolean): Laid {
  const n = world.size;
  const [key, track] = [stopOf(line), trackOf(line)];
  const low = line.kind === "ground";
  const laid: Laid = { add: [], clears: [], roads: [], tiles: [], why: null };
  const fail = (why: string): Laid => ({ ...laid, why });
  /** 1 where something stands, 2 where a track of the same kind lies already. */
  const taken = new Uint8Array(n * n);
  const plants = new Map<number, Placed>();
  for (const o of world.objects) {
    if (isTube(o.key) || (isSpan(o.key) && low)) continue;
    if (isPlant(o.key)) {
      for (const k of tilesUnder(world, o)) plants.set(k, o);
      continue;
    }
    const same = track && /^rail\.\d(\.fast|\.ground)?$/.test(o.key) && LOW_TRACK.test(o.key) === low;
    for (const k of tilesUnder(world, o)) taken[k] = same ? 2 : isOver(o.key) || !taken[k] ? 1 : taken[k];
  }
  const xy = (k: number): [number, number] => [k % n, Math.floor(k / n)];
  const facing = (i: number) => {
    const [[ax, ay], [bx, by]] = [xy(points[Math.max(0, i - 1)]), xy(points[Math.min(points.length - 1, i + 1)])];
    return Math.abs(bx - ax) >= Math.abs(by - ay) ? 0 : 1;
  };
  /** Road tiles right beside a stop. */
  const roadsBy = (under: number[], all = false) => {
    const own = new Set(under);
    return [...new Set(under.flatMap((k) => [k + n, k + 1, k - 1, k - n]))].filter((k) => !own.has(k) && (all ? !taken[k] && !isWet(world.mat[k]) : isRoad(world.mat[k])));
  };
  const endsOf = (spot: Spot, under: number[]): End[] => {
    if (!track) return roadsBy(under).slice(0, 4).map((k) => ({ k, dir: 0, more: 0 }));
    const row = rowOf(world, spot as Placed);
    const along = row[1] - row[0] === 1;
    return [{ k: row[0] - (along ? 1 : n), dir: along ? 4 : 6, more: 0 }, { k: row[row.length - 1] + (along ? 1 : n), dir: along ? 0 : 2, more: 0 }];
  };
  const stops: Stop[] = [];
  for (const [i, k] of points.entries()) {
    const [x, y] = xy(k);
    const old = world.objects.find((o) => o.key === key && tilesUnder(world, o).includes(k));
    if (old) {
      const under = tilesUnder(world, old);
      stops.push({ spot: old, under, ends: endsOf(old, under), fresh: false });
      continue;
    }
    let found: Stop | null = null;
    let score = FAR;
    for (let r = 0; r <= SEEK && score > r * 1.0; r++)
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        for (const f of [facing(i), 1 - facing(i)]) {
          const spot: Spot = { key, variant: 0, facing: f, ...snap(key, f, x + a + 0.5, y + b + 0.5), mine: true };
          const under = tilesUnder(world, spot);
          let c = r + (f === facing(i) ? 0 : line.kind === "plane" ? 0.2 : 2.2);
          if (!under.length || c >= score || under.some((q) => taken[q] || isRoad(world.mat[q]))) continue;
          if (!canPlace(world, spot).ok) continue;
          const ends = endsOf(spot, under);
          if (line.kind === "bus" && !ends.length) c += 5;
          if (track && ends.some((e) => taken[e.k] === 1)) c += 2;
          if (c < score) [score, found] = [c, { spot, under, ends, fresh: true }];
        }
      }
    if (!found) return fail(line.kind === "plane" ? "No level room for this stop. Try a larger meadow" : "No room for this stop. Try a place beside it");
    if (line.kind === "bus" && !found.ends.length) found.ends = roadsBy(found.under, true).slice(0, 4).map((q) => ({ k: q, dir: 0, more: 0 }));
    for (const q of found.under) taken[q] = 1;
    stops.push(found);
  }
  const fresh = stops.filter((q) => q.fresh);
  laid.add.push(...fresh.map((q) => q.spot));
  laid.tiles.push(...stops.flatMap((q) => q.under));
  if (line.kind !== "plane") {
    const own = new Set<number>();
    const beside = new Set(track ? stops.flatMap((q) => q.under.flatMap((k) => [k + 1, k - 1, k + n, k - n])) : []);
    const price = (k: number): number | null => {
      const m = world.mat[k];
      if (track) {
        if (own.has(k) || taken[k] === 2) return 0.5;
        if (taken[k] || (low && isWet(m)) || m === undefined) return null;
        return 1 + (isWay(m) ? (low ? 1.2 : 0.3) : 0) + (beside.has(k) ? 1.5 : 0);
      }
      if (isRoad(m) || own.has(k)) return 1;
      return taken[k] || isWet(m) || isWay(m) ? null : 3.5;
    };
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1], stops[i]];
      const path = find(world, a.ends, b.ends, price, !!track);
      if (!path) return fail(low ? "No way through for rails on the ground. Try the elevated train" : "No way through between these stops");
      for (const k of path) own.add(k);
      // The next stretch leaves on the other side where it can.
      for (const e of b.ends) if (e.k === path[path.length - 1] && track) e.more += 6;
    }
    laid.tiles.push(...own);
    for (const k of own) {
      if (track) {
        if (taken[k] !== 2) laid.add.push({ key: track, variant: 0, facing: 0, x: (k % n) + 0.5, y: Math.floor(k / n) + 0.5, mine: true });
      } else if (!isRoad(world.mat[k])) laid.roads.push(k);
    }
  }
  laid.clears = [...new Set(laid.tiles.flatMap((k) => plants.get(k) ?? []))];
  if (!laid.add.length && !laid.roads.length) return fail("This line is there already");
  return laid;
}

/** The same things as they will look once they are joined. */
export function joinedLook(world: World, add: Spot[]): Spot[] {
  if (!add.some((o) => o.key.startsWith("rail."))) return add;
  const then: World = { ...world, objects: [...world.objects, ...add.map((o, i) => ({ ...o, id: -1 - i }))] };
  const [tracks, tubes] = [tracksOf(then), tubesOf(then)];
  return add.map((o) => (o.key.startsWith("rail.") ? { ...o, variant: trackLook(then, tracks, tubes, o) } : o));
}
