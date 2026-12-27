import { useCallback, useEffect, useRef, useState } from "react";
import { FOE_NAMES } from "../art/sprites/foes";
import { tr } from "../i18n";
import { challenge, type Challenge } from "../joy/joy";
import type { Realm } from "../joy/goods";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import h from "./joy.module.css";
import { paintScene, SCENE_H, SCENE_W } from "./huntScene";
import { picture } from "./thumb";

/** In every world the beast is met in another way, but the hand always needs the same thing: the right moment. */
const WAY: Record<Realm, { act: string; about: string; good: string; best: string; miss: string }> = {
  1: { act: "Ring the bell", about: "The old temple bell sends the catfish to sleep, if it is struck at the right moment.", good: "A clear tone!", best: "The whole valley hums!", miss: "A dull clonk. The ground shakes!" },
  2: { act: "Cast the seal", about: "Runes close around the golem while the circle glows.", good: "The rune holds!", best: "The circle blazes!", miss: "The rune breaks. The golem swings!" },
  3: { act: "Loose the arrow", about: "Arrows of light only fly true in the calm between two gusts.", good: "It flies!", best: "Straight as a sunbeam!", miss: "The wind takes it. Lightning strikes!" },
  4: { act: "Send the sonar", about: "The right echo tells the leviathan that this place is taken.", good: "It hears you!", best: "The deep answers!", miss: "Only noise. The domes tremble!" },
};
/** Blocks of the arc, and the middle and radius of it. */
const BLOCKS = 45;
const [CX, CY, R] = [120, 112, 96];
/** Seconds to act before the beast does. */
const PATIENCE = 14;
/** Degrees beside the green part that still count: the light is wider than a point. */
const GRACE = 5;
const MARGIN = 34;
const point = (deg: number, r = R): [number, number] => [CX - Math.cos((deg * Math.PI) / 180) * r, CY - Math.sin((deg * Math.PI) / 180) * r];

function Beast({ realm, great }: { realm: Realm; great: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const img = picture(`foe.${realm}`, 170);
    [el.width, el.height] = [img.width, img.height];
    el.getContext("2d")!.putImageData(img, 0, 0);
    // Whole steps keep the pixels square. The great beast is as large as the picture allows.
    el.style.width = `${img.width * (img.height * 2 <= (great ? 170 : 150) ? 2 : 1)}px`;
  }, [realm, great]);
  return <canvas ref={ref} width={1} height={1} role="img" aria-label={tr(FOE_NAMES[realm])} />;
}

function Backdrop({ realm }: { realm: Realm }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => paintScene(ref.current!.getContext("2d")!, realm), [realm]);
  return <canvas ref={ref} className={h.backdrop} width={SCENE_W} height={SCENE_H} aria-hidden="true" />;
}

type Phase = "ready" | "play" | "won" | "lost";

