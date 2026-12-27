import { CARGO, cargoName, cargoOf, LOCAL, makerKey, TRADERS, type Cargo } from "../../city/market";
import { WHY_STILL } from "../../city/life";
import { defOf } from "../../art/registry";
import { number, tr } from "../../i18n";
import { useIsland, type TownView } from "../../state/store";
import GoodIcon from "../GoodIcon";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import m from "./market.module.css";

const build = (item: string) => {
  showTab(item);
  useIsland.getState().set({ panel: "inventory", item, erasing: false, selected: null });
};
const look = (at: number) => {
  const { set, send } = useIsland.getState();
  set({ panel: null });
  requestAnimationFrame(() => send({ do: "look", at }));
};

/** The trade ship and what it asks for, the goods in store, and the workshops that make them. */
export default function Market({ town }: { town: TownView }) {
  const { send } = useIsland.getState();
  const { market } = town;
  const { realm, ship, stock, room, works } = market;
  const trader = TRADERS[realm];
  const sell = (cargo: Cargo, n: number, local: boolean) => send({ do: "vend", cargo, n, local });
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Goods and trade")} data-market="">
      <PanelHead title={tr("Goods and trade")} />
      <div className={m.ship} data-here={!!ship || undefined}>
        <h3><Icon name="ship" /> {tr(trader.name)}{ship && <small>{tr("{n} days left", { n: ship.days })}</small>}</h3>
        {ship ? (
          <ul>
            {ship.wants.map((w) => {
              const have = Math.floor(stock[w.cargo]);
              const n = Math.min(have, w.left);
              return (
                <li key={w.cargo} data-want={w.cargo}>
                  <GoodIcon good={cargoOf(w.cargo)} />
                  <span><b>{tr(cargoName(w.cargo, realm))}</b><small>{tr("Wants {n} more, {p} mon each", { n: w.left, p: w.price })}</small></span>
                  <button type="button" className={css.main} data-ship-sell="" disabled={!n} onClick={() => sell(w.cargo, n, false)}>{!w.left ? tr("All bought") : n ? tr("Sell {n} for {p} mon", { n, p: number(n * w.price) }) : tr("None in store")}</button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>{market.next === null ? tr(town.rank < 1 && !town.sandbox ? "Traders come once this is a village with a workshop." : "Traders come once a workshop makes something to sell.") : market.next > 0 ? tr("The next one comes in about {n} days. Fill the store until then.", { n: market.next }) : tr("The next one can come any day now.")}</p>
        )}
        <label className={m.auto}><input type="checkbox" checked={market.auto} data-auto="" onChange={(e) => send({ do: "auto", on: e.target.checked })} /> {tr("Sell to every trader without asking me")}</label>
      </div>
      <h3>{tr("Goods in store")}</h3>
      <p className={css.aside}>{tr("Room for {n} of each kind. A harbour adds more.", { n: room })}</p>
      <ul className={m.stock}>
        {CARGO.map((c) => {
          const n = Math.floor(stock[c.id]);
          const made = works.some((w) => w.work.cargo === c.id);
          return (
            <li key={c.id} data-cargo={c.id}>
              <GoodIcon good={c} />
              <span>
                <b>{tr(c.names[realm])}</b>
                <span className={m.bar} role="meter" aria-label={tr(c.names[realm])} aria-valuemin={0} aria-valuemax={room} aria-valuenow={n}><i style={{ width: `${Math.min(100, (100 * n) / room)}%` }} data-full={n >= room - 1 || undefined} /></span>
              </span>
              <output>{n}</output>
              {n > 0 || made ? <button type="button" data-local="" disabled={!n} onClick={() => sell(c.id, n, true)}>{n ? tr("Sell in town, {p} mon", { p: number(Math.round(n * c.value * LOCAL)) }) : tr("None in store")}</button>
                : <button type="button" onClick={() => build(makerKey(c.id, realm))}><Icon name="box" size={16} /> {tr(defOf(makerKey(c.id, realm)).label)}</button>}
            </li>
          );
        })}
      </ul>
      {works.length > 0 && (
        <>
          <h3>{tr("Workshops that make trade goods")}</h3>
          <ul className={m.works}>
            {works.map((w) => (
              <li key={w.id} data-stands={w.work.why ? "" : undefined}>
                <span className={m.face} aria-hidden="true"><Thumb id={w.key} /></span>
                <span>
                  <b>{w.given ?? tr(defOf(w.key).label)}</b>
                  <small>{w.work.why ? tr(w.work.why === "Needs {what}" ? "It stands still: no {what} in store." : WHY_STILL[w.work.why], w.work.lacks && { what: cargoName(w.work.lacks, realm) }) : tr("Makes {n} {what} a month.", { n: Math.round(w.work.makes), what: cargoName(w.work.cargo, realm) })}</small>
                </span>
                <button type="button" onClick={() => look(w.at)}>{tr("Look")}</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className={css.aside}>{tr("Traders served: {n}. Earned with goods so far: {m} mon.", { n: market.served, m: number(Math.round(market.earned)) })}</p>
    </section>
  );
}
