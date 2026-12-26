import { useEffect, useRef } from "react";
import { CITY_ITEMS, RANKS } from "../../city/rules";
import { tr } from "../../i18n";
import { useIsland } from "../../state/store";
import css from "../hud.module.css";
import { Thumb } from "../Inventory";
import t from "./town.module.css";

/** Celebrates a new rank. The town waits while it is open. */
export default function Promotion({ rank }: { rank: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  const { set } = useIsland.getState();
  const fresh = CITY_ITEMS.filter((i) => i.rank === rank);
  const names = fresh.map((i) => tr(i.label));
  return (
    <dialog ref={ref} className={css.ask} aria-labelledby="rank-title" onClose={() => set({ promoted: null })}>
      <div>
        <h2 id="rank-title">{tr("This is now a {rank}!", { rank: RANKS[rank].name })}</h2>
        {rank === 4 && <p>{tr("The castle stands and the hamlet has become a great town. You have reached the goal. You can go on building for as long as you like.")}</p>}
        <p>{tr("The lord sends a gift of {n} mon.", { n: RANKS[rank].gift })}</p>
        {fresh.length > 0 && <p>{tr("New to build")}: {names.slice(0, 7).join(", ")}{names.length > 7 && ` ${tr("and {n} more", { n: names.length - 7 })}`}.</p>}
        <div className={t.gifts} aria-hidden="true">{fresh.filter((i) => !i.each).slice(0, 4).map((i) => <Thumb key={i.id} id={i.id} />)}</div>
        <button type="button" autoFocus onClick={() => ref.current!.close()}>{tr("Go on")}</button>
      </div>
    </dialog>
  );
}
