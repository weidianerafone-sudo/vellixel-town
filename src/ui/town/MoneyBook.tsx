import { LEVY_NAMES, LOANS, RANKS, TAX, Zone, type Levy } from "../../city/rules";
import type { Books, Report } from "../../city/state";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon, { type IconName } from "../Icon";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

const IN: [keyof Books, string][] = [["homes", "Tax on homes"], ["shops", "Tax on shops"], ["works", "Tax on workshops"], ["farms", "Tax on farms"], ["jobs", "Offices, restaurants, drivers and more"], ["trade", "Harbours, tolls and visitors"]];
/** These can be a gain or a loss. */
const BOTH: [keyof Books, string][] = [["gate", "Magic gate"], ["region", "Other towns"]];
const OUT: [keyof Books, string][] = [["services", "Services"], ["roads", "Roads"], ["fields", "Fields"], ["office", "Town office"], ["loans", "Loans"], ["decrees", "Town rules"]];
const ALWAYS: (keyof Books)[] = ["homes", "shops", "works", "jobs", "services", "roads", "office"];

const sum = (r: Books, keys: [keyof Books, string][]) => keys.reduce((s, [k]) => s + r[k], 0);
const gains = (r: Books) => sum(r, IN) + BOTH.reduce((s, [k]) => s + Math.max(0, r[k]), 0);
const losses = (r: Books) => sum(r, OUT) - BOTH.reduce((s, [k]) => s + Math.min(0, r[k]), 0);
/** What was left at the end of a week. */
export const incomeOf = (r: Books | Report) => gains(r) - losses(r);

const GROUPS: Record<string, IconName> = { "Offices and shops": "hall", "Restaurants": "gift", "Drivers and stations": "walk", "Trade and crafts": "work", "Boats and fishing": "ship", "Shows and outings": "star", "Schools, doctors and guards": "heart" };

/** Everything that brings money, from the largest on, with a bar and the people who earn it. */
function Sources({ town }: { town: TownView }) {
  const { budget: b, staff } = town;
  const list = [
    { name: "Homes", icon: "home", sum: b.homes, people: 0 }, { name: "Shops", icon: "shop", sum: b.shops, people: staff.shop }, { name: "Workshops", icon: "work", sum: b.works, people: staff.work }, { name: "Farms", icon: "farm", sum: b.farms, people: staff.farm },
    { name: "Harbours, tolls and visitors", icon: "ship", sum: b.trade, people: 0 }, ...b.paths.map((q) => ({ ...q, icon: GROUPS[q.name] ?? "coin" })),
    ...BOTH.filter(([k]) => b[k] > 0).map(([k, name]) => ({ name, icon: "coin", sum: b[k], people: 0 })),
  ].filter((q) => q.sum >= 0.5 || q.people > 0).sort((p, q) => q.sum - p.sum);
  const most = Math.max(1, ...list.map((q) => q.sum));
  return (
    <div data-sources="">
      <h3 className={css.aside}>{tr("Where the money comes from, each week")}</h3>
      {!list.length && <p className={css.aside}>{tr("Nothing yet. People need homes first, and then work.")}</p>}
      <ul className={t.sources}>
        {list.map((q) => (
          <li key={q.name}>
            <Icon name={q.icon as IconName} size={16} />
            <span>{tr(q.name)}{q.people > 0 && <small>{tr("{n} at work", { n: number(q.people) })}</small>}</span>
            <b>+{number(q.sum)}</b>
            <i style={{ width: `${Math.max(2, (q.sum / most) * 100)}%` }} aria-hidden="true" />
          </li>
        ))}
      </ul>
      <p className={css.aside}>{tr("{a} of {b} jobs are taken.", { a: number(town.work.taken), b: number(town.work.jobs) })} {tr(BRAKES[town.work.brake])}</p>
    </div>
  );
}
const BRAKES = {
  work: "New people come as soon as there is more work: offices, restaurants, a drivers' stand, shops or fields.",
  full: "Work is waiting, but every home is full. Lay out more homes at a road.",
  mood: "People are not happy enough to move here. See what they miss.",
  rice: "There is too little to eat. Lay out more paddies or fields.",
} as const;

