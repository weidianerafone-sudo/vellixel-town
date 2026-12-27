import { useState } from "react";
import { realmOf, type Realm } from "../../joy/goods";
import { QUESTS } from "../../city/guide";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import t from "./town.module.css";
import WorldTabs, { worldOpen } from "./WorldTabs";

/** Three goals at a time, each with a gift from the lord. */
export default function Quests({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const [world, pick] = useState<Realm>(realmOf(town.place));
  const list = town.quests.filter((q) => q.world === world);
  const all = QUESTS.filter((q) => (q.world ?? 1) === world).length;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Missions")}>
      <PanelHead title={tr("Missions")} />
      <p className={css.aside}>{tr("{n} of {m} done. Each one brings a gift from the lord.", { n: town.questsDone, m: QUESTS.length })}</p>
      <WorldTabs value={world} here={town.place} pick={pick} open={(r) => worldOpen(town, r)} badge={(r) => town.quests.filter((q) => q.world === r && q.have >= q.need).length} />
      <ul className={t.quests}>
        {list.map((q) => {
          const done = q.have >= q.need;
          return (
            <li key={q.id} data-done={done || undefined}>
              <span className={t.goal}><b>{tr(q.text, q.with)}</b><span>{number(q.have)} / {number(q.need)}</span></span>
              <span className={t.bar2}><i style={{ width: `${Math.round((100 * q.have) / q.need)}%` }} /></span>
              <span className={t.gift}><Icon name="coin" size={16} />{number(q.gift)}</span>
              {done
                ? <button type="button" className={t.take} onClick={() => send({ do: "claim", id: q.id })}>{tr("Take the gift")}</button>
                : q.item && <button type="button" onClick={() => { showTab(q.item!); set({ panel: "inventory", item: null }); }}>{tr("Show me")}</button>}
            </li>
          );
        })}
      </ul>
      {!list.length && <p>{tr("All {n} missions of this world are done.", { n: all })}</p>}
      <div className={css.actions}><button type="button" onClick={() => { set({ panel: null }); send({ do: "guide" }); }}>{tr("Play the guide again")}</button></div>
    </section>
  );
}
