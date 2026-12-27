import { bakeRegion, tilesChanged } from "./chunk";
import { applyEdit, type Edit } from "./edit";
import { makeIsland } from "./generate";
import type { Terrain } from "./terrain";
import type { World } from "./types";

export type ToWorker = { make: Terrain } | { world: World } | { edit: Edit } | { age: number } | { job: number; x: number; y: number; w: number; h: number };

let world: World | undefined;

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if ("make" in m) {
    self.postMessage({ world: makeIsland(undefined, m.make) });
    return;
  }
  if ("world" in m) {
    world = m.world;
    return;
  }
  if ("age" in m) {
    world!.age = m.age;
    return;
  }
  if ("edit" in m) {
    applyEdit(world!, m.edit);
    const n = world!.size;
    const box = { i0: n, j0: n, i1: 0, j1: 0 };
    for (const [k] of m.edit.tiles) {
      const [i, j] = [k % n, Math.floor(k / n)];
      Object.assign(box, { i0: Math.min(box.i0, i), j0: Math.min(box.j0, j), i1: Math.max(box.i1, i), j1: Math.max(box.j1, j) });
    }
    if (m.edit.tiles.length) tilesChanged(world!, box);
    return;
  }
  const start = performance.now();
  const { data, tufts, covers } = bakeRegion(world!, m.x, m.y, m.w, m.h);
  self.postMessage({ job: m.job, data, tufts, covers, ms: performance.now() - start }, { transfer: [data.buffer, tufts.buffer, covers.buffer] });
};
