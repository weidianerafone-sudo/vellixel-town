import { useEffect, useRef } from "react";
import type { SpriteKey } from "../../art/registry";
import { EPOCHS } from "../../city/eras";
import { CITY_ITEMS, cityItem, type CityItem } from "../../city/rules";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import e from "./eras.module.css";
import t from "./town.module.css";

/** Some faces of each age. */
export const FACES: SpriteKey[][] = [
  ["people.samurai", "building.townhouse", "people.palanquin"],
  ["people.dame", "ages.1.townhouse", "people.ride1"],
  ["people.office", "ages.2.store", "people.ride2"],
  ["people.youth", "ages.3.store", "people.rail3"],
  ["people.office", "ages.4.compound", "people.ride4"],
  ["people.robot", "ages.5.townhouse", "people.ride5"],
];

/** What an age unlocks in the build menu. */
const broughtBy = (age: number) => CITY_ITEMS.filter((i) => i.era === age);
/** Some of them, spread over the whole list. */
const samples = (list: CityItem[], most: number) => Array.from({ length: Math.min(most, list.length) }, (_, i) => list[Math.floor((i * list.length) / Math.min(most, list.length))].id as SpriteKey);

/** The ages of the town: where it stands, what the next one asks for, and what was invented on the way. */
export function Eras({ town }: { town: TownView }) {
  const { era } = town;
  const { set, send } = useIsland.getState();
  const next = EPOCHS[era.now + 1];
  const done = era.needs.filter((q) => q.have >= q.need).length;
  const known = EPOCHS.slice(1, era.now + 1).flatMap((q) => q.finds);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Ages")} data-eras="">
      <PanelHead title={tr("The ages of the town")} />
      <ol className={e.line}>
        {EPOCHS.map((q, i) => (
          <li key={q.name} data-now={i === era.now || undefined} data-past={i < era.now || undefined}>
            <span className={e.faces} aria-hidden="true">{FACES[i].map((k) => <Thumb key={k} id={k} />)}</span>
            <b>{tr(q.name)}</b>
            <small>{tr(q.years)}</small>
          </li>
        ))}
      </ol>
      {era.now > 0 && <p>{tr(EPOCHS[era.now].tale)}</p>}
      {era.now > 0 && era.changed < 100 && <p className={css.aside}>{tr("{n}% of the town follows the age already. The rest changes house by house, and only what you set to stay keeps its look.", { n: era.changed })}</p>}
      {next ? (
        <>
          <h3>{tr("The next age: {name}", { name: next.name })}</h3>
          <p className={css.aside}>{tr(next.perk)}</p>
          <p className={css.aside}><Icon name="lock" size={16} /> {tr("Unlocks {n} things in the build menu", { n: broughtBy(era.now + 1).length })}</p>
          <div className={t.gifts} aria-hidden="true">{samples(broughtBy(era.now + 1), 6).map((k) => <Thumb key={k} id={k} />)}</div>
          <ul className={t.quests}>
            {era.needs.map((q) => (
              <li key={q.text + (q.item ?? "")} data-done={q.have >= q.need || undefined}>
                <span className={t.goal}><b>{tr(q.text, q.with)}</b><span>{number(q.have)} / {number(q.need)}</span></span>
                <span className={t.bar2}><i style={{ width: `${Math.round((100 * q.have) / q.need)}%` }} /></span>
                {q.item && q.have < q.need && cityItem(q.item) && <button type="button" onClick={() => { showTab(q.item!); set({ panel: "inventory", item: null }); }}>{tr("Show me")}</button>}
              </li>
            ))}
          </ul>
          <div className={css.actions}>
            <button type="button" className={css.main} data-advance="" disabled={!!era.why} title={era.why ? tr(era.why) : undefined} onClick={() => send({ do: "advance" })}><Icon name="coin" size={16} /> {tr("Begin the age for {n} mon", { n: number(town.sandbox ? 0 : era.price) })}</button>
          </div>
          {era.why && <p className={css.aside}>{tr(era.why)}. {tr("{n} of {m} done", { n: done, m: era.needs.length })}.</p>}
        </>
      ) : <p>{tr("This is the last age that anybody has heard of. What comes now is up to you.")}</p>}
      {era.now > 0 && (
        <>
          <h3>{tr("Invented here")} ({era.finds.length} / {known.length})</h3>
          <ul className={e.finds}>
            {known.map((f) => {
              const has = era.finds.includes(f.id);
              return <li key={f.id} data-has={has || undefined}><b>{has ? tr(f.name) : "???"}</b><span>{has ? tr(f.about) : tr("Clever people will find it one day")}</span></li>;
            })}
          </ul>
        </>
      )}
    </section>
  );
}

/** Announces a new age. The town waits while it is open. */
export function Dawn({ age }: { age: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  const q = EPOCHS[age];
  const fresh = broughtBy(age);
  return (
    <dialog ref={ref} className={css.ask} aria-labelledby="dawn-title" onClose={() => useIsland.getState().set({ dawn: null })}>
      <div>
        <h2 id="dawn-title">{tr("A new age begins: {name}!", { name: q.name })}</h2>
        <div className={t.gifts} aria-hidden="true">{[...FACES[age], ...samples(fresh, 7)].map((k) => <Thumb key={k} id={k} />)}</div>
        <p>{tr(q.tale)}</p>
        <p><b>{tr(q.perk)}</b></p>
        {fresh.length > 0 && <p>{tr("{n} new things to build: {list} and more.", { n: fresh.length, list: samples(fresh, 7).map((k) => tr(fresh.find((i) => i.id === k)!.label)).join(", ") })}</p>}
        <button type="button" autoFocus onClick={() => ref.current!.close()}>{tr("Go on")}</button>
      </div>
    </dialog>
  );
}
