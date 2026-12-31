import { useEffect, useRef, useState } from "react";
import { cardNow } from "../../city/eras";
import { GUIDE } from "../../city/guide";
import type { Cause } from "../../city/unrest";
import type { EventKind } from "../../city/state";
import { tellOf } from "../../city/favours";
import { cityItem } from "../../city/rules";
import { TRADERS } from "../../city/market";
import { CAST, STORY } from "../../city/story";
import { number, tr } from "../../i18n";
import { realmOf } from "../../joy/goods";
import { useOptions } from "../../state/options";
import { useIsland, type TownView } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import { showTab, useTab } from "./BuildMenu";
import { Thumb } from "../Inventory";
import { putUp } from "./site";
import Face from "./Faces";
import Fox from "./Fox";
import Pointer from "./Pointer";
import { onSpot } from "../../city/desk";
import { leadTo, Notices } from "./Alarm";
import { useTight } from "../tight";
import { listen } from "./Story";
import t from "./town.module.css";

/** What Kon says at each step: first why, and then what to do with the tool in hand. */
const TALK: Record<(typeof GUIDE)[number]["id"], { text: string; hold?: string }> = {
  look: { text: "Hello, I am Kon! This whole island is yours. Drag it to look around, and pinch or scroll to zoom." },
  road: { text: "Everything starts with a road. Take the dirt path from the build menu.", hold: "Now drag along the glowing tiles. My hand shows you how." },
  home: { text: "People want to live here. Take the zone for homes.", hold: "Drag over the glowing field. You only paint the plot: people build the houses themselves." },
  fast: { text: "The first families are coming. Press 4x and watch their houses go up." },
  well: { text: "Homes need water to grow. Take a well from the services.", hold: "Put it on the glowing tile. The ring shows how far it reaches." },
  pause: { text: "Need time to think? Press the large button to stop the days. You can go on building meanwhile." },
  shop: { text: "People like to shop. Take the zone for shops.", hold: "Drag over the glowing field. The pale shops show what will fit there." },
  tax: { text: "Taxes pay for all of this. Open the money book and move the tax a little." },
};

const TEXT: Partial<Record<EventKind, [text: string, act: string]>> = {
  fire: ["A building is burning.", "Pay firemen"],
  typhoon: ["Storm damage: {n} buildings work at half strength.", "Repair all"],
  harvest: ["Poor harvest: the fields give a third for {d} more days.", "Buy rice"],
  festival: ["Festival: {d} more days of joy.", ""],
  quake: ["Earthquake damage: {n} buildings work at half strength.", "Repair all"],
  flood: ["Flood damage: {n} buildings work at half strength.", "Repair all"],
  meteor: ["A star fell on the town and damaged {n} buildings.", "Repair all"],
  sick: ["Many people are ill for {d} more days.", "Call doctors"],
  visitor: ["A hollow ship floats over the town.", ""],
  rift: ["A rift is open and monsters come out.", "Pay mages"],
  storm: ["Mana storm: mills and the gate stand still for {d} days.", ""],
  dragon: ["A wild dragon circles over the great houses.", "Give it gold"],
  lord: ["Great guests come in {d} days: {b} of {m} beds are ready.", ""],
  protest: ["The people stand in the square and call for you.", "Listen to them"],
  leak: ["Mana leaks, and things float in the air.", "Seal it"],
};
/** What stands on the signs of the crowd. */
export const PLACARD: Record<Cause, string> = {
  tax: "Protest in the square: \"Lower the tax!\"", rice: "Protest in the square: \"We want rice!\"", water: "Protest in the square: \"We want water!\"", work: "Protest in the square: \"We want work!\"",
  trash: "Protest in the square: \"Clean our streets!\"", crowd: "Protest in the square: \"Better roads!\"", gloom: "Protest in the square: \"Look after us!\"",
};
const MENDED: EventKind[] = ["typhoon", "quake", "flood", "meteor"];
const SIGN: Partial<Record<EventKind, IconName>> = { fire: "fire", sick: "heart", festival: "note", typhoon: "storm", quake: "storm", flood: "storm", storm: "storm", meteor: "storm", rift: "gate", protest: "people", leak: "gate", dragon: "fire", lord: "people" };

