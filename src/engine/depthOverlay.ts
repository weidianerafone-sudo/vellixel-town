import { ratio } from "./camera";
import type { Box, DepthOrder, Rect } from "./depth";

export interface DepthView {
  /** World pixel at the top left of the view, and screen pixels per world pixel. */
  left: number;
  top: number;
  scale: number;
  sorted: DepthOrder;
  objects: { index: number; name: string; box: Box; lift: number }[];
  covers: Rect[];
  movers: { x: number; y: number }[];
  /** Pairs drawn the wrong way round on the whole island, checked against what is on screen. */
  errors: [number, number][];
  toPixel: (x: number, y: number) => { x: number; y: number };
}

const FONT = "11px system-ui, sans-serif";
const INK = "#232241";
const PAPER = "#fbf0d8";

/** Draws the sort order over the island: footprints, order numbers, terrain covers and the stack under the pointer. */
export class DepthOverlay {
  private canvas = document.createElement("canvas");
  private pointer: { x: number; y: number } | null = null;
  private abort = new AbortController();

  constructor(private host: HTMLElement) {
    this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    this.canvas.dataset.overlay = "depth";
    host.appendChild(this.canvas);
    const o = { signal: this.abort.signal };
    host.addEventListener("pointermove", (e) => {
      const r = host.getBoundingClientRect();
      this.pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    }, o);
    host.addEventListener("pointerleave", () => (this.pointer = null), o);
  }

  draw(v: DepthView): void {
    const dpr = ratio();
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const { canvas } = this;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const g = canvas.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.font = FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const sx = (x: number) => (x - v.left) * v.scale;
    const sy = (y: number) => (y - v.top) * v.scale;

    const wrong = new Set(v.errors.flat());
    const list = [...v.objects].sort((a, b) => v.sorted.rank[a.index] - v.sorted.rank[b.index]);
    const under = this.pointer ? new Set(v.sorted.under(this.pointer.x / v.scale + v.left, this.pointer.y / v.scale + v.top)) : new Set<number>();

    g.lineWidth = 1;
    for (const c of v.covers) {
      g.fillStyle = "rgba(253, 176, 78, 0.55)";
      g.fillRect(sx(c.x), sy(c.y), c.w * v.scale, c.h * v.scale);
    }

    const label = (text: string, x: number, y: number, fill: string, ink: string) => {
      const half = g.measureText(text).width / 2 + 3;
      g.fillStyle = fill;
      g.fillRect(Math.round(x - half), Math.round(y - 7), Math.ceil(half * 2), 14);
      g.fillStyle = ink;
      g.fillText(text, x, y + 0.5);
    };
    list.forEach((o, i) => {
      const { x0, y0, x1, y1 } = o.box;
      const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => v.toPixel(x, y));
      const hot = under.has(o.index);
      g.beginPath();
      corners.forEach((c, k) => (k ? g.lineTo(sx(c.x), sy(c.y - o.lift)) : g.moveTo(sx(c.x), sy(c.y - o.lift))));
      g.closePath();
      // Cool at the back, warm at the front.
      const t = list.length > 1 ? i / (list.length - 1) : 0;
      const tint = `hsl(${Math.round(220 - 200 * t)} 85% 72%)`;
      g.strokeStyle = wrong.has(o.index) ? "#ff2020" : hot ? PAPER : tint;
      g.lineWidth = wrong.has(o.index) || hot ? 3 : 1.5;
      g.stroke();
      const front = corners[2];
      label(String(i + 1), sx(front.x), sy(front.y - o.lift), wrong.has(o.index) ? "#ff2020" : hot ? PAPER : tint, INK);
    });

    g.strokeStyle = PAPER;
    g.lineWidth = 1;
    for (const m of v.movers) g.strokeRect(Math.round(sx(m.x)) - 3.5, Math.round(sy(m.y)) - 3.5, 7 + v.scale, 7 + v.scale);

    const stack = list.map((o, i) => ({ ...o, n: i + 1 })).filter((o) => under.has(o.index)).reverse();
    const lines = [
      `${list.length} objects in view, ${v.errors.length} wrong pairs on the island`,
      `${v.covers.length} terrain covers, ${v.movers.length} petals sorted in`,
      stack.length ? "Under the pointer, front to back:" : "Point at something to list its stack",
      ...stack.slice(0, 12).map((o) => `${o.n}  ${o.name}`),
      ...(stack.length > 12 ? [`and ${stack.length - 12} more`] : []),
    ];
    g.font = "13px system-ui, sans-serif";
    g.textAlign = "left";
    const wide = Math.max(...lines.map((l) => g.measureText(l).width)) + 24;
    g.fillStyle = INK;
    g.fillRect(16, 52, wide, lines.length * 18 + 14);
    g.fillStyle = PAPER;
    lines.forEach((l, i) => g.fillText(l, 28, 68 + i * 18));
  }

  destroy(): void {
    this.abort.abort();
    this.canvas.remove();
  }
}
