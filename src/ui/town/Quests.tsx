import { useState } from "react";
import { realmOf, type Realm } from "../../joy/goods";
import { QUESTS } from "../../city/guide";
import { forWorld, lessonKey, lessonsOf } from "../../city/lessons";
import { EPOCHS } from "../../city/eras";
import { cityItem, RANKS } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import { teachMe } from "./Advice";
import PanelHead from "../PanelHead";
import { putUp } from "./site";
import t from "./town.module.css";
import { Asked } from "./Folk";
import WorldTabs, { worldOpen } from "./WorldTabs";

/** What Kon can teach in one world. */
function School({ town, world }: { town: TownView; world: Realm }) {
  const { set, send } = useIsland.getState();
  const here = realmOf(town.place) === world;
  return (
    <ul className={t.school}>
      {lessonsOf(world).map((q) => {
        const done = town.lessons.includes(lessonKey(q.id, world));
        const now = here && town.lesson?.id === q.id;
        const small = town.rank < q.rank;
        // An age can hold back what the lesson builds.
        const age = Math.max(...q.steps.map((s) => (s.item && cityItem(forWorld(s.item, world))?.era) || 0));
        const early = !town.sandbox && here && age > (town.era?.now ?? 0);
        return (
          <li key={q.id} data-lesson-card={q.id} data-done={done || undefined} data-on={now || undefined}>
            <span className={t.slate} aria-hidden="true"><Thumb id={forWorld(q.face, world)} /></span>
            <span><b>{tr(q.name)}</b><small>{tr(q.about)}</small><small>{done ? tr("Learned") : small ? tr("From rank: {rank}", { rank: RANKS[q.rank].name }) : early ? tr("Comes with the age of {name}", { name: EPOCHS[age].name }) : tr("{n} steps. Gift: {m} mon and 3 finds", { n: q.steps.length, m: number(q.gift * 2) })}</small></span>
            {!here
              ? <button type="button" onClick={() => set({ panel: "worlds" })}>{tr("Change worlds")}</button>
              : now
                ? <button type="button" onClick={() => teachMe(town)}>{tr("Go on")}</button>
                : <button type="button" data-begin={q.id} disabled={small || early} onClick={() => { send({ do: "learn", id: q.id }); set({ panel: null }); }}>{tr(done ? "Again" : "Learn")}</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** Three goals at a time, each with a gift from the lord. */
export default function Quests({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const [world, pick] = useState<Realm>(realmOf(town.place));
  const [page, turn] = useState<"people" | "quests" | "school">(town.favours.list.length ? "people" : "quests");
  const list = town.quests.filter((q) => q.world === world);
  const ready = list.filter((q) => q.have >= q.need);
  const asks = town.favours.list.length;
  const all = QUESTS.filter((q) => (q.world ?? 1) === world).length;
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Missions")}>
      <PanelHead title={tr("Missions")} />
      <p className={css.aside}>{tr("{n} of {m} done. Each one brings a gift from the lord.", { n: town.questsDone, m: QUESTS.length })}</p>
      {page !== "people" && <WorldTabs value={world} here={town.place} pick={pick} open={(r) => worldOpen(town, r)} badge={(r) => town.quests.filter((q) => q.world === r && q.have >= q.need).length} />}
      <div className={t.pages} role="group" aria-label={tr("Missions")}>
        <button type="button" data-page="people" aria-pressed={page === "people"} onClick={() => turn("people")}>{tr("Residents")}{asks > 0 && <i>{asks}</i>}</button>
        <button type="button" data-page="quests" aria-pressed={page === "quests"} onClick={() => turn("quests")}>{tr("Missions")}</button>
        <button type="button" data-page="school" aria-pressed={page === "school"} onClick={() => turn("school")}>{tr("Learn from Kon")}</button>
      </div>
      {page === "people" && <Asked town={town} />}
      {page === "school" && <School town={town} world={world} />}
      {page === "quests" && ready.length > 1 && <button type="button" className={css.main} data-claim-all="" onClick={() => ready.forEach((q) => send({ do: "claim", id: q.id }))}>{tr("Take all {n} gifts: {m} mon", { n: ready.length, m: number(ready.reduce((s, q) => s + q.gift, 0)) })}</button>}
      {page === "quests" && <ul className={t.quests}>
        {list.map((q) => {
          const done = q.have >= q.need;
          return (
            <li key={q.id} data-done={done || undefined}>
              <span className={t.goal}><b>{tr(q.text, q.with)}</b><span>{number(q.have)} / {number(q.need)}</span></span>
              <span className={t.bar2}><i style={{ width: `${Math.round((100 * q.have) / q.need)}%` }} /></span>
              <span className={t.gift}><Icon name="coin" size={16} />{number(q.gift)}</span>
              {done
                ? <button type="button" className={t.take} onClick={() => send({ do: "claim", id: q.id })}>{tr("Take the gift")}</button>
                : q.item && <button type="button" data-site="" onClick={() => putUp(q.item!)}>{tr("Show the place")}</button>}
            </li>
          );
        })}
      </ul>}
      {page === "quests" && !list.length && <p>{tr("All {n} missions of this world are done.", { n: all })}</p>}
      <div className={css.actions}><button type="button" onClick={() => { set({ panel: null }); send({ do: "guide" }); }}>{tr("Play the guide again")}</button></div>
    </section>
  );
}
