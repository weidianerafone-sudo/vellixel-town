import { useEffect, useRef } from "react";
import { ALTAR, COURTS, PIECE, SIGN_MOST, SIGNS, type HeavenView, type Sign } from "../../city/heaven";
import { countryOf } from "../../city/realm";
import { number, tr } from "../../i18n";
import { SUNRISE, useIsland, type TownView } from "../../state/store";
import css from "../hud.module.css";
import Icon from "../Icon";
import { Thumb } from "../Inventory";
import PanelHead from "../PanelHead";
import { showTab } from "./BuildMenu";
import h from "./heaven.module.css";
import t from "./town.module.css";

const show = (item: string) => {
  showTab(item);
  useIsland.getState().set({ panel: "inventory", item: null, erasing: false, selected: null });
};

/** The rocket on an island for building freely: it only flies there and back, and costs nothing. */
export function FreeRocket() {
  const abroad = useIsland((s) => s.realm === "sky");
  const { send } = useIsland.getState();
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Rocket base")}>
      <PanelHead title={tr("Rocket base")} />
      <p>{tr(abroad ? "Your own island waits far below, just as you left it." : "Above the clouds float islands of mint grass and pink trees. You build there as freely as here.")}</p>
      <button type="button" className={`${css.main} ${t.portal}`} data-travel={abroad ? "home" : "sky"} onClick={() => send({ do: "travel", to: abroad ? "home" : "sky" })}>
        <Icon name="rocket" />
        <span><b>{tr(abroad ? "Fly back home" : "Fly to the Cloud Kingdom")}</b></span>
      </button>
      <p className={css.aside}>{tr("All your islands are kept together in one save.")}</p>
    </section>
  );
}

/** The sun, in the four pieces that the courts hold. */
function Sun({ view }: { view: HeavenView }) {
  return (
    <div className={h.sun} role="img" aria-label={tr(view.sun ? "The sun shines above the clouds again!" : "{n} of 4 pieces of the sun", { n: view.pieces })}>
      {view.courts.map((c) => <i key={c.id} data-has={c.level >= PIECE || undefined} />)}
    </div>
  );
}

function Constellation({ id, level }: { id: Sign; level: number }) {
  const { stars } = SIGNS[id];
  return (
    <svg viewBox="-1 -1 14 12" aria-hidden="true">
      {stars.slice(1).map(([x, y], i) => <line key={i} x1={stars[i][0]} y1={stars[i][1]} x2={x} y2={y} data-lit={i + 1 < level || undefined} />)}
      {stars.map(([x, y], i) => <path key={i} d={`M${x} ${y - 1}l.35 .65l.65 .35l-.65 .35l-.35 .65l-.35 -.65l-.65 -.35l.65 -.35z`} data-lit={i < level || undefined} />)}
    </svg>
  );
}

