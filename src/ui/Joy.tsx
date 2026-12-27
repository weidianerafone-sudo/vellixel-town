import { useEffect, useState } from "react";
import { number, tr } from "../i18n";
import { MONTHS } from "./town/TopBar";
import { goodOf, GOODS, MOUNT_STATS, MOUNTS, mountRealm, REALM_IDS, REALM_NAME, RIDERS, SOURCES, type Good, type Realm, type Source } from "../joy/goods";
import { REVELS, revelOf, revelsOf } from "../joy/revels";
import { useIsland, type TownView } from "../state/store";
import type { JoyView } from "../engine/fair";
import { Almanac, Stars, Tasks } from "./Feast";
import GoodIcon from "./GoodIcon";
import css from "./hud.module.css";
import Icon from "./Icon";
import { Thumb } from "./Inventory";
import h from "./joy.module.css";
import PanelHead from "./PanelHead";
import type { Land } from "../city/realm";
import WorldTabs, { worldOpen } from "./town/WorldTabs";

const LANDS: Record<Realm, Land> = { 1: "home", 2: "moon", 3: "sky", 4: "deep" };

type Page = "goods" | "revels" | "mounts" | "medals";
const PAGES: { id: Page; name: string }[] = [{ id: "goods", name: "Collection" }, { id: "revels", name: "Festivals" }, { id: "mounts", name: "Mounts" }, { id: "medals", name: "Medals" }];
let lastPage: Page = "goods";

const BOOST = { mood: "Mood +{n}", guests: "Guests +{n}%", luck: "Luck in finding things +{n}" } as const;

function Detail({ good, joy, town }: { good: Good; joy: JoyView; town: boolean }) {
  const { send } = useIsland.getState();
  const n = joy.goods[good.id] ?? 0;
  const here = good.realm === null || good.realm === joy.realm;
  const source = SOURCES.find((s) => s.id === good.source)!;
  const ready = !!good.recipe && good.recipe.every(([q, k]) => (joy.goods[q] ?? 0) >= k);
  return (
    <div className={h.detail} data-good={good.id}>
      <GoodIcon good={good} size={48} />
      <div>
        <p><b>{tr(good.name)}</b> × {n}</p>
        <p><small>{tr("From: {source}", { source: tr(source.name) })}. {good.realm === null ? tr("Works in every world") : tr("Only works in: {place}", { place: tr(REALM_NAME[good.realm]) })}.</small></p>
        {good.boost && <p>{tr(BOOST[good.boost.kind], { n: good.boost.power })}, {tr("{n} days", { n: good.boost.days })}</p>}
        {good.recipe && <div className={h.recipe}>{good.recipe.map(([q, k]) => <span key={q} data-short={(joy.goods[q] ?? 0) < k || undefined}><GoodIcon good={goodOf(q)!} size={24} />{tr(goodOf(q)!.name)} {Math.min(k, joy.goods[q] ?? 0)}/{k}</span>)}</div>}
        <div className={css.actions}>
          {good.recipe && <button type="button" data-cook="" className={css.main} disabled={!ready || !here || !joy.sources.dining} onClick={() => send({ do: "cook", good: good.id })}>{tr("Cook")}</button>}
          {good.boost && <button type="button" data-serve="" disabled={!n || !here} onClick={() => send({ do: "serve", good: good.id })}>{tr(good.recipe ? "Serve" : "Use")}</button>}
          {town && <button type="button" data-sell="" disabled={!n} onClick={() => send({ do: "sell", good: good.id, n: 1 })}>{tr("Sell for {n} mon", { n: good.value })}</button>}
          {town && n > 4 && <button type="button" onClick={() => send({ do: "sell", good: good.id, n: n - 1 })}>{tr("Sell all but one")}</button>}
        </div>
        {good.recipe && !joy.sources.dining && <p className={css.problem}>{tr("Build a restaurant first")}</p>}
      </div>
    </div>
  );
}

