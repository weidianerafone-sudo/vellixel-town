import { useIsland } from "../state/store";
import type { Spot } from "../city/town";
import { planOf } from "../world/plans";
import { isWay } from "../world/types";
import { cornerOf, roomFor, placedAt, quarterOf, type Laid, type Quarter } from "../world/quarter";
import type { Point } from "./camera";
import type { Stage } from "./editor";

/** A ready-made quarter in hand. It always lies on the island at once, to be moved about until the green tick. */
export class Layout {
  private turned = 0;
  private corner: [number, number] = [0, 0];
  private grip: [number, number] | null = null;
  private quarter: Quarter | null = null;
  /** With its houses. */
  private look: Quarter | null = null;

  constructor(private stage: Stage, private town: boolean) {}

  get held(): Quarter | null {
    return this.quarter;
  }
  get place(): [number, number] {
    return this.corner;
  }

  /** Takes up what the menu says, or lets go. True when a quarter is in hand now. */
  get state(): { corner: [number, number]; turned: number } {
    return { corner: this.corner, turned: this.turned };
  }
  /** Goes back to where it lay, for undo. */
  set state({ corner, turned }) {
    const plan = planOf(useIsland.getState().item);
    if (!plan || !this.quarter) return;
    [this.corner, this.turned] = [corner, turned];
    this.quarter = quarterOf(plan, this.town, turned);
    this.look = quarterOf(plan, false, turned);
  }

  take(item: string | null): boolean {
    const plan = planOf(item);
    this.turned = 0;
    this.grip = null;
    this.quarter = plan ? quarterOf(plan, this.town) : null;
    this.look = plan ? quarterOf(plan, false) : null;
    if (plan) this.seat(!!plan.big);
    return !!plan;
  }

  /** Starts where it fits, as near as possible to what the player looks at, and shows all of it. */
  private seat(big: boolean): void {
    const { stage } = this;
    const q = this.quarter!;
    this.centre(stage.middle());
    const t = stage.tileAt(stage.middle());
    const room = roomFor(stage.world, q, t.x, t.y, (k) => this.town && isWay(stage.world.mat[k]));
    const moved = !!room && (room[0] !== this.corner[0] || room[1] !== this.corner[1]);
    if (room) this.corner = room;
    if (moved || big) stage.visit(this.corner[0] + (q.w >> 1), this.corner[1] + (q.d >> 1), q.w + q.d);
  }

  private centre(p: Point): void {
    const t = this.stage.tileAt(p);
    this.corner = cornerOf(this.quarter!, this.stage.world.size, t.x, t.y);
  }

  turn(): void {
    const plan = planOf(useIsland.getState().item);
    if (!plan || !this.quarter) return;
    const was = this.quarter;
    this.turned = (this.turned + 1) % 4;
    this.quarter = quarterOf(plan, this.town, this.turned);
    this.look = quarterOf(plan, false, this.turned);
    // It turns about its middle.
    this.corner = cornerOf(this.quarter, this.stage.world.size, this.corner[0] + was.w / 2, this.corner[1] + was.d / 2);
  }

  /** The island turned a quarter under it. */
  spun(): void {
    const plan = planOf(useIsland.getState().item);
    const was = this.quarter;
    if (!plan || !was) return;
    this.grip = null;
    this.turned = (this.turned + 1) % 4;
    this.quarter = quarterOf(plan, this.town, this.turned);
    this.look = quarterOf(plan, false, this.turned);
    this.corner = [this.stage.world.size - this.corner[1] - was.d, this.corner[0]];
  }

  /** Takes hold of it when the pointer is on it. */
  press(p: Point): boolean {
    const q = this.quarter;
    if (!q) return false;
    const t = this.stage.tileAt(p);
    const [x, y] = [t.x - this.corner[0], t.y - this.corner[1]];
    if (x < -1 || y < -1 || x > q.w + 1 || y > q.d + 1) return false;
    this.grip = [x - q.w / 2, y - q.d / 2];
    return true;
  }

  drag(p: Point): boolean {
    if (!this.grip || !this.quarter) return false;
    const t = this.stage.tileAt(p);
    this.corner = cornerOf(this.quarter, this.stage.world.size, t.x - this.grip[0], t.y - this.grip[1]);
    return true;
  }

  release(): boolean {
    const had = !!this.grip;
    this.grip = null;
    return had;
  }

  /** A click beside it brings it there. */
  tap(p: Point): void {
    this.centre(p);
  }

  pin(): Point {
    const { w, d } = this.quarter!;
    return this.stage.cornerAt(this.corner[0] + w, this.corner[1] + d);
  }

  /** Shows the quarter where it lies: what it would build, and in red what is in the way. */
  show(laid: Laid, houses?: Spot[]): void {
    const { stage, corner } = this;
    const q = this.quarter!;
    const n = stage.world.size;
    stage.preview(null);
    stage.hide(laid.edit.remove.map((o) => o.id));
    // A town leaves the houses to its people, but the picture shows what they may become.
    stage.plan(houses ?? placedAt(this.look!, ...corner), laid.why ? "red" : "solid");
    const rim = laid.tiles.filter((k) => {
      const [x, y] = [(k % n) - corner[0], Math.floor(k / n) - corner[1]];
      return !x || !y || x === q.w - 1 || y === q.d - 1;
    });
    stage.outline(laid.bad.length ? laid.bad : [...new Set([...rim, ...laid.drawn])], !laid.bad.length);
  }
}
