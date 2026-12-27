import { useEffect } from "react";
import { defOf } from "../../art/registry";
import { tintOf } from "../../city/zones";
import { number, tr } from "../../i18n";
import { useIsland } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { UpgradeButton } from "./Services";
import s from "./services.module.css";
import t from "./town.module.css";

/** Shows on the island which ground a building looks after, now and at every other level. */
export function lookAtZone(id: number, grade: number | null = null) {
  useIsland.getState().set({ panel: null, item: null, layer: null, erasing: false, selected: { id, label: "" }, zoning: { grade } });
}

export default function ZoneBar() {
  const { selected, zoning, town, look, set } = useIsland();
  const v = selected && look?.(selected.id);
  const z = v?.zone;
  const reaches = z && zoning ? z.sizes[Math.min(zoning.grade ?? z.grade, z.sizes.length - 1)].reach : 0;
  const at = z?.peers.find((p) => p.id === selected!.id)?.at;
  useEffect(() => {
    if (!reaches) return;
    // The whole zone should be in view beside the card, so a large one is looked at from further away.
    const q = useIsland.getState();
    const room = innerWidth < 1100 ? innerWidth : innerWidth - 560;
    const fits = room / (reaches * 45);
    if (q.zoom > fits) q.set({ zoom: Math.max(q.widest, fits) });
    if (at !== undefined) q.send({ do: "look", at });
  }, [reaches, at]);
  if (!selected || !zoning || !z) return null;
  const { sizes, peers } = z;
  const seen = Math.min(zoning.grade ?? z.grade, sizes.length - 1);
  const now = sizes[Math.min(z.grade, sizes.length - 1)];
  const { reach, homes } = sizes[seen];
  const more = homes - now.homes;
  const here = peers.findIndex((p) => p.id === selected.id);
  const go = (by: number) => {
    const p = peers[(here + by + peers.length) % peers.length];
    lookAtZone(p.id, zoning.grade);
  };
  const colour = `rgb(${tintOf(z.key).join(" ")})`;
  return (
    <section className={`${css.panel} ${t.lot} ${s.zone}`} aria-label={tr("Zone")} data-zone="" style={{ ["--tint" as string]: colour }}>
      <div className={css.top}>
        <h2>{tr("Zone: {name}", { name: v.given ?? tr(defOf(z.key).label) })}</h2>
        <button type="button" className={css.shut} aria-label={tr("Close")} onClick={() => set({ selected: null })}><Icon name="close" size={16} /></button>
      </div>
      {sizes.length > 1 && (
        <div className={s.levels} role="group" aria-label={tr("See the zone at each level")}>
          {sizes.map((q, g) => (
            <button key={g} type="button" data-level={g + 1} aria-pressed={g === seen} aria-label={tr("Star {n}: {m} tiles", { n: g + 1, m: q.reach })} data-now={g === z.grade || undefined} onClick={() => set({ zoning: { grade: g } })}>
              <span><Icon name="star" size={16} />{g + 1}</span>
              <small>{tr("{n} tiles", { n: q.reach })}</small>
            </button>
          ))}
        </div>
      )}
      <p role="status">
        {tr("{n} tiles to every side, with {m} homes inside.", { n: reach, m: number(homes) })}
        {seen > z.grade && ` ${tr("That is {n} homes more than now.", { n: number(more) })}`}
        {seen < z.grade && ` ${tr("It has already grown past this level.")}`}
      </p>
      {z.left !== null && z.homes > 0 && <p className={css.aside}>{z.left ? tr("{n} of {m} homes in town have no service of this kind yet.", { n: number(z.left), m: number(z.homes) }) : tr("Every home in town has a service of this kind.")}</p>}
      <ul className={s.keys}>
        <li><i data-as="own" />{tr("Zone now")}</li>
        {seen > z.grade && <li><i data-as="ahead" />{tr("Gained by upgrading")}</li>}
        {peers.length > 1 && <li><i data-as="peer" />{tr("Others of this kind")}</li>}
      </ul>
      <div className={css.actions}>
        {peers.length > 1 && here >= 0 && (
          <span className={s.turn}>
            <button type="button" aria-label={tr("Previous one")} onClick={() => go(-1)}>&lt;</button>
            {tr("{n} of {m}", { n: here + 1, m: peers.length })}
            <button type="button" aria-label={tr("Next one")} onClick={() => go(1)}>&gt;</button>
          </span>
        )}
        <button type="button" onClick={() => set({ zoning: null })}>{tr("Building")}</button>
        {v.upgrade && <UpgradeButton of={v.upgrade} free={town?.sandbox} />}
      </div>
    </section>
  );
}
