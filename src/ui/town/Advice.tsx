import type { EventKind } from "../../city/state";
import { tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import Icon from "../Icon";
import t from "./town.module.css";
import { showTab } from "./BuildMenu";

const GUIDE: { text: string; item?: string; open?: "money" }[] = [
  { text: "Build a road: choose the dirt path, then drag over the grass.", item: "ground.path" },
  { text: "Paint a home zone beside the road: drag a rectangle.", item: "zone.home" },
  { text: "Put a well near the homes. The ring shows how far it reaches.", item: "decor.well" },
  { text: "Open the money book and set the tax. High taxes make people unhappy.", open: "money" },
];

const TEXT: Partial<Record<EventKind, [text: string, act: string]>> = {
  fire: ["A building is burning.", "Pay firemen"],
  typhoon: ["Storm damage: {n} buildings work at half strength.", "Repair all"],
  harvest: ["Poor harvest: the fields give a third for {d} more days.", "Buy rice"],
  festival: ["Festival: {d} more days of joy.", ""],
};

/** The guide for new players, then the one thing that the town needs most, and whatever is happening. */
export default function Advice({ town }: { town: TownView }) {
  const { set, send } = useIsland.getState();
  const help = (item?: string, open?: "money", at?: number) => {
    if (item) {
      showTab(item);
      set({ panel: "inventory", item, erasing: false, selected: null });
    } else if (open) set({ panel: open, item: null, erasing: false, selected: null });
    if (at !== undefined) send({ do: "look", at });
  };
  const step = town.guide >= 0 ? GUIDE[town.guide] : null;
  const { advice } = town;
  return (
    <div className={t.news}>
      {step ? (
        <div className={t.line} role="status">
          <Icon name="lamp" size={16} />
          <span>{tr("Step {n} of 4", { n: town.guide + 1 })}: {tr(step.text)}</span>
          <button type="button" className={t.go} onClick={() => help(step.item, step.open)}>{tr("Show me")}</button>
          <button type="button" onClick={() => send({ do: "skip" })}>{tr("Skip guide")}</button>
        </div>
      ) : (
        <div className={t.line} role="status">
          <Icon name="lamp" size={16} />
          <span>{tr(advice.text, advice.with)}</span>
          {(advice.item || advice.open || advice.at !== undefined) && (
            <button type="button" className={t.go} onClick={() => help(advice.item, advice.open, advice.at)}>{advice.item ? tr("Build") : tr("Look")}</button>
          )}
        </div>
      )}
      {town.events.filter((e) => TEXT[e.kind] && !(e.kind === "typhoon" && !e.lots) && !(e.kind === "harvest" && e.handled)).map((e) => {
        const [text, act] = TEXT[e.kind]!;
        return (
          <div key={e.kind} className={`${t.line} ${e.kind === "festival" ? "" : t.alarm}`} role="status">
            <Icon name={e.kind === "fire" ? "fire" : e.kind === "festival" ? "note" : "sun"} size={16} />
            <span>{tr(text, { n: e.lots, d: e.days })}</span>
            {act && !e.handled && <button type="button" className={t.go} disabled={town.money < e.price} onClick={() => send({ do: "fix", what: e.kind })}>{tr(act)} ({tr("{n} mon", { n: e.price })})</button>}
            {e.at !== undefined && <button type="button" onClick={() => send({ do: "look", at: e.at! })}>{tr("Look")}</button>}
          </div>
        );
      })}
    </div>
  );
}
