import type { SpriteKey } from "../art/registry";
import { ageOf } from "../city/eras";
import { AID_KEY, JOBS, rescue, type Alarm, type Car } from "../city/desk";
import type { Town } from "../city/town";
import { realmOf } from "../joy/goods";
import { LEVEL_H } from "../art/iso";
import { tr } from "../i18n";
import type { IslandState } from "../state/store";
import { ratio, type Camera } from "./camera";
import type { Extra } from "./parade";
import { along } from "./way";

/** Engines with their sirens, what they drive to, and the clock over each place in need. The rules are in city/desk.ts. */

const CREW: Record<Car["aid"], SpriteKey> = { fire: "people.fireman", medic: "people.healer", guard: "people.samurai", crew: "people.carpenter" };
const PROP: Partial<Record<Alarm["sort"], SpriteKey>> = { pipe: "fx.spout", hole: "fx.pothole", crash: "fx.wreck", rubble: "fx.rubble" };

const born = (key: SpriteKey, variant = 0): Extra => ({ key, variant, pace: 0, path: [0, 0], gait: "air", yard: false, i: 0, t: 0, run: 0, facing: 0, spot: [0, 0, 0], frame: 0 });

/** A sign over the town: an emergency with a clock, or damage and trouble that waits for the mayor. */
export interface Pin {
  key: string;
  id?: number;
  at: number;
  lot?: number;
  state: Alarm["state"];
  sort: string;
  /** Part of the time that is left. */
  share: number;
  late: boolean;
  aid?: Car["aid"];
}
type Shown = Pick<IslandState, "call" | "aiming" | "led" | "set">;

export class Rescue {
  all: Extra[] = [];
  private kept = new Map<string, Extra>();
  private pins = new Map<string, HTMLButtonElement>();
  private layer = document.createElement("div");

  constructor(host: HTMLElement, private act: (pin: Pin, away: boolean) => void) {
    this.layer.className = "vellixel-pins";
    host.appendChild(this.layer);
  }

  private one(name: string, key: SpriteKey, variant = 0): Extra {
    let e = this.kept.get(name);
    if (!e || e.key !== key) this.kept.set(name, (e = born(key, variant)));
    this.all.push(e);
    return e;
  }

  step(town: Town, time: number): void {
    this.all = [];
    const { size: n, level } = town.world;
    const realm = realmOf(town.city.place);
    const age = realm === 1 ? ageOf(town.city) : 3;
    const style = realm === 1 && !age ? 0 : age === 1 ? 1 : 2;
    const spot = (way: number[], gone: number, lane: number): { at: [number, number, number]; d: number } => {
      const i = Math.max(0, Math.min(way.length - 2, Math.floor(gone)));
      const f = Math.max(0, Math.min(1, gone - i));
      const [x, y] = along(n, way[i - 1] ?? null, way[i], way[i + 1], way[i + 2] ?? null, f, lane);
      return { at: [x, y, Math.round((level[way[i]] + (level[way[i + 1]] - level[way[i]]) * f) * LEVEL_H)], d: way[i + 1] - way[i] };
    };
    for (const c of town.desk.cars) {
      const a = town.desk.alarms.find((q) => q.id === c.alarm);
      const { at, d } = spot(c.way, c.gone, 0.12);
      const there = a?.state === "work";
      if (!c.foot) {
        const car = this.one(`car${c.id}`, AID_KEY(realm, c.aid));
        car.spot = at;
        if (d) [car.facing, car.variant] = [Math.abs(d) === 1 ? 0 : 1, style + (d < 0 ? 3 : 0)];
        // The light only turns while it is needed.
        car.frame = c.alarm === null ? 1 : Math.floor(time * 8) % 4;
      }
      if (c.foot || !style || there)
        [1.05, -0.95, 1.55].forEach((off, i) => {
          const p = this.one(`crew${c.id}.${i}`, CREW[c.aid], i % 2);
          const q = spot(c.way, there && !c.foot ? c.gone - 0.5 * i : c.gone + off, there ? -0.3 : 0.1);
          p.spot = q.at;
          p.facing = q.d === 1 || q.d === -n ? 1 : 0;
          p.frame = there ? Math.floor(time * 3 + i) % 2 : undefined;
          p.run = time * 26 + i * 5;
        });
      if (there && a?.sort === "fire") {
        const s = this.one(`spray${c.id}`, "fx.spray");
        s.spot = [at[0], at[1], at[2] + 4];
        s.facing = (a.at % n) - Math.floor(a.at / n) >= at[0] - at[1] ? 0 : 1;
        s.frame = Math.floor(time * 12) % 4;
        s.box = { x0: at[0] - 0.1, y0: at[1] - 0.1, x1: at[0] + 1.4, y1: at[1] + 1.4 };
      }
    }
    for (const a of town.desk.alarms) {
      const [x, y] = [(a.at % n) + 0.5, Math.floor(a.at / n) + 0.5];
      const lift = level[a.at] * LEVEL_H;
      const key = PROP[a.sort];
      if (key) {
        const e = this.one(`prop${a.id}`, key);
        // What came down lies in front of the house.
        e.spot = a.sort === "rubble" ? [x + 1.2, y + 1.2, lift] : [x, y, lift];
        e.frame = Math.floor(time * 9);
      } else if (a.sort === "rite") {
        const e = this.one(`prop${a.id}`, "fx.ring");
        e.spot = [x - 1.5, y - 1.5, lift];
        e.box = { x0: x - 1.4, y0: y - 1.4, x1: x - 1.3, y1: y - 1.3 };
        e.frame = Math.floor(time * 5) % 2;
        for (let i = 0; i < 9; i++) {
          const g = (i / 9) * Math.PI * 2 + time * 0.12;
          const p = this.one(`hood${a.id}.${i}`, "people.hooded", i % 3);
          p.spot = [x + Math.cos(g) * 1.75, y + Math.sin(g) * 1.75, lift];
          p.facing = Math.cos(g) > Math.sin(g) ? 0 : 1;
          p.frame = undefined;
          p.run = time * 7;
        }
      }
    }
    const names = new Set(this.all);
    for (const [k, e] of this.kept) if (!names.has(e)) this.kept.delete(k);
  }