const TAXES: [Zone, string][] = [[Zone.Home, "Homes"], [Zone.Shop, "Shops"], [Zone.Work, "Workshops"]];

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
  const all = [...town.taxes, ...LEVY_NAMES.map((q) => town.rates[q])];
  const high = Math.max(...all);
  const mean = Math.round(all.reduce((s, v) => s + v, 0) / all.length);
  const brings = (q: Levy) => (q === "Farms" ? budget.farms : q === "Harbours, tolls and visitors" ? budget.trade : (budget.paths.find((p) => p.name === q)?.sum ?? 0));
  const slider = (id: string, name: string, value: number, sum: number | null, on: { zone?: Zone; levy?: Levy }) => (
    <div key={id} className={t.tax}>
      <label htmlFor={`tax-${id}`}>{tr(name)}{sum !== null && <small>+{number(sum)}</small>}</label>
      <input id={`tax-${id}`} type="range" min={0} max={TAX.most} step={1} value={value} aria-valuetext={`${value}%`} onPointerUp={() => send({ do: "tax", to: value, ...on })} onChange={(e) => send({ do: "tax", to: Number(e.target.value), ...on })} />
      <output htmlFor={`tax-${id}`}>{value}%</output>
    </div>
  );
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
      <div className={t.purse}>
        <div><small>{tr("In the chest")}</small><b className={town.money < 0 ? t.minus : undefined}>{number(town.money)}</b></div>
        <div><small>{tr("Income")}</small><b className={t.plus}>+{number(budget.income)}</b></div>
        <div><small>{tr("Expenses")}</small><b className={t.minus}>-{number(budget.costs)}</b></div>
        <div data-net=""><small>{tr("Left over each week")}</small><b className={budget.net < 0 ? t.minus : t.plus}>{budget.net > 0 ? "+" : ""}{number(budget.net)}</b></div>
      </div>
      <Sources town={town} />
      <div>
        <h3 className={css.aside}>{tr("Tax")}</h3>
        <p className={css.aside}>{tr("Everybody who earns money has a tax of their own. Beside each name is what it brings in a week.")}</p>
        {slider("all", "Everything at once", mean, null, {})}
        {TAXES.map(([zone, name], i) => slider(String(zone), name, town.taxes[i], [budget.homes, budget.shops, budget.works][i], { zone }))}
        {LEVY_NAMES.map((q) => slider(q.replace(/\W+/g, "-").toLowerCase(), q, town.rates[q], brings(q), { levy: q }))}
        {high > 15 && <p className={t.sting} data-away="">{tr("Above 15% customers and guests stay away, so a higher tax can bring less money.")}</p>}
        {town.unrest.pop && town.taxes.some((v, i) => v >= town.unrest.used[i] + 2) && (
          <p className={t.sting} data-sting="">{tr("People are used to {a}% on homes, {b}% on shops and {c}% on workshops. They will be angry about more, until they get used to it.", { a: town.unrest.used[0], b: town.unrest.used[1], c: town.unrest.used[2] })}</p>
        )}
        <p className={css.aside}>{tr(high > 15 ? "Very high: many people will be unhappy or stay away." : high > TAX.start ? "High: homes are a little less happy, and fewer shops open." : Math.min(...all) < TAX.start ? "Low: people are happier, but less money comes in." : "Normal: nobody complains.")}</p>
      </div>
      <table className={t.book}>
        <thead><tr><td /><th scope="col">{tr("Last week")}</th><th scope="col">{tr("Now")}</th></tr></thead>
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
          <figcaption>{tr("Left over in the last {n} weeks", { n: recent.length })}</figcaption>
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
                <span><b>{tr(l.name)}</b><small>{mine ? tr("{pay} mon a week, {n} weeks left", { pay: l.pay, n: mine.left }) : tr("{pay} mon a week for {n} weeks", { pay: l.pay, n: l.months })}</small></span>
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
