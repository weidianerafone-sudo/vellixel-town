import { berth, isDock } from "../world/pier";
import { peel } from "../world/rails";
import { isCrop, isPlant, itemOf, type Item } from "../art/catalog";
import { defOf, footprintOf, type SpriteKey } from "../art/registry";
import type { Spot, Town } from "../city/town";
import { tr } from "../i18n";
import { useOptions } from "../state/options";
import { useIsland, type Draft, type IslandState } from "../state/store";
import { brushTiles, canPlace, invert, isEmpty, nextId, shapeGround, snap, tilesUnder, type Edit } from "../world/edit";
import { spinEdit } from "../world/spin";
import { isWay, Mat, type Placed, type World } from "../world/types";
import { lay } from "../world/quarter";
import type { Point } from "./camera";
import { Layout } from "./layout";
import type { Reach } from "./reachMap";
import type { Tool } from "./controls";

/** What the editor needs from the picture. */
export interface Stage {
  readonly world: World;
  commit(e: Edit): void;
  /** Topmost object drawn at a world pixel. */
  objectAt(p: Point): Placed | undefined;
  /** Tile position of the ground at a world pixel. */
  tileAt(p: Point): Point;
  /** World pixel of the front corner of a building, or of the foot of what is smaller. */
  frontOf(o: Omit<Placed, "id">): Point;
  /** World pixel of a corner between tiles, and the tile in the middle of the screen. */
  cornerAt(x: number, y: number): Point;
  middle(): Point;
  /** Brings a tile to the middle, with room for something so many tiles wide and deep together. */
  visit(x: number, y: number, tiles: number): void;
  /** Takes things out of the picture until the next preview. */
  hide(ids: number[]): void;
  preview(p: { spot: Omit<Placed, "id">; ok: boolean; lifted?: number } | null): void;
  outline(tiles: number[], ok: boolean): void;
  redden(ids: number[]): void;
  /** Shows how far a service reaches. */
  reach(r: Reach | null): void;
  /** Shows the buildings that a zone would get. */
  plan(spots: Spot[], look?: "thin" | "solid" | "red"): void;
  /** A sum of money over a tile. */
  float(sum: number, k: number): void;
  /** Dust of a star that was picked up at a world pixel. */
  sparkle(dust: number, p: Point): void;
  /** Whoever walks or stands at a world pixel says something. True when it was somebody on the way, whom nobody can pick. */
  chat(p: Point): boolean;
}

/** By how many quarters the island turned, and where a world pixel of before lies now. */
export interface Turned {
  times: number;
  at: (p: Point) => Point;
}

/** What the engine needs from the hand that builds, in a town or on a free island. */
export interface Hand extends Tool {
  destroy(): void;
  reset(): void;
  turn(): void;
  /** The green tick: what waits is built. `again` keeps the tool in hand. */
  confirm(again: boolean): void;
  /** The red cross: what waits goes, and so does the tool. */
  discard(): void;
  /** World pixel under which the buttons for what waits belong. */
  pin(): Point | null;
  /** World pixel beside which the size of a drag is told. */
  tip?(): Point | null;
  removePicked(): void;
  /** The island turned a quarter under the hand, and everything in it turns along. */
  spun(how: Turned, town: Town | null): void;
  clear(what: "mine" | "all"): void;
  step(back: boolean): void;
}

/** The pointer is on a thing that waits, or close to it, so a drag moves the thing. */
export function near(p: Point, spot: Omit<Placed, "id">, front: Point): boolean {
  const [w, d] = footprintOf(spot.key, spot.facing);
  return Math.abs(p.x - front.x - (d - w) * 8) < (w + d) * 8 + 22 && p.y < front.y + 18 && p.y > front.y - (w + d) * 8 - 56;
}

/** Tells the interface what waits, and only when it changed. */
export function showDraft(next: Draft | null): void {
  const s = useIsland.getState();
  const was = s.draft;
  if (was === next || (was && next && was.ok === next.ok && was.why === next.why && was.cost === next.cost && was.turns === next.turns && was.again === next.again && was.undo === next.undo && was.redo === next.redo)) return;
  s.set({ draft: next });
}