/** What an event says to the mayor, what can be done, and its picture. */
export function eventText(e: TownView["events"][number], town: TownView): { text: string; act: string; icon: IconName } {
  const [first, act] = TEXT[e.kind] ?? ["", ""];
  const text = e.kind === "lord" && !e.way ? "The great guests stay {d} more days." : e.fields ? (e.lots ? "{n} buildings are damaged, and {f} fields lie under mud." : "{f} fields lie under mud.") : first;
  return { text: tr(e.kind === "protest" && town.unrest.causes[0] ? PLACARD[town.unrest.causes[0].id] : text, { n: e.lots, d: e.way || e.days, f: e.fields ?? 0, b: town.beds, m: e.need ?? 0 }), act, icon: SIGN[e.kind] ?? "sun" };
}

/** Puts what the lesson is about in the hand, or opens its panel. */
export const teachMe = (town: TownView) => {
  const { set } = useIsland.getState();
  const { lesson } = town;
  if (!lesson) return;
  if (lesson.item) {
    showTab(lesson.item);
    set({ panel: "inventory", item: lesson.item, erasing: false, selected: null });
  } else if (lesson.open === "fish") {
    set({ panel: null, item: null, erasing: false, selected: null });
    useIsland.getState().send({ do: "fish" });
  } else if (lesson.open) set({ panel: lesson.open, item: null, erasing: false, selected: null });
};

const showMe = (item?: string, open?: "money" | "gate" | "mood") => {
  const { set } = useIsland.getState();
  if (item) {
    showTab(item);
    set({ panel: "inventory", item: null, erasing: false, selected: null });
  } else if (open) set({ panel: open, item: null, erasing: false, selected: null });
};

/** Kon stands beside the island, says one thing at a time and points at the button or the ground that it is about. */
function Guide({ step: n }: { step: number }) {
  const { draft, item: held, panel, speed, send, set } = useIsland();
  const { tab } = useTab();
  const step = GUIDE[n];
  const talk = TALK[step.id];
  const holds = !!step.item && held === step.item;
  const waits = holds && !!draft?.ok;
  const text = tr(waits ? "Looks good! Press the green tick to build it. The red cross takes it back." : holds && talk.hold ? talk.hold : talk.text);
  const [said, setSaid] = useState(0);
  useEffect(() => {
    if (useIsland.getState().still) return setSaid(text.length);
    setSaid(0);
    const timer = setInterval(() => setSaid((v) => (v >= text.length ? (clearInterval(timer), v) : v + 2)), 24);
    return () => clearInterval(timer);
  }, [text]);
  const at: string[] = [];
  if (waits) at.push('[data-do="yes"]');
  else if (step.item && !holds) at.push(panel !== "inventory" ? 'nav [data-opens="inventory"]' : cityItem(step.item)!.tab === tab ? `[data-item="${step.item}"]` : `#tab-${cityItem(step.item)!.tab}`);
  else if (step.id === "fast") at.push('[data-speed="3"]', "[data-pace]");
  else if (step.id === "pause") at.push('[data-speed="0"]');
  else if (step.id === "tax") at.push(panel === "money" ? 'input[type="range"]' : 'header [data-opens="money"]');
  // The lesson about speed needs the days to run.
  useEffect(() => {
    if (step.id === "pause" && !useIsland.getState().speed) set({ speed: 1 });
  }, [step.id, set]);
  return (
    <>
      <section className={t.guide} aria-label={tr("Guide")} data-step={step.id}>
        <span className={t.fox} data-talks={said < text.length || undefined}><Fox /></span>
        <div className={t.talk}>
          <p role="status" aria-label={text}><span aria-hidden="true">{text.slice(0, said)}</span><span aria-hidden="true" className={t.unsaid}>{text.slice(said)}</span></p>
          <div className={t.steps}>
            <span className={t.dots} role="img" aria-label={tr("Step {n} of {m}", { n: n + 1, m: GUIDE.length })}>{GUIDE.map((s, i) => <i key={s.id} data-state={i < n ? "done" : i === n ? "now" : undefined} />)}</span>
            {step.item && !holds && panel !== "inventory" && <button type="button" className={t.go} onClick={() => showMe(step.item)}>{tr("Show me")}</button>}
            <button type="button" onClick={() => send({ do: "skip" })}>{tr("Skip guide")}</button>
          </div>
        </div>
      </section>
      {at.length > 0 && !(step.id === "fast" && speed > 1) && <Pointer at={at} />}
    </>
  );
}

