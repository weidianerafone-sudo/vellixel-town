import { useEffect, useRef, useState, type ReactNode } from "react";
import { DAYS, RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { togglePause, useIsland, type Speed, type TownView } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import { SEASON_FACTS } from "../../city/seasons";
import { SEASON_ICON } from "./Seasons";
import { useTight } from "../tight";
import { guidedIn } from "./Side";
import t from "./town.module.css";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const signed = (v: number) => `${v > -0.5 ? "+" : ""}${number(v)}`;

function Demand({ town }: { town: TownView }) {
  const bars: [IconName, string, number, string][] = [["home", "Homes", town.demand[1], t.homes], ["shop", "Shops", town.demand[2], t.shops], ["work", "Workshops", town.demand[3], t.works], ["farm", "Farms", town.demand[4], t.farms]];
  const word = (v: number) => tr(v > 0.6 ? "high" : v > 0.15 ? "some" : v > -0.15 ? "none" : "too many");
  return (
    <div className={t.demand} role="group" aria-label={tr("Demand")}>
      {bars.map(([icon, name, v, colour]) => (
        <span key={name} role="img" className={t.want} aria-label={`${tr(name)}: ${word(v)}`} title={`${tr(name)}: ${word(v)}`}>
          <Icon name={icon} size={16} />
          <span className={t.gauge}><i className={colour} style={{ height: `${Math.round(Math.max(0, v) * 24)}px` }} /></span>
        </span>
      ))}
    </div>
  );
}

/** A number that counts up or down to its new value instead of jumping there. */
function Rolling({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const now = useRef(value);
  useEffect(() => {
    const from = now.current;
    if (from === value) return;
    if (useIsland.getState().still) {
      now.current = value;
      return setShown(value);
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(t) {
      const k = Math.min(1, Math.max(0, t - start) / 420);
      now.current = k < 1 ? from + (value - from) * k * (2 - k) : value;
      setShown(now.current);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{number(shown)}</>;
}

const PACE: [Speed, string, string][] = [[1, "Normal speed", "1x"], [2, "Double speed", "2x"], [3, "Four times as fast", "4x"]];

/** The calendar with one large button to stop and start it. */
export function Clock({ of: town, children }: { of: { day: number; month: number; year: number }; children?: ReactNode }) {
  const speed = useIsland((s) => s.speed);
  const { set } = useIsland.getState();
  const guided = useIsland((s) => guidedIn(s.town));
  // On a phone one button goes from pace to pace. The guide shows all three.
  const one = useTight() && !guided;
  const pace = PACE.find(([v]) => v === speed) ?? PACE[0];
  // Where the date is short, the yellow button and its sign say that the days stand still.
  const short = (day: number, month: string) => `${day} ${tr(month).slice(0, 3)}, ${tr("y{n}", { n: town.year })}`;
  const long = (day: number, month: string, going: boolean) => (going ? tr("{day} {month}, year {year}", { day, month, year: town.year }) : `${tr("Paused")}: ${day} ${tr(month)}`);
  // Room for the longest date of the year, so that no month reaches over the edge and the bar keeps its width.
  const room = (say: typeof long) => MONTHS.flatMap((m) => [say(DAYS, m, true), say(DAYS, m, false)]).join("\n");
  return (
    <div className={t.clock} role="group" aria-label={tr("Speed")} data-paused={!speed || undefined}>
      {children}
      <button type="button" className={t.halt} data-speed="0" title={`${tr(speed ? "Pause" : "Go on")} (${tr("Space")})`} aria-label={tr(speed ? "Pause" : "Go on")} onClick={togglePause}>
        <Icon name={speed ? "pause" : "play"} />
        <span className={t.when}>
          <b className={t.brief} aria-hidden="true" data-room={room(short)}>{short(town.day, MONTHS[town.month])}</b>
          <b className={t.whole} data-room={room(long)}>{long(town.day, MONTHS[town.month], !!speed)}</b>
          <span className={t.month}><i style={{ transform: `scaleX(${town.day / DAYS})`, transition: town.day === 1 ? "none" : undefined }} /></span>
        </span>
      </button>
      {one ? <button type="button" data-pace={pace[0]} aria-label={`${tr("Speed")}: ${tr(pace[1])}`} title={tr(pace[1])} aria-pressed={speed > 1} onClick={() => set({ speed: speed ? ((speed % 3) + 1) as Speed : 1 })}>{pace[2]}</button> : PACE.map(([v, name, sign]) => (
        <button key={v} type="button" data-speed={v} aria-label={tr(name)} title={`${tr(name)} (${v})`} aria-pressed={speed === v} onClick={() => set({ speed: v })}>{sign}</button>
      ))}
    </div>
  );
}

/** What the town is worth at a glance: money, people, mood, what is asked for, and the calendar. */
export default function TopBar({ town }: { town: TownView }) {
  const { set, panel } = useIsland.getState();
  const bar = useRef<HTMLElement>(null);
  // Large sums take another row on a narrow phone, and what hangs below makes room.
  useEffect(() => {
    const el = bar.current!;
    const see = new ResizeObserver(() => el.parentElement?.style.setProperty("--bar", `${el.offsetHeight}px`));
    see.observe(el);
    return () => see.disconnect();
  }, []);
  return (
    <>
      <header ref={bar} className={t.bar} aria-label={tr("Town")}>
        <h1 className={t.rank}><Icon name="logo" />{tr(RANKS[town.rank].name)}</h1>
        <button type="button" className={`${t.fact} ${town.money < 0 ? t.debt : ""}`} data-opens="money" title={tr("Money book")} aria-label={tr("Money: {n} mon, {m} a week", { n: town.money, m: town.budget.net })} onClick={() => set({ panel: panel === "money" ? null : "money", item: null, erasing: false, selected: null })}>
          <Icon name="coin" size={16} />
          <b>{town.sandbox ? tr("Free") : <Rolling value={Math.round(town.money)} />}</b>
          {!town.sandbox && <small className={town.budget.net < 0 ? t.minus : t.plus}>{signed(town.budget.net)}</small>}
        </button>
        <span className={t.fact} role="img" title={tr("Residents")} aria-label={tr("Residents: {n}", { n: town.pop })}><Icon name="people" size={16} /><b><Rolling value={town.pop} /></b></span>
        <span className={t.fact} role="img" title={tr("Happiness")} aria-label={tr("Happiness: {n} of 100", { n: town.happy })}><Icon name="mood" size={16} /><b><Rolling value={town.happy} /></b></span>
        <Demand town={town} />
        <Clock of={town}>
          {town.season && (
            <button type="button" className={t.season} data-opens="season" aria-pressed={panel === "season"} aria-label={`${tr("Seasons")}: ${tr(SEASON_FACTS.find((f) => f.id === town.season)!.name)}`} title={`${tr(SEASON_FACTS.find((f) => f.id === town.season)!.name)}: ${tr(SEASON_FACTS.find((f) => f.id === town.season)!.work)}`} onClick={() => set({ panel: panel === "season" ? null : "season", item: null, erasing: false, selected: null })}>
              <Icon name={SEASON_ICON[town.season]} />
            </button>
          )}
        </Clock>
      </header>
    </>
  );
}
