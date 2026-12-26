import { useEffect, useRef, type HTMLAttributes, type PointerEvent } from "react";
import css from "./hud.module.css";

/** Scrolls its children either way, with a bamboo stalk for a scrollbar and a wheel that glides. */
export function Scroller({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const view = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const stalk = useRef<HTMLDivElement>(null);
  /** Where the glide is heading, or null when nothing glides. */
  const goal = useRef<number | null>(null);
  const grip = useRef<{ from: number; at: number } | null>(null);

  /** Sizes along the way it scrolls. */
  const measure = () => {
    const el = view.current!;
    const across = el.scrollWidth > el.clientWidth + 1;
    const [shown, whole, at] = across ? [el.clientWidth, el.scrollWidth, el.scrollLeft] : [el.clientHeight, el.scrollHeight, el.scrollTop];
    const long = Math.max(40, Math.round((shown * shown) / whole / 4) * 4);
    return { el, across, shown, most: whole - shown, at, long };
  };
  const put = (at: number) => {
    const { el, across } = measure();
    if (across) el.scrollLeft = at;
    else el.scrollTop = at;
  };

  useEffect(() => {
    const el = view.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    const draw = () => {
      const { across, shown, most, at, long } = measure();
      const [r, s] = [rail.current!, stalk.current!];
      r.hidden = most < 2;
      r.dataset.across = String(across);
      s.style.width = across ? `${long}px` : "";
      s.style.height = across ? "" : `${long}px`;
      const to = Math.round(((shown - long) * at) / Math.max(1, most));
      s.style.transform = across ? `translateX(${to}px)` : `translateY(${to}px)`;
      el.dataset.before = String(at > 2);
      el.dataset.after = String(at < most - 2);
      el.dataset.across = String(across);
    };
    const glide = (now: number) => {
      frame = 0;
      if (goal.current === null) return;
      const { at } = measure();
      const left = goal.current - at;
      const move = left * (1 - Math.exp(-14 * Math.min(0.05, (now - last) / 1000)));
      last = now;
      if (Math.abs(left) < 1.5) {
        put(goal.current);
        goal.current = null;
        return;
      }
      // Browsers may round the position, so every frame moves a whole pixel at least.
      put(at + Math.sign(left) * Math.max(1, Math.abs(move)));
      frame = requestAnimationFrame(glide);
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const { across, most, at, shown } = measure();
      const notch = e.deltaMode ? e.deltaY * 33 : e.deltaY;
      if (most < 2 || !notch) return;
      // Trackpads are smooth by themselves.
      if (Math.abs(notch) < 50 && !across) return void (goal.current = null);
      e.preventDefault();
      const to = Math.max(0, Math.min(most, (goal.current ?? at) + Math.sign(notch) * Math.min(Math.abs(notch), shown * 0.6)));
      if (calm.matches) return put(to);
      goal.current = to;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(glide);
      }
    };
    const stop = () => (goal.current = null);
    draw();
    const size = new ResizeObserver(draw);
    size.observe(el);
    el.addEventListener("scroll", draw, { passive: true });
    el.addEventListener("wheel", wheel, { passive: false });
    for (const k of ["pointerdown", "keydown", "focusin"]) el.addEventListener(k, stop);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      el.removeEventListener("scroll", draw);
      el.removeEventListener("wheel", wheel);
      for (const k of ["pointerdown", "keydown", "focusin"]) el.removeEventListener(k, stop);
    };
  }, []);

  const press = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    goal.current = null;
    const { across, shown, most, long, at } = measure();
    const box = rail.current!.getBoundingClientRect();
    const p = across ? e.clientX - box.left : e.clientY - box.top;
    let from = at;
    // Beside the stalk, it jumps under the pointer.
    if (e.target !== stalk.current) put((from = Math.max(0, Math.min(most, ((p - long / 2) / Math.max(1, shown - long)) * most))));
    grip.current = { from, at: p };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!grip.current) return;
    const { across, shown, most, long } = measure();
    const box = rail.current!.getBoundingClientRect();
    const p = across ? e.clientX - box.left : e.clientY - box.top;
    put(grip.current.from + ((p - grip.current.at) / Math.max(1, shown - long)) * most);
  };
  const release = () => (grip.current = null);

  return (
    <div className={css.scroller}>
      <div ref={view} className={`${css.view} ${className ?? ""}`} {...rest}>
        {children}
      </div>
      {/* Keys and touch scroll the list itself, so this is for the mouse only. */}
      <div ref={rail} className={css.rail} aria-hidden="true" onPointerDown={press} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}>
        <div ref={stalk} className={css.stalk} />
      </div>
    </div>
  );
}
