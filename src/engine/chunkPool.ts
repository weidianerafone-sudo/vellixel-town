import type { ToWorker } from "../world/bake.worker";
import { CHUNK, type BakeResult } from "../world/chunk";
import type { Edit } from "../world/edit";
import type { Terrain } from "../world/terrain";
import type { World } from "../world/types";
import type { Rect } from "./depth";

type Reply = { world: World } | (BakeResult & { job: number; ms: number });

/** Ground for a rectangle. `chunk` is set when it is a whole chunk rather than a patch on top of others. */
export interface Baked extends Rect, BakeResult {
  chunk?: string;
  ms: number;
}

/** `rest` is ground that nobody looks at yet. */
export interface Wish {
  cx: number;
  cy: number;
  rest?: boolean;
}
const PHONE = matchMedia("(pointer: coarse)").matches;
/** Milliseconds between two of those chunks, and before the first. All of them at once would keep every core of a phone busy just when the game begins. */
const PAUSE = PHONE ? 350 : 60;
const AFTER = PHONE ? 6000 : 2000;

export const chunkKey = (cx: number, cy: number) => `${cx},${cy}`;

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Bakes ground in a few workers. Every worker holds a copy of the world and gets each edit before the next job,
 * and results are handed over in the order they were asked for, so an older bake never lands on a newer one.
 */
export class ChunkPool {
  private all: Worker[] = [];
  private idle: Worker[] = [];
  /** Chunks that are baked or being baked. */
  private asked = new Set<string>();
  private wanted: Wish[] = [];
  /** The rest of the island is baked in the pauses, from this moment on. */
  private restAt = Infinity;
  /** Baked chunks that need a full new bake, and smaller rectangles that need a patch. */
  private stale = new Set<string>();
  private dirty: Rect[] = [];
  private jobs = new Map<number, Rect & { chunk?: string }>();
  private results = new Map<number, Baked | null>();
  private nextJob = 0;
  private nextResult = 0;
  private made: ((w: World) => void)[] = [];

