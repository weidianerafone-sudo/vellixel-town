import Hunt from "./Hunt";
import Joy from "./Joy";
import PersonCard from "./PersonCard";
import Seasons from "./town/Seasons";
import { AbyssPanel, FreeSub } from "./town/Abyss";
import { useEffect, useState, type CSSProperties } from "react";
import { isCrop, itemOf } from "../art/catalog";
import { planOf } from "../world/plans";
import { cityItem, LEAST, zoneOf } from "../city/rules";
import { GUIDE } from "../city/guide";
import { tr } from "../i18n";
import { roomy, useOptions } from "../state/options";
import { MAX_BRUSH, SUNRISE, toggleMotion, useIsland, ZOOMS, type Panel } from "../state/store";
import type { Plain } from "../world/plain";
import Ask, { type Question } from "./Ask";
import css from "./hud.module.css";
import t from "./town/town.module.css";
import DraftBar, { SizeTip } from "./DraftBar";
import Icon, { type IconName } from "./Icon";
import { InstallHelp } from "./Install";
import Inventory from "./Inventory";
import IslandPanel from "./IslandPanel";
import Settings from "./Settings";
import PhoneMenu, { useWaiting } from "./PhoneMenu";
import Plans from "./Plans";
import { useTight } from "./tight";
import SkyPanel from "./SkyPanel";
import SoundPanel from "./SoundPanel";
import Advice from "./town/Advice";
import Aim, { Help } from "./town/Aim";
import Prize from "./town/Prize";
import BuildMenu, { Price } from "./town/BuildMenu";
import MiniMap from "./MiniMap";
import Layers from "./town/Layers";
import LotCard from "./town/LotCard";
import ZoneBar from "./town/ZoneBar";
import GatePanel, { FreeGate } from "./town/GatePanel";
import Chronicle from "./town/Chronicle";
import Circle from "./town/Circle";
import Market from "./town/Market";
import Hall from "./town/Hall";
import MoneyBook from "./town/MoneyBook";
import { Dawn, Eras } from "./town/Eras";
import Travel from "./town/Travel";
import Worlds from "./Worlds";
import { FreeRocket, Heaven, Sunrise } from "./town/Heaven";
import Promotion from "./town/Promotion";
import Quests from "./town/Quests";
import { Scene } from "./town/Story";
import { Feelings, Favours, StoryBook } from "./town/Folk";
import { FreeBar, FreeEras } from "./FreeTime";
import Services from "./town/Services";
import Side from "./town/Side";
import Region from "./town/Region";
import Rules from "./town/Rules";
import Stats from "./town/Stats";
import Talk from "./town/Talk";
import { CallBox, Danger } from "./town/Alarm";
import TopBar from "./town/TopBar";
import Trouble from "./town/Trouble";
import Welcome from "./town/Welcome";

function Tool(p: { icon: IconName; label: string; keys?: string; on?: boolean; disabled?: boolean; opens?: Panel; className?: string; badge?: number; act: () => void }) {
  return (
    <button type="button" className={`${css.tool} ${p.className ?? ""}`} data-opens={p.opens} aria-label={tr(p.label)} title={p.keys ? `${tr(p.label)} (${p.keys})` : tr(p.label)} aria-pressed={p.on} disabled={p.disabled} onClick={p.act}>
      <Icon name={p.icon} />
      {!!p.badge && <i className={css.badge}>{p.badge}</i>}
    </button>
  );
}

function Brush() {
  const brush = useIsland((s) => s.brush);
  const { set } = useIsland.getState();
  return (
    <span className={css.brush} role="group" aria-label={tr("Brush size")}>
      <button type="button" aria-label={tr("Smaller brush")} disabled={brush <= 1} onClick={() => set({ brush: brush - 1 })}><Icon name="minus" size={16} /></button>
      <output aria-label={tr("Brush size")}>{brush}</output>
      <button type="button" aria-label={tr("Larger brush")} disabled={brush >= MAX_BRUSH} onClick={() => set({ brush: brush + 1 })}><Icon name="plus" size={16} /></button>
    </span>
  );
}

