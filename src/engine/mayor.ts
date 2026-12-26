import type { Season } from "../art/palette";
import { GUIDE, QUESTS } from "../city/guide";
import { DAYS, DAY_SECONDS, PACES, SERVICES } from "../city/rules";
import type { Town } from "../city/town";
import { tr } from "../i18n";
import { useIsland, type Command, type LotView, type TownView, type Weather } from "../state/store";

const SEASON: Season[] = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];

/** Runs the calendar of the town and tells the interface about it. */
export class Mayor {
  private since = 0;
  private shownAt = 0;
  private stale = true;
  private storm: { until: number; before: Weather } | null = null;
  private month = -1;

  /** Days in a second right now, which grows gently towards the speed that was asked for. */
  private pace = 0;
  private beat = 0;

  constructor(readonly town: Town, private look: (tile: number) => void, private payday: () => void) {
    useIsland.getState().set({ look: (id) => this.lotView(id) });
  }

  /** Something changed that the interface shows. */
  touch(): void {
    this.stale = true;
  }

  private lotView(id: number): LotView | null {
    const o = this.town.objectOf(id);
    if (!o) return null;
    const s = SERVICES[o.key];
    return { key: o.key, check: this.town.checkup(id), service: s && s.need !== "castle" ? { shut: this.town.city.closed.has(id) } : null };
  }

  /** True when a day went by. */
  tick(dt: number): boolean {
    const { town } = this;
    const s = useIsland.getState();
    // The town waits while the page asks something.
    const goal = s.welcome || s.promoted !== null ? 0 : PACES[s.speed] / DAY_SECONDS;
    // Pausing is immediate, going faster takes a moment.
    this.pace = goal < this.pace ? goal : this.pace + (goal - this.pace) * Math.min(1, dt * 3);
    this.since += dt * this.pace;
    let days = 0;
    while (this.since >= 1 && days < 2) {
      this.since--;
      days++;
      town.step();
    }
    if (this.since > 1) this.since = 0;
    if (days || this.stale) this.season();
    if (!s.welcome && this.beat++ % 6 === 0) {
      const step = GUIDE[town.city.guide]?.id;
      if (step === "fast" && s.speed > 1) town.seen.fast = true;
      if (step === "pause" && !s.speed) town.seen.paused = true;
      town.guideStep();
    }
    this.tell();
    const now = performance.now();
    if (this.stale || (days && now - this.shownAt > 240)) {
      this.stale = false;
      this.shownAt = now;
      s.set({ town: this.view() });
    }
    return days > 0;
  }

  private season(): void {
    const { town } = this;
    const s = useIsland.getState();
    if (this.month !== town.month) {
      // A new month is written into the save.
      if (this.month >= 0) {
        s.set({ revision: s.revision + 1 });
        this.payday();
      }
      this.month = town.month;
      const season = SEASON[town.monthOfYear];
      if (season !== s.season) s.set({ season });
    }
    if (this.storm && town.city.day >= this.storm.until) {
      s.set({ weather: this.storm.before });
      this.storm = null;
    }
  }

  private tell(): void {
    const { news, city } = this.town;
    if (!news.length) return;
    const s = useIsland.getState();
    for (const n of news.splice(0)) {
      if (n.kind === "step") {
        s.set({ cue: { kind: "good", at: performance.now() } });
        continue;
      }
      if (n.rank !== undefined) s.set({ promoted: n.rank });
      else s.say(tr(n.text, n.with));
      if (n.kind !== "info") s.set({ cue: { kind: n.kind, at: performance.now() } });
      if (n.text.includes("typhoon") && !this.storm) {
        this.storm = { until: city.day + 9, before: s.weather };
        s.set({ weather: "rain" });
      }
    }
    this.stale = true;
  }

  view(): TownView {
    const { town } = this;
    const { city } = town;
    return {
      money: city.money, budget: town.budget(), reports: [...city.reports], tax: city.tax, pop: Math.round(town.pop), happy: Math.round(town.happy), employed: town.employed, fed: town.fed, crowded: town.crowded, rice: city.rice,
      demand: town.demand, rank: city.rank, next: town.nextRank(), day: (city.day % DAYS) + 1, month: town.monthOfYear, year: town.year, advice: town.advice(), guide: city.guide, quests: town.quests(), questsDone: QUESTS.filter((q) => city.quests.has(q.id)).length,
      events: city.events.map((e) => ({ kind: e.kind, price: town.fixPrice(e), handled: !!e.handled, days: Math.max(0, e.until - city.day), lots: e.lots.length, at: e.lots.length ? town.tileOfId(e.lots[e.lots.length - 1]) : undefined })),
      feastPrice: town.feastPrice, feastIn: Math.max(0, 12 - (town.month - city.feast)), disasters: city.disasters,
    };
  }

  /** Commands of the money book and the cards. False when it is not one of them. */
  run(c: Command): boolean {
    const { town } = this;
    const { city } = town;
    const s = useIsland.getState();
    const answer = (why: string | null) => why && s.say(tr(why));
    switch (c.do) {
      case "tax":
        town.setTax(c.to);
        town.seen.tax = true;
        break;
      case "feast":
        answer(town.holdFeast());
        break;
      case "help":
        answer(town.askHelp());
        break;
      case "skip":
        city.guide = -1;
        break;
      case "claim":
        answer(town.claim(c.id));
        break;
      case "guide":
        // Once more from the start: what was learnt before does not count.
        Object.assign(town.seen, { moved: false, fast: false, paused: false, tax: false });
        town.roadsBuilt = 0;
        city.guide = 0;
        break;
      case "fix":
        answer(town.fix(c.what));
        break;
      case "shut":
        town.toggle(c.id);
        break;
      case "disasters":
        city.disasters = c.on;
        break;
      case "look":
        this.look(c.at);
        return true;
      default:
        return false;
    }
    this.stale = true;
    const now = useIsland.getState();
    now.set({ revision: now.revision + 1 });
    return true;
  }

  destroy(): void {
    if (this.storm) useIsland.getState().set({ weather: this.storm.before });
    useIsland.getState().set({ town: null, look: null, layer: null, promoted: null, quote: null });
  }
}
