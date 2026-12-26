"use client";

import { useEffect, useRef, useState } from "react";
import { useIsland } from "../state/store";
import css from "./loading.module.css";

const BLOSSOMS = 5;
/** Screen pixels per square of the transition. */
const CELL = 12;
const OPEN_MS = 1200;
/** How long the full row of blossoms stays before the sea opens. */
const HOLD_MS = 350;
/** 4x4 Bayer order, the same dither the island uses. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Deep water, then shallow, then foam at the edge that opens. As RGBA words. */
const SEA = [0xff57331a, 0xff7a6724, 0xff93a967, 0xffb2d4a6];

function Blossom({ state }: { state: "open" | "next" | "closed" }) {
  return (
    <svg data-state={state} className={css.blossom} width="36" height="36" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <path className={css.petal} d="M3 0h3v3h3v3h-1v3h-3v-3h-1v3h-3v-3h-1v-3h3z" />
      <path className={css.heart} d="M4 4h1v1h-1z" />
    </svg>
  );
}

/** Draws the sea opening from the middle of the screen. Returns a function that stops it. */
function openSea(canvas: HTMLCanvasElement, done: () => void): () => void {
  const w = (canvas.width = Math.ceil(innerWidth / CELL));
  const h = (canvas.height = Math.ceil(innerHeight / CELL));
  canvas.style.width = `${w * CELL}px`;
  canvas.style.height = `${h * CELL}px`;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(w, h);
  const cells = new Uint32Array(image.data.buffer);
  // The moment each square opens, from 0 to about 1.
  const at = Float32Array.from(cells, (_, k) => {
    const [x, y] = [k % w, Math.floor(k / w)];
    const far = Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) / Math.SQRT1_2;
    return far * 0.8 + (BAYER[(y & 3) * 4 + (x & 3)] / 16) * 0.2;
  });
  const paint = (t: number) => {
    for (let k = 0; k < cells.length; k++) {
      const left = at[k] - t;
      cells[k] = left <= 0 ? 0 : SEA[left < 0.04 ? 3 : left < 0.1 ? 2 : left < 0.18 ? 1 : 0];
    }
    g.putImageData(image, 0, 0);
  };
  let t = -0.18;
  let last = performance.now();
  let frame = 0;
  const step = (now: number) => {
    // A slow frame holds the picture instead of skipping part of it.
    t += (Math.min(50, Math.max(0, now - last)) / OPEN_MS) * 1.18;
    last = now;
    paint(t);
    if (t < 1) frame = requestAnimationFrame(step);
    else done();
  };
  paint(t);
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/** Covers the page from the first paint until the first view is drawn, then opens onto the island. */
export default function LoadingScreen() {
  const ready = useIsland((s) => s.ready);
  const error = useIsland((s) => s.error);
  const drawn = useIsland((s) => s.drawn);
  const [phase, setPhase] = useState<"wait" | "open" | "gone">("wait");
  const sea = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (new URLSearchParams(location.search).has("shot")) setPhase("gone");
  }, []);

  useEffect(() => {
    if (!ready || phase !== "wait") return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setPhase(calm ? "gone" : "open"), HOLD_MS);
    return () => clearTimeout(t);
  }, [ready, phase]);

  useEffect(() => {
    if (phase === "open") return openSea(sea.current!, () => setPhase("gone"));
  }, [phase]);

  if (phase === "gone" || error) return null;
  if (phase === "open") return <canvas ref={sea} className={css.sea} aria-hidden="true" />;
  const full = ready ? BLOSSOMS : Math.min(BLOSSOMS - 1, drawn);
  return (
    <div className={css.screen}>
      <div className={css.row}>
        {Array.from({ length: BLOSSOMS }, (_, i) => (
          <Blossom key={i} state={i < full ? "open" : i === full ? "next" : "closed"} />
        ))}
      </div>
      <p role="status" className={css.text}>menggambar pulau</p>
    </div>
  );
}
