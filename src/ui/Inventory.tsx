import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CATEGORIES, ITEMS, itemOf, type Category, type Item } from "../art/catalog";
import { tr } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import { ClosePanel } from "./PanelHead";
import { Scroller } from "./Scroller";
import { later, picture } from "./thumb";

export const BOX = 72;

export function Thumb({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      later(() => {
        const el = ref.current;
        if (!el) return;
        const img = picture(id, BOX);
        [el.width, el.height] = [img.width, img.height];
        const scale = Math.max(1, Math.min(2, Math.floor(BOX / Math.max(img.width, img.height))));
        el.style.width = `${img.width * scale}px`;
        el.style.height = `${img.height * scale}px`;
        el.getContext("2d")!.putImageData(img, 0, 0);
      }),
    [id],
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
      type="button"
      className={css.card}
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
      <span className={css.label}>{tr(item.label)}</span>
    </button>
  );
}

let lastTab: Category = "Paths";

export default function Inventory() {
  const [tab, setTab] = useState<Category>(lastTab);
  const carried = useIsland((s) => (s.carrying ? s.item : null));
  const tabs = useRef<HTMLDivElement>(null);
  const open = (c: Category) => {
    lastTab = c;
    setTab(c);
  };
  const arrow = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (CATEGORIES.indexOf(tab) + step + CATEGORIES.length) % CATEGORIES.length;
    open(CATEGORIES[i]);
    (tabs.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section className={`${css.panel} ${css.wide}`} aria-label={tr("Inventory")}>
      <div className={css.shelf}>
      <div ref={tabs} className={css.tabs} role="tablist" aria-label={tr("Kinds of things")} onKeyDown={arrow}>
        {CATEGORIES.map((c) => (
          <button key={c} type="button" role="tab" id={`tab-${c}`} aria-selected={c === tab} aria-controls="cards" tabIndex={c === tab ? 0 : -1} onClick={() => open(c)}>
            {tr(c)}
          </button>
        ))}
      </div>
        <ClosePanel />
      </div>
      <Scroller key={tab} className={css.cards} id="cards" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {ITEMS.filter((i) => i.category === tab).map((i) => (
          <Card key={i.id} item={i} />
        ))}
      </Scroller>
      {carried && itemOf(carried) && <Dragged id={carried} />}
    </section>
  );
}
