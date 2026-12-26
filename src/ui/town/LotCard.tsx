import { cityItem, SERVICES, ZONE_NAME } from "../../city/rules";
import { defOf } from "../../art/registry";
import { number, tr } from "../../i18n";
import { useIsland } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import t from "./town.module.css";

/** Tells about the building that was clicked: who is in it, what it misses, and how to take it away. */
export default function LotCard() {
  const selected = useIsland((s) => s.selected);
  // The town changes all the time, so the card reads it again with every new view.
  useIsland((s) => s.town);
  const { look, set, send } = useIsland.getState();
  const v = selected && look?.(selected.id);
  if (!selected || !v) return null;
  const { check, service, key } = v;
  const s = SERVICES[key];
  const about = cityItem(key)?.about;
  return (
    <section className={`${css.panel} ${t.lot}`} aria-label={tr("Building")}>
      <div className={css.top}>
        <h2>{tr(check?.name ?? defOf(key).label)}</h2>
        <button type="button" className={css.shut} aria-label={tr("Let go")} onClick={() => set({ selected: null })}><Icon name="close" size={16} /></button>
      </div>
      {check && (
        <>
          <p>
            {tr(ZONE_NAME[check.lot.zone])}, {tr("level {n} of 3", { n: check.lot.tier })}. {check.lot.zone === 1 ? tr("{n} of {m} residents", { n: check.lot.pop, m: check.cap }) : tr("{n} of {m} workers", { n: check.lot.pop, m: check.cap })}{check.lot.zone === 1 && `, ${tr("happiness {n}", { n: check.lot.happy })}`}
          </p>
          <ul className={t.has}>
            {check.has.map((h) => <li key={h.need} data-ok={h.ok}><Icon name={h.ok ? "yes" : "no"} size={16} />{tr(h.need)}<span className={css.hidden}>: {h.ok ? tr("yes") : tr("missing")}</span></li>)}
          </ul>
          {check.lot.burn > 0 && <p className={css.problem}>{tr("It is on fire!")}</p>}
          {check.waits ? <p className={css.aside}>{tr(check.waits.text, check.waits.with)}</p> : check.lot.tier < 3 && <p className={css.aside}>{tr("Ready to grow when there is room beside it")}</p>}
        </>
      )}
      {s && (
        <p>
          {about && `${tr(about)}. `}{s.range > 0 && `${tr("Reaches {n} tiles", { n: s.range })}. `}{tr("Costs {n} mon a month", { n: number(service?.shut ? s.upkeep / 4 : s.upkeep) })}{service?.shut && `. ${tr("It is shut now")}`}.
        </p>
      )}
      <div className={css.actions}>
        {service && <button type="button" onClick={() => send({ do: "shut", id: selected.id })}>{service.shut ? tr("Open again") : tr("Shut")}</button>}
        <button type="button" className={css.danger} onClick={() => send({ do: "remove" })}><Icon name="bin" size={16} /> {tr("Remove")}</button>
      </div>
    </section>
  );
}
