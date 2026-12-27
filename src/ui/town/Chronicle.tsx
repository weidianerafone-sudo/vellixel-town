import { useState, type FormEvent } from "react";
import { KEEPS, MOST_SIGNS, NAME_LENGTH } from "../../city/annals";
import { countryOf } from "../../city/realm";
import { DAYS, FIRST_MONTH, RANKS } from "../../city/rules";
import { defOf, type SpriteKey } from "../../art/registry";
import { tr } from "../../i18n";
import { realmOf } from "../../joy/goods";
import { setOptions, useOptions } from "../../state/options";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import h from "../joy.module.css";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import m from "./market.module.css";
import { MONTHS } from "./TopBar";

type Part = "history" | "album" | "names" | "keeps";
const PARTS: { id: Part; name: string }[] = [{ id: "history", name: "History" }, { id: "album", name: "Album" }, { id: "names", name: "Names" }, { id: "keeps", name: "Keepsakes" }];
let last: Part = "history";

const when = (day: number) => {
  const month = Math.floor(day / DAYS) + FIRST_MONTH;
  return tr("{month}, year {n}", { month: tr(MONTHS[month % 12]), n: 1 + Math.floor(month / 12) });
};

/** One line to write a name in. It empties itself when the name is taken. */
function Write({ label, act, start = "", keep, disabled }: { label: string; act: (name: string) => void; start?: string; keep?: boolean; disabled?: boolean }) {
  const [text, setText] = useState(start);
  const done = (e: FormEvent) => {
    e.preventDefault();
    act(text);
    if (!keep) setText("");
  };
  return (
    <form className={css.rename} onSubmit={done}>
      <input aria-label={label} placeholder={label} maxLength={NAME_LENGTH} value={text} onChange={(e) => setText(e.target.value)} />
      <button type="submit" className={css.main} disabled={disabled || (!keep && !text.trim())}>{tr("Save")}</button>
    </form>
  );
}

/** What the town remembers: its history, pictures, names and keepsakes. */
export default function Chronicle({ town }: { town: TownView }) {
  const [part, setPart] = useState<Part>(last);
  const [open, setOpen] = useState<number | null>(null);
  const names = useOptions((s) => s.names);
  const { send, set } = useIsland.getState();
  const { annals } = town;
  const go = (p: Part) => setPart((last = p));
  const size = useIsland.getState().chart?.().world.size;
  const look = (x: number, y: number) => {
    set({ panel: null });
    requestAnimationFrame(() => send({ do: "find", at: Math.floor(y) * (size || 1) + Math.floor(x) }));
  };
  const place = (id: string) => {
    showTab(id);
    set({ panel: "inventory", item: id, erasing: false, selected: null });
  };
  const page = open === null ? undefined : annals.album[open];
  const caption = (p: (typeof annals.album)[number]) => (p.kind === "rank" ? tr(RANKS[p.rank ?? 0].name) : tr("Print by the artist"));
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Town chronicle")} data-chronicle={part}>
      <PanelHead title={annals.title || tr("Town chronicle")} />
      <div className={h.kinds} role="tablist">
        {PARTS.map((p) => <button key={p.id} type="button" role="tab" data-part={p.id} aria-selected={part === p.id} aria-pressed={part === p.id} onClick={() => go(p.id)}>{tr(p.name)}</button>)}
      </div>
      {part === "history" && (
        <ol className={m.history}>
          {[...annals.list].reverse().map((e, i) => <li key={annals.list.length - i}><time>{when(e.day)}</time><span>{tr(e.text, e.with)}</span></li>)}
          <li><time>{when(0)}</time><span>{tr("The first families settled here.")}</span></li>
        </ol>
      )}
      {part === "album" && (
        <>
          {!annals.album.length && <p>{tr("Every new rank brings a photo. An artist among the people of note adds a print each month.")}</p>}
          {page && <figure className={m.large}><img src={page.img} alt={caption(page)} /><figcaption>{caption(page)}, {when(page.day)} <button type="button" onClick={() => setOpen(null)}>{tr("Close")}</button></figcaption></figure>}
          <ul className={m.album}>
            {annals.album.map((p, i) => <li key={`${p.day}${p.kind}`}><button type="button" data-page={p.kind} aria-pressed={open === i} onClick={() => setOpen(open === i ? null : i)}><img src={p.img} alt="" /><span>{caption(p)}</span><small>{when(p.day)}</small></button></li>)}
          </ul>
        </>
      )}
      {part === "names" && (
        <>
          <h3>{tr("Name of the town")}</h3>
          <Write label={tr(countryOf(town.place).name)} start={annals.title} keep act={(name) => send({ do: "title", name })} />
          <h3>{tr("Roads and districts")}</h3>
          <p className={css.aside}>{tr("Move the island until the place is in the middle of the screen, then write its name. On a road it becomes a street sign.")}</p>
          <Write label={tr("Name for the place in the middle")} disabled={annals.signs.length >= MOST_SIGNS} act={(name) => send({ do: "sign", name })} />
          <label className={m.auto}><input type="checkbox" checked={names} onChange={(e) => setOptions({ names: e.target.checked })} /> {tr("Show the names on the island")}</label>
          <ul className={m.works}>
            {annals.signs.map((s, i) => (
              <li key={`${s.x},${s.y}`} data-sign-row="">
                <Icon name={s.road ? "walk" : "home"} />
                <span><b>{s.name}</b><small>{tr(s.road ? "Road" : "District")}</small></span>
                <span className={m.pair}><button type="button" onClick={() => look(s.x, s.y)}>{tr("Look")}</button><button type="button" aria-label={tr("Take {name} away", { name: s.name })} onClick={() => send({ do: "unsign", at: i })}><Icon name="bin" size={16} /></button></span>
              </li>
            ))}
          </ul>
        </>
      )}
      {part === "keeps" && (
        <ul className={m.people}>
          {Object.entries(KEEPS).map(([id, k]) => {
            const key = `keep.${realmOf(town.place)}.${id}` as SpriteKey;
            const won = town.sandbox || annals.keeps.includes(id);
            return (
              <li key={id} data-keep={id} data-on={won || undefined}>
                <span className={m.face} aria-hidden="true"><Thumb id={key} /></span>
                <span><b>{tr(defOf(key).label)}</b><span>{tr(k.how)}.</span></span>
                <button type="button" className={won ? css.main : undefined} disabled={!won} onClick={() => place(key)}>{won ? tr("Build") : <><Icon name="lock" size={16} /> {tr("Not yet")}</>}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
