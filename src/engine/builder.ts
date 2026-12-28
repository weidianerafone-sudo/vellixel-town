import { berth } from "../world/pier";
import { peel } from "../world/rails";
import { findPet } from "../city/favours";
import { gather } from "../city/heaven";
import { isCrop, isPlant, itemOf } from "../art/catalog";
import { defOf, type SpriteKey } from "../art/registry";
import { cityItem, LEAST, SERVICES, Zone, ZONE_NAME, zoneOf, type Land } from "../city/rules";
import { lift } from "../city/circle";
import { gradeOf } from "../city/upgrades";
import { costOf, type Deal, type Offer, type Spot, type Town } from "../city/town";
import { peersOf, tintOf, zoneSize as plainSize } from "../city/zones";
import { tr } from "../i18n";
import { useOptions } from "../state/options";
import { useIsland, type IslandState } from "../state/store";
import { canPlace, snap, tilesUnder } from "../world/edit";
import { joinedLook, lineOf, stopOf, type Line } from "../world/route";
import { spinDeal, spinTile } from "../world/spin";
import type { Placed } from "../world/types";
import type { Point } from "./camera";
import { canTurn, near, showDraft, type Hand, type Stage, type Turned } from "./editor";
import { blockAt, holds, sizeOf, snapped, spunBlock, stretched, tilesOf, type Block } from "./blocks";
import { Layout } from "./layout";
import type { Reach } from "./reachMap";

const HISTORY = 200;
/** Longest side of one drag, in tiles. */
const SPAN = 40;
const MARGIN = 4;

type Drag = "line" | "rect";

/** One drag that waits for the green tick. */
interface Stroke {
  tiles: number[];
  /** The road that a pair of blocks brings along. */
  roads: number[];
  flat: number;
  end: Point;
  box?: [number, number, number, number];
  block?: Block;
}
/** Everything that waits, as it was at one moment. */
interface Shape {
  strokes: Stroke[];
  pinned: boolean;
  at: Point | null;
  variant: number;
  facing: number;
  lies: Layout["state"] | null;
  /** Stops of a line that waits. */
  stops: number[];
}

/** The hand of the player in a town: roads in lines, zones and fields in rectangles, and everything has a price. */
export class Builder implements Hand {
  private past: Deal[] = [];
  private future: Deal[] = [];
  private at: Point | null = null;
  private from: [number, number] | null = null;
  /** The tile at the other end of the drag. It only changes when the pointer is well into the next one. */
  private to: [number, number] | null = null;
  private finger = false;
  /** The rectangle that was drawn last, by its two corners. */
  private box: [number, number, number, number] = [0, 0, 0, 0];
  private variant = 0;
  private facing = 0;
  /** The thing in hand lies on the island and waits for the green tick. */
  private pinned = false;
  /** From the pointer to the place of the thing, while it is dragged along. */
  private hold: Point | null = null;
  /** Roads and zones that wait for the green tick, drag by drag. */
  private strokes: Stroke[] = [];
  /** What waited before each change, and what undo took back. */
  private trail: Shape[] = [];
  private ahead: Shape[] = [];
  /** What the red cross threw away, for whoever pressed it too soon. */
  private dropped: { item: string; shape: Shape; trail: Shape[] } | null = null;
  /** Something that waited was picked up by this press. */
  private lifted = false;
  /** The block under the pointer, where it was when the drag began, and the road of its twin. */
  private block: Block | null = null;
  private base: Block | null = null;
  private grabbed = false;
  private roads: number[] = [];
  private even = false;
  /** Blocks that were built a moment ago, for the next one to line up with. */
  private built: Block[] = [];
  /** A whole quarter in hand. */
  private layout: Layout;
  /** A building that stands already and looks for another place. */
  private carried: Placed | null = null;
  private stop: () => void;

  constructor(private stage: Stage, private town: Town, private changed: () => void) {
    this.layout = new Layout(stage, true);
    this.stop = useIsland.subscribe((s, was) => {
      if (s.item !== was.item) {
        this.settle();
        this.carried = null;
        if (s.moving) s.set({ moving: false });
        this.layout.take(s.item);
      }
      if (s.item !== was.item && lineOf(s.item)) s.say(tr("Click where the line begins, then every stop on its way"));
      if (s.item !== was.item && s.item) {
        const key = this.key(s);
        this.variant = key && isPlant(key) ? Math.floor(Math.random() * defOf(key).variants) : 0;
        if (key && defOf(key).facings === 1) this.facing = 0;
        this.from = null;
      }
      if (s.item !== was.item || s.erasing !== was.erasing || s.selected !== was.selected || s.zoning !== was.zoning || s.layer !== was.layer || (s.selected && s.town !== was.town)) this.refresh();
    });
  }

  destroy(): void {
    this.stop();
    this.stage.reach(null);
    this.stage.plan([]);
  }

  reset(): void {
    this.past = [];
    this.future = [];
    this.from = null;
    this.dropped = null;
    this.built = [];
    this.settle();
    useIsland.getState().set({ item: null, selected: null, erasing: false, carrying: false, quote: null });
    this.report();
  }

