import { useEffect, useRef, type PointerEvent } from "react";
import { tr } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import { minimap } from "./minimap";

/** The whole island in a corner, with a frame around what is on screen. A click or a drag looks somewhere else. */
export default function MiniMap({ inside }: { inside?: boolean }) {
  const picture = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLElement>(null);
  useEffect(() => {
    let run = 0;
    let drawn = -1;
    let at = 0;
    let world: unknown = null;
    const step = (now: number) => {
      run = requestAnimationFrame(step);
      const c = useIsland.getState().chart?.();
      if (!c || !picture.current?.checkVisibility()) return;
      if (c.world !== world || (c.revision !== drawn && now - at > 3000)) {
        [world, drawn, at] = [c.world, c.revision, now];
        picture.current.src = minimap(c.world);
      }
      const { view, terrain } = c;
      const cut = (v: number) => Math.max(0, Math.min(100, v * 100));
      const [l, r, t, b] = [cut(view.left / terrain.w), cut((view.left + view.w) / terrain.w), cut(view.top / terrain.h), cut((view.top + view.h) / terrain.h)];
      Object.assign(frame.current!.style, { left: `${l}%`, width: `${r - l}%`, top: `${t}%`, height: `${b - t}%` });
    };
    run = requestAnimationFrame(step);
    return () => cancelAnimationFrame(run);
  }, []);
  const go = (e: PointerEvent<HTMLElement>) => {
    if (e.type === "pointermove" && !e.buttons) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const c = useIsland.getState().chart?.();
    if (!c) return;
    const box = e.currentTarget.getBoundingClientRect();
    const part = (v: number) => Math.max(0, Math.min(1, v));
    useIsland.getState().send({ do: "goto", x: part((e.clientX - box.left) / box.width) * c.terrain.w, y: part((e.clientY - box.top) / box.height) * c.terrain.h });
  };
  return (
    <div className={`${css.chart} ${inside ? css.inside : ""}`} role="img" aria-label={tr("Map of the island. Click it to look somewhere else.")} onPointerDown={go} onPointerMove={go}>
      <img ref={picture} alt="" draggable={false} />
      <i ref={frame} />
    </div>
  );
}
