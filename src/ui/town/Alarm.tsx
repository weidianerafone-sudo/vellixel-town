import { useEffect } from "react";
import type { Aid } from "../../art/sprites/alarm";
import { JOBS, onSpot, type AlarmView, type Sort } from "../../city/desk";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import { eventText } from "./Advice";
import t from "./alarm.module.css";
import css from "./town.module.css";

export const ALARM_ICON: Record<Sort, IconName> = { fire: "fire", ill: "heart", thief: "lock", crash: "work", rubble: "home", pipe: "drop", dark: "lamp", hole: "work", storm: "storm", water: "storm", rite: "fire" };
const AID_ICON: Record<Aid, IconName> = { fire: "fire", medic: "heart", guard: "lock", crew: "work" };
const AIM: Record<Aid, string> = {
  fire: "Now press the house that needs the fire brigade", medic: "Now press the place that needs the ambulance", guard: "Now press the place that needs the police", crew: "Now press the place that needs the workers",
};

/** Keeps the town at home while an illness goes round. */
function Stay({ town }: { town: TownView }) {
  return <button type="button" data-stay="" aria-pressed={town.shut} onClick={() => (useIsland.getState().send({ do: "stayhome", on: !town.shut }), useIsland.getState().set({ call: null }))}><Icon name="home" size={16} />{tr(town.shut ? "Open the town again" : "Everybody stays home")}</button>;
}

/** What happened at a sign, and what the mayor can do about it. */
function Box({ a, town, open }: { a: AlarmView; town: TownView; open: number }) {
  const { set, send } = useIsland.getState();
  const job = JOBS[a.sort];
  return (
    <>
      <h2><Icon name={ALARM_ICON[a.sort]} size={24} />{tr(job.name)}</h2>
      <p>&ldquo;{tr(job.cries[a.id % job.cries.length])}&rdquo;</p>
      <small data-late={a.left < 12 || undefined}>{tr("{n} seconds left", { n: a.left })}</small>
      <button type="button" className={t.main} data-pick={a.sort} onClick={() => (job.aid ? (set({ call: null, aiming: job.aid }), send({ do: "look", at: a.at })) : send({ do: "rescue", id: a.id }))}><Icon name={job.aid ? AID_ICON[job.aid] : "note"} size={16} />{tr(job.call)}</button>
      {a.sort === "ill" && town.events.some((e) => e.kind === "sick") && <Stay town={town} />}
      {job.aid && a.home === undefined && <small>{tr("You have no station of your own for this. The next town sends help for money.")}</small>}
      {open > 1 && <button type="button" data-rescue="all" onClick={() => send({ do: "rescue" })}><Icon name="people" size={16} />{tr("Call help for all {n} (C)", { n: open })}</button>}
    </>
  );
}

function Trouble({ e, town }: { e: TownView["events"][number]; town: TownView }) {
  const { set, send } = useIsland.getState();
  const { text, act, icon } = eventText(e, town);
  return (
    <>
      <h2><Icon name={icon} size={24} />{text}</h2>
      {act && !e.handled && <button type="button" className={t.main} data-fix={e.kind} disabled={!town.sandbox && town.money < e.price} onClick={() => (send({ do: "fix", what: e.kind }), set({ call: null }))}>{tr(act)}{!town.sandbox && ` (${tr("{n} mon", { n: number(e.price) })})`}</button>}
      {e.kind === "sick" && <Stay town={town} />}
    </>
  );
}

const STATION: Record<Aid, string> = { fire: "The fire brigade waits for you.", medic: "The clinic waits for you.", guard: "The police wait for you.", crew: "The workers wait for you." };

/** Leads the view to a sign, which the player then presses. */
export const leadTo = (led: string) => useIsland.getState().set({ led, call: null, panel: null, selected: null, person: null, item: null, erasing: false });

/** Emergencies among the messages at the top. A press only leads there, because the help is called in the town. */
export function Notices() {
  const alarms = useIsland((s) => s.alarms);
  const aiming = useIsland((s) => s.aiming);
  const rank = (a: AlarmView) => (a.state === "open" ? a.left : 1000 + a.id);
  return [...alarms].sort((a, b) => rank(a) - rank(b)).slice(0, 2).map((a) => {
    const { aid, name } = JOBS[a.sort];
    const open = a.state === "open";
    const station = !!aid && a.home !== undefined && aid !== aiming;
    return (
      <button key={a.id} type="button" className={`${css.line} ${css.leads} ${open ? css.alarm : ""}`} data-notice={a.sort} onClick={() => (open ? leadTo(station ? `s.${aid}` : `a${a.id}`) : useIsland.getState().send({ do: "look", at: a.at }))}>
        <Icon name={ALARM_ICON[a.sort]} size={16} />
        <span><b>{tr(name)}</b> {open ? `${tr("{n} seconds left", { n: a.left })}. ${aid && aid === aiming ? "" : tr(station ? STATION[aid] : "Somebody has to go there.")}` : a.state === "coming" ? tr("Help is there in {n} seconds", { n: a.eta ?? 1 }) : tr("They are at work!")}</span>
        <em className={css.go}>{tr("Look")}</em>
      </button>
    );
  });
}

/** The text box over the sign that was pressed. The island moves it along, see engine/rescue.ts. */
export function CallBox({ town }: { town: TownView }) {
  const alarms = useIsland((s) => s.alarms);
  const call = useIsland((s) => s.call);
  const aiming = useIsland((s) => s.aiming);
  const { set } = useIsland.getState();
  // Whoever opens or picks something else has put the emergency aside.
  const aside = useIsland((s) => !!(s.panel || s.selected || s.person || s.item || s.erasing));
  useEffect(() => {
    if (aside) set({ call: null, aiming: null });
  }, [aside, set]);
  const open = alarms.filter((a) => a.state === "open");
  // The most urgent of those who wait at this station.
  const a = [...open].sort((p, q) => p.left - q.left).find((q) => call === `a${q.id}` || (q.home !== undefined && call === `s.${JOBS[q.sort].aid}`));
  const e = town.events.find((q) => `e.${q.kind}` === call && onSpot(q));
  return (
    <>
      <p className={t.told} role="status">{open.length > 0 && tr(JOBS[open[open.length - 1].sort].name)}</p>
      {aiming && (
        <div className={t.aim} data-aiming={aiming}>
          <Icon name={AID_ICON[aiming]} size={16} />
          <span>{tr(AIM[aiming])}</span>
          <button type="button" aria-label={tr("Cancel")} title={tr("Cancel")} onClick={() => set({ aiming: null })}><Icon name="close" size={16} /></button>
        </div>
      )}
      {(a || e) && (
        <section key={call} className={t.box} data-callbox="" aria-label={tr("Emergencies")}>
          <button type="button" className={t.close} aria-label={tr("Close")} title={tr("Close")} onClick={() => set({ call: null })}><Icon name="close" size={16} /></button>
          {a ? <Box a={a} town={town} open={open.length} /> : <Trouble e={e!} town={town} />}
        </section>
      )}
    </>
  );
}

/** Red light at the edges of the window in the last seconds of somebody who waits for help. */
export function Danger() {
  const late = useIsland((s) => s.alarms.some((a) => a.state === "open" && a.left < 12));
  return late ? <div className={t.danger} data-late="" aria-hidden="true" /> : null;
}
