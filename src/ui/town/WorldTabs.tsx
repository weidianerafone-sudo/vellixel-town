import type { Land } from "../../city/realm";
import { tr } from "../../i18n";
import { REALM_IDS, REALM_NAME, realmOf, type Realm } from "../../joy/goods";
import type { TownView } from "../../state/store";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import t from "./town.module.css";

/** What stands for each world. */
export const FACE: Record<Realm, string> = { 1: "building.pagoda", 2: "building.crystalpalace", 3: "building.cloudhouse", 4: "building.subpier" };

/** The player has a town in that world. */
export const worldOpen = (town: TownView, r: Realm) => town.region.some((s) => realmOf(s.id) === r && !!s.town);

/** The four worlds side by side. Every panel that has something for each of them begins with this row. */
export default function WorldTabs({ value, here, open, badge, pick }: { value: Realm; here: Land; open?: (r: Realm) => boolean; badge?: (r: Realm) => number | string; pick: (r: Realm) => void }) {
  return (
    <div className={t.worlds} role="group" aria-label={tr("Worlds")}>
      {REALM_IDS.map((r) => {
        const n = badge?.(r);
        const shut = open && !open(r);
        return (
          <button key={r} type="button" data-world={r} data-shut={shut || undefined} aria-pressed={value === r} onClick={() => pick(r)}>
            <span aria-hidden="true"><Thumb id={FACE[r]} /></span>
            <b>{tr(REALM_NAME[r])}</b>
            <small>{shut ? <><Icon name="lock" size={16} /> {tr("Locked")}</> : realmOf(here) === r ? tr("You are here") : tr("Unlocked")}</small>
            {!!n && <i>{n}</i>}
          </button>
        );
      })}
    </div>
  );
}
