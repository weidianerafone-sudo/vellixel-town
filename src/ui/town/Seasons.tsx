import { SEASON_FACTS } from "../../city/seasons";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon, { type IconName } from "../Icon";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import s from "./seasons.module.css";

export const SEASON_ICON: Record<"spring" | "summer" | "autumn" | "winter", IconName> = { spring: "blossom", summer: "sun", autumn: "maple", winter: "snow" };

/** What the four seasons do to the town, and how the fields and the store stand. */
export default function Seasons({ town }: { town: TownView }) {
  const { set } = useIsland.getState();
  const build = (item: string) => {
    showTab(item);
    set({ panel: "inventory", item, erasing: false, selected: null });
  };
  const left = town.eats > town.harvest ? town.rice / (town.eats - town.harvest) : Infinity;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Seasons")} data-seasons="">
      <PanelHead title={tr("Seasons")} />
      <div className={s.year}>
        {SEASON_FACTS.map((f) => (
          <div key={f.id} className={s.season} data-now={f.id === town.season || undefined}>
            <Icon name={SEASON_ICON[f.id]} />
            <b>{tr(f.name)}{f.id === town.season && ` (${tr("now")})`}</b>
            <span>{tr(f.work)}. {tr(f.look)}.</span>
            <ul>{f.effects.map((e) => <li key={e}>{tr(e)}</li>)}</ul>
          </div>
        ))}
      </div>
      <p>{tr("Rice in store: {n}. The town eats {m} a month and harvests {h}.", { n: number(town.rice), m: number(town.eats), h: number(town.harvest) })} {left < 40 ? tr("At this rate the store lasts {n} months.", { n: left.toFixed(1) }) : tr("The store is not shrinking.")}</p>
      {town.dryPaddies > 0 && <p className={town.season === "summer" ? css.problem : css.aside}>{tr("{n} of {m} paddies lie far from water. Put a well near them before summer.", { n: town.dryPaddies, m: town.paddies })}</p>}
      <div className={css.actions}>
        <button type="button" onClick={() => build("ground.paddy")}><Icon name="farm" size={16} /> {tr("Paddy")} ({tr("{n} mon", { n: number(town.paddyPrice) })})</button>
        {town.dryPaddies > 0 && <button type="button" onClick={() => build("decor.well")}>{tr("Well")}</button>}
        <button type="button" onClick={() => build("building.granary")}>{tr("Granary")}</button>
      </div>
    </section>
  );
}
