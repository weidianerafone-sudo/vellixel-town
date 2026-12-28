import type { SpriteKey } from "../art/registry";
import { ageOf } from "../city/eras";
import { AID_KEY, JOBS, rescue, type Alarm, type Car } from "../city/desk";
import type { Town } from "../city/town";
import { realmOf } from "../joy/goods";
import { LEVEL_H } from "../art/iso";
import type { Camera } from "./camera";
import type { Extra } from "./parade";
import { along } from "./way";

/** Engines with their sirens, what they drive to, and the clock over each place in need. The rules are in city/desk.ts. */

const CREW: Record<Car["aid"], SpriteKey> = { fire: "people.fireman", medic: "people.healer", guard: "people.samurai", crew: "people.carpenter" };
const PROP: Partial<Record<Alarm["sort"], SpriteKey>> = { pipe: "fx.spout", hole: "fx.pothole", crash: "fx.wreck", rubble: "fx.rubble" };

const born = (key: SpriteKey, variant = 0): Extra => ({ key, variant, pace: 0, path: [0, 0], gait: "air", yard: false, i: 0, t: 0, run: 0, facing: 0, spot: [0, 0, 0], frame: 0 });

export class Rescue {
  all: Extra[] = [];
  private kept = new Map<string, Extra>();
  private pins = new Map<number, HTMLButtonElement>();
  private layer = document.createElement("div");

  constructor(host: HTMLElement, private act: (id: number, seen: boolean) => void) {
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

  /** The clocks. They stay inside the window, so that nothing burns unseen. `top` tells how high a place is, in world pixels. */
  place(town: Town | null, cam: Camera, size: { w: number; h: number }, top: (a: Alarm) => { x: number; y: number }, hidden: boolean): void {
    const list = town && !hidden ? town.desk.alarms : [];
    for (const [id, el] of this.pins) if (!list.some((a) => a.id === id)) {
      el.remove();
      this.pins.delete(id);
    }
    if (!list.length) return;
    const k = cam.scale / (window.devicePixelRatio || 1);
    const small = size.w < 760;
    const [mx, up, low] = small ? [84, 230, 150] : [150, 250, 150];
    for (const a of list) {
      let el = this.pins.get(a.id);
      if (!el) {
        const made = document.createElement("button");
        made.type = "button";
        made.dataset.alarm = String(a.id);
        made.tabIndex = -1;
        made.append(document.createElement("b"));
        made.addEventListener("click", () => this.act(a.id, !made.dataset.away));
        this.layer.appendChild(made);
        this.pins.set(a.id, (el = made));
      }
      const p = top(a);
      const [x, y] = [(p.x - cam.left) * k, (p.y - cam.top) * k];
      const [cx, cy] = [Math.max(mx, Math.min(size.w - mx, x)), Math.max(up, Math.min(size.h - low, y))];
      if (Math.hypot(cx - x, cy - y) > 30) el.dataset.away = "1";
      else delete el.dataset.away;
      el.dataset.state = a.state;
      el.dataset.sort = a.sort;
      if (a.left < 12) el.dataset.late = "";
      const text = a.state === "open" ? String(Math.ceil(a.left)) : a.state === "coming" ? "..." : "+";
      if (el.firstChild!.textContent !== text) el.firstChild!.textContent = text;
      el.style.setProperty("--left", `${Math.round((a.state === "open" ? a.left / a.of : 1) * 360)}deg`);
      el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px) translate(-50%, -100%)`;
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
