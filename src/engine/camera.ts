import { useIsland, ZOOMS } from "../state/store";

export interface Point {
  x: number;
  y: number;
}

/** Steps of zoom for one notch of a mouse wheel. About three notches make a step. */
const NOTCH = 0.34;
/** A scroll that stops for this long comes to rest on a whole step. */
const REST_MS = 170;
/** CSS pixels that bars cover, so the whole island fits between them. */
const BARS = 150;
/** Where there is room to spare, the island also stays clear of the news at the top and the tools below. */
const [ABOVE, BELOW] = [290, 90];
/** Two steps closer together than this look the same. */
const APART = 1.3;

/** Keeps a view inside the world, and as it widens more and more around all of the land, with `before` and `after` left free if there is room. */
function clamp(v: number, view: number, size: number, from: number, to: number, before = 0, after = 0): number {
  const t = Math.max(0, Math.min(1, (view / (to - from) - 0.7) / 0.3));
  const inside = view >= size ? [size / 2, size / 2] : [view / 2, size - view / 2];
  const room = Math.max(0, view - to + from) / 2;
  const around = room ? [to - view / 2 + Math.min(room, after), from + view / 2 - Math.min(room, before)] : [(from + to) / 2, (from + to) / 2];
  const at = (i: 0 | 1) => inside[i] * (1 - t) + around[i] * t;
  return Math.max(at(0), Math.min(at(1), v));
}

/** Looks at the island in world pixels and turns screen positions into world ones. */
/** Points of the screen for each pixel that is drawn. Two on devices that cannot keep up, which stays sharp because the pixels are even. */
export const grain = { size: 1 };
/** Pixels of the picture for each pixel of the page. */
export const ratio = () => (window.devicePixelRatio || 1) / grain.size;

export class Camera {
  x = 0;
  y = 0;
  private vx = 0;
  private vy = 0;
  private held = false;
  /** Device pixels for each world pixel. At rest a whole number, 0.5, or what shows the whole island. */
  scale = 3;
  /** Zooms that look different on this screen, with their scales. */
  private steps: { zoom: number; scale: number }[] = [];
  private stepsFor = "";
  /** Part of the world that has land on it, in world pixels. */
  private land = { x0: 0, y0: 0, x1: 1, y1: 1 };
  /** Where the zoom is and where it is going, counted in steps. */
  private pos = 0;
  private goal = 0;
  private way = 0;
  private restAt = 0;
  private zoom = 0;
  /** Spot on screen that stays in place, in CSS pixels. Without it the centre does. */
  private pivot: Point | null = null;
  private width = 1;
  private height = 1;
  left = 0;
  top = 0;
  w = 1;
  h = 1;

  /** More room below the land, for what a menu covers there. */
  slack = 0;

  constructor(private canvas: HTMLElement) {}

  private get dpr(): number {
    return ratio();
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    if (this.steps.length) this.survey();
  }

  /** Sets what has to be in view at the widest zoom. */
  frame(land: { x0: number; y0: number; x1: number; y1: number }): void {
    this.land = land;
    this.survey();
  }

  /** Scale that shows all of the land. */
  private get whole(): number {
    const { x0, y0, x1, y1 } = this.land;
    const high = Math.max(this.height * 0.6, this.height - BARS * this.dpr);
    return Math.min((this.width * 0.97) / (x1 - x0), high / (y1 - y0));
  }

  /** Smallest scale the glide passes through, which sets how much island has to be drawn. */
  get widest(): number {
    return this.steps[Math.floor(Math.min(this.pos, this.goal) + 1e-6)].scale;
  }

  /** Lays out the zoom steps: from the whole island, by scales that keep pixels even, to the closest look. */
  private survey(): void {
    const { dpr, whole } = this;
    const key = [dpr, whole].join();
    if (this.stepsFor === key) return;
    this.stepsFor = key;
    const widest = this.zoom > 0 && this.goal === 0;
    const least = whole < 1 ? whole : Math.floor(whole);
    this.steps = [{ zoom: least / dpr, scale: least }];
    for (const scale of [0.25, 0.5, 1, ...ZOOMS.map((z) => Math.round(z * dpr))])
      if (scale > this.steps.at(-1)!.scale * APART || (this.steps.length > 1 && scale > this.steps.at(-1)!.scale)) this.steps.push({ zoom: scale / dpr, scale });
    this.zoom = 0;
    const s = useIsland.getState();
    // Turning a phone around keeps the whole island in view.
    s.set({ widest: this.steps[0].zoom, ...(widest ? { zoom: this.steps[0].zoom } : {}) });
    this.pos = this.goal = this.nearest(useIsland.getState().zoom);
  }

  private nearest(zoom: number): number {
    const off = (i: number) => Math.abs(Math.log(this.steps[i].zoom / zoom));
    return this.steps.reduce((best, _s, i) => (off(i) < off(best) ? i : best), 0);
  }

  /** Scale that a zoom of the interface leads to. */
  scaleOf(zoom: number): number {
    return this.steps[this.nearest(zoom)].scale;
  }

