import { useState } from "react";
import { COUNTRIES, countryOf, WAYS, type Land } from "../../city/realm";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

/** Where the countries lie on the map, and their shapes, on a grid of 48 by 32. */
const SPOTS: Record<Land, { x: number; y: number; rows: string[] }> = {
  home: { x: 16, y: 11, rows: ["    hhhhhh", "  hhhhghhhhh", " hhhgghhhhhhh", "hhhhghhhhhhhhh", "hhhhhhhhhhhhhll", " hhhhhhhhhhhll", "  lhhhhhhhll", "    llllll"] },
  bay: { x: 2, y: 21, rows: ["  hh    l", " hhhl  hh", "  ll  hhhl", "hl     ll", "lhh  hl", "      l"] },
  valley: { x: 35, y: 20, rows: ["  gggggg", " ghhhhhhgg", "gghllhhhhg", " ghhhllhhg", " gghhhhhgg", "   gggll"] },
  snow: { x: 33, y: 2, rows: ["   ww  ww", "  wwwwwwwww", " wwwsswwwwww", "wwwwwwwsswww", "  ccwwwwwcc", "    cccc"] },
  moon: { x: 3, y: 1, rows: ["    pp", "  ppaapp", " paavvaap", " pavvvvap", " paavvaap", "  ppaapp", "    pp"] },
  deep: { x: 22, y: 23, rows: ["   tttt", " tttuutt", "ttuukuutt", " tttuuttt", "   tttt"] },
  sky: { x: 17, y: 1, rows: ["    www", " wwwkkwww", "wwkkakkkww", " wwwkkwwww", "   wwww"] },
};
const INK: Record<string, string> = { h: "#98a640", g: "#4f8148", l: "#f6c78f", w: "#fbf0d8", s: "#aab5be", c: "#7b86a2", p: "#7444a6", a: "#4a9296", v: "#cdeeb0", k: "#eba8bd", t: "#2b6577", u: "#68a795" };
const middle = (id: Land): [number, number] => {
  const { x, y, rows } = SPOTS[id];
  return [x + Math.max(...rows.map((r) => r.length)) / 2, y + rows.length / 2];
};
const LINE: Record<string, [string, string]> = { sea: ["#a6d4b2", "1 1"], road: ["#f6c78f", "none"], rail: ["#cf4035", "2 1"], gate: ["#e0a6ec", "1 2"], rocket: ["#fbf0d8", "0.6 1.6"], sub: ["#fdb04e", "0.8 1.2"] };

/** All towns of the player on one map, with the ways between them. */
export default function Region({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const [picked, pick] = useState<Land>(town.place);
  const stop = town.region.find((r) => r.id === picked)!;
  const c = countryOf(picked);
  const [hx, hy] = middle("home");
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Region")}>
      <PanelHead title={tr("Region")} />
      <div className={t.region}>
        <svg viewBox="0 0 48 32" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="32" fill="#1f4b6a" />
          <path d="M4 14h3M10 16h2M28 5h3M24 25h4M30 29h2M43 14h3M16 27h2M20 3h2M31 17h2" stroke="#2f6f88" strokeWidth={1} />
          {town.region.flatMap((r) => r.links.map((w, i) => {
            const [x, y] = middle(r.id);
            return <path key={r.id + w} d={`M${hx + i} ${hy + i}L${x + i} ${y + i}`} stroke={LINE[w][0]} strokeDasharray={LINE[w][1]} strokeWidth={0.7} shapeRendering="auto" />;
          }))}
          {COUNTRIES.map(({ id }) => {
            const { x, y, rows } = SPOTS[id];
            const known = town.region.find((r) => r.id === id)!;
            return <g key={id} opacity={known.town || known.here ? 1 : 0.5}>{rows.flatMap((row, j) => [...row.matchAll(/([a-z])\1*/g)].map((m) => <rect key={`${j}-${m.index}`} x={x + m.index} y={y + j} width={m[0].length} height={1} fill={INK[m[1]]} />))}</g>;
          })}
        </svg>
        {COUNTRIES.map(({ id, name }) => {
          const { x, y, rows } = SPOTS[id];
          const wide = Math.max(...rows.map((q) => q.length));
          const r = town.region.find((q) => q.id === id)!;
          return <button key={id} type="button" data-land={id} aria-pressed={picked === id} style={{ left: `${((x + wide / 2) / 48) * 100}%`, top: `${((y - 0.5) / 32) * 100}%`, height: `${((rows.length + 4) / 32) * 100}%`, minWidth: `${((wide + 2) / 48) * 100}%` }} onClick={() => pick(id)}><span>{r.here && <i />}{tr(name)}</span></button>;
        })}
      </div>
      <div className={t.land}>
        <h3>{tr(c.name)}</h3>
        <p className={css.aside}>{tr(c.about)}.</p>
        {stop.town && (
          <dl className={t.facts}>
            <div><dt>{tr("Residents")}</dt><dd>{number(stop.town.pop)}</dd></div>
            <div><dt>{tr("Happiness")}</dt><dd>{number(stop.town.happy)}</dd></div>
            <div><dt>{tr("Earns each month")}</dt><dd>{number(stop.town.net)}</dd></div>
            {stop.links.length > 0 && <div><dt>{tr("Ways")}</dt><dd>{stop.links.map((w) => tr(WAYS[w].name)).join(", ")}</dd></div>}
          </dl>
        )}
        {stop.here ? <p>{tr("You are here.")}</p> : (
          <button type="button" className={css.main} data-travel={picked} disabled={!!stop.why} onClick={() => send({ do: "travel", to: picked })}>
            {stop.town ? tr("Go there") : tr("Found a town ({n} mon)", { n: c.price })}
          </button>
        )}
        {stop.why && <p className={css.problem}>{whyText(stop.why)}</p>}
        {stop.offers.length > 0 && <div className={css.actions}>
          {stop.offers.map((o) => <button key={o.way} type="button" data-link={o.way} disabled={!!o.why} title={o.why ? whyText(o.why) : undefined} onClick={() => send({ do: "link", to: picked, way: o.way })}>{tr(WAYS[o.way].name)} ({tr("{n} mon", { n: o.price })}{o.why?.startsWith("Opens") && `, ${whyText(o.why)}`})</button>)}
        </div>}
      </div>
      <p className={css.aside}>{tr("Money and rank are shared. A town you leave stands still in time and sends most of what it earned. Every way between two towns adds to their trade.")}</p>
    </section>
  );
}

/** Reasons that name a rank carry it in their text. */
function whyText(why: string): string {
  const rank = /^Opens at (.+)$/.exec(why)?.[1];
  return rank ? tr("Opens at {rank}", { rank }) : tr(why);
}
