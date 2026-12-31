import type { ReactNode } from "react";
import { tr } from "../i18n";
import { useIsland, ZOOMS, type Panel, type TownView } from "../state/store";
import css from "./hud.module.css";
import Icon, { type IconName } from "./Icon";
import PanelHead from "./PanelHead";
import m from "./menu.module.css";
import { AT_HAND, entriesOf, EntryButton, Feasts, guidedIn, Motion } from "./town/Side";
import { useRead } from "./town/Talk";

/** How many rooms have something that waits, for the sign on the button of the menu. */
export function useWaiting(town: TownView | null): number {
  const read = useRead((s) => s.id);
  const feast = useIsland((s) => !!s.joy?.revel || (s.joy?.fresh ?? 0) > 0);
  if (guidedIn(town)) return 0;
  return (town ? entriesOf(town, read).filter((b) => b.badge && b.hot && !AT_HAND.includes(b.id)).length : 0) + (feast ? 1 : 0);
}

function Tile({ icon, name, opens, on, act, ...rest }: { icon: IconName; name: string; opens?: Panel; on?: boolean; act: () => void; "data-photo"?: string; "data-clear"?: string }) {
  return <button type="button" data-opens={opens} aria-pressed={on} onClick={act} {...rest}><Icon name={icon} /><span>{tr(name)}</span></button>;
}
const Group = ({ name, children }: { name: string; children: ReactNode }) => (
  <>
    <h3>{tr(name)}</h3>
    <nav className={m.tiles} aria-label={tr(name)}>{children}</nav>
  </>
);

/** Everything that has no button of its own on a phone, with its name below. */
export default function PhoneMenu({ town, open }: { town: TownView | null; open: (p: Panel) => void }) {
  const read = useRead((s) => s.id);
  const { zoom, widest, clear, time, set, send } = useIsland();
  const guided = guidedIn(town);
  // The view is wanted to see what this does.
  const show = (what: () => void) => () => (set({ panel: null }), what());
  return (
    <section className={`${css.panel} ${css.menu} ${m.menu}`} data-panel="menu" aria-label={tr("Menu")}>
      <PanelHead title={tr("Menu")} />
      {!guided && (
        <Group name="People and quests">
          {town && entriesOf(town, read).map((b) => <EntryButton key={b.id} b={b} open={open} />)}
          {!town && <Tile icon="globe" name="Worlds" opens="worlds" act={() => open("worlds")} />}
          {!town && time && <Tile icon="clock" name="Ages" opens="eras" act={() => open("eras")} />}
          <Feasts open={open} />
        </Group>
      )}
      <Group name="View">
        <Tile icon="eye" name="See through" data-clear="" on={clear} act={show(() => send({ do: "clear-view" }))} />
        <Tile icon="camera" name="Photo" data-photo="" act={show(() => send({ do: "photo" }))} />
        <Tile icon="sun" name="Weather" opens="sky" act={() => open("sky")} />
        <Motion />
        <div className={m.lens} role="group" aria-label={tr("Zoom")}>
          <button type="button" aria-label={tr("Zoom out")} disabled={zoom <= widest} onClick={() => send({ do: "zoom", by: -1 })}><Icon name="minus" size={16} /></button>
          <output aria-label={tr("Zoom")}>{zoom <= widest ? tr("All") : `${Number(zoom.toFixed(2))}x`}</output>
          <button type="button" aria-label={tr("Zoom in")} disabled={zoom >= ZOOMS[ZOOMS.length - 1]} onClick={() => send({ do: "zoom", by: 1 })}><Icon name="plus" size={16} /></button>
        </div>
      </Group>
      <Group name="Game">
        <Tile icon="plan" name="Templates" opens="plans" act={() => open("plans")} />
        <Tile icon="note" name="Sound" opens="sound" act={() => open("sound")} />
        <Tile icon="gear" name="Settings" opens="settings" act={() => open("settings")} />
        <Tile icon="island" name="Island" opens="island" act={() => open("island")} />
      </Group>
    </section>
  );
}
