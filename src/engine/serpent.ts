import { Sprite as PixiSprite, type Container, type Texture } from "pixi.js";
import { PixelCanvas } from "../art/canvas";
import { FIRE, MARK, R } from "../art/palette";
import type { ArtStore } from "./artStore";

/** Body parts from neck to tail, how far apart they are, and the directions that the head is drawn in. */
const [PARTS, GAP, TURNS] = [30, 6, 16];
/** Dots of the way that are remembered. The body lies along them. */
const TRAIL = PARTS * GAP + 40;
const EDGE = R.tile[0];

const radius = (i: number) => (i < 3 ? 5 + i : i < 14 ? 8 : Math.max(1.6, 8 - (i - 14) * 0.42));

function disc(r: number, color: (x: number, y: number) => number): PixelCanvas {
  const half = Math.ceil(r) + 1;
  const c = new PixelCanvas(half * 2 + 1, half * 2 + 1, half, half);
  for (let y = -half; y <= half; y++) for (let x = -half; x <= half; x++) if (x * x + y * y * 1.15 <= r * r + r * 0.5) c.set(x, y, color(x, y));
  return c;
}

/** The head from above and in front: snout, eyes that glow, horns that lie back, a mane, and long whiskers. */
function head(turn: number): PixelCanvas {
  const c = new PixelCanvas(61, 61, 30, 30);
  const a = (turn / TURNS) * Math.PI * 2;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  /** A line from one point to another, in steps ahead and to the side. */
  const line = (u0: number, v0: number, u1: number, v1: number, slot: number, wide = 1) => {
    for (let i = 0; i <= 24; i++) {
      const [u, v] = [u0 + ((u1 - u0) * i) / 24, v0 + ((v1 - v0) * i) / 24];
      const [x, y] = [Math.round(u * ca - v * sa), Math.round((u * sa + v * ca) * 0.85)];
      for (let k = 0; k < wide; k++) c.set(x, y - k, slot);
    }
  };
  for (const v of [-9, -6, -3, 0, 3, 6, 9]) line(-1, v * 0.6, -13 - (v % 2 ? 0 : 3), v * 1.25, v % 2 ? FIRE[1] : FIRE[0], 2);
  const paint = (grow: number) => {
    for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) {
      const [u, v] = [x * ca + (y / 0.85) * sa, -x * sa + (y / 0.85) * ca];
      const skull = Math.hypot(u / (8 + grow), v / (7.2 + grow));
      const snout = Math.hypot((u - 9) / (7 + grow), v / (4.4 + grow));
      const nose = Math.hypot((u - 14) / (2.8 + grow), v / (5 + grow));
      if (Math.min(skull, snout, nose) > 1) continue;
      c.set(x, y, grow ? EDGE : nose <= 1 && Math.abs(v) > 2 ? R.plaster[1] : y < -1 || (y < 2 && (x + y) % 2 === 0) ? R.plaster[3] : R.plaster[2]);
    }
  };
  paint(1.4);
  paint(0);
  for (const side of [-1, 1]) {
    line(-2, side * 4, -9, side * 7, EDGE, 3);
    line(-2, side * 4, -13, side * 9, MARK[1], 2);
    line(-7, side * 6, -9, side * 11, MARK[1]);
    line(14, side * 4, 9, side * 13, MARK[1]);
    line(9, side * 13, -1, side * 15, MARK[1]);
    line(3, side * 4, 5, side * 4, EDGE, 3);
    line(4, side * 4, 5, side * 4, MARK[0], 2);
    line(15, side * 1.6, 15, side * 1.6, EDGE);
  }
  return c;
}

/** A long dragon of the old scrolls. Its body follows the way that the head took. */
export class Serpent {
  private nodes: { edge: PixiSprite; skin: PixiSprite; fin: PixiSprite; shade: PixiSprite }[] = [];
  private head: PixiSprite;
  private heads: Texture[] = [];
  private way: { x: number; y: number; z: number }[] = [];

