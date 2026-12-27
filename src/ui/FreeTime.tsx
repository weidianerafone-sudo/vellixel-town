import { useEffect, useRef } from "react";
import { EPOCHS } from "../city/eras";
import { DAYS } from "../city/rules";
import { tr } from "../i18n";
import { useIsland, type TimeView } from "../state/store";
import css from "./hud.module.css";
import Icon from "./Icon";
import { Thumb } from "./Inventory";
import PanelHead from "./PanelHead";
import e from "./town/eras.module.css";
import { FACES } from "./town/Eras";
import { Clock } from "./town/TopBar";
import t from "./town/town.module.css";

/** The date of an island for free building, and the age it has come to. */
export function FreeBar({ time, open }: { time: TimeView; open: () => void }) {
  const panel = useIsland((s) => s.panel);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current!;
    const see = new ResizeObserver(() => el.parentElement?.style.setProperty("--bar", `${el.offsetHeight}px`));
    see.observe(el);
    return () => see.disconnect();
  }, []);
  const name = tr(time.elsewhere ? "Seasons and days" : EPOCHS[time.age].name);
  return (
    <header ref={bar} className={`${t.bar} ${t.free}`} aria-label={tr("Calendar")}>
      <h1 className={t.rank}><Icon name="logo" /><span>Vellixel Town</span></h1>
      <button type="button" className={t.fact} data-opens="eras" aria-pressed={panel === "eras"} title={tr("Ages")} aria-label={`${tr("Ages")}: ${name}`} onClick={open}><Icon name="clock" size={16} /><b>{name}</b></button>
      <Clock of={time} />
    </header>
  );
}

/** The ages of a free island. They pass by themselves, and the player may choose one at any time. */
export function FreeEras({ time }: { time: TimeView }) {
  const { send } = useIsland.getState();
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Ages")} data-eras="">
      <PanelHead title={tr("Days and ages")} />
      {time.elsewhere ? <p>{tr("This world has no ages. The houses change their design with time, and get flowers, lamps and flags.")}</p> : (
        <>
          <p className={css.aside}>{tr("The days go by and the houses change with them, from Edo to the city of tomorrow. Choose an age to go there at once.")}</p>
          <ol className={e.line}>
            {EPOCHS.map((q, i) => (
              <li key={q.name} data-now={i === time.age || undefined} data-past={i < time.age || undefined}>
                <button type="button" className={e.pick} data-era={i} aria-pressed={i === time.age} onClick={() => send({ do: "era", to: i })}>
                  <span className={e.faces} aria-hidden="true">{FACES[i].map((k) => <Thumb key={k} id={k} />)}</span>
                  <b>{tr(q.name)}</b>
                  <small>{tr(q.years)}</small>
                </button>
              </li>
            ))}
          </ol>
          {time.change && time.left !== null && <p>{time.left >= DAYS ? tr("The next age begins in {n} months.", { n: Math.ceil(time.left / DAYS) }) : tr("The next age begins in {n} days.", { n: time.left })}</p>}
        </>
      )}
      <div className={css.actions}>
        <button type="button" aria-pressed={time.change} data-aging="" onClick={() => send({ do: "aging", on: !time.change })}><Icon name={time.change ? "yes" : "lock"} size={16} /> {tr(time.change ? "Houses change with time" : "Everything stays as it is")}</button>
        <button type="button" aria-pressed={time.seasons} onClick={() => send({ do: "seasons", on: !time.seasons })}><Icon name={time.seasons ? "yes" : "no"} size={16} /> {tr("Seasons follow the months")}</button>
      </div>
      <p className={css.aside}>{tr("Things that you take from the inventory as they look in a later age never change.")}</p>
    </section>
  );
}
