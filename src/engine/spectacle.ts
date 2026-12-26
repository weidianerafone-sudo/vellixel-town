import { Sprite as PixiSprite, Texture, type Container } from "pixi.js";
import { PixelCanvas } from "../art/canvas";
import { LEVEL_H } from "../art/iso";
import { MARK } from "../art/palette";
import type { SpriteKey } from "../art/registry";
import type { Lot } from "../city/state";
import type { Town } from "../city/town";
import { toScreen } from "../world/place";
import type { Placed } from "../world/types";
import type { ArtStore } from "./artStore";
import type { Camera } from "./camera";
import { Serpent } from "./serpent";

/** Above every roof. */
const SKY = 1e7;
/** Pictures of the signs over roofs, in the order of the sprite. */
const SIGNS = ["water", "fire", "faith", "fun", "learn", "health", "safety", "clean", "work", "road", "rice"];
const MOST_SIGNS = 26;
/** Seconds that a star falls, and that the ground shakes. */
const [FALL, QUAKE] = [0.95, 1.7];
const BEAM_H = 78;

interface Flyer {
  node: PixiSprite;
  shadow: PixiSprite;
}
/** What the engine lends out about a building. */
interface Roof {
  x: number;
  y: number;
  lift: number;
  worn: { reach: { x: number; y: number; w: number; h: number } };
}

/** Light that falls from the hollow ship. */
function beam(): PixelCanvas {
  const c = new PixelCanvas(49, BEAM_H, 24, 0);
  for (let y = 0; y < BEAM_H; y++) {
    const half = 7 + (y / BEAM_H) * 16;
    for (let x = -Math.floor(half); x <= half; x++) if (Math.abs(x) > half - 1.5 ? y % 3 < 2 : (x + y) % 4 === 0 && (x * 3 + y) % 5 < 3) c.set(x, y, MARK[3]);
  }
  return c;
}

/** Everything over the town that is no building: dragons, the hollow ship, falling stars, tremors, and signs over roofs in need. */
export class Spectacle {
  private flyers = new Map<string, Flyer>();
  private signs: PixiSprite[] = [];
  private wanted: { id: number; sign: number }[] = [];
  private looked = -9;
  private light: Texture | null = null;
  private ray: PixiSprite | null = null;
  private seen = new Set<string>();
  private falls: { at: number; t: number; node: PixiSprite }[] = [];
  /** How far each star has come down, from 0 to 1. */
  private fallen = new Map<string, number>();
  private quake = 0;
  private serpent: Serpent | null = null;
  /** Seconds since the dragon turned away. */
  private away = 0;
  private angle = 0;
  private trip = 0;

  constructor(private art: ArtStore, private objects: Container, private shadows: Container, private puff: (x: number, y: number) => void) {}

  /** A town was opened. What goes on in it already does not begin again. */
  open(town: Town | null): void {
    this.clear();
    if (town) for (const e of town.city.events) this.seen.add(`${e.kind}${e.from}`);
  }

  /** How far the picture is thrown about, in pixels. */
  shake(): [number, number] {
    if (this.quake <= 0) return [0, 0];
    const hard = Math.min(3, this.quake * 3);
    return [Math.round((Math.random() * 2 - 1) * hard), Math.round((Math.random() * 2 - 1) * hard)];
  }

