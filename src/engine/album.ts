/** Small pictures for the album of the town, light enough to travel with the save. */

const [W, H] = [208, 132];
/** Inks of a woodblock print, from the darkest to the paper. */
const INKS = [[39, 38, 72], [52, 82, 112], [149, 62, 62], [88, 122, 84], [204, 140, 84], [128, 168, 172], [232, 196, 140], [246, 232, 204]];

/** A photo, or a print in a few inks with dark outlines. */
export function snapshot(from: HTMLCanvasElement, art: boolean): string | null {
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const g = c.getContext("2d", { willReadFrequently: art });
  if (!g || !from.width || !from.height) return null;
  // The middle of the screen, as wide as the picture allows.
  const k = Math.min(from.width / W, from.height / H) * 0.86;
  const [w, h] = [W * k, H * k];
  g.imageSmoothingQuality = "high";
  g.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, W, H);
  if (art) print(g);
  const small = c.toDataURL("image/webp", art ? 0.7 : 0.62);
  // Some browsers cannot write this kind and hand over a large one instead.
  return small.startsWith("data:image/webp") ? small : c.toDataURL("image/jpeg", 0.62);
}

function print(g: CanvasRenderingContext2D): void {
  const img = g.getImageData(0, 0, W, H);
  const { data } = img;
  const grey = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const edge = Math.abs(grey[i] - (x < W - 1 ? grey[i + 1] : grey[i])) + Math.abs(grey[i] - (y < H - 1 ? grey[i + W] : grey[i]));
      // The sky and the sea fade into the paper at the top, as printers do by hand.
      const fade = Math.max(0, 1 - y / 26) * 90 + 14;
      const [r, b, s] = [data[i * 4] + fade, data[i * 4 + 1] + fade, data[i * 4 + 2] + fade];
      let best = INKS[0];
      let least = Infinity;
      for (const q of INKS) {
        const d = (q[0] - r) ** 2 + (q[1] - b) ** 2 + (q[2] - s) ** 2;
        if (d < least) [least, best] = [d, q];
      }
      const ink = edge > 62 ? INKS[0] : best;
      const rim = x < 4 || y < 4 || x >= W - 4 || y >= H - 4 ? INKS[7] : ink;
      for (let q = 0; q < 3; q++) data[i * 4 + q] = rim[q];
    }
  // The seal of the artist.
  for (let y = H - 22; y < H - 10; y++)
    for (let x = W - 20; x < W - 10; x++) {
      const i = (y * W + x) * 4;
      const mark = (x + y) % 5 === 0 || x === W - 15;
      const c = mark ? INKS[7] : [180, 48, 48];
      for (let q = 0; q < 3; q++) data[i + q] = c[q];
    }
  g.putImageData(img, 0, 0);
}
