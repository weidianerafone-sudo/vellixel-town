import { tr } from "../i18n";
import { useEffect, useRef } from "react";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import Icon from "./Icon";
import c from "./person.module.css";
import { showTab } from "./town/BuildMenu";
import { Sign } from "./town/Folk";
import { picture } from "./thumb";

const ROOM = 72;
const mind = (n: number) => (n < 20 ? "Furious" : n < 40 ? "Sad" : n < 60 ? "So-so" : n < 80 ? "Happy" : "Delighted");

/** As large as whole pixels allow. */
function Portrait({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const img = picture(id, ROOM);
    [el.width, el.height] = [img.width, img.height];
    const scale = Math.max(1, Math.floor(Math.min(ROOM / img.width, (ROOM + 20) / img.height)));
    [el.style.width, el.style.height] = [`${img.width * scale}px`, `${img.height * scale}px`];
    el.getContext("2d")!.putImageData(img, 0, 0);
  }, [id]);
  return <canvas ref={ref} aria-hidden="true" />;
}

/** Who was clicked on the street: name, trade, home, and what is on their mind. */
export default function PersonCard() {
  const p = useIsland((s) => s.person);
  const follow = useIsland((s) => s.follow);
  const walks = useIsland((s) => s.walks);
  const { set, send } = useIsland.getState();
  if (!p) return null;
  const help = () => {
    showTab(p.item!);
    set({ person: null, panel: "inventory", item: p.item!, erasing: false, selected: null });
  };
  return (
    <section className={`${css.panel} ${c.person}`} aria-label={tr("Resident")} data-person="">
      <div className={css.top}>
        <h2>{p.name}</h2>
        <button type="button" className={css.shut} aria-label={tr("Let go")} onClick={() => set({ person: null })}><Icon name="close" size={16} /></button>
      </div>
      <div className={c.who}>
        <span className={c.face}><Portrait id={`${p.key}#${p.variant}`} /></span>
        <dl>
          <div><dt>{tr("Job")}</dt><dd>{tr(p.job)}</dd></div>
          {p.home && <div><dt>{tr("Home")}</dt><dd>{p.home.given ?? tr(p.home.name)}</dd></div>}
          {p.mood !== undefined && <div><dt>{tr("Mood")}</dt><dd>{tr(mind(p.mood))} ({p.mood})</dd></div>}
        </dl>
      </div>
      <p className={c.says} data-mood={p.feels < 0 ? "bad" : "good"}><Sign n={p.sign} size={27} /><span>{tr(p.line)}</span></p>
      {p.wish && <p className={css.aside}>{tr("Wishes for: {what}", { what: tr(p.wish) })}</p>}
      <div className={css.actions}>
        {p.item && <button type="button" className={css.main} data-help="" onClick={help}><Icon name="box" size={16} /> {tr("Build")}</button>}
        {walks && <button type="button" data-follow="" aria-pressed={follow} onClick={() => send({ do: "follow", on: !follow })}><Icon name="walk" size={16} /> {tr(follow ? "Stop following" : "Walk along")}</button>}
        {p.home && <button type="button" onClick={() => send({ do: "find", at: p.home!.at })}><Icon name="home" size={16} /> {tr("See home")}</button>}
      </div>
    </section>
  );
}