  update(dt: number, time: number, town: Town, origin: { ox: number; oy: number }, cam: Camera, roof: (id: number) => Roof | undefined, quiet: boolean): void {
    const { n, world, city } = town;
    const at = (k: number) => {
      const p = toScreen((k % n) + 0.5, Math.floor(k / n) + 0.5, origin);
      return { x: p.x, y: p.y - world.level[k] * LEVEL_H };
    };
    for (const e of city.events) {
      const name = `${e.kind}${e.from}`;
      if (this.seen.has(name)) continue;
      this.seen.add(name);
      if (quiet) continue;
      if (e.kind === "quake") this.quake = QUAKE;
      if (e.kind === "meteor" && e.at !== undefined) {
        const node = new PixiSprite(Texture.EMPTY);
        node.zIndex = SKY + 2;
        this.objects.addChild(node);
        this.falls.push({ at: e.at, t: 0, node });
      }
    }
    this.quake = Math.max(0, this.quake - dt);
    for (const f of [...this.falls]) {
      f.t += dt / FALL;
      const to = at(f.at);
      if (f.t >= 1) {
        for (let i = 0; i < 22; i++) this.puff(to.x + (Math.random() - 0.5) * 70, to.y + (Math.random() - 0.5) * 34);
        this.quake = 0.6;
        f.node.destroy();
        this.falls.splice(this.falls.indexOf(f), 1);
        continue;
      }
      this.show(f.node, "fx.star", 0, 0, to.x + (1 - f.t) * 210, to.y - (1 - f.t) * 290, time * 12);
    }

    const out = new Set<string>();
    const dragon = city.events.find((e) => e.kind === "dragon" && !e.handled);
    this.angle += dt * 0.75;
    if (dragon?.at !== undefined) {
      const c = at(dragon.at);
      // It circles its prey and dives now and then.
      const dive = Math.max(0, Math.sin(this.angle * 0.7)) ** 6;
      this.serpent ??= new Serpent(this.art, this.objects, this.shadows, SKY + 10);
      this.serpent.move(c.x + Math.cos(this.angle) * 92 + Math.sin(this.angle * 2.3) * 16, c.y + Math.sin(this.angle) * 46, 72 + Math.sin(this.angle * 1.7) * 14 - dive * 44, time);
      this.away = 0;
    } else if (this.serpent && this.away < 5) {
      // Driven off, it climbs and leaves over the hills.
      this.away += dt;
      this.serpent.leave(dt * 150, dt * 40, time);
    } else this.land();
    const pad = town.live("building.dragonpad") ? world.objects.find((o) => o.key === "building.dragonpad") : undefined;
    if (pad) {
      // Couriers go out over the land in a wide loop and come back to rest.
      this.trip = (this.trip + dt / 34) % 1;
      const go = this.trip / 0.75;
      if (go < 1) {
        const c = at(town.tileOf(pad));
        const a = go * Math.PI * 2;
        this.fly("courier", out, "animal.wyvern", 1 + (pad.id % 2), c.x + Math.sin(a) * 330, c.y - (1 - Math.cos(a)) * 120, Math.min(1, go * 9, (1 - go) * 9) * 84 + 8, Math.cos(a) > 0 ? 0 : 1, time);
      }
    }
    if (city.place === "sky")
      for (const [k, day] of city.heaven.stars) {
        // A new one comes down in a slant, all others lie where they fell.
        const name = `star${k}`;
        if (!this.fallen.has(name)) this.fallen.set(name, day >= city.day - 1 && !quiet ? 0 : 1);
        const t = Math.min(1, this.fallen.get(name)! + dt / FALL);
        this.fallen.set(name, t);
        const to = at(k);
        this.fly(name, out, t < 1 ? "fx.star" : "fx.fallen", 0, to.x + (1 - t) * 210, to.y, (1 - t) * 290, 0, time);
      }
    const ship = city.events.find((e) => e.kind === "visitor" && !e.handled);
    if (ship?.at !== undefined) {
      const c = at(ship.at);
      const age = Math.min(1, (city.day - (ship.from ?? 0)) / 2, Math.max(0, (ship.until - city.day - 1) / 2));
      const high = BEAM_H + 6 + Math.round(Math.sin(time * 1.6) * 3) + (1 - age) * 220;
      this.fly("ship", out, "fx.saucer", 0, c.x, c.y, high, 0, time);
      if (!this.light) [this.light] = this.art.extra([beam()]);
      if (!this.ray) {
        this.ray = new PixiSprite(this.light);
        this.objects.addChild(this.ray);
      }
      this.ray.visible = age >= 1 && Math.floor(time * 6) % 5 > 0;
      this.ray.zIndex = SKY - 1;
      this.ray.position.set(Math.round(c.x) - 24, Math.round(c.y - high));
    } else if (this.ray) this.ray.visible = false;
    for (const [name, f] of this.flyers)
      if (!out.has(name)) {
        f.node.destroy();
        f.shadow.destroy();
        this.flyers.delete(name);
        this.fallen.delete(name);
      }
    this.sign(time, town, cam, roof, quiet);
  }

