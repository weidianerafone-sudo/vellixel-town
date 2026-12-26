import { isPlant, itemOf, type Item } from "../art/catalog";
import { defOf, footprintOf, type SpriteKey } from "../art/registry";
import type { Spot } from "../city/town";
import { tr } from "../i18n";
import { useIsland, type IslandState } from "../state/store";
import { brushTiles, canPlace, invert, isEmpty, merge, nextId, shapeGround, snap, tilesUnder, type Edit } from "../world/edit";
import { isWay, Mat, type Placed, type World } from "../world/types";
import type { Point } from "./camera";
import type { Tool } from "./controls";

/** What the editor needs from the picture. */
export interface Stage {
  readonly world: World;
  commit(e: Edit): void;
  /** Topmost object drawn at a world pixel. */
  objectAt(p: Point): Placed | undefined;
  /** Tile position of the ground at a world pixel. */
  tileAt(p: Point): Point;
  preview(p: { spot: Omit<Placed, "id">; ok: boolean; lifted?: number } | null): void;
  outline(tiles: number[], ok: boolean): void;
  redden(ids: number[]): void;
  /** Shows how far a service reaches. */
  reach(r: { at: number; range: number } | null): void;
  /** Shows the buildings that a zone would get. */
  plan(spots: Spot[]): void;
  /** A sum of money over a tile. */
  float(sum: number, k: number): void;
  /** Dust of a star that was picked up at a world pixel. */
  sparkle(dust: number, p: Point): void;
  /** Whoever walks or stands at a world pixel says something. True when it was somebody on the way, whom nobody can pick. */
  chat(p: Point): boolean;
}

/** What the engine needs from the hand that builds, in a town or on a free island. */
export interface Hand extends Tool {
  destroy(): void;
  reset(): void;
  turn(): void;
  removePicked(): void;
  clear(what: "mine" | "all"): void;
  step(back: boolean): void;
}

const HISTORY = 200;
const GATE: SpriteKey = "building.moongate";
/** What leads to another world, and the panel that asks for the way. */
const WAY: Partial<Record<SpriteKey, "gate" | "heaven">> = { [GATE]: "gate", "building.rocket": "heaven" };
const none = (): Edit => ({ tiles: [], add: [], remove: [] });
const isPaved = (m: number) => isWay(m) || m === Mat.Step || m === Mat.Moss || m === Mat.Paddy || m >= Mat.Crystal;

export class Editor implements Hand {
  private past: Edit[] = [];
  private future: Edit[] = [];
  private ids = 0;
  private at: Point | null = null;
  private variant = 0;
  private facing = 0;
  private stroke: { edit: Edit; done: Set<number>; last: Point; flat: number } | null = null;
  /** The selected object is being moved. */
  private moving = false;
  private stop: () => void;

  constructor(private stage: Stage) {
    this.stop = useIsland.subscribe((s, was) => {
      if (s.panel !== was.panel && s.panel !== "inventory" && (s.item || s.selected)) s.set({ item: null, selected: null });
      if (s.item !== was.item && s.item) {
        const key = this.key(s);
        this.variant = key && isPlant(key) ? Math.floor(Math.random() * defOf(key).variants) : 0;
        if (key && defOf(key).facings === 1) this.facing = 0;
      }
      if (s.item !== was.item || s.erasing !== was.erasing || s.selected !== was.selected || s.brush !== was.brush) this.refresh();
    });
  }

  destroy(): void {
    this.stop();
  }

  /** A different island is on screen. */
  reset(): void {
    this.past = [];
    this.future = [];
    this.stroke = null;
    this.moving = false;
    this.ids = nextId(this.stage.world);
    useIsland.getState().set({ item: null, selected: null, erasing: false, carrying: false });
    this.report();
  }

  private key(s: IslandState): SpriteKey | null {
    const item = itemOf(s.item);
    return item && !("ground" in item) ? item.id : null;
  }

  private ground(s: IslandState): Extract<Item, { ground: unknown }>["ground"] | null {
    const item = itemOf(s.item);
    return item && "ground" in item ? item.ground : null;
  }

  private picked(): Placed | undefined {
    const { selected } = useIsland.getState();
    return selected ? this.stage.world.objects.find((o) => o.id === selected.id) : undefined;
  }

  private spot(key: SpriteKey, variant: number, facing: number, p: Point): Omit<Placed, "id"> {
    const t = this.stage.tileAt(p);
    return { key, variant, facing, ...snap(key, facing, t.x, t.y), mine: true };
  }

