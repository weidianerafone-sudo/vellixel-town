import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CATEGORIES, ITEMS, itemOf, nameOf, REALMS, shelf, shortName, type Category, type Item, type Realm } from "../art/catalog";
import { tr } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import { ClosePanel } from "./PanelHead";
import { Finder, FinderButton, FOUND, inGroup, matches, useFinder } from "./Finder";
import { Scroller } from "./Scroller";
import p from "./plans.module.css";
import Icon from "./Icon";
import { later, picture } from "./thumb";

export const BOX = 72;

/** Picture of a thing. `plain` never doubles small ones. */
export function Thumb({ id, plain = false }: { id: string; plain?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      later(() => {
        const el = ref.current;
        if (!el) return;
        const img = picture(id, BOX);
        [el.width, el.height] = [img.width, img.height];
        const scale = plain ? 1 : Math.max(1, Math.min(2, Math.floor(BOX / Math.max(img.width, img.height))));
        el.style.width = `${img.width * scale}px`;
        el.style.height = `${img.height * scale}px`;
        el.getContext("2d")!.putImageData(img, 0, 0);
      }),
    [id, plain],
  );
  return <canvas ref={ref} width={1} height={1} aria-hidden="true" />;
}

/** Follows the pointer while a card is dragged, until the island shows the real thing. */
export function Dragged({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const el = ref.current!;
      const overIsland = document.elementFromPoint(e.clientX, e.clientY)?.hasAttribute("data-island");
      el.style.visibility = overIsland ? "hidden" : "visible";
      el.style.transform = `translate(${Math.round(e.clientX - BOX / 2)}px, ${Math.round(e.clientY - BOX / 2)}px)`;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={ref} className={css.dragged} style={{ visibility: "hidden" }}>
      <Thumb id={id} />
    </div>
  );
}

function Card({ item }: { item: Item }) {
  const on = useIsland((s) => s.item === item.id);
  const from = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const { set } = useIsland.getState();
  const move = (e: PointerEvent) => {
    if (!from.current || Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) < 7) return;
    // A finger that moves along a row of cards scrolls it. Only one that pulls a card off the row takes it along.
    if (e.pointerType === "touch" && Math.abs(e.clientX - from.current.x) > Math.abs(e.clientY - from.current.y) && e.currentTarget.closest('[data-across="true"]')) return;
    from.current = null;
    dragged.current = true;
    set({ item: item.id, carrying: true, erasing: false, selected: null });
  };
  return (
    <button
      data-item={item.id}
      type="button"
      className={css.card}
      title={tr(item.label)}
      aria-pressed={on}
      onPointerDown={(e) => {
        dragged.current = false;
        if (e.button) return;
        from.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
      onClick={() => {
        if (dragged.current) dragged.current = false;
        else set({ item: on ? null : item.id, erasing: false, selected: null });
      }}
    >
      <span className={css.picture}>
        <Thumb id={item.id} />
      </span>
      <span className={css.label}>{tr(shortName(item.id, item.label))}</span>
    </button>
  );
}

let lastTab: Category = "Paths";
/** The part that was open last. Until the player picks one, it is that of the world on screen. */
let lastRealm: Realm | null = null;
let lastLand = "";

export default function Inventory() {
  const [tab, setTab] = useState<Category>(lastTab);
  const land = useIsland((s) => s.realm);
  if (land !== lastLand) [lastLand, lastRealm] = [land, null];
  const [, redraw] = useState(0);
  const realm: Realm = lastRealm ?? (land === "deep" ? "Abyss" : land === "sky" ? "Cloud" : land === "moon" ? "Magic" : "Japanese");
  const pick = (r: Realm) => {
    lastRealm = r;
    redraw((n) => n + 1);
  };
  const { text, scope, group } = useFinder();
  const fits = (i: Item) => scope === "all" || (scope === "every") === (i.realm === null);
  // With a filter on, only the kinds that still hold something are left.
  const kinds = CATEGORIES.filter((c) => inGroup(group, c) && (scope === "all" || shelf(realm, c).some(fits)));
  const shown = kinds.includes(tab) ? tab : (kinds[0] ?? tab);
  const wish = text.trim();
  const found = wish ? ITEMS.filter((i) => !("old" in i) && (i.realm === null || i.realm === realm) && inGroup(group, i.category) && fits(i) && matches(wish, i.label)) : kinds.length ? shelf(realm, shown).filter(fits) : [];
  const carried = useIsland((s) => (s.carrying ? s.item : null));
  const away = useIsland((s) => !!s.item);
  const tabs = useRef<HTMLDivElement>(null);
  const open = (c: Category) => {
    lastTab = c;
    setTab(c);
  };
  const arrow = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (kinds.indexOf(shown) + step + kinds.length) % kinds.length;
    open(kinds[i]);
    (tabs.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section data-away={away || undefined} className={`${css.panel} ${css.wide}`} aria-label={tr("Inventory")}>
      <div className={css.crown}>
        <div className={css.realms} role="group" aria-label={tr("Style of the things")}>
          {REALMS.map((r) => (
            <button key={r} type="button" data-realm={r} aria-pressed={r === realm} onClick={() => pick(r)}>
              {tr(r)}
              <small>{CATEGORIES.reduce((n, c) => n + shelf(r, c).length, 0)}</small>
            </button>
          ))}
        </div>
        <div ref={tabs} className={css.tabs} role="tablist" aria-label={tr("Kinds of things")} onKeyDown={arrow}>
          {kinds.map((c) => (
            <button key={c} type="button" role="tab" id={`tab-${c}`} aria-selected={c === shown && !wish} aria-controls="cards" tabIndex={c === shown ? 0 : -1} onClick={() => { useFinder.setState({ text: "" }); open(c); }}>
              {tr(nameOf(c, realm))}
            </button>
          ))}
        </div>
        <div className={css.tools}>
          <button type="button" className={p.open} onClick={() => useIsland.getState().set({ panel: "plans", item: null, erasing: false, selected: null })}><Icon name="plan" size={16} /> {tr("Templates")}</button>
          <FinderButton />
        </div>
        <ClosePanel />
      </div>
      <Finder count={wish || group === "All" ? found.length : kinds.reduce((n, c) => n + shelf(realm, c).filter(fits).length, 0)} />
      <Scroller key={`${realm}-${shown}-${wish}-${scope}`} className={css.cards} id="cards" role="tabpanel" aria-labelledby={`tab-${shown}`}>
        {!found.length && <p className={css.aside}>{tr("Nothing fits. Try another word or filter.")}</p>}
        {found.slice(0, wish ? FOUND : undefined).map((i) => (
          <Card key={i.id} item={i} />
        ))}
      </Scroller>
      {carried && itemOf(carried) && <Dragged id={carried} />}
    </section>
  );
}
