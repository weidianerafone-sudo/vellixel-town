import { chance, clamp, dither, ease, Opening, rgb, word } from "./opening";

const tones = (list: string) => list.split(" ").map((c) => word(rgb(c)));
/** From the surface down to the floor. */
const SEA = tones("bdf0e0 8fc6d8 6cbbd0 4283ba 3a6a9e 2f5198 21417c 1c3468 172a5e 131f50 101a45 0b1030");
const [HULL, SIDE, DARK, GLASS, LIT, RED] = tones("fdb04e d9823e 6b4034 bdf0e0 ffe193 cf4035");
const BUBBLE = tones("e2f0f9 bdf0e0 6cbbd0");
const WEED = tones("1f4a66 2b6577 3f8486");
const CORAL = tones("8a3560 c9566a f08a7c");
const FISH = tones("f08a7c ffe193 a6d4b2");

/** The dive to the domes: light fades, fish pass, and a submarine sinks between bubbles until the lamps of the town come up. */
export class Dive extends Opening {
  protected override puffs = tones("3a6a9e 6cbbd0 bdf0e0 f8fcff");
  protected override rim = word(rgb("21417c"));

  override paint(t: number, p: number): void {
    const { w, h, cells } = this;
    const size = Math.min(w, h * 1.1);
    const down = ease(clamp(p));
    for (let y = 0; y < h; y++) {
      const v = (y / h) * 4.6 + down * 7;
      for (let x = 0; x < w; x++) {
        // Beams of sunlight reach in from the left, until it is too deep for them.
        const beam = Math.sin((x + y * 0.55) * 0.045 + Math.sin(t * 0.5) * 0.6) > 0.72 - down * 0.1 ? 1.3 * (1 - down * 1.25) * (1 - y / h) : 0;
        cells[y * w + x] = SEA[Math.max(0, Math.min(SEA.length - 1, Math.floor(v - Math.max(0, beam) + dither(x, y))))];
      }
    }
    this.school(t, size);
    this.floor(size, t, down);
    this.sub(size, t, down);
    for (let n = 0; n < 46; n++) {
      const pace = 0.08 + chance(n) * 0.16;
      const y = Math.floor(h - ((chance(n + 20) + t * pace) % 1) * (h + 10));
      const x = Math.floor(chance(n + 60) * w + Math.sin(t * 2 + n) * 3);
      const big = chance(n + 90) > 0.6;
      const c = BUBBLE[n % 3];
      if (!big) this.dot(x, y, c);
      else for (const [a, b] of [[1, 0], [2, 0], [0, 1], [3, 1], [0, 2], [3, 2], [1, 3], [2, 3]]) this.dot(x + a, y + b, c);
    }
  }

  private school(t: number, size: number): void {
    const { w, h } = this;
    for (let g = 0; g < 4; g++) {
      const way = g % 2 ? 1 : -1;
      const x0 = ((chance(g + 5) + t * 0.05 * way + 4) % 1) * (w + 60) - 30;
      const y0 = h * (0.15 + chance(g + 9) * 0.6);
      for (let i = 0; i < 7; i++) {
        const [x, y] = [Math.floor(x0 + chance(g * 9 + i) * size * 0.2), Math.floor(y0 + chance(g * 7 + i + 40) * size * 0.1 + Math.sin(t * 4 + i) * 1.5)];
        const c = FISH[g % 3];
        for (let q = 0; q < 4; q++) this.dot(x + q * way, y, c);
        this.dot(x + way, y - 1, c);
        this.dot(x - way, y - 1, c);
        this.dot(x - way, y + 1, c);
      }
    }
  }

