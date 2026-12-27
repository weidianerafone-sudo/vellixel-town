import { hash } from "../art/noise";
import { NORMAL, useOptions } from "../state/options";
import { frozen, type IslandState, type Weather } from "../state/store";

/** Seconds that a day takes while the clock runs. */
const DAY = 480;
/** Seconds that "Auto" keeps one kind of weather. */
const SPELL = 150;

/** Weather as it is now: every change fades in. */
export class Sky {
  rain = 0;
  snow = 0;
  wind = 0.6;
  clouds = 0.42;
  gloom = 0;
  /** Snow lies on the ground. */
  white = false;
  private clock = 0;
  private fresh = true;

  private kind(s: IslandState): Exclude<Weather, "auto"> {
    if (s.weather !== "auto") return s.weather;
    const spell = Math.floor(this.clock / SPELL);
    const roll = spell ? hash(spell, 5, 77) : 0;
    if (roll < 0.55) return "clear";
    if (roll < 0.72) return "windy";
    return s.season === "winter" ? "snow" : "rain";
  }

  update(dt: number, s: IslandState): void {
    this.clock += dt;
    const kind = this.kind(s);
    if (kind !== s.now) s.set({ now: kind });
    const goal = {
      rain: kind === "rain" ? 1 : 0,
      snow: kind === "snow" ? 1 : 0,
      wind: kind === "windy" ? 1 : kind === "rain" ? 0.75 : s.wind,
      clouds: kind === "rain" ? 0.62 : kind === "snow" ? 0.54 : kind === "windy" ? 0.47 : s.clouds * (useOptions.getState().clouds / NORMAL.clouds),
      gloom: kind === "rain" ? 1 : kind === "snow" ? 0.5 : 0,
    };
    // With motion paused, or on the first frame, the weather is simply there.
    const t = s.still || this.fresh ? 1 : 1 - Math.exp(-dt * 1.4);
    this.fresh = false;
    for (const k of Object.keys(goal) as (keyof typeof goal)[]) {
      this[k] += (goal[k] - this[k]) * t;
      if (Math.abs(goal[k] - this[k]) < 0.004) this[k] = goal[k];
    }
    this.white = this.snow > 0.5;
    if (s.flow && !frozen(s)) s.set({ hour: (s.hour + (dt * 24) / DAY) % 24 });
  }
}
