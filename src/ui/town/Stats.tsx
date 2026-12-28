import { DAYS, WEEK } from "../../city/rules";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { CLASSES } from "../../city/rules";
import type { Report } from "../../city/state";
import { KIN, KINS } from "../../city/realm";
import { number, tr } from "../../i18n";
import type { TownView } from "../../state/store";
import css from "../hud.module.css";
import PanelHead from "../PanelHead";
import { MONTHS } from "./TopBar";
import t from "./town.module.css";
import { incomeOf } from "./MoneyBook";

const SPANS = [12, 36, 120, 240];
const [W, H] = [240, 64];

/** Reports are written every week. */
const when = (week: number) => {
  const month = Math.floor((week * WEEK) / DAYS);
  return `${tr(MONTHS[(month + 2) % 12]).slice(0, 3)} ${1 + Math.floor((month + 2) / 12)}`;
};

/** One line over the months. All of them share the month under the pointer. */
function Line({ name, list, read, floor, at, pick }: { name: string; list: Report[]; read: (r: Report) => number; floor?: number; at: number | null; pick: (i: number | null) => void }) {
  const values = list.map(read);
  const lo = Math.min(floor ?? Infinity, ...values);
  const hi = Math.max(lo + 1, ...values);
  const x = (i: number) => (list.length > 1 ? (i / (list.length - 1)) * W : W);
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const shown = at === null ? list.length - 1 : Math.min(at, list.length - 1);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const over = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    pick(Math.max(0, Math.min(list.length - 1, Math.round(((e.clientX - r.left) / r.width) * (list.length - 1)))));
  };
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    pick(Math.max(0, Math.min(list.length - 1, shown + step)));
  };
  return (
    <figure className={t.plot}>
      <figcaption><span>{tr(name)}</span><b>{number(values[shown])}</b></figcaption>
      <div className={t.axis}><span>{number(hi)}</span><span>{number(lo)}</span></div>
      <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} preserveAspectRatio="none" tabIndex={0} role="img" aria-label={tr("{name}: {n} in {month}", { name, n: values[shown], month: when(list[shown].month) })} onPointerMove={over} onPointerDown={over} onPointerLeave={() => pick(null)} onKeyDown={key} onBlur={() => pick(null)}>
        <path d={`M0 ${H}H${W}M0 0H${W}`} className={t.grid} />
        {lo < 0 && <path d={`M0 ${y(0)}H${W}`} className={t.zero} />}
        <path d={`${line}L${W} ${H}L0 ${H}Z`} className={t.wash} />
        <path d={line} className={t.curve} />
        {at !== null && <path d={`M${x(shown)} 0V${H}`} className={t.cross} />}
      </svg>
      <i className={t.dot} style={{ left: `calc(56px + (100% - 56px) * ${(x(shown) + 4) / (W + 8)})`, top: `calc(26px + 72px * ${(y(values[shown]) + 4) / (H + 8)})` }} />
    </figure>
  );
}

/** Parts of a whole as one bar, with a legend that names every part and its number. */
function Parts({ name, parts }: { name: string; parts: [string, number, string][] }) {
  const all = parts.reduce((s, p) => s + p[1], 0);
  return (
    <div className={t.parts}>
      <h3>{tr(name)}</h3>
      <div className={t.stack} aria-hidden="true">{all > 0 && parts.filter((p) => p[1] / all > 0.004).map(([n, v, c]) => <i key={n} className={c} style={{ flexGrow: v }} title={`${tr(n)}: ${number(v)}`} />)}</div>
      <ul>{parts.map(([n, v, c]) => <li key={n}><i className={`${t.swatch} ${c}`} />{tr(n)}<b>{number(v)}</b></li>)}</ul>
    </div>
  );
}

/** How the town went over the years, and who lives and works in it. */
export default function Stats({ town }: { town: TownView }) {
  const [span, setSpan] = useState(36);
  const [at, pick] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const { reports } = town;
  const list = reports.slice(-span);
  const vacant = Math.max(0, town.jobs.shop + town.jobs.work + town.jobs.farm - town.staff.shop - town.staff.work - town.staff.farm);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Statistics")}>
      <PanelHead title={tr("Statistics")} />
      <div className={css.choices} role="group" aria-label={tr("Time span")}>
        {SPANS.map((s) => <button key={s} type="button" aria-pressed={span === s} onClick={() => { setSpan(s); pick(null); }}>{tr(s === 12 ? "1 year" : "{n} years", { n: s / 12 })}</button>)}
        <button type="button" aria-pressed={table} onClick={() => setTable(!table)}>{tr("As a table")}</button>
      </div>
      {list.length < 2 ? <p className={css.aside}>{tr("The first lines appear after two weeks.")}</p> : table ? (
        <div className={t.sheet} tabIndex={0} role="region" aria-label={tr("Statistics")}>
          <table className={t.book}>
            <thead><tr><th scope="col">{tr("Month")}</th><th scope="col">{tr("Residents")}</th><th scope="col">{tr("Money")}</th><th scope="col">{tr("Left over")}</th><th scope="col">{tr("Happiness")}</th><th scope="col">{tr("Rice")}</th><th scope="col">{tr("Goods")}</th></tr></thead>
            <tbody>{[...list].reverse().map((r) => <tr key={r.month}><th scope="row">{when(r.month)}</th><td>{number(r.pop)}</td><td>{number(r.money)}</td><td>{number(incomeOf(r))}</td><td>{number(r.happy)}</td><td>{number(r.rice ?? 0)}</td><td>{number(r.wares ?? 0)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <>
          <p className={css.aside} aria-hidden="true">{at === null ? `${when(list[0].month)} - ${when(list[list.length - 1].month)}` : when(list[Math.min(at, list.length - 1)].month)}</p>
          <div className={t.plots}>
            <Line name="Residents" list={list} read={(r) => r.pop} floor={0} at={at} pick={pick} />
            <Line name="Money" list={list} read={(r) => r.money} at={at} pick={pick} />
            <Line name="Left over each week" list={list} read={incomeOf} floor={0} at={at} pick={pick} />
            <Line name="Rice in store" list={list} read={(r) => r.rice ?? 0} floor={0} at={at} pick={pick} />
            <Line name="Trade goods in store" list={list} read={(r) => r.wares ?? 0} floor={0} at={at} pick={pick} />
            <Line name="Happiness" list={list} read={(r) => r.happy} floor={0} at={at} pick={pick} />
          </div>
        </>
      )}
      <Parts name="Residents by class" parts={[[CLASSES[0], town.classes[0], t.commoners], [CLASSES[1], town.classes[1], t.merchants], [CLASSES[2], town.classes[2], t.nobles]]} />
      <Parts name="Jobs" parts={[["Shops", town.staff.shop, t.merchants], ["Workshops", town.staff.work, t.nobles], ["Farms", town.staff.farm, t.commoners], ["Free places", vacant, t.empty]]} />
      <dl className={t.facts}>
        <div><dt>{tr("People with work")}</dt><dd>{Math.round(town.employed * 100)}%</dd></div>
        <div><dt>{tr("Meals from fields and fishers")}</dt><dd>{number(town.harvest)}</dd></div>
        <div><dt>{tr("Rice in store")}</dt><dd>{number(town.rice)}</dd></div>
        {town.everyone !== town.pop && <div><dt>{tr("Residents in all towns")}</dt><dd>{number(town.everyone)}</dd></div>}
        {town.magic && KINS.map((q) => <div key={q}><dt>{tr(KIN[q].name)}</dt><dd>{number(town.gate.kin[q])}</dd></div>)}
      </dl>
    </section>
  );
}
