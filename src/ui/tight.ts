import { useSyncExternalStore } from "react";

/** A phone, upright or on its side: few buttons stand on the island, and the others lie in the menu. */
const small = typeof matchMedia === "undefined" ? null : matchMedia("(max-width: 760px), (max-height: 520px)");
const watch = (tell: () => void) => {
  small?.addEventListener("change", tell);
  return () => small?.removeEventListener("change", tell);
};
export const useTight = () => useSyncExternalStore(watch, () => !!small?.matches, () => false);