  /** The signs over the places in need, and the text box of the one that was pressed. They stay inside the window, so that nothing burns unseen. */
  place(list: Pin[], s: Shown, cam: Camera, size: { w: number; h: number }, top: (a: Pin) => { x: number; y: number }, hidden: boolean): void {
    if (hidden) list = [];
    for (const [key, el] of this.pins) if (!list.some((a) => a.key === key)) {
      el.remove();
      this.pins.delete(key);
    }
    // What is over closes its box, and nobody waits for a help that has nowhere to go.
    if (s.call && !list.some((a) => a.key === s.call)) s.set({ call: null });
    if (s.aiming && !list.some((a) => a.state === "open" && a.aid === s.aiming)) s.set({ aiming: null });
    if (!list.length) return;
    const k = cam.scale / ratio();
    const small = size.w < 760;
    const [mx, up, low] = small ? [84, 190, 150] : [150, 200, 150];
    for (const a of list) {
      let el = this.pins.get(a.key);
      if (!el) {
        const made = document.createElement("button");
        made.type = "button";
        made.dataset.pin = a.key;
        made.dataset.sort = a.sort;
        made.append(document.createElement("b"), document.createElement("i"));
        this.layer.appendChild(made);
        this.pins.set(a.key, (el = made));
      }
      el.onclick = () => this.act(a, !!this.pins.get(a.key)?.dataset.away);
      const name = a.id === undefined ? "" : JOBS[a.sort as Alarm["sort"]].name;
      el.ariaLabel = name ? tr(name) : tr("Something happened here");
      const p = top(a);
      // Two signs over the same station hang side by side.
      const beside = list.filter((q) => q.at === a.at);
      const [x, y] = [(p.x - cam.left) * k + (beside.indexOf(a) - (beside.length - 1) / 2) * 52, (p.y - cam.top) * k];
      const [cx, cy] = [Math.max(mx, Math.min(size.w - mx, x)), Math.max(up, Math.min(size.h - low, y))];
      const mark = (what: string, on: boolean) => (on ? (el!.dataset[what] = "") : delete el!.dataset[what]);
      mark("away", Math.hypot(cx - x, cy - y) > 30);
      mark("late", a.late && a.state === "open");
      mark("target", !!s.aiming && a.aid === s.aiming && a.state === "open");
      mark("open", s.call === a.key);
      mark("led", s.led === a.key);
      el.firstChild!.textContent ||= "!";
      el.style.setProperty("--left", `${Math.round(a.share * 100)}%`);
      el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px) translate(-50%, -100%)`;
      if (s.call !== a.key) continue;
      const box = document.querySelector<HTMLElement>("[data-callbox]");
      if (!box) continue;
      // The interface may be drawn larger, and counts its pixels in that size.
      const r = box.getBoundingClientRect();
      const ui = r.width / box.offsetWidth || 1;
      const edge = (document.querySelector("[data-hudbar]") ?? document.querySelector("header"))?.getBoundingClientRect().bottom ?? 60;
      const bx = Math.max(8, Math.min(size.w - r.width - 8, cx - r.width / 2));
      const above = cy - 62 - r.height;
      const by = above > edge + 6 ? above : Math.max(edge + 6, Math.min(size.h - r.height - 84, cy + 8));
      box.style.transform = `translate(${Math.round(bx / ui)}px, ${Math.round(by / ui)}px)`;
      box.style.visibility = "visible";
    }
  }

  clear(): void {
    this.all = [];
    this.kept.clear();
    for (const el of this.pins.values()) el.remove();
    this.pins.clear();
  }
}

export { JOBS, rescue };