  private show(node: PixiSprite, key: SpriteKey, variant: number, facing: number, x: number, y: number, beat: number): ReturnType<ArtStore["get"]> {
    const art = this.art.get({ key, variant, facing });
    const f = art.frames[Math.floor(beat) % art.frames.length];
    if (node.texture !== f) node.texture = f;
    node.position.set(Math.round(x) - art.sprite.frames[0].ox, Math.round(y) - art.sprite.frames[0].oy);
    return art;
  }

  private fly(name: string, out: Set<string>, key: SpriteKey, variant: number, x: number, y: number, z: number, facing: number, time: number): void {
    out.add(name);
    let f = this.flyers.get(name);
    if (!f) {
      f = { node: new PixiSprite(Texture.EMPTY), shadow: new PixiSprite(Texture.EMPTY) };
      f.node.zIndex = SKY;
      this.objects.addChild(f.node);
      this.shadows.addChild(f.shadow);
      this.flyers.set(name, f);
    }
    const art = this.show(f.node, key, variant, facing, x, y - z, time * 8);
    const { shadow } = art.sprite;
    if (!shadow || !art.shadow) return;
    f.shadow.texture = art.shadow;
    f.shadow.position.set(Math.round(x + z * 0.4) - shadow.ox, Math.round(y + z * 0.1) - shadow.oy);
  }

  /** A sign over every building in view that misses something badly. */
  private sign(time: number, town: Town, cam: Camera, roof: (id: number) => Roof | undefined, quiet: boolean): void {
    if (quiet) this.wanted = [];
    else if (time - this.looked > 1.4 || time < this.looked) {
      this.looked = time;
      this.wanted = [];
      const look = (l: Lot) => {
        const r = l.age > 25 && !l.burn ? roof(l.id) : undefined;
        if (!r || r.x < cam.left || r.x > cam.left + cam.w || r.y < cam.top || r.y > cam.top + cam.h) return;
        const what = town.trouble(l);
        if (what) this.wanted.push({ id: l.id, sign: SIGNS.indexOf(what) });
      };
      for (const l of town.city.lots.values()) if (this.wanted.length < MOST_SIGNS) look(l);
    }
    while (this.signs.length < this.wanted.length) {
      const node = new PixiSprite(Texture.EMPTY);
      node.zIndex = SKY - 5;
      this.signs.push(this.objects.addChild(node));
    }
    this.signs.forEach((node, i) => {
      const w = this.wanted[i];
      const r = w && roof(w.id);
      node.visible = !!r;
      if (!r) return;
      const { reach } = r.worn;
      this.show(node, "fx.bubble", w.sign, 0, r.x + reach.x + reach.w / 2, r.y - r.lift + reach.y + Math.round(Math.sin(time * 3 + w.id) * 1.4) + 4, 0);
    });
  }

  private land(): void {
    this.serpent?.destroy();
    this.serpent = null;
  }

  clear(): void {
    this.land();
    for (const f of this.flyers.values()) {
      f.node.destroy();
      f.shadow.destroy();
    }
    this.flyers.clear();
    for (const f of this.falls) f.node.destroy();
    this.falls = [];
    for (const s of this.signs) s.visible = false;
    this.wanted = [];
    if (this.ray) this.ray.visible = false;
    this.seen.clear();
    this.fallen.clear();
    this.quake = 0;
  }
}

/** Small things that a mana leak lifts off the ground. */
export const light = (o: Placed) => /^(decor|nature|tree|light|animal)\./.test(o.key) && o.key !== "decor.rift" && o.key !== "decor.conduit";
