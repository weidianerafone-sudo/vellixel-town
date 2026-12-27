import { LOANS, RANKS, TAX, Zone } from "../../city/rules";
import type { Books, Report } from "../../city/state";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

const IN: [keyof Books, string][] = [["homes", "Tax on homes"], ["shops", "Tax on shops"], ["works", "Tax on workshops"], ["farms", "Tax on farms"], ["trade", "Harbours, tolls and visitors"]];
/** These can be a gain or a loss. */
const BOTH: [keyof Books, string][] = [["gate", "Magic gate"], ["region", "Other towns"]];
const OUT: [keyof Books, string][] = [["services", "Services"], ["roads", "Roads"], ["fields", "Fields"], ["office", "Town office"], ["loans", "Loans"], ["decrees", "Town rules"]];
const ALWAYS: (keyof Books)[] = ["homes", "shops", "works", "services", "roads", "office"];

const sum = (r: Books, keys: [keyof Books, string][]) => keys.reduce((s, [k]) => s + r[k], 0);
const gains = (r: Books) => sum(r, IN) + BOTH.reduce((s, [k]) => s + Math.max(0, r[k]), 0);
const losses = (r: Books) => sum(r, OUT) - BOTH.reduce((s, [k]) => s + Math.min(0, r[k]), 0);
/** What was left at the end of a month. */
export const incomeOf = (r: Books | Report) => gains(r) - losses(r);

const TAXES: [Zone, string][] = [[Zone.Home, "Homes"], [Zone.Shop, "Shops"], [Zone.Work, "Workshops and farms"]];

