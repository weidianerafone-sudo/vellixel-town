import type { Terrain } from "../world/terrain";
import { create } from "zustand";
import { minimap } from "../ui/minimap";
import { unpack, type Snapshot } from "../world/save";
import { tr } from "../i18n";
import { useIsland, type Mode } from "./store";

export interface Save {
  id: string;
  name: string;
  /** Milliseconds since 1970. */
  at: number;
  objects: number;
  /** Small map as a data URL. */
  map: string;
  /** Set when there is a town on it. */
  town?: { rank: number; pop: number; day: number };
  link?: Link;
  /** When it was deleted. It can come back for a while. */
  gone?: number;
}

/** Ties a save to the same island on other devices. */
export interface Link {
  code: string;
  /** Mark of the online island that this one was last the same as. */
  tag: string;
  /** Changes by hand that are in it. Days that only passed do not count. */
  hand: number;
  /** Changes by hand on this device that are not online yet. */
  mine: number;
  /** Days have passed here since. */
  days: boolean;
  /** This device wrote the online island last, so its days are the ones that count. */
  lead: boolean;
}

interface Working {
  island: Snapshot;
  /** Changed while it is in no save. */
  unsaved: boolean;
  /** Save that it belongs to. Missing in islands from before saves kept up by themselves. */
  current?: string | null;
}

interface SavesState {
  /** Null while they load. */
  list: Save[] | null;
  /** Deleted a short while ago, the last one first. */
  bin: Save[];
  /** Save that is open. Every change goes into it. Null while the island is in no save. */
  current: string | null;
  /** Changes that are not in a save, or not yet. */
  unsaved: boolean;
  /** Something went wrong with storage or a file. */
  problem: string | null;
  busy: boolean;
}

export const useSaves = create<SavesState>(() => ({ list: null, bin: [], current: null, unsaved: false, problem: null, busy: false }));

const NO_STORE = "This browser does not let Vellixel keep islands. Use Save to a file instead.";
const FULL = "There is no room left to save. Delete an old save, or use Save to a file.";

let opened: Promise<IDBDatabase> | null = null;
/** The database once it is open, for writes that cannot wait because the page is closing. */
let handle: IDBDatabase | null = null;

function database(): Promise<IDBDatabase> {
  opened ??= new Promise((done, fail) => {
    const r = indexedDB.open("vellixel", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("working");
      r.result.createObjectStore("saves", { keyPath: "id" });
      r.result.createObjectStore("islands");
    };
    r.onsuccess = () => done((handle = r.result));
    r.onerror = () => fail(r.error);
  });
  opened.catch(() => (opened = null));
  return opened;
}

