import { number, tr } from "../../i18n";
import { goodOf } from "../../joy/goods";
import { useIsland } from "../../state/store";
import GoodIcon from "../GoodIcon";
import css from "../hud.module.css";
import Icon from "../Icon";
import Fox from "./Fox";
import t from "./town.module.css";

/** What Kon gives for a finished lesson. It is already in the chest and in the collection. */
export default function Prize() {
  const prize = useIsland((s) => s.prize);
  const set = useIsland((s) => s.set);
  if (!prize) return null;
  return (
    <section className={t.prize} role="dialog" aria-label={tr("A gift from Kon")} data-prize="">
      <Fox />
      <h2>{tr("A gift from Kon")}</h2>
      <p>{tr("You learned: {name}. This is for you!", { name: tr(prize.name) })}</p>
      <ul>
        <li><Icon name="coin" size={32} /><b>+{number(prize.mon)}</b></li>
        {prize.goods.map((id) => goodOf(id)!).map((g, i) => <li key={i}><GoodIcon good={g} size={32} /><b>{tr(g.name)}</b></li>)}
      </ul>
      <button type="button" className={css.main} autoFocus onClick={() => set({ prize: null })}>{tr("Thank you, Kon!")}</button>
    </section>
  );
}