  constructor(private done: (b: Baked) => void, private failed: (message: string) => void) {
    const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < count; i++) {
      const w = new Worker(new URL("../world/bake.worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<Reply>) => this.receive(w, e.data);
      w.onerror = (e) => this.failed(e.message);
      this.all.push(w);
    }
  }

  /** Grows the island from scratch. */
  make(terrain: Terrain = "classic"): Promise<World> {
    return new Promise((r) => {
      this.made.push(r);
      this.send(this.all[0], { make: terrain });
    });
  }

  /** Starts over with another world. Bakes that are still running are thrown away. */
  use(world: World): void {
    for (const w of this.all) this.send(w, { world: { ...world, city: undefined } });
    if (!this.idle.length && !this.jobs.size) this.idle = [...this.all];
    for (let job = this.nextResult; job < this.nextJob; job++) this.results.set(job, null);
    this.asked.clear();
    this.stale.clear();
    this.dirty = [];
    this.wanted = [];
    this.restAt = Infinity;
    this.deliver();
  }

  private send(w: Worker, m: ToWorker): void {
    w.postMessage(m);
  }

  private receive(w: Worker, m: Reply): void {
    if ("world" in m) {
      this.made.shift()?.(m.world);
      return;
    }
    const at = this.jobs.get(m.job)!;
    this.jobs.delete(m.job);
    if (m.job >= this.nextResult && this.results.get(m.job) !== null) this.results.set(m.job, { ...at, data: m.data, tufts: m.tufts, covers: m.covers, ms: m.ms });
    this.idle.push(w);
    this.restAt = Math.max(this.restAt, performance.now() + PAUSE);
    // Refill at once: waiting for the next frame would leave workers idle on slow devices.
    this.request(this.wanted);
    this.deliver();
  }

  private deliver(): void {
    for (let r = this.results.get(this.nextResult); r !== undefined; r = this.results.get(this.nextResult)) {
      this.results.delete(this.nextResult++);
      if (r) this.done(r);
    }
  }

  /** Paves every road anew in the way of an age. */
  repave(age: number): void {
    for (const w of this.all) this.send(w, { age });
    for (const key of this.asked) this.stale.add(key);
    this.request(this.wanted);
  }

  /** `rects` hold every pixel of ground that the edit can change. */
  edit(e: Edit, rects: Rect[]): void {
    for (const w of this.all) this.send(w, { edit: e });
    for (const r of rects) this.mark(r);
    this.request(this.wanted);
  }

  private mark(r: Rect): void {
    if (r.w * r.h > CHUNK * CHUNK * 0.7) {
      for (const key of this.asked) {
        const [cx, cy] = key.split(",").map(Number);
        if (overlaps(r, { x: cx * CHUNK, y: cy * CHUNK, w: CHUNK, h: CHUNK })) this.stale.add(key);
      }
      return;
    }
    const near = this.dirty.findIndex((d) => overlaps(d, r));
    if (near < 0) {
      this.dirty.push(r);
      return;
    }
    const [d] = this.dirty.splice(near, 1);
    const [x, y] = [Math.min(d.x, r.x), Math.min(d.y, r.y)];
    this.mark({ x, y, w: Math.max(d.x + d.w, r.x + r.w) - x, h: Math.max(d.y + d.h, r.y + r.h) - y });
  }

  private start(r: Rect & { chunk?: string }): void {
    const job = this.nextJob++;
    this.jobs.set(job, r);
    this.send(this.idle.pop()!, { job, x: r.x, y: r.y, w: r.w, h: r.h });
  }

  /** `wanted` is ordered by priority. Only free workers take work, so the order always follows the camera. */
  request(wanted: Wish[]): void {
    this.wanted = wanted;
    if (this.restAt === Infinity && wanted.some((c) => c.rest)) this.restAt = performance.now() + AFTER;
    while (this.idle.length && this.dirty.length) {
      const r = this.dirty.shift()!;
      let seen = false;
      for (let cy = Math.floor(r.y / CHUNK); cy <= (r.y + r.h) / CHUNK; cy++)
        for (let cx = Math.floor(r.x / CHUNK); cx <= (r.x + r.w) / CHUNK; cx++) seen ||= this.asked.has(chunkKey(cx, cy));
      if (seen) this.start(r);
    }
    const take = ({ cx, cy }: { cx: number; cy: number }) => {
      const key = chunkKey(cx, cy);
      this.stale.delete(key);
      this.asked.add(key);
      this.start({ chunk: key, x: cx * CHUNK, y: cy * CHUNK, w: CHUNK, h: CHUNK });
    };
    for (const c of wanted) {
      if (!this.idle.length || (c.rest && (this.jobs.size || performance.now() < this.restAt))) return;
      if (this.needs(c)) take(c);
    }
  }

  private needs({ cx, cy }: { cx: number; cy: number }): boolean {
    const key = chunkKey(cx, cy);
    return !this.asked.has(key) || this.stale.has(key);
  }

  /** True while an edit is still on its way to the part of the island in `view`. */
  behind(view: Rect): boolean {
    const chunk = (key: string): Rect => {
      const [cx, cy] = key.split(",").map(Number);
      return { x: cx * CHUNK, y: cy * CHUNK, w: CHUNK, h: CHUNK };
    };
    return [...this.dirty, ...this.jobs.values(), ...[...this.stale].map(chunk)].some((r) => overlaps(r, view));
  }

  /** Lets an evicted chunk be baked again when the camera returns. */
  forget(key: string): void {
    this.asked.delete(key);
    this.stale.delete(key);
    this.wanted = this.wanted.filter((c) => chunkKey(c.cx, c.cy) !== key);
  }

  destroy(): void {
    for (const w of this.all) w.terminate();
    this.all = [];
    this.idle = [];
  }
}
