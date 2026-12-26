// Contrast of the interface colours, with the see-through panel over the darkest and the brightest ground: node scripts/contrast.mjs
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const over = (top, a, under) => top.map((c, i) => c * a + under[i] * (1 - a));
const lum = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
let bad = 0;
const test = (name, fg, bg, need) => {
  const r = ratio(fg, bg);
  if (r < need) bad++;
  console.log(r < need ? "FAIL" : "PASS", name, r.toFixed(2), `needs ${need}`);
};
for (const [ground, g] of [["white", [255, 255, 255]], ["black", [0, 0, 0]]]) {
  const panel = over([30, 27, 48], 0.92, g);
  const card = over([84, 91, 126], 0.28, panel);
  const pick = over([214, 78, 48], 0.58, panel);
  const on = (n) => `${n}, ${ground} ground`;
  test(on("text on the panel"), rgb("#fbf0d8"), panel, 4.5);
  test(on("soft text on the panel"), rgb("#d4c5b2"), panel, 4.5);
  test(on("disabled text on the panel"), rgb("#a39bab"), panel, 4.5);
  test(on("text on a card"), rgb("#fbf0d8"), card, 4.5);
  test(on("soft text on a card"), rgb("#d4c5b2"), card, 4.5);
  test(on("text on a chosen card"), rgb("#fbf0d8"), pick, 4.5);
  test(on("edge of a chosen card"), rgb("#ff9a6b"), panel, 3);
  test(on("warning text"), rgb("#ffb59a"), panel, 4.5);
  test(on("link text"), rgb("#ffc9a8"), panel, 4.5);
  test(on("slider and field edge"), rgb("#7b86a2"), panel, 3);
}
test("text on hover", rgb("#fbf0d8"), rgb("#373b60"), 4.5);
test("text on press", rgb("#fbf0d8"), rgb("#545b7e"), 4.5);
test("notice", rgb("#232241"), rgb("#fbf0d8"), 4.5);
test("field hint", rgb("#aab5be"), rgb("#131129"), 4.5);
test("save button", rgb("#fbf0d8"), rgb("#a83224"), 4.5);
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
