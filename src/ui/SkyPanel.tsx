import { SEASONS, TIMES } from "../art/palette";
import { tr } from "../i18n";
import { frozen, useIsland, type Weather } from "../state/store";
import css from "./hud.module.css";
import PanelHead from "./PanelHead";

const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const WEATHERS: Weather[] = ["auto", "clear", "rain", "snow", "windy"];

export const clock = (hour: number) => {
  const m = Math.round(hour * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function Choices<T extends string>(p: { label: string; options: readonly T[]; value: T; pick: (v: T) => void }) {
  return (
    <div className={css.field}>
      <h3>{p.label}</h3>
      <div className={css.choices} role="group" aria-label={p.label}>
        {p.options.map((o) => (
          <button key={o} type="button" aria-pressed={o === p.value} onClick={() => p.pick(o)}>
            {tr(title(o))}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SkyPanel() {
  const hour = useIsland((s) => Math.round(s.hour * 12) / 12);
  const flow = useIsland((s) => s.flow);
  const still = useIsland(frozen);
  const weather = useIsland((s) => s.weather);
  const now = useIsland((s) => s.now);
  const season = useIsland((s) => s.season);
  const mode = useIsland((s) => s.mode);
  const { set, send } = useIsland.getState();
  return (
    <section className={css.panel} aria-label={tr("Time, weather and season")}>
      <PanelHead title={tr("Time, weather and season")} />
      <div className={css.field}>
        <div className={css.head}>
          <h3>
            <label htmlFor="hour">{tr("Time")}</label>
          </h3>
          <output htmlFor="hour">{clock(hour)}</output>
        </div>
        <input id="hour" type="range" min={0} max={23.75} step={0.25} value={Math.min(23.75, hour)} aria-valuetext={clock(hour)} onChange={(e) => set({ hour: Number(e.target.value) })} />
        <div className={css.choices} role="group" aria-label={tr("Moments of the day")}>
          {(Object.keys(TIMES) as (keyof typeof TIMES)[]).map((t) => (
            <button key={t} type="button" aria-pressed={Math.abs(hour - TIMES[t]) < 0.1} onClick={() => set({ hour: TIMES[t] })}>
              {tr(title(t))}
            </button>
          ))}
          <button type="button" aria-pressed={flow && !still} onClick={() => set(flow && !still ? { flow: false } : { flow: true, still: false, hush: false })}>
            {tr("Let time pass")}
          </button>
        </div>
      </div>
      <Choices label={weather === "auto" ? tr("Weather, now {now}", { now: title(now) }) : tr("Weather")} options={WEATHERS} value={weather} pick={(v) => set({ weather: v })} />
      {mode === "city" ? <p className={css.aside}>{tr("The season follows the calendar of the town.")}</p> : <Choices label={tr("Season")} options={SEASONS} value={season} pick={(v) => {
        // A season that was picked stays.
        send({ do: "seasons", on: false });
        set({ season: v });
      }} />}
    </section>
  );
}
