import { bakeShadow, PixelCanvas, SHADOW_DIR, type Glow, type Sprite } from "./canvas";
import { IsoPainter, UNIT } from "./iso";
import { hash } from "./noise";
import { R } from "./palette";

type Ramp = readonly number[];
type Solid = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** Which side of a solid a pixel belongs to: its top, the side facing down-left or the side facing down-right. */
export type Face = "top" | "left" | "right";
export type FacePaint = (face: Face, along: number, z: number) => number;

const pick = (ramp: Ramp, i: number) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(i)))];

/**
 * Draws one item from solids. x runs down-right, y down-left and z up, in pixels.
 * Single-tile items have their centre at 0, larger ones their back corner. Draw from back to front.
 * A mirrored pen swaps the two ground axes; light still falls from the left.
 */
export class Pen {
  readonly iso: IsoPainter;
  readonly solids: Solid[] = [];

  constructor(readonly c: PixelCanvas, readonly mirror: boolean) {
    this.iso = new IsoPainter(c, mirror);
  }

  /** Screen position of a point. */
  at(x: number, y: number, z: number): [number, number] {
    return [Math.round(this.mirror ? y - x : x - y), Math.round((x + y) / 2 - z)];
  }

  dot(x: number, y: number, z: number, slot: number): void {
    const [sx, sy] = this.at(x, y, z);
    this.c.set(sx, sy, slot);
  }

  cast(...s: Solid): void {
    this.solids.push(s);
  }

  /** Box in one ramp. `s` is the step of its left side; the top is one lighter and the right side one darker. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, ramp: Ramp, s: number, paint?: FacePaint): void {
    this.cast(x0, y0, z0, x1, y1, z1);
    const [front, side]: Face[] = this.mirror ? ["right", "left"] : ["left", "right"];
    const plain = (f: Face) => pick(ramp, f === "top" ? s + 1 : f === "left" ? s : s - 1);
    const slot = (f: Face, a: number, z: number) => paint?.(f, a, z) || plain(f);
    this.iso.top(z1, x0, x1, y0, y1, (x, y) => slot("top", x, y));
    this.iso.planeY(y1, x0, x1, z0, z1, (x, z) => slot(front, x, z));
    this.iso.planeX(x1, y0, y1, z0, z1, (y, z) => slot(side, y, z));
  }

  /** Upright post, two pixels wide. */
  post(x: number, y: number, z0: number, z1: number, ramp: Ramp = R.bark, s = 2): void {
    this.box(x - 1, y - 1, z0, x + 1, y + 1, z1, ramp, s);
  }

