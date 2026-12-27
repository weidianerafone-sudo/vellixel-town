import { isDock } from "../../world/pier";
import { useEffect, useState } from "react";
import { defOf } from "../../art/registry";
import { ORE } from "../../city/realm";
import { cityItem, CLASSES, classOf, SERVICES, ZONE_NAME } from "../../city/rules";
import { reachOf, upkeepAt } from "../../city/upgrades";
import { number, tr } from "../../i18n";
import { useIsland } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Gains, Stars, UpgradeButton } from "./Services";
import u from "./services.module.css";
import t from "./town.module.css";

/** Tells about the building that was clicked: who is in it, what it misses, and what can be done with it. */
export default function LotCard() {
  const selected = useIsland((s) => s.selected);
  // The town changes all the time, so the card reads it again with every new view.
  const town = useIsland((s) => s.town);
  const [naming, setNaming] = useState<string | null>(null);
  const { look, set, send } = useIsland.getState();
  const id = selected?.id;
  useEffect(() => setNaming(null), [id]);
  const v = selected && look?.(selected.id);
  if (!selected || !v) return null;
  const { check, service, key, look: later, given, duty } = v;
  const s = SERVICES[key];
  const grown = v.upgrade;
  const about = cityItem(key)?.about;
  // Lamps, people and what has no name of its own keep the first one.
  const own = later && !key.startsWith("craft.") && /^(ages\.\d\.(?!lamp)|cloud|kingdom)/.test(later) ? later : null;
  const kind = tr(own ? defOf(own).label : (check?.name ?? defOf(key).label));
  const building = /^(building|craft)\./.test(key) || !!check;
  return (
    <section className={`${css.panel} ${t.lot}`} aria-label={tr("Building")}>
      <div className={css.top}>
        <h2>{given ?? kind}</h2>
        <button type="button" className={css.shut} aria-label={tr("Let go")} onClick={() => set({ selected: null })}><Icon name="close" size={16} /></button>
      </div>
      {given && <p className={css.aside}>{kind}</p>}
      {naming !== null && (
        <form className={css.rename} onSubmit={(e) => {
          e.preventDefault();
          send({ do: "name", id: selected.id, name: naming });
          setNaming(null);
        }}>
          <input autoFocus aria-label={tr("Name of the building")} maxLength={24} value={naming} onChange={(e) => setNaming(e.target.value)} />
          <button type="submit" className={css.main}>{tr("Save")}</button>
        </form>
      )}
      {check && (
        <>
          <p>
            {tr(ZONE_NAME[check.lot.zone])}, {tr("level {n} of {m}", { n: check.lot.tier, m: check.levels })}. {check.lot.zone === 1 ? tr("{n} of {m} residents", { n: check.lot.pop, m: check.cap }) : tr("{n} of {m} workers", { n: check.lot.pop, m: check.cap })}{check.lot.zone === 1 && `, ${tr("happiness {n}", { n: check.lot.happy })}`}
          </p>
          {check.lot.zone === 1 && <p className={css.aside}>{tr("Class")}: {tr(CLASSES[classOf(check.lot.tier)])}</p>}
          <ul className={t.has}>
            {check.has.map((h) => <li key={h.need} data-ok={h.ok}><Icon name={h.ok ? "yes" : "no"} size={16} />{tr(h.need)}<span className={css.hidden}>: {h.ok ? tr("yes") : tr("missing")}</span></li>)}
          </ul>
          {check.lot.burn > 0 && <p className={css.problem}>{tr("It is on fire!")}</p>}
          {check.waits ? <p className={css.aside}>{tr(check.waits.text, check.waits.with)}</p> : check.lot.tier < check.levels && <p className={css.aside}>{tr("Ready to grow when there is room beside it")}</p>}
        </>
      )}
      {duty.map((d) => <p key={d.text} className={d.bad ? css.problem : undefined} data-duty="">{tr(d.text, d.with)}</p>)}
      {s && (
        <p className={css.aside}>
          {about && `${tr(about)}. `}{s.range > 0 && `${tr("Reaches {n} tiles", { n: v.zone?.sizes[Math.min(grown?.grade ?? 0, v.zone.sizes.length - 1)].reach ?? reachOf(key, grown?.grade ?? 0) })}. `}{tr("Costs {n} mon a month", { n: number(upkeepAt(key, grown?.grade ?? 0) / (service?.shut ? 4 : 1)) })}{service?.shut && `. ${tr("It is shut now")}`}.
          {service?.mana !== undefined && ` ${tr(service.mana ? "It gets the mana it needs." : "It has no mana. Join it to a gate or mana works with conduits.")}`}
        </p>
      )}
      {grown && (
        <div className={u.card}>
          <Stars grade={grown.grade} />
          <Gains list={grown.gains} />
          <UpgradeButton of={grown} free={town?.sandbox} />
        </div>
      )}
      {v.zone && <button type="button" className={`${css.main} ${u.show}`} data-see="" onClick={() => set({ zoning: { grade: null } })}><Icon name="zone" size={16} /> {tr("See zone")}</button>}
      {ORE[key] && <p className={css.aside}>{tr("Took {n} magic steel", { n: ORE[key]! })}</p>}
      <div className={css.actions}>
        {key === "building.moongate" && <button type="button" className={css.main} data-enter="" onClick={() => set({ panel: "gate", selected: null })}><Icon name="gate" size={16} /> {tr("Enter the gate")}</button>}
        {key === "building.rocket" && <button type="button" className={css.main} data-enter="" onClick={() => set({ panel: "heaven", selected: null })}><Icon name="rocket" size={16} /> {tr("Board the rocket")}</button>}
        {isDock(key) && <button type="button" className={css.main} data-enter="" onClick={() => set({ panel: "abyss", selected: null })}><Icon name="sub" size={16} /> {tr("Board the submarine")}</button>}
        {/^craft\.\d\.(?!inn)/.test(key) && <button type="button" className={css.main} data-goods-open="" onClick={() => set({ panel: "market", selected: null })}><Icon name="ship" size={16} /> {tr("Goods and trade")}</button>}
        {v.move !== null && <button type="button" data-move="" onClick={() => send({ do: "carry", id: selected.id })}><Icon name="box" size={16} /> {tr("Move")}{!town?.sandbox && v.move > 0 && ` (${tr("{n} mon", { n: number(v.move) })})`}</button>}
        {service && <button type="button" onClick={() => send({ do: "shut", id: selected.id })}>{service.shut ? tr("Open again") : tr("Shut")}</button>}
        {check && <button type="button" aria-pressed={!!check.lot.keep} onClick={() => send({ do: "keep", id: selected.id })}><Icon name="lock" size={16} /> {tr("Keep as it is")}</button>}
        {building && defOf(key).variants > 1 && key !== "building.castle" && <button type="button" data-redesign="" onClick={() => send({ do: "redesign", id: selected.id })}><Icon name="turn" size={16} /> {tr("Other design")}</button>}
        {building && <button type="button" onClick={() => setNaming(naming === null ? (given ?? "") : null)}>{tr("Give a name")}</button>}
        {!(key === "building.moongate" && town?.place === "moon") && !(key === "building.rocket" && town?.place === "sky") && !(isDock(key) && town?.place === "deep") && <button type="button" className={css.danger} onClick={() => send({ do: "remove" })}><Icon name="bin" size={16} /> {tr("Remove")}</button>}
      </div>
    </section>
  );
}
