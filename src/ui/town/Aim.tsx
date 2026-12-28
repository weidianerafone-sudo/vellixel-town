import { useState } from "react";
import type { JoyView } from "../../engine/fair";
import { number, tr } from "../../i18n";
import { realmOf } from "../../joy/goods";
import { useIsland, type TownView } from "../../state/store";
import { feastName, Stars, Tasks, whenOf } from "../Feast";
import css from "../hud.module.css";
import { teachMe } from "./Advice";
import Icon, { type IconName } from "../Icon";
import { showTab } from "./BuildMenu";
import { putUp } from "./site";
import a from "./aim.module.css";

interface Goal {
  title: string;
  say: string;
  have: number;
  need: number;
  /** What else has to be so. */
  also?: { icon: IconName; text: string; ok: boolean };
  act: string;
  go: () => void;
}

const build = (item: string) => {
  showTab(item);
  useIsland.getState().set({ panel: "inventory", item: null, erasing: false, selected: null });
};

/** The one goal that is nearest: a gift to take, the next rank, or a mission that is almost done. */
function goalOf(town: TownView): Goal | null {
  const { set } = useIsland.getState();
  const quests = town.quests.filter((q) => q.world === realmOf(town.place));
  const part = (q: { have: number; need: number }) => q.have / Math.max(1, q.need);
  const missions = () => set({ panel: "quests", item: null, erasing: false, selected: null });
  const ready = quests.find((q) => q.have >= q.need);
  if (ready) return { title: tr("A gift is waiting"), say: tr(ready.text, ready.with), have: ready.need, need: ready.need, act: tr("Take the gift"), go: () => useIsland.getState().send({ do: "claim", id: ready.id }) };
  const { lesson } = town;
  if (lesson) return { title: tr("Lesson: {name}", { name: lesson.name }), say: tr("Step {n} of {m}", { n: lesson.at + 1, m: lesson.of }), have: lesson.have, need: lesson.need, act: tr(lesson.item ? "Build" : "Open"), go: () => teachMe(town) };
  const { next } = town;
  const near = [...quests].sort((p, q) => part(q) - part(p))[0];
  const mission = near && { title: tr("Mission"), say: tr(near.text, near.with), have: near.have, need: near.need, act: tr("Show me"), go: () => (near.item ? putUp(near.item) : missions()) };
  if (!next) return mission ?? null;
  const title = tr("Become a {rank}", { rank: next.name });
  const people = town.everyone / next.pop;
  if (people < 1) {
    // The last ranks are far away: a mission keeps the days interesting until then.
    if (mission && people < 0.5 && part(near) > people) return mission;
    return { title, say: tr("Residents"), have: town.everyone, need: next.pop, also: { icon: "mood", text: tr("Happiness {n} of {m}", { n: town.happy, m: next.happy }), ok: town.happy >= next.happy }, act: tr("More homes"), go: () => build("zone.home") };
  }
  if (town.happy < next.happy) return { title, say: tr("Happiness"), have: town.happy, need: next.happy, also: { icon: "people", text: tr("{n} residents", { n: town.everyone }), ok: true }, act: tr("What do they miss?"), go: () => set({ panel: "mood", item: null, erasing: false, selected: null }) };
  if (next.castle) return { title, say: tr("Build the castle"), have: 0, need: 1, also: { icon: "people", text: tr("{n} residents", { n: town.everyone }), ok: true }, act: tr("Build"), go: () => build("building.castle") };
  return { title, say: tr("Tomorrow is the great day!"), have: 1, need: 1, act: tr("Statistics"), go: () => set({ panel: "stats", item: null, erasing: false, selected: null }) };
}

const KEY = "vellixel-town-aim";
const small = () => matchMedia("(max-width: 760px), (max-height: 520px)").matches;
const remembered = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** A festival as a goal: how many of its wishes have come true. */
function feastOf(joy: JoyView): Goal {
  const { send, set } = useIsland.getState();
  const { plan, revel } = joy;
  return { title: feastName(plan!.id), say: whenOf(joy), have: plan!.stars, need: 3, act: tr(revel ? "Show me" : "Where will it be?"), go: () => { set({ panel: null, item: null, selected: null }); send({ do: "find", at: joy.square >= 0 ? joy.square : plan!.at }); } };
}

