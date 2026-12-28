import { useEffect, useState } from "react";
import { countryOf, type Land } from "../../city/realm";
import { realmOf, type Realm } from "../../joy/goods";
import { defOf, type SpriteKey } from "../../art/registry";
import { SERVICES } from "../../city/rules";
import { BEST, GROUPS, restPrice, type Gain, type Upgrade } from "../../city/upgrades";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import s from "./services.module.css";
import WorldTabs, { worldOpen } from "./WorldTabs";
import { lookAtZone } from "./ZoneBar";

const look = (u: Upgrade) => {
  const { set, send } = useIsland.getState();
  set({ panel: null, selected: { id: u.id, label: "" } });
  requestAnimationFrame(() => send({ do: "look", at: u.at }));
};

/** Five stars, of which a plain building has one. */
export function Stars({ grade }: { grade: number }) {
  return (
    <span className={s.stars} role="img" aria-label={tr("Level {n} of {m}", { n: grade + 1, m: BEST + 1 })}>
      {Array.from({ length: BEST + 1 }, (_, i) => <i key={i} data-on={i <= grade || undefined}><Icon name="star" size={16} /></i>)}
    </span>
  );
}

/** What is now, and what the next step makes of it. */
export function Gains({ list }: { list: Gain[] }) {
  return (
    <ul className={s.gains}>
      {list.map((g) => (
        <li key={g.text}>
          <span>{tr(g.text)}</span>
          <b>{number(g.now)}{g.unit}</b>
          {g.next !== null && g.next !== g.now && <b className={s.next}><span aria-hidden="true">&gt;</span> {number(g.next)}{g.unit}</b>}
        </li>
      ))}
    </ul>
  );
}

export function UpgradeButton({ of: u, free, name, land }: { of: Upgrade; free?: boolean; name?: string; land?: Land }) {
  const { send } = useIsland.getState();
  if (u.price === null) return <span className={s.best}>{tr("As good as it gets")}</span>;
  return (
    <button type="button" className={s.up} data-upgrade={u.id} disabled={!!u.why} title={u.why ? tr(u.why) : undefined} aria-label={name ? `${tr("Upgrade")}: ${name}` : undefined} onClick={() => send({ do: "upgrade", id: u.id, land })}>
      <Icon name="upgrade" size={16} /> {tr("Upgrade")} <Icon name="coin" size={16} />{free ? tr("Free") : number(u.price)}
    </button>
  );
}

/** Everything of a list up to five stars in one go. Shows the price of the next step and of all steps. */
function MaxButton({ list, town, all }: { list: Upgrade[]; town: TownView; all?: boolean }) {
  const { send } = useIsland.getState();
  const open = list.filter((u) => u.price !== null);
  if (!open.length) return null;
  const rest = restPrice(open);
  const least = Math.min(...open.map((u) => u.price!));
  const short = !town.sandbox && town.money < rest;
  return (
    <button type="button" className={s.max} data-max={all ? "all" : list[0].key} disabled={!town.sandbox && town.money < least} title={tr(short ? "Your money is enough for a part of it. The cheapest steps come first." : "Every step up to five stars")} onClick={() => send({ do: "uplift", ids: open.map((u) => u.id) })}>
      <Icon name="upgrade" size={16} /> {tr(all ? "Everything here to the maximum" : "To the maximum")} <Icon name="coin" size={16} />{town.sandbox ? tr("Free") : least === rest ? number(rest) : `${number(least)} - ${number(rest)}`}
    </button>
  );
}