  /** Redraws ghost, outlines and red marks for the tool in hand. */
  private refresh(): void {
    const s = useIsland.getState();
    const { stage, at } = this;
    const { world } = stage;
    const picked = this.picked();
    const key = this.moving ? picked?.key : this.key(s);
    stage.redden(at && s.erasing ? this.victims(at, s.brush).objects.map((o) => o.id) : []);
    if (at && key) {
      const spot = this.moving && picked ? this.spot(key, picked.variant, picked.facing, at) : this.spot(key, this.variant, this.facing, at);
      const { ok } = canPlace(world, spot, this.moving ? picked?.id : undefined);
      stage.preview({ spot, ok, lifted: this.moving ? picked?.id : undefined });
      stage.outline(tilesUnder(world, spot), ok);
      return;
    }
    stage.preview(null);
    if (at && this.ground(s)) {
      const t = stage.tileAt(at);
      stage.outline(brushTiles(world, t.x, t.y, s.brush), true);
    } else if (at && s.erasing) stage.outline(this.victims(at, s.brush).tiles, false);
    else stage.outline(picked ? tilesUnder(world, picked) : [], true);
  }

  /** What the eraser takes: the object under the pointer, or paving when there is none. Larger brushes take everything on their tiles. */
  private victims(p: Point, brush: number): { objects: Placed[]; tiles: number[]; ground: number[] } {
    const { stage } = this;
    const { world } = stage;
    const paved = (k: number) => isPaved(world.mat[k]);
    const t = stage.tileAt(p);
    const tiles = brushTiles(world, t.x, t.y, brush);
    if (brush === 1) {
      const o = stage.objectAt(p);
      if (o) return { objects: [o], tiles: tilesUnder(world, o), ground: [] };
      const ground = tiles.filter(paved);
      return { objects: [], tiles: ground, ground };
    }
    const set = new Set(tiles);
    return { objects: world.objects.filter((o) => tilesUnder(world, o).some((k) => set.has(k))), tiles, ground: tiles.filter(paved) };
  }

  hover(p: Point, touch: boolean): void {
    if (touch) return;
    this.at = p;
    this.refresh();
  }

  leave(): void {
    if (this.stroke || this.moving) return;
    this.at = null;
    this.refresh();
  }

  press(p: Point): boolean {
    const s = useIsland.getState();
    if (s.erasing || this.ground(s)) {
      const t = this.stage.tileAt(p);
      const { world } = this.stage;
      const k = Math.floor(t.y) * world.size + Math.floor(t.x);
      this.stroke = { edit: none(), done: new Set(), last: p, flat: world.level[k] ?? 0 };
      this.at = p;
      this.dab(p);
      return true;
    }
    if (!s.item && s.selected && this.stage.objectAt(p)?.id === s.selected.id) {
      this.at = p;
      this.moving = true;
      this.refresh();
      return true;
    }
    return false;
  }

  drag(p: Point): void {
    this.at = p;
    if (this.stroke) {
      // Fill the way from the last point, so a fast sweep leaves no gaps.
      const { last } = this.stroke;
      const steps = Math.min(64, Math.ceil(Math.max(Math.abs(p.x - last.x) / 12, Math.abs(p.y - last.y) / 6)));
      for (let i = 1; i <= steps; i++) this.dab({ x: last.x + ((p.x - last.x) * i) / steps, y: last.y + ((p.y - last.y) * i) / steps });
      this.stroke.last = p;
    }
    this.refresh();
  }

  /** One touch of a brush or the eraser. */
  private dab(p: Point): void {
    const s = useIsland.getState();
    const { stage, stroke } = this;
    if (!stroke) return;
    const { world } = stage;
    let edit: Edit;
    if (s.erasing) {
      const { objects, ground } = this.victims(p, s.brush);
      // An object leaves its paving behind; the ground goes on the next pass.
      const free = ground.filter((k) => !stroke.done.has(k));
      edit = shapeGround(world, { op: "paint", mat: Mat.Grass }, free, 0);
      const gone = new Set(edit.remove.map((o) => o.id));
      edit = { ...edit, remove: [...edit.remove, ...objects.filter((o) => !gone.has(o.id))] };
      for (const o of objects) for (const k of tilesUnder(world, o)) if (s.brush === 1) stroke.done.add(k);
    } else {
      const tool = this.ground(s);
      if (!tool) return;
      const t = stage.tileAt(p);
      const tiles = brushTiles(world, t.x, t.y, s.brush).filter((k) => !stroke.done.has(k));
      for (const k of tiles) stroke.done.add(k);
      edit = shapeGround(world, tool, tiles, stroke.flat);
    }
    if (isEmpty(edit)) return;
    stage.commit(edit);
    stroke.edit = merge(stroke.edit, edit);
    this.report();
  }

  release(p: Point): void {
    this.at = p;
    if (this.stroke) {
      const { edit } = this.stroke;
      this.stroke = null;
      if (!isEmpty(edit)) this.remember(edit);
    } else if (this.moving) {
      const o = this.picked();
      this.moving = false;
      if (o) this.replace(o, this.spot(o.key, o.variant, o.facing, p));
    }
    this.refresh();
  }

  cancel(): void {
    if (this.stroke && !isEmpty(this.stroke.edit)) this.stage.commit(invert(this.stroke.edit));
    this.stroke = null;
    this.moving = false;
    this.at = null;
    this.report();
    this.refresh();
  }

