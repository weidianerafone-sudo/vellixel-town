/** Small settings in localStorage. Private windows may refuse it, and then nothing is remembered. */
export function readPrefs(name: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(`vellixel.${name}`) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function writePrefs(name: string, value: object): void {
  try {
    localStorage.setItem(`vellixel.${name}`, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. The setting still works until the page closes.
  }
}
