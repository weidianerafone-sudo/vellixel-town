import { TITLES, tellOf } from "../../city/favours";
import { cityItem } from "../../city/rules";
import { ANGER, STAGES } from "../../city/unrest";
import { itemFor, wishOf } from "../../city/wishes";
import { realmOf } from "../../joy/goods";
import { VOICES } from "../../city/voices";
import { signPath } from "../../engine/talk";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import { putUp } from "./site";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import Story from "./Story";
import f from "./folk.module.css";
import t from "./town.module.css";

/** The small picture of a feeling, the same as in the bubbles. */
export function Sign({ n, size = 18 }: { n: number; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">{signPath(n).map(([c, d]) => <path key={c} fill={c} d={d} />)}</svg>;
}

const build = (item: string) => {
  showTab(item);
  useIsland.getState().set({ panel: "inventory", item, erasing: false, selected: null });
};
const look = (at: number) => {
  const { set, send } = useIsland.getState();
  set({ panel: null });
  requestAnimationFrame(() => send({ do: "look", at }));
};

const MOODS: [name: string, sign: number, colour: string][] = [["Furious", 16, "#cf4035"], ["Sad", 15, "#ee7440"], ["So-so", 20, "#fdb04e"], ["Happy", 14, "#98a640"], ["Delighted", 13, "#4f9a5a"]];

function Dial({ name, value, about }: { name: string; value: number; about: string }) {
  return (
    <div className={f.dial}>
      <span>{tr(name)}</span><b>{value}</b>
      <span className={f.track} role="meter" aria-label={tr(name)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><i style={{ width: `${value}%`, background: value > 60 ? "#98a640" : value > 35 ? "#fdb04e" : "#ee7440" }} /></span>
      <small>{about}</small>
    </div>
  );
}

const STAGE_SIGN = [14, 20, 16, 16, 16];
/** How angry the town is, and what makes it so. */
function Anger({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const u = town.unrest;
  if (!u.pop) return null;
  const most = Math.max(1, ...u.causes.map((c) => c.points));
  return (
    <div className={f.anger} data-anger={u.stage}>
      <div className={f.heat}>
        <Sign n={STAGE_SIGN[u.stage]} size={27} />
        <span><b>{tr(STAGES[u.stage])}</b><small>{tr("Anger of the people")}: {u.heat} / 100</small></span>
        {u.at !== undefined && <button type="button" onClick={() => look(u.at!)}>{tr("Look")}</button>}
        {u.stage >= 3 && <button type="button" className={f.go} disabled={!town.sandbox && town.money < u.price} onClick={() => send({ do: "fix", what: "protest" })}>{tr("Listen to them")}{!town.sandbox && ` (${tr("{n} mon", { n: u.price })})`}</button>}
      </div>
      <span className={f.steps} role="meter" aria-label={tr("Anger of the people")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={u.heat}><i style={{ width: `${u.heat}%` }} /></span>
      {u.causes.length > 0 && (
        <ul className={f.causes}>
          {u.causes.map((c) => (
            <li key={c.id}>
              <span>{tr(ANGER[c.id].title)}</span>
              <span className={f.track}><i style={{ width: `${(100 * c.points) / most}%`, background: "#ee7440" }} /></span>
              {c.id === "tax" && <button type="button" onClick={() => set({ panel: "money" })}>{tr("Money book")}</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** How the people feel, what they wish for, and what they say. */
export function Feelings({ town }: { town: TownView }) {
  const { mood, life } = town;
  const all = mood.faces.reduce((a, b) => a + b, 0);
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Feelings")} data-mood="">
      <PanelHead title={tr("Feelings of the people")} />
      {!all && <p>{tr("Nobody lives here yet. Paint a zone for homes beside a road, and the first families come.")}</p>}
      {all > 0 && (
        <div className={f.faces}>
          {MOODS.map(([name, sign, colour], i) => (
            <div key={name}>
              <Sign n={sign} size={27} />
              <span className={f.column}><i style={{ height: `${Math.max(mood.faces[i] ? 6 : 0, (100 * mood.faces[i]) / Math.max(...mood.faces))}%`, background: colour }} /></span>
              <b>{number(mood.faces[i])}</b>
              <span>{tr(name)}</span>
            </div>
          ))}
        </div>
      )}
      <Anger town={town} />
      {mood.said.length > 0 && (
        <ul className={f.said}>
          {mood.said.map((q, i) => (
            <li key={i}>
              <span className={f.portrait}><Thumb id={q.key} /></span>
              <p data-mood={VOICES[q.id].mood < 0 ? "bad" : "good"}><b>{q.name}</b>{tr(VOICES[q.id].lines[q.line])}</p>
              <button type="button" onClick={() => look(q.at)}>{tr("Look")}</button>
            </li>
          ))}
        </ul>
      )}
      {mood.wishes.length > 0 && (
        <div>
          <h3>{tr("What they wish for")}</h3>
          <ul className={f.wishes}>
            {mood.wishes.slice(0, 7).map((w) => {
              const v = VOICES[w.id];
              const item = v.item && cityItem(v.item);
              const open = item && (town.sandbox || item.rank <= town.rank);
              return (
                <li key={w.id} data-wish={w.id}>
                  <Sign n={v.sign} size={27} />
                  <span><b>{tr(v.title)}</b><small>{tr("{n} people", { n: number(w.n) })}</small></span>
                  <button type="button" onClick={() => look(w.at)}>{tr("Look")}</button>
                  {open && <button type="button" className={f.go} onClick={() => build(v.item!)}>{tr("Build")}</button>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {mood.lacks.length > 0 && (
        <div>
          <h3>{tr("What is missing in town")}</h3>
          <ul className={f.wishes} data-lacks="">
            {mood.lacks.slice(0, 8).map((q) => {
              const wish = wishOf(q.id)!;
              const item = itemFor(wish, realmOf(town.place));
              return (
                <li key={q.id} data-lack={q.id}>
                  <span className={f.mini}><Thumb id={item} /></span>
                  <span><b>{tr(wish.title)}</b><small>{tr("{a} of {b}", { a: q.have, b: q.need })}</small></span>
                  <button type="button" className={f.go} onClick={() => build(item)}>{tr("Build")}</button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {mood.joys.length > 0 && (
        <div>
          <h3>{tr("What makes them happy")}</h3>
          <ul className={f.joys}>{mood.joys.slice(0, 6).map((j) => <li key={j.id}><Sign n={VOICES[j.id].sign} />{tr(VOICES[j.id].title)} <small>{number(j.n)}</small></li>)}</ul>
        </div>
      )}
      <div>
        <h3>{tr("How the town is doing")}</h3>
        <div className={f.dials}>
          <Dial name="Intelligence" value={life.wits} about={tr("Schools raise it. Shops and workshops earn {p}% more.", { p: Math.round(life.wits * 0.22) })} />
          <Dial name="Health" value={life.health} about={tr("{i} ill now, {h} healed so far", { i: number(life.ill), h: number(life.healed) })} />
          <Dial name="Safety" value={life.safety} about={tr("Homes with firemen and guards nearby")} />
          <Dial name="Cleanliness" value={life.clean} about={life.bins[1] ? tr("{f} of {n} bins are full, {h} emptied so far", { f: life.bins[0], n: life.bins[1], h: number(life.hauled) }) : tr("There are no trash bins yet")} />
        </div>
      </div>
      <dl className={t.facts}>
        <div><dt>{tr("Pay of a worker in a week")}</dt><dd>{tr("{n} mon", { n: number(life.pay) })}</dd></div>
        <div><dt>{tr("People who have died")}</dt><dd>{number(life.died)}</dd></div>
        <div><dt>{tr("Waiting for a grave")}</dt><dd>{number(life.dead)}</dd></div>
        <div><dt>{tr("Graves taken")}</dt><dd>{number(life.graves[0])} / {number(life.graves[1])}</dd></div>
        <div><dt>{tr("Rubbish on the dumps")}</dt><dd>{number(life.dump[0])} / {number(life.dump[1])}</dd></div>
      </dl>
    </section>
  );
}

/** The favours that residents ask for. */
export function Favours({ town }: { town: TownView }) {
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Requests")}>
      <PanelHead title={tr("Requests from the people")} />
      <Asked town={town} />
    </section>
  );
}

/** Who wants what, and what is there of it already. */
export function Asked({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { list, helped, title } = town.favours;
  const next = TITLES.find(([n]) => n > helped);
  return (
    <>
      <p className={css.aside}>
        {tr("Helped {n} times.", { n: helped })}{title && ` ${tr("They call you: {title}.", { title: tr(title) })}`}{next && ` ${tr("{n} more for the title \"{title}\".", { n: next[0] - helped, title: tr(next[1]) })}`}
      </p>
      {!list.length && <p>{tr("Nobody needs anything now. Somebody will knock at your door soon.")}</p>}
      <ul className={f.asks}>
        {list.map((q) => {
          const a = tellOf(q);
          const act = "act" in a ? a.act : undefined;
          const ready = q.have >= q.want;
          const item = q.item && cityItem(q.item);
          const what = q.what && tr(q.what);
          return (
            <li key={q.id} data-favour={q.kind} data-done={ready || undefined}>
              <span className={f.portrait}><Thumb id={q.face} /></span>
              <div className={f.words}>
                <h3>{q.kind === "wish" || q.kind === "need" ? tr("{name} wants: {title}", { name: q.name, title: tr(a.title, { what: what ?? "" }) }) : tr(a.title)}</h3>
                <p>{q.kind !== "wish" && q.kind !== "need" && <b>{q.name}</b>}{tr(ready ? a.thanks : a.text, { n: q.want, what: what ?? "" })}</p>
              </div>
              {!ready && q.want > 1 && !act && <span className={t.bar2}><i style={{ width: `${(100 * q.have) / q.want}%` }} /></span>}
              <div className={f.foot}>
                {q.gift > 0 && <span className={t.gift}><Icon name="coin" size={16} />{number(q.gift)}</span>}
                {!ready && <small>{q.want > 1 && !act && `${q.have} / ${q.want}. `}{tr("{n} days left", { n: Math.max(0, q.until - (town.life.day)) })}</small>}
                <span className={f.gap} />
                {!ready && <button type="button" onClick={() => look(q.kind === "pet" && q.on ? q.at + 3 : q.at)}>{tr("Look")}</button>}
                {!ready && act && !q.on && <button type="button" className={f.go} data-accept="" onClick={() => { send({ do: "accept", id: q.id }); if (q.kind === "pet") look(q.at); }}>{tr(act)}</button>}
                {!ready && q.kind === "feast" && <button type="button" className={f.go} onClick={() => useIsland.getState().set({ panel: "money" })}>{tr("Money book")}</button>}
                {!ready && item && (town.sandbox || item.rank <= town.rank) && <button type="button" className={f.go} data-site="" onClick={() => putUp(q.item!, q.at)}>{tr("Show the place")}</button>}
                {ready && <button type="button" className={f.take} data-thank="" onClick={() => send({ do: "thank", id: q.id })}>{tr(q.gift ? "Take the gift" : "You are welcome")}</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function StoryBook({ town }: { town: TownView }) {
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Main story")}>
      <PanelHead title={tr("Main story")} />
      <Story town={town} />
    </section>
  );
}
