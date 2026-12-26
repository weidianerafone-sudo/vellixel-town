import { DECREES, RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

/** Rules that the town gives itself. Each has a price for every resident. */
export default function Rules({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const full = town.decrees.length >= town.decreeSlots;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Town rules")}>
      <PanelHead title={tr("Town rules")} />
      <p className={css.aside}>{town.decreeSlots ? tr("{n} of {m} in force. Every new rank gives room for more.", { n: town.decrees.length, m: town.decreeSlots }) : tr("A village may give itself its first rule.")}</p>
      <ul className={t.quests}>
        {DECREES.map((d) => {
          const on = town.decrees.includes(d.id);
          const locked = d.rank > town.rank && !town.sandbox;
          return (
            <li key={d.id} data-done={on || undefined} data-locked={locked || undefined}>
              <span className={t.goal}><b>{tr(d.name)}</b><span>{d.each ? tr("{n} mon a month", { n: Math.max(1, Math.round(d.each * town.pop)) }) : tr("Free")}</span></span>
              <span className={css.aside}>{tr(d.about)}</span>
              {locked ? <span className={t.locked}><Icon name="lock" size={16} />{tr(RANKS[d.rank].name)}</span>
                : <button type="button" className={css.toggle} aria-pressed={on} aria-label={`${tr(d.name)}: ${tr(on ? "On" : "Off")}`} disabled={!on && full} onClick={() => send({ do: "decree", id: d.id })}>{tr(on ? "On" : "Off")}</button>}
            </li>
          );
        })}
      </ul>
      <p className={css.aside}>{tr("All rules together cost {n} mon a month.", { n: number(town.budget.decrees) })}</p>
    </section>
  );
}