  tap(p: Point, touch: boolean): void {
    const s = useIsland.getState();
    const on = s.item || s.erasing ? undefined : this.stage.objectAt(p);
    const way = on && WAY[on.key];
    if (this.key(s)) this.place(p);
    else if (s.panel === "inventory" && !s.item) {
      const o = this.stage.objectAt(p);
      if (o) s.set({ selected: { id: o.id, label: defOf(o.key).label, way: WAY[o.key] } });
      // The first click on open ground lets go of what is picked, the next puts the inventory away.
      else s.set(s.selected ? { selected: null } : { panel: null });
    } else if (way) s.set({ panel: way });
    else if (s.panel && !s.item) s.set({ panel: null });
    else if (!s.item && !s.erasing) this.stage.chat(p);
    this.at = touch ? null : p;
    this.refresh();
  }

  drop(p: Point): void {
    const s = useIsland.getState();
    if (this.key(s)) this.place(p);
    else if (this.press(p)) this.release(p);
    this.at = null;
    useIsland.getState().set({ item: null });
    this.refresh();
  }

  private place(p: Point): void {
    const s = useIsland.getState();
    const key = this.key(s);
    if (!key) return;
    const spot = this.spot(key, this.variant, this.facing, p);
    const verdict = canPlace(this.stage.world, spot);
    if (!verdict.ok) {
      s.say(tr(verdict.why));
      return;
    }
    this.do({ tiles: [], add: [{ ...spot, id: this.ids++ }], remove: verdict.clears });
    if (key === "building.rocket") s.say(tr("The rocket is ready. Put the tool away and click it to fly above the clouds."));
    if (key === GATE) s.say(tr("The gate is open. Put the tool away and click it to step through."));
    if (isPlant(key)) this.variant = Math.floor(Math.random() * defOf(key).variants);
  }

  /** Puts an object somewhere else, or turned another way. */
  private replace(o: Placed, to: Omit<Placed, "id">): void {
    const s = useIsland.getState();
    if (o.x === to.x && o.y === to.y && o.facing === to.facing && o.variant === to.variant) return;
    const verdict = canPlace(this.stage.world, to, o.id);
    if (!verdict.ok) {
      s.say(tr(verdict.why));
      return;
    }
    const made = { ...to, id: this.ids++ };
    this.do({ tiles: [], add: [made], remove: [o, ...verdict.clears] });
    s.set({ selected: { id: made.id, label: defOf(o.key).label, way: WAY[o.key] } });
  }

  turn(): void {
    const s = useIsland.getState();
    const next = (key: SpriteKey, variant: number, facing: number): [number, number] => {
      const { variants, facings } = defOf(key);
      const n = (variant * facings + facing + 1) % (variants * facings);
      return [Math.floor(n / facings), n % facings];
    };
    const key = this.key(s);
    const o = this.picked();
    if (key) [this.variant, this.facing] = next(key, this.variant, this.facing);
    else if (o && !this.moving) {
      const [variant, facing] = next(o.key, o.variant, o.facing);
      const [w, d] = footprintOf(o.key, o.facing);
      const large = w > 1 || d > 1;
      const mid = large ? snap(o.key, facing, o.x - w / 2, o.y - d / 2) : { x: o.x, y: o.y };
      this.replace(o, { key: o.key, variant, facing, ...mid, mine: true });
    }
    this.refresh();
  }

  removePicked(): void {
    const o = this.picked();
    if (!o || this.moving) return;
    this.do({ tiles: [], add: [], remove: [o] });
    this.refresh();
  }

  clear(what: "mine" | "all"): void {
    const remove = this.stage.world.objects.filter((o) => what === "all" || o.mine);
    if (!remove.length) return;
    this.do({ tiles: [], add: [], remove });
    useIsland.getState().say(tr("{n} removed. Undo brings them back.", { n: remove.length }));
    this.refresh();
  }

  /** A change that was worked out elsewhere, with its own step of undo. */
  lay(e: Edit): void {
    useIsland.getState().set({ selected: null });
    this.do(e);
    this.refresh();
  }

  private do(e: Edit): void {
    this.stage.commit(e);
    this.remember(e);
  }

  private remember(e: Edit): void {
    this.past.push(e);
    if (this.past.length > HISTORY) this.past.shift();
    this.future = [];
    this.report();
  }

  step(back: boolean): void {
    if (this.stroke || this.moving) return;
    const e = (back ? this.past : this.future).pop();
    if (!e) return;
    this.stage.commit(back ? invert(e) : e);
    (back ? this.future : this.past).push(e);
    this.report();
    this.refresh();
  }

  private report(): void {
    const s = useIsland.getState();
    const { objects } = this.stage.world;
    s.set({
      canUndo: this.past.length > 0,
      canRedo: this.future.length > 0,
      count: { mine: objects.reduce((n, o) => n + (o.mine ? 1 : 0), 0), all: objects.length },
      ...(s.selected && !this.picked() ? { selected: null } : {}),
    });
  }
}
