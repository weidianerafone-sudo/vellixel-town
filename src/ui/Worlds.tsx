import { tr } from "../i18n";
import type { Land } from "../city/realm";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import { Thumb } from "./Inventory";
import PanelHead from "./PanelHead";
import t from "./town/town.module.css";

/** The four islands of free building, one press apart. */
export default function Worlds() {
  const { realm, send } = useIsland();
  const worlds: { id: Land; name: string; about: string; face: string }[] = [
    { id: "home", name: tr("Japan"), about: tr("Your own island, from the age of Edo to tomorrow."), face: "building.pagoda" },
    { id: "moon", name: tr("Magic world"), about: tr("The island of elves, dwarfs and mages."), face: "building.crystalpalace" },
    { id: "sky", name: tr("Cloud Kingdom"), about: tr("Mint grass and pink trees, high above the clouds."), face: "building.cloudhouse" },
    { id: "deep", name: tr("Abyssal Dome"), about: tr("Glass domes, corals and trenches on the floor of the sea."), face: "building.subdock" },
  ];
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Worlds")}>
      <PanelHead title={tr("Worlds")} />
      {worlds.map((w) => (
        <button key={w.id} type="button" className={t.world} data-travel={w.id} disabled={w.id === realm} onClick={() => send({ do: "travel", to: w.id })}>
          <Thumb id={w.face} />
          <span><b>{w.name}</b><small>{w.id === realm ? tr("You are here.") : w.about}</small></span>
        </button>
      ))}
      <p className={css.aside}>{tr("All your islands are kept together in one save.")}</p>
    </section>
  );
}
