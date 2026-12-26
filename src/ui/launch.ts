import { chance, clamp, dither, ease, Opening, rgb, word } from "./opening";

const tones = (list: string) => list.split(" ").map((c) => word(rgb(c)));
/** From the ground up into the night above the sky. */
const SKY = tones("ffe193 f7c79a eba8bd c47db0 8c6ab4 5b62b4 3f5aa0 2f4a88 223a70 1b2c5a 161f46 131735");
const [CLOUD, SHADE, DEEP] = tones("f8fcff c8e0f3 94b8e0");
const [HULL, SIDE, DARK, RED, WINE, GLASS] = tones("fbf0d8 d4c5b2 7b86a2 cf4035 95243b a6d4b2");
const FLAME = tones("fff3c4 ffe193 fdb04e ee7440 cf4035");
const STARS = tones("fff3c4 cdeeb0 ffffff fbd3cc");

/** The flight above the clouds: the sky grows dark, clouds rush down, and a rocket climbs through them. */
export class Launch extends Opening {
  protected override puffs = tones("94b8e0 c8e0f3 e2f0f9 f8fcff");
  protected override rim = word(rgb("7fa3d4"));

  override paint(t: number, p: number): void {
    const { w, h, cells } = this;
    const size = Math.min(w, h * 1.1);
    const up = ease(clamp(p));
    for (let y = 0; y < h; y++) {
      // The horizon sinks away below the picture.
      const v = (1 - y / h) * 6 + up * 7 - 1;
      for (let x = 0; x < w; x++) cells[y * w + x] = SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(v + dither(x, y))))];
    }
    for (let n = 0; n < 90; n++) {
      if (chance(n + 200) > up * 1.6 - 0.1 || Math.sin(t * (1 + chance(n)) * 2 + n) < -0.8) continue;
      const y = Math.floor((chance(n + 400) * h + t * 5) % h);
      this.dot(Math.floor(chance(n + 300) * w), y, STARS[n % 4]);
    }
    this.drift(size, t, up, false);
    this.rocket(size, t, up);
    this.drift(size, t, up, true);
  }

  /** Clouds pass on their way down, the near ones in front of the rocket. */
  private drift(size: number, t: number, up: number, near: boolean): void {
    const { w, h } = this;
    const count = near ? 4 : 9;
    for (let n = 0; n < count; n++) {
      const s = n + (near ? 50 : 0);
      const pace = (near ? 0.42 : 0.16) * (0.7 + chance(s) * 0.6);
      const go = (chance(s + 20) + t * pace) % 1;
      const wide = size * (near ? 0.2 : 0.1) * (0.7 + chance(s + 40) * 0.7);
      const cx = near ? (n % 2 ? w * (0.84 + chance(s + 60) * 0.2) : w * (0.16 - chance(s + 60) * 0.2)) : chance(s + 60) * w;
      const cy = go * (h + wide * 2) - wide;
      if (chance(s + 80) > 1.15 - up * 0.35) continue;
      for (let q = 0; q < 5; q++) {
        const [bx, by, r] = [cx + (q - 2) * wide * 0.42, cy + Math.sin(q * 2.1 + s) * wide * 0.08, wide * (0.42 - Math.abs(q - 2) * 0.09)];
        for (let y = Math.floor(by - r); y <= by + r * 0.6; y++)
          for (let x = Math.floor(bx - r); x <= bx + r; x++) {
            const d = Math.hypot(x - bx, y - by) / r;
            if (d < 1) this.dot(x, y, y > by + r * 0.3 ? DEEP : d + dither(x, y) * 0.25 > 0.95 || y > by + r * 0.05 ? SHADE : CLOUD);
          }
      }
    }
  }

  private rocket(size: number, t: number, up: number): void {
    const { w, h } = this;
    const k = Math.max(1, size / 150);
    const cx = w / 2 + Math.sin(t * 1.7) * k * 1.4;
    // It lifts off from the lower edge and then hangs in the middle while the sky goes by.
    const cy = h * (0.72 - Math.min(1, up * 2.2) * 0.26) + Math.sin(t * 2.3) * k;
    const half = (v: number) => (v < 0.34 ? Math.sin((v / 0.34) * Math.PI * 0.5) * 8 : v < 0.86 ? 8 : 8 - (v - 0.86) * 14);
    const long = 46;
    // Fire first, so that the hull covers its root.
    for (let y = 0; y < 34 * k; y++) {
      const v = y / (34 * k);
      const wide = (6 - v * 5.4) * k * (0.8 + Math.sin(t * 40 + y) * 0.14);
      for (let x = -Math.ceil(wide); x <= wide; x++) {
        if (v > 0.55 && dither(Math.round(cx + x), y + Math.floor(t * 60)) < (v - 0.55) * 2) continue;
        this.dot(Math.round(cx + x), Math.round(cy + (long / 2 - 2) * k + y), FLAME[Math.min(4, Math.floor(v * 3.4 + (Math.abs(x) / (wide + 0.1)) * 1.6))]);
      }
    }
    for (let y = 0; y < long * k; y++) {
      const v = y / (long * k);
      const wide = half(v) * k;
      const row = Math.round(cy - (long / 2) * k + y);
      const fin = v > 0.62 ? (v - 0.62) * 26 * k : 0;
      for (let x = -Math.ceil(wide + fin); x <= wide + fin; x++) {
        const a = Math.abs(x);
        if (a > wide) this.dot(Math.round(cx + x), row, x < 0 ? RED : WINE);
        else this.dot(Math.round(cx + x), row, v < 0.2 ? (x > wide * 0.3 ? WINE : RED) : v > 0.94 ? DARK : (v > 0.6 && v < 0.65) || (v > 0.26 && v < 0.28) ? RED : x > wide * 0.45 ? SIDE : HULL);
      }
    }
    // A round window with somebody at it.
    const [wx, wy, r] = [cx - k, cy - 5 * k, 4 * k];
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      if (d <= 1) this.dot(Math.round(wx + x), Math.round(wy + y), d > 0.7 ? DARK : y > r * 0.05 && Math.abs(x) < r * 0.45 ? RED : GLASS);
    }
  }
}
