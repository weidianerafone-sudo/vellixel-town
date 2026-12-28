import { JOBS, type AlarmView, type Sort } from "../../city/desk";
import { tr } from "../../i18n";
import { useIsland } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import t from "./alarm.module.css";

export const ALARM_ICON: Record<Sort, IconName> = { fire: "fire", ill: "heart", thief: "lock", crash: "work", rubble: "home", pipe: "drop", dark: "lamp", hole: "work", storm: "storm", water: "storm", rite: "fire" };

/** One emergency: what it is, the seconds that are left, and the button that sends help. */
function Card({ a }: { a: AlarmView }) {
  const { send } = useIsland.getState();
  const job = JOBS[a.sort];
  const open = a.state === "open";
  return (
    <div className={t.card} data-alarmcard={a.sort} data-state={a.state} data-late={(open && a.left < 12) || undefined}>
      <Icon name={ALARM_ICON[a.sort]} size={32} />
      <span className={t.words}>
        <b>{tr(job.name)}</b>
        <small>{open ? tr("{n} seconds left", { n: a.left }) : a.state === "coming" ? tr("Help is there in {n} seconds", { n: a.eta ?? 1 }) : tr("They are at work!")}</small>
      </span>
      {open && <button type="button" className={t.call} data-rescue={a.id} title={`${tr(job.call)} (C)`} onClick={() => send({ do: "rescue", id: a.id })}>{tr(job.call)}</button>}
      <button type="button" className={t.look} aria-label={tr("Look")} title={tr("Look")} onClick={() => send({ do: "look", at: a.at })}><Icon name="eye" size={16} /></button>
      <i style={{ width: `${open ? (100 * a.left) / a.of : 100}%` }} />
    </div>
  );
}

/** The emergency desk: what waits first, and everything at once. */
export default function Alarms() {
  const alarms = useIsland((s) => s.alarms);
  const { send } = useIsland.getState();
  if (!alarms.length) return null;
  const rank = (a: AlarmView) => (a.state === "open" ? a.left : 1000 + a.id);
  const list = [...alarms].sort((a, b) => rank(a) - rank(b));
  const open = list.filter((a) => a.state === "open");
  return (
    <section className={t.desk} aria-label={tr("Emergencies")} role="alert">
      {list.slice(0, 2).map((a) => <Card key={a.id} a={a} />)}
      {(open.length > 1 || list.length > 2) && (
        <div className={t.more}>
          {list.length > 2 && <span>{tr("{n} more emergencies", { n: list.length - 2 })}</span>}
          {open.length > 1 && <button type="button" className={t.call} data-rescue="all" onClick={() => send({ do: "rescue" })}>{tr("Call help for all {n} (C)", { n: open.length })}</button>}
        </div>
      )}
    </section>
  );
}

/** Red light at the edges of the window while somebody still waits for help. */
export function Danger() {
  const open = useIsland((s) => s.alarms.reduce((c, a) => (a.state === "open" ? Math.min(c, a.left) : c), Infinity));
  return open === Infinity ? null : <div className={t.danger} data-late={open < 12 || undefined} aria-hidden="true" />;
}
