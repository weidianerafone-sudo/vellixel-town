import { Sprite as PixiSprite, Texture, type Container } from "pixi.js";
import { dustFrames, SITE_PAD, siteOf, STAGES } from "../art/site";
import { footprintOf } from "../art/registry";
import type { Placed } from "../world/types";
import type { Art, ArtId, ArtStore } from "./artStore";
import type { AtlasBuilder } from "./atlas";

/** Seconds from bare ground to roof, for a hut and for each tile more. */
const [RAISE, RAISE_TILE] = [2.4, 0.08];
const DROP = 0.24;
const FALL = 0.42;
const PUFF = 0.55;
/** Pictures of building sites that are kept. There are hundreds of designs, and each picture is large. */
const KEEP = 18;

/** What the engine lends out about something it draws. */
export interface Built {
  o: Placed;
  look: ArtId;
  worn: Art;
  node: PixiSprite;
  shadow?: PixiSprite;
  glows: PixiSprite[];
  /** Screen place of the origin, and how high its ground is. */
  x: number;
  y: number;
  lift: number;
}

interface Job {
  kind: "raise" | "drop";
  t: number;
  long: number;
  stages: Texture[] | null;
  stage: number;
}

interface Puff {
  node: PixiSprite;
  x: number;
  y: number;
  vx: number;
  t: number;
}

/** Changes to the town as something to watch: buildings go up behind a scaffold, things land, and what is pulled down sinks into dust. */
export class Works {
  private jobs = new Map<number, Job>();
  private falling: { node: PixiSprite; stages: Texture[]; t: number; x: number; y: number }[] = [];
  private puffs: Puff[] = [];
  private spare: PixiSprite[] = [];
  private dust: Texture[] = [];
  private sites = new Map<string, Texture[]>();
  /** Told when a building is finished. */
  onDone: (id: number) => void = () => {};

  constructor(private art: ArtStore, private into: Container) {}

  static draw(atlas: AtlasBuilder) {
    return dustFrames().map((c) => atlas.solid(c));
  }

  use(dust: Texture[]): void {
    this.dust = dust;
  }

  private stagesOf(o: ArtId, art: Art): Texture[] {
    const name = `${o.key}/${o.variant}/${o.facing}`;
    let s = this.sites.get(name);
    if (!s) {
      const [w, d] = footprintOf(o.key, o.facing);
      s = this.art.extra(Array.from({ length: STAGES }, (_, i) => siteOf(art.sprite, w, d, i)));
      for (const [old, frames] of this.sites) {
        if (this.sites.size < KEEP) break;
        if ([...this.jobs.values()].some((j) => j.stages === frames) || this.falling.some((q) => q.stages === frames)) continue;
        this.sites.delete(old);
        this.art.drop(frames);
      }
    } else this.sites.delete(name);
    // The last one used stands at the end.
    this.sites.set(name, s);
    return s;
  }

  busy(id: number): boolean {
    return this.jobs.has(id);
  }

  begin(a: Built): void {
    const { key, facing } = a.o;
    const [w, d] = footprintOf(key, facing);
    const large = key.startsWith("building.") || key === "decor.rack" || key === "decor.well";
    this.jobs.set(a.o.id, { kind: large ? "raise" : "drop", t: 0, long: large ? RAISE + w * d * RAISE_TILE : DROP, stages: large ? this.stagesOf(a.look, a.worn) : null, stage: -1 });
    if (large) this.puff(a, 3);
  }

  /** Something goes away. Its picture stays for a moment. */
  end(a: Built, z: number): void {
    this.jobs.delete(a.o.id);
    if (a.o.key.startsWith("building.") || a.o.key === "decor.rack") {
      const stages = this.stagesOf(a.look, a.worn);
      const { ox, oy } = a.worn.sprite.frames[0];
      const node = new PixiSprite(stages[STAGES - 1]);
      [node.x, node.y, node.zIndex] = [a.x - ox - SITE_PAD, a.y - oy - SITE_PAD - a.lift, z];
      this.into.addChild(node);
      this.falling.push({ node, stages, t: 0, x: node.x, y: node.y });
      this.puff(a, 7, z);
    } else this.puff(a, 2, z);
  }

  /** Dust along the feet of the front walls. */
  private puff(a: Built, count: number, z = a.node.zIndex): void {
    const [w, d] = footprintOf(a.o.key, a.o.facing);
    const single = w === 1 && d === 1;
    for (let i = 0; i < count; i++) {
      const side = Math.random() < w / (w + d);
      const s = Math.random();
      const [tx, ty] = single ? [s - 0.5, 0.4] : side ? [s * w, d] : [w, s * d];
      this.cloud(a.x + (tx - ty) * 16, a.y + (tx + ty) * 8 - a.lift - 2, z + 0.3);
    }
  }

  cloud(x: number, y: number, z: number): void {
    if (this.puffs.length > 90) return;
    const node = this.spare.pop() ?? this.into.addChild(new PixiSprite(Texture.EMPTY));
    node.visible = true;
    node.zIndex = z;
    this.puffs.push({ node, x, y, vx: (Math.random() - 0.5) * 16, t: -Math.random() * 0.12 });
  }

  step(dt: number): void {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      const f = Math.floor((p.t / PUFF) * this.dust.length);
      if (f >= this.dust.length) {
        p.node.visible = false;
        this.spare.push(p.node);
        this.puffs.splice(i, 1);
        continue;
      }
      p.node.texture = this.dust[Math.max(0, f)];
      p.node.position.set(Math.round(p.x + p.vx * p.t) - 6, Math.round(p.y - p.t * 9) - 6);
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const q = this.falling[i];
      q.t += dt;
      const s = STAGES - 1 - Math.floor((q.t / FALL) * STAGES);
      if (s < 0) {
        q.node.destroy();
        this.falling.splice(i, 1);
      } else {
        q.node.texture = q.stages[s];
        q.node.x = q.x + (Math.floor(q.t * 30) % 2);
      }
    }
  }

  /** Dresses something that is being built. Returns false when it looks as it always will. */
  dress(a: Built, dt: number): boolean {
    const j = this.jobs.get(a.o.id);
    if (!j) return false;
    j.t += dt;
    const { ox, oy } = a.worn.sprite.frames[0];
    const over = j.t >= j.long;
    for (const g of a.glows) g.visible = over && g.visible;
    if (over) {
      this.jobs.delete(a.o.id);
      a.node.texture = a.worn.frames[0];
      a.node.position.set(a.x - ox, a.y - oy - a.lift);
      this.puff(a, j.kind === "raise" ? 6 : 2);
      if (j.kind === "raise") this.onDone(a.o.id);
      return false;
    }
    if (j.kind === "drop") {
      const left = 1 - j.t / j.long;
      a.node.position.set(a.x - ox, a.y - oy - a.lift - Math.round(left * left * 14));
      return false;
    }
    const stage = Math.min(STAGES - 1, Math.floor((j.t / j.long) * STAGES));
    if (a.shadow) a.shadow.visible = stage > 3 && a.shadow.visible;
    if (stage !== j.stage && stage > 0) this.puff(a, 2);
    j.stage = stage;
    a.node.texture = j.stages![stage];
    a.node.position.set(a.x - ox - SITE_PAD, a.y - oy - SITE_PAD - a.lift);
    return true;
  }

  /** Everything is finished at once. */
  clear(): void {
    this.jobs.clear();
    for (const q of this.falling) q.node.destroy();
    this.falling = [];
    for (const p of this.puffs) {
      p.node.visible = false;
      this.spare.push(p.node);
    }
    this.puffs = [];
  }
}
