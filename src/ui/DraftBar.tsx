import { number, tr } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import Icon from "./Icon";

/** Follows a drag and says how large it is. */
export function SizeTip() {
  const size = useIsland((s) => s.size);
  const quote = useIsland((s) => s.quote);
  if (!size) return null;
  return (
    <p data-size="" className={css.size} style={{ visibility: "hidden" }}>
      <b>{size}</b>
      {!!quote?.builds && ` ${tr("room for {n}", { n: quote.builds })}`}
      {!!quote?.far && !!quote.builds && <small>{tr("{n} tiles too far from a road", { n: quote.far })}</small>}
    </p>
  );
}

/** Beside what waits on the island: take it back, turn it, or build it. The engine moves the bar along. */
export default function DraftBar() {
  const { draft, send } = useIsland();
  if (!draft) return null;
  const { ok, why, cost, turns, again, undo, redo } = draft;
  return (
    <div data-draft="" className={css.draft} role="group" aria-label={tr("Build this?")} style={{ visibility: "hidden" }}>
      {(why || cost !== null) && <p role="status" data-bad={why ? "" : undefined}>{why ? tr(why) : cost ? tr("{n} mon", { n: number(cost) }) : tr("Free")}</p>}
      <div>
        <button type="button" data-do="no" aria-label={tr("Take it back")} title={`${tr("Take it back")} (Esc)`} onClick={() => send({ do: "discard" })}><Icon name="no" /></button>
        <button type="button" data-do="undo" disabled={!undo} aria-label={tr("Undo")} title={`${tr("Undo")} (Ctrl+Z)`} onClick={() => send({ do: "undo" })}><Icon name="undo" /></button>
        <button type="button" data-do="redo" disabled={!redo} aria-label={tr("Redo")} title={`${tr("Redo")} (Ctrl+Y)`} onClick={() => send({ do: "redo" })}><Icon name="redo" /></button>
        {turns && <button type="button" data-do="turn" aria-label={tr("Turn")} title={`${tr("Turn")} (R)`} onClick={() => send({ do: "turn" })}><Icon name="turn" /></button>}
        {again && <button type="button" data-do="again" disabled={!ok} title={`${tr("Build it and place another")} (Shift+Enter)`} onClick={() => send({ do: "confirm", again: true })}><Icon name="plus" size={16} />{tr("Another")}</button>}
        <button type="button" data-do="yes" disabled={!ok} aria-label={tr("Build")} title={`${tr("Build")} (Enter)`} onClick={() => send({ do: "confirm" })}><Icon name="yes" /></button>
      </div>
    </div>
  );
}
