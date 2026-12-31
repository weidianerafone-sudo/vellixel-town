import type { Renderer, Texture } from "pixi.js";
import { adorn } from "../art/adorn";
import { PixelCanvas, type Sprite } from "../art/canvas";
import { R, slotLight } from "../art/palette";
import { defOf, getSprite, type SpriteKey } from "../art/registry";
import { AtlasBuilder, PAGE } from "./atlas";
import type { Rect } from "./depth";
import { union } from "./dirty";

export interface Art {
  sprite: Sprite;
  frames: Texture[];
  shadow?: Texture;
  glows: Texture[];
  /** Pixels in use over all frames, from the sprite's origin. */
  reach: Rect;
  /** The same with shadow and lamplight. */
  extent: Rect;
}

function extentOf(s: Sprite, reach: Rect): Rect {
  let r = reach;
  if (s.shadow) r = union(r, { x: -s.shadow.ox, y: -s.shadow.oy, w: s.shadow.w, h: s.shadow.h });
  for (const g of s.glows ?? []) r = union(r, { x: g.x - g.r, y: g.y - g.r, w: g.r * 2, h: g.r * 2 });
  return r;
}

export interface ArtId {
  key: SpriteKey;
  variant: number;
  facing: number;
  /** Painted in reds, for things about to be removed or that do not fit. */
  red?: boolean;
  /** How often it was made better, which shows around it. */
  grade?: number;
  /** Every other pixel left out, for things that are only planned. */
  thin?: boolean;
  /** One pixel in four, to look through what stands in the way. */
  faint?: boolean;
}

const name = (a: ArtId) => `${a.key}/${a.variant}/${a.facing}${a.red ? "/red" : ""}${a.thin ? "/thin" : ""}${a.faint ? "/faint" : ""}${a.grade ? `/up${a.grade}` : ""}`;

function reddened(c: PixelCanvas): PixelCanvas {
  const out = new PixelCanvas(c.w, c.h, c.ox, c.oy);
  for (let i = 0; i < c.px.length; i++) if (c.px[i]) out.px[i] = R.lacquer[Math.min(3, Math.floor(slotLight(c.px[i]) * 5))];
  return out;
}

function thinned(c: PixelCanvas): PixelCanvas {
  const out = new PixelCanvas(c.w, c.h, c.ox, c.oy);
  for (let i = 0; i < c.px.length; i++) if ((i + Math.floor(i / c.w)) & 1) out.px[i] = c.px[i];
  return out;
}

/** Its outline and a haze inside, so that one still sees what stands there. */
function fainted(c: PixelCanvas): PixelCanvas {
  const out = new PixelCanvas(c.w, c.h, c.ox, c.oy);
  const bare = (x: number, y: number) => x < 0 || y < 0 || x >= c.w || y >= c.h || !c.px[y * c.w + x];
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const i = y * c.w + x;
      const haze = !(y & 1) && !((x + (y >> 1)) & 1);
      if (c.px[i] && (haze || bare(x - 1, y) || bare(x + 1, y) || bare(x, y - 1) || bare(x, y + 1))) out.px[i] = c.px[i];
    }
  return out;
}

function reachOf(s: Sprite): Rect {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const f of s.frames)
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++)
        if (f.px[y * f.w + x]) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
  const { ox, oy } = s.frames[0];
  return { x: x0 - ox, y: y0 - oy, w: x1 - x0, h: y1 - y0 };
}

/** Textures for sprites. The first load shares a few pages; anything needed later gets a small page of its own. */
export class ArtStore {
  private known = new Map<string, Art>();
  private pages: Texture[] = [];

  load(list: ArtId[]): void {
    let atlas = new AtlasBuilder();
    let finish: ((slice: ReturnType<AtlasBuilder["build"]>["slice"]) => void)[] = [];
    const close = () => {
      if (!finish.length) return;
      const { texture, slice } = atlas.build();
      this.pages.push(texture);
      for (const f of finish) f(slice);
      [atlas, finish] = [new AtlasBuilder(), []];
    };
    for (const id of list) {
      if (this.known.has(name(id))) continue;
      const plain = getSprite(id.key, id.variant, id.facing);
      const sprite = id.grade ? adorn(plain, defOf(id.key).size, id.facing, id.grade, !/^(air|ages)\./.test(id.key)) : plain;
      const reach = reachOf(sprite);
      const art: Art = { sprite, frames: [], glows: [], reach, extent: extentOf(sprite, reach) };
      this.known.set(name(id), art);
      const frames = sprite.frames.map((f) => atlas.solid(id.red ? reddened(f) : id.thin ? thinned(f) : id.faint ? fainted(f) : f));
      const shadow = sprite.shadow && atlas.shadow(sprite.shadow);
      const glows = (sprite.glows ?? []).map((g) => atlas.glow(g.r));
      finish.push((slice) => {
        art.frames = frames.map(slice);
        art.shadow = shadow && slice(shadow);
        art.glows = glows.map(slice);
      });
      if (atlas.area > PAGE) close();
    }
    close();
  }

  private sent = 0;
  /** Hands one more page to the graphics card, so that it is there before somebody looks at it. */
  send(to: Renderer): void {
    const page = this.pages[this.sent];
    if (!page) return void (this.sent = Math.min(this.sent, this.pages.length));
    this.sent++;
    to.texture.initSource(page.source);
  }

  /** Pictures that are not in the registry, on a page of their own. */
  extra(list: PixelCanvas[]): Texture[] {
    const atlas = new AtlasBuilder();
    const frames = list.map((c) => atlas.solid(c));
    const { texture, slice } = atlas.build();
    this.pages.push(texture);
    return frames.map(slice);
  }

  /** Gives the memory of `extra` pictures back. */
  drop(list: Texture[]): void {
    const { source } = list[0];
    this.pages = this.pages.filter((t) => t.source !== source);
    for (const t of list) t.destroy(false);
    source.destroy();
  }

  get(id: ArtId): Art {
    if (!this.known.has(name(id))) this.load([id]);
    return this.known.get(name(id))!;
  }

  destroy(): void {
    for (const t of this.pages) t.destroy(true);
  }
}