  spun({ at, times }: Turned, town: Town | null): void {
    const { stage } = this;
    const n = stage.world.size;
    if (town) this.town = town;
    this.dropped = null;
    [this.trail, this.ahead] = [[], []];
    this.block = this.base = null;
    this.grabbed = this.lifted = false;
    for (let i = 0; i < times; i++) {
      this.past = this.past.map((d) => spinDeal(n, d));
      this.future = this.future.map((d) => spinDeal(n, d));
      this.strokes = this.strokes.map((q) => ({ ...q, tiles: q.tiles.map((k) => spinTile(n, k)), roads: q.roads.map((k) => spinTile(n, k)), ...(q.block ? { block: spunBlock(n, q.block) } : {}), ...(q.box ? { box: [n - 1 - q.box[1], q.box[0], n - 1 - q.box[3], q.box[2]] as [number, number, number, number] } : {}) }));
      this.built = this.built.map((b) => spunBlock(n, b));
      this.layout.spun();
      this.stops = this.stops.map((k) => spinTile(n, k));
    }
    this.strokes = this.strokes.map((q) => ({ ...q, end: at(q.end) }));
    this.from = this.to = this.hold = null;
    this.at = this.at && at(this.at);
    const key = this.key(useIsland.getState());
    if (key && defOf(key).facings > 1 && times % 2) this.facing = 1 - this.facing;
    if (this.carried) this.carried = stage.world.objects.find((o) => o.id === this.carried!.id) ?? null;
    this.refresh();
  }

  /** Nothing waits any more. */
  private settle(): void {
    this.pinned = false;
    this.hold = null;
    this.stops = [];
    this.strokes = [];
    [this.trail, this.ahead] = [[], []];
    this.block = this.base = null;
    this.grabbed = this.lifted = false;
    showDraft(null);
  }

  private get shape(): Shape {
    return { strokes: [...this.strokes], pinned: this.pinned, at: this.at, variant: this.variant, facing: this.facing, lies: this.layout.held ? this.layout.state : null, stops: this.stops };
  }
  private restore(q: Shape): void {
    this.strokes = [...q.strokes];
    this.pinned = q.pinned;
    this.at = q.pinned ? q.at : null;
    [this.variant, this.facing] = [q.variant, q.facing];
    if (q.lies) this.layout.state = q.lies;
    this.stops = q.stops;
    this.block = this.base = this.from = this.to = this.hold = null;
    this.grabbed = this.lifted = false;
  }
  /** Remembers what waits before it changes. */
  private mark(): void {
    this.trail.push(this.shape);
    if (this.trail.length > HISTORY) this.trail.shift();
    this.ahead = [];
  }
  /** Something lies on the island and waits. */
  private get waiting(): boolean {
    return this.pinned || !!this.strokes.length || !!this.layout.held || !!this.stops.length;
  }
  private get steps(): { undo: boolean; redo: boolean } {
    return { undo: this.trail.length > 0 || (this.waiting && !this.layout.held && !this.carried), redo: this.ahead.length > 0 };
  }

  // Whole lines, from stop to stop

  /** Tiles where the player wants the line to stop. */
  private stops: number[] = [];
  private known: { name: string; offer: ReturnType<Town["offerLine"]> } | null = null;
  /** Works a line out anew only when something changed. */
  private lineOffer(line: Line): ReturnType<Town["offerLine"]> {
    const name = [line.kind, line.realm, this.stops.join(), this.town.city.day, this.stage.world.objects.length, this.town.city.rank].join();
    if (this.known?.name !== name) this.known = { name, offer: this.town.offerLine(line, this.stops) };
    return this.known.offer;
  }
  private addStop(p: Point): void {
    const [x, y] = this.tile(p);
    const n = this.stage.world.size;
    if (this.stops.some((k) => Math.hypot((k % n) - x, Math.floor(k / n) - y) < 6)) return useIsland.getState().say(tr("The stops need more room between them"));
    this.mark();
    this.stops = [...this.stops, y * n + x];
    this.report();
    this.refresh();
  }
  private showLine(line: Line): void {
    const { stage, town, stops, at } = this;
    stage.redden([]);
    stage.reach(null);
    const o = stops.length ? this.lineOffer(line) : null;
    const poor = !!o?.ok && !town.affords(o.cost);
    stage.plan(o ? joinedLook(stage.world, o.laid.add) : [], o && !o.ok && o.laid.why ? "red" : "solid");
    stage.hide(o?.laid.clears.map((q) => q.id) ?? []);
    const key = stopOf(line);
    const [w, d] = defOf(key).size;
    // What a click here would add.
    const next = at && !this.finger ? this.tile(at) : null;
    const square = next ? tilesUnder(stage.world, { key, facing: 0, ...snap(key, 0, next[0] + 0.5, next[1] + 0.5) }) : [];
    stage.outline([...new Set([...(o?.laid.tiles ?? []), ...(o?.laid.roads ?? []), ...(square.length === w * d ? square : [])])], !o || o.ok || !o.laid.why);
    if (stops.length) showDraft({ ok: o!.ok && !poor && stops.length > 1, why: !o!.ok ? o!.why : stops.length < 2 ? "Now click the next stop" : poor ? "Not enough money" : null, cost: o!.ok && stops.length > 1 ? o!.cost : null, turns: false, again: false, ...this.steps });
    else if (this.ahead.length) showDraft({ ok: false, why: null, cost: null, turns: false, again: false, ...this.steps });
  }
  /** Buys the line. */
  private buildLine(line: Line): void {
    if (this.stops.length < 2) return useIsland.getState().say(tr("Now click the next stop"));
    const s = useIsland.getState();
    if (!this.take(this.lineOffer(line))) return;
    this.settle();
    this.at = null;
    s.set({ item: null, panel: null });
    const flies = line.kind === "plane";
    s.say(tr(flies ? "The airfields are open. Planes fly between them." : "The line is ready. You can join more stops to it at any time."));
    this.report();
    this.refresh();
  }

