import { isOver, isSpan, isTube } from "./over";
import { footingOf, isPlant, type GroundTool } from "../art/catalog";
import { footprintOf, type SpriteKey } from "../art/registry";
import type { Box } from "../engine/depth";
import { fromShore, isWalkway, shoreNeeds, touchesLand } from "./ashore";
import { PIER, pierNeeds } from "./pier";
import { standing, type Spot } from "./place";
import { isWet, Mat, MAX_LEVEL, type Placed, type World } from "./types";

/** Tiles this close to the edge of the map stay open sea. */
const MARGIN = 3;

/** index, material before, level before, material after, level after */
export type TileChange = [k: number, mat0: number, level0: number, mat1: number, level1: number];

/** One step of undo. Objects are never changed in place, only taken away and added. */
export interface Edit {
  tiles: TileChange[];
  add: Placed[];
  remove: Placed[];
}

export const invert = (e: Edit): Edit => ({ tiles: e.tiles.map(([k, a, b, c, d]) => [k, c, d, a, b]), add: e.remove, remove: e.add });

export const isEmpty = (e: Edit) => !e.tiles.length && !e.add.length && !e.remove.length;

/** Tiles that tufts of grass keep clear of. */
function claimTiles(size: number, o: Placed, fn: (k: number) => void): void {
  const [w, d] = footprintOf(o.key, o.facing);
  const large = w > 1 || d > 1;
  if (!large && isPlant(o.key)) return;
  const [x1, y1] = large ? [o.x, o.y] : [Math.floor(o.x), Math.floor(o.y)];
  const [x0, y0] = large ? [o.x - w - 1, o.y - d - 1] : [x1, y1];
  for (let j = Math.max(0, y0); j <= Math.min(size - 1, y1); j++) for (let i = Math.max(0, x0); i <= Math.min(size - 1, x1); i++) fn(j * size + i);
}

export function claimed(size: number, objects: Placed[]): Uint8Array {
  const taken = new Uint8Array(size * size);
  for (const o of objects) claimTiles(size, o, (k) => (taken[k] = 1));
  return taken;
}

export function applyEdit(world: World, e: Edit): void {
  for (const [k, , , mat, level] of e.tiles) {
    world.mat[k] = mat;
    world.level[k] = level;
  }
  if (e.remove.length) {
    const gone = new Set(e.remove.map((o) => o.id));
    world.objects = world.objects.filter((o) => !gone.has(o.id));
  }
  if (e.add.length) world.objects.push(...e.add);
  if (e.remove.length || e.add.length) world.taken = claimed(world.size, world.objects);
}

const overlap = (a: Box, b: Box) => a.x0 < b.x1 - 0.01 && b.x0 < a.x1 - 0.01 && a.y0 < b.y1 - 0.01 && b.y0 < a.y1 - 0.01;

/** Puts the pointer's tile under the middle of the footprint. */
export function snap(key: SpriteKey, facing: number, tx: number, ty: number): { x: number; y: number } {
  const [w, d] = footprintOf(key, facing);
  if (w === 1 && d === 1) return { x: Math.floor(tx) + 0.5, y: Math.floor(ty) + 0.5 };
  return { x: Math.round(tx + w / 2), y: Math.round(ty + d / 2) };
}

/** Tiles a footprint covers, as map indices. Empty when it leaves the map. */
export function tilesUnder(world: World, o: Spot): number[] {
  const [w, d] = footprintOf(o.key, o.facing);
  const large = w > 1 || d > 1;
  const [x0, y0] = large ? [o.x - w, o.y - d] : [Math.floor(o.x), Math.floor(o.y)];
  if (x0 < MARGIN || y0 < MARGIN || x0 + w > world.size - MARGIN || y0 + d > world.size - MARGIN) return [];
  const out: number[] = [];
  for (let j = y0; j < y0 + d; j++) for (let i = x0; i < x0 + w; i++) out.push(j * world.size + i);
  return out;
}

