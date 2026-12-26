import { create } from "zustand";
import { ID } from "./i18n.id";
import { readPrefs, writePrefs } from "./state/prefs";

export type Lang = "id" | "en";

/** Indonesian comes first. English is the text in the code, so it also names each entry of the dictionary. */
export const useLang = create<{ lang: Lang }>(() => ({ lang: "id" }));

export function wakeLang(): void {
  setLang(readPrefs("lang").lang === "en" ? "en" : "id", false);
}

export function setLang(lang: Lang, keep = true): void {
  useLang.setState({ lang });
  document.documentElement.lang = lang;
  if (keep) writePrefs("lang", { lang });
}

const word = (text: string) => (useLang.getState().lang === "id" ? (ID[text] ?? text) : text);

export const number = (v: number) => (Math.round(v) || 0).toLocaleString(useLang.getState().lang === "id" ? "id-ID" : "en-US");

/** Text in the language of the player. `with` fills the places in braces; words among them are translated too. */
export function tr(text: string, values?: Record<string, string | number>): string {
  const t = word(text);
  return values ? t.replace(/\{(\w+)\}/g, (_, k: string) => (typeof values[k] === "number" ? number(values[k]) : word(String(values[k] ?? "")))) : t;
}