/** A card at the right, with the goal of the moment. It folds up while the ground is needed. */
export default function Aim({ town }: { town: TownView | null }) {
  const joy = useIsland((s) => s.joy);
  const plan = joy?.plan;
  /** Whoever turned the plate over for this festival sees the other side. */
  const [turned, turn] = useState("");
  const [open, setOpen] = useState(() => !small() && remembered() !== "shut");
  const busy = useIsland((s) => !!(s.item || s.erasing || s.draft || s.moving || s.panel || s.selected || s.zoning));
  const [peek, setPeek] = useState(false);
  if (!busy && peek) setPeek(false);
  const own = town && goalOf(town);
  const feast = !!plan && (!own || turned !== plan.id);
  const goal = feast ? feastOf(joy!) : own;
  if (!goal) return null;
  const shown = busy ? peek : open;
  const share = Math.max(0, Math.min(1, goal.have / Math.max(1, goal.need)));
  const fold = (to: boolean) => {
    if (busy) return setPeek(to);
    setOpen(to);
    try {
      // A phone always begins with the small plate.
      if (!small()) localStorage.setItem(KEY, to ? "open" : "shut");
    } catch {}
  };
  const face: IconName = feast ? "lamp" : "aim";
  const count = `${number(goal.have)}/${number(goal.need)}`;
  if (!shown)
    return (
      <button type="button" className={`${a.plate} ${a.small}`} data-aim="shut" data-ready={share >= 1 || undefined} aria-expanded="false" aria-label={`${tr("Current goal")}: ${goal.title}, ${count}`} title={`${tr("Current goal")}: ${goal.title}, ${count}`} onClick={() => fold(true)}>
        <Icon name={face} size={24} />
        <span className={a.track}><i style={{ width: `${share * 100}%` }} /></span>
      </button>
    );
  return (
    <section className={a.plate} data-aim="open" data-side={feast ? "feast" : "goal"} data-ready={share >= 1 || undefined} aria-label={tr("Current goal")}>
      <div className={a.top}>
      {plan && own ? (
        <div className={a.sides} role="group" aria-label={tr("Current goal")}>
          <button type="button" data-side="feast" aria-pressed={feast} onClick={() => turn("")}>{tr("Festival")}</button>
          <button type="button" data-side="goal" aria-pressed={!feast} onClick={() => turn(plan.id)}>{tr("Goal")}</button>
        </div>
      ) : null}
      <button type="button" className={a.head} aria-expanded="true" aria-label={tr("Fold the goal up")} title={tr("Fold the goal up")} onClick={() => fold(false)}>
        {!(plan && own) && <><Icon name={face} size={24} /><span>{tr(feast ? "Festival" : "Current goal")}</span></>}<Icon name="minus" size={16} />
      </button>
      </div>
      <b>{goal.title}</b>
      <p className={a.count}><span>{goal.say}</span>{feast ? <Stars n={goal.have} /> : <span>{count}</span>}</p>
      {feast ? <Tasks joy={joy!} brief /> : <span className={a.track} role="progressbar" aria-label={goal.say} aria-valuemin={0} aria-valuemax={goal.need} aria-valuenow={goal.have}><i style={{ width: `${share * 100}%` }} /></span>}
      {goal.also && <p className={a.also} data-ok={goal.also.ok || undefined}><Icon name={goal.also.icon} size={16} /><span>{goal.also.text}</span>{goal.also.ok && <Icon name="yes" size={16} />}</p>}
      <button type="button" className={a.act} data-aim-go="" onClick={goal.go}>{goal.act}</button>
    </section>
  );
}

/** Shows on the island where something is missing. While the marks are there the button is an X that hides them, and a small one goes from place to place. */
export function Help({ town }: { town: TownView }) {
  const helping = useIsland((s) => s.helping);
  const { send } = useIsland.getState();
  const n = town.woes.reduce((s, w) => s + w.n, 0);
  const name = tr(helping ? "Hide the marks" : "What does the town need?");
  return (
    <div className={css.asks}>
      <button type="button" className={css.round} data-help="" aria-pressed={helping} aria-label={n && !helping ? `${name} (${n})` : name} title={`${name} (H)`} onClick={() => send({ do: "calls" })}>
        <Icon name={helping ? "close" : "help"} size={24} />
      </button>
      {helping && <button type="button" className={css.round} data-help-next="" aria-label={tr("Next place")} title={tr("Next place")} onClick={() => send({ do: "calls", next: true })}><Icon name="fast" size={16} /></button>}
    </div>
  );
}
