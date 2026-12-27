import { COMFORT, HEATS, LAYERS, PARTS, PEARL, type Depth } from "../../city/abyss";
import { countryOf } from "../../city/realm";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import h from "../joy.module.css";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

/** The submarine on an island for building freely. */
export function FreeSub() {
  const abroad = useIsland((s) => s.realm === "deep");
  const { send } = useIsland.getState();
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Submarine dock")}>
      <PanelHead title={tr("Submarine dock")} />
      <p>{tr(abroad ? "Your own island waits far above, just as you left it." : "On the floor of the sea stand domes of glass between corals and trenches. You build there as freely as here.")}</p>
      <button type="button" className={`${css.main} ${t.portal}`} data-travel={abroad ? "home" : "deep"} onClick={() => send({ do: "travel", to: abroad ? "home" : "deep" })}>
        <Icon name="sub" />
        <span><b>{tr(abroad ? "Rise back home" : "Dive to the Abyssal Dome")}</b></span>
      </button>
      <p className={css.aside}>{tr("All your islands are kept together in one save.")}</p>
    </section>
  );
}

const CLIMATE = { cold: "Too cold: pipes freeze and people shiver", good: "Pleasant", hot: "Too hot: warm plumes harm the reefs, and divers find less" };

/** Everything about the town on the sea floor: how deep it lies, and what holds the water out. */
export function AbyssPanel({ town }: { town: TownView }) {
  const v = town.abyss;
  const { send } = useIsland.getState();
  const [arrive, berths] = v.queue;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Abyssal Dome")} data-abyss="">
      <PanelHead title={tr("Abyssal Dome")} />
      <button type="button" className={`${css.main} ${t.portal}`} data-travel={v.here ? "home" : "deep"} disabled={!!v.why} onClick={() => send({ do: "travel", to: v.here ? "home" : "deep" })}>
        <Icon name="sub" />
        <span><b>{tr(v.here ? "Rise back home" : v.known ? "Dive to your domes" : "Dive down and found a town")}</b>{!v.here && !v.known && <small>{tr("{n} mon", { n: number(countryOf("deep").price) })}</small>}</span>
      </button>
      {v.why && <p className={css.problem}>{tr(v.why)}</p>}
      {!v.here && <p className={css.aside}>{tr("Deeper water holds more pearls, but it presses harder on the hull. Festivals, beasts and your collection wait there too.")}</p>}
      {v.known && (
        <div className={h.stats}>
          <span><b data-pearls="">{number(v.pearls)}</b> {tr("pearls")}</span>
          {v.here && <span>+{v.daily.toFixed(1)} {tr("a day")}</span>}
          <button type="button" data-sell-pearls="" disabled={!v.pearls} onClick={() => send({ do: "pearls" })}>{tr("Sell all for {n} mon", { n: number(v.pearls * PEARL) })}</button>
        </div>
      )}
      {v.here && (
        <>
          <h3>{tr("Depth")}</h3>
          <div className={h.layers}>
            {([1, 2, 3] as Depth[]).map((d) => {
              const weak = v.parts[0].level < LAYERS[d].hull && !town.sandbox;
              return (
                <button key={d} type="button" data-depth={d} aria-pressed={v.depth === d} disabled={weak} onClick={() => send({ do: "dive", depth: d })}>
                  <b>{tr(LAYERS[d].name)}</b><span>{number(LAYERS[d].metres)} m</span>
                  <small>{weak ? tr("Needs a hull of level {n}", { n: LAYERS[d].hull }) : tr(LAYERS[d].about)}</small>
                </button>
              );
            })}
          </div>
          <div className={h.gauge} data-bad={v.strain > 70 || undefined}><span>{tr("Pressure on the hull")}</span><b>{v.strain}%</b><i><b style={{ width: `${v.strain}%` }} /></i></div>
          {v.breaches.length > 0 && (
            <div className={h.beast} data-breach="">
              <span><b>{tr("{n} walls are leaking", { n: v.breaches.length })}</b> {tr("The repair team needs {n} more days.", { n: Math.max(...v.breaches.map((b) => b[2])) })}</span>
              <button type="button" data-goto-breach="" onClick={() => send({ do: "goto", x: v.breaches[0][0], y: v.breaches[0][1] })}>{tr("Show me")}</button>
              <button type="button" className={css.main} data-seal="" onClick={() => send({ do: "seal" })}>{tr("Seal now, {n} mon", { n: number(v.sealing) })}</button>
            </div>
          )}
          <h3>{tr("Warmth")}</h3>
          <div className={h.gauge} data-bad={v.climate !== "good" || undefined}><span>{tr(CLIMATE[v.climate])}</span><b>{v.degrees} °C</b><i><b style={{ width: `${Math.max(4, Math.min(100, (v.degrees / 40) * 100))}%` }} /></i></div>
          <div className={h.kinds} role="group" aria-label={tr("Reactor")}>
            {Array.from({ length: HEATS }, (_, i) => <button key={i} type="button" data-heat={i + 1} aria-pressed={v.heat === i + 1} onClick={() => send({ do: "warm", heat: i + 1 })}>{i + 1}</button>)}
            <small>{tr("Best between {n} and {m} °C", { n: COMFORT[0], m: COMFORT[1] })}</small>
          </div>
          <h3>{tr("Airlock")}</h3>
          <p className={arrive > berths ? css.problem : css.aside}>{tr(arrive > berths ? "{n} submarines arrive a day, but only {m} fit in. Goods come late." : "{n} submarines arrive a day, and {m} fit in.", { n: arrive, m: berths })}</p>
          <ul className={h.parts}>
            {v.parts.map(({ id, level, price }) => (
              <li key={id} data-part={id}>
                <Icon name="upgrade" />
                <span><b>{tr(PARTS[id].name)} {level} / {PARTS[id].most}</b><small>{tr(PARTS[id].about)}</small></span>
                <button type="button" disabled={!price || (!town.sandbox && (v.pearls < price[1] || town.money < price[0]))} onClick={() => send({ do: "strengthen", part: id })}>{price ? tr("{n} mon, {m} pearls", { n: number(price[0]), m: price[1] }) : tr("Complete")}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