/** Taxes, what came in and went out, loans, festivals and the way out of debt. */
export default function MoneyBook({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { budget, reports } = town;
  const last = reports[reports.length - 1];
  const row = ([key, name]: [keyof Books, string], sign: number) =>
    (ALWAYS.includes(key) || Math.abs(budget[key]) >= 0.5 || (last && Math.abs(last[key]) >= 0.5)) && (
      <tr key={key}><th scope="row">{tr(name)}</th><td>{last ? number(last[key] * sign) : "-"}</td><td>{number(budget[key] * sign)}</td></tr>
    );
  const recent = reports.slice(-12);
  const top = Math.max(1, ...recent.map((r) => Math.abs(incomeOf(r))));
  const high = Math.max(...town.taxes);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Money book")}>
      <PanelHead title={tr("Money book")} />
      {town.sandbox && <p className={css.aside}>{tr("Sandbox: everything is open and costs nothing.")}</p>}
      {town.money < 0 && (
        <div className={t.trouble} role="alert">
          <p>{tr("The town is {n} mon in debt and cannot build. Ways out:", { n: -town.money })}</p>
          <ul>
            <li>{tr("Raise the tax for a while.")}</li>
            <li>{tr("Click a service and shut it. A shut one costs a quarter.")}</li>
            <li>{tr("Ask the lord. He pays the debt, but people are less happy for half a year.")}</li>
          </ul>
          <button type="button" className={css.main} onClick={() => send({ do: "help" })}>{tr("Ask the lord for help")}</button>
        </div>
      )}
      <div>
        <h3 className={css.aside}>{tr("Tax")}</h3>
        {TAXES.map(([zone, name], i) => (
          <div key={zone} className={t.tax}>
            <label htmlFor={`tax-${zone}`}>{tr(name)}</label>
            <input id={`tax-${zone}`} type="range" min={0} max={TAX.most} step={1} value={town.taxes[i]} aria-valuetext={`${town.taxes[i]}%`} onPointerUp={() => send({ do: "tax", to: town.taxes[i], zone })} onChange={(e) => send({ do: "tax", to: Number(e.target.value), zone })} />
            <output htmlFor={`tax-${zone}`}>{town.taxes[i]}%</output>
          </div>
        ))}
        {town.unrest.pop && town.taxes.some((v, i) => v >= town.unrest.used[i] + 2) && (
          <p className={t.sting} data-sting="">{tr("People are used to {a}% on homes, {b}% on shops and {c}% on workshops. They will be angry about more, until they get used to it.", { a: town.unrest.used[0], b: town.unrest.used[1], c: town.unrest.used[2] })}</p>
        )}
        <p className={css.aside}>{tr(high > 15 ? "Very high: many people will be unhappy or stay away." : high > TAX.start ? "High: homes are a little less happy, and fewer shops open." : Math.min(...town.taxes) < TAX.start ? "Low: people are happier, but less money comes in." : "Normal: nobody complains.")}</p>
      </div>
      <table className={t.book}>
        <thead><tr><td /><th scope="col">{tr("Last month")}</th><th scope="col">{tr("Now")}</th></tr></thead>
        <tbody>
          {IN.map((r) => row(r, 1))}
          {BOTH.map((r) => (budget[r[0]] >= 0 ? row(r, 1) : null))}
          <tr className={t.sum}><th scope="row">{tr("Income")}</th><td>{last ? number(gains(last)) : "-"}</td><td>{number(budget.income)}</td></tr>
          {OUT.map((r) => row(r, -1))}
          {BOTH.map((r) => (budget[r[0]] < 0 ? row(r, 1) : null))}
          <tr className={t.sum}><th scope="row">{tr("Expenses")}</th><td>{last ? number(-losses(last)) : "-"}</td><td>{number(-budget.costs)}</td></tr>
          <tr className={t.sum}><th scope="row">{tr("Left over")}</th><td>{last ? number(incomeOf(last)) : "-"}</td><td className={budget.net < 0 ? t.minus : t.plus}>{number(budget.net)}</td></tr>
          <tr><th scope="row">{tr("Balance")}</th><td>{last ? number(last.money) : "-"}</td><td>{number(town.money)}</td></tr>
        </tbody>
      </table>
      {recent.length > 1 && (
        <figure className={t.chart}>
          <figcaption>{tr("Left over in the last {n} months", { n: recent.length })}</figcaption>
          <div>
            {recent.map((r) => {
              const v = incomeOf(r);
              return <span key={r.month} title={`${number(v)} mon`}><i className={v < 0 ? t.down : t.up} style={{ height: `${Math.max(2, Math.round((Math.abs(v) / top) * 24))}px` }} /></span>;
            })}
          </div>
        </figure>
      )}
      <div>
        <h3 className={css.aside}>{tr("Loans")}</h3>
        <ul className={t.goods}>
          {LOANS.map((l, id) => {
            const mine = town.loans.find((q) => q.id === id);
            const locked = l.rank > town.rank && !town.sandbox;
            return (
              <li key={l.name}>
                <span><b>{tr(l.name)}</b><small>{mine ? tr("{pay} mon a month, {n} months left", { pay: l.pay, n: mine.left }) : tr("{pay} mon a month for {n} months", { pay: l.pay, n: l.months })}</small></span>
                {locked ? <span className={t.locked}><Icon name="lock" size={16} />{tr(RANKS[l.rank].name)}</span>
                  : mine ? <button type="button" disabled={town.money < mine.rest} onClick={() => send({ do: "repay", id })}>{tr("Pay back {n}", { n: mine.rest })}</button>
                    : <button type="button" data-loan={id} onClick={() => send({ do: "borrow", id })}>{tr("Borrow {n}", { n: l.sum })}</button>}
              </li>
            );
          })}
        </ul>
      </div>
      <dl className={t.facts}>
        <div><dt>{tr("People with work")}</dt><dd>{Math.round(town.employed * 100)}%</dd></div>
        <div><dt>{tr("Rice for everyone")}</dt><dd>{Math.round(town.fed * 100)}%</dd></div>
        <div><dt>{tr("Rice in store")}</dt><dd>{number(town.rice)}</dd></div>
        <div><dt>{tr("Trips on crowded roads")}</dt><dd>{Math.round(town.crowded * 100)}%</dd></div>
      </dl>
      {town.next && (
        <p className={css.aside}>
          {tr("Next rank")}: {tr(town.next.name)}. {tr("Needs {n} residents and a happiness of {h}.", { n: town.next.pop, h: town.next.happy })} {town.next.castle && tr("And a castle.")}
        </p>
      )}
      <button type="button" className={`${css.row} ${t.feast}`} disabled={town.feastIn > 0 || (!town.sandbox && town.money < town.feastPrice)} onClick={() => send({ do: "feast" })}>
        {town.feastIn > 0 ? tr("Next festival in {n} months", { n: town.feastIn }) : tr("Hold a festival ({n} mon)", { n: town.feastPrice })}
      </button>
    </section>
  );
}