  private limit(step: number): number {
    return Math.max(0, Math.min(this.steps.length - 1, step));
  }

  /** Scale at a place between two steps. */
  private scaleAt(pos: number): number {
    const i = Math.min(this.steps.length - 2, Math.floor(pos));
    const [a, b] = [this.steps[i].scale, this.steps[i + 1].scale];
    return pos === i ? a : pos === i + 1 ? b : a * (b / a) ** (pos - i);
  }

  /** Moves the zoom along. */
  glide(dt: number): void {
    this.survey();
    const s = useIsland.getState();
    if (s.zoom !== this.zoom) {
      // Set from outside: at the start, or on a screen with another pixel size.
      const first = !this.zoom;
      this.goal = this.nearest(s.zoom);
      this.zoom = s.zoom;
      if (first) this.pos = this.goal;
    }
    if (this.restAt && performance.now() > this.restAt) {
      this.restAt = 0;
      const { way, goal } = this;
      this.goal = this.limit(way > 0 ? Math.ceil(goal - 0.3) : way < 0 ? Math.floor(goal + 0.3) : Math.round(goal));
    }
    const left = this.goal - this.pos;
    // The end keeps a little speed, so the picture is soon back on whole pixels.
    const move = Math.abs(left) * (1 - Math.exp(-8 * dt)) + 0.5 * dt;
    this.pos = s.still || move >= Math.abs(left) ? this.goal : this.pos + Math.sign(left) * move;
    this.setScale(this.scaleAt(this.pos));
    const { zoom } = this.steps[Math.round(this.goal)];
    if (zoom !== s.zoom && !this.restAt) {
      this.zoom = zoom;
      s.set({ zoom });
    }
  }

  private setScale(next: number): void {
    if (next === this.scale) return;
    const spot = this.pivot && this.toWorld(this.pivot.x, this.pivot.y);
    this.scale = next;
    if (!spot) return;
    const now = this.toWorld(this.pivot!.x, this.pivot!.y);
    this.x += spot.x - now.x;
    this.y += spot.y - now.y;
  }

  /** One whole step in or out from the centre. */
  zoomBy(by: number): void {
    this.pivot = null;
    this.restAt = 0;
    this.goal = this.limit(Math.round(this.goal) + by);
  }

  /** Part of a step for each bit of scrolling. `notches` is 1 for one click of the wheel. */
  scroll(notches: number, at: Point): void {
    this.pivot = at;
    this.way = Math.sign(notches);
    this.goal = this.limit(this.goal + Math.max(-1, Math.min(1, notches)) * NOTCH);
    this.restAt = performance.now() + REST_MS;
  }

  /** Two fingers moved apart by `ratio`: the picture follows them directly. */
  pinch(ratio: number, at: Point): void {
    this.pivot = at;
    this.way = 0;
    const want = this.scale * ratio;
    let i = 0;
    while (i < this.steps.length - 2 && this.steps[i + 1].scale < want) i++;
    const [a, b] = [this.steps[i].scale, this.steps[i + 1].scale];
    this.pos = this.goal = this.limit(i + Math.log(want / a) / Math.log(b / a));
    this.setScale(this.scaleAt(this.pos));
    this.restAt = performance.now() + REST_MS;
  }

  toWorld(clientX: number, clientY: number): Point {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: this.x + ((clientX - r.left) * this.dpr - this.width / 2) / this.scale,
      y: this.y + ((clientY - r.top) * this.dpr - this.height / 2) / this.scale,
    };
  }

  get grabbed(): boolean {
    return this.held;
  }

  grab(): void {
    this.held = true;
    this.vx = this.vy = 0;
  }

  drag(dx: number, dy: number): void {
    const [x, y] = [(dx * this.dpr) / this.scale, (dy * this.dpr) / this.scale];
    this.x -= x;
    this.y -= y;
    this.vx = -x * 30;
    this.vy = -y * 30;
  }

  drop(): void {
    this.held = false;
  }

  halt(): void {
    this.held = false;
    this.vx = this.vy = 0;
  }

  move(dt: number, kx: number, ky: number, world: { w: number; h: number }): void {
    const speed = 2700 / this.scale;
    this.vx = (this.vx + kx * speed * dt) * Math.exp(-6 * dt);
    this.vy = (this.vy + ky * speed * dt) * Math.exp(-6 * dt);
    if (!this.held) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }
    this.w = this.width / this.scale;
    this.h = this.height / this.scale;
    const { x0, y0, x1, y1 } = this.land;
    this.x = clamp(this.x, this.w, world.w, x0, x1);
    const y = clamp(this.y, this.h, world.h, y0, y1, (ABOVE * this.dpr) / this.scale, (BELOW * this.dpr) / this.scale);
    this.y = Math.max(y, Math.min(y + (this.slack * this.dpr) / this.scale, this.y));
    // The view starts on a whole screen pixel, so the picture does not shimmer while it moves.
    this.left = Math.round((this.x - this.w / 2) * this.scale) / this.scale;
    this.top = Math.round((this.y - this.h / 2) * this.scale) / this.scale;
  }
}