function Goods({ joy, town }: { joy: JoyView; town: boolean }) {
  const [source, setSource] = useState<Source | null>(null);
  const [scope, setScope] = useState<"all" | "every" | Realm>("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = GOODS.filter((g) => (!source || g.source === source) && (scope === "all" || (scope === "every" ? g.realm === null : g.realm === scope)));
  const picked = open ? goodOf(open) : undefined;
  const from = SOURCES.find((s) => s.id === source);
  return (
    <>
      <div className={h.stats}>
        <span><b>{joy.found.length}</b> / {GOODS.length} {tr("kinds found")}</span>
        {joy.mood > 0 && <span>{tr("Mood +{n}", { n: Math.round(joy.mood) })}</span>}
        {joy.guests > 0 && <span>{tr("Guests +{n}%", { n: Math.round(joy.guests) })}</span>}
        {joy.boosts.map((b) => <span key={b.good}><b>{tr(goodOf(b.good)!.name)}</b> {tr("{n} days", { n: b.days })}</span>)}
      </div>
      <div className={h.kinds} role="group" aria-label={tr("Source")}>
        <button type="button" aria-pressed={!source} onClick={() => setSource(null)}>{tr("All")}</button>
        {SOURCES.map((s) => <button key={s.id} type="button" data-source={s.id} aria-pressed={source === s.id} onClick={() => setSource(source === s.id ? null : s.id)}>{tr(s.name)}</button>)}
      </div>
      <div className={h.kinds} role="group" aria-label={tr("Where it works")}>
        {([["all", "All worlds"], ["every", "Works everywhere"], ...REALM_IDS.map((r) => [r, REALM_NAME[r]] as const)] as const).map(([id, name]) => <button key={id} type="button" data-scope={id} aria-pressed={scope === id} onClick={() => setScope(id)}>{tr(name)}</button>)}
      </div>
      {from && <p className={css.aside}>{tr(from.about)}{!["festival", "foe"].includes(from.id) ? `. ${joy.sources[from.id] ? tr("{n} buildings on this island", { n: joy.sources[from.id] }) : tr("None on this island yet")}.` : "."}</p>}
      {picked && <Detail good={picked} joy={joy} town={town} />}
      <ul className={h.goods}>
        {list.map((g) => {
          const n = joy.goods[g.id] ?? 0;
          return (
            <li key={g.id}>
              <button type="button" data-goods={g.id} data-none={!joy.found.includes(g.id) || undefined} aria-pressed={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>
                {g.realm && <i className={h.realm} data-realm={g.realm} />}
                {n > 0 && <b className={h.count}>{n}</b>}
                <GoodIcon good={g} />
                <span>{tr(g.name)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Revels({ joy, town }: { joy: JoyView; town: boolean }) {
  const { send, set } = useIsland.getState();
  const [world, pick] = useState<Realm>(joy.realm);
  const [picked, choose] = useState<string | null>(null);
  const land: Land = LANDS[joy.realm];
  const show = (id: string) => {
    choose(id);
    requestAnimationFrame(() => document.querySelector(`[data-revel="${id}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  const view = useIsland((s) => s.town);
  return (
    <>
      <WorldTabs value={world} here={land} pick={pick} open={view ? (r) => worldOpen(view, r) : undefined} />
      <Almanac joy={joy} realm={world} picked={picked} pick={show} />
      <p className={css.aside}>{tr("People tell you their three wishes a month before a festival. Each one that comes true brings more guests in costume and a star.")} {tr("Tap a gift on the road to keep it.")}{joy.revel && joy.square < 0 && <> <b>{tr("The festival needs a road with buildings beside it.")}</b></>}</p>
      <ul className={h.revels}>
        {world !== joy.realm && revelsOf(world).map((r) => (
          <li key={r.id} data-revel={r.id} data-picked={picked === r.id || undefined}>
            <span className={h.face} aria-hidden="true"><Thumb id={`festival.${r.realm}.${r.stalls[0]}`} /></span>
            <span><b>{tr(r.name)}</b><small>{tr(r.about)}</small><small>{tr("Begins in {month}", { month: MONTHS[r.month] })}. {tr("Mood +{n}", { n: r.mood })}, {tr("Guests +{n}%", { n: r.guests })}</small></span>
            <button type="button" onClick={() => set({ panel: "worlds" })}>{tr("Change worlds")}</button>
          </li>
        ))}
        {world === joy.realm && joy.next.map(({ id, days }) => {
          const r = revelOf(id)!;
          const on = joy.revel?.id === id;
          return (
            <li key={id} data-revel={id} data-on={on || undefined} data-picked={picked === id || undefined}>
              <span className={h.face} aria-hidden="true"><Thumb id={`festival.${r.realm}.${r.stalls[0]}`} /></span>
              <span><b>{tr(r.name)}</b>{(joy.plan?.id === id || !!joy.stars[id]) && <Stars n={joy.plan?.id === id ? joy.plan.stars : joy.stars[id]} />}<small>{tr(r.about)}</small><small>{on ? tr("Now, for {n} more days", { n: joy.revel!.left }) : tr("In {n} days", { n: days })}. {tr("Begins in {month}", { month: MONTHS[r.month] })}. {tr("Mood +{n}", { n: r.mood })}, {tr("Guests +{n}%", { n: r.guests })}</small></span>
              {on && joy.square >= 0 ? <button type="button" data-show="" onClick={() => { send({ do: "find", at: joy.square }); set({ panel: null }); }}>{tr("Show me")}</button> : <button type="button" disabled={!!joy.revel} onClick={() => send({ do: "revel", id })}>{town && joy.fee ? tr("Hold now, {n} mon", { n: number(joy.fee) }) : tr("Hold now")}</button>}
              {joy.plan?.id === id && <Tasks joy={joy} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Mounts({ joy }: { joy: JoyView }) {
  const { send } = useIsland.getState();
  return (
    <>
      <p className={css.aside}>{tr(joy.stable ? "Pick an animal for each of them. They ride through the streets, and their speed and charm help the island." : "Build a barn or a riding stable first. Then animals can be given to the courier, a guest of honour, and you.")}</p>
      <ul className={h.riders}>
        {RIDERS.map(({ id, name, about }) => {
          const now = joy.mounts[id];
          return (
            <li key={id} data-rider={id}>
              <span className={h.face} aria-hidden="true">{now ? <Thumb key={now} id={now} /> : <Icon name="walk" />}</span>
              <span><b>{tr(name)}</b><small>{tr(about)}</small>{now && <small>{tr("Speed {n}, charm {m}", { n: MOUNT_STATS[now][0], m: MOUNT_STATS[now][1] })}</small>}</span>
              {now ? <button type="button" onClick={() => send({ do: "mount", rider: id, key: null })}>{tr("Dismount")}</button> : <span />}
              <span className={h.steeds}>
                {MOUNTS.filter((k) => mountRealm(k) === null || mountRealm(k) === joy.realm).map((k) => (
                  <button key={k} type="button" data-mount={k} aria-pressed={now === k} disabled={!joy.stable} title={tr("Speed {n}, charm {m}", { n: MOUNT_STATS[k][0], m: MOUNT_STATS[k][1] })} aria-label={tr("Speed {n}, charm {m}", { n: MOUNT_STATS[k][0], m: MOUNT_STATS[k][1] })} onClick={() => send({ do: "mount", rider: id, key: k })}><Thumb id={k} /></button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Medals({ joy }: { joy: JoyView }) {
  return (
    <ul className={h.medals}>
      {joy.medals.map((m) => (
        <li key={m.id} data-medal={m.id} data-done={m.done || undefined}>
          <span className={h.disc}><GoodIcon good={goodOf(m.done ? "pin" : "token")!} /></span>
          <span><b>{tr(m.name)}</b><small>{tr(m.about)}</small></span>
          <b>{m.done ? tr("Done") : `${m.have} / ${m.need}`}</b>
        </li>
      ))}
    </ul>
  );
}

/** Collection, festivals, mounts and medals of the player. */
export default function Joy({ town }: { town: TownView | null }) {
  const joy = useIsland((s) => s.joy);
  // While a festival is near, its page comes first.
  const [page, setPage] = useState<Page>(() => (useIsland.getState().joy?.plan ? "revels" : lastPage));
  const { set, send } = useIsland.getState();
  useEffect(() => {
    useIsland.getState().send({ do: "seen" });
  }, []);
  if (!joy) return null;
  const go = (p: Page) => {
    lastPage = p;
    setPage(p);
  };
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Festivals and collection")} data-joy={page}>
      <PanelHead title={tr("Festivals and collection")} />
      {joy.hunt ? (
        <div className={h.beast}><span><b>{tr("The yearly beast is here!")}</b> {tr("{n} days left", { n: joy.hunt.days })}</span><button type="button" className={css.main} data-open-hunt="" onClick={() => set({ panel: "hunt" })}>{tr("Face it")}</button></div>
      ) : !town && page === "medals" ? (
        <div className={h.beast}><span>{tr("Beasts come every autumn from the second year on.")}</span><button type="button" data-wake="" onClick={() => { send({ do: "wake" }); set({ panel: "hunt" }); }}>{tr("Call one now")}</button></div>
      ) : null}
      <div className={h.kinds} role="tablist">
        {PAGES.map((p) => <button key={p.id} type="button" role="tab" data-page={p.id} aria-selected={page === p.id} aria-pressed={page === p.id} onClick={() => go(p.id)}>{tr(p.name)}</button>)}
      </div>
      {page === "goods" && <Goods joy={joy} town={!!town} />}
      {page === "revels" && <Revels joy={joy} town={!!town} />}
      {page === "mounts" && <Mounts joy={joy} />}
      {page === "medals" && <Medals joy={joy} />}
    </section>
  );
}
