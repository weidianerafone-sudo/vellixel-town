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

  /** A pen for the same picture with its origin somewhere else, to put a whole piece into a larger one. */
  moved(dx: number, dy: number): Pen {
    const [sx, sy] = this.at(dx, dy, 0);
    const p = new Pen(this.c.view(sx, sy), this.mirror);
    p.cast = (...s: Solid) => this.cast(s[0] + dx, s[1] + dy, s[2], s[3] + dx, s[4] + dy, s[5]);
    return p;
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
    const top = (_x: number, y: number) => z + rise * (1 - Math.abs(y + 0.5 - mid) / half) ** (TILED.has(kind) ? 1.15 : 0.95);
    const thick = STRAWED.has(kind) ? 5 : 3;
    this.field(x0, x1, y0, y1, top, thick, (x, y, down) => {
      const near = y >= mid;
      const rim = x === x1 - 1 || y === y1 - 1;
      if (Math.abs(y + 0.5 - mid) < 1.6) return down ? roofDark(kind) : pick(ROOF[kind], 4);
      if (down && rim) return down === thick - 1 ? R.bark[0] : pick(ROOF[kind], near ? 1 : 0);
      return roofPaint(kind, x, Math.abs(y - mid) * 1.3, near === !this.mirror ? 1 : 0, y1 - y < 2);
    });
    for (let i = 0; i < 3; i++) this.cast(x0, y0 + half * i * 0.33, z - 3, x1, y1 - half * i * 0.33, z + (rise * (i + 1)) / 3);
  }

  /** Roof with one ridge along y, so that its gable looks over the front. */
  gableY(x0: number, x1: number, y0: number, y1: number, z: number, rise: number, kind: RoofKind): void {
    const mid = (x0 + x1) / 2;
    const half = (x1 - x0) / 2;
    const top = (x: number) => z + rise * (1 - Math.abs(x + 0.5 - mid) / half) ** (TILED.has(kind) ? 1.15 : 0.95);
    const thick = STRAWED.has(kind) ? 5 : 3;
    this.field(x0, x1, y0, y1, top, thick, (x, y, down) => {
      const near = x >= mid;
      const rim = y === y1 - 1 || x === x1 - 1;
      if (Math.abs(x + 0.5 - mid) < 1.6) return down ? roofDark(kind) : pick(ROOF[kind], 4);
      if (down && rim) return down === thick - 1 ? R.bark[0] : pick(ROOF[kind], near ? 1 : 0);
      return roofPaint(kind, y, Math.abs(x - mid) * 1.3, near === this.mirror ? 1 : 0, x1 - x < 2);
    });
    for (let i = 0; i < 3; i++) this.cast(x0 + half * i * 0.33, y0, z - 3, x1 - half * i * 0.33, y1, z + (rise * (i + 1)) / 3);
  }

  /** Roof that slopes to all sides from a ridge along the longer way. */
  hipped(x0: number, x1: number, y0: number, y1: number, z: number, rise: number, kind: RoofKind, cut = 1, flare = 2): void {
    const [cx, cy, rx, ry] = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2];
    const least = Math.min(rx, ry);
    const thick = STRAWED.has(kind) ? 5 : 3;
    const run = (x: number, y: number) => [rx - Math.abs(x + 0.5 - cx), ry - Math.abs(y + 0.5 - cy)];
    this.field(x0, x1, y0, y1, (x, y) => {
      const [a, b] = run(x, y);
      return z + rise * Math.min(cut, Math.min(a, b) / least) ** 1.2 + flare * ((1 - a / rx) * (1 - b / ry)) ** 5;
    }, thick, (x, y, down) => {
      const [a, b] = run(x, y);
      const m = Math.min(a, b);
      if (down && m < 1.5) return down === thick - 1 ? R.bark[0] : roofDark(kind);
      if (cut === 1 && m > least - 1.6) return pick(ROOF[kind], 4);
      if (Math.abs(a - b) < 1.2) return pick(ROOF[kind], 3);
      const onY = b < a;
      const lit = (onY ? y > cy : x > cx) ? onY !== this.mirror : false;
      return roofPaint(kind, onY ? x : y, m * -1.3 + 200, lit ? 1 : 0, m < 2);
    });
    for (let i = 0; i < 3; i++) {
      const k = least * i * 0.3;
      this.cast(x0 + k, y0 + k, z - 2, x1 - k, y1 - k, z + rise * Math.min(cut, 0.25 + i * 0.35));
    }
  }

  /** Wall that fills the triangle under a gable that looks over the front, at `y`. */
  gableFront(y: number, x0: number, x1: number, base: number, z: number, rise: number, roof: [number, number], paint: (x: number, z: number) => number): void {
    const mid = (roof[0] + roof[1]) / 2;
    const half = (roof[1] - roof[0]) / 2;
    this.iso.planeY(y, x0, x1, Math.round(base), Math.round(z + rise), (x, q) => (q < z + rise * (1 - Math.abs(x + 0.5 - mid) / half) - 1 ? paint(x, q) : 0));
  }

  /** Wall that fills the triangle under a gable at `x`. */
  gableWall(x: number, y0: number, y1: number, base: number, z: number, rise: number, roof: [number, number], ramp: Ramp, s: number): void {
    const mid = (roof[0] + roof[1]) / 2;
    const half = (roof[1] - roof[0]) / 2;
    const side = this.mirror ? s : s - 1;
    this.iso.planeX(x, y0, y1, Math.round(base), Math.round(z + rise), (y, q) => (q < z + rise * (1 - Math.abs(y + 0.5 - mid) / half) - 1 ? pick(ramp, side) : 0));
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

export type RoofKind = "tile" | "thatch" | "bark" | "board" | "ink" | "slate" | "clay" | "copper" | "red" | "straw" | "moss" | "grey";
/** Roofs of fired tiles, which differ only in colour. */
const TILED = new Set<RoofKind>(["tile", "ink", "slate", "clay", "copper", "red"]);
const STRAWED = new Set<RoofKind>(["thatch", "straw", "moss"]);
export const isThatch = (k: RoofKind) => STRAWED.has(k);
const ROOF: Record<RoofKind, Ramp> = {
  tile: R.tile,
  thatch: [R.wood[0], R.bark[2], R.bark[3], R.wood[2], R.sand[1], R.sand[2]],
  bark: [R.bark[0], R.bark[1], R.bark[2], R.bark[3], R.wood[2]],
  board: [R.bark[1], R.wood[0], R.wood[1], R.wood[2], R.wood[3]],
  ink: [R.bark[0], R.tile[0], R.tile[1], R.tile[2], R.tile[3]],
  slate: [R.stone[0], R.stone[1], R.stone[2], R.stone[3], R.stone[4]],
  clay: [R.earth[0], R.earth[1], R.earth[2], R.earth[3], R.wood[3]],
  copper: [R.water[0], R.water[1], R.water[2], R.water[3], R.water[4]],
  red: [R.lacquer[0], R.lacquer[1], R.earth[2], R.lacquer[2], R.lacquer[3]],
  straw: [R.bark[3], R.wood[1], R.wood[2], R.sand[1], R.sand[2], R.sand[3]],
  moss: [R.bark[1], R.bark[2], R.foliage[2], R.bark[3], R.foliage[3], R.sand[1]],
  grey: [R.stone[0], R.stone[0], R.stone[1], R.stone[2], R.stone[3]],
};
const roofDark = (k: RoofKind) => ROOF[k][STRAWED.has(k) ? 1 : 0];

function roofPaint(kind: RoofKind, along: number, run: number, lit: number, edge: boolean): number {
  const ramp = ROOF[kind];
  if (edge) return pick(ramp, 3 + lit);
  if (TILED.has(kind)) {
    const lap = Math.floor(run) % 6;
    const roll = ((along % 5) + 5) % 5;
    if (!roll) return ramp[lap < 1 ? 0 : 1];
    return lap < 1 ? ramp[1] : roll === 1 && lap < 4 ? ramp[2 + lit] : roll === 4 ? ramp[lit] : ramp[1 + lit];
  }
  if (kind === "board" || kind === "grey") {
    const row = Math.floor(run / 5);
    return Math.floor(run) % 5 === 0 ? ramp[0] : pick(ramp, 1 + lit + (hash((along + row * 3) >> 2, row, 71) > 0.6 ? 1 : 0));
  }
  const straw = STRAWED.has(kind);
  const course = straw ? 8 : 4;
  const ragged = run + hash(along >> 1, 7, 9) * 3;
  if (ragged % course < 1.2) return ramp[lit];
  const strand = hash(along >> 1, Math.floor(ragged / course), 12);
  return pick(ramp, 1 + lit + (straw ? 1 : 0) + (strand > 0.78 ? 1 : strand < 0.2 ? -1 : 0));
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

/** Draws a small thing turned by an eighth: its length lies across the screen, or runs straight down it. Only boxes, fields, dots, lines and round solids turn along. */
export class Slant extends Pen {
  constructor(private readonly pen: Pen, private readonly across: boolean) {
    super(pen.c, false);
  }
  override at(x: number, y: number, z: number): [number, number] {
    return this.across ? [Math.round(x * Math.SQRT2), Math.round(y * Math.SQRT1_2 - z)] : [Math.round(-y * Math.SQRT2), Math.round(x * Math.SQRT1_2 - z)];
  }
  override cast(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    // Pieces of it, laid along the slanted way.
    const steps = Math.max(1, Math.round((x1 - x0) / 5));
    const half = Math.max(1, (y1 - y0) / 2);
    for (let i = 0; i < steps; i++) {
      const [t, e] = [x0 + ((i + 0.5) * (x1 - x0)) / steps, (y0 + y1) / 2];
      const [x, y] = this.across ? [(t + e) * Math.SQRT1_2, (e - t) * Math.SQRT1_2] : [(t - e) * Math.SQRT1_2, (t + e) * Math.SQRT1_2];
      this.pen.cast(x - half, y - half, z0, x + half, y + half, z1);
    }
  }
  override box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, ramp: Ramp, s: number, paint?: FacePaint): void {
    this.cast(x0, y0, z0, x1, y1, z1);
    const { across } = this;
    const face: Face = across ? "left" : "right";
    const slot = (f: Face, a: number, z: number) => paint?.(f, a, z) || pick(ramp, f === "top" ? s + 1 : f === "left" ? s : s - 1);
    // Width runs over the screen, depth down it.
    const [a0, a1, b0, b1] = across ? [x0, x1, y0, y1] : [-y1, -y0, x0, x1];
    for (let sx = Math.round(a0 * Math.SQRT2); sx < Math.round(a1 * Math.SQRT2); sx++) {
      const a = Math.min(a1 - 0.01, Math.max(a0, (sx + 0.5) / Math.SQRT2));
      const [top, edge] = [Math.round(b0 * Math.SQRT1_2), Math.round(b1 * Math.SQRT1_2)];
      for (let sy = top; sy < edge; sy++) {
        const b = Math.min(b1 - 0.01, Math.max(b0, (sy + 0.5) * Math.SQRT2));
        this.c.set(sx, sy - z1, across ? slot("top", Math.floor(a), Math.floor(b)) : slot("top", Math.floor(b), Math.floor(-a)));
      }
      for (let z = z0; z < z1; z++) this.c.set(sx, edge - z - 1, slot(face, across ? Math.floor(a) : Math.floor(-a), Math.floor(z)));
    }
  }
  override field(x0: number, x1: number, y0: number, y1: number, z: (x: number, y: number) => number, thick: number, paint: (x: number, y: number, down: number) => number): void {
    const { across } = this;
    const [a0, a1, b0, b1] = across ? [x0, x1, y0, y1] : [-y1, -y0, x0, x1];
    for (let b = b0; b < b1; b += 0.5)
      for (let sx = Math.round(a0 * Math.SQRT2); sx < a1 * Math.SQRT2; sx++) {
        const a = (sx + 0.5) / Math.SQRT2;
        const [x, y] = across ? [Math.floor(a), Math.floor(b)] : [Math.floor(b), Math.floor(-a)];
        const h = z(x, y);
        if (Number.isNaN(h)) continue;
        for (let d = thick - 1; d >= 0; d--) {
          const slot = paint(x, y, d);
          if (slot) this.c.set(sx, Math.floor(b * Math.SQRT1_2 - h) + d - 1, slot);
        }
      }
  }
}

/** The shadow of some solids. Each one is only looked at where its shadow can fall. */
function castShadow(solids: Solid[], w: number, h: number, ox: number, oy: number, flip: number, ax: number, ay: number) {
  const best = new Float32Array(w * h);
  const sides = [ax, ay];
  for (const s of solids) {
    // The ray towards the sun is a straight line, so each solid blocks one span of heights.
    const [x0, x1, y0, y1] = [0, 1].flatMap((i) => {
      const [p, q] = [sides[i] * s[2], sides[i] * s[5]];
      return [s[i] - Math.max(p, q), s[i + 3] - Math.min(p, q)];
    });
    const across = flip > 0 ? [x0 - y1, x1 - y0] : [y0 - x1, y1 - x0];
    const [left, right] = [Math.max(0, Math.floor(across[0]) + ox), Math.min(w - 1, Math.ceil(across[1]) + ox)];
    const [top, low] = [Math.max(0, Math.floor((x0 + y0) / 2) + oy), Math.min(h - 1, Math.ceil((x1 + y1) / 2) + oy)];
    for (let py = top; py <= low; py++)
      for (let px = left; px <= right; px++) {
        const [sx, sy] = [px - ox, py - oy];
        const x = sy + (flip * sx) / 2;
        const y = sy - (flip * sx) / 2;
        const [a, b, c, d] = [(s[0] - x) / ax, (s[3] - x) / ax, (s[1] - y) / ay, (s[4] - y) / ay];
        const span = Math.min(s[5], Math.max(a, b), Math.max(c, d)) - Math.max(s[2], Math.min(a, b), Math.min(c, d));
        const at = py * w + px;
        if (span > best[at]) best[at] = span;
      }
  }
  return bakeShadow(w, h, ox, oy, (x, y) => {
    const v = best[(y + oy) * w + x + ox];
    return v > 1.4 ? 3 : v > 0.2 ? 0 : -3;
  });
}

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
    : castShadow(solids, left + right + reach, down + (single ? UNIT / 2 : 0) + Math.ceil(o.height * 0.17) + 12, left, single ? UNIT / 2 + 10 : 8, flip, ax, ay);
  const glows: Glow[] = (o.lamps ?? []).map(([x, y, z, r]) => {
    const [gx, gy] = at(x, y, z);
    return { x: gx, y: gy, r };
  });
  return { key: o.key, footprint: [w, d], frames, shadow, glows, fps: o.fps };
}

