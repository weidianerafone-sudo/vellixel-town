import type { SpriteKey } from "../art/registry";
import { cityItem, NEEDS, Zone, type Need } from "./rules";
import { drawOf } from "./realm";
import { worldRealm } from "../joy/joy";
import { PHRASE, type Town } from "./town";
import { zoneSize } from "./zones";

/** Places on the island where something is missing, what it is, and the best free place for what would help. */
export interface Call {
  kind: Need | "burning" | "rubbish" | "road" | "power";
  /** What is missing, in a sentence: "Needs {what}". */
  text: string;
  what?: string;
  /** How many buildings or plots it is about. */
  n: number;
  /** The tile that the mark stands on. */
  at: number;
  item: string;
  /** Where the thing would stand. Null where it is painted, or where no place is free. */
  spot: { x: number; y: number; facing: number } | null;
}

/** The cheapest thing for each need comes first. A town takes the first one that it may build. */
const HELP: Record<Need, SpriteKey[]> = {
  water: ["decor.well", "building.watermill"], fire: ["building.bell"], faith: ["decor.hokora", "building.shrine"], fun: ["building.gazebo"],
  clean: ["building.wasteyard"], health: ["building.clinic"], learn: ["building.school"], safety: ["building.watchhouse"],
};
const EACH = 3;
const MOST = 10;
/** Rubbish at the door that people start to talk about. */
const HEAP = 45;

export function callsOf(t: Town): Call[] {
  t.fresh();
  const n = t.world.size;
  const { city } = t;
  const xy = (k: number): [number, number] => [k % n, Math.floor(k / n)];
  const far = (p: number, q: number) => Math.hypot((p % n) - (q % n), Math.floor(p / n) - Math.floor(q / n));
  const lacks = new Map<Need, number[]>(NEEDS.map((q) => [q, []]));
  const [fires, heaps]: number[][] = [[], []];
  for (const l of city.lots.values()) {
    const o = t.objects.get(l.id);
    if (!o) continue;
    const at = t.tileOf(o);
    if (l.burn) fires.push(at);
    if ((city.life.trash.get(l.id) ?? 0) > HEAP) heaps.push(at);
    for (const q of t.asks(l.zone, l.tier)) if (!t.cover[q][at]) lacks.get(q)!.push(at);
  }
  const out: Call[] = [];
  /** Finds where a thing helps the most of these places, then goes on with those that it does not reach. */
  const place = (kind: Call["kind"], text: string, what: string | undefined, all: number[], keys: SpriteKey[]) => {
    const key = keys.find((q) => t.mayBuild(q));
    if (!key || !all.length) return;
    const reach = Math.max(4, zoneSize(key, 0));
    let left = all;
    for (let turn = 0; turn < EACH && left.length; turn++) {
      const tries = left.length > 60 ? left.filter((_, i) => i % Math.ceil(left.length / 60) === 0) : left;
      let near: number[] = [];
      for (const k of tries) {
        const around = left.filter((q) => far(k, q) <= reach * 0.8);
        if (around.length > near.length) near = around;
      }
      const mx = near.reduce((s, k) => s + (k % n), 0) / near.length;
      const my = near.reduce((s, k) => s + Math.floor(k / n), 0) / near.length;
      let spot: Call["spot"] = null;
      let score = 0;
      // From the middle outwards. A ring further out has to help more to be worth it.
      for (let r = 0; r <= 12 && !(spot && r > 5); r++)
        for (let b = -r; b <= r; b++)
          for (let a = -r; a <= r; a++) {
            if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
            const [x, y] = [Math.round(mx) + a, Math.round(my) + b];
            if (x < 6 || y < 6 || x > n - 6 || y > n - 6 || t.full[y * n + x]) continue;
            for (const facing of [0, 1]) {
              const s = t.placeFor(key, facing, x, y);
              if (!s) continue;
              const helped = near.filter((k) => far(k, y * n + x) <= reach).length - r * 0.02 - (city.zones[y * n + x] ? 0.5 : 0);
              if (helped > score) [score, spot] = [helped, s];
            }
          }
      const middle = near.reduce((p, k) => (Math.hypot((k % n) - mx, Math.floor(k / n) - my) < Math.hypot((p % n) - mx, Math.floor(p / n) - my) ? k : p));
      const centre = spot ? Math.floor(spot.y - 0.5) * n + Math.floor(spot.x - 0.5) : middle;
      out.push({ kind, text, what, n: near.length, at: centre, item: key, spot });
      const served = new Set(near.filter((k) => far(k, centre) <= reach));
      const rest = left.filter((k) => !served.has(k) && !near.includes(k));
      if (rest.length === left.length) break;
      left = rest;
    }
  };
  place("burning", "On fire! A bell tower helps", undefined, fires, HELP.fire);
  place("rubbish", "Rubbish piles up. A bin helps", undefined, heaps, ["decor.trashbin", "building.dump"]);
  for (const q of NEEDS) place(q, "Needs {what}", PHRASE[q], lacks.get(q)!, HELP[q]);
  // The largest thing that runs on too little power.
  if (t.dim) {
    const r = worldRealm(t.world);
    const { made, there } = t.flow.grid;
    const hungry = t.world.objects.filter((o) => o.mine && drawOf(o.key) >= 10).map((o) => t.tileOf(o));
    place("power", "Needs {what}", "power", hungry.slice(0, 40), made > there + 1 ? [`grid.${r}.mast`, `grid.${r}.substation`] : [`grid.${r}.plant`, `grid.${r}.solar`, "building.windmill"]);
    out.splice(0, out.length, ...out.filter((c, i) => c.kind !== "power" || out.findIndex((q) => q.kind === "power") === i));
  }
  // Plots that nobody can reach.
  const lost: number[] = [];
  city.zones.forEach((z, k) => z && z !== Zone.None && !t.full[k] && !t.reaches(k, z as Exclude<Zone, Zone.None>) && lost.push(k));
  for (let turn = 0; turn < EACH && lost.length; turn++) {
    const near = lost.filter((k) => far(k, lost[0]) <= 8);
    const [mx, my] = [near.reduce((s, k) => s + xy(k)[0], 0) / near.length, near.reduce((s, k) => s + xy(k)[1], 0) / near.length];
    out.push({ kind: "road", text: "Needs {what}", what: "a road", n: near.length, at: near.reduce((p, k) => (Math.hypot(xy(k)[0] - mx, xy(k)[1] - my) < Math.hypot(xy(p)[0] - mx, xy(p)[1] - my) ? k : p)), item: "ground.path", spot: null });
    const gone = new Set(near);
    lost.splice(0, lost.length, ...lost.filter((k) => !gone.has(k)));
  }
  // The worst place of every kind comes before a second one of the same kind, so that nothing is left out.
  const seen = new Map<Call["kind"], number>();
  const urgent = (c: Call) => (c.kind === "burning" ? 1e6 : c.kind === "water" ? 1e4 : c.kind === "road" || c.kind === "rubbish" ? 1e3 : 0) + c.n;
  const ranked = out.filter((c) => cityItem(c.item)).sort((p, q) => urgent(q) - urgent(p)).map((c) => {
    const turn = seen.get(c.kind) ?? 0;
    seen.set(c.kind, turn + 1);
    return { c, turn };
  });
  return ranked.sort((p, q) => p.turn - q.turn).slice(0, MOST).map((r) => r.c);
}