/** Two things whose middles lie further apart cannot touch, not even the largest zoos. */
const FAR = 15;
/** Things that reach higher than a floating track. */
const TALL = /castle|pagoda|tower|rocket|wheel|buddha|observatory|goldhall|palace|spire|monument|expo|rides\.\d\.(coaster|swings|ship|drop|circus|flume)/;
/** A floating track or a tunnel shares its tile with everything but its own kind. */
function runsHere(world: World, o: Spot, k: number, ignore?: number): Verdict {
  const span = isSpan(o.key);
  for (const q of world.objects) {
    if (q.id === ignore || Math.abs(q.x - o.x) > FAR || Math.abs(q.y - o.y) > FAR) continue;
    if (!(span ? /^rail\.\d(\.span|\.fast)?$|^transit\.\d\.station$/.test(q.key) || TALL.test(q.key) : isTube(q.key)) || !tilesUnder(world, q).includes(k)) continue;
    return { ok: false, why: TALL.test(q.key) ? "This building is too tall to cross" : "Something is already here" };
  }
  return { ok: true, clears: [] };
}

export type Verdict = { ok: true; clears: Placed[] } | { ok: false; why: string };

/** Whether something can stand here, and which plants have to make room. `ignore` is the object being moved. */
export function canPlace(world: World, o: Spot, ignore?: number): Verdict {
  const tiles = tilesUnder(world, o);
  if (!tiles.length) return { ok: false, why: "Too close to the edge" };
  if (isOver(o.key)) return runsHere(world, o, tiles[0], ignore);
  if (o.key === PIER) {
    const why = pierNeeds(world, o);
    if (why) return { ok: false, why };
  }
  const level = world.level[tiles[0]];
  if (tiles.some((k) => world.level[k] !== level)) return { ok: false, why: "Needs level ground" };
  const footing = footingOf(o.key);
  if (footing === "land" && tiles.some((k) => isWet(world.mat[k]))) return { ok: false, why: "Needs dry land" };
  if (footing === "water" && tiles.some((k) => !isWet(world.mat[k]))) return { ok: false, why: "Needs water" };
  const missing = shoreNeeds(world, o.key, tiles, () => new Set(world.objects.filter((q) => isWalkway(q.key) && q.id !== ignore && Math.abs(q.x - o.x) < FAR && Math.abs(q.y - o.y) < FAR).flatMap((q) => tilesUnder(world, q))));
  if (missing) return { ok: false, why: missing };
  if (footing === "track" && !world.objects.some((q) => (/^rail\.\d(\.span|\.fast|\.ground)?$/.test(q.key) || /^transit\.\d\.(station|halt)$/.test(q.key)) && tilesUnder(world, q).includes(tiles[0]))) return { ok: false, why: "Trains stand on tracks" };
  const { box } = standing(world, o);
  const clears: Placed[] = [];
  for (const q of world.objects) {
    if (isOver(q.key) && !(isSpan(q.key) && (/^rail\.\d(\.fast)?$/.test(o.key) || TALL.test(o.key)))) continue;
    if (q.id === ignore || Math.abs(q.x - o.x) > FAR || Math.abs(q.y - o.y) > FAR) continue;
    if (!overlap(box, standing(world, q).box) || (footing === "track" && !q.key.startsWith("people."))) continue;
    if (isPlant(q.key) && !isPlant(o.key)) clears.push(q);
    else return { ok: false, why: isSpan(q.key) && !o.key.startsWith("rail.") ? "Too tall for the track above" : "Something is already here" };
  }
  return { ok: true, clears };
}

/** Square brush of 1 to 5 tiles around a point. */
export function brushTiles(world: World, tx: number, ty: number, size: number): number[] {
  const i0 = Math.floor(tx - (size - 1) / 2);
  const j0 = Math.floor(ty - (size - 1) / 2);
  const out: number[] = [];
  for (let j = j0; j < j0 + size; j++)
    for (let i = i0; i < i0 + size; i++)
      if (i >= MARGIN && j >= MARGIN && i < world.size - MARGIN && j < world.size - MARGIN) out.push(j * world.size + i);
  return out;
}

