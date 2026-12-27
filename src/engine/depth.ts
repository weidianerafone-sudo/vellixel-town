/** Ground an object stands on, in tiles. x runs down-right and y down-left, so larger is nearer. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Pixels an object can cover, in world pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Sortable {
  box: Box;
  rect: Rect;
  /** Runs above everything that shares its ground. */
  over?: boolean;
  /** Walks about, and so has a number but no place in the order. */
  loose?: boolean;
}

/**
 * -1 when a stands behind b, 1 when it stands in front, 0 when the ground does not decide:
 * the two are side by side, or their footprints overlap.
 */
export function order(a: Box, b: Box): -1 | 0 | 1 {
  const behind = a.x1 <= b.x0 || a.y1 <= b.y0;
  const front = b.x1 <= a.x0 || b.y1 <= a.y0;
  return behind === front ? 0 : behind ? -1 : 1;
}

/** The same for whole items: what runs over others is in front of whatever shares its ground. */
export const between = (a: Sortable, b: Sortable) => order(a.box, b.box) || (!!a.over === !!b.over ? 0 : a.over ? 1 : -1);

export const touches = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const depth = (b: Box) => b.x0 + b.x1 + b.y0 + b.y1;

/** Buckets rectangles, so only near ones are compared. */
class Grid {
  private cells = new Map<number, number[]>();
  private size: number;

  constructor(size: number) {
    this.size = size;
  }

  add(id: number, r: Rect): void {
    for (let y = Math.floor(r.y / this.size); y <= Math.floor((r.y + r.h) / this.size); y++)
      for (let x = Math.floor(r.x / this.size); x <= Math.floor((r.x + r.w) / this.size); x++) {
        const cell = this.cells.get(y * 4096 + x);
        if (cell) cell.push(id);
        else this.cells.set(y * 4096 + x, [id]);
      }
  }

  at(x: number, y: number): readonly number[] {
    return this.cells.get(Math.floor(y / this.size) * 4096 + Math.floor(x / this.size)) ?? [];
  }

  /** Everything in the cells that a rectangle touches. */
  around(r: Rect): Set<number> {
    const out = new Set<number>();
    for (let y = Math.floor(r.y / this.size); y <= Math.floor((r.y + r.h) / this.size); y++)
      for (let x = Math.floor(r.x / this.size); x <= Math.floor((r.x + r.w) / this.size); x++) for (const i of this.cells.get(y * 4096 + x) ?? []) out.add(i);
    return out;
  }

  /** Calls `fn` once for each pair that shares a cell. */
  pairs(fn: (a: number, b: number) => void): void {
    const seen = new Set<number>();
    for (const cell of this.cells.values())
      for (let i = 0; i < cell.length; i++)
        for (let j = i + 1; j < cell.length; j++) {
          const key = cell[i] * 65536 + cell[j];
          if (seen.has(key)) continue;
          seen.add(key);
          fn(cell[i], cell[j]);
        }
  }
}

/**
 * Draw order for standing objects.
 *
 * No single sort key is right for long footprints, so this sorts topologically: an object waits for everything
 * behind it that it could cover. Where the ground does not decide, the one further back goes first.
 * Footprints that do not overlap can never form a cycle.
 */
export class DepthOrder {
  /** Place of each item in the draw order. */
  readonly rank: number[];
  readonly items: Sortable[];
  private grid = new Grid(96);
  private gone: number[];
  /** Gaps between two ranks where something was put later. */
  private filled = new Set<number>();