/** Runs one transaction. Resolves after it is safely written. */
export async function store<T>(names: string[], mode: IDBTransactionMode, work: (get: (n: string) => IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = handle ?? (await database());
  return new Promise((done, fail) => {
    const t = db.transaction(names, mode);
    const r = work((n) => t.objectStore(n));
    t.oncomplete = () => done(r?.result);
    t.onerror = t.onabort = () => fail(t.error);
    // Without this the browser waits for the page to answer once more, and a closing page never does.
    if (mode === "readwrite") t.commit?.();
  });
}

const trouble = (e: unknown) => {
  console.warn(e);
  useSaves.setState({ problem: (e as DOMException | null)?.name === "QuotaExceededError" ? tr(FULL) : tr(NO_STORE) });
};

/** Reads the island that was on screen last time, and the list of saves. */
export async function loadWorking(): Promise<Snapshot | null> {
  try {
    const all = (await store<Save[]>(["saves"], "readonly", (s) => s("saves").getAll())) ?? [];
    const list = all.filter((s) => !s.gone);
    const bin = all.filter((s) => s.gone).sort((a, b) => b.gone! - a.gone!);
    useSaves.setState({ list: list.sort((a, b) => b.at - a.at), bin });
    void empty().catch(trouble);
    const w = await store<Working | undefined>(["working"], "readonly", (s) => s("working").get("now"));
    if (!w) return null;
    useSaves.setState({ unsaved: w.unsaved, current: list.some((s) => s.id === w.current) ? w.current! : null });
    return w.island;
  } catch (e) {
    useSaves.setState({ list: [] });
    trouble(e);
    return null;
  }
}

/** Deleted islands stay this long, and never more than so many. */
export const BIN_DAYS = 30;
const BIN = 12;
async function empty(): Promise<void> {
  const old = useSaves.getState().bin.filter((s, i) => i >= BIN || Date.now() - s.gone! > BIN_DAYS * 864e5);
  if (!old.length) return;
  await store(["saves", "islands"], "readwrite", (s) => {
    for (const q of old) {
      s("saves").delete(q.id);
      s("islands").delete(q.id);
    }
  });
  useSaves.setState((s) => ({ bin: s.bin.filter((q) => !old.includes(q)) }));
}

/** Facts about a save, read off its island. */
export const facts = (island: Snapshot) => {
  const { city } = island;
  // Homes are the lots of the first kind, with their residents in the fourth place.
  const pop = city ? city.lots.reduce((n, v, i, l) => n + (i % 9 === 3 && l[i - 2] === 1 ? v : 0), 0) : 0;
  const elsewhere = city?.sisters?.reduce((n, s) => n + s.pop, 0) ?? 0;
  return { at: Date.now(), objects: island.objects.length / 6, map: minimap(unpack(island)), ...(city ? { town: { rank: city.rank, pop: Math.round(pop + elsewhere), day: city.day } } : {}) };
};

/** Writes the island on screen, and with it the save that is open. Both go in one transaction, so they always agree. */
export async function write(): Promise<void> {
  const { pack, revision } = useIsland.getState();
  const island = pack?.();
  if (!island) return;
  const { current, unsaved, list } = useSaves.getState();
  const save = list?.find((s) => s.id === current);
  if (!save || !unsaved) {
    await store(["working"], "readwrite", (s) => void s("working").put({ island, unsaved, current } satisfies Working, "now"));
    return;
  }
  const next: Save = { ...save, ...facts(island) };
  await store(["working", "saves", "islands"], "readwrite", (s) => {
    s("working").put({ island, unsaved: false, current } satisfies Working, "now");
    s("saves").put(next);
    s("islands").put(island, next.id);
  });
  useSaves.setState((s) => ({ list: (s.list ?? []).map((q) => (q.id === next.id ? { ...next, link: q.link } : q)), ...(useIsland.getState().revision === revision ? { unsaved: false } : {}) }));
}

/** Everything that touches storage waits its turn, so a late write cannot bring back what was just deleted. */
let last: Promise<unknown> = Promise.resolve();
export function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const mine = last.then(work, work);
  last = mine.catch(() => undefined);
  return mine;
}

/** Writing a large town takes a moment that one can feel on a phone, and a town changes all the time by itself. */
const GAP = { city: 15000, free: 1500 };

/** Keeps the island in the browser while the player builds. Returns a function that stops it. */
export function autosave(): () => void {
  let timer = 0;
  let wrote = 0;
  const flush = (closing = false) => {
    // The calendar of a town runs between changes, so a closing page always writes it.
    if (!timer && !(closing && useIsland.getState().mode === "city" && useIsland.getState().pack)) return;
    if (closing && useIsland.getState().mode === "city") useSaves.setState({ unsaved: true });
    clearTimeout(timer);
    timer = 0;
    wrote = performance.now();
    // A closing page runs nothing later, so the write starts at once.
    (closing && !useSaves.getState().busy ? write() : inTurn(write)).catch(trouble);
  };
  const leave = () => flush(true);
  const stop = useIsland.subscribe((s, was) => {
    if (s.revision === was.revision) return;
    const { unsaved, current, list } = useSaves.getState();
    const byHand = s.months === was.months;
    // A linked save remembers what its other devices do not have yet.
    if (list?.some((q) => q.id === current && q.link)) useSaves.setState({ unsaved: true, list: list.map((q) => (q.id === current && q.link ? { ...q, link: byHand ? { ...q.link, mine: q.link.mine + 1 } : { ...q.link, days: true } } : q)) });
    else if (!unsaved) useSaves.setState({ unsaved: true });
    clearTimeout(timer);
    timer = window.setTimeout(() => flush(), Math.max(250, wrote ? wrote + GAP[s.mode] - performance.now() : 0));
  });
  const hide = () => document.visibilityState === "hidden" && flush(true);
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", leave);
  return () => {
    flush();
    stop();
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", leave);
  };
}

