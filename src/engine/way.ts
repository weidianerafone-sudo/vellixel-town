/** Where somebody is who walks from the middle of tile `a` to `b`, having come from `from` and going on to `on`. Corners are cut round, so nobody turns on the spot. `lane` keeps them to the left of the middle, in tiles. */
export function along(n: number, from: number | null, a: number, b: number, on: number | null, t: number, lane = 0): [x: number, y: number] {
  const first = t < 0.5;
  const [ax, ay, bx, by] = [a % n, Math.floor(a / n), b % n, Math.floor(b / n)];
  const [dx, dy] = [bx - ax, by - ay];
  // The step before this one or after it. Without one the way is straight.
  const other = first ? from : on;
  let [ex, ey] = [dx, dy];
  if (other !== null) [ex, ey] = first ? [ax - (other % n), ay - Math.floor(other / n)] : [(other % n) - bx, Math.floor(other / n) - by];
  const [cx, cy] = first ? [ax, ay] : [bx, by];
  const straight = ex === dx && ey === dy;
  const turned = !straight && ex * dx + ey * dy === 0;
  // The corner of the two lanes.
  const [px, py] = straight ? [-dy * lane, dx * lane] : turned ? [(-dy - ey) * lane, (dx + ex) * lane] : [0, 0];
  const [ix, iy, ox, oy] = first ? [ex, ey, dx, dy] : [dx, dy, ex, ey];
  const u = first ? t + 0.5 : t - 0.5;
  const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u];
  return [
    cx + 0.5 + p * (-ix / 2 - iy * lane) + q * px + r * (ox / 2 - oy * lane),
    cy + 0.5 + p * (-iy / 2 + ix * lane) + q * py + r * (oy / 2 + ox * lane),
  ];
}
