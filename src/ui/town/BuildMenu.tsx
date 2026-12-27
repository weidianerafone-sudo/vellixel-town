import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { create } from "zustand";
import { CITY_ITEMS, CITY_TABS, cityItem, RANKS, type CityItem, type CityTab } from "../../city/rules";
import { EPOCHS } from "../../city/eras";
import { number, tr } from "../../i18n";
import { useIsland } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Dragged, Thumb } from "../Inventory";
import { ClosePanel } from "../PanelHead";
import { Scroller } from "../Scroller";
import p from "../plans.module.css";
import t from "./town.module.css";

export const useTab = create<{ tab: CityTab }>(() => ({ tab: "Roads" }));
/** Opens the menu where a card is. */
export const showTab = (item: string) => useTab.setState({ tab: cityItem(item)?.tab ?? "Roads" });

const COLOUR: Record<string, string> = { "zone.home": t.homes, "zone.shop": t.shops, "zone.work": t.works, "zone.farm": t.farms };

function Card({ item, rank, money, chapter, era, sun }: { item: CityItem; rank: number; money: number; chapter: number; era: number; sun: boolean }) {
  const on = useIsland((s) => s.item === item.id);
  const from = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const { set, say } = useIsland.getState();
  const told = !item.chapter || item.chapter <= chapter;
  const early = !!item.era && item.era > era;
  const dark = !!item.sun && !sun;
  const locked = item.rank > rank || !told || early || dark;
  const why = dark ? tr("Needs all four pieces of the sun") : !told ? tr("Comes with chapter {n} of the main story", { n: item.chapter! }) : early ? tr("Comes with the age of {name}", { name: EPOCHS[item.era!].name }) : locked ? tr("Opens at {rank}", { rank: RANKS[item.rank].name }) : null;
  const carries = !locked;
  const move = (e: PointerEvent) => {
    if (!carries || !from.current || Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) < 7) return;
    // A finger that moves along a row of cards scrolls it. Only one that pulls a card off the row takes it along.
    if (e.pointerType === "touch" && Math.abs(e.clientX - from.current.x) > Math.abs(e.clientY - from.current.y) && e.currentTarget.closest('[data-across="true"]')) return;
    from.current = null;
    dragged.current = true;
    set({ item: item.id, carrying: true, erasing: false, selected: null });
  };
  return (
    <button
      type="button"
      className={`${css.card} ${t.card}`}
      data-item={item.id}
      data-locked={locked || undefined}
      aria-pressed={on}
      aria-disabled={locked || undefined}
      title={why ?? undefined}
      onPointerDown={(e) => {
        dragged.current = false;
        if (e.button) return;
        from.current = { x: e.clientX, y: e.clientY };
        if (carries) e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
      onClick={() => {
        if (dragged.current) dragged.current = false;
        else if (locked) say(`${tr(item.label)}: ${why}`);
        else {
          // The menu hides while something is in hand, and is back when that is done.
          set({ item: on ? null : item.id, erasing: false, selected: null });
        }
      }}
    >
      <span className={css.picture}><Thumb id={item.id} /></span>
      <span className={css.label}>{COLOUR[item.id] && <i className={`${t.swatch} ${COLOUR[item.id]}`} />}{tr(item.label)}</span>
      {locked ? <span className={t.locked}><Icon name="lock" size={16} />{dark ? tr("Cloud Kingdom") : early ? tr(EPOCHS[item.era!].name) : told ? tr(RANKS[item.rank].name) : tr("Chapter {n}", { n: item.chapter! })}</span> : <span className={`${t.price} ${item.price > money ? t.minus : ""}`}>{item.price ? tr(item.each ? "{n} a tile" : "{n} mon", { n: item.price }) : tr("Free")}</span>}
    </button>
  );
}

export default function BuildMenu({ rank, money, sandbox, chapter, era, sun }: { rank: number; money: number; sandbox: boolean; chapter: number; era: number; sun: boolean }) {
  const { tab } = useTab();
  const { set } = useIsland.getState();
  const carried = useIsland((s) => (s.carrying ? s.item : null));
  const held = useIsland((s) => !!s.item);
  const asked = useIsland((s) => s.item);
  const tabs = useRef<HTMLDivElement>(null);
  const open = (c: CityTab) => useTab.setState({ tab: c });
  useEffect(() => {
    tabs.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);
  // What the advice asks for may lie outside the row of cards.
  useEffect(() => {
    if (asked) document.querySelector(`#cards [data-item="${asked}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [asked, tab, held]);
  const arrow = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (CITY_TABS.indexOf(tab) + step + CITY_TABS.length) % CITY_TABS.length;
    open(CITY_TABS[i]);
    (tabs.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section data-menu="" data-away={held || undefined} className={`${css.panel} ${css.wide} ${t.menu}`} aria-label={tr("Build")}>
      <div className={css.shelf}>
        <div ref={tabs} className={css.tabs} role="tablist" aria-label={tr("Kinds of things")} onKeyDown={arrow}>
          {CITY_TABS.map((c) => (
            <button key={c} type="button" role="tab" id={`tab-${c}`} aria-selected={c === tab} aria-controls="cards" tabIndex={c === tab ? 0 : -1} onClick={() => open(c)}>{tr(c)}</button>
          ))}
        </div>
        <button type="button" className={p.open} onClick={() => set({ panel: "plans", item: null, erasing: false, selected: null })}><Icon name="plan" size={16} /> {tr("Templates")}</button>
        <ClosePanel />
      </div>
      <Scroller key={tab} className={`${css.cards} ${t.cards}`} id="cards" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {CITY_ITEMS.filter((i) => i.tab === tab).map((i) => <Card key={i.id} item={i} rank={sandbox ? 99 : rank} money={sandbox ? Infinity : money} chapter={sandbox ? 99 : chapter} era={sandbox ? 99 : era} sun={sandbox || sun} />)}
      </Scroller>
      {carried && <Dragged id={carried} />}
    </section>
  );
}

/** What the thing in hand costs and does. */
export function Price({ item }: { item: CityItem }) {
  const quote = useIsland((s) => s.quote);
  if (quote) {
    const { builds, warn, why, cost } = quote;
    if (why || warn) return <b className={t.minus}>{tr((why ?? warn)!)}</b>;
    return <b>{tr("{n} mon", { n: cost })}{builds ? `, ${tr("room for {n}", { n: builds })}` : ""}</b>;
  }
  return <b>{item.price ? tr(item.each ? "{n} a tile" : "{n} mon", { n: number(item.price) }) : tr("Free")}</b>;
}
