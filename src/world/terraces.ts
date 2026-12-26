/** Steps that every map goes through after its height is drawn. */

/** Drops specks: any connected patch of fewer than `min` tiles joins what surrounds it. */
export function removeSpecks(a: Uint8Array, size: number, min: number): void {
  const n = a.length;
  const seen = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const patch = [s];
    seen[s] = 1;
    let edge = a[s];
    for (let q = 0; q < patch.length; q++) {
      const k = patch[q];
      const i = k % size;
      for (const m of [i > 0 ? k - 1 : -1, i < size - 1 ? k + 1 : -1, k - size, k + size]) {
        if (m < 0 || m >= n) continue;
        if (a[m] !== a[s]) edge = a[m];
        else if (!seen[m]) {
          seen[m] = 1;
          patch.push(m);
        }
      }
    }
    if (patch.length < min) for (const k of patch) a[k] = edge;
  }
}

/** A majority filter gives terraces long, deliberate edges. */
export function smooth(level: Uint8Array, fixed: Uint8Array, size: number, most: number): void {
  for (let pass = 0; pass < 4; pass++) {
    const src = level.slice();
    for (let j = 2; j < size - 2; j++)
      for (let i = 2; i < size - 2; i++) {
        const k = j * size + i;
        if (fixed[k]) continue;
        const votes = new Uint8Array(most + 1);
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) votes[src[k + b * size + a]]++;
        level[k] = votes.indexOf(Math.max(...votes));
      }
  }
}

/** Neighbouring terraces differ by one step, so every cliff is a single readable band. */
export function soften(level: Uint8Array, fixed: Uint8Array, size: number, most: number): void {
  for (let pass = 0; pass < 10; pass++)
    for (let j = 1; j < size - 1; j++)
      for (let i = 1; i < size - 1; i++) {
        const k = j * size + i;
        if (fixed[k]) continue;
        let lo = 0;
        let hi = most;
        for (const m of [k - 1, k + 1, k - size, k + size]) {
          lo = Math.max(lo, level[m] - 1);
          hi = Math.min(hi, level[m] + 1);
        }
        level[k] = lo > hi ? lo : Math.max(lo, Math.min(hi, level[k]));
      }
}
