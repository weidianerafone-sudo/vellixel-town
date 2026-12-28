import { MAX_BRUSH, toggleMotion, togglePause, useIsland, type Speed } from "../state/store";
import { useOptions } from "../state/options";
import type { Camera, Point } from "./camera";

/** What the tool in hand does with the pointer. Positions are in world pixels. */
export interface Tool {
  hover(at: Point, touch: boolean): void;
  leave(): void;
  /** True when the tool wants the drag that starts here, instead of the camera. */
  press(at: Point): boolean;
  drag(at: Point): void;
  release(at: Point): void;
  /** A second finger came down: forget the drag. */
  cancel(): void;
  tap(at: Point, touch: boolean): void;
  /** A card was let go over the island. */
  drop(at: Point): void;
}

/** Movement in CSS pixels that turns a click into a drag. */
const SLOP = 5;

/** Fields and dialogs keep their own keys. */
const typing = (e: KeyboardEvent) => (e.target as HTMLElement).closest?.(e.key === "Escape" ? "dialog" : "input, textarea, select, dialog") != null;

export class Controls {
  private abort = new AbortController();
  private keys = new Set<string>();
  private pointers = new Map<number, { x: number; y: number; from: Point; mode: "wait" | "pan" | "tool" | "pinch" }>();
  private pinch = 0;
  /** The island was dragged, pinched or scrolled. */
  moved = false;
  /** The mouse rests against this side of the window. */
  private rim = { x: 0, y: 0 };
  private last: { x: number; y: number; since: number } | null = null;

  constructor(private el: HTMLElement, private cam: Camera, private tool: Tool) {
    this.listen();
  }

  /** A drag of the tool is under way. */
  get busy(): boolean {
    return this.touches.some((p) => p.mode === "tool");
  }

  /** While a drag rests at the rim of the screen, the island moves on under it. */
  edge(): { x: number; y: number } {
    const none = { x: 0, y: 0 };
    const p = this.touches.find((q) => q.mode === "tool");
    if (!p) {
      this.last = null;
      return none;
    }
    const rim = Math.min(46, innerWidth / 9);
    const x = p.x < rim ? -1 : p.x > innerWidth - rim ? 1 : 0;
    const y = p.y < rim ? -1 : p.y > innerHeight - rim ? 1 : 0;
    if (!x && !y) {
      this.last = null;
      return none;
    }
    this.last ??= { x: p.x, y: p.y, since: performance.now() };
    return performance.now() - this.last.since > 260 ? { x: x * 0.6, y: y * 0.6 } : none;
  }

  /** Tells the tool again where the pointer is, after the island moved under it. */
  again(): void {
    const p = this.touches.find((q) => q.mode === "tool");
    if (p) this.tool.drag(this.cam.toWorld(p.x, p.y));
  }

  private get touches() {
    return [...this.pointers.values()];
  }

  private cursor(): void {
    const s = useIsland.getState();
    const pan = this.touches.some((p) => p.mode === "pan");
    this.el.style.cursor = pan ? "grabbing" : s.erasing || s.item ? "crosshair" : "grab";
  }

  private listen(): void {
    const o = { signal: this.abort.signal };
    const { el, cam, tool, pointers } = this;
    const at = (e: { clientX: number; clientY: number }) => cam.toWorld(e.clientX, e.clientY);

    el.addEventListener("pointerdown", (e) => {
      (document.activeElement as HTMLElement | null)?.blur();
      el.setPointerCapture(e.pointerId);
      const from = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "touch" && pointers.size) {
        if (this.touches.some((p) => p.mode === "tool")) tool.cancel();
        for (const p of this.touches) p.mode = "pinch";
        this.moved = true;
        pointers.set(e.pointerId, { ...from, from, mode: "pinch" });
        this.pinch = this.spread();
        cam.grab();
        return;
      }
      const main = e.button === 0;
      // Help that waits to be sent takes the tap, and a drag still moves the island.
      const mode = !main ? "pan" : useIsland.getState().aiming ? "wait" : tool.press(at(e)) ? "tool" : "wait";
      pointers.set(e.pointerId, { ...from, from, mode });
      if (mode !== "tool") cam.grab();
      this.cursor();
    }, o);

