import { create } from "zustand";
import { tr } from "../i18n";
import { unpack, type Snapshot } from "../world/save";
import { readCode } from "./code";
import { add, facts, inTurn, job, openSave, saveNew, store, useSaves, write, type Link, type Save } from "./saves";
import { useIsland } from "./store";

// The same save on several devices. The online island has a mark, and a write only goes through while the device knows
// the latest mark. Whoever was slower takes the newer island; what it built meanwhile stays in a save of its own.

interface Packet {
  name: string;
  hand: number;
  island: Snapshot;
}

interface SyncState {
  /** Set while the online storage cannot be reached. */
  trouble: "offline" | "gone" | null;
  /** When this device last heard from the online storage. */
  at: number;
}

export const useSync = create<SyncState>(() => ({ trouble: null, at: 0 }));

const NO_NET = "The online storage does not answer. Check the internet and try again. Your island is safe on this device.";
const UNKNOWN = "No island has this code. Check the letters and digits.";
const WRONG = "A code has 10 letters and digits, such as KQ7MX-3HTRW.";

const through = async (data: Uint8Array<ArrayBuffer> | string, by: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(by)).arrayBuffer());
const wrap = (p: Packet) => through(JSON.stringify(p), new CompressionStream("gzip"));

async function call(method: string, headers: Record<string, string>, body?: Uint8Array<ArrayBuffer>): Promise<Response> {
  let r: Response;
  try {
    // A small body still arrives when the page closes meanwhile.
    r = await fetch("/api/sync", { method, headers, body, cache: "no-store", keepalive: !!body && body.length < 60000, signal: AbortSignal.timeout(20000) });
  } catch {
    throw new Error(NO_NET);
  }
  if (r.status === 429 || r.status >= 500) throw new Error(NO_NET);
  return r;
}

type Found = { tag: string; packet: Packet };

/** The online island. Null when it is still the one with this mark. */
async function look(code: string, known?: string): Promise<Found | null> {
  const r = await call("GET", { "x-code": code, ...(known ? { "x-tag": known } : {}) });
  if (r.status === 204) return null;
  if (!r.ok) throw new Error(UNKNOWN);
  const packet = JSON.parse(new TextDecoder().decode(await through(new Uint8Array(await r.arrayBuffer()), new DecompressionStream("gzip")))) as Packet;
  unpack(packet.island);
  return { tag: r.headers.get("x-tag")!, packet };
}

const find = (id: string) => useSaves.getState().list?.find((s) => s.id === id);

/** Changes the link of a save, on screen and in the browser's storage. Has to run in turn. */
async function relink(id: string, change: (l: Link) => Link | undefined): Promise<void> {
  const save = find(id);
  if (!save?.link) return;
  const next = { ...save, link: change(save.link) };
  useSaves.setState((s) => ({ list: (s.list ?? []).map((q) => (q.id === id ? next : q)) }));
  await store(["saves"], "readwrite", (s) => void s("saves").put(next));
}

const islandOf = (id: string) => store<Snapshot | undefined>(["islands"], "readonly", (s) => s("islands").get(id));

/** Puts the online island into the save, and on screen when it is open. What was built here since is kept beside it. */
async function take(id: string, { tag, packet }: Found, expected: number): Promise<boolean> {
  return inTurn(async () => {
    const open = useSaves.getState().current === id;
    if (open) await write();
    const save = find(id);
    // Something was built while the island was on its way: the next round sorts that out.
    if (!save?.link || save.link.mine !== expected) return false;
    let kept = "";
    if (expected) {
      const mine = await islandOf(id);
      if (mine) kept = (await add(tr("{name} from this device", { name: save.name.slice(0, 20) }), mine)).name;
    }
    if (open) {
      useIsland.getState().send({ do: "discard" });
      await new Promise<void>((done, fail) => useIsland.getState().send({ do: "open", island: packet.island, stay: true, then: (e) => (e ? fail(new Error(e)) : done()) }));
    }
    const next: Save = { ...save, ...facts(packet.island), name: packet.name || save.name, link: { ...save.link, tag, hand: packet.hand, mine: 0, days: false, lead: false } };
    await store(["saves", "islands", "working"], "readwrite", (s) => {
      s("saves").put(next);
      s("islands").put(packet.island, id);
      if (open) s("working").put({ island: packet.island, unsaved: false, current: id }, "now");
    });
    useSaves.setState((s) => ({ list: (s.list ?? []).map((q) => (q.id === id ? next : q)), ...(open ? { unsaved: false } : {}) }));
    if (open || kept)
      useIsland.getState().say(kept
        ? tr("Both devices changed this island. The newer one is here now, and what you built on this device is in \"{name}\".", { name: kept })
        : tr("Your other device changed this island. It is up to date here now."));
    return true;
  });
}

