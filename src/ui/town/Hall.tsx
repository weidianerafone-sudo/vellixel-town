import { storeOf, TRADERS } from "../../city/market";
import { countryOf } from "../../city/realm";
import { number, tr } from "../../i18n";
import { useIsland, type Panel, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon, { type IconName } from "../Icon";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

/** The town hall leads to everything that is about the whole town, with one line on how it stands. */
export default function Hall({ town }: { town: TownView }) {
  const { set } = useIsland.getState();
  const cities = town.region.filter((r) => r.town).length;
  const rooms: [Panel, IconName, string, string][] = [
    ["money", "coin", "Money book", tr("{n} mon a week", { n: town.budget.net })],
    ["stats", "stats", "Statistics", tr("{n} residents", { n: town.pop })],
    ["rules", "scroll", "Town rules", tr("{n} of {m} in force", { n: town.decrees.length, m: town.decreeSlots })],
    ["market", "ship", "Goods and trade", town.market.ship ? tr("{who} is here", { who: tr(TRADERS[town.market.realm].name) }) : tr("{n} pieces in store", { n: Math.floor(storeOf(town.market)) })],
    ["circle", "people", "People of note", tr("{n} of {m} work here", { n: town.circle.active.length, m: town.circle.places })],
    ["annals", "book", "Town chronicle", tr("History, album, names, keepsakes")],
    ["gate", "gate", "Magic gate", town.magic ? tr("Trade: {n} mon a week", { n: town.trade.net }) : tr("Not built yet")],
    ["region", "map", "Region", tr("{n} towns, here: {place}", { n: cities, place: countryOf(town.place).name })],
    ["trouble", "storm", "Disasters and sandbox", tr(town.sandbox ? "Sandbox is on" : town.disasters ? "Disasters can happen" : "No disasters")],
    ["quests", "yes", "Missions", tr("{n} done", { n: town.questsDone })],
    ["sky", "sun", "Time and weather", ""],
    ["sound", "note", "Sound", ""],
  ];
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Town hall")}>
      <PanelHead title={tr("Town hall")} />
      <div className={t.rooms}>
        {rooms.map(([id, icon, name, line]) => (
          <button key={id} type="button" data-room={id} onClick={() => set({ panel: id })}>
            <Icon name={icon} />
            <span><b>{tr(name)}</b>{line && <small>{line}</small>}</span>
          </button>
        ))}
      </div>
      <dl className={t.facts}>
        <div data-power=""><dt>{tr("Electricity, there and asked for")}</dt><dd>{number(Math.round(town.grid.there))} / {number(Math.round(town.grid.asked))} kW</dd></div>
        <div><dt>{tr("Made by power stations, carried by lines")}</dt><dd>{number(Math.round(town.grid.made))} / {number(Math.round(town.grid.carried))} kW</dd></div>
        <div><dt>{tr("Mana")}</dt><dd>{number(town.mana[1])} / {number(town.mana[0])}</dd></div>
        <div><dt>{tr("Trips by palanquin, boat and tram")}</dt><dd>{number(town.riders)}</dd></div>
        <div><dt>{tr("Trips on crowded roads")}</dt><dd>{Math.round(town.crowded * 100)}%</dd></div>
      </dl>
    </section>
  );
}