  /**
   * Solid under a height field, for roofs, arches and hulls. NaN leaves a hole.
   * `paint` gets the ground point and how far below the surface the pixel is.
   */
  field(x0: number, x1: number, y0: number, y1: number, z: (x: number, y: number) => number, thick: number, paint: (x: number, y: number, down: number) => number): void {
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const h = z(x, y);
        if (Number.isNaN(h)) continue;
        for (let d = thick - 1; d >= 0; d--) {
          const s = paint(x, y, d);
          if (s) this.iso.plot(x - y, Math.floor((x + y) / 2 - h) + d - 1, s);
        }
      }
  }

  /** Round solid turned about an upright axis. `r` gives the radius from bottom (0) to top (1). */
  turn(x: number, y: number, z0: number, z1: number, r: (t: number) => number, ramp: Ramp, s: number, paint?: (t: number, f: number) => number): void {
    const n = z1 - z0;
    let most = 0;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 1;
      const q = r(t) * Math.SQRT2;
      most = Math.max(most, r(t));
      const above = i === n - 1 ? -1 : r((i + 1) / (n - 1)) * Math.SQRT2;
      const [cx, cy] = this.at(x, y, z0 + i + 1);
      for (let dy = -Math.ceil(q / 2); dy <= q / 2; dy++)
        for (let dx = -Math.ceil(q); dx <= q; dx++) {
          const e = Math.hypot(dx, dy * 2);
          if (e > q) continue;
          const f = q < 1 ? 0 : dx / q;
          const open = e > above + 0.8 || i === n - 1;
          const light = s + (open && dy <= q / 4 ? 0.9 : 0) - f * 1.15 + (t - 0.5) * 0.5;
          this.c.set(cx + dx, cy + dy, paint?.(t, f) || pick(ramp, light));
        }
    }
    this.cast(x - most * 0.8, y - most * 0.8, z0, x + most * 0.8, y + most * 0.8, z1);
  }

  /** Straight thin line between two points in space. */
  line(a: [number, number, number], b: [number, number, number], slot: number, sag = 0): void {
    const p = this.at(...a);
    const q = this.at(...b);
    const n = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.c.set(Math.round(p[0] + (q[0] - p[0]) * t), Math.round(p[1] + (q[1] - p[1]) * t + Math.sin(t * Math.PI) * sag), slot);
    }
  }

  /** Roof with one ridge along x. */
  gable(x0: number, x1: number, y0: number, y1: number, z: number, rise: number, kind: RoofKind): void {
    const mid = (y0 + y1) / 2;
    const half = (y1 - y0) / 2;
    const top = (_x: number, y: number) => z + rise * (1 - Math.abs(y + 0.5 - mid) / half) ** (kind === "tile" ? 1.15 : 0.95);
    const thick = kind === "thatch" ? 5 : 3;
    this.field(x0, x1, y0, y1, top, thick, (x, y, down) => {
      const near = y >= mid;
      const rim = x === x1 - 1 || y === y1 - 1;
      if (Math.abs(y + 0.5 - mid) < 1.6) return down ? roofDark(kind) : pick(ROOF[kind], 4);
      if (down && rim) return down === thick - 1 ? R.bark[0] : pick(ROOF[kind], near ? 1 : 0);
      return roofPaint(kind, x, Math.abs(y - mid) * 1.3, near === !this.mirror ? 1 : 0, y1 - y < 2);
    });
    for (let i = 0; i < 3; i++) this.cast(x0, y0 + half * i * 0.33, z - 3, x1, y1 - half * i * 0.33, z + (rise * (i + 1)) / 3);
  }

  /** Wall that fills the triangle under a gable at `x`. */
  gableWall(x: number, y0: number, y1: number, base: number, z: number, rise: number, roof: [number, number], ramp: Ramp, s: number): void {
    const mid = (roof[0] + roof[1]) / 2;
    const half = (roof[1] - roof[0]) / 2;
    const side = this.mirror ? s : s - 1;
    this.iso.planeX(x, y0, y1, base, z + rise, (y, q) => (q < z + rise * (1 - Math.abs(y + 0.5 - mid) / half) - 1 ? pick(ramp, side) : 0));
  }

  /** Roof that slopes to all four sides, with raised corners. `flat` keeps an open square of that half-size on top. */
  hip(cx: number, cy: number, rx: number, ry: number, z: number, rise: number, kind: RoofKind, flat = 0, flare = 3): void {
    const top = (x: number, y: number) => {
      const [a, b] = [Math.abs(x + 0.5 - cx) / rx, Math.abs(y + 0.5 - cy) / ry];
      const m = Math.max(a, b);
      if (m > 1) return NaN;
      const k = flat / Math.max(rx, ry);
      return z + rise * Math.min(1, (1 - m) / (1 - k)) ** 1.35 + flare * (a * b) ** 5;
    };
    this.field(Math.floor(cx - rx), Math.ceil(cx + rx), Math.floor(cy - ry), Math.ceil(cy + ry), top, 3, (x, y, down) => {
      const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
      const [a, b] = [Math.abs(dx) / rx, Math.abs(dy) / ry];
      const m = Math.max(a, b);
      if (down && m > 0.93) return down === 2 ? R.bark[0] : roofDark(kind);
      if (Math.abs(a - b) < 1.6 / Math.max(rx, ry)) return pick(ROOF[kind], 3);
      const onY = b > a;
      const lit = (onY ? dy > 0 : dx > 0) ? onY !== this.mirror : false;
      return roofPaint(kind, onY ? x : y, (1 - m) * Math.max(rx, ry) * -1.3 + 200, lit ? 1 : 0, m > 0.95);
    });
    for (let i = 0; i < 3; i++) {
      const k = 1 - i * 0.3;
      this.cast(cx - rx * k, cy - ry * k, z - 2, cx + rx * k, cy + ry * k, z + rise * (0.2 + i * 0.4));
    }
  }

  /** Hanging cloth in the plane facing down-left. */
  cloth(y: number, x0: number, x1: number, z0: number, z1: number, paint: (x: number, z: number) => number): void {
    this.iso.planeY(y, x0, x1, z0, z1, (x, z) => paint(x - x0, z - z0));
  }
}

export type RoofKind = "tile" | "thatch" | "bark" | "board";
const ROOF: Record<RoofKind, Ramp> = {
  tile: R.tile,
  thatch: [R.wood[0], R.bark[2], R.bark[3], R.wood[2], R.sand[1], R.sand[2]],
  bark: [R.bark[0], R.bark[1], R.bark[2], R.bark[3], R.wood[2]],
  board: [R.bark[1], R.wood[0], R.wood[1], R.wood[2], R.wood[3]],
};
const roofDark = (k: RoofKind) => ROOF[k][k === "thatch" ? 1 : 0];