/** Sends what this device has. */
async function push(id: string): Promise<void> {
  for (let round = 0; round < 3; round++) {
    const have = await inTurn(async () => {
      if (useSaves.getState().current === id) await write();
      const save = find(id);
      const island = save?.link && (await islandOf(id));
      return island ? { name: save!.name, link: save!.link!, island } : null;
    });
    if (!have) return;
    const { link, island, name } = have;
    const r = await call("PUT", { "x-code": link.code, "x-tag": link.tag }, await wrap({ name, hand: link.hand + link.mine, island }));
    if (r.ok) {
      const { tag } = (await r.json()) as { tag: string };
      return inTurn(() => relink(id, (l) => ({ ...l, tag, hand: l.hand + link.mine, mine: l.mine - link.mine, days: false, lead: true })));
    }
    if (r.status !== 409) throw new Error(NO_NET);
    const found = (await look(link.code))!;
    // Only days went by over there, so what was built here counts.
    if (link.mine && found.packet.hand === link.hand) {
      await inTurn(() => relink(id, (l) => ({ ...l, tag: found.tag })));
      continue;
    }
    if (found.packet.hand !== link.hand) await take(id, found, link.mine);
    return;
  }
}

/** Mark of an online island that only has other days. It is not worth disturbing somebody who watches. */
let passed = "";

/** Looks for changes of other devices. */
async function pull(id: string, fresh: boolean): Promise<void> {
  const link = find(id)?.link;
  if (!link) return;
  const found = await look(link.code, !fresh && passed ? passed : link.tag);
  if (!found || found.tag === link.tag) return;
  if (!fresh && found.packet.hand === link.hand) {
    passed = found.tag;
    return;
  }
  passed = "";
  if (await take(id, found, 0)) stirred = Date.now();
}

/** One thing at a time goes over the net. */
let running = false;
/** Last time somebody did something here, and last time the island changed by hand. */
let stirred = 0;
let built = 0;
let asked = 0;
let sent = 0;
let rest = 0;
let fresh = true;
/** Writes that may go out at once. They come back slowly, because the free storage only takes so many a month. */
let spare = 8;
let filled = 0;

async function go(id: string, work: () => Promise<void>): Promise<void> {
  if (running) return;
  running = true;
  try {
    await work();
    useSync.setState({ trouble: null, at: Date.now() });
    rest = 0;
  } catch (e) {
    const gone = e instanceof Error && e.message === UNKNOWN;
    if (!(e instanceof Error) || (e.message !== NO_NET && !gone)) console.warn(e);
    if (useSaves.getState().current === id) useSync.setState({ trouble: gone ? "gone" : "offline" });
    rest = Date.now() + (gone ? 600_000 : 30_000);
  } finally {
    running = false;
  }
}

function send(id: string): Promise<void> {
  spare--;
  sent = asked = Date.now();
  return go(id, () => push(id));
}

