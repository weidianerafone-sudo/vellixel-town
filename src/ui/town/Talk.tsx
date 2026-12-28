import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import PanelHead from "../PanelHead";
import { Thumb } from "../Inventory";
import t from "./talk.module.css";

/** The last line of the group that the player has read. */
export const useRead = create<{ id: number }>(() => ({ id: 0 }));

/** From a message to the place it is about.  */
const goTo = (at: number) => {
  const { set, send, alarms } = useIsland.getState();
  const a = alarms.find((q) => q.at === at && q.state === "open");
  set({ panel: null, call: a && a.home === undefined ? `a${a.id}` : null });
  send({ do: "look", at });
};

function Group({ town }: { town: TownView }) {
  const { chat } = town.civic;
  const box = useRef<HTMLDivElement>(null);
  const last = chat.at(-1)?.id ?? 0;
  useEffect(() => {
    useRead.setState({ id: last });
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [last]);
  return (
    <div className={t.chat} ref={box} tabIndex={0} role="log" aria-label={tr("Neighbourhood group")}>
      <p className={css.aside}>{tr("What people here talk about. Their complaints show what the town lacks, and a cry for help takes you to the place.")}</p>
      {!chat.length && <p className={css.aside}>{tr("Nobody has written yet. Give them a little time.")}</p>}
      {chat.map((q) => (
        <p key={q.id} data-bad={q.bad || undefined}>
          <i><Thumb id={q.face} /></i>
          <span><b>{tr(q.name)}</b>{tr(q.text, q.n === undefined ? undefined : { n: q.n })}</span>
          {q.at !== undefined && <button type="button" data-goto="" aria-label={tr("Go there")} title={tr("Go there")} onClick={() => goTo(q.at!)}><Icon name="eye" size={16} /><span>{tr("Go there")}</span></button>}
        </p>
      ))}
    </div>
  );
}

const Bar = ({ name, v, text, bad }: { name: string; v: number; text: string; bad?: boolean }) => (
  <div className={t.bar}><span>{tr(name)}</span><b>{text}</b><i><i style={{ width: `${Math.max(2, Math.min(100, v))}%` }} data-bad={bad || undefined} /></i></div>
);

function Desk({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { civic } = town;
  const { file } = civic;
  return (
    <div className={t.desk}>
      {file ? (
        <article className={t.file} data-file="">
          <small>{tr(file.who)}</small>
          <h3>{tr(file.title)}</h3>
          <p>{tr(file.text)}</p>
          {file.choices.map((c, i) => (
            <button key={c.say} type="button" data-choice={i} onClick={() => send({ do: "decide", n: i })}>
              <span>{tr(c.say)}</span>
              {!!c.coin && <b data-bad={c.coin < 0 || undefined}>{c.coin > 0 ? "+" : ""}{tr("{n} mon", { n: number(c.coin) })}</b>}
            </button>
          ))}
        </article>
      ) : <p className={css.aside}>{tr("Your desk is empty. The next file is surely on its way.")}</p>}
      <Bar name="Trust in the mayor" v={civic.trust} text={`${civic.trust}%`} bad={civic.trust < 38} />
      <Bar name="Prices" v={(civic.price - 80) * 2} text={`${civic.price}%`} bad={civic.price > 112} />
      <Bar name="Followers of the Black Candle" v={civic.cult} text={`${civic.cult}%`} bad={civic.cult > 30} />
      <p className={css.aside}>{civic.cult > 30 ? tr("Build places to pray near the homes, and the hoods go away by themselves.") : civic.vote !== null ? tr("The town votes in {n} days. Trust and happy people bring votes.", { n: civic.vote }) : tr("From the rank of a town on, the people vote now and then.")}</p>
    </div>
  );
}

/** What people write to each other, and what lies on the desk of the mayor. */
export default function Talk({ town }: { town: TownView }) {
  const [desk, setDesk] = useState(!!town.civic.file);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Residents")}>
      <PanelHead title={tr(desk ? "The mayor's desk" : "Neighbourhood group")} />
      <div className={t.tabs}>
        <button type="button" aria-pressed={!desk} data-tab="group" onClick={() => setDesk(false)}>{tr("Neighbourhood group")}</button>
        <button type="button" aria-pressed={desk} data-tab="desk" onClick={() => setDesk(true)}>{tr("The mayor's desk")}{town.civic.file && !desk ? " (!)" : ""}</button>
      </div>
      {desk ? <Desk town={town} /> : <Group town={town} />}
    </section>
  );
}
