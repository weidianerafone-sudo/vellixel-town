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
import { snap, tilesUnder } from "../world/edit";
import { spinDeal, spinTile } from "../world/spin";
import type { Placed } from "../world/types";
import type { Point } from "./camera";
import { canTurn, near, showDraft, type Hand, type Stage, type Turned } from "./editor";
import { Layout } from "./layout";
import type { Reach } from "./reachMap";

const HISTORY = 200;
/** Longest side of one drag, in tiles. */
const SPAN = 40;
const MARGIN = 4;

type Drag = "line" | "rect";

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
  private strokes: { tiles: number[]; flat: number; end: Point; box?: [number, number, number, number] }[] = [];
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
    this.settle();
    useIsland.getState().set({ item: null, selected: null, erasing: false, carrying: false, quote: null });
    this.report();
  }

  spun({ at, times }: Turned, town: Town | null): void {
    const { stage } = this;
    const n = stage.world.size;
    if (town) this.town = town;
    for (let i = 0; i < times; i++) {
      this.past = this.past.map((d) => spinDeal(n, d));
      this.future = this.future.map((d) => spinDeal(n, d));
      this.strokes = this.strokes.map((q) => ({ ...q, tiles: q.tiles.map((k) => spinTile(n, k)), ...(q.box ? { box: [n - 1 - q.box[1], q.box[0], n - 1 - q.box[3], q.box[2]] as [number, number, number, number] } : {}) }));
      this.layout.spun();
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
    this.strokes = [];
    showDraft(null);
  }

  /** Where the size of a drag is shown. */
  tip(): Point | null {
    return this.from ? this.at : null;
  }

  pin(): Point | null {
    if (this.layout.held) return this.layout.pin();
    const key = this.key(useIsland.getState());
    if (this.pinned && this.at && key) return this.stage.frontOf(this.spot(key, this.at));
    return this.from ? null : (this.strokes[this.strokes.length - 1]?.end ?? null);
  }

  private key(s: IslandState): SpriteKey | null {
    const item = itemOf(s.item);
    // Crops are sown over a whole field, like a zone.
    return item && !("ground" in item) && !isCrop(item.id) ? item.id : null;
  }

  /** How a drag with the tool in hand spreads, or null for things that are put down one by one. */
  private drags(s: IslandState): Drag | null {
    if (s.erasing) return "rect";
    if (!s.item || this.key(s)) return null;
    return cityItem(s.item)?.tab === "Roads" || s.item === "ground.rail" || s.item === "ground.lane" ? "line" : "rect";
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
      return [...new Set(out)];
    }
    this.box = [ax, ay, x, y];
    for (let j = Math.min(ay, y); j <= Math.max(ay, y); j++) for (let i = Math.min(ax, x); i <= Math.max(ax, x); i++) out.push(j * n + i);
    return out;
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
    return { key, variant: this.variant, facing: this.facing, ...snap(key, this.facing, t.x, t.y), mine: true };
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
  private offer(p: Point | null, s: IslandState, alone = false): { offer: Offer; tiles: number[]; objects: Placed[] } | null {
    const { town, stage } = this;
    const drag = this.drags(s);
    if (!drag) return null;
    if (s.erasing) {
      if (!p) return null;
      const { objects, tiles } = this.victims(p);
      return { offer: town.offerClear(objects, tiles), tiles: tiles.length ? tiles : objects.flatMap((o) => tilesUnder(stage.world, o)), objects };
    }
    const kept = alone ? [] : this.strokes;
    // While drags wait, only a new drag adds to them, and not a mouse that passes by.
    const now = p && (this.from || !kept.length) ? this.span(p, drag) : [];
    const tiles = kept.length ? [...new Set([...kept.flatMap((q) => q.tiles), ...now])] : now;
    if (!tiles.length) return null;
    const id = s.item!;
    const offer = zoneOf(id) !== null ? town.offerZone(id, tiles) : isCrop(id) ? town.offerField(id as SpriteKey, tiles) : town.offerGround(id, tiles, kept[0]?.flat ?? this.level(p!));
    return { offer, tiles, objects: [] };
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
    if (this.layout.held) {
      const o = town.offerQuarter(this.layout.held, ...this.layout.place);
      const poor = o.ok && !town.affords(o.cost);
      stage.redden([]);
      stage.reach(null);
      showDraft({ ok: o.ok && !poor, why: !o.ok ? o.why : poor ? "Not enough money" : null, cost: o.ok ? o.cost : null, turns: true, again: true });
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
      if (this.pinned) showDraft({ ok: o.ok && !poor, why: !o.ok ? o.why : poor ? "Not enough money" : null, cost: o.ok ? o.cost : null, turns: canTurn(key), again: !this.carried });
      stage.preview({ spot, ok: o.ok && !poor, lifted: this.carried?.id });
      stage.outline(tilesUnder(world, spot), o.ok && !poor);
      stage.reach(this.zone(spot));
    } else {
      stage.preview(null);
      const plan = at || this.strokes.length ? this.offer(at, s) : null;
      stage.reach(picked && !s.layer ? this.zone(picked, s.zoning) : null);
      stage.redden(plan && s.erasing ? plan.objects.map((o) => o.id) : []);
      if (plan) {
        const { offer, tiles } = plan;
        const poor = offer.ok && offer.cost > 0 && !town.affords(offer.cost);
        stage.outline(tiles, offer.ok && !poor && !s.erasing);
        const zone = s.erasing ? null : zoneOf(s.item);
        if (zone && offer.ok) spots = town.sketch(zone, tiles);
        if (this.strokes.length) showDraft({ ok: offer.ok && !poor, why: !offer.ok ? offer.why : poor ? "Not enough money" : null, cost: offer.ok ? offer.cost : null, turns: false, again: true });
        if (this.from || zone || this.strokes.length) quote = offer.ok ? { cost: offer.cost, why: poor ? "Not enough money" : null, ...(zone ? { builds: spots.length, warn: spots.length ? undefined : "Needs a road beside it", far: tiles.filter((k) => !town.reaches(k, zone)).length } : {}) } : { cost: 0, why: offer.why };
      } else stage.outline(picked ? tilesUnder(world, picked) : [], true);
    }
    stage.plan(spots);
    const drag = this.from && at ? this.drags(s) : null;
    const [ax, ay, bx, by] = this.box;
    const size = drag === "rect" ? [Math.abs(bx - ax) + 1, Math.abs(by - ay) + 1].join(" x ") : drag ? String(this.span(at!, drag).length) : null;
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
    this.refresh();
  }

  press(p: Point): boolean {
    const s = useIsland.getState();
    if (this.layout.held) return this.layout.press(p);
    const key = this.key(s);
    if (key && this.pinned && this.at) {
      const spot = this.spot(key, this.at);
      if (!near(p, spot, this.stage.frontOf(spot))) return false;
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
    // A corner of what waits can be pulled further.
    const last = this.strokes[this.strokes.length - 1];
    const [x, y] = this.from;
    if (last?.box && !s.erasing) {
      const [ax, ay, bx, by] = last.box;
      const inside = x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
      const [left, top] = [Math.abs(x - ax) < Math.abs(x - bx), Math.abs(y - ay) < Math.abs(y - by)];
      if (inside && Math.max(Math.abs(x - (left ? ax : bx)), Math.abs(y - (top ? ay : by))) <= 1) {
        this.from = [left ? bx : ax, top ? by : ay];
        this.strokes.pop();
      }
    }
    this.to = [x, y];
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
    const box = this.drags(s) === "rect" ? this.box : undefined;
    this.from = this.to = null;
    // A finger leaves nothing behind that points at a tile.
    this.at = null;
    if (plan && waits && plan.offer.ok) {
      this.strokes.push({ tiles: plan.tiles, flat, end: p, box });
      this.report();
    } else if (plan) this.take(plan.offer);
    this.refresh();
  }

  cancel(): void {
    this.layout.release();
    this.from = null;
    this.hold = null;
    if (!this.pinned) this.at = null;
    this.refresh();
  }

  tap(p: Point, touch: boolean): void {
    const s = useIsland.getState();
    if (this.layout.held) {
      this.layout.tap(p);
      return this.refresh();
    }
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
    this.pinned = true;
    this.at = p;
    this.refresh();
    return true;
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
    const key = this.key(s);
    if (this.pinned && this.at && key) {
      if (this.carried) again = false;
      if (!this.take(this.place(this.spot(key, this.at)))) return;
      if (isPlant(key)) this.variant = Math.floor(Math.random() * defOf(key).variants);
    } else {
      const plan = this.strokes.length && !this.from ? this.offer(null, s) : null;
      if (!plan || !this.take(plan.offer)) return;
    }
    this.settle();
    this.at = null;
    if (!again) s.set({ item: null });
    this.report();
    this.refresh();
  }

  discard(): void {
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
    if (this.layout.held) {
      this.layout.turn();
      return this.refresh();
    }
    const key = this.key(useIsland.getState());
    if (!key) return;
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
    if (this.pinned || this.strokes.length) {
      // The last drag that waits is taken back first.
      if (!back) return;
      this.strokes.pop();
      if (this.pinned || !this.strokes.length) this.settle();
      this.at = null;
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
    if (this.at || this.strokes.length || this.layout.held || useIsland.getState().selected) this.refresh();
  }

  private report(): void {
    const s = useIsland.getState();
    const { objects } = this.stage.world;
    const next = { canUndo: this.past.length > 0 || this.strokes.length > 0, canRedo: this.future.length > 0 };
    if (next.canUndo !== s.canUndo || next.canRedo !== s.canRedo) s.set(next);
    if (s.count.all !== objects.length) s.set({ count: { mine: objects.reduce((n, o) => n + (o.mine ? 1 : 0), 0), all: objects.length } });
    if (s.selected && !objects.some((o) => o.id === s.selected!.id)) s.set({ selected: null });
  }
}