/** A name that no save has yet. */
export function freeName(wish: string, root?: string): string {
  const taken = new Set((useSaves.getState().list ?? []).map((s) => s.name));
  const base = wish.trim().slice(0, 40) || tr("Island");
  if (wish.trim() && !taken.has(base)) return base;
  let n = wish.trim() ? 2 : 1;
  while (taken.has(`${root ?? base} ${n}`)) n++;
  return `${root ?? base} ${n}`;
}

/** Adds a save. */
export async function add(name: string, island: Snapshot, numbered = false, link?: Link): Promise<Save> {
  const save: Save = { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name: freeName(numbered ? `${name} 1` : name, numbered ? name : undefined), ...facts(island), ...(link ? { link } : {}) };
  await store(["saves", "islands"], "readwrite", (s) => {
    s("saves").add(save);
    s("islands").add(island, save.id);
  });
  useSaves.setState((s) => ({ list: [save, ...(s.list ?? [])] }));
  return save;
}

/** Runs one job at a time and turns failures into a message. */
export async function job(work: () => Promise<string | void>): Promise<boolean> {
  if (useSaves.getState().busy) return false;
  useSaves.setState({ busy: true, problem: null });
  try {
    const done = await inTurn(work);
    if (done) useIsland.getState().say(done);
    return true;
  } catch (e) {
    if (e instanceof Error && !(e instanceof DOMException)) useSaves.setState({ problem: tr(e.message) });
    else trouble(e);
    return false;
  } finally {
    useSaves.setState({ busy: false });
  }
}

/** Puts the island in a new save and goes on in that one. The save that was open stays as it is now. */
export const saveNew = (name: string) =>
  job(async () => {
    const island = useIsland.getState().pack?.();
    if (!island) throw new Error("The island is still being drawn. Try again in a moment.");
    await write();
    const { current, list } = useSaves.getState();
    const before = list?.find((s) => s.id === current);
    const save = await add(name, island);
    useSaves.setState({ current: save.id, unsaved: false });
    await write();
    return before ? tr("You are now in \"{name}\". \"{old}\" stays as it is.", { name: save.name, old: before.name }) : tr("Saved as \"{name}\". Changes now go into it.", { name: save.name });
  });

/** Makes a second save with the same island, without opening it. */
export const copySave = (save: Save) =>
  job(async () => {
    await write();
    const island = await store<Snapshot | undefined>(["islands"], "readonly", (s) => s("islands").get(save.id));
    if (!island) throw new Error("This save could not be found.");
    return tr("Copied to \"{name}\".", { name: (await add(tr("{name} copy", { name: save.name }), island)).name });
  });

/** The save of the island on screen, when it was deleted while it was open. */
let orphan: string | null = null;

/** Shows another island. An open save is brought up to date first, and changes that are in no save become one. */
async function swap(island: Snapshot | null, current: string | null, mode?: Mode, terrain?: Terrain): Promise<string> {
  let kept = "";
  await write();
  const now = useIsland.getState().pack?.();
  if (!useSaves.getState().current && useSaves.getState().unsaved && now) kept = " " + tr("Your last island was in no save, so it is now \"{name}\".", { name: (await add(tr("Unsaved island"), now)).name });
  await new Promise<void>((done, fail) => useIsland.getState().send({ do: "open", island, mode, terrain, then: (error) => (error ? fail(new Error(error)) : done()) }));
  useSaves.setState({ unsaved: false, current });
  orphan = null;
  await write();
  return kept;
}

export const openSave = (save: Save) =>
  job(async () => {
    const island = await store<Snapshot | undefined>(["islands"], "readonly", (s) => s("islands").get(save.id));
    if (!island) throw new Error("This save could not be found.");
    return tr("Opened \"{name}\". Changes go into it.", { name: save.name }) + (await swap(island, save.id));
  });

