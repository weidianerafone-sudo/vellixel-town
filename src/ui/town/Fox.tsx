/** Kon, the fox who shows new players around. Drawn as the left half of a face on a 24x24 grid; the right half mirrors it. */
const FACE = [
  "            ",
  "  dd        ",
  "  dod       ",
  "  dkod      ",
  "  dkkod     ",
  "  dkkoddddd ",
  "  dkoooooood",
  "  dooooooorr",
  " dooooooooor",
  " doooooooooo",
  " dooeeoooooo",
  " dooeeowwooo",
  " dowoowwwwoo",
  "  dwrwwwwwww",
  "  dwwwwwwwdd",
  "   dwwwwwwwd",
  "    dwwwwdww",
  "     ddwwwww",
  "      ddddddd",
  "     nrrrrrr",
  "    nrrrrrry",
  "    dwnrrryy",
  "   dowwnnryy",
  "   dowwwwnyy",
];
const INK: Record<string, string> = { d: "#4c2a3a", o: "#ee7440", w: "#fbf0d8", k: "#fcb0ac", r: "#cf4035", n: "#95243b", e: "#232241", y: "#fdb04e" };
const paths = new Map<string, string>();
FACE.forEach((half, y) => {
  const row = half.padEnd(12).slice(0, 12);
  [...row, ...[...row].reverse()].forEach((c, x) => INK[c] && paths.set(c, `${paths.get(c) ?? ""}M${x} ${y}h1v1h-1z`));
});

export default function Fox({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {[...paths].map(([c, d]) => <path key={c} data-ink={c} fill={INK[c]} d={d} />)}
      <path data-lid="" fill={INK.o} d="M4 10h2v1h-2zM18 10h2v1h-2z" />
    </svg>
  );
}
