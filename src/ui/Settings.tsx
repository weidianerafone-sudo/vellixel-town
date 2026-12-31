import { useEffect, useState, type ReactNode } from "react";
import { CHANNELS, setChannel, useSound } from "../audio/sound";
import { setLang, tr, useLang } from "../i18n";
import { NORMAL, RANGE, roomy, setOptions, useOptions, type Options } from "../state/options";
import { firstZoom, frozen, toggleMotion, useIsland } from "../state/store";
import css from "./hud.module.css";
import { InstallButton } from "./Install";
import PanelHead from "./PanelHead";
import { Channels } from "./SoundPanel";

type Flag = { [K in keyof Options]: Options[K] extends boolean ? K : never }[keyof Options];
type Amount = keyof typeof RANGE;

function Switch({ label, about, on, act }: { label: string; about?: string; on: boolean; act: () => void }) {
  return (
    <div className={css.option}>
      <span><b>{tr(label)}</b>{about && <small>{tr(about)}</small>}</span>
      <button type="button" className={css.toggle} aria-label={tr(label)} aria-pressed={on} onClick={act}>{on ? tr("On") : tr("Off")}</button>
    </div>
  );
}

function Flip({ id, ...p }: { id: Flag; label: string; about?: string }) {
  const on = useOptions((s) => s[id]);
  return <Switch {...p} on={on} act={() => setOptions({ [id]: !on })} />;
}

function Slide({ id, label, about }: { id: Amount; label: string; about?: string }) {
  const value = useOptions((s) => s[id]);
  const [min, max] = RANGE[id];
  const text = `${Math.round((value / NORMAL[id]) * 100)}%`;
  return (
    <div className={css.field}>
      <div className={css.head}>
        <h3><label htmlFor={`option-${id}`}>{tr(label)}</label></h3>
        <output htmlFor={`option-${id}`}>{text}</output>
      </div>
      <input id={`option-${id}`} type="range" min={min} max={max} step={(max - min) / 40} value={value} aria-valuetext={text} onChange={(e) => setOptions({ [id]: Number(e.target.value) })} />
      {about && <small>{tr(about)}</small>}
    </div>
  );
}

function Pick({ id, label, options }: { id: Amount; label: string; options: [value: number, name: string][] }) {
  const value = useOptions((s) => s[id]);
  return (
    <div className={css.field}>
      <h3>{tr(label)}</h3>
      <div className={css.choices} role="group" aria-label={tr(label)}>
        {options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => setOptions({ [id]: v })}>{name}</button>)}
      </div>
    </div>
  );
}

function General() {
  const lang = useLang((s) => s.lang);
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const see = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", see);
    return () => document.removeEventListener("fullscreenchange", see);
  }, []);
  const screen = () => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return (
    <>
      <div className={css.field}>
        <h3>{tr("Language")}</h3>
        <div className={css.choices} role="group" aria-label="Bahasa / Language">
          <button type="button" lang="id" aria-pressed={lang === "id"} onClick={() => setLang("id")}>Bahasa Indonesia</button>
          <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
        </div>
      </div>
      <Pick id="ui" label="Size of the menus" options={[[0.9, tr("Small")], [1, tr("Normal")], ...(roomy() ? ([[1.15, tr("Large")], [1.3, tr("Very large")]] as [number, string][]) : [])]} />
      {document.fullscreenEnabled && <Switch label="Full screen" on={full} act={screen} />}
      <Flip id="map" label="Small map" about="In the corner of a wide screen. It is always in the maps menu." />
      <Flip id="tips" label="Advice from Kon" about="What the town needs next. News of disasters always shows." />
      <Flip id="intro" label="Clouds when the island opens" about="Without them the first screen goes as soon as the island is ready." />
      <Flip id="counter" label="Show pictures a second" />
      <InstallButton className={css.install} />
    </>
  );
}

function Picture() {
  const still = useIsland(frozen);
  const { set } = useIsland.getState();
  return (
    <>
      <Switch label="Motion" about="People, water, trees and clouds. Pausing the days stops them too." on={!still} act={toggleMotion} />
      <Pick id="people" label="People on the streets" options={[[0, tr("Nobody")], [0.5, tr("Few")], [1, tr("Normal")], [2, tr("Crowds")]]} />
      <Flip id="shake" label="Shaking" about="The picture shakes in an earthquake." />
      <Flip id="petals" label="Falling petals and leaves" />
      <Flip id="notes" label="Rising numbers" about="Costs, taxes and the names of new buildings." />
      <Flip id="voices" label="Speech bubbles" about="People and animals show what they feel." />
      <Slide id="light" label="Brightness" />
      <Slide id="colour" label="Colours" />
      <Slide id="clouds" label="Clouds" about="In clear weather." />
      <Pick id="rate" label="Pictures a second" options={[[0, tr("As many as possible")], [60, "60"], [30, tr("30, saves battery")]]} />
      <Flip id="sharp" label="Always the finest picture" about="Otherwise a slow device draws larger points to run smoothly. Counts from the next start." />
      <button type="button" className={css.install} onClick={() => set({ panel: "sky" })}>{tr("Time and weather")}</button>
    </>
  );
}

