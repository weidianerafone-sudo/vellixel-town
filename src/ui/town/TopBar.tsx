import { RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon, { type IconName } from "../Icon";
import t from "./town.module.css";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const signed = (v: number) => `${v > -0.5 ? "+" : ""}${number(v)}`;

function Demand({ town }: { town: TownView }) {
  const bars: [IconName, string, number, string][] = [["home", "Homes", town.demand[1], t.homes], ["shop", "Shops", town.demand[2], t.shops], ["work", "Workshops", town.demand[3], t.works]];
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

/** What the town is worth at a glance: money, people, mood, date, speed and what is asked for. */
export default function TopBar({ town }: { town: TownView }) {
  const speed = useIsland((s) => s.speed);
  const { set, panel } = useIsland.getState();
  const date = tr("{month}, year {year}", { month: MONTHS[town.month], year: town.year });
  const paces: [0 | 1 | 2, IconName, string][] = [[0, "pause", "Pause"], [1, "play", "Normal speed"], [2, "fast", "Fast"]];
  return (
    <header className={t.bar} aria-label={tr("Town")}>
      <h1 className={t.rank}><Icon name="logo" />{tr(RANKS[town.rank].name)}</h1>
      <button type="button" className={`${t.fact} ${town.money < 0 ? t.debt : ""}`} data-opens="money" title={tr("Money book")} aria-label={tr("Money: {n} mon, {m} a month", { n: town.money, m: town.budget.net })} onClick={() => set({ panel: panel === "money" ? null : "money", item: null, erasing: false, selected: null })}>
        <Icon name="coin" size={16} />
        <b>{number(town.money)}</b>
        <small className={town.budget.net < 0 ? t.minus : t.plus}>{signed(town.budget.net)}</small>
      </button>
      <span className={t.fact} role="img" title={tr("Residents")} aria-label={tr("Residents: {n}", { n: town.pop })}><Icon name="people" size={16} /><b>{number(town.pop)}</b></span>
      <span className={t.fact} role="img" title={tr("Happiness")} aria-label={tr("Happiness: {n} of 100", { n: town.happy })}><Icon name="mood" size={16} /><b>{town.happy}</b></span>
      <Demand town={town} />
      <span className={t.date}>{date}</span>
      <span className={t.speed} role="group" aria-label={tr("Speed")}>
        {paces.map(([v, icon, name]) => (
          <button key={v} type="button" aria-label={tr(name)} title={tr(name)} aria-pressed={speed === v} onClick={() => set({ speed: v })}><Icon name={icon} size={16} /></button>
        ))}
      </span>
    </header>
  );
}