  /** The floor rises into the picture, with corals, weeds and the lit domes of the town. */
  private floor(size: number, t: number, down: number): void {
    const { w, h } = this;
    const rise = clamp((down - 0.35) / 0.65);
    if (!rise) return;
    const top = (x: number) => h - rise * size * (0.13 + Math.sin(x * 0.03) * 0.02 + Math.sin(x * 0.011 + 2) * 0.03);
    for (const [at, r, n] of [[0.18, 0.13, 1], [0.82, 0.16, 2], [0.62, 0.09, 3]]) {
      const [cx, rad] = [w * at, size * r];
      const base = top(cx) + 3;
      for (let y = -rad; y <= 0; y++) for (let x = -rad; x <= rad; x++) {
        const d = Math.hypot(x, y) / rad;
        if (d > 1) continue;
        const [px, py] = [Math.floor(cx + x), Math.floor(base + y)];
        // Houses with lit windows below the glass.
        const col = Math.floor((x + rad) / Math.max(4, rad * 0.24));
        const high = rad * (0.25 + chance(col + n * 17) * 0.45) * (1 - Math.abs(x / rad) * 0.7);
        if (d > 0.94 || (d > 0.78 && x < -rad * 0.3 && y < -rad * 0.4 && dither(px, py) > 0.4)) this.dot(px, py, GLASS);
        else if (-y < high) this.dot(px, py, px % 3 === 0 && py % 4 < 2 && chance(col * 31 + py) > 0.3 ? LIT : SEA[8]);
        else if (dither(px, py) > 0.78) this.dot(px, py, SEA[6]);
      }
    }
    for (let x = 0; x < w; x++) {
      const y0 = Math.floor(top(x));
      for (let y = y0; y < h; y++) this.dot(x, y, y - y0 < 2 ? WEED[2] : dither(x, y) > 0.6 ? WEED[1] : WEED[0]);
      if (chance(x + 700) > 0.86) {
        const tall = Math.floor(size * 0.03 + chance(x + 900) * size * 0.09);
        const c = chance(x + 800) > 0.6 ? CORAL : WEED;
        for (let q = 0; q < tall; q++) this.dot(Math.floor(x + Math.sin(q * 0.35 + t * 1.6 + x) * 1.4), y0 - q, c[Math.min(2, Math.floor((q / tall) * 3))]);
      }
    }
  }

  private sub(size: number, t: number, down: number): void {
    const { w, h } = this;
    const k = Math.max(1, size / 150);
    const cx = w * 0.5 + Math.sin(t * 0.9) * k * 3;
    const cy = h * (0.36 + Math.min(1, down * 1.3) * 0.16) + Math.sin(t * 1.4) * k * 1.6;
    // The beam of its lamp.
    for (let x = 0; x < 62 * k; x++) {
      const wide = (3 + x * 0.24) * (1 - x / (150 * k));
      for (let y = -wide; y <= wide; y++) {
        const [px, py] = [Math.floor(cx + 27 * k + x), Math.floor(cy + 3 * k + y + x * 0.16)];
        if (dither(px, py) > 0.55 + (x / (62 * k)) * 0.45) this.dot(px, py, LIT);
      }
    }
    const put = (x0: number, y0: number, x1: number, y1: number, c: number) => {
      for (let y = Math.round(y0 * k); y < Math.round(y1 * k); y++) for (let x = Math.round(x0 * k); x < Math.round(x1 * k); x++) this.dot(Math.floor(cx) + x, Math.floor(cy) + y, c);
    };
    put(-6, -21, 6, -11, HULL);
    put(3, -21, 6, -11, SIDE);
    put(-2, -29, 0, -21, DARK);
    put(-2, -30, 5, -28, DARK);
    for (let y = -13 * k; y <= 13 * k; y++) for (let x = -29 * k; x <= 29 * k; x++) {
      const d = Math.abs(x / (29 * k)) ** 2.6 + Math.abs(y / (13 * k)) ** 2.6;
      if (d > 1) continue;
      const v = y / (13 * k);
      this.dot(Math.floor(cx + x), Math.floor(cy + y), d > 0.93 ? DARK : v > 0.5 ? SIDE : v > 0.32 && v < 0.42 ? RED : HULL);
    }
    for (const x of [-14, -1, 12]) for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) {
      const d = Math.hypot(a, b);
      if (d <= 5) put(x + a * 0.96, -2 + b * 0.96, x + a * 0.96 + 1.2, -2 + b * 0.96 + 1.2, d > 3.7 ? DARK : GLASS);
    }
    const turn = Math.sin(t * 22);
    put(-33, -1.5, -28, 1.5, DARK);
    put(-36, -9 * Math.abs(turn) - 1, -33, 9 * Math.abs(turn) + 1, RED);
    put(25, 1, 29, 6, LIT);
  }
}
