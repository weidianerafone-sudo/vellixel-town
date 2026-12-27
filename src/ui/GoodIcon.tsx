import type { Good, Shape } from "../joy/goods";

/** Goods of the collection, drawn on a 12x12 grid. a, b and c are the light, middle and dark tone of the good. */
const ART: Record<Shape, string[]> = {
  token: ["    kkkk    ", "  kkaaabkk  ", " kaabbbbbck ", " kabkbbkbck ", "kaabkkkkbbck", "kabkkkkkkbck", "kabkkkkkkbck", "kabbkkkkbbck", " kabbbbbbck ", " kbbbbbbcck ", "  kkccccck  ", "    kkkk    "],
  sack: ["   kk  kk   ", "   kbkkbk   ", "    kcck    ", "   kaabbk   ", "  kaabbbbk  ", " kaabwwbbbk ", " kabwwwwbck ", " kabwwwwbck ", " kabbwwbbck ", " kbbbbbbcck ", " kkbbbccckk ", "  kkkkkkkk  "],
  fence: ["            ", " kk  kk  kk ", "kabkkabkkabk", "kabkkabkkabk", "kabaaabaaabk", "kabbbabbbabk", "kabkkabkkabk", "kabkkabkkabk", "kabaaabaaabk", "kccbccbccbck", "kabkkabkkabk", " kk  kk  kk "],
  slide: ["kkkk        ", "kabbk       ", "kwabbk      ", "kwwabbk     ", "k kwabbk    ", "k  kwabbk   ", "k   kwabbkkk", "k   kkwabbbk", "k   k kwaabk", "k   k  kkkkk", "k   k  www  ", "kkkkk wwwwww"],
  tile: ["     kk     ", "   kkaakk   ", " kkaaaabbkk ", "kaaawwaabbbk", "kaawwwwabbbk", "kbaawwaabbck", "kcbbaaabbcck", "kccbbbbbccck", " kkccbbccckk", "   kkcckkk  ", "     kk     ", "            "],
  ring: ["   kkkkkk   ", "  kaawwbbk  ", " kaaawwbbbk ", "kaaakkkkbbbk", "kwwkk  kkwwk", "kwwk    kwwk", "kwwk    kwwk", "kwwkk  kkwwk", "kbbbkkkkccck", " kbbbwwccck ", "  kbbwwcck  ", "   kkkkkk   "],
  fan: ["   kkkkkk   ", "  kaaaabbk  ", " kaawaabbbk ", "kaawwwabbbbk", "kaaawaabwbbk", "kaaaaabwwwck", "kbaaabbbwcck", " kbbbbbbcck ", "  kkbbcckk  ", "    kttk    ", "    kttk    ", "    kkkk    "],
  bottle: ["    kkkk    ", "    kcck    ", "    kaak    ", "   kkaakk   ", "  kaawwbbk  ", "  kawwwwbk  ", "  kabbbbbk  ", "  kabccbbk  ", "  kabccbbk  ", "  kabbbbck  ", "  kbbbbcck  ", "   kkkkkk   "],
  wool: ["            ", "   kkkkkk   ", "  kaaaabbk  ", " kaaabaabbk ", "kaabaaabaabk", "kabaaabaabbk", "kaaabaabbbck", "kbabaabbcbck", " kbbbbcbbck ", "  kbbbccck k", "   kkkkkk k ", "         k  "],
  egg: ["            ", "    kkk     ", "   kaaak    ", "  kaaaabkkk ", "  kawaabaaak", " kaawaabaabk", " kaaaabaaabk", " kaaaabaabbk", " kbaabbaabck", "  kbbbkbbck ", "   kkk kkk  ", "            "],
  fish: ["            ", "            ", "    kkkk   k", "  kkaaaakkkb", " kaaaaabbkbb", "kawkaababbbk", "kaaaaabbbbbk", "kbbbbabbbkbb", " kkbbbbckkkc", "   kkkkk   k", "            ", "            "],
  vase: ["   kkkkkk   ", "   kaabck   ", "    kabk    ", "   kaabck   ", "  kaaabbck  ", " kawabbbbck ", " kwwwwwwwwk ", " kabkabkbck ", " kabbbbbcck ", "  kabbbck   ", "   kabbk    ", "   kkkkk    "],
  shell: ["            ", "    kkkk    ", "  kkabbakk  ", " kabkbakbak ", " kabkaakbak ", "kaabkaakbabk", "kabbkaakbbbk", "kabbkaakbbck", " kbbbabbbck ", "  kkbbbckk  ", "    kcck    ", "    kkkk    "],
  bowl: ["  w   w   w ", "   w   w  w ", "  w   w  w  ", "            ", " kkkkkkkkkk ", "kwyywywywwwk", "kkkkkkkkkkkk", " kaaabbbbck ", " kaaabbbbck ", "  kaabbbck  ", "   kkcckk   ", "    kkkk    "],
  sushi: ["            ", "            ", "  kkkk kkkk ", " kaaabkabbbk", " kaabbkabbck", " kwwwwkwwwwk", " kwwwwkwwwwk", "kkkkkkkkkkkk", "kttttttttttk", "kkkkkkkkkkkk", " kk      kk ", "            "],
  box: ["            ", " kkkkkkkkkk ", "kaaaaaaaaaak", "kawwwkyykhck", "kawwwkyykhck", "kawkwkkkkkck", "kawwwkaabhck", "kawwwkabbhck", "kbbbbbbbbbck", " kcccccccck ", "  kkkkkkkk  ", "            "],
  steak: ["            ", "    kkkkk   ", "  kkaaabbk  ", " kaaawwabbk ", "kaaawwaabbck", "kaabaabaabck", "kabaabaabbck", "kbbaabaabck ", " kbbbbbbck  ", "  kkcccck   ", "    kkkk    ", "            "],
  bread: ["            ", "   kkkkkk   ", "  kaaaaabk  ", " kaawaawabk ", "kaawaawaabbk", "kawaawaabbck", "kaaaaaabbbck", "kbaaaabbbcck", " kbbbbbcck  ", "  kkkkkkk   ", "            ", "            "],
  pot: ["  w  w  w   ", "   w  w  w  ", "            ", "  kkkkkkkk  ", " kwywhwywwk ", "kkkkkkkkkkkk", "k kaabbbck k", "k kaabbbck k", " kkabbbbckk ", "  kabbbcck  ", "   kkkkkk   ", "   kk  kk   "],
  lantern: ["     kk     ", "    kcck    ", "   kkkkkk   ", "  kaaabbbk  ", " kabwwwbbck ", " kabwwwbbck ", " kaawwwabck ", " kabwwwbbck ", "  kabbbbck  ", "   kkkkkk   ", "    kcck    ", "     yy     "],
  ticket: ["            ", "            ", "kkkkkkkkkkkk", "kaaaakbbbbbk", "kaawakbkbkbk", " kwwwkbbbbk ", " kawakbkbkk ", "kaaaakbbbbbk", "kbbbbkcccccc", "kkkkkkkkkkkk", "            ", "            "],
  pin: ["            ", "     kk     ", "    kaak    ", " kkkkaakkkk ", "kaaaaaabbbbk", " kaawaabbbk ", "  kaaabbbk  ", "  kaabbbck  ", " kaabkkbbck ", " kabk  kbck ", "  kk    kk  ", "            "],
  fang: ["  kkkkkk    ", " kaaabbbk   ", " kaaabbbck  ", "  kaaabbck  ", "  kaaabbck  ", "   kaabbck  ", "   kaabbck  ", "    kabbk   ", "    kabck   ", "     kbck   ", "      kck   ", "       kk   "],
  feather: ["         kk ", "       kkak ", "     kkaaak ", "    kaaawbk ", "   kaaawbbk ", "  kaaawbbk  ", " kaaawbbbk  ", " kaawbbbk   ", " kawbbck    ", " kwbckk     ", "ktkk        ", "tt          "],
  leaf: ["            ", "      kkkkk ", "    kkaaabk ", "   kaaaabbk ", "  kaaaakbbk ", " kaaaakbbbk ", " kaaakbbbck ", " kaakbbbck  ", " kakbbcck   ", " kkkkkkk    ", "kk          ", "k           "],
  ribbon: ["            ", "  kk    kk  ", " kaakkkkbbk ", "kaaaakkbbbbk", "kaaakcckbbbk", " kaaakkbbbk ", "  kkkaabkk  ", "   kabkabk  ", "  kabk kabk ", " kabk   kabk", " kkk     kkk", "            "],
  core: ["     kk     ", "    kaak    ", "   kaaabk   ", "  kaawabbk  ", " kaawwwbbbk ", "kaawwwwwbbbk", "kbbawwwbbbck", " kbbawbbbck ", "  kbbabbck  ", "   kbbbck   ", "    kbck    ", "     kk     "],
  cheese: ["            ", "      kkkk  ", "    kkaaabk ", "  kkaaaaaabk", "kkaaaaaaaaak", "kkkkkkkkkkkk", "kbbbcbbbbbck", "kbccbbbccbck", "kbbbbbbccbck", "kbbcbbbbbbck", "kkkkkkkkkkkk", "            "],
  log: ["            ", "     kkkkk  ", "    kwaabbk ", "    kawabbbk", " kkkkkaabbbk", "kwaabbkbbbck", "kawabbbkbbk ", "kaabbbbkkk  ", "kabbbbck    ", " kbbbck     ", "  kkkk      ", "            "],
  block: ["            ", "     kkk    ", "   kkaaakk  ", " kkaaaaaaakk", "kbkkaaaakkck", "kbbbkaakccck", "kbabbkkcccck", "kbbbbkcccack", "kbbabkcccck ", " kkbbkcckk  ", "   kkkkk    ", "            "],
  bolt: ["            ", " kkkkkkkkk  ", "kaaaaaaaabk ", "kawwaawwabbk", "kaaaaaaaabbk", " kkkkkkkkkbk", " kbbbbbbbkbk", " kbwbbwbbkck", " kbbbbbbbkck", " kcccccccck ", " kkkkkkkkk  ", "            "],
  cask: ["            ", "   kkkkkk   ", "  kaaaaabk  ", " kcccccccck ", " kaawabbbbk ", "kaawaabbbbck", "kaawaabbbbck", " kaawabbbck ", " kcccccccck ", "  kabbbbck  ", "   kkkkkk   ", "            "],
  hammer: ["  kkkkkkk   ", " kwaaabbbk  ", " kaaabbbbck ", " kabbbbbcck ", "  kkkcckkk  ", "    kttk    ", "    kttk    ", "    kttk    ", "    kttk    ", "    kttk    ", "    kttk    ", "    kkkk    "],
  heart: ["            ", "  kkk  kkk  ", " kaaakkbbbk ", "kaawaaabbbbk", "kawwaabbkbbk", "kaaaabkkbbck", "kbaaabbkkbck", " kbabbbkbck ", "  kbbbbbck  ", "   kbbbck   ", "    kbck    ", "     kk     "],
};
const FIXED: Record<string, string> = { w: "#fffaf0", k: "#373b60", y: "#fdb04e", t: "#9d6246", h: "#98a640" };

export default function GoodIcon({ good, size = 36 }: { good: Pick<Good, "shape" | "tones">; size?: number }) {
  const [a, b, c] = good.tones;
  const ink: Record<string, string> = { ...FIXED, a, b, c };
  const by = new Map<string, string>();
  ART[good.shape].forEach((row, y) => {
    for (const m of row.matchAll(/([a-z])\1*/g)) by.set(m[1], `${by.get(m[1]) ?? ""}M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`);
  });
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {[...by].map(([q, d]) => <path key={q} fill={ink[q]} d={d} />)}
    </svg>
  );
}
