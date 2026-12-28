import { footprintOf } from "../art/registry";
import { STEPS, stepBetween } from "../art/sprites/transit";
import { tilesUnder } from "./edit";
import { isOver, isSpan, isTube } from "./over";
import { isWay, type Placed, type World } from "./types";

export { isOver, isSpan, isTube };
/** Tracks on pillars, tracks that float over the houses, and tunnels. */

const TRACK = /^rail\.[1-4](\.span|\.fast)?$/;
/** Tunnels show only while somebody works on them. */
export const DIGS = /^rail\.[1-4]\.tube$|^transit\.[1-4]\.metro$/;
export const STATION = /^transit\.([1-4])\.station$/;
export const METRO = /^transit\.([1-4])\.metro$/;

/** Tiles under the track of a station, which runs along the back of its platform. */
export const rowOf = (world: World, o: Placed) => {
  const [w, d] = footprintOf(o.key, o.facing);
  return tilesUnder(world, o).filter((_, i) => (w > d ? i < w : i % w === 0));
};

/** All tiles that a track above the ground runs over, with its step: 0 on pillars, up to 3 high above the roofs. */
export function tracksOf(world: World): Map<number, number> {
  const n = world.size;
  const out = new Map<number, number>();
  const spans = new Set<number>();
  for (const o of world.objects) {
    if (TRACK.test(o.key)) for (const k of tilesUnder(world, o)) isSpan(o.key) ? spans.add(k) : out.set(k, 0);
    else if (STATION.test(o.key)) for (const k of rowOf(world, o)) out.set(k, 0);
  }
  // It climbs step by step from where it leaves the pillars.
  let edge = [...out.keys()];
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

/** Which design of the track joins its neighbours, and whether it stands on a pillar. */
export function trackLook(world: World, tracks: ReadonlyMap<number, number>, tubes: ReadonlySet<number>, o: { key: string; x: number; y: number }): number {
  const n = world.size;
  const [x, y] = [Math.floor(o.x), Math.floor(o.y)];
  const k = y * n + x;
  const ways = [-1, 1, -n, n];
  if (isTube(o.key)) return ways.reduce((m, d, i) => m + (tubes.has(k + d) ? 1 << i : 0), 0) || 3;
  const joins = (d: number) => tracks.has(k + d) && Math.abs(world.level[k + d] - world.level[k]) <= 1;
  if (isSpan(o.key)) {
    const step = tracks.get(k) || 3;
    const arms = ways.reduce((m, d, i) => m + (joins(d) ? 2 + Math.sign(tracks.get(k + d)! - step) : 0) * 4 ** i, 0);
    return 1 + (step - 1) * 256 + arms;
  }
  const mask = ways.reduce((m, d, i) => m + (joins(d) ? 1 << i : 0), 0);
  // Fewer pillars where people walk.
  return mask + ((x + y) % (isWay(world.mat[k]) ? 3 : 2) === 0 || !mask ? 16 : 0);
}

/** Height of the rails between the middles of two tiles, `u` of the way. */
export function railAt(tracks: ReadonlyMap<number, number>, a: number, b: number, u: number): number {
  const [p, q] = [tracks.get(a) ?? 0, tracks.get(b) ?? 0];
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
