import { chance, clamp, dither, ease, Opening, rgb, word } from "./opening";

const tones = (list: string) => list.split(" ").map((c) => word(rgb(c)));
/** From the far end of the tunnel out to its rim. */
const DEEP = tones("fff3c4 e3f7cf a8e6c4 6cc4b8 4a86b8 5a5cb0 6a42a0 532f82 3a2264 28184a 1b1236 131129");
const STARS = tones("fff3c4 cdeeb0 e0a6ec fbd3cc");
const [RED, DARK, CAP, GLOW] = tones("cf4035 95243b 33305a ffe193");
const [BODY, WING, BELLY] = tones("2f5a78 4a9296 a8e6c4");

/** The way through the magic gate: rings of light, stars that rush past, a row of red gates, and a dragon that comes along. */
export class Voyage extends Opening {
  protected override puffs = tones("7444a6 9a62c8 c79ae6 f0dcfa");
  protected override rim = word(rgb("472a74"));

  override paint(t: number, p: number): void {
    const { w, h, cells } = this;
    const [cx, cy] = [w * 0.5 + Math.sin(t * 0.7) * w * 0.02, h * 0.46 + Math.cos(t * 0.9) * h * 0.015];
    const size = Math.min(w, h * 1.25);
    // The light at the end comes closer.
    const near = 0.05 + ease(p) * 0.16;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [dx, dy] = [(x - cx) / size, ((y - cy) * 1.12) / size];
      const d = Math.sqrt(dx * dx + dy * dy) + 1e-4;
      const depth = Math.log(d);
      const turn = Math.atan2(dy, dx);
      // Two arms wind around each other and run outwards.
      const swirl = Math.sin(turn * 3 + depth * 5 - t * 3.2) * 0.55 + Math.sin(turn * 5 - depth * 9 + t * 4.1) * 0.35;
      const v = d < near ? (d / near) * 1.6 : 1.6 + ((d - near) / (0.82 - near)) * 9.6 + swirl * Math.min(1.5, (d - near) * 14);
      cells[y * w + x] = DEEP[Math.max(0, Math.min(DEEP.length - 1, Math.floor(v + dither(x, y))))];
    }
    this.rush(cx, cy, size, t, near);
    this.gates(cx, cy, size, t, near);
    this.dragon(cx, cy, size, t);
  }

  /** Stars as short streaks that grow on their way out. */
  private rush(cx: number, cy: number, size: number, t: number, near: number): void {
    for (let n = 0; n < 90; n++) {
      const go = (chance(n) + t * (0.22 + chance(n + 100) * 0.25)) % 1;
      const a = chance(n + 200) * Math.PI * 2 + go * 0.5;
      const from = near + go * go * 0.85;
      const long = Math.max(1, Math.round(go * go * size * 0.05));
      for (let i = 0; i < long; i++) this.dot(Math.round(cx + Math.cos(a) * (from * size + i)), Math.round(cy + Math.sin(a) * (from * size + i) * 0.9), STARS[n % 4]);
    }
  }

  /** Red gates stand one behind the other and glide past. */
  private gates(cx: number, cy: number, size: number, t: number, near: number): void {
    const list = Array.from({ length: 5 }, (_, n) => (n / 5 + t * 0.16) % 1).sort((a, b) => a - b);
    for (const go of list) {
      const s = near * 0.7 + go * go * go * 1.25;
      const high = Math.round(size * s);
      if (high < 6) continue;
      const thick = Math.max(1, Math.round(high * 0.075));
      const half = Math.round(high * 0.5);
      const top = Math.round(cy - high * 0.52);
      const base = Math.round(cy + high * 0.62);
      const left = Math.round(cx) - half;
      const veil = clamp((go - 0.82) * 6);
      const put = (x: number, y: number, a: number, b: number, c: number) => {
        for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (dither(x + i, y + j) >= veil) this.dot(x + i, y + j, c);
      };
      for (const side of [0, 1]) {
        const x = left + side * (half * 2 - thick);
        put(x, top, thick, base - top, RED);
        put(x + (side ? 0 : thick - Math.max(1, thick >> 2)), top, Math.max(1, thick >> 2), base - top, DARK);
        put(x - (thick >> 2), base - thick, thick + (thick >> 1), thick, CAP);
      }
      put(left - thick, top + thick * 3, half * 2 + thick * 2, thick, RED);
      put(left - thick, top + thick * 4 - Math.max(1, thick >> 2), half * 2 + thick * 2, Math.max(1, thick >> 2), DARK);
      put(Math.round(cx) - (thick >> 1), top + thick, thick, thick * 2, GLOW);
      put(left - thick * 2, top, half * 2 + thick * 4, thick, RED);
      // The beam at the top turns up at both ends.
      for (let i = 0; i < half * 2 + thick * 6; i++) {
        const u = Math.abs(i / (half * 2 + thick * 6) - 0.5) * 2;
        put(left - thick * 3 + i, top - thick - Math.round(u * u * thick * 1.2), 1, thick, CAP);
      }
    }
  }

  /** A long dragon winds around the light. */
  private dragon(cx: number, cy: number, size: number, t: number): void {
    const r = size * 0.235;
    const at = (i: number): [number, number] => {
      const a = t * 1.15 - i * 0.052;
      return [cx + Math.cos(a) * (r + Math.sin(a * 3) * size * 0.02), cy + Math.sin(a) * r * 0.82 + Math.sin(i * 0.42 - t * 5) * size * 0.008];
    };
    const scale = size / 150;
    for (let i = 38; i >= 0; i--) {
      const [x, y] = at(i);
      const wide = Math.max(1, Math.round((i < 3 ? 3.2 : 3 * (1 - i / 40)) * scale));
      const [nx, ny] = at(i - 1);
      const out = Math.atan2(y - cy, x - cx);
      if (i % 3 === 0 && i > 2) for (let j = 0; j < wide + 1; j++) this.dot(Math.round(x + Math.cos(out) * (wide * 0.7 + j * 0.6)), Math.round(y + Math.sin(out) * (wide * 0.7 + j * 0.6)), GLOW);
      this.disc(x, y, wide, i % 4 < 2 ? WING : BODY);
      this.disc(x - Math.cos(out) * wide * 0.4, y - Math.sin(out) * wide * 0.4, Math.max(1, wide >> 1), BELLY);
      if (i === 0) {
        const go = Math.atan2(ny - y, nx - x);
        const [hx, hy] = [x + Math.cos(go) * 4 * scale, y + Math.sin(go) * 4 * scale];
        this.disc(hx, hy, Math.round(2.2 * scale), WING);
        for (const side of [-1, 1]) {
          // Horns lie back, whiskers trail beside the snout.
          for (let j = 0; j < 6 * scale; j++) this.dot(Math.round(x - Math.cos(go + side * 0.5) * j), Math.round(y - Math.sin(go + side * 0.5) * j), GLOW);
          for (let j = 0; j < 7 * scale; j++) this.dot(Math.round(hx - Math.cos(go + side * (1 + Math.sin(t * 6 - j * 0.4) * 0.2)) * j), Math.round(hy - Math.sin(go + side * (1 + Math.sin(t * 6 - j * 0.4) * 0.2)) * j), BELLY);
        }
        this.disc(x + Math.cos(go + 1.2) * 1.6 * scale, y + Math.sin(go + 1.2) * 1.6 * scale, Math.max(1, Math.round(0.7 * scale)), STARS[0]);
      }
    }
  }

  private disc(cx: number, cy: number, r: number, c: number): void {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.dot(Math.round(cx + x), Math.round(cy + y), c);
  }
}