/** Blocks of one size keep both sides of a street alike, and a road can have two rows. */
function Sizes({ item }: { item: string }) {
  const { block, twin, lanes, set } = useIsland();
  const zone = zoneOf(item);
  if (zone) {
    const least = LEAST[zone];
    return (
      <span className={css.sizes} role="group" aria-label={tr("Size of the plots")} data-sizes="">
        {[0, 2, 3, 4].filter((n) => !n || n >= least).map((n) => <button key={n} type="button" data-block={n} aria-pressed={n ? block > 0 && Math.max(block, least) === n : !block} onClick={() => set(n ? { block: n } : { block: 0, twin: null })}>{n ? `${n} x ${n}` : tr("Free size")}</button>)}
        <button type="button" data-twin={twin ?? ""} aria-pressed={!!twin} title={tr("Lays the same block across a road of two rows")} onClick={() => set(twin ? { twin: null } : { twin: "x", block: block || Math.max(3, least) })}><Icon name="twin" size={16} />{tr("Both sides")}</button>
        {twin && <button type="button" data-way="" title={`${tr("Turn")} (R)`} aria-label={tr("Turn")} onClick={() => useIsland.getState().send({ do: "turn" })}><Icon name="turn" size={16} /></button>}
      </span>
    );
  }
  if (cityItem(item)?.tab !== "Roads" || item === "ground.deck" || item === "ground.rail" || item === "ground.lane") return null;
  return (
    <span className={css.sizes} role="group" aria-label={tr("Rows of the road")} data-sizes="">
      {([1, 2] as const).map((n) => <button key={n} type="button" data-lanes={n} aria-pressed={lanes === n} onClick={() => set({ lanes: n })}>{tr(n === 1 ? "1 row" : "2 rows")}</button>)}
    </span>
  );
}

/** Pictures a second, as the screen gets them. */
function Counter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let [run, count, since] = [0, 0, performance.now()];
    let frame = useIsland.getState().frames?.() ?? 0;
    const step = (now: number) => {
      run = requestAnimationFrame(step);
      count = (useIsland.getState().frames?.() ?? 0) - frame;
      if (now - since < 1000) return;
      setN(Math.round((count * 1000) / (now - since)));
      [frame, since] = [frame + count, now];
    };
    run = requestAnimationFrame(step);
    return () => cancelAnimationFrame(run);
  }, []);
  return <output className={css.counter} aria-label={tr("Pictures a second")}>{n} fps</output>;
}

/** Rooms of the town hall. */
const HALL: Panel[] = ["hall", "stats", "rules", "trouble", "gate", "region", "market", "circle", "annals"];

const coarse = () => matchMedia("(pointer: coarse)").matches;