/** A lesson of Kon: why, how much is done, and what to press or click right now, with an arrow at it. */
function Teach({ town, lesson }: { town: TownView; lesson: NonNullable<TownView["lesson"]> }) {
  const { draft, item: held, panel, send } = useIsland();
  const { tab } = useTab();
  const card = lesson.item ? cityItem(lesson.item) : undefined;
  // Only Japan changes with the ages.
  const age = realmOf(town.place) === 1 ? town.era.now : 0;
  const name = card ? tr(cardNow(card.id, age).label ?? card.label) : "";
  const holds = !!card && held === card.id;
  const line = !!card?.id.startsWith("line.");
  const drags = !!card && (card.each || card.id.startsWith("rail."));
  const at: string[] = [];
  let now = "";
  if (card && holds && draft?.ok) [now] = [tr("Now press the green tick"), at.push('[data-do="yes"]')];
  else if (holds) now = line ? tr(draft ? "Click where it stops next" : "Click the first glowing place, then the second") : tr(drags ? "Drag it over the ground" : "Click the glowing place on the island");
  else if (card && panel !== "inventory") [now] = [tr("Press {name}", { name: tr("Build") }), at.push('nav [data-opens="inventory"]')];
  else if (card && card.tab !== tab) [now] = [tr("Open the tab {name}", { name: tr(card.tab) }), at.push(`[id="tab-${card.tab}"]`)];
  else if (card) [now] = [tr("Pick the card {name}", { name }), at.push(`#cards [data-item="${card.id}"]`)];
  else if (lesson.open === "fish") now = tr("Tap the fish that leap out of the water");
  else if (lesson.open && panel !== lesson.open) [now] = [tr("Press the button with the arrow"), at.push(`aside [data-opens="${lesson.open}"]`, `[data-opens="${lesson.open}"]`, `[data-room="${lesson.open}"]`, 'nav [data-opens="menu"]', 'nav [data-opens="hall"]')];
  return (
    <>
      <div className={`${t.line} ${t.teach}`} role="status" data-lesson={lesson.id}>
        <span className={t.kon}><Fox size={36} /></span>
        <span>
          <b>{tr(lesson.name)} {lesson.at + 1}/{lesson.of}</b> {tr(lesson.text)}{lesson.need > 1 && ` (${lesson.have}/${lesson.need})`}
          {now && <em className={t.next} data-next="">{now}</em>}
        </span>
        {!holds && <button type="button" className={t.go} data-teach="" onClick={() => teachMe(town)}>{card ? tr("Build") : tr("Open")}</button>}
        <button type="button" aria-label={tr("End the lesson")} title={tr("End the lesson")} onClick={() => send({ do: "learn", id: null })}><Icon name="close" size={16} /></button>
      </div>
      {at.length > 0 && <Pointer at={at} />}
    </>
  );
}

