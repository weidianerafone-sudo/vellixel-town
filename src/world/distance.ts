const FAR = 1e6;

/** Distance in pixels to the nearest set pixel. y counts 1.7 because the ground is foreshortened. */
export function distance(mask: Uint8Array, w: number, h: number): Float32Array {
  const DY = 1.7;
  const DD = Math.hypot(1, DY);
  const d = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (mask[k]) continue;
      let v = x > 0 ? d[k - 1] + 1 : FAR;
      if (y > 0) {
        v = Math.min(v, d[k - w] + DY);
        if (x > 0) v = Math.min(v, d[k - w - 1] + DD);
        if (x < w - 1) v = Math.min(v, d[k - w + 1] + DD);
      }
      d[k] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const k = y * w + x;
      let v = d[k];
      if (!v) continue;
      if (x < w - 1) v = Math.min(v, d[k + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[k + w] + DY);
        if (x > 0) v = Math.min(v, d[k + w - 1] + DD);
        if (x < w - 1) v = Math.min(v, d[k + w + 1] + DD);
      }
      d[k] = v;
    }
  return d;
}
