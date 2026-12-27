import type { Texture } from "pixi.js";
import type { World } from "../world/types";
import { dataTexture } from "./atlas";

/** The zone of a service, as the player wants to see it. */
export interface Reach {
  at: number;
  /** As it is now. */
  range: number;
  /** After more upgrades, when the player looks ahead. */
  ahead?: number;
  /** Others of the same kind. */
  peers?: { at: number; range: number }[];
  tint: readonly number[];
  /** How far the land outside goes dark, 0 to 1. */
  dim: number;
}

/** What a tile is to the zone. */
const [PEER, OWN, AHEAD] = [1, 2, 3];

/** The zone as a small picture with one point for each tile, for the last pass to lay over the land. */
export class ReachMap {
  texture: Texture = dataTexture(new Uint8Array(4), 1, 1);
  shown: Reach | null = null;
  /** Fades in and out. */
  strength = 0;
  private data = new Uint8Array(4);
  private last = "";
  private on = false;
  private spare: Texture | null = null;

  /** Returns true when there is a new texture. */
  show(r: Reach | null, world: World, revision: number): boolean {
    this.on = !!r;
    if (!r) return false;
    this.shown = r;
    const n = world.size;
    const key = [n, revision, r.at, r.range, r.ahead, ...(r.peers ?? []).map((p) => `${p.at}:${p.range}`)].join();
    if (key === this.last) return false;
    this.last = key;
    const fresh = this.data.length !== n * n * 4;
    if (fresh) {
      // The last pass still holds the old one until it is given the new one.
      this.spare = this.texture;
      this.data = new Uint8Array(n * n * 4);
      this.texture = dataTexture(this.data, n, n);
    }
    const { data } = this;
    for (let k = 0; k < n * n; k++) {
      data[k * 4] = 0;
      data[k * 4 + 1] = world.level[k];
      data[k * 4 + 3] = 255;
    }
    const disc = (at: number, range: number, value: number) => {
      const [i, j] = [at % n, Math.floor(at / n)];
      for (let y = Math.max(0, j - range); y <= Math.min(n - 1, j + range); y++)
        for (let x = Math.max(0, i - range); x <= Math.min(n - 1, i + range); x++) if ((x - i) ** 2 + (y - j) ** 2 <= (range + 0.5) ** 2) data[(y * n + x) * 4] = value;
    };
    for (const p of r.peers ?? []) disc(p.at, p.range, PEER);
    if (r.ahead && r.ahead > r.range) disc(r.at, r.ahead, AHEAD);
    disc(r.at, r.range, OWN);
    this.texture.source.update();
    return fresh;
  }

  step(dt: number, still: boolean): void {
    const to = this.on ? 1 : 0;
    this.strength = still ? to : this.on ? Math.min(1, this.strength + dt * 5) : Math.max(0, this.strength - dt * 5);
  }

  /** The last pass has the new texture. */
  handed(): void {
    this.spare?.destroy(true);
    this.spare = null;
  }

  /** The land is another one now. */
  clear(): void {
    this.on = false;
    this.strength = 0;
    this.last = "";
  }

  destroy(): void {
    this.texture.destroy(true);
  }
}
