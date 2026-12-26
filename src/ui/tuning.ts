import { Pane } from "tweakpane";
import { useIsland } from "../state/store";

/** Engine values without a place in the game's own panels. Opens with ?tune in development. */
export function openTuning(): () => void {
  const { wind, clouds, showDepth, set } = useIsland.getState();
  const p = { wind, clouds, showDepth };
  const pane = new Pane({ title: "Tuning (dev only)" });
  pane.addBinding(p, "wind", { min: 0, max: 1 });
  pane.addBinding(p, "clouds", { min: 0, max: 0.7 });
  pane.addBinding(p, "showDepth", { label: "sort order" });
  pane.on("change", () => set({ ...p }));
  return () => pane.dispose();
}
