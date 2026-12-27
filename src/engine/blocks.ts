/**
 * Zones in blocks of one size, so that both sides of a street look the same.
 * A block can bring a road of two rows and its twin on the other side of it.
 */
export interface Block {
  /** The top corner. */
  x: number;
  y: number;
  /** Side of one block. */
  side: number;
  /** How many blocks lie next to each other along x and y. */
  nx: number;
  ny: number;
  /** The road between twins runs along this way. Null for blocks without a road. */
  road: "x" | "y" | null;
}
const LANES = 2;

export function sizeOf(b: Block): [w: number, d: number] {
  const [w, d] = [b.nx * b.side, b.ny * b.side];
  return b.road === "x" ? [w, d * 2 + LANES] : b.road === "y" ? [w * 2 + LANES, d] : [w, d];
}

/** Tiles of the zone, and those of its road. */
export function tilesOf(b: Block, n: number): { tiles: number[]; roads: number[] } {
  const [w, d] = sizeOf(b);
  const [tiles, roads]: number[][] = [[], []];
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) {
      const [at, half] = b.road === "x" ? [j, b.ny * b.side] : [i, b.nx * b.side];
      (b.road && at >= half && at < half + LANES ? roads : tiles).push((b.y + j) * n + b.x + i);
    }
  return { tiles, roads };
}

/** Under the pointer lies the middle of the first block. */
export const blockAt = ([x, y]: [number, number], side: number, road: Block["road"]): Block => ({ x: x - ((side - 1) >> 1), y: y - ((side - 1) >> 1), side, nx: 1, ny: 1, road });

/** A drag repeats the block. The road between twins follows the way of the drag. */
export function stretched(b: Block, dx: number, dy: number): Block {
  const { side } = b;
  const [ax, ay] = [Math.round(Math.abs(dx) / side), Math.round(Math.abs(dy) / side)];
  const road = !b.road || (!ax && !ay) ? b.road : Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
  const [nx, ny] = [road === "y" ? 1 : ax + 1, road === "x" ? 1 : ay + 1];
  return { ...b, road, nx, ny, x: dx < 0 ? b.x - (nx - 1) * side : b.x, y: dy < 0 ? b.y - (ny - 1) * side : b.y };
}

/** Lets a block slip by one tile where it then lines up with a road or with the blocks around it. */
export function snapped(b: Block, n: number, margin: number, others: Block[], taken: (k: number) => boolean, isRoad: (k: number) => boolean): { block: Block; even: boolean } {
  let best = { block: b, even: false, score: -Infinity };
  const [w, d] = sizeOf(b);
  const inside = (v: number, long: number) => Math.max(margin, Math.min(n - margin - long, v));
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = { ...b, x: inside(b.x + dx, w), y: inside(b.y + dy, d) };
      const { tiles, roads } = tilesOf(c, n);
      let score = -0.6 * (Math.abs(dx) + Math.abs(dy)) - 2 * Math.min(6, tiles.reduce((s, k) => s + (taken(k) || isRoad(k) ? 1 : 0), 0) + roads.reduce((s, k) => s + (taken(k) ? 1 : 0), 0));
      const along = (from: number, step: number, long: number) => {
        for (let i = 0; i < long; i++) if (!isRoad(from + i * step)) return 0;
        return 1.5;
      };
      const top = c.y * n + c.x;
      score += along(top - n, 1, w) + along(top + d * n, 1, w) + along(top - 1, n, d) + along(top + w, n, d);
      let even = false;
      for (const o of others) {
        const [ow, od] = sizeOf(o);
        const [gx, gy] = [Math.max(o.x - c.x - w, c.x - o.x - ow), Math.max(o.y - c.y - d, c.y - o.y - od)];
        if (Math.max(gx, gy) > 12) continue;
        const [sameX, sameY] = [o.x === c.x && ow === w, o.y === c.y && od === d];
        const near = 1 / (1 + Math.max(0, gx, gy) * 0.1);
        if (sameX || sameY) even = true;
        score += near * ((sameX ? 1.5 : o.x === c.x || o.x + ow === c.x + w ? 0.8 : 0) + (sameY ? 1.5 : o.y === c.y || o.y + od === c.y + d ? 0.8 : 0) + ((sameY && gx === 0) || (sameX && gy === 0) ? 1 : 0));
      }
      if (score > best.score + 1e-9) best = { block: c, even, score };
    }
  return best;
}

export const holds = (b: Block, [x, y]: [number, number]) => {
  const [w, d] = sizeOf(b);
  return x >= b.x && y >= b.y && x < b.x + w && y < b.y + d;
};

/** The same block after the island turned a quarter. */
export const spunBlock = (n: number, b: Block): Block => ({ ...b, x: n - b.y - sizeOf(b)[1], y: b.x, nx: b.ny, ny: b.nx, road: b.road === "x" ? "y" : b.road === "y" ? "x" : null });