export const canTurn = (key: SpriteKey) => defOf(key).facings * defOf(key).variants > 1;

const HISTORY = 200;
const GATE: SpriteKey = "building.moongate";
/** What leads to another world, and the panel that asks for the way. */
const WAY: Partial<Record<SpriteKey, "gate" | "heaven" | "abyss">> = { [GATE]: "gate", "building.rocket": "heaven", "building.subdock": "abyss", "building.subpier": "abyss" };
const none = (): Edit => ({ tiles: [], add: [], remove: [] });
const isPaved = (m: number) => isWay(m) || m === Mat.Step || m === Mat.Moss || m === Mat.Paddy || m >= Mat.Crystal;

export class Editor implements Hand {
  private past: Edit[] = [];
  private future: Edit[] = [];
  private ids = 0;
  private at: Point | null = null;
  private variant = 0;
  private facing = 0;
  /** What a drag has passed over so far. It is only outlined, and the work is done when the pointer lets go. */
  private stroke: { tiles: Set<number>; objects: Set<number>; last: Point; flat: number } | null = null;
  /** Where the selected object was taken hold of. */
  private grip: Point = { x: 0, y: 0 };
  /** The selected object is being moved. */
  private moving = false;
  /** The thing in hand lies on the island and waits for the green tick. */
  private pinned = false;
  /** From the pointer to the place of the thing, while it is dragged along. */
  private hold: Point | null = null;
  /** Strokes with the tool in hand that wait for the green tick. The red cross takes them all back. */
  private strokes = 0;
  /** Strokes that undo took back, while the draft still waits. */
  private taken = 0;
  private end: Point | null = null;
  /** A whole quarter in hand. */
  private layout: Layout;
  private stop: () => void;

