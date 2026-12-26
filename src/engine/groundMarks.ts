import { Container, Sprite, type Texture } from "pixi.js";
import { PixelCanvas } from "../art/canvas";
import { LEVEL_H } from "../art/iso";
import { FIRE, MARK, R } from "../art/palette";
import type { Town } from "../city/town";
import { isPlant } from "../art/catalog";
import { MANA_LINK } from "../city/realm";
import { Zone } from "../city/rules";
import type { Layer } from "../state/store";
import { tilesUnder } from "../world/edit";
import { toScreen } from "../world/place";
import type { World } from "../world/types";
import type { AtlasBuilder } from "./atlas";

type Paint = (x: number, y: number, rim: number) => boolean;

/** One tile in a pattern. `rim` is how far a pixel is from the edge of the tile. */
function tile(slot: number, paint: Paint): PixelCanvas {
  const c = new PixelCanvas(32, 16, 16, 0);
  for (let y = 0; y < 16; y++)
    for (let x = -16; x < 16; x++) {
      const rim = 8 - Math.abs(x + 0.5) / 2 - Math.abs(y - 7.5);
      if (rim > 0 && paint(x, y, rim)) c.set(x, y, slot);
    }
  return c;
}

const checker = (x: number, y: number) => ((x + y) & 1) === 0;
/** Each zone has its own pattern as well as its own colour, for those who do not see the difference in colour. */
const NEAR: Paint[] = [
  (x, y, rim) => rim < 1.6 || checker(x, y),
  (x, y, rim) => rim < 1.6 || ((x + y * 2 + 64) % 8 < 4 && checker(x, y)) || (x + y * 2 + 64) % 8 === 0,
  (x, y, rim) => rim < 1.6 || (y % 4 < 2 && x % 4 !== 0),
  (x, y, rim) => rim < 1.6 || (x + 2 * y + 64) % 6 === 0 || (x - 2 * y + 64) % 6 === 0,
];
const INK = [MARK[0], MARK[1], MARK[2], R.plaster[3]];
const FAR: Paint = (x, y, rim) => rim < 1.2 && ((x + 32) >> 1) % 3 > 0;
const FULL: Paint = (x, y, rim) => rim > 0.8 && (checker(x, y) || y % 4 === 0);

const COUNT = 12;
const [GOOD, MIDDLING, BAD, EDGE] = [8, 9, 10, 11];
/** What only homes ask for. */
const AT_HOME: Layer[] = ["faith", "happy", "health", "learn", "ride"];

/** Zones, the reach of a service and the maps of the town, drawn flat on the ground. */
export class GroundMarks {
  readonly node = new Container();
  private frames: Texture[] = [];
  private pool: Sprite[] = [];
  private last = "";
  private ring: { at: number; range: number } | null = null;

  static draw(atlas: AtlasBuilder) {
    const art = [
      ...NEAR.map((p, i) => tile(INK[i], p)), ...NEAR.map((_, i) => tile(INK[i], FAR)),
      tile(MARK[3], FULL), tile(FIRE[1], FULL), tile(FIRE[0], FULL), tile(FIRE[2], (_x, _y, rim) => rim < 3),
    ];
    if (art.length !== COUNT) throw new Error("marks");
    return art.map((c) => atlas.solid(c));
  }

  use(frames: Texture[]): void {
    this.frames = frames;
  }

  /** Shows how far a service reaches. */
  reach(r: { at: number; range: number } | null): void {
    this.ring = r;
  }

  /** `all` also shows the zones under buildings. */
  update(world: World, town: Town | null, revision: number, all: boolean, layer: Layer | null, origin: { ox: number; oy: number }): void {
    const { ring } = this;
    const key = [revision, town?.zoneRevision, all, layer, layer === "traffic" || layer === "happy" || layer === "mana" ? town && Math.floor(town.city.day / 5) : 0, ring?.at, ring?.range].join();
    if (key === this.last) return;
    this.last = key;
    const n = world.size;
    const marks: [k: number, frame: number][] = [];
    if (town) {
      const { zones, lots } = town.city;
      if (layer) {
        if (layer === "traffic") {
          town.load.forEach((v, k) => {
            if (v < 0.5) return;
            const use = town.roadUse(k);
            marks.push([k, use > 1 ? BAD : use > 0.7 ? MIDDLING : GOOD]);
          });
        } else if (layer === "dirt") {
          town.fresh();
          town.dirt.forEach((v, k) => {
            const much = v * (town.cover.clean[k] ? 0.15 : 1);
            if (much > 1) marks.push([k, much > 5 ? BAD : much > 2.5 ? MIDDLING : GOOD]);
          });
        } else if (layer === "mana") {
          town.fresh();
          const { linked, live } = town.flow;
          const reach = new Map<number, number>();
          for (const id of linked) {
            const o = town.objectOf(id);
            if (!o) continue;
            if (o.key !== "light.mana") town.within(town.tileOf(o), MANA_LINK, (k) => (reach.get(k) !== GOOD && reach.set(k, live.has(id) ? GOOD : BAD)));
          }
          for (const m of reach) marks.push(m);
        } else
          for (const l of lots.values()) {
            const o = town.objectOf(l.id);
            if (!o || (AT_HOME.includes(layer) && l.zone !== Zone.Home) || (layer === "fun" && l.zone > Zone.Shop)) continue;
            const at = town.tileOfId(l.id)!;
            const f = layer === "happy" ? (l.happy > 62 ? GOOD : l.happy > 42 ? MIDDLING : BAD) : town.covers(layer, at) ? GOOD : layer === "ride" ? MIDDLING : BAD;
            for (const k of tilesUnder(world, o)) marks.push([k, f]);
          }
      } else {
        const full = new Set<number>();
        if (!all) for (const o of world.objects) if (!isPlant(o.key)) for (const k of tilesUnder(world, o)) if (zones[k]) full.add(k);
        zones.forEach((z, k) => z && !full.has(k) && marks.push([k, z - 1 + (town.hasRoad(k) ? 0 : 4)]));
        for (const l of lots.values()) {
          const o = l.hurt ? town.objectOf(l.id) : undefined;
          if (o) for (const k of tilesUnder(world, o)) marks.push([k, BAD]);
        }
      }
      if (ring) {
        const inside = new Set<number>();
        town.within(ring.at, ring.range, (k) => inside.add(k));
        for (const k of inside) if (![k - 1, k + 1, k - n, k + n].every((q) => inside.has(q))) marks.push([k, EDGE]);
      }
    }
    while (this.pool.length < marks.length) {
      const s = new Sprite(this.frames[0]);
      this.pool.push(s);
      this.node.addChild(s);
    }
    this.pool.forEach((s, i) => {
      s.visible = i < marks.length;
      if (!s.visible) return;
      const [k, f] = marks[i];
      const p = toScreen(k % n, Math.floor(k / n), origin);
      if (s.texture !== this.frames[f]) s.texture = this.frames[f];
      s.position.set(p.x - 16, p.y - world.level[k] * LEVEL_H);
    });
  }
}