  constructor(items: readonly Sortable[]) {
    this.items = [...items];
    const n = items.length;
    this.rank = new Array<number>(n).fill(0);
    this.gone = new Array<number>(n).fill(0);
    const placed = new Uint8Array(n);
    const waits = new Int32Array(n);
    const frees: number[][] = Array.from({ length: n }, () => []);
    items.forEach((it, i) => (it.loose ? (this.gone[i] = 1) : this.grid.add(i, it.rect)));
    this.eachPair((back, front) => {
      frees[back].push(front);
      waits[front]++;
    });

    const key = items.map((it) => depth(it.box));
    const before = (a: number, b: number) => key[a] < key[b] || (key[a] === key[b] && a < b);
    const heap: number[] = [];
    const push = (v: number) => {
      let i = heap.push(v) - 1;
      while (i > 0) {
        const up = (i - 1) >> 1;
        if (!before(heap[i], heap[up])) break;
        [heap[i], heap[up]] = [heap[up], heap[i]];
        i = up;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ; ) {
          let next = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && before(heap[c], heap[next])) next = c;
          if (next === i) break;
          [heap[i], heap[next]] = [heap[next], heap[i]];
          i = next;
        }
      }
      return top;
    };
    for (let i = 0; i < n; i++) if (!waits[i]) push(i);
    let r = 0;
    while (r < n) {
      if (!heap.length) {
        // Only footprints that overlap can wait in a circle. Start with the one furthest back.
        let first = -1;
        for (let i = 0; i < n; i++) if (!placed[i] && (first < 0 || before(i, first))) first = i;
        waits[first] = 0;
        push(first);
      }
      const i = pop();
      if (placed[i]) continue;
      placed[i] = 1;
      this.rank[i] = r++;
      for (const f of frees[i]) if (!--waits[f] && !placed[f]) push(f);
    }
  }

  private eachPair(fn: (back: number, front: number) => void): void {
    const { items } = this;
    this.grid.pairs((a, b) => {
      if (this.gone[a] || this.gone[b] || !touches(items[a].rect, items[b].rect)) return;
      const o = between(items[a], items[b]);
      if (o) fn(o < 0 ? a : b, o < 0 ? b : a);
    });
  }

  /** Takes an item out. The order of the others stays right. */
  remove(i: number): void {
    this.gone[i] = 1;
  }

  /** Puts one more item between those behind and those in front of it. Returns its number, or -1 when only a new order for all will do. */
  add(it: Sortable): number {
    let [lo, hi] = [-1, this.items.length + 1];
    for (const i of this.grid.around(it.rect)) {
      if (this.gone[i] || !touches(it.rect, this.items[i].rect)) continue;
      const o = between(it, this.items[i]);
      if (o > 0) lo = Math.max(lo, this.rank[i]);
      else if (o < 0) hi = Math.min(hi, this.rank[i]);
    }
    // Every gap between two whole ranks takes one newcomer.
    for (let g = Math.floor(lo); g < hi && g < lo + 400; g++) {
      if (g + 0.5 <= lo || g + 0.5 >= hi || this.filled.has(g)) continue;
      this.filled.add(g);
      const i = this.items.push(it) - 1;
      this.rank.push(g + 0.5);
      this.gone.push(0);
      this.grid.add(i, it.rect);
      return i;
    }
    return -1;
  }

  /** Place for something the size of a real object that is not part of the order yet: just after all it covers. */
  fit(it: Sortable, skip?: (i: number) => boolean): number {
    let r = -1;
    for (const i of this.grid.around(it.rect)) {
      if (this.gone[i] || skip?.(i) || !touches(it.rect, this.items[i].rect)) continue;
      const o = between(it, this.items[i]) || Math.sign(depth(it.box) - depth(this.items[i].box));
      if (o > 0) r = Math.max(r, this.rank[i]);
    }
    return r + 0.4;
  }

  /** Pairs that `rank` puts the wrong way round. Pass the order that is really on screen to check it. */
  errors(rank: ArrayLike<number> = this.rank): [number, number][] {
    const bad: [number, number][] = [];
    this.eachPair((back, front) => {
      if (rank[back] >= rank[front]) bad.push([back, front]);
    });
    return bad;
  }

  /** Items whose rectangle holds this pixel, back to front. */
  under(px: number, py: number): number[] {
    return this.grid
      .at(px, py)
      .filter((i) => {
        const { rect: r } = this.items[i];
        return !this.gone[i] && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
      })
      .sort((a, b) => this.rank[a] - this.rank[b]);
  }

  /**
   * Rank for something small that moves, at tile (x, y) and drawn at pixel (px, py).
   * Falls between two whole ranks, or returns `current` when nothing standing is near it.
   */
  slot(x: number, y: number, px: number, py: number, current: number): number {
    let behind = -1;
    let front = Infinity;
    for (const i of this.under(px, py)) {
      const b = this.items[i].box;
      let o = order({ x0: x, y0: y, x1: x, y1: y }, b);
      if (!o) {
        const [dx, dy] = [x - (b.x0 + b.x1) / 2, y - (b.y0 + b.y1) / 2];
        const inside = x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
        // Inside a long footprint, such as a gate, only the side of its long axis matters.
        const d = !inside ? dx + dy : b.x1 - b.x0 > b.y1 - b.y0 ? dy : b.y1 - b.y0 > b.x1 - b.x0 ? dx : dx + dy;
        o = d < 0 ? -1 : 1;
      }
      if (o < 0) front = Math.min(front, this.rank[i]);
      else behind = Math.max(behind, this.rank[i]);
    }
    if (front < Infinity) return front - 0.5;
    return behind >= 0 ? behind + 0.5 : current;
  }
}