  constructor(private stage: Stage) {
    this.layout = new Layout(stage, false);
    this.stop = useIsland.subscribe((s, was) => {
      if (s.panel !== was.panel && s.panel !== "inventory" && s.panel !== "plans" && (s.item || s.selected)) s.set({ item: null, selected: null });
      if (s.item !== was.item) {
        this.settle();
        if (!this.layout.take(s.item)) stage.plan([]);
      }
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
    this.stage.plan([]);
  }

  /** A different island is on screen. */
  reset(): void {
    this.past = [];
    this.future = [];
    this.stroke = null;
    this.moving = false;
    this.settle();
    this.ids = nextId(this.stage.world);
    useIsland.getState().set({ item: null, selected: null, erasing: false, carrying: false });
    this.report();
  }

  spun({ at, times }: Turned): void {
    const n = this.stage.world.size;
    for (let i = 0; i < times; i++) {
      this.past = this.past.map((e) => spinEdit(n, e));
      this.future = this.future.map((e) => spinEdit(n, e));
      this.layout.spun();
    }
    this.stroke = null;
    this.moving = false;
    this.hold = null;
    this.at = this.at && at(this.at);
    this.end = this.end && at(this.end);
    const key = this.key(useIsland.getState());
    if (key && defOf(key).facings > 1 && times % 2) this.facing = 1 - this.facing;
    this.refresh();
  }

  /** Nothing waits any more. */
  private settle(): void {
    this.pinned = false;
    this.hold = null;
    this.strokes = this.taken = 0;
    showDraft(null);
  }

  pin(): Point | null {
    if (this.layout.held) return this.layout.pin();
    const s = useIsland.getState();
    const key = this.key(s);
    if (this.pinned && this.at && key) return this.stage.frontOf(this.spot(key, this.variant, this.facing, this.at));
    return (this.strokes || this.taken) && !this.stroke ? this.end : null;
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
    const { world } = this.stage;
    return berth(world, { key, variant, facing, ...snap(key, facing, t.x, t.y), mine: true }, t.x, t.y, (s) => canPlace(world, s, this.picked()?.id));
  }

  /** Redraws ghost, outlines and red marks for the tool in hand. */
  private refresh(): void {
    const s = useIsland.getState();
    const { stage, at } = this;
    const { world } = stage;
    if (this.layout.held) {
      const laid = lay(world, this.layout.held, ...this.layout.place);
      stage.redden([]);
      showDraft({ ok: !laid.why, why: laid.why, cost: null, turns: true, again: true, undo: false, redo: false });
      return this.layout.show(laid);
    }
    const picked = this.picked();
    const key = this.moving ? picked?.key : this.key(s);
    const { stroke } = this;
    stage.redden(at && s.erasing ? [...new Set([...(stroke?.objects ?? []), ...this.victims(at, s.brush).objects.map((o) => o.id)])] : []);
    if (stroke) {
      stage.preview(null);
      const t = stage.tileAt(at ?? stroke.last);
      const under = s.erasing ? this.victims(at ?? stroke.last, s.brush).tiles : key ? [] : brushTiles(world, t.x, t.y, s.brush);
      const taken = world.objects.filter((o) => stroke.objects.has(o.id)).flatMap((o) => tilesUnder(world, o));
      stage.outline([...new Set([...stroke.tiles, ...taken, ...under])], !s.erasing);
      return;
    }
    if (at && key) {
      const spot = this.moving && picked ? this.spot(key, picked.variant, picked.facing, at) : this.spot(key, this.variant, this.facing, at);
      const verdict = canPlace(world, spot, this.moving ? picked?.id : undefined);
      const { ok } = verdict;
      if (this.pinned) showDraft({ ok, why: verdict.ok ? null : verdict.why, cost: null, turns: canTurn(key), again: true, undo: true, redo: false });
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
    return { objects: peel(world.objects.filter((o) => tilesUnder(world, o).some((k) => set.has(k)))), tiles, ground: tiles.filter(paved) };
  }

  hover(p: Point, touch: boolean): void {
    if (touch || this.pinned || this.layout.held) return;
    this.at = p;
    this.refresh();
  }

  leave(): void {
    if (this.stroke || this.moving || this.pinned) return;
    this.at = null;
    this.refresh();
  }

  press(p: Point): boolean {
    const s = useIsland.getState();
    if (this.layout.held) return this.layout.press(p);
    const key = this.key(s);
    if (key && this.pinned && this.at) {
      const spot = this.spot(key, this.variant, this.facing, this.at);
      if (!near(p, spot, this.stage.frontOf(spot))) return false;
      this.hold = { x: this.at.x - p.x, y: this.at.y - p.y };
      return true;
    }
    if (s.erasing || this.ground(s) || key?.startsWith("rail.") || (key && isCrop(key))) {
      const t = this.stage.tileAt(p);
      const { world } = this.stage;
      const k = Math.floor(t.y) * world.size + Math.floor(t.x);
      this.stroke = { tiles: new Set(), objects: new Set(), last: p, flat: world.level[k] ?? 0 };
      this.at = p;
      this.dab(p);
      this.refresh();
      return true;
    }
    if (!s.item && s.selected && this.stage.objectAt(p)?.id === s.selected.id) {
      this.at = p;
      this.moving = true;
      this.grip = p;
      this.refresh();
      return true;
    }
    return false;
  }

  drag(p: Point): void {
    if (this.layout.drag(p)) return this.refresh();
    this.at = this.hold ? { x: p.x + this.hold.x, y: p.y + this.hold.y } : p;
    if (this.stroke) {
      // Fill the way from the last point, so a fast sweep leaves no gaps.
      const { last } = this.stroke;
      const steps = Math.min(64, Math.ceil(Math.max(Math.abs(p.x - last.x) / 12, Math.abs(p.y - last.y) / 6)));
      for (let i = 1; i <= steps; i++) this.dab({ x: last.x + ((p.x - last.x) * i) / steps, y: last.y + ((p.y - last.y) * i) / steps });
      this.stroke.last = p;
    }
    this.refresh();
  }

  /** One touch of a brush or the eraser joins the stroke. */
  private dab(p: Point): void {
    const s = useIsland.getState();
    const { stage, stroke } = this;
    if (!stroke) return;
    const { world } = stage;
    if (s.erasing) {
      const { objects, ground } = this.victims(p, s.brush);
      for (const o of objects) stroke.objects.add(o.id);
      for (const k of ground) stroke.tiles.add(k);
      return;
    }
    const t = stage.tileAt(p);
    const key = this.key(s);
    if (key) {
      // Crops are sown with the whole brush, and a track is one tile wide.
      if (isCrop(key)) {
        for (const k of brushTiles(world, t.x, t.y, s.brush)) if (canPlace(world, this.track(key, k % world.size, Math.floor(k / world.size))).ok) stroke.tiles.add(k);
        return;
      }
      const [x, y] = [Math.floor(t.x), Math.floor(t.y)];
      if (canPlace(world, this.track(key, x, y)).ok) stroke.tiles.add(y * world.size + x);
    } else for (const k of brushTiles(world, t.x, t.y, s.brush)) stroke.tiles.add(k);
  }

  private track(key: SpriteKey, x: number, y: number): Omit<Placed, "id"> {
    return { key, variant: isCrop(key) ? (x * 7 + y * 5) % 4 : 0, facing: 0, x: x + 0.5, y: y + 0.5 };
  }

  /** Everything the stroke does to the island, as one change. */
  private work({ tiles, objects, flat }: NonNullable<Editor["stroke"]>): Edit {
    const s = useIsland.getState();
    const { world } = this.stage;
    const key = this.key(s);
    const tool = this.ground(s);
    if (s.erasing) {
      const gone = world.objects.filter((o) => objects.has(o.id));
      // With the small brush an object leaves its paving behind; the ground goes on the next pass.
      const kept = new Set(s.brush === 1 ? gone.flatMap((o) => tilesUnder(world, o)) : []);
      const edit = shapeGround(world, { op: "paint", mat: Mat.Grass }, [...tiles].filter((k) => !kept.has(k)), 0);
      return { ...edit, remove: [...new Set([...edit.remove, ...gone])] };
    }
    if (key) {
      const edit = none();
      const clears = new Set<Placed>();
      for (const k of tiles) {
        const spot = this.track(key, k % world.size, Math.floor(k / world.size));
        const verdict = canPlace(world, spot);
        if (!verdict.ok) continue;
        edit.add.push({ ...spot, id: this.ids++ });
        for (const o of verdict.clears) clears.add(o);
      }
      return { ...edit, remove: [...clears] };
    }
    return tool ? shapeGround(world, tool, [...tiles], flat) : none();
  }

  release(p: Point): void {
    if (this.layout.release()) return;
    if (this.hold) {
      this.drag(p);
      this.hold = null;
      return;
    }
    this.at = p;
    if (this.stroke) {
      const edit = this.work(this.stroke);
      this.stroke = null;
      if (!isEmpty(edit)) {
        this.do(edit);
        if (!useIsland.getState().erasing && useOptions.getState().confirm) {
          this.strokes++;
          this.taken = 0;
          this.end = p;
          this.tell();
        }
      }
    } else if (this.moving) {
      const o = this.picked();
      this.moving = false;
      // A click that hardly moved is no drag: it leaves the thing where it is, and opens a gate, a rocket or a submarine.
      if (Math.hypot(p.x - this.grip.x, p.y - this.grip.y) < 5) {
        const way = o && WAY[o.key];
        if (way) useIsland.getState().set({ panel: way, selected: null });
      } else if (o) this.replace(o, this.spot(o.key, o.variant, o.facing, p));
    }
    this.refresh();
  }

  cancel(): void {
    this.layout.release();
    this.stroke = null;
    this.moving = false;
    this.hold = null;
    if (!this.pinned) this.at = null;
    this.report();
    this.refresh();
  }

  tap(p: Point, touch: boolean): void {
    const s = useIsland.getState();
    if (this.layout.held) {
      this.layout.tap(p);
      return this.refresh();
    }
    const on = s.item || s.erasing ? undefined : this.stage.objectAt(p);
    const way = on && WAY[on.key];
    if (this.key(s)) {
      if (this.rest(p)) return;
      this.place(p);
    } else if (s.panel === "inventory" && !s.item) {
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
    if (this.key(s) && this.rest(p)) return;
    if (this.key(s)) this.place(p);
    else if (this.press(p)) this.release(p);
    this.at = null;
    if (useOptions.getState().confirm) return this.refresh();
    useIsland.getState().set({ item: null });
    this.refresh();
  }

  /** Puts the thing in hand on the island to be looked at. False when things are built at once. */
  private rest(p: Point): boolean {
    if (!useOptions.getState().confirm) return false;
    this.pinned = true;
    this.at = p;
    this.refresh();
    return true;
  }

  /** Puts the quarter down where it lies, as one step of undo. */
  private build(again: boolean): void {
    const s = useIsland.getState();
    const { why, edit } = lay(this.stage.world, this.layout.held!, ...this.layout.place);
    if (why) return s.say(tr(why));
    this.do({ ...edit, add: edit.add.map((o) => ({ ...o, id: this.ids++ })) });
    if (!again) s.set({ item: null, panel: null });
    this.refresh();
  }

  confirm(again: boolean): void {
    if (this.layout.held) return this.build(again);
    const s = useIsland.getState();
    const key = this.key(s);
    if (key && this.pinned && this.at) {
      if (!this.place(this.at)) return;
      this.settle();
      this.at = null;
    }
    const made = this.stage.world.objects[this.stage.world.objects.length - 1];
    if (!again) s.set({ item: null });
    // The way that was just built is offered at once.
    if (!again && key && WAY[key] && made?.key === key) s.set({ selected: { id: made.id, label: defOf(key).label, way: WAY[key] } });
    this.refresh();
  }

  discard(): void {
    for (let n = this.strokes; n > 0; n--) this.step(true);
    this.settle();
    this.at = null;
    useIsland.getState().set({ item: null });
    this.refresh();
  }

  private place(p: Point): boolean {
    const s = useIsland.getState();
    const key = this.key(s);
    if (!key) return false;
    const spot = this.spot(key, this.variant, this.facing, p);
    const verdict = canPlace(this.stage.world, spot);
    if (!verdict.ok) {
      s.say(tr(verdict.why));
      return false;
    }
    this.do({ tiles: [], add: [{ ...spot, id: this.ids++ }], remove: verdict.clears });
    if (isDock(key)) s.say(tr("The submarine is ready. Click it to dive to the sea floor."));
    if (key === "building.rocket") s.say(tr("The rocket is ready. Click it to fly above the clouds."));
    if (key === GATE) s.say(tr("The gate is open. Click it to step through."));
    if (isPlant(key)) this.variant = Math.floor(Math.random() * defOf(key).variants);
    return true;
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
    if (this.layout.held) {
      this.layout.turn();
      return this.refresh();
    }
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

  /** The buttons beside strokes that wait. */
  private tell(): void {
    showDraft({ ok: this.strokes > 0, why: null, cost: null, turns: false, again: false, undo: this.strokes > 0, redo: this.taken > 0 });
  }

  step(back: boolean): void {
    if (this.stroke || this.moving) return;
    if (this.pinned) {
      this.settle();
      this.at = null;
      return this.refresh();
    }
    const e = (back ? this.past : this.future).pop();
    if (!e) return;
    if (this.strokes + this.taken) {
      if (back && this.strokes) [this.strokes, this.taken] = [this.strokes - 1, this.taken + 1];
      else if (!back && this.taken) [this.strokes, this.taken] = [this.strokes + 1, this.taken - 1];
      this.tell();
    }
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
