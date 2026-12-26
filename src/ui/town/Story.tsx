import { useEffect, useRef, useState } from "react";
import { CAST, ENDINGS, MOVES, STORY, type Ending, type Say } from "../../city/story";
import { PRIZES, RANKS } from "../../city/rules";
import { defOf } from "../../art/registry";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import { showTab } from "./BuildMenu";
import Face from "./Faces";
import s from "./story.module.css";
import t from "./town.module.css";

/** Opens the part of the story that waits. */
export const listen = (town: TownView) => useIsland.getState().set({ scene: { chapter: town.tale.at, part: town.tale.stage === "done" ? "outro" : "intro" }, panel: null, item: null, erasing: false, selected: null });

/** A scene: one speaker at a time, line by line. The town waits meanwhile. */
export function Scene({ end }: { end: Ending | null }) {
  const scene = useIsland((q) => q.scene)!;
  const { set, send } = useIsland.getState();
  const ref = useRef<HTMLDialogElement>(null);
  const chapter = STORY[scene.chapter];
  const last = scene.chapter === STORY.length - 1 && scene.part === "outro";
  const opens = scene.part === "intro";
  const [ending, setEnding] = useState<Ending | null>(scene.again && last ? end : null);
  const lines: Say[] = [...chapter[scene.part], ...(last && ending ? ENDINGS[ending].lines : [])];
  const [n, setN] = useState(0);
  const { who, text } = lines[n];
  const words = tr(text);
  const [said, setSaid] = useState(0);
  const full = said >= words.length;
  const asks = last && !ending && n === lines.length - 1;
  const gift = scene.part === "outro" && !asks && n === lines.length - 1;
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  useEffect(() => {
    if (useIsland.getState().still || matchMedia("(prefers-reduced-motion: reduce)").matches) return setSaid(words.length);
    setSaid(0);
    const timer = setInterval(() => setSaid((v) => (v >= words.length ? (clearInterval(timer), v) : v + 2)), 24);
    return () => clearInterval(timer);
  }, [n, words]);
  const close = () => {
    if (!scene.again) send(scene.part === "intro" ? { do: "begin" } : { do: "finish", end: ending ?? undefined });
    set({ scene: null });
  };
  const next = () => {
    if (!full) setSaid(words.length);
    else if (n < lines.length - 1) setN(n + 1);
    else if (!asks) close();
  };
  const choose = (e: Ending) => {
    setEnding(e);
    setN(n + 1);
  };
  return (
    // Escape puts the story off. It waits until somebody listens to the end.
    <dialog ref={ref} className={s.scene} aria-labelledby="scene-title" data-scene={`${chapter.id}-${scene.part}`} onClose={() => set({ scene: null })}>
      <p id="scene-title" className={s.title}>{tr("Chapter {n}", { n: scene.chapter + 1 })}: {tr(chapter.title)}</p>
      <div className={s.box}>
        <span className={s.face} key={who} data-who={who} data-talks={!full || undefined}><Face who={who} size={144} /></span>
        <div className={s.talk} onClick={(e) => (e.target as HTMLElement).closest("button") || next()}>
          <h2>{tr(CAST[who].name)}<small>{tr(CAST[who].role)}</small></h2>
          <p role="status" aria-label={words}><span aria-hidden="true">{words.slice(0, said)}</span><span aria-hidden="true" className={t.unsaid}>{words.slice(said)}</span></p>
          {gift && full && (
            <div className={s.prize}>
              <Thumb id={PRIZES[scene.chapter]} />
              <span>{tr("New to build")}: <b>{tr(defOf(PRIZES[scene.chapter]).label)}</b><br />{tr("Gift: {n} mon", { n: chapter.gift + (ending ? ENDINGS[ending].gift : 0) })}</span>
            </div>
          )}
          {asks && full && (
            <div className={s.choices}>
              {(Object.keys(ENDINGS) as Ending[]).map((e) => <button key={e} type="button" data-end={e} onClick={() => choose(e)}><b>{tr(ENDINGS[e].choice)}</b><small>{tr(ENDINGS[e].about)}</small></button>)}
            </div>
          )}
          <div className={s.foot}>
            <span aria-hidden="true">{n + 1} / {lines.length}</span>
            {n < lines.length - 1 && <button type="button" data-skip="" onClick={() => (last && !ending ? setN(lines.length - 1) : close())}>{tr("Skip")}</button>}
            {!(asks && full) && <button type="button" className={s.next} data-next="" autoFocus onClick={next}>{tr(n < lines.length - 1 || !full ? "Next" : opens ? "Let us begin" : "Thank you!")}</button>}
          </div>
        </div>
      </div>
    </dialog>
  );
}

