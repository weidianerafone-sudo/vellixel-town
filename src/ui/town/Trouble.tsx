import { useState } from "react";
import { DISASTERS } from "../../city/affairs";
import { JOBS, type Sort } from "../../city/desk";
import type { EventKind } from "../../city/state";
import { tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

const DRILLS: Sort[] = ["ill", "thief", "crash", "rubble", "pipe", "dark", "hole", "rite"];

/** Calls disasters down on the town, turns chance ones off, and opens the sandbox. */
export default function Trouble({ town }: { town: TownView }) {
  const { send, set } = useIsland.getState();
  const [asked, ask] = useState<EventKind | null>(null);
  const list = (magic: boolean) => DISASTERS.filter((d) => !!d.magic === magic);
  const tiles = (magic: boolean) => (
    <div className={t.woes}>
      {list(magic).map((d) => {
        const now = town.events.some((e) => e.kind === d.kind);
        return (
          <button key={d.kind} type="button" data-woe={d.kind} aria-pressed={asked === d.kind} disabled={now || (magic && !town.magic && d.kind !== "dragon")} onClick={() => {
            // The first click only asks: this breaks things.
            if (asked !== d.kind) return ask(d.kind);
            ask(null);
            send({ do: "unleash", what: d.kind });
            set({ panel: null });
          }}>{asked === d.kind ? tr("Really? Click again") : tr(d.name)}{now && ` (${tr("now")})`}</button>
        );
      })}
    </div>
  );
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Disasters and sandbox")}>
      <PanelHead title={tr("Disasters and sandbox")} />
      <div className={t.switch}>
        <span><b>{tr("Sandbox")}</b><small>{tr("Everything is open and free. Turn it off to play with money again.")}</small></span>
        <button type="button" className={css.toggle} data-sandbox="" aria-pressed={town.sandbox} aria-label={`${tr("Sandbox")}: ${tr(town.sandbox ? "On" : "Off")}`} onClick={() => send({ do: "sandbox", on: !town.sandbox })}>{tr(town.sandbox ? "On" : "Off")}</button>
      </div>
      <div className={t.switch}>
        <span><b>{tr("Disasters by chance")}</b><small>{tr("Now and then something happens by itself.")}</small></span>
        <button type="button" className={css.toggle} aria-pressed={town.disasters} aria-label={`${tr("Disasters by chance")}: ${tr(town.disasters ? "On" : "Off")}`} onClick={() => send({ do: "disasters", on: !town.disasters })}>{tr(town.disasters ? "On" : "Off")}</button>
      </div>
      <h3 className={css.aside}>{tr("Test how strong your town is")}</h3>
      {tiles(false)}
      <h3 className={css.aside}>{tr("Drills for the emergency desk")}</h3>
      <div className={t.woes}>
        {DRILLS.map((d) => <button key={d} type="button" data-drill={d} onClick={() => (send({ do: "drill", what: d }), set({ panel: null }))}>{tr(JOBS[d].name)}</button>)}
      </div>
      <h3 className={css.aside}>{tr("From the magic world")}</h3>
      {tiles(true)}
      {town.magic
        ? <p className={css.aside}>{tr("Adventurers {n}, needed against a rift: {m}. Domes of barrier pylons keep monsters, dragons and falling stars out.", { n: Math.floor(town.guard[0]), m: town.guard[1] })}</p>
        : <p className={css.aside}>{tr("Most of these need a magic gate.")}</p>}
    </section>
  );
}