function Game({ realm, great, level, practice, done }: { realm: Realm; great: boolean; level: number; practice: boolean; done: (won: boolean, clean: boolean) => void }) {
  const way = WAY[realm];
  const rules: Challenge = challenge(practice ? 0 : level, great && !practice);
  const [left, setLeft] = useState(rules.strength);
  const [hearts, setHearts] = useState(rules.hearts);
  const [word, setWord] = useState(way.about);
  const arc = useRef<SVGGElement>(null);
  const dot = useRef<SVGSVGElement>(null);
  const beast = useRef<HTMLDivElement>(null);
  const live = useRef({ at: 0, way: 1, zone: 60 + Math.random() * 60, drawn: -1, t: 0, pace: rules.pace, wait: 0.7, over: false, left: rules.strength, hearts: rules.hearts });
  const { set } = useIsland.getState();

  const judge = useCallback((late = false) => {
    const g = live.current;
    if (g.over || (g.wait > 0 && !late)) return;
    const off = Math.abs(g.at - g.zone);
    const hit = !late && off <= rules.zone / 2 + GRACE;
    const best = hit && off <= rules.gold / 2;
    if (hit) g.left = Math.max(0, g.left - (best ? 2 : 1));
    else g.hearts--;
    setLeft(g.left);
    setHearts(g.hearts);
    setWord(late ? "Too slow! The beast was faster." : best ? way.best : hit ? way.good : way.miss);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      beast.current?.animate(
        hit ? { transform: ["translateX(0)", "translateX(10px)", "translateX(-8px)", "translateX(4px)", "translateX(0)"] } : { transform: ["translateY(0)", "translateY(18px) scale(1.12)", "translateY(0)"] },
        { duration: hit ? 320 : 380, easing: "ease-out" },
      );
    set({ cue: { kind: hit ? "good" : "bad", at: performance.now() } });
    // The next one is somewhere else, and a little faster.
    g.zone = MARGIN + Math.random() * (180 - 2 * MARGIN);
    g.pace *= hit ? 1.02 : 0.92;
    g.t = 0;
    g.wait = 0.45;
    if (g.left <= 0 || g.hearts <= 0) {
      g.over = true;
      setTimeout(() => done(g.left <= 0, g.hearts === rules.hearts), 650);
    }
  }, [done, rules.gold, rules.hearts, rules.zone, set, way]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const g = live.current;
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      if (!g.over) {
        if (g.wait > 0) g.wait -= dt;
        else {
          g.t += dt;
          g.at += g.way * g.pace * dt;
          if (g.at > 180) [g.at, g.way] = [360 - g.at, -1];
          if (g.at < 0) [g.at, g.way] = [-g.at, 1];
          if (g.t > PATIENCE) judge(true);
        }
      }
      const blocks = arc.current?.children;
      if (blocks && g.drawn !== g.zone) for (let i = 0; i < blocks.length; i++) {
        const off = Math.abs((i / (BLOCKS - 1)) * 180 - g.zone);
        const fill = off <= rules.gold / 2 ? "#ffe193" : off <= rules.zone / 2 ? "#7a9a44" : i % 2 ? "#545b7e" : "#474d70";
        blocks[i].setAttribute("fill", fill);
      }
      g.drawn = g.zone;
      const [x, y] = point(g.at);
      // Parts of a pixel are kept, and only this one small layer moves.
      if (dot.current) dot.current.style.transform = `translate3d(${(x / 2.4).toFixed(3)}cqw, ${(y / 2.4).toFixed(3)}cqw, 0)`;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [judge, rules.gold, rules.zone]);

  useEffect(() => {
    set({ steady: true });
    return () => set({ steady: false });
  }, [set]);

  // Space works wherever the focus is.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      judge();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [judge]);

  return (
    <div data-play="" data-left={left} data-hearts={hearts}>
      <div className={h.bars}>
        <span className={h.hp} role="img" aria-label={tr("Strength of the beast: {n}", { n: left })}>{Array.from({ length: rules.strength }, (_, i) => <i key={i} data-on={i < left || undefined} />)}</span>
        <span className={h.hearts} role="img" aria-label={tr("{n} hearts left", { n: hearts })}>{"♥".repeat(Math.max(0, hearts))}{"♡".repeat(rules.hearts - Math.max(0, hearts))}</span>
      </div>
      <div className={h.arena} data-realm={realm} onPointerDown={(e) => { e.preventDefault(); judge(); }}>
        <Backdrop realm={realm} />
        <div className={h.monster} ref={beast}><Beast realm={realm} great={great} /></div>
        <div className={h.meter}>
        <svg viewBox="0 0 240 124" shapeRendering="crispEdges" aria-hidden="true">
          <g ref={arc}>
            {Array.from({ length: BLOCKS }, (_, i) => {
              const [x, y] = point((i / (BLOCKS - 1)) * 180);
              return <rect key={i} x={Math.round(x) - 5} y={Math.round(y) - 5} width={10} height={10} fill="#545b7e" />;
            })}
          </g>
        </svg>
        <svg ref={dot} className={h.light} data-light="" viewBox="-10 -10 20 20" shapeRendering="crispEdges" aria-hidden="true">
            <rect x={-6} y={-9} width={12} height={18} fill="#373b60" />
            <rect x={-9} y={-6} width={18} height={12} fill="#373b60" />
            <rect x={-4} y={-7} width={8} height={14} fill="#fffaf0" />
            <rect x={-7} y={-4} width={14} height={8} fill="#fffaf0" />
            <rect x={-3} y={-3} width={6} height={6} fill="#cf4035" />
        </svg>
        </div>
      </div>
      <p className={h.word} role="status">{tr(word)}</p>
      <button type="button" className={`${css.main} ${h.strike}`} data-strike="" autoFocus onPointerDown={(e) => { if (!e.button) judge(); }}>{tr(way.act)}</button>
    </div>
  );
}