/** The water under a platform: that of the first water next to it, sea or lake. */
export function waterUnder(world: World, k: number): Mat {
  const { mat, size: n } = world;
  if (world.level[k]) return Mat.Fresh;
  const seen = new Set([k]);
  for (const at of seen)
    for (const q of [at - 1, at + 1, at - n, at + n]) {
      if (isWet(mat[q])) return mat[q];
      if (mat[q] === Mat.Deck) seen.add(q);
    }
  return Mat.Water;
}

/** What a ground tool does to some tiles. `flat` is the level that Flatten spreads. */
export function shapeGround(world: World, tool: GroundTool, tiles: number[], flat: number): Edit {
  const n = world.size;
  const { mat, level } = world;
  const want = new Map<number, [mat: number, level: number]>();
  for (const k of tiles) {
    const [m, l] = [mat[k], level[k]];
    let to: [number, number] = [m, l];
    if ("mat" in tool && tool.mat === Mat.Deck) to = [isWet(m) ? Mat.Deck : m, l];
    else if (m === Mat.Deck && (tool.op === "water" || ("mat" in tool && tool.mat === Mat.Grass))) to = [waterUnder(world, k), l];
    else if (m === Mat.Deck && !("mat" in tool)) to = [m, l];
    else if (tool.op === "raise") to = isWet(m) && !l ? [Mat.Sand, 0] : [m, Math.min(MAX_LEVEL, l + 1)];
    else if (tool.op === "lower") to = l ? [m, l - 1] : [Mat.Fresh, 0];
    else if (tool.op === "flatten") to = [m, m === Mat.Water ? l : flat];
    else if (tool.op === "water") to = [isWet(m) ? m : Mat.Fresh, l];
    else if ("mat" in tool) to = [tool.mat, l];
    want.set(k, to);
  }
  // At sea level a pool that touches the sea becomes part of it.
  for (let pass = 0; pass < 5; pass++)
    for (const [k, to] of want) {
      if (to[0] !== Mat.Fresh || to[1] || mat[k] === Mat.Fresh) continue;
      if ([k - 1, k + 1, k - n, k + n].some((q) => (want.get(q)?.[0] ?? mat[q]) === Mat.Water)) to[0] = Mat.Water;
    }

  const changed = new Set<number>();
  for (const [k, [m, l]] of want) if (m !== mat[k] || l !== level[k]) changed.add(k);
  const remove: Placed[] = [];
  const next = (k: number): [mat: number, level: number] => (changed.has(k) ? want.get(k)! : [mat[k], level[k]]);
  for (const o of world.objects) {
    const under = tilesUnder(world, o);
    if (!under.some((k) => changed.has(k))) continue;
    const footing = footingOf(o.key);
    const l = next(under[0])[1];
    const fits = under.every((k) => next(k)[1] === l && (footing === "any" || footing === "track" || isWet(next(k)[0]) === (footing === "water")));
    // Plants give way to paving and paddies; everything else keeps its ground as it was.
    const buried = isPlant(o.key) && under.some((k) => changed.has(k) && next(k)[0] !== mat[k] && ![Mat.Grass, Mat.Moss, Mat.Sand].includes(next(k)[0]));
    if (fits && !buried) continue;
    if (isPlant(o.key)) remove.push(o);
    else for (const k of under) changed.delete(k);
  }
  // The last bit of land or platform that a pier hangs on stays.
  for (const o of world.objects) {
    if (!fromShore(o.key)) continue;
    const under = tilesUnder(world, o);
    const near = under.flatMap((k) => [k + 1, k - 1, k + n, k - n]).filter((k) => changed.has(k));
    if (near.length && touchesLand(world, under) && !touchesLand(world, under, next)) for (const k of near) if (!isWet(mat[k])) changed.delete(k);
  }
  return { tiles: [...changed].map((k) => [k, mat[k], level[k], ...want.get(k)!] as TileChange), add: [], remove };
}

export const nextId = (world: World) => world.objects.reduce((m, o) => Math.max(m, o.id), -1) + 1;
