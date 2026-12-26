import { useIsland, ZOOMS } from "../state/store";

export interface Point {
  x: number;
  y: number;
}

/** Steps of zoom for one notch of a mouse wheel. About three notches make a step. */
const NOTCH = 0.34;
/** A scroll that stops for this long comes to rest on a whole step. */
const REST_MS = 170;

/** Looks at the island in world pixels and turns screen positions into world ones. */
export class Camera {
  x = 0;
  y = 0;
  private vx = 0;
  private vy = 0;
  private held = false;
  /** Device pixels for each world pixel. 0.5 or a whole number at rest, anything between while a zoom glides. */
  scale = 3;
  /** Zooms that look different on this screen, with their scales. */
  private steps: { zoom: number; scale: number }[] = [];
  private stepsFor = 0;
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

  constructor(private canvas: HTMLElement) {}

  private get dpr(): number {
    return window.devicePixelRatio || 1;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  /** Smallest scale the glide passes through, which sets how much island has to be drawn. */
  get widest(): number {
    return this.steps[Math.floor(Math.min(this.pos, this.goal) + 1e-6)].scale;
  }

  private survey(): void {
    if (this.stepsFor === this.dpr) return;
    this.stepsFor = this.dpr;
    this.steps = [];
    for (const zoom of ZOOMS) {
      const raw = zoom * this.dpr;
      const scale = raw < 0.8 ? 0.5 : Math.round(raw);
      if (this.steps.at(-1)?.scale !== scale) this.steps.push({ zoom, scale });
    }
    this.zoom = 0;
  }

  private nearest(zoom: number): number {
    return this.steps.reduce((best, s, i) => (Math.abs(s.zoom - zoom) < Math.abs(this.steps[best].zoom - zoom) ? i : best), 0);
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
    const clamp = (v: number, size: number, view: number) => (view >= size ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, v)));
    this.x = clamp(this.x, world.w, this.w);
    this.y = clamp(this.y, world.h, this.h);
    this.left = this.x - this.w / 2;
    this.top = this.y - this.h / 2;
    if (this.scale === 0.5) {
      // Every second pixel is shown here, so the view has to stay on the same ones.
      this.left = Math.floor(this.left / 2) * 2;
      this.top = Math.floor(this.top / 2) * 2;
    }
  }
}