/** Everything about the land above the clouds: the way there, the four courts, and the constellations. */
export function Heaven({ town }: { town: TownView }) {
  const view = town.heaven;
  const { send } = useIsland.getState();
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Cloud Kingdom")} data-heaven="">
      <PanelHead title={tr("Cloud Kingdom")} />
      <div className={h.top}>
        <Sun view={view} />
        <div>
          <p className={h.dust}><Icon name="star" /><b>{number(view.dust)}</b> {tr("star dust")}</p>
          <p className={css.aside}>{tr(view.sun ? "The sun is whole. The courts still have wishes, and they never run out." : view.pieces === 4 ? "All four pieces are here. Build the Altar of the sun!" : "Four courts broke the sun in anger. Grant each of them four wishes, and it gives back its piece.")}</p>
        </div>
      </div>
      {view.pieces === 4 && !view.sun && view.here && <button type="button" className={css.main} onClick={() => show(ALTAR)}>{tr("Show me")}</button>}
      <button type="button" className={`${css.main} ${t.portal}`} data-travel={view.here ? "home" : "sky"} disabled={!!view.why} onClick={() => send({ do: "travel", to: view.here ? "home" : "sky" })}>
        <Icon name="rocket" />
        <span><b>{tr(view.here ? "Fly back home" : view.known ? "Fly to your town in the clouds" : "Fly up and found a town")}</b>{!view.here && !view.known && <small>{tr("{n} mon", { n: number(countryOf("sky").price) })}</small>}</span>
      </button>
      {view.why && <p className={css.problem}>{tr(view.why)}</p>}
      {view.here && <p className={css.aside}>{tr(view.lying ? "{n} stars lie on the island. Tap them to gather star dust." : "Stars fall here every few days. Tap one to gather its dust.", { n: view.lying })}</p>}
      {view.known && (
        <>
          <h3>{tr("The four courts")}</h3>
          <ul className={h.courts}>
            {view.courts.map(({ id, level, ask }) => {
              const c = COURTS[id];
              const ready = !!ask && ask.have >= ask.need;
              return (
                <li key={id} data-court={id} data-ready={ready || undefined}>
                  <span className={h.face} aria-hidden="true"><Thumb id={c.face} /></span>
                  <div>
                    <span><b>{c.envoy}</b> <small>{tr(c.name)}. {tr(c.role)}</small></span>
                    <span className={h.gems} role="img" aria-label={tr("{n} wishes granted", { n: level })}>{Array.from({ length: PIECE }, (_, i) => <i key={i} data-has={i < level || undefined} />)}</span>
                    {ask ? (
                      <>
                        <q>{tr(ask.text)}</q>
                        <span className={t.goal}><b>{tr(ask.goal, ask.with)}</b><span>{number(ask.have)} / {number(ask.need)}</span></span>
                        <span className={t.bar2}><i style={{ width: `${Math.min(100, Math.round((100 * ask.have) / ask.need))}%` }} /></span>
                        <div className={css.actions}>
                          <button type="button" className={ready && view.here ? css.main : undefined} data-grant={id} disabled={!ready || !view.here} onClick={() => send({ do: "grant", court: id })}>{tr("Grant the wish")}</button>
                          {ask.item && !ready && view.here && <button type="button" onClick={() => show(ask.item!)}>{tr("Show me")}</button>}
                          <small>{[ask.dust ? tr("+{n} star dust", { n: ask.dust }) : "", ask.gift ? tr("+{n} mon", { n: number(ask.gift) }) : ""].filter(Boolean).join(", ")}</small>
                        </div>
                      </>
                    ) : <q>{tr("My piece is yours. Now help the others, and let us see the morning again.")}</q>}
                  </div>
                </li>
              );
            })}
          </ul>
          <h3>{tr("Constellations")}</h3>
          <p className={css.aside}>{tr("Star dust lights them, star by star. They shine for all of your towns, and for ever.")}</p>
          <ul className={h.signs}>
            {view.signs.map((s) => (
              <li key={s.id} data-sign={s.id}>
                <Constellation id={s.id} level={s.level} />
                <b>{tr(SIGNS[s.id].name)}</b>
                <small>{tr(SIGNS[s.id].about, { n: s.level ? s.now : s.then })}</small>
                <button type="button" data-kindle={s.id} disabled={s.price === null || (view.dust < s.price && !town.sandbox)} onClick={() => send({ do: "kindle", sign: s.id })}>
                  {s.price === null ? tr("Complete") : <><Icon name="star" size={16} /> {number(s.price)}<span className={css.hidden}> {tr("star dust")}, {s.level} / {SIGN_MOST}</span></>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** The sun comes back. The town waits while it is open. */
export function Sunrise() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} className={css.ask} aria-labelledby="sunrise-title" data-sunrise={SUNRISE} onClose={() => useIsland.getState().set({ dawn: null })}>
      <div>
        <h2 id="sunrise-title">{tr("The sun shines above the clouds again!")}</h2>
        <div className={t.gifts} aria-hidden="true"><Thumb id={ALTAR} />{([1, 2, 3, 4] as const).map((k) => <Thumb key={k} id={COURTS[k].face} />)}</div>
        <p>{tr("Yukiha, Hibari, Minamo and Soranji put their pieces on the altar at the same moment. For a breath nothing happens. Then it is morning, for the first time in 300 years.")}</p>
        <p><b>{tr("60 star dust, brighter stars, and courts whose wishes never end.")}</b></p>
        <button type="button" autoFocus onClick={() => ref.current!.close()}>{tr("Good morning")}</button>
      </div>
    </dialog>
  );
}
