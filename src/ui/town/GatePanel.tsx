import { EXPORTS, KIN, KINS, ORDERS, repName, STOCK, WARES } from "../../city/realm";
import { RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import t from "./town.module.css";

function Meter({ name, value, most, word }: { name: string; value: number; most: number; word: string }) {
  return (
    <div className={t.meter} role="meter" aria-label={tr(name)} aria-valuemin={0} aria-valuemax={most} aria-valuenow={Math.round(value)} aria-valuetext={word}>
      <span>{tr(name)}</span><b>{word}</b>
      <span className={t.bar2}><i style={{ width: `${Math.max(1, Math.round((100 * value) / most))}%` }} /></span>
    </div>
  );
}

/** Trade with the moonlit world, the folk who came through, and the way in. */
export default function GatePanel({ town }: { town: TownView }) {
  const { send, set } = useIsland.getState();
  const { gate, trade } = town;
  const abroad = town.place === "moon";
  const to = town.region.find((r) => r.id === (abroad ? "home" : "moon"))!;
  const build = (id: string) => {
    showTab(id);
    set({ panel: "inventory", item: null, erasing: false, selected: null });
  };
  if (!town.magic)
    return (
      <section className={`${css.panel} ${css.menu}`} aria-label={tr("Moon gate")}>
        <PanelHead title={tr("Moon gate")} />
        <p>{tr("Old stories tell of a gate to a moonlit world, where elves, dwarfs and mages live and dragons fly.")}</p>
        <p className={css.aside}>{town.rank >= 3 || town.sandbox ? tr("Your masons know now how to build it.") : tr("Your masons learn how to build it once this is a {rank}.", { rank: RANKS[3].name })}</p>
        <button type="button" className={css.main} onClick={() => build("building.moongate")}>{tr("Show me")}</button>
      </section>
    );
  const used = trade.out.filter((o) => o.on).length;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Moon gate")}>
      <PanelHead title={tr("Moon gate")} />
      <button type="button" className={`${css.main} ${t.portal}`} data-travel={to.id} onClick={() => send({ do: "travel", to: to.id })}>
        <Icon name="gate" />
        <span><b>{tr(abroad ? "Teleport back home" : to.town ? "Teleport to your moonlit town" : "Teleport and found a town there")}</b>{!abroad && !to.town && <small>{tr("{n} mon", { n: 5000 })}</small>}</span>
      </button>
      {to.why && <p className={css.problem}>{tr(to.why)}</p>}
      <Meter name="Your name over there" value={gate.rep} most={1000} word={tr(repName(gate.rep))} />
      <Meter name="Calm of the gate" value={gate.calm} most={100} word={tr(gate.calm > 70 ? "steady" : gate.calm > 40 ? "restless" : "wild")} />
      <p className={css.aside}>{tr("Dirt and overloaded mana shake the gate. Trees and gardens around it calm it. A wild gate makes crystals dear and opens rifts.")}</p>
      <div className={css.head}><h3>{tr("Send out")}</h3><span>{tr("{n} of {m} places", { n: used, m: trade.slots })}</span></div>
      <ul className={t.goods}>
        {trade.out.map((o) => {
          const e = EXPORTS.find((x) => x.id === o.id)!;
          return (
            <li key={o.id}>
              <span><b>{tr(e.name)}</b><small>{tr(e.about)}</small></span>
              <span className={o.on ? t.plus : undefined}>{o.units >= 1 ? `+${number(o.earns)}` : tr("none yet")}</span>
              <button type="button" className={css.toggle} data-good={o.id} aria-pressed={o.on} aria-label={`${tr(e.name)}: ${tr(o.on ? "On" : "Off")}`} onClick={() => send({ do: "export", good: o.id })}>{tr(o.on ? "On" : "Off")}</button>
            </li>
          );
        })}
      </ul>
      <div className={css.head}><h3>{tr("Bring in every month")}</h3><span>{tr("in store")}</span></div>
      <ul className={t.goods}>
        {trade.wares.map((w) => {
          const x = WARES.find((q) => q.id === w.id)!;
          return (
            <li key={w.id} className={t.ware}>
              <span><b>{tr(x.name)}</b><small>{tr(x.about)}. {tr("{n} mon each", { n: Math.max(1, Math.round(w.price)) })}</small></span>
              <span>{number(gate.stock[w.id])} / {STOCK}</span>
              <span className={t.steps2} role="group" aria-label={tr(x.name)}>
                {ORDERS.map((n, i) => <button key={n} type="button" data-order={`${w.id}-${i}`} aria-pressed={gate.orders[w.id] === i} onClick={() => send({ do: "order", ware: w.id, step: i })}>{n}</button>)}
              </span>
            </li>
          );
        })}
      </ul>
      <table className={t.book}><tbody>
        <tr><th scope="row">{tr("Sold")}</th><td>{number(trade.earns)}</td></tr>
        <tr><th scope="row">{tr("Bought")}</th><td>{number(-trade.pays)}</td></tr>
        <tr className={t.sum}><th scope="row">{tr("Left over each month")}</th><td className={trade.net < 0 ? t.minus : t.plus}>{number(trade.net)}</td></tr>
      </tbody></table>
      <h3 className={css.aside}>{tr("Folk from over there")}</h3>
      <ul className={t.goods}>
        {KINS.map((q) => (
          <li key={q}>
            <span><b>{tr(KIN[q].name)}</b><small>{tr(KIN[q].about)}</small></span>
            <span>{number(gate.kin[q])}</span>
            <button type="button" onClick={() => build(KIN[q].home)}>{tr("Homes for them")}</button>
          </li>
        ))}
      </ul>
      <p className={css.aside}>{tr("Mana")}: {number(town.mana[1])} / {number(town.mana[0])}. {tr(town.mana[0] > town.mana[1] ? "The lines are overloaded, and mana may leak." : "The lines carry everything.")}</p>
    </section>
  );
}