  /** Side of the blocks that a zone is painted in, or 0 for drags of any size. */
  private side(s: IslandState): number {
    const zone = s.erasing ? null : zoneOf(s.item);
    return zone && s.block ? Math.max(s.block, LEAST[zone]) : 0;
  }
  /** Finds the block for this place of the pointer. */
  private lay(p: Point, s: IslandState): Block {
    const { world } = this.stage;
    const n = world.size;
    const { town } = this;
    const [x, y] = this.reached(p);
    const waits = new Set(this.strokes.flatMap((q) => [...q.tiles, ...q.roads]));
    const ways = new Set(this.strokes.flatMap((q) => q.roads));
    const others = [...this.strokes.flatMap((q) => (q.block ? [q.block] : [])), ...this.built];
    const fit = (b: Block) => {
      const r = snapped(b, n, MARGIN, others, (k) => (waits.has(k) && !ways.has(k)) || !!town.full[k] || !!town.city.zones[k], (k) => ways.has(k) || town.isRoadAt(k));
      this.even = r.even;
      return r.block;
    };
    if (this.from && this.base) {
      const [dx, dy] = [x - this.from[0], y - this.from[1]];
      if (this.grabbed) return dx || dy ? fit({ ...this.base, x: this.base.x + dx, y: this.base.y + dy }) : this.base;
      const far = (v: number) => Math.max(-SPAN, Math.min(SPAN, v));
      const b = stretched(this.base, far(dx), far(dy));
      const [w, d] = sizeOf(b);
      return b.x < MARGIN || b.y < MARGIN || b.x + w > n - MARGIN || b.y + d > n - MARGIN ? (this.block ?? this.base) : b;
    }
    return fit(blockAt([x, y], this.side(s), s.twin ? s.twin : null));
  }

  /** Where the size of a drag is shown. */
  tip(): Point | null {
    return this.from || (this.block && !this.strokes.length) ? this.at : null;
  }

  pin(): Point | null {
    if (this.layout.held) return this.layout.pin();
    const key = this.key(useIsland.getState());
    if (this.pinned && this.at && key) return this.stage.frontOf(this.spot(key, this.at));
    if (this.stops.length) {
      const [k, n] = [this.stops[this.stops.length - 1], this.stage.world.size];
      return this.stage.cornerAt((k % n) + 2, Math.floor(k / n) + 2);
    }
    const last = this.strokes[this.strokes.length - 1] ?? this.ahead[this.ahead.length - 1]?.strokes.at(-1);
    if (this.from || !last) return this.from ? null : (this.ahead.at(-1)?.at ?? null);
    // Beside the nearest corner of the drag, so that the buttons never lie on it.
    const n = this.stage.world.size;
    const xs = [...last.tiles, ...last.roads].map((k) => k % n);
    const ys = [...last.tiles, ...last.roads].map((k) => Math.floor(k / n));
    return last.box || last.block ? this.stage.cornerAt(Math.max(...xs) + 1, Math.max(...ys) + 1) : last.end;
  }

  private key(s: IslandState): SpriteKey | null {
    const item = itemOf(s.item);
    // Crops are sown over a whole field, like a zone.
    return item && !("ground" in item) && !isCrop(item.id) ? item.id : null;
  }

  /** How a drag with the tool in hand spreads, or null for things that are put down one by one. */
  private drags(s: IslandState): Drag | null {
    if (s.erasing) return "rect";
    if (!s.item || this.key(s) || lineOf(s.item)) return null;
    return (cityItem(s.item)?.tab === "Roads" && s.item !== "ground.deck") || s.item === "ground.rail" || s.item === "ground.lane" ? "line" : "rect";
  }

  private tile(p: Point): [number, number] {
    const n = this.stage.world.size;
    const t = this.stage.tileAt(p);
    const keep = (v: number) => Math.max(MARGIN, Math.min(n - MARGIN - 1, Math.floor(v)));
    return [keep(t.x), keep(t.y)];
  }

  /** The far end of a drag. A hand that shakes at the border of a tile changes nothing. */
  private reached(p: Point): [number, number] {
    const next = this.tile(p);
    if (!this.from || !this.to) return next;
    const t = this.stage.tileAt(p);
    const slack = this.finger ? 0.32 : 0.22;
    const hold = (v: number, was: number, now: number) => (v > was - slack && v < was + 1 + slack ? was : now);
    return (this.to = [hold(t.x, this.to[0], next[0]), hold(t.y, this.to[1], next[1])]);
  }

