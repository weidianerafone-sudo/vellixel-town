import { isSpriteKey } from "../../art/registry";
import { useIsland } from "../../state/store";
import { showTab } from "./BuildMenu";

/** Things that stand on one spot, as against zones, roads, tracks and beds, which are drawn over many tiles. */
const single = (item: string) => isSpriteKey(item) && !/^(rail|crop)\./.test(item);

/** Lays a thing ready where it fits best, to be confirmed with the tick. What is drawn over many tiles goes into the hand. */
export function putUp(item: string, at?: number): void {
  const { set, send } = useIsland.getState();
  if (single(item) && useIsland.getState().town) return send({ do: "site", item, at });
  showTab(item);
  set({ panel: "inventory", item, erasing: false, selected: null });
  // The menu has to be there first: the view keeps clear of it.
  if (at !== undefined && at >= 0) requestAnimationFrame(() => send({ do: "look", at }));
}
