import type { Who } from "../../city/story";
import Fox from "./Fox";

/** The people of the main story. Like Kon, each is the left half of a face on a 24x24 grid; the right half mirrors it. */
const FACES: Record<Exclude<Who, "kon">, { half: string[]; ink: Record<string, string> }> = {
  silwen: {
    ink: { d: "#2a3a4c", h: "#f3e2a4", y: "#d9b45c", s: "#f8d6b8", p: "#e8a99a", w: "#ffffff", g: "#4f8148", l: "#98c06a", e: "#2b6b4f", r: "#c4574e", a: "#a6e4d2" },
    half: [
      "            ", "      dddddd", "    ddhhhhhh", "   dhhhhhhhh", "   dhhhhhgll", "  dhhhhhglla", "  dhhhhyhhgl", "  dhhhyshhhh", "d dhhysssshh", "sddhhsssssss", "dssdhssddsss", " dpsssswesss", "  dpssswesss", "   dhsspssss", "   dhspppsss", "  dhhdsssssr", "  dhhhdsssss", "  dhhhhddsss", "  dhhhygddss", "  dhhyggglds", "  dhhygggglw", " dhhygggglll", " dhhyglgggll", " dhygglggggl",
    ],
  },
  ozra: {
    ink: { d: "#1f1a3a", v: "#5a3592", m: "#7d55bd", g: "#ffe193", s: "#8a5a44", p: "#6e4435", w: "#fbf0d8", e: "#7fe0e8", h: "#d8d8ea", r: "#4c2a3a", o: "#fdb04e" },
    half: [
      "          dd", "         dvm", "        dvvm", "       dvvvm", "       dvvmm", "      dvvvmg", "     dvvvmgg", "     dvvvvmg", "  dddooooooo", " dvvvvvvvvvv", "dvvmmmmmmmmm", " dddddddddddd", "   dhhpppppp", "   dhhssssss", "   dhsoooosd", "   dhsoeeoos", "   dhsooooss", "   dhhsssssp", "   dhhssssss", "   dhhhssrrr", "    dhhsssss", "   dvdhhssss", "  dvvvdhhvmg", " dvvvvvdvvmm",
    ],
  },
  brumdar: {
    ink: { d: "#2b1c22", t: "#7b86a2", l: "#aab5be", g: "#fdb04e", s: "#e8b08c", p: "#cf7f68", w: "#ffffff", e: "#2b1c22", b: "#c65a2c", o: "#ee7440", k: "#95452b" },
    half: [
      "            ", "        dddd", "      ddtttl", "     dttttll", "    dttttlll", "    dttttlll", "   dttttttll", "   dgggggggg", "   dtgtgtgtg", "   ddddddddd", "   dskkkkkss", "  dsskkkkkss", "  dssswesssp", "   dsssssspp", "   dbsssbbpp", "  dbbobbbbbb", "  dbboooobbd", "  dbbooooodd", "  dkboobooob", "   dbboobooo", "   dkbgggboo", "    dkboobbo", "  dtddkboobo", " dttttdkbbob",
    ],
  },
  raku: {
    ink: { d: "#232241", f: "#7b86a2", l: "#aab5be", w: "#fbf0d8", k: "#d9667f", e: "#ffe193", n: "#232241", r: "#cf4035", c: "#4f3a2e", b: "#7a5540" },
    half: [
      "  d         ", " dfd        ", " dffd       ", " dfkfd    dd", " dfkkfd ddff", " dfkkffdffff", " dffkfffffff", " dffffffffff", "dfffffffffll", "dffddddfffll", "dfffdeedffll", "dlfffdndffll", " dlllffffllw", "dwllllfllwww", " dwwllllwwww", "  dwwwlwwwnn", " dwwwwwwwwnn", "  dwwwwwwwwd", "   ddwwwddww", "   dcdwwwwdd", "  drrrdwwwww", " dcrrrrddddd", " dbcrrrrrrrr", "dbbbccrrrrcc",
    ],
  },
  kagero: {
    ink: { d: "#1c1420", s: "#4a4152", m: "#6d6274", h: "#d4c5b2", e: "#ffe193", f: "#ee7440", r: "#cf4035", w: "#fbf0d8", a: "#322a3a" },
    half: [
      " h          ", " hh         ", " dhh      dd", "  dhh    dss", "  ddhh dddsm", "   dhhhdssmm", "  dadhhsssmm", " d dassssssm", " daassssssmm", "  dasdddsssm", " ddasdefddsm", "ddaassdeefds", " daassssddss", "  daasssssss", " ddaasssssmm", "   daassssmm", "   ddassssmd", "    dassssmf", "    dwsssssm", "    ddwdwsss", "     drfwdwd", "     drrffff", "      dwdwdw", "       ddddd",
    ],
  },
};
const drawn = new Map<Who, [string, string][]>();
function pathsOf(who: Exclude<Who, "kon">): [string, string][] {
  let list = drawn.get(who);
  if (list) return list;
  const { half, ink } = FACES[who];
  const paths = new Map<string, string>();
  half.forEach((line, y) => {
    const row = line.padEnd(12).slice(0, 12);
    [...row, ...[...row].reverse()].forEach((c, x) => ink[c] && paths.set(c, `${paths.get(c) ?? ""}M${x} ${y}h1v1h-1z`));
  });
  drawn.set(who, (list = [...paths].map(([c, d]) => [ink[c], d])));
  return list;
}

export default function Face({ who, size = 72 }: { who: Who; size?: number }) {
  if (who === "kon") return <Fox size={size} />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {pathsOf(who).map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}
    </svg>
  );
}