    el.addEventListener("pointermove", (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) {
        tool.hover(at(e), e.pointerType === "touch");
        return;
      }
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      if (p.mode === "wait") {
        if (Math.hypot(e.clientX - p.from.x, e.clientY - p.from.y) < SLOP) return;
        p.mode = "pan";
        this.moved = true;
        this.cursor();
      }
      Object.assign(p, { x: e.clientX, y: e.clientY });
      if (p.mode === "tool") {
        // The browser joins fast moves into one event, so a stroke reads them all.
        const all = e.getCoalescedEvents?.() ?? [];
        for (const c of all.length ? all : [e]) tool.drag(at(c));
      } else if (p.mode === "pan") cam.drag(dx, dy);
      else {
        cam.drag(dx / pointers.size, dy / pointers.size);
        const now = this.spread();
        const [a, b] = this.touches;
        if (b) cam.pinch(now / this.pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        this.pinch = now;
      }
    }, o);

    const up = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      pointers.delete(e.pointerId);
      const lost = e.type === "pointercancel";
      if (p.mode === "tool") lost ? tool.cancel() : tool.release(at(e));
      else if (p.mode === "wait") {
        cam.halt();
        if (lost) return this.cursor();
        if (useIsland.getState().call) useIsland.getState().set({ call: null });
        tool.tap(at(e), e.pointerType === "touch");
      } else if (p.mode === "pan") cam.drop();
      else if (!pointers.size) cam.halt();
      this.cursor();
    };
    el.addEventListener("pointerup", up, o);
    el.addEventListener("pointercancel", up, o);
    el.addEventListener("pointerleave", () => !pointers.size && tool.leave(), o);
    el.addEventListener("contextmenu", (e) => e.preventDefault(), o);
    this.cursor();
    this.abort.signal.addEventListener("abort", useIsland.subscribe(() => this.cursor()));

    // A card that is being dragged holds the pointer, so its moves are read from the window.
    window.addEventListener("pointermove", (e) => {
      if (!useIsland.getState().carrying) return;
      if (document.elementFromPoint(e.clientX, e.clientY) === el) tool.hover(at(e), false);
      else tool.leave();
    }, o);
    window.addEventListener("pointerup", (e) => {
      const s = useIsland.getState();
      if (!s.carrying) return;
      s.set({ carrying: false });
      if (document.elementFromPoint(e.clientX, e.clientY) === el) tool.drop(at(e));
      else {
        s.set({ item: null });
        tool.leave();
      }
    }, o);
    window.addEventListener("pointercancel", () => {
      if (useIsland.getState().carrying) useIsland.getState().set({ carrying: false, item: null });
    }, o);

    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.moved = true;
      // One notch of a wheel is about 100. Trackpads send many small ones, and a trackpad pinch even smaller.
      const pixels = e.deltaMode ? e.deltaY * 33 : e.deltaY;
      const { wheel, flip } = useOptions.getState();
      cam.scroll(((flip ? pixels : -pixels) / 100) * wheel * (e.ctrlKey && Math.abs(pixels) < 50 ? 6 : 1), { x: e.clientX, y: e.clientY });
    }, { ...o, passive: false });

    window.addEventListener("pointermove", (e) => {
      const side = (v: number, end: number) => (v < 6 ? -1 : v > end - 7 ? 1 : 0);
      this.rim = e.pointerType === "mouse" && !e.buttons ? { x: side(e.clientX, innerWidth), y: side(e.clientY, innerHeight) } : { x: 0, y: 0 };
    }, o);
    const off = () => (this.rim = { x: 0, y: 0 });
    window.addEventListener("blur", off, o);
    document.documentElement.addEventListener("pointerleave", off, o);

    window.addEventListener("keydown", (e) => this.key(e), o);
    window.addEventListener("keyup", (e) => this.keys.delete(e.key), o);
    window.addEventListener("blur", () => this.keys.clear(), o);
  }

  private spread(): number {
    const [a, b] = this.touches;
    return a && b ? Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) : 1;
  }

  private key(e: KeyboardEvent): void {
    if (typing(e)) return;
    const s = useIsland.getState();
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === "z") s.send({ do: e.shiftKey ? "redo" : "undo" });
      else if (key === "y") s.send({ do: "redo" });
      else return;
      e.preventDefault();
      return;
    }
    if (e.altKey) return;
    // Arrows inside a row of tabs or cards belong to that row.
    if (e.key.startsWith("Arrow")) {
      if (!(e.target as HTMLElement).closest?.("[role=tablist], [data-arrows]")) this.keys.add(e.key);
    } else if (key === "+" || key === "=") s.send({ do: "zoom", by: 1 });
    else if (key === "-") s.send({ do: "zoom", by: -1 });
    else if (key === "enter" && s.draft && !(e.target as HTMLElement).closest?.("button")) s.send({ do: "confirm", again: e.shiftKey });
    else if (key === "r") s.send({ do: "turn" });
    else if (key === "q") s.send({ do: "spin", back: e.shiftKey });
    else if (key === "h" && s.mode === "city") s.send({ do: "calls" });
    else if (key === "c" && s.alarms.some((a) => a.state === "open")) s.send({ do: "rescue" });
    else if (key === "v") s.send({ do: "clear-view" });
    else if (key === "delete" || key === "backspace") s.send({ do: "remove" });
    else if (key === "[") s.set({ brush: Math.max(1, s.brush - 1) });
    else if (key === "]") s.set({ brush: Math.min(MAX_BRUSH, s.brush + 1) });
    else if (key === "e") s.set({ erasing: !s.erasing, item: null, selected: null, panel: null });
    else if (key === "b") s.set({ panel: s.panel === "inventory" ? null : "inventory", erasing: false });
    else if (key === "t") s.set({ panel: s.panel === "plans" ? null : "plans", erasing: false, item: null, selected: null });
    else if (key === "p") toggleMotion();
    else if (key === "o") s.set({ panel: s.panel === "settings" ? null : "settings", erasing: false, item: null, selected: null });
    else if (key === " ") {
      // A button keeps the focus after a click. Only one that was reached with the keyboard may have the space bar.
      const button = (e.target as HTMLElement).closest?.<HTMLElement>("button");
      if (button?.matches(":focus-visible")) return;
      button?.blur();
      togglePause();
      e.preventDefault();
    } else if (/^[123]$/.test(key)) s.set({ speed: Number(key) as Speed });
    else if (key === "escape" && s.helping && !s.item && !s.draft && !s.panel) s.send({ do: "calls", off: true });
    else if (key === "escape") {
      if (s.aiming || s.call) s.set({ aiming: null, call: null });
      else if (s.draft) s.send({ do: "discard" });
      else if (s.carrying || s.item) s.set({ item: null, carrying: false });
      else if (s.selected) s.set({ selected: null });
      else if (s.person) s.set({ person: null });
      else if (s.erasing) s.set({ erasing: false });
      else if (s.layer) s.set({ layer: null });
      else s.set({ panel: null });
    }
  }

  get arrows(): { x: number; y: number } {
    const { pan, rim } = useOptions.getState();
    const one = (v: number, r: number) => Math.max(-1, Math.min(1, v + (rim ? r : 0))) * pan;
    return {
      x: one(+this.keys.has("ArrowRight") - +this.keys.has("ArrowLeft"), this.rim.x),
      y: one(+this.keys.has("ArrowDown") - +this.keys.has("ArrowUp"), this.rim.y),
    };
  }

  destroy(): void {
    this.abort.abort();
  }
}
