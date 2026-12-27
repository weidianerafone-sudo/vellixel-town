import type { Camera } from "./camera";
import { tr } from "../i18n";

/** Somebody who can talk: where their head is, or nothing when they are gone or out of view. */
export type Head = () => { x: number; y: number } | null;

interface Bubble {
  who: object;
  head: Head;
  el: HTMLElement;
  left: number;
}

/** The pictures of the bubbles, on a 9x9 grid like the signs over the roofs. */
const INK: Record<string, string> = { r: "#cf4035", o: "#ee7440", y: "#fdb04e", d: "#232241", a: "#3a8689", g: "#4f8148", b: "#545b7e", p: "#ee8499", s: "#80758a", t: "#9d6246", l: "#aab5be" };
const FACE = [" yyyyyyy ", "yyyyyyyyy", "yydyyydyy", "yydyyydyy", "yyyyyyyyy"];
const ART: Record<number, string[]> = {
  0: ["    a    ", "   aaa   ", "   aaa   ", "  aaaaa  ", " aaaaaaa ", " alaaaaa ", " alaaaaa ", "  aaaaa  ", "   aaa   "],
  1: ["    r    ", "   rr    ", "  rrr r  ", "  rrorr  ", " rroorrr ", " rooyorr ", " royyyor ", "  oyyyo  ", "   yyy   "],
  2: ["rrrrrrrrr", " rrrrrrr ", "  r   r  ", " rrrrrrr ", "  r   r  ", "  r   r  ", "  r   r  ", "  r   r  ", "  r   r  "],
  3: ["    ppppp", "    ppppp", "    p   p", "    p   p", "    p   p", "  ppp ppp", " pppppppp", " pppp ppp", "  pp   p "],
  4: ["         ", "bbbb bbbb", "blllblllb", "blllblllb", "blllblllb", "blllblllb", "blllblllb", "bbbbbbbbb", "    b    "],
  5: ["         ", "   rrr   ", "   rrr   ", " rrrrrrr ", " rrrrrrr ", " rrrrrrr ", "   rrr   ", "   rrr   ", "         "],
  6: [" bbbbbbb ", " bllllab ", " bllllab ", " bllllab ", " bllllab ", " bllllab ", "  bllab  ", "   bab   ", "    b    "],
  7: ["       tt", "      tt ", "     tt  ", "    tt   ", "  yytt   ", " yyyyy   ", "yyyyyy   ", "yyoyy    ", "yoyo     "],
  8: ["  sssss  ", " sssssss ", " ss t ss ", "    t    ", "    t    ", "    t    ", "    t    ", "    t    ", "    t    "],
  9: ["  sssss  ", "  ss ss  ", "  sssss  ", " sss sss ", " sssssss ", " sss sss ", "sssssssss", "ssss ssss", "sssssssss"],
  10: ["         ", "   lll   ", "  lllll  ", " lllllll ", "rrrrrrrrr", "rrrrrrrrr", " rrrrrrr ", "  rrrrr  ", "   rrr   "],
  11: ["   ggg   ", "ggggggggg", " bbbbbbb ", " blblblb ", " blblblb ", " blblblb ", " blblblb ", " blblblb ", " bbbbbbb "],
  12: ["  sssss  ", " sssssss ", " sslllss ", " sssssss ", " sslllss ", " sssssss ", " sssssss ", "ggsssssgg", "ggggggggg"],
  13: [" rr   rr ", "rrrr rrrr", "rprrrrrrr", "rprrrrrrr", "rrrrrrrrr", " rrrrrrr ", "  rrrrr  ", "   rrr   ", "    r    "],
  14: [...FACE, "ydyyyyydy", "yydddddyy", " yyyyyyy "],
  15: [...FACE, "yyydddyyy", "yydyyydyy", " yyyyyyy "],
  16: [" ooooooo ", "odooooodo", "oodooodoo", "oodooodoo", "ooooooooo", "ooodddooo", "oodooodoo", " ooooooo "],
  17: [" ggggggg ", "ggggggggg", "gdggdggdg", "ggdggdggg", "ggggggggg", "ggggggggg", "ggdgdgdgg", " gdgdgdg "],
  18: ["  aaaaaaa", "  aaaaaaa", "  a     a", "  a     a", "  a     a", " aa    aa", "aaa   aaa", "aaa   aaa", " a     a "],
  19: ["  yyyyy  ", " yyoooyy ", "yyoyyyoyy", "yoyyoyyoy", "yoyyoyyoy", "yoyyoyyoy", "yyoyyyoyy", " yyoooyy ", "  yyyyy  "],
  20: ["bbbbb    ", "   b     ", "  b      ", " b   bbbb", "bbbbb  b ", "      b  ", "     bbbb", "         ", "         "],
  21: ["   rrr   ", "   rrr   ", "   rrr   ", "   rrr   ", "   rrr   ", "    r    ", "         ", "   rrr   ", "   rrr   "],
  23: ["  lllll  ", " llyyyll ", " lyyyyyl ", " lyyyyyl ", " llyyyll ", "  llyll  ", "   sss   ", "   sss   ", "    s    "],
  22: ["    y    ", "    y    ", "   yyy   ", "yyyyyyyyy", " yyyyyyy ", "  yyyyy  ", "  yyyyy  ", " yyy yyy ", " y     y "],
};

