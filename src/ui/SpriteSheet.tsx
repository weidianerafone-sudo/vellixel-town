"use client";

import { useEffect, useRef } from "react";
import type { Sprite } from "../art/canvas";
import { bayer, fbm } from "../art/noise";
import { buildLut, lampsOn, LUT_W, R, SEASONS, TIMES as HOURS, type Season } from "../art/palette";
import { defOf, getSprite, SPRITES, type SpriteDef, type SpriteKey } from "../art/registry";

type TimeOfDay = keyof typeof HOURS;
const TIMES: TimeOfDay[] = ["noon", "dusk", "night"];
const ZOOM = 4;

function draw(el: HTMLCanvasElement, s: Sprite, frame: number, time: TimeOfDay, season: Season, grass: boolean): void {
  const f = s.frames[frame];
  const sh = s.shadow;
  const left = Math.max(f.ox, sh?.ox ?? 0) + 4;
  const top = Math.max(f.oy, sh?.oy ?? 0) + 4;
  const w = left + Math.max(f.w - f.ox, sh ? sh.w - sh.ox : 0) + 4;
  const h = top + Math.max(f.h - f.oy, sh ? sh.h - sh.oy : 0) + 4;
  const lut = buildLut({ hour: HOURS[time], season, tick: 0, snow: false, gloom: 0 });
  const img = new ImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ax = x - left;
      const ay = y - top;
      const i = (y * w + x) * 4;
      let slot = f.get(ax, ay);
      let row = 0;
      if (!slot && !grass) {
        const c = ((x >> 3) + (y >> 3)) & 1 ? 128 : 104;
        img.data.set([c, c, c, 255], i);
        continue;
      }
      const th = bayer(x, y);
      if (!slot) {
        slot = R.grass[2 + (fbm(x * 0.03, y * 0.06, 5) + (th - 0.5) * 0.05 > 0.5 ? 1 : 0)];
        if (sh?.get(ax, ay)) row = 1;
      }
      if (lampsOn(HOURS[time])) for (const g of s.glows ?? []) if ((1 - Math.hypot(ax - g.x, ay - g.y) / g.r) * 1.5 > th) row = 2;
      const a = (row * 2 * LUT_W + slot) * 4;
      const k = lut[a + 3] / 255 > th ? a + LUT_W * 4 : a;
      img.data.set([lut[k], lut[k + 1], lut[k + 2], 255], i);
    }
  el.width = w;
  el.height = h;
  el.style.width = `${w * ZOOM}px`;
  el.style.height = `${h * ZOOM}px`;
  el.getContext("2d")!.putImageData(img, 0, 0);
}

function Cell(p: { sprite: Sprite; frame: number; time: TimeOfDay; season: Season; grass: boolean; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => draw(ref.current!, p.sprite, p.frame, p.time, p.season, p.grass), [p]);
  return (
    <figure style={{ margin: 0 }}>
      <canvas ref={ref} role="img" aria-label={p.label} style={{ imageRendering: "pixelated", display: "block" }} />
      <figcaption>{p.label}</figcaption>
    </figure>
  );
}

export default function SpriteSheet() {
  const only = new URLSearchParams(location.search).get("key");
  const keys = (Object.keys(SPRITES) as SpriteKey[]).filter((k) => !only || k === only);
  const row = { display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end", marginBottom: 16 } as const;
  return (
    <main style={{ background: "#262b33", color: "#f0ead8", font: "13px/1.4 system-ui", padding: 16 }}>
      <h1 style={{ fontSize: 20 }}>Sprites at 4x</h1>
      {keys.map((key) => {
        const def = defOf(key) as SpriteDef;
        const first = getSprite(key);
        return (
          <section key={key} id={key}>
            <h2 style={{ fontSize: 16 }}>{def.label} ({key})</h2>
            <h3 style={{ fontSize: 13 }}>Variants, facings and frames</h3>
            <div style={row}>
              {Array.from({ length: def.variants }, (_, v) =>
                Array.from({ length: def.facings }, (_, d) => {
                  const s = getSprite(key, v, d);
                  return s.frames.map((_, f) => (
                    <Cell key={`${v}-${d}-${f}`} sprite={s} frame={f} time="noon" season="spring" grass={false} label={`variant ${v}, facing ${d}, frame ${f}`} />
                  ));
                }),
              )}
            </div>
            <h3 style={{ fontSize: 13 }}>On grass, by season and time</h3>
            {SEASONS.map((season) => (
              <div key={season} style={row}>
                {TIMES.map((time) => (
                  <Cell key={time} sprite={first} frame={0} time={time} season={season} grass label={`${season}, ${time}`} />
                ))}
              </div>
            ))}
          </section>
        );
      })}
    </main>
  );
}
