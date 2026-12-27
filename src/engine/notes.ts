import type { Camera } from "./camera";

type Kind = "gain" | "cost" | "good";
const COLOUR: Record<Kind, string> = { gain: "#ffe193", cost: "#ffb59a", good: "#fbf0d8" };
const LIFE = 1500;
const MOST = 12;

/** A pointing hand on a 16x16 grid: d outline, w skin, r sleeve. */
const HAND = ["    dd          ", "   dwwd         ", "   dwwd         ", "   dwwd         ", "   dwwddd       ", "   dwwdwwddd    ", "   dwwdwwdwwdd  ", "dd dwwdwwdwwdwd ", "dwddwwwwwwwwdwd ", "dwwdwwwwwwwwwwd ", " dwwwwwwwwwwwwd ", "  dwwwwwwwwwwwd ", "  dwwwwwwwwwwd  ", "   dwwwwwwwwwd  ", "   rrrrrrrrrr   ", "   rrrrrrrrrr   "];
const INK: Record<string, string> = { d: "#232241", w: "#fbf0d8", r: "#cf4035" };

/** Short words that rise from the island, and the hand of the guide. They keep their size at every zoom. */
export class Notes {
  private layer = document.createElement("div");
  private callers = document.createElement("div");
  private hand = document.createElement("canvas");
  /** No words rise. The hand of the guide still points. */
  quiet = false;
  private at: { x: number; y: number } | null = null;
  private list: { el: HTMLElement; x: number; y: number; born: number }[] = [];

  constructor(host: HTMLElement) {
    this.layer.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;font:1.5rem/1 'Jersey 10',system-ui,sans-serif";
    this.layer.setAttribute("aria-hidden", "true");
    host.appendChild(this.layer);
    this.callers.className = "vellixel-calls";
    host.appendChild(this.callers);
    this.hand.width = this.hand.height = 16;
    this.hand.dataset.hand = "";
    this.hand.style.cssText = "position:absolute;left:0;top:0;width:48px;height:48px;image-rendering:pixelated;visibility:hidden";
    const g = this.hand.getContext("2d")!;
    HAND.forEach((row, y) => [...row].forEach((c, x) => {
      if (!INK[c]) return;
      g.fillStyle = INK[c];
      g.fillRect(x, y, 1, 1);
    }));
    this.layer.appendChild(this.hand);
  }

  /** `x` and `y` are world pixels. */
  add(text: string, kind: Kind, x: number, y: number): void {
    if (this.quiet) return;
    if (this.list.length >= MOST) this.list.shift()!.el.remove();
    const el = document.createElement("span");
    el.textContent = text;
    el.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;color:${COLOUR[kind]};text-shadow:2px 0 #232241,-2px 0 #232241,0 2px #232241,0 -2px #232241,2px 2px #232241,-2px 2px #232241`;
    this.layer.appendChild(el);
    this.list.push({ el, x, y, born: performance.now() });
  }

  private marks: { el: HTMLElement; x: number; y: number }[] = [];
  /** Marks that can be pressed, each with an exclamation mark and what is missing there. */
  calls(list: { text: string; more: string; hot: boolean; x: number; y: number; act: () => void }[]): void {
    for (const p of this.marks) p.el.remove();
    this.marks = list.map(({ text, more, hot, x, y, act }) => {
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.call = "";
      if (hot) el.dataset.hot = "";
      const bang = document.createElement("i");
      bang.textContent = "!";
      const words = document.createElement("span");
      words.textContent = text;
      const small = document.createElement("small");
      small.textContent = more;
      words.append(small);
      el.append(bang, words);
      el.addEventListener("click", act);
      this.callers.appendChild(el);
      return { el, x, y };
    });
  }

  private plates: { el: HTMLElement; x: number; y: number }[] = [];
  /** Names that stay where they are. */
  signs(list: { text: string; x: number; y: number; road: boolean }[]): void {
    for (const p of this.plates) p.el.remove();
    this.plates = list.map(({ text, x, y, road }) => {
      const el = document.createElement("span");
      el.textContent = text;
      el.dataset.sign = road ? "road" : "district";
      el.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px 5px;font-size:${road ? 1.1 : 1.35}rem;color:${road ? "#373b60" : "#fbf0d8"};background:${road ? "#f0dcc0" : "rgb(35 34 65 / .78)"};box-shadow:0 2px 0 #232241`;
      this.layer.prepend(el);
      return { el, x, y };
    });
  }

  /** Puts the tip of the finger on a place, or takes the hand away. */
  point(at: { x: number; y: number } | null): void {
    this.at = at;
  }

  place(cam: Camera): void {
    const k = cam.scale / (window.devicePixelRatio || 1);
    const now = performance.now();
    this.list = this.list.filter((n) => {
      const t = (now - n.born) / LIFE;
      if (t >= 1) {
        n.el.remove();
        return false;
      }
      n.el.style.transform = `translate(${Math.round((n.x - cam.left) * k)}px, ${Math.round((n.y - cam.top) * k - t * 42)}px) translate(-50%, -100%)`;
      n.el.style.opacity = String(t > 0.7 ? (1 - t) / 0.3 : 1);
      return true;
    });
    for (const p of this.plates) p.el.style.transform = `translate(${Math.round((p.x - cam.left) * k)}px, ${Math.round((p.y - cam.top) * k)}px) translate(-50%, -50%)`;
    this.callers.dataset.far = String(k < 0.75);
    for (const p of this.marks) p.el.style.transform = `translate(${Math.round((p.x - cam.left) * k)}px, ${Math.round((p.y - cam.top) * k)}px) translate(-50%, -100%)`;
    this.hand.style.visibility = this.at ? "visible" : "hidden";
    if (this.at) this.hand.style.transform = `translate(${Math.round((this.at.x - cam.left) * k - 13)}px, ${Math.round((this.at.y - cam.top) * k - 2)}px)`;
  }

  clear(): void {
    for (const n of this.list) n.el.remove();
    this.list = [];
    this.at = null;
    this.calls([]);
  }

  destroy(): void {
    this.callers.remove();
    this.layer.remove();
  }
}