/** The picture of a feeling, for the bubbles and for the list. */
export const signPath = (n: number): [fill: string, d: string][] => {
  const paths = new Map<string, string>();
  (ART[n] ?? ART[14]).forEach((row, y) => [...row].forEach((c, x) => INK[c] && paths.set(c, `${paths.get(c) ?? ""}M${x} ${y}h1v1h-1z`)));
  return [...paths].map(([c, d]) => [INK[c], d]);
};

const LONG = 5.2;
const SHORT = 2.6;

/** Bubbles over people and animals: what they say, or a small picture of what they feel. */
export class Talk {
  private layer = document.createElement("div");
  private all: Bubble[] = [];

  constructor(host: HTMLElement) {
    this.layer.className = "vellixel-talk";
    this.layer.setAttribute("aria-hidden", "true");
    host.appendChild(this.layer);
  }

  get words(): number {
    return this.all.filter((b) => b.el.dataset.words !== undefined).length;
  }
  get signs(): number {
    return this.all.length - this.words;
  }
  busy(who: object): boolean {
    return this.all.some((b) => b.who === who);
  }

  /** Whether words over this place would cover those of somebody else. `k` is the size of a pixel on screen. */
  crowded(at: { x: number; y: number }, k: number): boolean {
    return this.all.some((b) => {
      const p = b.head();
      return p !== null && Math.abs(p.x - at.x) * k < 250 && Math.abs(p.y - at.y) * k < 84;
    });
  }

  /** Without words it is only the picture. */
  say(who: object, head: Head, sign: number, mood: number, text?: string, name?: string, values?: Record<string, number>): void {
    this.hush(who);
    const el = document.createElement("div");
    el.dataset.mood = mood < 0 ? "bad" : "good";
    el.innerHTML = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges">${signPath(sign).map(([f, d]) => `<path fill="${f}" d="${d}"/>`).join("")}</svg>`;
    if (text) {
      el.dataset.words = "";
      const p = document.createElement("span");
      if (name) p.append(Object.assign(document.createElement("b"), { textContent: name }));
      p.append(tr(text, values));
      el.append(p);
    }
    this.layer.appendChild(el);
    this.all.push({ who, head, el, left: text ? LONG : SHORT });
  }

  private hush(who: object): void {
    this.all = this.all.filter((b) => b.who !== who || (b.el.remove(), false));
  }

  /** `size` is the room for the bubbles in CSS pixels. */
  place(cam: Camera, dt: number, size: { w: number; h: number }): void {
    const k = cam.scale / (window.devicePixelRatio || 1);
    this.all = this.all.filter((b) => {
      b.left -= dt;
      const at = b.left > 0 ? b.head() : null;
      if (!at) {
        b.el.remove();
        return false;
      }
      const x = (at.x - cam.left) * k;
      const y = (at.y - cam.top) * k;
      // Words stay inside the window, and the tail keeps pointing at whoever speaks.
      const half = b.el.dataset.words === undefined ? 0 : Math.min(120, b.el.offsetWidth / 2) + 6;
      const mid = Math.max(half, Math.min(size.w - half, x));
      b.el.style.setProperty("--tail", `${Math.round(x - mid)}px`);
      b.el.style.transform = `translate(${Math.round(mid)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      b.el.style.opacity = String(Math.min(1, b.left / 0.3));
      return true;
    });
  }

  clear(): void {
    for (const b of this.all) b.el.remove();
    this.all = [];
  }
  destroy(): void {
    this.layer.remove();
  }
}
