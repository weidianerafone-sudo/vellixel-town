import { useEffect, useRef, useState } from "react";
import { REALMS, type Realm } from "../art/catalog";
import { defOf } from "../art/registry";
import { cityItem, RANKS, SERVICES, ZONE_PRICE, zoneOf } from "../city/rules";
import { number, tr } from "../i18n";
import { useIsland, type TownView } from "../state/store";
import { PLANS, type Plan } from "../world/plans";
import { quarterOf } from "../world/quarter";
import css from "./hud.module.css";
import Icon from "./Icon";
import PanelHead from "./PanelHead";
import { planPicture } from "./planPicture";
import s from "./plans.module.css";
import { later } from "./thumb";

function Picture({ plan }: { plan: Plan }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      later(() => {
        const el = ref.current;
        if (!el) return;
        const img = planPicture(plan);
        [el.width, el.height] = [img.width, img.height];
        el.getContext("2d")!.putImageData(img, 0, 0);
      }),
    [plan],
  );
  return <canvas ref={ref} width={2} height={1} aria-hidden="true" />;
}

/** What a quarter asks of a town: the price on level ground, and the rank of its most demanding part. */
function asks(plan: Plan, town: TownView): { price: number; rank: number; later: number } {
  const q = quarterOf(plan, true);
  const all = q.things.map((o) => cityItem(o.key)!);
  // A large district comes without what the town may not have yet.
  const cards = plan.big && !town.sandbox ? all.filter((c) => c.rank <= town.rank && (c.era ?? 0) <= town.era.now) : all;
  const ground = q.ground.reduce((sum, id) => sum + (id === null ? 0 : zoneOf(id) ? ZONE_PRICE : (cityItem(id)?.price ?? 0)), 0);
  return { price: Math.round(cards.reduce((sum, c) => sum + c.price, ground)), rank: Math.max(0, ...cards.map((c) => c.rank)), later: new Set(all.filter((c) => !cards.includes(c))).size };
}

/** The services in it, each once. */
const inside = (plan: Plan) => [...new Set(quarterOf(plan, true).things.filter((o) => SERVICES[o.key]).map((o) => defOf(o.key).label))];

/** Blocks of the plan where people build by themselves. */
const zones = (plan: Plan) => plan.ground.split("; ").filter((q) => /^[HSWFp] /.test(q)).length;

const HOME: Record<string, Realm> = { moon: "Magic", sky: "Cloud", deep: "Abyss" };
let last: Realm | null = null;

/** Ready-made quarters to look at, to learn from, and to put down in one go. */
export default function Plans({ town }: { town: TownView | null }) {
  const land = useIsland((q) => q.realm);
  const away = useIsland((q) => !!q.item);
  const here = HOME[town ? town.place : land] ?? "Japanese";
  const [picked, pick] = useState<Realm | null>(last);
  const realm = town ? here : (picked ?? here);
  const { set, say } = useIsland.getState();
  const take = (p: Plan) => {
    // The whole quarter should be in view while it is being placed.
    const { zoom } = useIsland.getState();
    const wide = (p.size[0] + p.size[1]) * 16;
    set({ item: `plan.${p.id}`, erasing: false, selected: null, layer: null, ...(zoom > 1 && wide * zoom > innerWidth ? { zoom: 1 } : {}) });
  };
  const list = PLANS.filter((p) => p.realm === realm && !(town && p.free)).sort((a, b) => Number(!!b.big) - Number(!!a.big));
  return (
    <section data-away={away || undefined} data-plans="" className={`${css.panel} ${css.menu} ${s.plans}`} aria-label={tr("Templates")}>
      <PanelHead title={tr("Templates")} />
      <p className={css.aside}>{tr(town ? "Not sure how to begin? Pick an example and put it on the island. Roads, services and zones are laid at once, and people build the houses." : "Not sure how to begin? Pick an example and put it on the island. Everything in it can be changed afterwards.")}</p>
      {!town && (
        <div className={css.realms} role="group" aria-label={tr("Style of the things")}>
          {REALMS.map((r) => <button key={r} type="button" data-realm={r} aria-pressed={r === realm} onClick={() => pick((last = r))}>{tr(r)}<small>{PLANS.filter((p) => p.realm === r).length}</small></button>)}
        </div>
      )}
      <ul className={s.list}>
        {list.map((p) => {
          const need = town && asks(p, town);
          const locked = !!need && !town!.sandbox && need.rank > town!.rank;
          const short = !!need && !town!.sandbox && !locked && need.price > town!.money;
          const why = locked ? tr("From the rank {name}", { name: tr(RANKS[need!.rank].name) }) : short ? tr("Not enough money") : null;
          const services = inside(p);
          return (
            <li key={p.id} data-plan={p.id} data-locked={locked || undefined}>
              <div className={s.picture}><Picture plan={p} /></div>
              <div className={s.words}>
                <h3>{tr(p.label)}{p.big && <small className={s.big}>{tr("{n} zones", { n: zones(p) })}</small>}</h3>
                <p>{tr(p.about)}.</p>
                <p className={css.aside}>{tr("Why it works")}: {tr(p.tip)}</p>
                {town && services.length > 0 && <p className={css.aside}>{tr("Services")}: {services.map((l) => tr(l)).join(", ")}</p>}
                {need && need.later > 0 && <p className={css.aside}>{tr("{n} services in it are still locked. Their places stay empty for later.", { n: need.later })}</p>}
              </div>
              <div className={s.foot}>
                <span>{tr("{w} x {d} tiles", { w: p.size[0], d: p.size[1] })}</span>
                {need && <span className={s.price}><Icon name="coin" size={16} />{town!.sandbox ? tr("Free") : number(need.price)}</span>}
                <button type="button" className={css.main} aria-disabled={!!why || undefined} aria-label={`${tr("Put it down")}: ${tr(p.label)}`} onClick={() => (why ? say(`${tr(p.label)}: ${why}`) : take(p))}>
                  {why ? <><Icon name={locked ? "lock" : "coin"} size={16} /> {why}</> : tr("Put it down")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
