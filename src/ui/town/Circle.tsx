import { NOTABLES } from "../../city/circle";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import m from "./market.module.css";

/** People of note: who works for the town, and who could. */
export default function Circle({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { circle } = town;
  const full = circle.active.length >= circle.places;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("People of note")} data-circle="">
      <PanelHead title={tr("People of note")} />
      <p>{circle.open ? tr("{n} of {m} work for your town. They cost {p} mon a month.", { n: circle.active.length, m: circle.places, p: circle.pay }) : tr("They come once this is a village.")} {!town.sandbox && circle.places < 3 && <span className={css.aside}>{tr("A castle town has room for a third.")}</span>}</p>
      <ul className={m.people}>
        {NOTABLES.map((q) => {
          const on = circle.active.includes(q.id);
          const why = !circle.open ? "Still locked" : full ? "No free place" : !town.sandbox && town.money < q.fee ? "Not enough money" : null;
          return (
            <li key={q.id} data-notable={q.id} data-on={on || undefined}>
              <span className={m.face} aria-hidden="true"><Thumb id={q.face[circle.realm]} /></span>
              <span>
                <b>{tr(q.names[circle.realm])}</b>
                <span>{tr(q.about)}.</span>
                <small>{tr("{n} mon to come, then {m} mon a month", { n: number(q.fee), m: q.pay })}</small>
              </span>
              <button type="button" className={on ? undefined : css.main} disabled={!on && !!why} onClick={() => send({ do: "invite", who: q.id })}>{on ? tr("Say goodbye") : tr(why ?? "Invite")}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