function roofPaint(kind: RoofKind, along: number, run: number, lit: number, edge: boolean): number {
  const ramp = ROOF[kind];
  if (edge) return pick(ramp, 3 + lit);
  if (kind === "tile") {
    const lap = Math.floor(run) % 6;
    const roll = ((along % 5) + 5) % 5;
    if (!roll) return ramp[lap < 1 ? 0 : 1];
    return lap < 1 ? ramp[1] : roll === 1 && lap < 4 ? ramp[2 + lit] : roll === 4 ? ramp[lit] : ramp[1 + lit];
  }
  if (kind === "board") {
    const row = Math.floor(run / 5);
    return Math.floor(run) % 5 === 0 ? ramp[0] : pick(ramp, 1 + lit + (hash((along + row * 3) >> 2, row, 71) > 0.6 ? 1 : 0));
  }
  const course = kind === "thatch" ? 8 : 4;
  const ragged = run + hash(along >> 1, 7, 9) * 3;
  if (ragged % course < 1.2) return ramp[lit];
  const strand = hash(along >> 1, Math.floor(ragged / course), 12);
  return pick(ramp, 1 + lit + (kind === "thatch" ? 1 : 0) + (strand > 0.78 ? 1 : strand < 0.2 ? -1 : 0));
}

export interface PieceOptions {
  key: string;
  /** Tiles along x and y before mirroring. */
  size: [number, number];
  /** Pixels above the ground. */
  height: number;
  mirror?: boolean;
  frames?: number;
  /** Frames a second for things that move by themselves. Without it, frames follow the wind. */
  fps?: number;
  /** Extra room around the footprint. */
  room?: number;
  /** Lies flat on the ground or water. */
  flat?: boolean;
  /** x, y, z of the lamp and its radius. */
  lamps?: [number, number, number, number][];
  draw: (p: Pen, frame: number) => void;
}

const K = [SHADOW_DIR[0] * 0.75, SHADOW_DIR[1] * 0.75];

/** Runs a drawing into frames, and works out its shadow and lamp halos. */
export function piece(o: PieceOptions): Sprite {
  const mirror = o.mirror ?? false;
  const [w, d] = mirror ? [o.size[1], o.size[0]] : o.size;
  const single = w === 1 && d === 1;
  const room = o.room ?? 10;
  const left = (single ? UNIT : d * UNIT) + room;
  const right = (single ? UNIT : w * UNIT) + room;
  const down = (single ? UNIT / 2 : ((w + d) * UNIT) / 2) + room;
  let solids: Solid[] = [];
  let at: Pen["at"] = () => [0, 0];
  const frames = Array.from({ length: o.frames ?? 1 }, (_, f) => {
    const c = new PixelCanvas(left + right, o.height + down + 4, left, o.height + 4);
    const p = new Pen(c, mirror);
    o.draw(p, f);
    if (!f) solids = p.solids;
    at = p.at.bind(p);
    return c;
  });
  const reach = Math.ceil(o.height * 0.65);
  const flip = mirror ? -1 : 1;
  const [ax, ay] = [-(K[1] + (flip * K[0]) / 2), -(K[1] - (flip * K[0]) / 2)];
  const shadow = o.flat
    ? undefined
    : bakeShadow(left + right + reach, down + (single ? UNIT / 2 : 0) + Math.ceil(o.height * 0.17) + 12, left, single ? UNIT / 2 + 10 : 8, (sx, sy) => {
        // The ray towards the sun is a straight line, so each solid blocks one span of heights.
        const x = sy + (flip * sx) / 2;
        const y = sy - (flip * sx) / 2;
        let best = 0;
        for (const s of solids) {
          let lo = s[2];
          let hi = s[5];
          for (const [p, k, a, b] of [[x, ax, s[0], s[3]], [y, ay, s[1], s[4]]] as const) {
            const [t0, t1] = [(a - p) / k, (b - p) / k];
            lo = Math.max(lo, Math.min(t0, t1));
            hi = Math.min(hi, Math.max(t0, t1));
          }
          best = Math.max(best, hi - lo);
        }
        return best > 1.4 ? 3 : best > 0.2 ? 0 : -3;
      });
  const glows: Glow[] = (o.lamps ?? []).map(([x, y, z, r]) => {
    const [gx, gy] = at(x, y, z);
    return { x: gx, y: gy, r };
  });
  return { key: o.key, footprint: [w, d], frames, shadow, glows, fps: o.fps };
}

