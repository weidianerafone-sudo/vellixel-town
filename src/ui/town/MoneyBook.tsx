import { TAX } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

const IN = [["homes", "Tax on homes"], ["shops", "Tax on shops"], ["works", "Tax on workshops"]] as const;
const OUT = [["services", "Services"], ["roads", "Roads"], ["fields", "Fields"], ["office", "Town office"]] as const;

/** Tax, what came in and went out, festivals and the way out of debt. */
export default function MoneyBook({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { budget, reports } = town;
  const last = reports[reports.length - 1];
  const sum = (r: typeof last, keys: readonly (readonly [keyof typeof budget & keyof typeof last, string])[]) => keys.reduce((s, [k]) => s + r[k], 0);
  const row = (key: (typeof IN)[number][0] | (typeof OUT)[number][0], name: string, sign: number) => (
    <tr key={key}><th scope="row">{tr(name)}</th><td>{last ? number(last[key] * sign) : "-"}</td><td>{number(budget[key] * sign)}</td></tr>
  );
  const recent = reports.slice(-12);
  const top = Math.max(1, ...recent.map((r) => Math.abs(sum(r, IN) - sum(r, OUT))));
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Money book")}>
      <PanelHead title={tr("Money book")} />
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
        <div className={css.head}>
          <h3><label htmlFor="tax">{tr("Tax")}</label></h3>
          <output htmlFor="tax">{town.tax}%</output>
        </div>
        <input id="tax" type="range" min={0} max={TAX.most} step={1} value={town.tax} aria-valuetext={`${town.tax}%`} onPointerUp={() => send({ do: "tax", to: town.tax })} onChange={(e) => send({ do: "tax", to: Number(e.target.value) })} />
        <p className={css.aside}>{tr(town.tax > 15 ? "Very high: many people will be unhappy." : town.tax > TAX.start ? "High: people are a little less happy." : town.tax < TAX.start ? "Low: people are happier, but less money comes in." : "Normal: nobody complains.")}</p>
      </div>
      <table className={t.book}>
        <thead><tr><td /><th scope="col">{tr("Last month")}</th><th scope="col">{tr("Now")}</th></tr></thead>
        <tbody>
          {IN.map(([k, name]) => row(k, name, 1))}
          <tr className={t.sum}><th scope="row">{tr("Income")}</th><td>{last ? number(sum(last, IN)) : "-"}</td><td>{number(budget.income)}</td></tr>
          {OUT.map(([k, name]) => row(k, name, -1))}
          <tr className={t.sum}><th scope="row">{tr("Expenses")}</th><td>{last ? number(-sum(last, OUT)) : "-"}</td><td>{number(-budget.costs)}</td></tr>
          <tr className={t.sum}><th scope="row">{tr("Left over")}</th><td>{last ? number(sum(last, IN) - sum(last, OUT)) : "-"}</td><td className={budget.net < 0 ? t.minus : t.plus}>{number(budget.net)}</td></tr>
          <tr><th scope="row">{tr("Balance")}</th><td>{last ? number(last.money) : "-"}</td><td>{number(town.money)}</td></tr>
        </tbody>
      </table>
      {recent.length > 1 && (
        <figure className={t.chart}>
          <figcaption>{tr("Left over in the last {n} months", { n: recent.length })}</figcaption>
          <div>
            {recent.map((r) => {
              const v = sum(r, IN) - sum(r, OUT);
              return <span key={r.month} title={`${number(v)} mon`}><i className={v < 0 ? t.down : t.up} style={{ height: `${Math.max(2, Math.round((Math.abs(v) / top) * 24))}px` }} /></span>;
            })}
          </div>
        </figure>
      )}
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
      <button type="button" className={`${css.row} ${t.feast}`} disabled={town.feastIn > 0 || town.money < town.feastPrice} onClick={() => send({ do: "feast" })}>
        {town.feastIn > 0 ? tr("Next festival in {n} months", { n: town.feastIn }) : tr("Hold a festival ({n} mon)", { n: town.feastPrice })}
      </button>
    </section>
  );
}
