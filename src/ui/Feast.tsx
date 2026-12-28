import { isSpriteKey } from "../art/registry";
import { itemOf, shortName } from "../art/catalog";
import type { JoyView } from "../engine/fair";
import { number, tr } from "../i18n";
import { REVELS, revelOf, revelsOf, LASTS } from "../joy/revels";
import type { Realm } from "../joy/goods";
import { useIsland } from "../state/store";
import h from "./joy.module.css";
import Icon from "./Icon";
import { Thumb } from "./Inventory";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = 30;
/** The beast comes in this month. */
const BEAST = 9;
export const monthName = (m: number) => tr(SHORT[m]);

export function Stars({ n }: { n: number }) {
  return <span className={h.stars} role="img" aria-label={tr("{n} of 3 stars", { n })}>{[0, 1, 2].map((i) => <i key={i} data-lit={i < n || undefined}><Icon name="star" size={16} /></i>)}</span>;
}

/** Looks at the square and takes the thing in hand. */
const place = (item: string, at: number) => {
  const { send, set, town } = useIsland.getState();
  if (town && isSpriteKey(item)) return send({ do: "site", item, at });
  if (at >= 0) send({ do: "look", at });
  set({ panel: null, selected: null, erasing: false, item });
};

/** The three wishes for a festival. */
export function Tasks({ joy, brief }: { joy: JoyView; brief?: boolean }) {
  const { plan } = joy;
  if (!plan) return null;
  return (
    <ul className={h.tasks} data-tasks="" data-brief={brief || undefined}>
      {plan.tasks.map((task) => {
        const name = tr(shortName(task.item, itemOf(task.item)?.label ?? ""));
        return (
          <li key={task.text} data-done={task.done || undefined}>
            <span className={h.little} aria-hidden="true"><Thumb id={task.item} plain /></span>
            <span><b><span className={h.what}>{name} </span>{number(task.have)}/{number(task.want)}</b>{!brief && <small>{tr(task.text, { n: task.want })}</small>}</span>
            {task.done ? <Icon name="yes" size={16} /> : <button type="button" data-task={task.item} aria-label={`${tr("Build")}: ${name}`} title={`${tr("Build")}: ${name}`} onClick={() => place(task.item, plan.at)}>{brief ? <Icon name="plus" size={16} /> : tr("Build")}</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** A year on one sheet: when each festival of a world begins, and where the year is now. */
export function Almanac({ joy, realm, picked, pick }: { joy: JoyView; realm: Realm; picked: string | null; pick: (id: string) => void }) {
  const now = Math.floor(joy.today / MONTH);
  const here = realm === joy.realm;
  return (
    <ol className={h.almanac} aria-label={tr("Festival calendar")}>
      {SHORT.map((_, m) => {
        const begins = revelsOf(realm).find((r) => r.month === m);
        const goesOn = !begins && revelsOf(realm).find((r) => (r.month + 1) % 12 === m && LASTS > MONTH);
        const on = begins ? joy.revel?.id === begins.id && here : false;
        const face = <>
          <span className={h.month}>{monthName(m)}{m === now && here && <i data-today="" style={{ left: `${((joy.today % MONTH) / MONTH) * 100}%` }} />}</span>
          {begins ? <span className={h.little} aria-hidden="true"><Thumb id={`festival.${realm}.${begins.stalls[0]}`} plain /></span> : m === BEAST ? <Icon name="beast" size={24} /> : null}
          {begins ? <small>{tr(begins.name)}</small> : m === BEAST ? <small>{tr("The yearly beast")}</small> : goesOn ? <small>{tr("goes on")}</small> : null}
          {begins && !!joy.stars[begins.id] && <Stars n={joy.stars[begins.id]} />}
        </>;
        return (
          <li key={m} data-month={m} data-now={(m === now && here) || undefined} data-feast={begins ? "" : goesOn ? "on" : undefined}>
            {begins ? <button type="button" data-on={on || undefined} aria-pressed={picked === begins.id} onClick={() => pick(begins.id)}>{face}</button> : <div>{face}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/** One line for the plate: which festival, how long until it begins or ends. */
export function whenOf(joy: JoyView): string {
  const { plan, revel } = joy;
  if (!plan) return "";
  return revel ? tr("Now, for {n} more days", { n: revel.left }) : tr("In {n} days", { n: plan.days });
}
export const feastName = (id: string) => tr((revelOf(id) ?? REVELS[0]).name);