/** Every service of the town by what it is for, and what it takes to make it better. */
export default function Services({ town }: { town: TownView }) {
  const [group, setGroup] = useState<string | null>(null);
  const [opened, setOpened] = useState<SpriteKey | null>(null);
  const { set, send } = useIsland.getState();
  // The other towns are read from the save once the list is open.
  useEffect(() => send({ do: "survey" }), [send]);
  const [world, setWorld] = useState<Realm>(realmOf(town.place));
  const lands = town.region.filter((r) => r.town && realmOf(r.id) === world).map((r) => r.id);
  const [asked, setLand] = useState<Land>(town.place);
  const land = lands.includes(asked) ? asked : lands.includes(town.place) ? town.place : lands[0];
  const here = land === town.place;
  const listOf = (id: Land) => (id === town.place ? town.upgrades : (town.afar[id] ?? []));
  const all = land ? listOf(land) : [];
  const can = (r: Realm) => town.region.filter((q) => q.town && realmOf(q.id) === r).reduce((n, q) => n + listOf(q.id).filter((u) => u.price !== null && !u.why).length, 0);
  const go = () => send({ do: "travel", to: land });
  const groups = GROUPS.map((g) => ({ ...g, list: all.filter((u) => g.needs.includes(SERVICES[u.key]!.need)) })).filter((g) => g.list.length);
  const list = groups.find((g) => g.name === group)?.list ?? all;
  const byKind = new Map<SpriteKey, Upgrade[]>();
  for (const u of list) byKind.set(u.key, [...(byKind.get(u.key) ?? []), u]);
  const kinds = [...byKind].sort(([a], [b]) => SERVICES[a]!.rank - SERVICES[b]!.rank);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Services")} data-services="">
      <PanelHead title={tr("Services of the town")} />
      <p className={css.aside}>{tr("Each step gives a building more space and a wider reach, and makes it prettier.")}</p>
      <WorldTabs value={world} here={town.place} open={(r) => worldOpen(town, r)} badge={can} pick={(r) => { setWorld(r); setGroup(null); setOpened(null); }} />
      {lands.length > 1 && (
        <div className={s.groups} role="group" aria-label={tr("Towns")}>
          {lands.map((id) => <button key={id} type="button" data-town={id} aria-pressed={id === land} onClick={() => { setLand(id); setGroup(null); setOpened(null); }}>{tr(countryOf(id).name)}</button>)}
        </div>
      )}
      {!land ? (
        <>
          <p>{tr("You have no town in this world yet.")}</p>
          <div className={css.actions}><button type="button" className={css.main} onClick={() => set({ panel: "worlds" })}><Icon name="globe" size={16} /> {tr("Change worlds")}</button></div>
        </>
      ) : !all.length ? (
        <>
          <p>{tr("There are no services yet. Build a well, a clinic or a school first.")}</p>
          <div className={css.actions}>{here ? <button type="button" className={css.main} onClick={() => set({ panel: "inventory" })}>{tr("Build")}</button> : <button type="button" className={css.main} onClick={go}>{tr("Go there")}</button>}</div>
        </>
      ) : !here && <p className={s.afar}><span>{tr("These stand in another town. You can upgrade them from here.")}</span><button type="button" data-visit="" onClick={go}>{tr("Go there")}</button></p>}
      {groups.length > 1 && (
        <div className={s.groups} role="group" aria-label={tr("Kinds of services")}>
          <button type="button" aria-pressed={group === null} onClick={() => setGroup(null)}>{tr("Everything")}</button>
          {groups.map((g) => <button key={g.name} type="button" aria-pressed={group === g.name} onClick={() => setGroup(g.name)}>{tr(g.name)}</button>)}
        </div>
      )}
      {here && <div className={s.every}><MaxButton list={list} town={town} all /></div>}
      <ul className={s.list}>
        {kinds.map(([key, units]) => {
          // The least grown one stands for its kind.
          const [first] = units;
          const name = tr(defOf(key).label);
          return (
            <li key={`${land}-${key}`} data-kind={key}>
              <span className={s.face}><Thumb id={key} /></span>
              <div className={s.head}>
                <h3>{units.length === 1 && first.given ? first.given : name}{units.length > 1 && <small> x{units.length}</small>}</h3>
                <Stars grade={first.grade} />
              </div>
              <Gains list={first.gains} />
              <div className={s.foot}>
                {units.length > 1 && <button type="button" aria-expanded={opened === key} onClick={() => setOpened(opened === key ? null : key)}>{tr(opened === key ? "Show less" : "Show each one")}</button>}
                {here && SERVICES[key]!.range > 0 && <button type="button" className={s.show} data-see="" onClick={() => lookAtZone(first.id)}><Icon name="zone" size={16} /> {tr("See zone")}</button>}
                {here && <button type="button" onClick={() => look(first)}>{tr("Look")}</button>}
                <UpgradeButton of={first} free={town.sandbox} land={land} name={name} />
                {here && first.price !== null && <MaxButton list={units} town={town} />}
              </div>
              {opened === key && units.length > 1 && (
                <ol className={s.each}>
                  {units.map((u, i) => (
                    <li key={u.id}>
                      <span>{u.given ?? `${name} ${i + 1}`}</span>
                      <Stars grade={u.grade} />
                      {here && SERVICES[key]!.range > 0 && <button type="button" onClick={() => lookAtZone(u.id)}>{tr("See zone")}</button>}
                      {here && <button type="button" onClick={() => look(u)}>{tr("Look")}</button>}
                      <UpgradeButton of={u} free={town.sandbox} land={land} name={u.given ?? `${name} ${i + 1}`} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