  constructor(art: ArtStore, objects: Container, shadows: Container, sky: number) {
    const parts = Array.from({ length: PARTS }, (_, i) => i);
    const r = parts.map(radius);
    const list = [
      ...Array.from({ length: TURNS }, (_, i) => head(i)),
      ...r.map((v) => disc(v + 1.4, () => EDGE)),
      // Scales above, a paler belly below.
      ...r.map((v, i) => disc(v, (x, y) => (y > v * 0.72 ? R.plaster[2] : (i + (x & 1)) % 3 === 0 ? R.water[4] : y < -v * 0.4 ? R.water[5] : R.water[3]))),
      ...r.map((v, i) => disc(i % 2 ? Math.max(1, v * 0.36) : Math.max(1, v * 0.24), (_, y) => (y < 0 ? FIRE[1] : FIRE[0]))),
    ];
    const made = art.extra(list);
    this.heads = made.slice(0, TURNS);
    const put = (t: Texture, z: number, where: Container) => {
      const node = new PixiSprite(t);
      node.anchor.set(0.5);
      node.zIndex = z;
      return where.addChild(node);
    };
    // First every edge, then every skin: so one line runs around the whole body.
    for (const i of parts)
      this.nodes.push({
        edge: put(made[TURNS + i], sky, objects), skin: put(made[TURNS + PARTS + i], sky + 1 + (PARTS - i) / 100, objects), fin: put(made[TURNS + PARTS * 2 + i], sky + 2, objects),
        shade: put(art.get({ key: "animal.wyvern", variant: 0, facing: 0 }).shadow!, 0, shadows),
      });
    this.head = put(this.heads[0], sky + 3, objects);
  }

  /** Moves the head to a place on the ground, `z` above it. */
  move(x: number, y: number, z: number, time: number): void {
    const { way } = this;
    const last = way[0];
    if (!last) for (let i = 0; i < TRAIL; i++) way.push({ x: x - i, y, z: z + i * 0.8 });
    else {
      // The way is kept in even steps, so the body has the same length at every speed.
      const far = Math.hypot(x - last.x, y - z - (last.y - last.z));
      for (let i = 1; i <= Math.min(TRAIL, Math.floor(far)); i++) way.unshift({ x: last.x + ((x - last.x) * i) / far, y: last.y + ((y - last.y) * i) / far, z: last.z + ((z - last.z) * i) / far });
      way.length = TRAIL;
    }
    const at = (i: number) => {
      const p = way[Math.min(TRAIL - 1, i)];
      const sway = Math.sin(i * 0.07 - time * 4) * Math.min(5, i * 0.06);
      return { x: Math.round(p.x), y: Math.round(p.y - p.z + sway), gx: p.x + p.z * 0.4, gy: p.y + p.z * 0.1 };
    };
    this.nodes.forEach((n, i) => {
      const p = at(8 + i * GAP);
      n.edge.position.set(p.x, p.y);
      n.skin.position.set(p.x, p.y);
      n.fin.position.set(p.x, p.y - Math.round(radius(i) * 0.7));
      n.shade.visible = i % 5 === 0;
      n.shade.position.set(Math.round(p.gx), Math.round(p.gy));
      n.shade.scale.set(0.5);
    });
    const [a, b] = [at(0), at(12)];
    const turn = Math.round((Math.atan2((a.y - b.y) / 0.85, a.x - b.x) / (Math.PI * 2)) * TURNS);
    this.head.texture = this.heads[(turn + TURNS * 2) % TURNS];
    this.head.position.set(a.x, a.y);
  }

  /** Flies off to the upper right. */
  leave(far: number, up: number, time: number): void {
    const { x, y, z } = this.way[0];
    this.move(x + far, y - far * 0.3, z + up, time);
  }

  destroy(): void {
    for (const n of this.nodes) for (const s of Object.values(n)) s.destroy();
    this.head.destroy();
    this.nodes = [];
  }
}