/** The yearly beast: what it is, a try without risk, and the game itself. The calendar waits while this is open. */
export default function Hunt() {
  const joy = useIsland((s) => s.joy);
  const ref = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [practice, setPractice] = useState(false);
  const [round, setRound] = useState(0);
  // What is fought stays on screen after the island let go of it.
  const [hunt] = useState(joy?.hunt ?? null);
  const { set, send } = useIsland.getState();
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  // A last press of Space must not reach the island, where it pauses the days.
  useEffect(() => {
    const quiet = (e: KeyboardEvent) => e.key === " " && e.stopPropagation();
    const el = ref.current!;
    el.addEventListener("keydown", quiet);
    return () => el.removeEventListener("keydown", quiet);
  }, []);
  const realm = hunt?.realm ?? joy?.realm ?? 1;
  const done = useCallback((won: boolean, clean: boolean) => {
    if (!practice) send({ do: "settle", won, clean });
    setPhase(won ? "won" : "lost");
  }, [practice, send]);
  const start = (easy: boolean) => {
    setPractice(easy);
    setRound((n) => n + 1);
    setPhase("play");
  };
  const tries = joy?.hunt?.tries ?? 0;
  const close = () => ref.current!.close();
  return (
    <dialog ref={ref} className={`${css.ask} ${h.hunt}`} aria-labelledby="hunt-title" data-hunt={phase} onClose={() => set({ panel: null })}>
      <div>
        <h2 id="hunt-title">{tr(FOE_NAMES[realm])}{hunt?.great ? ` (${tr("great beast")})` : ""}</h2>
        {phase === "play" ? (
          <Game key={round} realm={realm} great={!!hunt?.great} level={hunt?.level ?? 1} practice={practice} done={done} />
        ) : (
          <>
            <div className={h.arena} data-realm={realm}><Backdrop realm={realm} /><div className={h.monster}><Beast realm={realm} great={!!hunt?.great} /></div></div>
            {phase === "ready" && <p>{tr(WAY[realm].about)} {tr("Stop the light in the green part of the arc. The golden part counts twice.")}</p>}
            {phase === "won" && <p><b>{tr(practice ? "Well done! The real beast is faster." : "The beast gives up and trots home. Its trophy waits in your inventory.")}</b></p>}
            {phase === "lost" && <p><b>{tr(practice ? "Not yet. Watch the light for a moment, then try again." : tries ? "It got away this time." : "The beast went home over the roofs. It will be back next year.")}</b></p>}
            {hunt && phase === "ready" && <p className={css.aside}>{tr("Year {n}. Strength {m}.", { n: joy?.year ?? 1, m: challenge(hunt.level, hunt.great).strength })} {tr("{n} tries left", { n: tries })}</p>}
            {(!hunt || joy?.hunt || phase === "won" || practice) && (
              <div className={css.actions}>
                {joy?.hunt && !(phase === "won" && !practice) && <button type="button" className={css.main} data-face="" autoFocus onClick={() => start(false)}>{tr(phase === "lost" && !practice ? "Try again" : "Face it")}</button>}
                {!(phase === "won" && !practice) && <button type="button" data-practice="" onClick={() => start(true)}>{tr("Practise")}</button>}
              </div>
            )}
            <button type="button" onClick={close}>{tr(phase === "won" && !practice ? "Hooray!" : "Later")}</button>
          </>
        )}
      </div>
    </dialog>
  );
}
