import type { Realm } from "../joy/goods";

/** Size of the backdrop in its own pixels. It is shown twice as large. */
export const [SCENE_W, SCENE_H] = [250, 160];
/** Where the ground begins. */
const HORIZON = 54;

const hash = (x: number, y: number) => {
  let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

interface Look { sky: string[]; far: string; near: string; ground: string[]; tuft: string }
const LOOKS: Record<Realm, Look> = {
  1: { sky: ["#2a2f63", "#3f4a86", "#7a5f8f", "#d98a7b"], far: "#4a4576", near: "#2f3158", ground: ["#5f8a43", "#4f793f", "#42683c"], tuft: "#7ba845" },
  2: { sky: ["#1d1540", "#35246b", "#5a3a90", "#8a5cb0"], far: "#472f7a", near: "#2b1d55", ground: ["#3a6b7a", "#325c70", "#2a4c62"], tuft: "#6fd0c0" },
  3: { sky: ["#4a6fb0", "#6c95cc", "#a5c4e6", "#f3dfe0"], far: "#b9d2ee", near: "#e6f0fa", ground: ["#d3e6f5", "#bdd6ec", "#a5c3e0"], tuft: "#ffffff" },
  4: { sky: ["#0d1438", "#13285a", "#1b4478", "#27688c"], far: "#16315f", near: "#0f2148", ground: ["#2b6a78", "#24586c", "#1d475d"], tuft: "#e0785f" },
};

/** Paints the place where the beast of a world is met. */
export function paintScene(ctx: CanvasRenderingContext2D, realm: Realm): void {
  const look = LOOKS[realm];
  const dot = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  for (let y = 0; y < SCENE_H; y++)
    for (let x = 0; x < SCENE_W; x++) {
      const bands = y < HORIZON ? look.sky : look.ground;
      const v = y < HORIZON ? (y / HORIZON) * (bands.length - 1) : ((y - HORIZON) / (SCENE_H - HORIZON)) * (bands.length - 1);
      const i = Math.min(bands.length - 1, Math.floor(v) + (v % 1 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0));
      dot(x, y, 1, 1, bands[i]);
    }
  if (realm !== 3) for (let i = 0; i < 40; i++) dot(hash(i, 1) * SCENE_W, hash(i, 2) * 36, 1, 1, realm === 4 ? "#5fa8b8" : "#fffaf0");
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y));
      dot(cx - w, cy + y, w * 2 + 1, 1, c);
    }
  };
  if (realm === 1) disc(200, 16, 8, "#ffe9b0");
  if (realm === 2) { disc(196, 15, 9, "#c9a6f0"); disc(216, 25, 4, "#8fe0d8"); }
  if (realm === 3) { disc(204, 17, 10, "#fff3c2"); disc(204, 17, 7, "#ffe193"); }
  // Rows of hills, clouds or trenches.
  for (const [k, tall, colour] of [[0.05, 16, look.far], [0.09, 9, look.near]] as const)
    for (let x = 0; x < SCENE_W; x++) {
      const h = Math.round(tall * (0.6 + 0.4 * Math.sin(x * k + tall)) + 3 * Math.sin(x * k * 2.7));
      dot(x, HORIZON - h, 1, h, colour);
    }
  const roof = (x: number, y: number, w: number, c: string) => { dot(x - 1, y, w + 2, 1, c); dot(x + 1, y - 1, w - 2, 1, c); dot(x + 2, y - 2, w - 4, 1, c); };
  if (realm === 1)
    for (const [x, floors, w] of [[28, 4, 14], [54, 1, 16], [172, 1, 14], [222, 2, 18]]) {
      for (let f = 0; f < floors; f++) { const y = HORIZON - 7 * (f + 1); const q = w - f * 2; dot(x + f, y + 2, q, 5, "#1e2145"); dot(x + f + 3, y + 4, 2, 2, "#ffc65c"); dot(x + f + q - 5, y + 4, 2, 2, "#ffc65c"); roof(x + f, y + 1, q, "#8a3340"); }
    }
  if (realm === 2)
    for (const [x, h] of [[24, 26], [34, 16], [60, 12], [176, 14], [224, 28], [234, 18]]) {
      for (let y = 0; y < h; y++) { const w = Math.min(4, 1 + (y >> 2)); dot(x - w, HORIZON - h + y, w, 1, "#8fe0d8"); dot(x, HORIZON - h + y, w, 1, "#4f9fb8"); }
    }
  if (realm === 3)
    for (const [x, y, w] of [[10, 20, 34], [58, 9, 22], [150, 24, 28], [214, 40, 40], [30, 46, 60]]) { dot(x, y, w, 4, "#ffffff"); dot(x + 4, y - 3, w - 12, 3, "#ffffff"); dot(x + 9, y - 5, w - 22, 2, "#ffffff"); dot(x + 2, y + 4, w - 4, 1, "#c3d8ee"); }
  if (realm === 4) {
    for (const x of [18, 26, 58, 180, 216, 230]) { const h = 14 + Math.floor(hash(x, 5) * 22); for (let y = 0; y < h; y++) dot(x + Math.round(Math.sin(y * 0.35 + x) * 2), HORIZON - y, 2, 1, y % 5 < 2 ? "#3f9a7a" : "#2c7568"); }
    for (const [x, r] of [[40, 10], [200, 13]]) { for (let y = 0; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); dot(x - w, HORIZON - y, w * 2, 1, "#3f86a8"); dot(x - w, HORIZON - y, 1, 1, "#a8e0ea"); dot(x + w - 1, HORIZON - y, 1, 1, "#a8e0ea"); } dot(x - 3, HORIZON - 5, 6, 5, "#ffc65c"); }
    for (let i = 0; i < 16; i++) dot(hash(i, 8) * SCENE_W, hash(i, 9) * 50, 2, 2, "#5fa8b8");
  }
  for (let i = 0; i < 90; i++) {
    const [x, y] = [hash(i, 3) * SCENE_W, HORIZON + 3 + hash(i, 4) * (SCENE_H - HORIZON - 4)];
    dot(x, y, 2, 1, look.tuft);
    dot(x + (i % 2), y - 1, 1, 1, look.tuft);
  }
}
