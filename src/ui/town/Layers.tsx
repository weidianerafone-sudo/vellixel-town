import { tr } from "../../i18n";
import { useIsland, type Layer } from "../../state/store";
import css from "../hud.module.css";
import MiniMap from "../MiniMap";
import PanelHead from "../PanelHead";
import t from "./town.module.css";

const LAYERS: [Layer | null, string][] = [[null, "Zones"], ["happy", "Happiness"], ["traffic", "Traffic"], ["water", "Water"], ["fire", "Fire watch"], ["faith", "Prayer"], ["fun", "Entertainment"], ["clean", "Cleanliness"], ["health", "Doctor"], ["learn", "School"], ["safety", "Night watch"], ["ride", "Palanquins and trams"], ["dirt", "Dirt"], ["mana", "Mana"], ["ward", "Domes"]];

/** Maps that colour the town by what it has and misses. */
export default function Layers() {
  const layer = useIsland((s) => s.layer);
  const { set } = useIsland.getState();
  const key = layer === "traffic" ? ["Calm", "Busy", "Too crowded"] : layer === "happy" ? ["Happy", "Fair", "Unhappy"] : layer === "dirt" ? ["A little", "Dirty", "Very dirty"] : layer === "ride" ? ["Has it", "Misses it", null] : layer === "mana" ? ["Mana flows", null, "No mana"] : ["Has it", null, "Misses it"];
  return (
    <section className={css.panel} aria-label={tr("Maps")}>
      <PanelHead title={tr("Maps")} />
      <MiniMap inside />
      <div className={css.choices} role="group" aria-label={tr("Maps")}>
        {LAYERS.map(([id, name]) => <button key={name} type="button" aria-pressed={layer === id} onClick={() => set({ layer: id })}>{tr(name)}</button>)}
      </div>
      <p className={t.key}>
        {(layer ? [[t.good, key[0]], [t.fair, key[1]], [t.poor, key[2]]] : [[t.homes, "Homes"], [t.shops, "Shops"], [t.works, "Workshops"], [t.farms, "Farms"]]).map(([c, name]) => name && <span key={name}><i className={`${t.swatch} ${c}`} />{tr(name)}</span>)}
      </p>
    </section>
  );
}
