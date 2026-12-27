import { tilesUnder } from "./edit";
import { isWet, Mat, type Placed, type World } from "./types";

/** What the water of an island is good for: which quays lie on the same water, and which things feel at home in the sea or in a lake. */

export const FERRY = /^tide\.[1-4]\.ferry$/;
/** These thrive in salt water, and those in lakes and rivers. */
const SALT = /^tide\.\d\.(trader|liner|oysters|nets|divers|turbine|shipyard)$/;
const SWEET = /^tide\.\d\.(ukai|paddle|lotus|jet|yakata|teahouse|market)$/;
export const likes = (key: string): "sea" | "lake" | null => (SALT.test(key) ? "sea" : SWEET.test(key) ? "lake" : null);
/** How much better a thing works in the water that it likes. */
export const AT_HOME = 1.5;

/** The water that a thing lies in or next to. */
export function waterAt(world: World, o: Placed): "sea" | "lake" | null {
  const n = world.size;
  let [sea, lake] = [0, 0];
  for (const k of tilesUnder(world, o))
    for (const m of [k, k + 1, k - 1, k + n, k - n]) {
      if (world.mat[m] === Mat.Water) sea++;
      else if (isWet(world.mat[m])) lake++;
    }
  return sea + lake === 0 ? null : sea >= lake ? "sea" : "lake";
}
export const suits = (world: World, o: Placed): number => {
  const home = likes(o.key);
  return home && waterAt(world, o) === home ? AT_HOME : 1;
};

/** Ferry piers that share their water with another one, by the water. A pier alone leads nowhere. */
export function linkedFerries(world: World): Set<number> {
  const piers = world.objects.filter((o) => FERRY.test(o.key));
  const out = new Set<number>();
  if (piers.length < 2) return out;
  const n = world.size;
  const { mat } = world;
  const body = new Int32Array(n * n);
  const at = new Map<number, number[]>();
  let count = 0;
  for (const o of piers) {
    const near = tilesUnder(world, o).flatMap((k) => [k, k + 1, k - 1, k + n, k - n]).filter((k) => isWet(mat[k]));
    for (const from of near) {
      if (body[from]) continue;
      body[from] = ++count;
      const queue = [from];
      for (let k = queue.pop(); k !== undefined; k = queue.pop())
        for (const d of [1, -1, n, -n]) if (!body[k + d] && isWet(mat[k + d])) {
          body[k + d] = count;
          queue.push(k + d);
        }
    }
    for (const b of new Set(near.map((k) => body[k]))) at.set(b, [...(at.get(b) ?? []), o.id]);
  }
  for (const ids of at.values()) if (ids.length > 1) for (const id of ids) out.add(id);
  return out;
}
