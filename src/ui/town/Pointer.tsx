import { useEffect, useRef } from "react";
import { roomy, useOptions } from "../../state/options";
import t from "./town.module.css";

/** A frame and an arrow around the first of these buttons that is on screen, wherever it moves. */
export default function Pointer({ at }: { at: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = at.join("|");
  useEffect(() => {
    let frame = 0;
    let last: Element | null = null;
    let tries = 0;
    let since = 0;
    const step = () => {
      frame = requestAnimationFrame(step);
      const el = ref.current!;
      const found = key.split("|").map((q) => document.querySelector<HTMLElement>(q)).find((e) => e?.checkVisibility());
      el.hidden = !found;
      if (!found) return;
      if (found !== last) {
        last = found;
        tries = 0;
        since = -1000;
      }
      // A menu that has just opened scrolls to its own tab first, so look again whether the goal really shows.
      if (tries < 4 && performance.now() - since > 350) {
        [tries, since] = [tries + 1, performance.now()];
        const q = found.getBoundingClientRect();
        const top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        if (!top || !found.contains(top)) found.scrollIntoView({ block: "nearest", inline: "center" });
      }
      // The frame lies in the menus, which may be drawn larger.
      const { ui } = useOptions.getState();
      const k = roomy() ? ui : Math.min(1, ui);
      const b = found.getBoundingClientRect();
      const r = { left: b.left / k, top: b.top / k, width: b.width / k, height: b.height / k };
      el.style.transform = `translate(${Math.round(r.left) - 4}px, ${Math.round(r.top) - 4}px)`;
      el.style.width = `${Math.round(r.width) + 8}px`;
      el.style.height = `${Math.round(r.height) + 8}px`;
      el.dataset.side = r.top < 130 ? "below" : "above";
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return <div ref={ref} className={t.pointer} hidden aria-hidden="true"><i /></div>;
}
