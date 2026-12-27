import { EPOCHS, type Age, LAST } from "../city/eras";
import { DAYS, DAY_SECONDS, FEAST_PACE, FIRST_MONTH, PACES } from "../city/rules";
import { tr } from "../i18n";
import { useIsland, type Command, type TimeView } from "../state/store";
import { AGE_DAYS, leapTo, newTime, nextDay } from "../world/time";
import { placeOf, type World } from "../world/types";
import { seasonOf } from "../city/seasons";

/** Runs the days of an island for free building, and tells the interface about them. */
export class Calendar {
  private since = 0;
  private pace = 0;
  private month = -1;
  /** Things may look different now. */
  stale = true;

  constructor(private world: World) {
    world.time ??= newTime();
    useIsland.getState().set({ time: this.view() });
  }

  view(): TimeView {
    const t = this.world.time!;
    const month = Math.floor(t.day / DAYS) + FIRST_MONTH;
    const elsewhere = placeOf(this.world) !== "home";
    return { day: (t.day % DAYS) + 1, month: month % 12, year: 1 + Math.floor(month / 12), age: t.age, left: elsewhere || t.age === LAST ? null : AGE_DAYS - (t.aged - t.since), change: t.change, seasons: t.seasons, elsewhere };
  }

  tick(dt: number): void {
    const s = useIsland.getState();
    const t = this.world.time!;
    const elsewhere = placeOf(this.world) !== "home";
    const goal = s.welcome || s.panel === "hunt" ? 0 : PACES[s.speed] / (DAY_SECONDS * (s.joy?.revel ? FEAST_PACE : 1));
    this.pace = goal < this.pace ? goal : this.pace + (goal - this.pace) * Math.min(1, dt * 3);
    this.since += dt * this.pace;
    if (this.since < 1 && this.month >= 0) return;
    for (let n = 0; this.since >= 1 && n < 2; n++) {
      this.since--;
      if (nextDay(t, elsewhere)) {
        s.say(tr("A new age begins: {name}!", { name: EPOCHS[t.age].name }));
        s.set({ cue: { kind: "good", at: performance.now() } });
      }
      this.stale = true;
    }
    if (this.since > 1) this.since = 0;
    this.show();
  }

  private show(): void {
    const s = useIsland.getState();
    const t = this.world.time!;
    const time = this.view();
    s.set({ time });
    const month = Math.floor(t.day / DAYS);
    if (month === this.month) return;
    // A new month is written into the save.
    if (this.month >= 0) s.set({ revision: s.revision + 1, months: s.months + 1 });
    this.month = month;
    if (!t.seasons) return;
    const season = seasonOf(placeOf(this.world), time.month);
    if (season !== s.season) s.set({ season });
  }

  /** Commands of the panel of ages. False when it is not one of them. */
  run(c: Command): boolean {
    const t = this.world.time!;
    if (c.do === "era") leapTo(t, c.to as Age);
    else if (c.do === "aging") t.change = c.on;
    else if (c.do === "seasons") {
      t.seasons = c.on;
      this.month = -1;
    } else return false;
    this.stale = true;
    this.show();
    const s = useIsland.getState();
    s.set({ time: this.view(), revision: s.revision + 1 });
    return true;
  }

  destroy(): void {
    useIsland.getState().set({ time: null });
  }
}
