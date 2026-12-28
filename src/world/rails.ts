import { footprintOf } from "../art/registry";
import { LOW, STEPS, stepBetween } from "../art/sprites/transit";
import { tilesUnder } from "./edit";
import { isOver, isSpan, isTube } from "./over";
import { isWay, type Placed, type World } from "./types";

export { isOver, isSpan, isTube };
/** Tracks on pillars, tracks that float over the houses, and tunnels. */

const TRACK = /^rail\.[1-4](\.span|\.fast|\.ground)?$/;
/** Rails that lie on the ground, and the stations beside them. */
export const LOW_TRACK = /^rail\.[1-4]\.ground$/;
const LOW_STOP = /^transit\.[1-4]\.halt$/;
/** Step of a track that lies on the ground. */
const GROUND = -1;
/** Tunnels show only while somebody works on them. */
export const DIGS = /^rail\.[1-4]\.tube$|^transit\.[1-4]\.metro$/;
export const STATION = /^transit\.([1-4])\.(?:station|halt)$/;
export const METRO = /^transit\.([1-4])\.metro$/;

/** Tiles under the track of a station, which runs along the back of its platform. */
export const rowOf = (world: World, o: Placed) => {
  const [w, d] = footprintOf(o.key, o.facing);
  return tilesUnder(world, o).filter((_, i) => (w > d ? i < w : i % w === 0));
};

/** All tiles that a railway runs over, with its step: -1 on the ground, 0 on pillars, up to 3 high above the roofs. */
export function tracksOf(world: World): Map<number, number> {
  const n = world.size;
  const out = new Map<number, number>();
  const spans = new Set<number>();
  for (const o of world.objects) {
    if (TRACK.test(o.key)) for (const k of tilesUnder(world, o)) isSpan(o.key) ? spans.add(k) : out.set(k, LOW_TRACK.test(o.key) ? GROUND : 0);
    else if (STATION.test(o.key)) for (const k of rowOf(world, o)) out.set(k, LOW_STOP.test(o.key) ? GROUND : 0);
  }
  // It climbs step by step from where it leaves the pillars.
  let edge = [...out].flatMap(([k, step]) => (step === GROUND ? [] : [k]));
  for (let step = 1; step <= 3; step++) {
    const next: number[] = [];
    for (const k of edge) for (const d of [1, -1, n, -n]) if (spans.has(k + d) && Math.abs(world.level[k + d] - world.level[k]) <= 1 && spans.delete(k + d)) out.set(k + d, step), next.push(k + d);
    edge = next;
  }
  for (const k of spans) out.set(k, 3);
  return out;
}
export function tubesOf(world: World): Set<number> {
  const out = new Set<number>();
  for (const o of world.objects) if (isTube(o.key)) for (const k of tilesUnder(world, o)) out.add(k);
  return out;
}

/** Whether two tiles of track beside each other are one line: both on the ground, or neither. */
export const meets = (world: World, tracks: ReadonlyMap<number, number>, a: number, b: number): boolean => {
  const [p, q] = [tracks.get(a), tracks.get(b)];
  return p !== undefined && q !== undefined && p < 0 === q < 0 && Math.abs(world.level[a] - world.level[b]) <= 1;
};

/** Pillars stand this many tiles apart. */
export const PILLARS = 10;
/** Whether a track with these neighbours stands on a pillar here: at its ends, where it forks, and now and then in between, but never in the middle of a road. */
function stands(world: World, x: number, y: number, mask: number): boolean {
  const arms = [1, 2, 4, 8].filter((q) => mask & q).length;
  const way = (i: number, j: number) => isWay(world.mat[j * world.size + i]);
  if (arms !== 2) return !arms || !way(x, y);
  // A slanted line passes two tiles for each step to the side.
  const lies = mask & 3 ? x : y;
  if (mask !== 3 && mask !== 12) return !!(mask & 2) && lies % (PILLARS - 2) === 0 && !way(x, y);
  // One that would stand on a road moves on to the next free tile.
  const past = lies % PILLARS;
  if (past > 3 || way(x, y)) return false;
  for (let i = 1; i <= past; i++) if (!(mask === 3 ? way(x - i, y) : way(x, y - i))) return false;
  return true;
}

/** Which design of the track joins its neighbours, and whether it stands on a pillar. */
export function trackLook(world: World, tracks: ReadonlyMap<number, number>, tubes: ReadonlySet<number>, o: { key: string; x: number; y: number }): number {
  const n = world.size;
  const [x, y] = [Math.floor(o.x), Math.floor(o.y)];
  const k = y * n + x;
  const ways = [-1, 1, -n, n];
  if (isTube(o.key)) return ways.reduce((m, d, i) => m + (tubes.has(k + d) ? 1 << i : 0), 0) || 3;
  const joins = (d: number) => meets(world, tracks, k, k + d);
  if (isSpan(o.key)) {
    const step = tracks.get(k) || 3;
    const arms = ways.reduce((m, d, i) => m + (joins(d) ? 2 + Math.sign(tracks.get(k + d)! - step) : 0) * 4 ** i, 0);
    return 1 + (step - 1) * 256 + arms;
  }
  const mask = ways.reduce((m, d, i) => m + (joins(d) ? 1 << i : 0), 0);
  return mask + ((LOW_TRACK.test(o.key) ? isWay(world.mat[k]) : stands(world, x, y, mask)) ? 16 : 0);
}

/** Height of the rails between the middles of two tiles, `u` of the way. */
export function railAt(tracks: ReadonlyMap<number, number>, a: number, b: number, u: number): number {
  const [p, q] = [tracks.get(a) ?? 0, tracks.get(b) ?? 0];
  if (p < 0 || q < 0) return LOW;
  const mid = stepBetween(p, q);
  return u < 0.5 ? STEPS[p] + (mid - STEPS[p]) * u * 2 : mid + (STEPS[q] - mid) * (u * 2 - 1);
}

/** Metro stations that a tunnel joins to another one, with a tile of the tunnel under each. */
export function linkedMetros(world: World): Map<number, number> {
  const n = world.size;
  const stops = world.objects.filter((o) => METRO.test(o.key));
  const out = new Map<number, number>();
  if (stops.length < 2) return out;
  const tubes = tubesOf(world);
  const line = new Map<number, number>();
  for (const from of tubes) {
    if (line.has(from)) continue;
    line.set(from, from);
    const queue = [from];
    for (const k of queue) for (const d of [1, -1, n, -n]) if (tubes.has(k + d) && !line.has(k + d)) line.set(k + d, from), queue.push(k + d);
  }
  const at = stops.map((o) => tilesUnder(world, o).find((k) => line.has(k)) ?? -1);
  stops.forEach((o, i) => {
    if (at[i] >= 0 && stops.some((_, j) => j !== i && at[j] >= 0 && line.get(at[j]) === line.get(at[i]))) out.set(o.id, at[i]);
  });
  return out;
}

/** What an eraser takes first where several things share a tile: the track above, then what stands there, and the tunnel last. */
export function peel(objects: Placed[]): Placed[] {
  const spans = objects.filter((o) => isSpan(o.key));
  if (spans.length) return spans;
  const rest = objects.filter((o) => !isTube(o.key));
  return rest.length ? rest : objects;
}