/** Says what a click will do with the tool in hand. */
function Hint({ askClear, askFlat }: { askClear: () => void; askFlat: () => void }) {
  const { draft, moving, item: id, erasing, selected, panel, notice, mode, quote, set, send } = useIsland();
  const priced = mode === "city" ? cityItem(id) : undefined;
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    setShown(notice.text);
    const t = setTimeout(() => setShown(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  const item = itemOf(id);
  const turn = <button type="button" onClick={() => send({ do: "turn" })}><Icon name="turn" size={16} /> {tr("Turn")}</button>;
  const end = (label: string, act: () => void) => <button type="button" aria-label={label} onClick={act}><Icon name="close" size={16} /></button>;
  let bar = null;
  const plan = planOf(id);
  if (plan) bar = <><span>{tr("{name}: drag to move it, then press the green tick", { name: plan.label })}</span>{end(tr("Put it back"), () => send({ do: "discard" }))}</>;
  else if (mode === "city") {
    if (erasing) bar = <><span>{tr("Click a building, or drag over an area to clear it")}</span><button type="button" onClick={askFlat}><Icon name="plain" size={16} /> {tr("Flatten all")}</button>{end(tr("Put the eraser away"), () => set({ erasing: false }))}</>;
    else if (priced && moving) bar = <span>{tr("{name}: drag to move it, then press the green tick", { name: priced.label })}</span>;
    else if (priced) bar = <><span>{tr(priced.label)} <Price item={priced} />{!(quote && priced.each) && (priced.about || priced.each) && <small> {tr(priced.each ? (coarse() ? "Drag to paint. Two fingers move the island." : "Drag to paint. The right button moves the island.") : priced.about!)}</small>}</span>{priced.each && <Sizes item={priced.id} />}{draft && priced.each && priced.tab !== "Roads" && <small data-tip="">{tr("Pull a corner to change the size")}</small>}{!draft && <>{!priced.each && turn}{end(tr("Put it back"), () => set({ item: null }))}</>}</>;
  } else if (erasing)
    bar = <><span>{tr("Click or sweep to take away")}</span><Brush /><button type="button" onClick={askClear}><Icon name="bin" size={16} /> {tr("Delete all")}</button><button type="button" onClick={askFlat}><Icon name="plain" size={16} /> {tr("Flatten all")}</button>{end(tr("Put the eraser away"), () => set({ erasing: false }))}</>;
  else if (item && ("ground" in item || isCrop(item.id))) bar = <><span>{tr("Drag to use {name}", { name: item.label })}</span><Brush />{!draft && end(tr("Put it back"), () => set({ item: null }))}</>;
  else if (item) bar = <><span>{tr(draft ? "{name}: drag to move it, then press the green tick" : "Click to place {name}", { name: item.label })}</span>{!draft && <>{turn}{end(tr("Put it back"), () => set({ item: null }))}</>}</>;
  else if (selected)
    bar = <><span>{tr("{name}: drag to move", { name: selected.label })}</span>{selected.way && <button type="button" className={css.main} onClick={() => set({ panel: selected.way!, selected: null })}><Icon name={selected.way === "gate" ? "gate" : selected.way === "abyss" ? "sub" : "rocket"} size={16} /> {tr(selected.way === "gate" ? "Enter the gate" : selected.way === "abyss" ? "Board the submarine" : "Board the rocket")}</button>}{turn}<button type="button" onClick={() => send({ do: "remove" })}><Icon name="bin" size={16} /> {tr("Remove")}</button>{end(tr("Let go"), () => set({ selected: null }))}</>;
  else if (panel === "inventory") bar = <span>{tr("Drag a card onto the island, or click something there to move it")}</span>;
  return (
    <>
      <p role="status" className={shown ? css.notice : css.hidden}>{shown}</p>
      {bar && <div data-hint="" className={css.hint}>{bar}</div>}
    </>
  );
}

export default function Hud() {
  const { panel, erasing, canUndo, canRedo, count, zoom, widest, mode, town, selected, zoning, promoted, dawn, scene, welcome, curtain, set, send } = useIsland();
  const { ui: size, map, counter } = useOptions();
  const ui = roomy() ? size : Math.min(1, size);
  const [starting, setStarting] = useState(false);
  const time = useIsland((s) => s.time);
  const clear = useIsland((s) => s.clear);
  const person = useIsland((s) => s.person);
  const city = mode === "city" && town;
  const [question, setQuestion] = useState<Question | null>(null);
  const open = (p: Panel) => {
    // In a town the thing in hand stays there when its menu closes.
    if (city && panel === p) set({ panel: null });
    else set({ panel: panel === p ? null : p, erasing: false, ...(city ? { selected: null, item: null } : {}) });
  };
  const guided = !!city && city.guide >= 0 && city.guide < GUIDE.length;
  // On a phone the columns at the sides step back while something is built.
  const building = useIsland((s) => !s.panel && (!!s.draft || !!s.quote || !!zoneOf(s.item ?? "") || cityItem(s.item ?? "")?.tab === "Roads"));
  const calling = useIsland((s) => !!s.call || !!s.aiming);
  const askClear = () =>
    setQuestion({
      title: tr("Delete all"),
      text: tr("The ground stays as it is. Undo brings everything back."),
      answers: [
        { label: tr("What I placed ({n})", { n: count.mine }), disabled: !count.mine, act: () => send({ do: "clear", what: "mine" }) },
        { label: tr("Everything on the island ({n})", { n: count.all }), disabled: !count.all, act: () => send({ do: "clear", what: "all" }) },
      ],
    });
  const flat = (what: Plain) => {
    set({ panel: null, erasing: false });
    send({ do: "flatten", what });
  };
  const askFlat = () =>
    setQuestion({
      title: tr("Flatten the island"),
      text: city ? tr("Trees, rocks and hills go in one step. Buildings and roads stay. This cannot be undone.") : tr("Everything becomes level ground in one step. Undo brings it back."),
      answers: [
        { label: tr("Trees, rocks and hills"), act: () => flat("hills") },
        { label: tr("Lakes and rivers too"), act: () => flat("water") },
        ...(city ? [] : [{ label: tr("Clear everything, only flat grass"), act: () => flat("bare") }]),
      ],
    });
  const askNew = () => setStarting(true);
  const tight = useTight();
  const waiting = useWaiting(city || null);
  return (
    <div className={`${css.hud} ${city ? css.town : ""}`} style={ui === 1 ? undefined : ({ zoom: ui, "--ui": ui } as CSSProperties)} data-mode={mode} data-open={panel || selected || person ? "" : undefined} data-busy={building || calling ? "" : undefined} data-calling={calling ? "" : undefined}>
      {city && !curtain && !welcome && <Danger />}
      {city && !curtain && <Prize />}
      {city ? <><TopBar town={city} />{!curtain && <Advice town={city} />}{!curtain && !welcome && !guided && <Aim town={city} />}</> : time ? <><FreeBar time={time} open={() => open("eras")} />{!curtain && !welcome && <Aim town={null} />}</> : null}
      {!curtain && !welcome && <Side town={city || null} open={open} />}
      {city && !curtain && !welcome && <CallBox town={city} />}
      <div className={css.stack}>
        <Hint askClear={askClear} askFlat={askFlat} />
        {panel === "inventory" && (city ? <BuildMenu rank={city.rank} money={city.money} sandbox={city.sandbox} chapter={city.tale.at} era={city.era.now} sun={city.heaven.pieces === 4} /> : <Inventory />)}
        {panel === "plans" && <Plans town={city || null} />}
        {city && panel === "money" && <MoneyBook town={city} />}
        {city && panel === "layers" && <Layers />}
        {city && panel === "hall" && <Hall town={city} />}
        {city && panel === "stats" && <Stats town={city} />}
        {city && panel === "rules" && <Rules town={city} />}
        {city && panel === "trouble" && <Trouble town={city} />}
        {city && panel === "gate" && <GatePanel town={city} />}
        {!city && panel === "gate" && <FreeGate />}
        {city && panel === "region" && <Region town={city} />}
        {city && panel === "quests" && <Quests town={city} />}
        {city && panel === "talk" && <Talk town={city} />}
        {city && panel === "story" && <StoryBook town={city} />}
        {city && panel === "mood" && <Feelings town={city} />}
        {city && panel === "heaven" && <Heaven town={city} />}
        {!city && panel === "heaven" && <FreeRocket />}
        {city && panel === "abyss" && <AbyssPanel town={city} />}
        {!city && panel === "abyss" && <FreeSub />}
        {panel === "joy" && <Joy town={city || null} />}
        {panel === "hunt" && <Hunt />}
        {!city && panel === "worlds" && <Worlds />}
        {city && panel === "worlds" && <Travel town={city} />}
        {city && panel === "eras" && <Eras town={city} />}
        {city && panel === "services" && <Services town={city} />}
        {!city && time && panel === "eras" && <FreeEras time={time} />}
        {city && panel === "favours" && <Favours town={city} />}
        {city && selected && !panel && (zoning ? <ZoneBar /> : <LotCard />)}
        {!panel && !selected && <PersonCard />}
        {city && panel === "market" && <Market town={city} />}
        {city && panel === "circle" && <Circle town={city} />}
        {city && panel === "annals" && <Chronicle town={city} />}
        {city && panel === "season" && <Seasons town={city} />}
        {tight && panel === "menu" && <PhoneMenu town={city || null} open={open} />}
        {panel === "sky" && <SkyPanel />}
        {panel === "sound" && <SoundPanel />}
        {panel === "settings" && <Settings />}
        {panel === "island" && <IslandPanel askFlat={askFlat} askClear={askClear} askNew={askNew} />}
        <nav data-foot="" className={css.toolbar} aria-label={tr("Tools")}>
          <Tool icon="box" label={city ? "Build" : "Inventory"} keys="B" opens="inventory" on={panel === "inventory"} act={() => open("inventory")} />
          <Tool icon="plan" label="Templates" keys="T" className={css.extra} opens="plans" on={panel === "plans"} act={() => open("plans")} />
          <Tool icon="eraser" label="Eraser" keys="E" on={erasing} act={() => set({ erasing: !erasing, item: null, selected: null, panel: null })} />
          {(!tight || canUndo || canRedo) && <><Tool icon="undo" label="Undo" keys="Ctrl+Z" disabled={!canUndo} act={() => send({ do: "undo" })} /><Tool icon="redo" label="Redo" keys="Ctrl+Y" disabled={!canRedo} act={() => send({ do: "redo" })} /></>}
          {tight ? (
            <>
              {city && <><Tool icon="layers" label="Maps" opens="layers" on={panel === "layers"} act={() => open("layers")} /><Tool icon="hall" label="Town hall" opens="hall" on={panel !== null && HALL.includes(panel)} act={() => open("hall")} /></>}
              {!city && <Tool icon="sun" label="Time, weather and season" opens="sky" on={panel === "sky"} act={() => open("sky")} />}
              <Tool icon="menu" label="Menu" opens="menu" on={panel === "menu"} badge={waiting} act={() => open("menu")} />
            </>
          ) : (
            <>
          <span className={css.gap} />
          {!city && <Tool icon="rocket" label="Worlds" opens="worlds" on={panel === "worlds"} act={() => open("worlds")} />}
          {city ? (
            <>
              <Tool icon="coin" label="Money book" className={css.extra} opens="money" on={panel === "money"} act={() => open("money")} />
              <Tool icon="layers" label="Maps" opens="layers" on={panel === "layers"} act={() => open("layers")} />
              <Tool icon="hall" label="Town hall" opens="hall" on={panel !== null && HALL.includes(panel)} act={() => open("hall")} />
              <Tool icon="sun" label="Time and weather" className={css.extra} opens="sky" on={panel === "sky"} act={() => open("sky")} />
              <Tool icon="note" label="Sound" className={css.extra} opens="sound" on={panel === "sound"} act={() => open("sound")} />
            </>
          ) : (
            <>
              <Tool icon="sun" label="Time, weather and season" opens="sky" on={panel === "sky"} act={() => open("sky")} />
              <Tool icon="note" label="Sound" className={css.extra} opens="sound" on={panel === "sound"} act={() => open("sound")} />
              <Tool icon="camera" label="Take a photo" className={css.camera} act={() => send({ do: "photo" })} />
            </>
          )}
          <Tool icon="gear" label="Settings" keys="O" opens="settings" on={panel === "settings"} act={() => open("settings")} />
          <Tool icon="island" label="Island menu" opens="island" on={panel === "island"} act={() => open("island")} />
            </>
          )}
        </nav>
      </div>
      <div className={`${css.zoom} ${css.under}`} role="group" aria-label={tr("View")}>
        <div className={css.rounds}>
          {city && !guided && <Help town={city} />}
          {city && !tight && <button type="button" className={css.round} data-photo="" aria-label={tr("Take a photo")} title={tr("Take a photo")} onClick={() => send({ do: "photo" })}><Icon name="camera" size={24} /></button>}
          <button type="button" className={css.round} data-spin="" aria-label={tr("Turn the island")} title={`${tr("Turn the island")} (Q)`} onClick={() => send({ do: "spin" })}><Icon name="spin" size={24} /></button>
          {(!tight || clear) && <button type="button" className={css.round} data-clear="" aria-label={tr("Look through buildings")} title={`${tr("Look through buildings")} (V)`} aria-pressed={clear} onClick={() => send({ do: "clear-view" })}><Icon name="eye" size={24} /></button>}
        </div>
        {!tight && <div className={css.lens}>
          <button type="button" aria-label={tr("Zoom in")} title={`${tr("Zoom in")} (+)`} disabled={zoom >= ZOOMS[ZOOMS.length - 1]} onClick={() => send({ do: "zoom", by: 1 })}><Icon name="plus" size={16} /></button>
          <output aria-label={tr("Zoom")}>{zoom <= widest ? tr("All") : `${Number(zoom.toFixed(2))}x`}</output>
          <button type="button" aria-label={tr("Zoom out")} title={`${tr("Zoom out")} (-)`} disabled={zoom <= widest} onClick={() => send({ do: "zoom", by: -1 })}><Icon name="minus" size={16} /></button>
        </div>}
      </div>
      <DraftBar />
      <SizeTip />
      {!welcome && map && <MiniMap />}
      {promoted !== null && <Promotion rank={promoted} />}
      {dawn !== null && promoted === null && (dawn === SUNRISE ? <Sunrise /> : <Dawn age={dawn} />)}
      {city && scene && dawn === null && promoted === null && <Scene key={`${scene.chapter}${scene.part}`} end={city.tale.end} />}
      {!curtain && (welcome || starting) && <Welcome close={welcome ? undefined : () => setStarting(false)} />}
      {counter && <Counter />}
      <InstallHelp />
      {question && <Ask q={question} close={() => setQuestion(null)} />}
    </div>
  );
}