/** What one resident wants, how much of it is there, and the gift for it. */
function Ask({ q, town, build }: { q: TownView["favours"]["list"][number]; town: TownView; build: (item: string) => void }) {
  const { set, send } = useIsland.getState();
  const a = tellOf(q);
  const ready = q.have >= q.want;
  const act = "act" in a ? a.act : undefined;
  const item = q.item && cityItem(q.item);
  const what = q.what ? tr(q.what) : "";
  const wants = q.kind === "wish" || q.kind === "need";
  const title = tr(a.title, { what });
  return (
    <div className={t.line} role="status" data-ask={q.id}>
      <span className={t.kon}><i className={t.who}><Thumb id={q.face} /></i></span>
      <span>
        <b>{wants ? tr("{name} wants: {title}", { name: q.name, title }) : `${q.name}: ${title}`}{q.want > 1 && !act && ` (${q.have}/${q.want})`} </b>
        {tr(ready ? a.thanks : a.text, { n: q.want, what })}
      </span>
      {ready
        ? <button type="button" className={t.go} data-gift="" onClick={() => send({ do: "thank", id: q.id })}>{q.gift ? `+${number(q.gift)}` : tr("You are welcome")}</button>
        : act && !q.on
          ? <button type="button" className={t.go} onClick={() => send({ do: "accept", id: q.id })}>{tr(act)}</button>
          : item && (town.sandbox || item.rank <= town.rank)
            ? <button type="button" className={t.go} data-site="" onClick={() => build(q.item!)}>{tr("Show the place")}</button>
            : <button type="button" className={t.go} onClick={() => send({ do: "look", at: q.at })}>{tr("Look")}</button>}
      <button type="button" aria-label={tr("All wishes")} title={tr("All wishes")} onClick={() => set({ panel: "favours", item: null, erasing: false, selected: null })}><Icon name="ask" size={16} />{town.favours.list.length}</button>
    </div>
  );
}

