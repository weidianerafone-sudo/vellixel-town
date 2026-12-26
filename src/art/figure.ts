import type { Sprite } from "./canvas";
import { piece, type Pen } from "./piece";

/** Pixel rows of a drawing. A dot is empty; every other character stands for an ink. */
export type Rows = readonly string[];
/** One slot as it is, or a ramp with a step that takes light and shade. */
export type Ink = number | readonly [ramp: readonly number[], step: number];
export type Inks = Record<string, Ink>;

export const rows = (s: string): Rows => s.split("\n").map((l) => l.trim()).filter(Boolean);

export const WIDE = 48;
export const TALL = 48;
/** Column that stands on the middle of the tile. Drawings face left. */
export const MID = 24;

/** Lays parts over each other on a sheet. The last row is the ground. */
export function lay(...parts: (readonly [part: Rows, x: number, y: number] | null)[]): Rows {
  const sheet = Array.from({ length: TALL }, () => Array<string>(WIDE).fill("."));
  for (const p of parts) {
    if (!p) continue;
    const [part, x, y] = p;
    part.forEach((line, j) => {
      for (let i = 0; i < line.length; i++) if (line[i] !== "." && sheet[y + j]?.[x + i]) sheet[y + j][x + i] = line[i];
    });
  }
  return sheet.map((l) => l.join(""));
}

/** Draws a sheet with its ground row at the pen's point (x, y). Light falls from the top left, whichever way the figure looks. */
export function stamp(p: Pen, sheet: Rows, inks: Inks, flip: boolean, x = 0, y = 0, z = 0): void {
  const [sx, sy] = p.at(x, y, z);
  const at = (i: number, j: number) => {
    const c = sheet[j]?.[flip ? WIDE - 1 - i : i];
    return !c || c === "." ? "" : c;
  };
  const left = flip ? WIDE - 1 - MID : MID;
  for (let j = 0; j < TALL; j++)
    for (let i = 0; i < WIDE; i++) {
      const c = at(i, j);
      if (!c) continue;
      const ink = inks[c];
      if (ink === undefined) throw new Error(`No ink for "${c}"`);
      let slot: number;
      if (typeof ink === "number") slot = ink;
      else {
        const [ramp, step] = ink;
        const dark = at(i + 1, j) !== c || !at(i, j + 1);
        const lit = !at(i - 1, j) || !at(i, j - 1);
        slot = ramp[Math.max(0, Math.min(ramp.length - 1, step + (dark ? -1 : lit ? 1 : 0)))];
      }
      p.c.set(sx + i - left, sy + j - TALL + 2, slot);
    }
}

/** Blocks for the shadow, read off the outline of a sheet. */
export function castSheet(p: Pen, sheet: Rows, flip: boolean, x = 0, y = 0): void {
  for (let i = 0; i < WIDE; i += 4) {
    let [top, low] = [0, TALL];
    for (let j = 0; j < TALL; j++)
      for (let k = i; k < i + 4; k++)
        if (sheet[j][k] !== ".") {
          top = Math.max(top, TALL - j);
          low = Math.min(low, TALL - 1 - j);
        }
    if (!top) continue;
    const side = (flip ? MID - i - 2 : i + 2 - MID) * (p.mirror ? -1 : 1);
    p.cast(x + side / 2 - 2, y - side / 2 - 2, low, x + side / 2 + 2, y - side / 2 + 2, top);
  }
}

export interface Look {
  /** Poses while standing. */
  idle: Rows[];
  /** Poses while walking. */
  walk?: Rows[];
  inks: Inks;
}

/** Sprite of one person or animal on a single tile. */
export function figure(key: string, look: Look, mirror: boolean, o: { fps?: number; flat?: boolean } = {}): Sprite {
  const poses = [...look.idle, ...(look.walk ?? [])];
  const height = Math.max(...poses.map((s) => TALL - s.findIndex((l) => /[^.]/.test(l))));
  const sprite = piece({
    key,
    size: [1, 1],
    height,
    mirror,
    flat: o.flat,
    frames: poses.length,
    fps: o.fps ?? 2,
    draw: (p, f) => {
      stamp(p, poses[f], look.inks, mirror);
      castSheet(p, poses[0], mirror);
    },
  });
  sprite.idle = look.idle.length;
  return sprite;
}
