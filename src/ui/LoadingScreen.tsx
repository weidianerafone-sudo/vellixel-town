"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { tr, useLang } from "../i18n";
import { useIsland } from "../state/store";
import css from "./loading.module.css";
import { Opening } from "./opening";

const TIPS = [
  "Paint a zone beside a road. People build the houses themselves.",
  "A well is cheap, and no home grows without water.",
  "The space bar stops and starts the days.",
  "Stone roads carry far more people than dirt paths.",
  "Drag a card from the menu straight onto the island.",
  "Bell towers keep a small fire from becoming a large one.",
  "The maps panel shows which homes a service does not reach.",
  "Missions bring gifts from the lord.",
];
/** How much of the way each step of the start is worth. */
const STEPS = [0.08, 0.3, 0.45, 0.65, 0.85];
/** Seconds that the whole bar takes at least: the first time, on later visits, and for another island. */
const FILL = [2.6, 1.1, 0.7];
const HOLD = 0.45;
const CLOSE = 0.6;
const PART = 1;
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
  const [phase, setPhase] = useState<"wait" | "open">("wait");
  const [tip, setTip] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const hurry = useRef(false);

  useEffect(() => {
    const { set } = useIsland.getState();
    if (new URLSearchParams(location.search).has("shot")) return set({ curtain: false });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fill = FILL[!first.current ? 2 : beenHere() ? 1 : 0];
    first.current = false;
    setTip(Math.floor(Math.random() * TIPS.length));
    const el = canvas.current!;
    const g = el.getContext("2d")!;
    let scene: Opening;
    let image: ImageData;
    const fit = () => {
      const cell = Math.max(2, Math.round(Math.min(innerWidth, innerHeight * 1.1) / 170));
      scene = new Opening(Math.ceil(innerWidth / cell), Math.ceil(innerHeight / cell));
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
    const step = (now: number) => {
      // A slow frame holds the picture instead of skipping part of it.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      t += dt;
      const s = useIsland.getState();
      const done = s.ready && !s.opening;
      const goal = done ? 1 : STEPS[Math.min(STEPS.length - 1, s.drawn)] + Math.min(0.08, t * 0.01);
      shown = Math.min(goal, shown + dt / (hurry.current && done ? 0.3 : fill));
      bar.current?.style.setProperty("--done", String(shown));
      bar.current?.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
      if (shown >= 1) full += dt;
      if (full > (hurry.current || calm ? 0 : HOLD) && done) {
        if (calm) return set({ curtain: false });
        if (!open) setPhase("open");
        open = true;
        close += dt;
        if (close >= CLOSE + PART) return set({ curtain: false });
      }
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
        <div ref={bar} className={css.bar} role="progressbar" aria-label={tr("Drawing the island")} aria-valuemin={0} aria-valuemax={100}><i /><b /></div>
        <p role="status" className={css.text}>{tr(ready ? "The gates open" : "Drawing the island")}</p>
      </div>
    </div>
  );
}
