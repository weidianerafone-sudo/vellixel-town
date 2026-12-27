import { countryOf, type Land } from "../../city/realm";
import { RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { REALM_IDS, REALM_NAME, realmOf, type Realm } from "../../joy/goods";
import { useIsland, type Panel, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon, { type IconName } from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import t from "./town.module.css";
import { FACE } from "./WorldTabs";

const LAND: Record<Realm, Land> = { 1: "home", 2: "moon", 3: "sky", 4: "deep" };
/** The building that opens the way, and the panel with everything else about that world. */
const WAY: Record<Exclude<Realm, 1>, { item: string; panel: Panel; name: () => string; icon: IconName }> = {
  2: { item: "building.moongate", panel: "gate", name: () => tr("Gate and trade"), icon: "gate" },
  3: { item: "building.rocket", panel: "heaven", name: () => tr("Courts and stars"), icon: "rocket" },
  4: { item: "building.subdock", panel: "abyss", name: () => tr("Depth and pearls"), icon: "sub" },
};
/** Other towns that lie in the same world as the home island. */
const NEAR: Land[] = ["bay", "valley", "snow"];

const reason = (why: string) => {
  const rank = /^Opens at (.+)$/.exec(why)?.[1];
  return rank ? tr("Opens at {rank}", { rank }) : tr(why);
};

/** Every world one press apart: where the player is, where they can go, and what still opens the rest. */
export default function Travel({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const stop = (id: Land) => town.region.find((s) => s.id === id)!;
  const go = (id: Land) => send({ do: "travel", to: id });
  const find = (item: string) => {
    showTab(item);
    set({ panel: "inventory", item: null, erasing: false, selected: null });
  };
  const near = NEAR.map(stop).filter((s) => s.town || s.here || !s.why);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Change worlds")} data-worlds="">
      <PanelHead title={tr("Change worlds")} />
      <ul className={t.journeys}>
        {REALM_IDS.map((r) => {
          const id = LAND[r];
          const s = stop(id);
          const way = r === 1 ? null : WAY[r];
          const need = !s.town && s.why ? s.why : null;
          const build = way && need && /^Build a/.test(need);
          return (
            <li key={r} data-journey={id} data-here={s.here || undefined} data-shut={!!need || undefined}>
              <span className={t.sight} aria-hidden="true"><Thumb id={FACE[r]} />{need && <i><Icon name="lock" size={16} /></i>}</span>
              <div>
                <h3>{tr(REALM_NAME[r])}</h3>
                <p>
                  {s.town ? <>{tr("{n} residents", { n: number(s.town.pop) })}, {tr("{n} mon a month", { n: number(s.town.net) })}</>
                    : need ? reason(need)
                    : tr("Ready to be founded for {n} mon", { n: number(countryOf(id).price) })}
                </p>
              </div>
              <div className={t.steps}>
                {s.here ? <b>{tr("You are here")}</b>
                  : build ? <button type="button" onClick={() => find(way.item)}><Icon name="find" size={16} /> {tr("Show me")}</button>
                  : <button type="button" className={css.main} data-travel={id} disabled={!!s.why} onClick={() => go(id)}><Icon name={need ? "lock" : way?.icon ?? "home"} size={16} /> {tr(need ? "Locked" : s.town ? "Go there" : "Found a town")}</button>}
                {way && !need && <button type="button" data-detail={way.panel} onClick={() => set({ panel: way.panel })}>{way.name()}</button>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className={css.aside}>{tr("A world that is open stays open: go there from anywhere with one press.")}</p>
      {(near.length > 0 || realmOf(town.place) === 1) && (
        <>
          <h3>{tr("More towns in Japan")}</h3>
          <div className={css.actions}>
            {near.map((s) => <button key={s.id} type="button" data-travel={s.id} disabled={s.here || !!s.why} onClick={() => go(s.id)}>{tr(countryOf(s.id).name)}{s.here ? ` (${tr("You are here")})` : !s.town ? ` (${tr("{n} mon", { n: number(countryOf(s.id).price) })})` : ""}</button>)}
            <button type="button" onClick={() => set({ panel: "region" })}><Icon name="map" size={16} /> {tr("Map of the region")}</button>
          </div>
        </>
      )}
    </section>
  );
}