  /** Tiles between the start of the drag and the pointer. */
  private span(p: Point, drag: Drag): number[] {
    const n = this.stage.world.size;
    const state = useIsland.getState();
    this.roads = [];
    if (drag === "rect" && this.side(state)) {
      this.block = this.lay(p, state);
      const { tiles, roads } = tilesOf(this.block, n);
      this.roads = roads;
      return tiles;
    }
    this.block = null;
    const [bx, by] = this.reached(p);
    const [ax, ay] = this.from ?? [bx, by];
    let x = ax + Math.max(-SPAN, Math.min(SPAN, bx - ax));
    let y = ay + Math.max(-SPAN, Math.min(SPAN, by - ay));
    const zone = drag === "rect" ? zoneOf(useIsland.getState().item) : null;
    if (zone && !useIsland.getState().erasing) {
      // No building fits on a strip or a single tile, so a zone is never smaller than its smallest building.
      const least = LEAST[zone] - 1;
      const grow = (a: number, b: number) => (Math.abs(b - a) >= least ? b : b < a || a + least > n - MARGIN - 1 ? a - least : a + least);
      [x, y] = [grow(ax, x), grow(ay, y)];
    }
    const out: number[] = [];
    if (drag === "line") {
      // The long way first, then one corner.
      const wide = Math.abs(x - ax) >= Math.abs(y - ay);
      const [cx, cy] = wide ? [x, ay] : [ax, y];
      const run = (x0: number, y0: number, x1: number, y1: number) => {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 0; i <= steps; i++) out.push((y0 + Math.sign(y1 - y0) * i) * n + x0 + Math.sign(x1 - x0) * i);
      };
      run(ax, ay, cx, cy);
      run(cx, cy, x, y);
      this.length = new Set(out).size;
      if (this.wide(state)) {
        // The second row lies below the first, or to its right.
        const across = (x0: number, y0: number, x1: number, y1: number, flat: boolean) => run(x0 + (flat ? 0 : 1), y0 + (flat ? 1 : 0), x1 + (flat ? 0 : 1), y1 + (flat ? 1 : 0));
        across(ax, ay, cx, cy, wide);
        if (cx !== x || cy !== y) {
          across(cx, cy, x, y, !wide);
          out.push((cy + 1) * n + cx + 1, (cy + 1) * n + cx, cy * n + cx + 1);
        }
      }
      return [...new Set(out)];
    }
    this.box = [ax, ay, x, y];
    for (let j = Math.min(ay, y); j <= Math.max(ay, y); j++) for (let i = Math.min(ax, x); i <= Math.max(ax, x); i++) out.push(j * n + i);
    return out;
  }

  private length = 0;
  /** Roads for wheels and feet can be two tiles wide. */
  private wide(s: IslandState): boolean {
    return s.lanes === 2 && !s.erasing && cityItem(s.item)?.tab === "Roads" && this.drags(s) === "line";
  }

  /** Takes up a building to put it somewhere else. */
  carry(id: number): void {
    const o = this.stage.world.objects.find((q) => q.id === id);
    const s = useIsland.getState();
    if (!o || !this.town.movable(o)) return s.say(tr("This has to stay where it is"));
    s.set({ item: o.key, selected: null, panel: null, erasing: false });
    this.carried = o;
    s.set({ moving: true });
    [this.variant, this.facing] = [o.variant, o.facing];
    this.at = this.stage.frontOf(o);
    this.pinned = true;
    this.refresh();
  }
  /** What it takes to put the thing in hand there. */
  private place(spot: Omit<Placed, "id">): Offer {
    return this.carried ? this.town.offerMove(this.carried, spot) : this.town.offerThing(spot);
  }

  private spot(key: SpriteKey, p: Point): Omit<Placed, "id"> {
    const t = this.stage.tileAt(p);
    return berth(this.stage.world, { key, variant: this.variant, facing: this.facing, ...snap(key, this.facing, t.x, t.y), mine: true }, t.x, t.y, (s) => canPlace(this.stage.world, s, this.carried?.id));
  }

  /** What the eraser takes: the building under a click, or everything in a rectangle. */
  private victims(p: Point): { objects: Placed[]; tiles: number[] } {
    const { stage } = this;
    const tiles = this.span(p, "rect");
    if (tiles.length === 1) {
      const o = stage.objectAt(p);
      return o ? { objects: [o], tiles: [] } : { objects: [], tiles };
    }
    const set = new Set(tiles);
    return { objects: peel(stage.world.objects.filter((o) => tilesUnder(stage.world, o).some((k) => set.has(k)))), tiles };
  }

  /** `alone` leaves out the drags that wait already. */
  private offer(p: Point | null, s: IslandState, alone = false): { offer: Offer; tiles: number[]; roads: number[]; objects: Placed[] } | null {
    const { town, stage } = this;
    const drag = this.drags(s);
    if (!drag) return null;
    if (s.erasing) {
      if (!p) return null;
      const { objects, tiles } = this.victims(p);
      return { offer: town.offerClear(objects, tiles), tiles: tiles.length ? tiles : objects.flatMap((o) => tilesUnder(stage.world, o)), roads: [], objects };
    }
    const kept = alone ? [] : this.strokes;
    // While drags wait, only a new drag adds to them, and not a mouse that passes by.
    const now = p && (this.from || !kept.length) ? this.span(p, drag) : [];
    const roads = [...new Set([...kept.flatMap((q) => q.roads), ...(now.length ? this.roads : [])])];
    const ways = new Set(roads);
    const tiles = (kept.length ? [...new Set([...kept.flatMap((q) => q.tiles), ...now])] : now).filter((k) => !ways.has(k));
    if (!tiles.length) return null;
    const id = s.item!;
    const offer = roads.length ? town.offerStreet(id, tiles, roads, kept[0]?.flat ?? this.level(p!)) : zoneOf(id) !== null ? town.offerZone(id, tiles) : isCrop(id) ? town.offerField(id as SpriteKey, tiles) : town.offerGround(id, tiles, kept[0]?.flat ?? this.level(p!));
    return { offer, tiles, roads, objects: [] };
  }

  private level(p: Point): number {
    const { world } = this.stage;
    const [x, y] = this.from ?? this.tile(p);
    return world.level[y * world.size + x];
  }

  private refresh(): void {
    const s = useIsland.getState();
    const { stage, at, town } = this;
    const { world } = stage;
    const key = this.key(s);
    const line = s.erasing ? null : lineOf(s.item);
    if (line) return this.showLine(line);
    if (this.layout.held) {
      const o = town.offerQuarter(this.layout.held, ...this.layout.place);
      const poor = o.ok && !town.affords(o.cost);
      stage.redden([]);
      stage.reach(null);
      showDraft({ ok: o.ok && !poor, why: !o.ok ? o.why : poor ? "Not enough money" : null, cost: o.ok ? o.cost : null, turns: true, again: true, ...this.steps });
      return this.layout.show(o.laid, s.item!.startsWith("plan.plot-") ? town.sketchPlot(this.layout.held, ...this.layout.place) : undefined);
    }
    let quote: IslandState["quote"] = null;
    let spots: Spot[] = [];
    const picked = s.selected ? world.objects.find((o) => o.id === s.selected!.id) : undefined;
    if (at && key && !s.erasing) {
      const spot = this.spot(key, at);
      const o = this.place(spot);
      const poor = o.ok && !town.affords(o.cost);
      stage.redden([]);
      if (this.pinned) showDraft({ ok: o.ok && !poor, why: !o.ok ? o.why : poor ? "Not enough money" : null, cost: o.ok ? o.cost : null, turns: canTurn(key), again: !this.carried, ...this.steps });
      stage.preview({ spot, ok: o.ok && !poor, lifted: this.carried?.id });
      stage.outline(tilesUnder(world, spot), o.ok && !poor);
      stage.reach(this.zone(spot));
    } else {
      stage.preview(null);
      const plan = at || this.strokes.length ? this.offer(at, s) : null;
      stage.reach(picked && !s.layer ? this.zone(picked, s.zoning) : null);
      stage.redden(plan && s.erasing ? plan.objects.map((o) => o.id) : []);
      if (plan) {
        const { offer, tiles, roads } = plan;
        const poor = offer.ok && offer.cost > 0 && !town.affords(offer.cost);
        stage.outline([...tiles, ...roads], offer.ok && !poor && !s.erasing);
        const zone = s.erasing ? null : zoneOf(s.item);
        if (zone && offer.ok) spots = town.sketch(zone, tiles, roads);
        if (this.strokes.length) showDraft({ ok: offer.ok && !poor, why: !offer.ok ? offer.why : poor ? "Not enough money" : null, cost: offer.ok ? offer.cost : null, turns: false, again: true, ...this.steps });
        if (this.from || zone || this.strokes.length) quote = offer.ok ? { cost: offer.cost, why: poor ? "Not enough money" : null, ...(zone ? { builds: spots.length, warn: spots.length ? undefined : "Needs a road beside it", far: roads.length ? 0 : tiles.filter((k) => !town.reaches(k, zone)).length } : {}) } : { cost: 0, why: offer.why };
      }
      // Everything was taken back, and redo can still bring it again.
      if (!this.strokes.length && !this.from && this.ahead.length) showDraft({ ok: false, why: null, cost: null, turns: false, again: false, ...this.steps });
      if (!plan) stage.outline(picked ? tilesUnder(world, picked) : [], true);
    }
    stage.plan(spots);
    const drag = this.from && at ? this.drags(s) : null;
    const [ax, ay, bx, by] = this.box;
    const laid = this.block && at && this.side(s) && !(this.strokes.length && !this.from) ? this.block : null;
    const size = laid ? `${[laid.nx * laid.side, laid.ny * laid.side].join(" x ")}${laid.road ? ` + ${tr("road")} + ${[laid.nx * laid.side, laid.ny * laid.side].join(" x ")}` : ""}${this.even ? `, ${tr("in line")}` : ""}` : drag === "rect" ? [Math.abs(bx - ax) + 1, Math.abs(by - ay) + 1].join(" x ") : drag ? (this.wide(s) ? `${this.length} x 2` : String(this.length)) : null;
    if (size !== s.size) s.set({ size });
    if (quote?.far !== s.quote?.far || quote?.cost !== s.quote?.cost || quote?.why !== s.quote?.why || quote?.builds !== s.quote?.builds || quote?.warn !== s.quote?.warn) s.set({ quote });
  }

  /** The zone of a building that stands, or of one in hand. */
  private zone(o: Omit<Placed, "id"> & { id?: number }, look: IslandState["zoning"] = null): Reach | null {
    const { town } = this;
    const zoneSize = (key: SpriteKey, grade: number) => Math.round(plainSize(key, grade) * lift(town.city, key));
    const own = o.id ?? this.carried?.id;
    const now = own === undefined ? 0 : gradeOf(town.city, own);
    const grade = look?.grade ?? now;
    if (!zoneSize(o.key, 0)) return null;
    const peers = peersOf(town, o.key).filter((p) => p.id !== own).map((p) => ({ at: town.tileOf(p), range: zoneSize(p.key, gradeOf(town.city, p.id)) }));
    return { at: town.tileOf(o), range: zoneSize(o.key, Math.min(now, grade)), ahead: zoneSize(o.key, grade), peers, tint: tintOf(o.key), dim: look ? 0.42 : 0.24 };
  }

  hover(p: Point, touch: boolean): void {
    this.finger = touch;
    if (touch || this.pinned || this.layout.held) return;
    this.at = p;
    this.refresh();
  }

  leave(): void {
    if (this.from || this.pinned) return;
    this.at = null;
    this.block = null;
    this.refresh();
  }

  press(p: Point): boolean {
    const s = useIsland.getState();
    if (this.layout.held) {
      const before = this.shape;
      if (!this.layout.press(p)) return false;
      this.trail.push(before);
      this.ahead = [];
      return true;
    }
    const key = this.key(s);
    if (key && this.pinned && this.at) {
      const spot = this.spot(key, this.at);
      if (!near(p, spot, this.stage.frontOf(spot))) return false;
      this.mark();
      this.hold = { x: this.at.x - p.x, y: this.at.y - p.y };
      return true;
    }
    if (key?.startsWith("rail.")) {
      this.laying = true;
      this.at = p;
      this.track(p);
      return true;
    }
    if (!this.drags(s)) return false;
    this.from = this.tile(p);
    const [x, y] = this.from;
    this.to = [x, y];
    if (this.side(s)) {
      // A block that waits is taken along, and beside it begins a new one.
      const own = this.strokes.findLastIndex((q) => q.block && holds(q.block, [x, y]));
      if (own >= 0) {
        this.mark();
        [this.grabbed, this.lifted] = [true, true];
        this.base = this.strokes.splice(own, 1)[0].block!;
      } else {
        this.from = null;
        this.base = this.lay(p, s);
        this.from = [x, y];
      }
      this.block = this.base;
      this.at = p;
      this.refresh();
      return true;
    }
    // A corner of what waits can be pulled further.
    for (const last of s.erasing ? [] : [...this.strokes].reverse()) {
      if (!last.box) continue;
      const [ax, ay, bx, by] = last.box;
      const inside = x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
      const [left, top] = [Math.abs(x - ax) < Math.abs(x - bx), Math.abs(y - ay) < Math.abs(y - by)];
      if (inside && Math.max(Math.abs(x - (left ? ax : bx)), Math.abs(y - (top ? ay : by))) <= 1) {
        this.from = [left ? bx : ax, top ? by : ay];
        this.mark();
        this.lifted = true;
        this.strokes = this.strokes.filter((q) => q !== last);
        break;
      }
    }
    this.at = p;
    this.refresh();
    return true;
  }

  /** Tracks are drawn in one go, like a road. */
  private laying = false;
  private track(p: Point): void {
    const key = this.key(useIsland.getState());
    if (!key) return;
    const offer = this.town.offerThing(this.spot(key, p));
    if (offer.ok) this.take(offer);
  }

  drag(p: Point): void {
    if (this.layout.drag(p)) return this.refresh();
    if (this.laying && this.at) {
      const last = this.at;
      const steps = Math.min(64, Math.ceil(Math.max(Math.abs(p.x - last.x) / 12, Math.abs(p.y - last.y) / 6)));
      for (let i = 1; i <= steps; i++) this.track({ x: last.x + ((p.x - last.x) * i) / steps, y: last.y + ((p.y - last.y) * i) / steps });
    }
    this.at = this.hold ? { x: p.x + this.hold.x, y: p.y + this.hold.y } : p;
    this.refresh();
  }

  release(p: Point): void {
    if (this.layout.release()) return;
    if (this.laying) {
      this.laying = false;
      return;
    }
    if (this.hold) {
      this.drag(p);
      this.hold = null;
      return;
    }
    if (!this.from) return;
    const s = useIsland.getState();
    const waits = !s.erasing && useOptions.getState().confirm;
    const plan = this.offer(p, s, waits);
    const flat = this.level(p);
    const block = this.side(s) && this.block ? this.block : undefined;
    const box = this.drags(s) === "rect" && !block ? this.box : undefined;
    const { lifted } = this;
    this.from = this.to = this.block = this.base = null;
    this.grabbed = this.lifted = false;
    // A finger leaves nothing behind that points at a tile.
    this.at = null;
    if (plan && waits && plan.offer.ok) {
      if (!lifted) this.mark();
      this.strokes.push({ tiles: plan.tiles, roads: plan.roads, flat, end: p, box, block });
      this.report();
    } else if (lifted) {
      // It does not fit there, so it goes back to where it was.
      this.restore(this.trail.pop()!);
      if (plan && !plan.offer.ok) s.say(tr(plan.offer.why));
    } else if (plan && this.take(plan.offer) && block) this.recall([block]);
    this.refresh();
  }

  cancel(): void {
    this.layout.release();
    if (this.lifted && this.trail.length) this.restore(this.trail.pop()!);
    this.from = this.base = this.block = null;
    this.hold = null;
    if (!this.pinned) this.at = null;
    this.refresh();
  }

  tap(p: Point, touch: boolean): void {
    const s = useIsland.getState();
    if (this.layout.held) {
      this.mark();
      this.layout.tap(p);
      return this.refresh();
    }
    if (lineOf(s.item) && !s.erasing) return this.addStop(p);
    const { x, y } = this.stage.tileAt(p);
    let star = 0;
    const key = this.key(s);
    if (key) {
      if (this.rest(p)) return;
      const moves = !!this.carried;
      if (this.take(this.place(this.spot(key, p))) && moves) return s.set({ item: null });
      if (isPlant(key)) this.variant = Math.floor(Math.random() * defOf(key).variants);
    } else if (s.layer) s.set({ layer: null, panel: null });
    else if ((star = gather(this.town, x, y))) {
      this.stage.sparkle(star, p);
      this.changed();
    } else if (findPet(this.town, this.tile(p)[1] * this.stage.world.size + this.tile(p)[0])) this.changed();
    else if (!this.stage.chat(p)) {
      const o = this.stage.objectAt(p);
      if (o && !o.key.startsWith("nature.flowers")) s.set({ selected: { id: o.id, label: defOf(o.key).label }, panel: null });
      else {
        s.set({ selected: null, panel: null });
        const [i, j] = this.tile(p);
        const why = o ? null : this.town.whyEmpty(j * this.stage.world.size + i);
        if (why) s.say(tr(why));
      }
    }
    this.at = touch ? null : p;
    this.refresh();
  }

  drop(p: Point): void {
    const s = useIsland.getState();
    if (lineOf(s.item)) return this.addStop(p);
    const key = this.key(s);
    if (key && this.rest(p)) return;
    if (key) this.take(this.place(this.spot(key, p)));
    else if (this.press(p)) this.release(p);
    this.at = null;
    this.refresh();
  }

  /** Puts the thing in hand on the island to be looked at. False when things are built at once. */
  private rest(p: Point): boolean {
    if (!useOptions.getState().confirm) return false;
    // A mouse that hovers has moved the picture already, but nothing waited there.
    if (this.pinned) this.mark();
    this.pinned = true;
    this.at = p;
    this.refresh();
    return true;
  }

  /** Puts a thing down where it helps most, to be looked at. */
  suggest(key: SpriteKey, x: number, y: number, facing: number): void {
    const s = useIsland.getState();
    s.set({ item: key, panel: null, selected: null, erasing: false });
    this.facing = facing;
    this.pinned = true;
    this.at = this.stage.frontOf({ key, variant: 0, facing, x, y, mine: true });
    this.refresh();
  }

  private recall(blocks: Block[]): void {
    this.built = [...this.built, ...blocks].slice(-24);
  }

  /** Buys the quarter where it lies. */
  private build(again: boolean): void {
    const s = useIsland.getState();
    const o = this.town.offerQuarter(this.layout.held!, ...this.layout.place);
    if (!this.take(o)) return;
    const homes = o.ok && o.deal.zones.some((z) => z[2]);
    if (!again) s.set({ item: null, panel: null });
    if (homes) s.say(tr(s.speed ? "The quarter is ready. People build in its zones by themselves." : "The quarter is ready. People build in its zones when the days go on."));
    this.refresh();
  }

  confirm(again: boolean): void {
    if (this.layout.held) return this.build(again);
    const s = useIsland.getState();
    const line = lineOf(s.item);
    if (line) return this.buildLine(line);
    const key = this.key(s);
    if (this.pinned && this.at && key) {
      if (this.carried) again = false;
      if (!this.take(this.place(this.spot(key, this.at)))) return;
      if (isPlant(key)) this.variant = Math.floor(Math.random() * defOf(key).variants);
    } else {
      const plan = this.strokes.length && !this.from ? this.offer(null, s) : null;
      if (!plan || !this.take(plan.offer)) return;
      this.recall(this.strokes.flatMap((q) => (q.block ? [q.block] : [])));
    }
    this.settle();
    this.at = null;
    if (!again) s.set({ item: null });
    this.report();
    this.refresh();
  }

  discard(): void {
    const { item, say } = useIsland.getState();
    this.dropped = item && !this.carried && (this.strokes.length || this.pinned || this.trail.length || this.stops.length) ? { item, shape: this.shape, trail: this.trail } : null;
    if (this.dropped) say(tr("Taken back. Undo brings it again."));
    this.settle();
    this.from = null;
    this.at = null;
    useIsland.getState().set({ item: null });
    this.report();
    this.refresh();
  }

  /** Buys what is offered, or says why not. True when it was bought. */
  private take(offer: Offer): boolean {
    const { town } = this;
    const s = useIsland.getState();
    if (!offer.ok) {
      s.say(tr(offer.why));
      return false;
    }
    const deal = town.name(offer.deal);
    const why = town.buy(deal);
    if (why) {
      s.say(tr(why));
      return false;
    }
    const cost = costOf(deal);
    const k = deal.tiles[0]?.[0] ?? deal.zones[0]?.[0] ?? (deal.add[0] && tilesUnder(this.stage.world, deal.add[0])[0]);
    if (cost && k !== undefined) this.stage.float(-cost, k);
    const zone = deal.zones.length && !deal.tiles.length && !deal.add.length ? (deal.zones[0][2] as Zone) : Zone.None;
    if (zone) this.tellZone(zone, deal.zones.map((z) => z[0]));
    town.roadsBuilt += deal.tiles.filter((t) => town.isRoadAt(t[0])).length;
    this.past.push(deal);
    if (this.past.length > HISTORY) this.past.shift();
    this.future = [];
    this.dropped = null;
    this.report();
    this.done(deal);
    return true;
  }

  /** Says what happens to a zone now: people build there by themselves, or what they wait for. */
  private tellZone(zone: Land, tiles: number[]): void {
    const { town } = this;
    // The guide has its own words for this.
    if (town.city.guide >= 0) return;
    const s = useIsland.getState();
    const what = ZONE_NAME[zone];
    const far = tiles.filter((k) => !town.reaches(k, zone)).length;
    if (far === tiles.length) s.say(tr("Nothing is built here yet: draw a road beside it."));
    else if (far) s.say(tr("{n} tiles stay empty, because they are more than 3 tiles from a road.", { n: far }));
    else if (town.demand[zone] <= 0.02) s.say(tr(zone === Zone.Home ? "The plots are ready. People come when there is more work." : "The plots are ready. {what} come when more people live here.", { what }));
    else if (!s.speed) s.say(tr("The plots are ready. Building starts when the days go on."));
    else s.say(tr("The plots are ready. The first builders are on their way."));
  }

  private done(d: Deal): void {
    const s = useIsland.getState();
    // Changes to the island itself already count.
    if (!d.tiles.length && !d.add.length && !d.remove.length) s.set({ revision: s.revision + 1, cue: { kind: "ground", at: performance.now() } });
    this.changed();
  }

  turn(): void {
    const { twin, set } = useIsland.getState();
    if (this.layout.held) {
      this.mark();
      this.layout.turn();
      return this.refresh();
    }
    const key = this.key(useIsland.getState());
    // The road between twins runs the other way.
    if (!key && twin && this.side(useIsland.getState())) {
      set({ twin: twin === "x" ? "y" : "x" });
      return this.refresh();
    }
    if (!key) return;
    if (this.pinned) this.mark();
    const { variants, facings } = defOf(key);
    const next = (this.variant * facings + this.facing + 1) % (variants * facings);
    [this.variant, this.facing] = [Math.floor(next / facings), next % facings];
    this.refresh();
  }

  removePicked(): void {
    const { selected } = useIsland.getState();
    const o = selected && this.stage.world.objects.find((q) => q.id === selected.id);
    if (!o) return;
    this.take(this.town.offerClear([o], []));
    this.refresh();
  }

  /** Towns are not cleared at one stroke. */
  clear(): void {}

  step(back: boolean): void {
    if (this.from) return;
    const s = useIsland.getState();
    // What waits goes back step by step, before anything that is built.
    const now = JSON.stringify(this.shape);
    if (back && this.trail.length) {
      const was = this.shape;
      let q = this.trail.pop()!;
      while (this.trail.length && JSON.stringify(q) === now) q = this.trail.pop()!;
      this.ahead.push(was);
      this.restore(q);
      this.report();
      return this.refresh();
    }
    if (!back && this.ahead.length) {
      this.trail.push(this.shape);
      this.restore(this.ahead.pop()!);
      this.report();
      return this.refresh();
    }
    if (this.waiting) {
      if (!back || this.layout.held || this.carried) return;
      this.settle();
      this.at = null;
      this.report();
      return this.refresh();
    }
    if (back && this.dropped) {
      const { item, shape, trail } = this.dropped;
      this.dropped = null;
      s.set({ item, panel: null, selected: null, erasing: false });
      this.restore(shape);
      this.trail = trail;
      this.report();
      return this.refresh();
    }
    const d = (back ? this.past : this.future).pop();
    if (!d) return;
    if (back) {
      const r = this.town.undo(d);
      if (r) {
        this.future.push(r.deal);
        const refund = costOf(r.deal);
        s.say(r.whole ? (refund > 0 ? tr("Undone. {n} mon are back.", { n: refund }) : tr("Undone.")) : tr("Partly undone: new buildings stay. {n} mon are back.", { n: refund }));
        this.done(r.deal);
      } else s.say(tr("Buildings have grown there, so this stays."));
    } else {
      const r = this.town.redo(d);
      if (typeof r === "string") {
        if (r === "Not enough money") this.future.push(d);
        s.say(tr(r));
      } else {
        this.past.push(r);
        this.done(r);
      }
    }
    this.report();
    this.refresh();
  }

  /** The town grew by itself. */
  grown(): void {
    this.report();
    if (this.at || this.strokes.length || this.layout.held || this.stops.length || useIsland.getState().selected) this.refresh();
  }

  private report(): void {
    const s = useIsland.getState();
    const { objects } = this.stage.world;
    const next = { canUndo: this.past.length > 0 || this.waiting || !!this.dropped, canRedo: this.future.length > 0 || this.ahead.length > 0 };
    if (next.canUndo !== s.canUndo || next.canRedo !== s.canRedo) s.set(next);
    if (s.count.all !== objects.length) s.set({ count: { mine: objects.reduce((n, o) => n + (o.mine ? 1 : 0), 0), all: objects.length } });
    if (s.selected && !objects.some((o) => o.id === s.selected!.id)) s.set({ selected: null });
  }
}