const WORLD = { home: "in Japan", moon: "in the magic world" } as const;

/** The story in the list of missions: what to do now, the fight, and the chapters to read again. */
export default function Story({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const { tale } = town;
  const chapter = STORY[tale.at];
  const [old, setOld] = useState(false);
  const begun = tale.stage === "on" || tale.stage === "done";
  const waits = tale.stage === "new" || tale.stage === "done";
  return (
    <section className={s.story} aria-label={tr("Main story")} data-stage={tale.stage}>
      <div className={s.head}>
        {chapter && <Face who={chapter.who} size={48} />}
        <div>
          <h3>{tr("Main story")}</h3>
          <p>{chapter ? `${tr("Chapter {n}", { n: tale.at + 1 })} / ${STORY.length}: ${tr(chapter.title)}` : tr("The story is told. Both worlds live in peace.")}</p>
        </div>
      </div>
      {tale.stage === "locked" && <p className={css.aside}>{tr("The story goes on when this is a {rank}.", { rank: RANKS[chapter.rank].name })}</p>}
      {waits && <button type="button" className={css.main} data-listen="" onClick={() => listen(town)}>{tr("Listen to {name}", { name: CAST[chapter.who].name })}</button>}
      {tale.stage === "on" && !tale.fighting && (
        <ul className={t.quests}>
          {tale.goals.map((g) => {
            const done = g.have >= g.need;
            const abroad = g.where && (g.where === "moon") !== (town.place === "moon");
            return (
              <li key={g.id} data-goal={g.id} data-done={done || undefined}>
                <span className={t.goal}><b>{tr(g.text, { n: g.need })}{g.where && ` (${tr(WORLD[g.where])})`}</b><span>{number(g.have)} / {number(g.need)}</span></span>
                <span className={t.bar2}><i style={{ width: `${Math.round((100 * g.have) / g.need)}%` }} /></span>
                <span className={t.gift}>{done && <><Icon name="yes" size={16} />{tr("Done")}</>}</span>
                {!done && (abroad || g.open || g.item) && (
                  <button type="button" onClick={() => {
                    if (abroad || g.open) return set({ panel: "gate", item: null });
                    showTab(g.item!);
                    set({ panel: "inventory", item: null });
                  }}>{tr(abroad ? "To the gate" : "Show me")}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {tale.fighting && (
        <>
          <div className={s.foe} role="meter" aria-label={tr("Strength of Kagero")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={tale.hp}>
            <span>{tr("Strength of Kagero")}</span><b>{tale.hp} / 100</b>
            <span className={s.life}><i style={{ width: `${tale.hp}%` }} /></span>
          </div>
          <div className={s.moves}>
            {tale.moves.map((m) => (
              <button key={m.id} type="button" data-move={m.id} disabled={m.why !== null} onClick={() => send({ do: "fight", move: m.id })}>
                <b>{tr(MOVES[m.id].name)}</b>
                <small>{m.days ? tr("Ready in {n} days", { n: m.days }) : tr(m.why ?? MOVES[m.id].about)}</small>
              </button>
            ))}
          </div>
          <p className={css.aside}>{tr("A guild, a glowing pylon and dragon riders weaken him every day. Roofs under a dome are safe.")}</p>
        </>
      )}
      {(tale.at > 0 || begun) && (
        <>
          <button type="button" className={s.again} aria-expanded={old} onClick={() => setOld(!old)}>{tr(old ? "Show less" : "Read the story again")}</button>
          {old && (
            <ul className={s.old}>
              {STORY.slice(0, tale.at + (begun ? 1 : 0)).flatMap((c, i) => (i < tale.at ? [true, false] : [true]).map((first) => (
                <li key={c.id + first}><button type="button" onClick={() => set({ scene: { chapter: i, part: first ? "intro" : "outro", again: true } })}>{i + 1}. {tr(c.title)}: {tr(first ? "beginning" : "end")}</button></li>
              )))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