function round(): void {
  const now = Date.now();
  if (now - filled > 75_000) {
    filled = now;
    spare = Math.min(8, spare + 1);
  }
  const { list, current, busy } = useSaves.getState();
  const s = useIsland.getState();
  if (running || busy || !list || document.visibilityState === "hidden" || !navigator.onLine || now < rest || !s.ready || s.curtain || s.opening) return;
  const link = list.find((q) => q.id === current)?.link;
  if (!link) {
    fresh = true;
    const waiting = list.find((q) => q.link?.mine);
    if (waiting && spare > 0 && now - sent > 60_000) void send(waiting.id);
    return;
  }
  if (link.mine) {
    // While somebody builds, it waits for a short break.
    if (spare > 0 && (now - built > 4000 || now - sent > 45_000)) void send(current!);
    return;
  }
  const calm = now - stirred;
  if (link.days && link.lead && !fresh && calm < 1_800_000 && now - sent > 240_000 && spare > 0) return void send(current!);
  const gap = calm < 180_000 ? 10_000 : calm < 900_000 ? 30_000 : 120_000;
  // Nothing may change under the finger of somebody who is placing something.
  if (!fresh && (now - asked < gap || s.draft || s.scene || calm < 3000)) return;
  const first = fresh;
  fresh = false;
  asked = now;
  void go(current!, () => pull(current!, first));
}

/** Keeps linked saves the same on every device. Returns a function that stops it. */
export function syncing(): () => void {
  stirred = Date.now();
  fresh = true;
  const timer = window.setInterval(round, 1000);
  const stir = () => (stirred = Date.now());
  const back = () => {
    if (document.visibilityState === "visible") {
      stir();
      rest = 0;
      fresh = true;
      return round();
    }
    const { current } = useSaves.getState();
    const link = current ? find(current)?.link : undefined;
    if (link && (link.mine || (link.days && Date.now() - sent > 60_000))) void send(current!);
  };
  const stops = [
    useIsland.subscribe((s, was) => {
      if (s.revision !== was.revision && s.months === was.months) built = Date.now();
    }),
    useSaves.subscribe((s, was) => {
      if (s.current === was.current) return;
      fresh = true;
      passed = "";
      useSync.setState({ trouble: null, at: 0 });
    }),
  ];
  window.addEventListener("pointerdown", stir, true);
  window.addEventListener("keydown", stir, true);
  window.addEventListener("online", back);
  document.addEventListener("visibilitychange", back);
  return () => {
    clearInterval(timer);
    stops.forEach((stop) => stop());
    window.removeEventListener("pointerdown", stir, true);
    window.removeEventListener("keydown", stir, true);
    window.removeEventListener("online", back);
    document.removeEventListener("visibilitychange", back);
  };
}

/** Puts the open island online and gives it a code. An island that is in no save gets one first. */
export async function makeCode(): Promise<boolean> {
  if (!useSaves.getState().current && !(await saveNew(""))) return false;
  return job(async () => {
    await write();
    const id = useSaves.getState().current;
    const save = id ? find(id) : undefined;
    const island = save && (await islandOf(save.id));
    if (!save || !island) throw new Error("This save could not be found.");
    if (save.link) return;
    const r = await call("POST", { "x-code": "new" }, await wrap({ name: save.name, hand: 0, island }));
    if (!r.ok) throw new Error(NO_NET);
    const { code, tag } = (await r.json()) as { code: string; tag: string };
    const next: Save = { ...find(save.id)!, link: { code, tag, hand: 0, mine: 0, days: false, lead: true } };
    useSaves.setState((s) => ({ list: (s.list ?? []).map((q) => (q.id === save.id ? next : q)) }));
    await store(["saves"], "readwrite", (s) => void s("saves").put(next));
    fresh = false;
    stirred = asked = sent = Date.now();
    useSync.setState({ trouble: null, at: Date.now() });
    return tr("The code is ready. Type it on your other device.");
  });
}

/** Brings the island of a code into the saves of this device and opens it. */
export async function enterCode(text: string): Promise<boolean> {
  let save: Save | undefined;
  const ok = await job(async () => {
    const code = readCode(text);
    if (!code) throw new Error(WRONG);
    save = useSaves.getState().list?.find((s) => s.link?.code === code);
    if (save) return;
    const { tag, packet } = (await look(code))!;
    save = await add(packet.name, packet.island, false, { code, tag, hand: packet.hand, mine: 0, days: false, lead: false });
  });
  return ok && (save!.id === useSaves.getState().current || (await openSave(save!)));
}

/** From now on this device keeps the island for itself. */
export const unlink = (save: Save) =>
  job(async () => {
    await relink(save.id, () => undefined);
    return tr("\"{name}\" is no longer linked on this device. Other devices keep theirs.", { name: save.name });
  });