/** A new island. A town gets a save of its own at once. */
export const startOver = (mode: Mode = "free", terrain: Terrain = "classic") =>
  job(async () => {
    const kept = await swap(null, null, mode, terrain);
    const island = useIsland.getState().pack?.();
    if (mode === "free" || !island) return tr("A new island.") + kept;
    const save = await add(tr("Town"), island, true);
    useSaves.setState({ current: save.id, unsaved: false });
    await write();
    return tr("A new town. It is saved by itself as \"{name}\".", { name: save.name }) + kept;
  });

export const renameSave = (save: Save, name: string) =>
  job(async () => {
    const wish = name.trim().slice(0, 40);
    if (!wish || wish === save.name) return;
    const next = { ...(useSaves.getState().list?.find((q) => q.id === save.id) ?? save), name: freeName(wish) };
    if (next.link) next.link = { ...next.link, mine: next.link.mine + 1 };
    await store(["saves"], "readwrite", (s) => void s("saves").put(next));
    useSaves.setState((s) => ({ list: (s.list ?? []).map((q) => (q.id === save.id ? next : q)) }));
  });

export const deleteSave = (save: Save) =>
  job(async () => {
    const open = useSaves.getState().current === save.id;
    if (open) await write();
    const gone: Save = { ...(useSaves.getState().list?.find((q) => q.id === save.id) ?? save), gone: Date.now() };
    await store(["saves"], "readwrite", (s) => void s("saves").put(gone));
    if (open) orphan = save.id;
    // The island on screen stays, but nothing holds it any more.
    useSaves.setState((s) => ({ list: (s.list ?? []).filter((q) => q.id !== save.id), bin: [gone, ...s.bin], ...(open ? { current: null, unsaved: true } : {}) }));
    if (open) await write();
    await empty();
    return tr("\"{name}\" was deleted. The island menu can bring it back.", { name: save.name });
  });

/** Brings a deleted save back, with its island and its link to other devices. */
export const restoreSave = (save: Save) =>
  job(async () => {
    const { gone: _, ...rest } = save;
    const back: Save = { ...rest, name: freeName(save.name) };
    await store(["saves"], "readwrite", (s) => void s("saves").put(back));
    useSaves.setState((s) => ({ list: [back, ...(s.list ?? [])].sort((a, b) => b.at - a.at), bin: s.bin.filter((q) => q.id !== save.id) }));
    // It is still on screen, so changes go into it again.
    if (orphan === save.id && !useSaves.getState().current) {
      orphan = null;
      useSaves.setState({ current: save.id, unsaved: true });
      await write();
    }
    return tr("\"{name}\" is back.", { name: back.name });
  });

/** Really deletes what is in the bin. */
export const forgetSave = (save: Save) =>
  job(async () => {
    await store(["saves", "islands"], "readwrite", (s) => {
      s("saves").delete(save.id);
      s("islands").delete(save.id);
    });
    if (orphan === save.id) orphan = null;
    useSaves.setState((s) => ({ bin: s.bin.filter((q) => q.id !== save.id) }));
  });

function download(island: Snapshot, name: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...island, name })], { type: "application/json" }));
  a.download = `${name.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "island"}.vellixel.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export const saveToFile = (save?: Save) =>
  job(async () => {
    await write();
    const island = save ? await store<Snapshot | undefined>(["islands"], "readonly", (s) => s("islands").get(save.id)) : useIsland.getState().pack?.();
    if (!island) throw new Error("This save could not be found.");
    const { list, current } = useSaves.getState();
    download(island, (save ?? list?.find((s) => s.id === current))?.name ?? tr("My island"));
    return tr("The file is in your downloads.");
  });

export const openFile = (file: File) =>
  job(async () => {
    if (file.size > 20e6) throw new Error("This file is not a Vellixel island.");
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error("This file is not a Vellixel island.");
    }
    unpack(data);
    const name = file.name.replace(/(\.vellixel)?\.json$/i, "");
    const kept = await swap(data as Snapshot, null);
    // A town keeps living, so it gets a save of its own at once.
    if ((data as Snapshot).city) {
      const save = await add(name.trim().slice(0, 40) || tr("Town"), useIsland.getState().pack?.() ?? (data as Snapshot));
      useSaves.setState({ current: save.id, unsaved: false });
      await write();
    }
    return tr("Opened \"{name}\".", { name }) + kept;
  });
