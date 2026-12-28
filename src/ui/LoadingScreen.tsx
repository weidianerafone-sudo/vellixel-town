"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { countryOf } from "../city/realm";
import { tr, useLang } from "../i18n";
import { useOptions } from "../state/options";
import { useIsland } from "../state/store";
import css from "./loading.module.css";
import { Opening } from "./opening";
import { Dive } from "./dive";
import { Launch } from "./launch";
import { Voyage } from "./voyage";

const TIPS = [
  "Paint a zone beside a road. People build the houses themselves.",
  "A well is cheap, and no home grows without water.",
  "The space bar stops and starts the days.",
  "Stone roads carry far more people than dirt paths.",
  "Drag a card from the menu straight onto the island.",
  "Bell towers keep a small fire from becoming a large one.",
  "The maps panel shows which homes a service does not reach.",
  "Missions bring gifts from the lord.",
  "Offices, restaurants, boats and guests each have a tax of their own.",
  "Merchants and nobles want schools, doctors and clean streets.",
  "A corner post makes a crossing pass twice as many people.",
  "Palanquins, boats and trams take trips off crowded roads.",
  "A merchant town can build a gate to the magic world.",
  "Trees around the magic gate keep it calm.",
  "Domes of barrier pylons keep dragons and falling stars out.",
  "Every way between two towns adds to their trade.",
];
/** How much of the way each step of the start is worth. */
const STEPS = [0.08, 0.3, 0.45, 0.65, 0.85];
/** Seconds that the whole bar takes at least: the first time, on later visits, and for another island. */
const FILL = [0.9, 0.5, 0.4];
/** Seconds for what is left of the bar once the island is there. Nobody waits for the picture. */
const REST = 0.2;
const CLOSE = 0.3;
const PART = 0.45;
const SEEN = "vellixel-opened";

const beenHere = () => {
  try {
    const before = localStorage.getItem(SEEN);
    localStorage.setItem(SEEN, "1");
    return !!before;
  } catch {
    return false;
  }
};

/** Covers the page from the first paint. The castle grows with the bar; then golden clouds close the picture and part above the island. */
export default function LoadingScreen() {
  const curtain = useIsland((s) => s.curtain);
  const error = useIsland((s) => s.error);
  const first = useRef(true);
  return curtain && !error ? <Screen first={first} /> : null;
}

function Screen({ first }: { first: RefObject<boolean> }) {
  useLang((s) => s.lang);
  const ready = useIsland((s) => s.ready && !s.opening);
  const voyage = useIsland((s) => s.voyage);
  const doing = voyage ? "On the way to {place}" : "Drawing the island";
  const place = voyage ? countryOf(voyage).name : "";
  const [phase, setPhase] = useState<"wait" | "open">("wait");
  const [tip, setTip] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const hurry = useRef(false);

  useEffect(() => {
    const { set, voyage } = useIsland.getState();
    // Only the gate and the rocket have a scene of their own. Other towns are reached by road or ship.
    const ends = [voyage, useIsland.getState().realm];
    const flight = voyage !== null && ends.includes("sky");
    const dive = voyage !== null && ends.includes("deep");
    const portal = voyage !== null && (flight || dive || ends.includes("moon"));
    const Scene = dive ? Dive : flight ? Launch : portal ? Voyage : Opening;
    if (new URLSearchParams(location.search).has("shot")) return set({ curtain: false });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fill = portal ? 1.4 : FILL[!first.current ? 2 : beenHere() ? 1 : 0];
    first.current = false;
    setTip(Math.floor(Math.random() * TIPS.length));
    const el = canvas.current!;
    const g = el.getContext("2d")!;
    let scene: Opening;
    let image: ImageData;
    const fit = () => {
      const cell = Math.max(2, Math.round(Math.min(innerWidth, innerHeight * 1.1) / 170));
      scene = new Scene(Math.ceil(innerWidth / cell), Math.ceil(innerHeight / cell));
      image = new ImageData(new Uint8ClampedArray(scene.cells.buffer), scene.w, scene.h);
      el.width = scene.w;
      el.height = scene.h;
      el.style.width = `${scene.w * cell}px`;
      el.style.height = `${scene.h * cell}px`;
    };
    fit();
    addEventListener("resize", fit);
    let [t, shown, full, close, frame] = [0, 0, 0, 0, 0];
    let last = performance.now();
    let drawn = -1;
    let open = false;
    let rest = 0;
    const step = (now: number) => {
      // A slow frame holds the picture instead of skipping part of it.
      const s = useIsland.getState();
      const done = s.ready && !s.opening;
      const dt = Math.min(done ? 0.12 : 0.05, Math.max(0, (now - last) / 1000));
      last = now;
      t += dt;
      // The player may do without the clouds.
      if (done && !portal && !useOptions.getState().intro) return set({ curtain: false });
      if (done) rest ||= Math.max(0.01, 1 - shown);
      const goal = done ? 1 : STEPS[Math.min(STEPS.length - 1, s.drawn)] + Math.min(0.08, t * 0.01);
      shown = Math.min(goal, shown + Math.max(dt / fill, done && (!portal || hurry.current) ? (rest * dt) / REST : 0));
      bar.current?.style.setProperty("--done", String(shown));
      bar.current?.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
      if (full > 0 && done) {
        if (calm) return set({ curtain: false });
        if (!open) setPhase("open");
        open = true;
        close += dt;
        if (close >= CLOSE + PART) return set({ curtain: false });
      }
      // One frame shows the full bar.
      if (shown >= 1) full += dt;
      // The picture moves at 30 frames a second, the clouds at every frame.
      const beat = Math.floor(now / 33);
      if (open || beat !== drawn) {
        drawn = beat;
        if (close < CLOSE) {
          scene.paint(calm ? 3 : t, shown);
          if (open) scene.clouds(close / CLOSE, t, false);
        } else scene.clouds(1 - (close - CLOSE) / PART, t, true);
        g.putImageData(image, 0, 0);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      set({ voyage: null });
      removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    if (phase !== "wait") return;
    const timer = setInterval(() => setTip((v) => (v + 1) % TIPS.length), 5000);
    const press = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") hurry.current = true;
    };
    addEventListener("keydown", press);
    return () => {
      clearInterval(timer);
      removeEventListener("keydown", press);
    };
  }, [phase]);

  return (
    <div className={css.screen} data-phase={phase} data-loading="" onPointerDown={() => (hurry.current = true)}>
      <canvas ref={canvas} className={css.scene} aria-hidden="true" />
      <p className={css.title} aria-hidden="true"><span>Vellixel</span> <span>Town</span></p>
      <div className={css.foot}>
        <p className={css.tip} key={tip}>{tr(TIPS[tip])}</p>
        <div ref={bar} className={css.bar} role="progressbar" aria-label={tr(doing, { place })} aria-valuemin={0} aria-valuemax={100}><i /><b /></div>
        <p role="status" className={css.text}>{ready ? tr("The gates open") : tr(doing, { place })}</p>
      </div>
    </div>
  );
}