function Sounds() {
  const sound = useSound();
  const any = CHANNELS.some((c) => sound[c].on);
  return (
    <>
      <Switch label="All sounds" on={any} act={() => CHANNELS.forEach((c) => setChannel(c, { on: !any }))} />
      <Channels />
    </>
  );
}

const KEYS: [keys: string, does: string][] = [
  ["B", "Build menu"], ["O", "Settings"], ["E", "Eraser"], ["R", "Turn"], ["Q", "Turn the island"], ["V", "Look through buildings"], ["Enter", "Build what waits"], ["P", "Motion"], ["1 2 3", "Speed"], ["+ -", "Zoom"], ["Ctrl+Z  Ctrl+Y", "Undo and redo"], ["Esc", "Put away or close"],
];

function Steering() {
  return (
    <>
      <Slide id="pan" label="Speed of the arrow keys" about="Also for the edge of the window." />
      <Slide id="wheel" label="Speed of the mouse wheel" />
      <Flip id="flip" label="Turn the wheel around" about="Scrolling down then zooms in." />
      <Flip id="through" label="Look through what stands in the way" about="Buildings before the place in hand turn see-through by themselves." />
      <Flip id="rim" label="Move at the edge of the window" about="Push the mouse against the edge to look further. For the mouse only." />
      <div className={css.field}>
        <h3>{tr("Keys")}</h3>
        <dl className={css.keys}>
          {KEYS.map(([k, does]) => <div key={k}><dt>{k}</dt><dd>{tr(does)}</dd></div>)}
          <div><dt>{tr("Space")}</dt><dd>{tr("Stop the days or go on")}</dd></div>
          <div><dt>{tr("Arrows")}</dt><dd>{tr("Look around")}</dd></div>
        </dl>
      </div>
    </>
  );
}

function Play() {
  const { town, set, send } = useIsland();
  return (
    <>
      <Flip id="confirm" label="Ask before building" about="What you put down waits for the green tick. Without it a click builds at once." />
      <Flip id="menus" label="Stop the days while a menu is open" />
      <Flip id="away" label="Stop the days in another window" about="When you click outside the game." />
      <Flip id="zones" label="Always show the zones" about="Also when no zone is in hand." />
      {town && (
        <>
          <Switch label="Disasters" about="Fires, storms and earthquakes can happen by themselves." on={town.disasters} act={() => send({ do: "disasters", on: !town.disasters })} />
          <button type="button" className={css.install} onClick={() => set({ panel: "trouble" })}>{tr("Disasters and sandbox")}</button>
          <button type="button" className={css.install} onClick={() => { set({ panel: null }); send({ do: "guide" }); }}>{tr("Play the guide again")}</button>
        </>
      )}
    </>
  );
}

const TABS = ["General", "Picture", "Sound", "Controls", "Game"] as const;
const PAGE: Record<(typeof TABS)[number], () => ReactNode> = { General, Picture, Sound: Sounds, Controls: Steering, Game: Play };
/** Stays the same while the panel is closed, and when a new language draws everything again. */
let last: (typeof TABS)[number] = "General";

export default function Settings() {
  const [tab, setTab] = useState(last);
  const [sure, setSure] = useState(false);
  const Page = PAGE[tab];
  const reset = () => {
    if (!sure) return setSure(true);
    setOptions(NORMAL);
    useIsland.getState().set({ still: false, zoom: firstZoom() });
    for (const c of CHANNELS) setChannel(c, { on: false, volume: 0.6 });
    setSure(false);
    useIsland.getState().say(tr("All settings are as at the start."));
  };
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Settings")}>
      <PanelHead title={tr("Settings")} />
      <div className={css.choices} role="group" aria-label={tr("Kinds of settings")}>
        {TABS.map((q) => <button key={q} type="button" data-tab={q} aria-pressed={q === tab} onClick={() => { last = q; setTab(q); setSure(false); }}>{tr(q)}</button>)}
      </div>
      <Page />
      <button type="button" className={`${css.install} ${sure ? css.danger : ""}`} onClick={reset}>{sure ? tr("Press again to put everything back") : tr("Back to the usual settings")}</button>
    </section>
  );
}