/** The guide for new players, then the one thing that the town needs most, and whatever is happening. */
export default function Advice({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const help = (item?: string, open?: "money" | "gate" | "mood", at?: number) => {
    if (item) {
      showTab(item);
      set({ panel: "inventory", item, erasing: false, selected: null });
    } else if (open) set({ panel: open, item: null, erasing: false, selected: null });
    // The menu has to be there first: the view keeps clear of it.
    if (at !== undefined) requestAnimationFrame(() => send({ do: "look", at }));
  };
  const [all, setAll] = useState(false);
  // A phone shows one message, and how many more there are.
  const tight = useTight();
  const news = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(0);
  useIsland((s) => s.alarms.length);
  useEffect(() => setLines(news.current?.querySelectorAll(":scope > [data-notice], :scope > [role=status]").length ?? 0));
  const tips = useOptions((s) => s.tips);
  const guided = town.guide >= 0 && town.guide < GUIDE.length;
  const { advice } = town;
  const ask = advice.ask === undefined ? undefined : town.favours.list.find((q) => q.id === advice.ask);
  // The newest first, and only two of them, so that a bad day does not hide the town.
  const events = town.events.filter((e) => TEXT[e.kind] && e.kind !== "fire" && !(MENDED.includes(e.kind) && !e.lots && !e.fields) && !(e.kind === "lord" && e.handled) && !(e.kind === "rift" && e.handled) && !(e.kind === "dragon" && e.handled) && !(e.kind === "harvest" && e.handled)).reverse();
  return (
    <div ref={news} className={t.news} data-news="" data-one={(tight && !all) || undefined}>
      <Notices />
      {(all || tight ? events : events.slice(0, 2)).map((e) => {
        if (e.boss)
          return (
            <div key="boss" className={`${t.line} ${t.alarm}`} role="status" data-boss="">
              <span className={t.kon}><Face who="kagero" size={36} /></span>
              <span>{tr("Kagero circles over the town. Strength: {n} of 100", { n: town.tale.hp })}</span>
              <button type="button" className={t.go} onClick={() => set({ panel: "story", item: null, erasing: false, selected: null })}>{tr("Fight")}</button>
              {e.at !== undefined && <button type="button" onClick={() => send({ do: "look", at: e.at! })}>{tr("Look")}</button>}
            </div>
          );
        const { text, act, icon } = eventText(e, town);
        const lord = e.kind === "lord";
        const beds = lord && !!e.way && town.beds < (e.need ?? 0);
        return (
          <div key={e.kind} className={`${t.line} ${e.kind === "festival" || e.kind === "visitor" || (lord && !beds) ? "" : t.alarm}`} role="status">
            <Icon name={icon} size={16} />
            <span>{text}</span>
            {beds && <button type="button" className={t.go} onClick={() => help(`craft.${realmOf(town.place)}.inn`)}>{tr("Build an inn")}</button>}
            {act && !e.handled && !onSpot(e) && <button type="button" className={t.go} disabled={!town.sandbox && town.money < e.price} onClick={() => send({ do: "fix", what: e.kind })}>{tr(act)}{!town.sandbox && ` (${tr("{n} mon", { n: e.price })})`}</button>}
            {onSpot(e) ? <button type="button" className={t.go} data-lead={e.kind} onClick={() => leadTo(`e.${e.kind}`)}>{tr("Look")}</button> : e.at !== undefined && <button type="button" onClick={() => send({ do: "look", at: e.at! })}>{tr("Look")}</button>}
          </div>
        );
      })}
      {!tight && events.length > 2 && <button type="button" className={`${t.line} ${t.rest}`} aria-expanded={all} onClick={() => setAll(!all)}>{all ? tr("Show less") : tr("{n} more", { n: events.length - 2 })}</button>}
      {!guided && town.civic.file && (
        <div className={t.line} role="status" data-filed="">
          <Icon name="scroll" size={16} />
          <span><b>{tr(town.civic.file.who)}:</b> {tr(town.civic.file.title)}</span>
          <button type="button" className={t.go} onClick={() => set({ panel: "talk", item: null, erasing: false, selected: null })}>{tr("Read")}</button>
        </div>
      )}
      {!guided && town.civic.cult > 30 && (
        <div className={`${t.line} ${t.alarm}`} role="status" data-cult="">
          <Icon name="fire" size={16} />
          <span>{tr("Hooded people of the Black Candle win over homes that have no place to pray.")}</span>
          <button type="button" className={t.go} onClick={() => help("decor.hokora")}>{tr("Build")}</button>
        </div>
      )}
      {!guided && town.lesson && <Teach town={town} lesson={town.lesson} />}
      {!guided && tips && !town.lesson && ask && <Ask q={ask} town={town} build={(item) => putUp(item, ask.at)} />}
      {!guided && tips && !town.lesson && !ask && (
        <div className={t.line} role="status">
          <span className={t.kon}>{advice.face ? <i className={t.who}><Thumb id={advice.face} /></i> : <Fox size={36} />}</span>
          <span>{advice.title && <b>{tr("Residents want: {title}", { title: tr(advice.title) })} </b>}{tr(advice.text, advice.with)}</span>
          {advice.learn && <button type="button" className={t.go} data-learn={advice.learn} onClick={() => send({ do: "learn", id: advice.learn! })}>{tr("Learn")}</button>}
          {(advice.item || advice.open || advice.at !== undefined) && (
            <button type="button" className={t.go} onClick={() => help(advice.item, advice.open, advice.at)}>{advice.item ? tr("Build") : tr("Look")}</button>
          )}
        </div>
      )}
      {!guided && (town.tale.stage === "new" || town.tale.stage === "done") && (
        <div className={`${t.line} ${t.tale}`} role="status" data-tale="">
          <span className={t.kon}><Face who={STORY[town.tale.at].who} size={36} /></span>
          <span>{tr("{name} wants to talk to you.", { name: CAST[STORY[town.tale.at].who].name })}</span>
          <button type="button" className={t.go} data-listen="" onClick={() => listen(town)}>{tr("Listen")}</button>
        </div>
      )}
      {town.market.ship && !guided && !town.market.auto && town.market.ship.wants.some((w) => w.left && town.market.stock[w.cargo] >= 1) && (
        <div className={t.line} role="status" data-trader="">
          <Icon name="ship" size={16} />
          <span>{tr("{who}: buys your goods for {n} more days.", { who: tr(TRADERS[town.market.realm].name), n: town.market.ship.days })}</span>
          <button type="button" className={t.go} onClick={() => set({ panel: "market", item: null, erasing: false, selected: null })}>{tr("Sell")}</button>
        </div>
      )}
      {tight && !guided && lines > 1 && <button type="button" className={`${t.line} ${t.rest}`} data-rest="" aria-expanded={all} onClick={() => setAll(!all)}>{all ? tr("Show less") : tr("{n} more", { n: lines - 1 })}</button>}
      {guided && <Guide step={town.guide} />}
    </div>
  );
}
