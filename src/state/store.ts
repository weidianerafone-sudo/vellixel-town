import type { Aid } from "../art/sprites/alarm";
import type { UnrestView } from "../city/unrest";
import type { Woe } from "../city/woes";
import type { Terrain } from "../world/terrain";
import { create } from "zustand";
import type { AnnalsView } from "../city/annals";
import type { CircleView, Notable } from "../city/circle";
import type { Cargo, MarketView } from "../city/market";
import { tr } from "../i18n";
import type { Season } from "../art/palette";
import type { SpriteKey } from "../art/registry";
import type { LessonView, Advice, Budget, Checkup } from "../city/town";
import type { EventKind, Report } from "../city/state";
import type { Trade } from "../city/mana";
import type { Gate, Good, Land, Ware, Way } from "../city/realm";
import type { Stop } from "../city/region";
import type { Ending, Move, TaleView } from "../city/story";
import type { FavourView } from "../city/favours";
import type { Age, EraView } from "../city/eras";
import type { AbyssView, Depth, Part } from "../city/abyss";
import type { Realm, Rider } from "../joy/goods";
import type { Afar } from "../city/afar";
import type { JoyView } from "../engine/fair";
import type { Court, HeavenView, Sign } from "../city/heaven";
import type { LifeView } from "../city/life";
import type { Mood } from "../city/voices";
import type { Decree, Levy, Need, Zone } from "../city/rules";
import type { ZoneFacts } from "../city/zones";
import type { Upgrade } from "../city/upgrades";
import type { Plain } from "../world/plain";
import type { Snapshot } from "../world/save";
import type { World } from "../world/types";

export type Weather = "auto" | "clear" | "rain" | "snow" | "windy";
/** Stands in for the number of an age when the sun returns above the clouds. */
export const SUNRISE = 99;

export type Panel = "inventory" | "sky" | "sound" | "island" | "money" | "layers" | "quests" | "hall" | "rules" | "stats" | "trouble" | "gate" | "region" | "settings" | "mood" | "story" | "favours" | "eras" | "services" | "heaven" | "worlds" | "plans" | "abyss" | "joy" | "hunt" | "season" | "market" | "circle" | "annals" | "talk" | "menu";
export type Mode = "city" | "free";
/** 0 stops the calendar of the town. The others are normal, double and four times as fast. */
export type Speed = 0 | 1 | 2 | 3;
export type Layer = Need | "happy" | "traffic" | "ride" | "dirt" | "mana" | "ward";

/** What the interface shows of the town. A new object each time something changed. */
import type { Person } from "../city/person";
import type { civicView } from "../city/civic";
import type { AlarmView, Sort } from "../city/desk";

export interface TownView {
  money: number;
  budget: Budget;
  reports: Report[];
  tax: number;
  pop: number;
  happy: number;
  employed: number;
  /** Everybody's work, and what keeps new people away. */
  work: { jobs: number; taken: number; brake: "work" | "full" | "mood" | "rice" };
  fed: number;
  crowded: number;
  /** Null where time knows none. */
  season: "spring" | "summer" | "autumn" | "winter" | null;
  /** Meals that everybody needs in a month, and what a new paddy costs now. */
  eats: number;
  paddyPrice: number;
  dryPaddies: number;
  paddies: number;
  /** Beds in open inns. */
  beds: number;
  rice: number;
  demand: [none: number, home: number, shop: number, work: number, farm: number];
  rank: number;
  next: { name: string; pop: number; happy: number; castle: boolean } | null;
  day: number;
  /** 0 for January. */
  month: number;
  year: number;
  advice: Advice;
  /** Step of the guide, or -1. */
  guide: number;
  /** What Kon teaches right now, and all lessons that were learned, by world. */
  lesson: LessonView | null;
  lessons: string[];
  quests: { id: string; text: string; with: Record<string, string | number>; have: number; need: number; gift: number; item?: string; world: Realm }[];
  questsDone: number;
  events: { kind: EventKind; price: number; handled: boolean; boss: boolean; days: number; lots: number; at?: number; /** The station that looks after it. */ home?: number; /** Fields under mud. */ fields?: number; /** Beds that guests ask for, and days until they come. */ need?: number; way?: number }[];
  feastPrice: number;
  /** Months until another festival may be held. */
  feastIn: number;
  disasters: boolean;
  /** On homes, shops and workshops. */
  taxes: [number, number, number];
  rates: Record<Levy, number>;
  loans: { id: number; left: number; rest: number }[];
  decrees: Decree["id"][];
  decreeSlots: number;
  sandbox: boolean;
  place: Land;
  /** Here and in the other towns together. */
  everyone: number;
  /** Commoners, merchants and nobles. */
  classes: [number, number, number];
  jobs: { shop: number; work: number; farm: number };
  staff: { shop: number; work: number; farm: number };
  /** Meals in a month. */
  harvest: number;
  /** Trips that leave the roads. */
  riders: number;
  mana: [asked: number, there: number];
  /** Electricity in kW. */
  grid: { asked: number; made: number; carried: number; there: number };
  trade: Trade;
  gate: Gate;
  /** Adventurers, against what they need to be. */
  guard: [have: number, need: number];
  region: Stop[];
  upgrades: Upgrade[];
  /** The same for the other towns, while the list is open. */
  afar: Afar;
  tale: TaleView;
  life: LifeView;
  mood: Mood;
  /** Trust, prices, the file on the desk, and the group of the neighbourhood. */
  civic: ReturnType<typeof civicView>;
  /** Everybody stays at home, because of an illness. */
  shut: boolean;
  era: EraView;
  heaven: HeavenView;
  abyss: AbyssView;
  market: MarketView;
  circle: CircleView;
  annals: AnnalsView;
  favours: { list: FavourView[]; helped: number; title?: string };
  unrest: UnrestView;
  /** Trouble that the view can jump to. */
  woes: Woe[];
  /** The gate has been built, or this is the world behind it. */
  magic: boolean;
}

/** What the interface asks of the engine. */
export type Command =
  | { do: "confirm"; again?: boolean }
  | { do: "undo" | "redo" | "discard" | "turn" | "remove" | "photo" | "shrine" }
  /** Turns the whole island, a quarter at a time. */
  | { do: "spin"; back?: boolean }
  | { do: "clear-view" }
  /** Marks where something is missing, and looks at one place after the other. */
  | { do: "calls"; off?: boolean; next?: boolean }
  | { do: "zoom"; by: 1 | -1 }
  | { do: "clear"; what: "mine" | "all" }
  | { do: "flatten"; what: Plain }
  | { do: "open"; island: Snapshot | null; mode?: Mode; terrain?: Terrain; /** The same island from another device: the view stays where it is. */ stay?: boolean; then?: (error?: string) => void }
  | { do: "tax"; to: number; zone?: Zone; levy?: Levy }
  | { do: "advance" }
  | { do: "borrow" | "repay"; id: number }
  | { do: "decree"; id: Decree["id"] }
  | { do: "unleash"; what: EventKind }
  /** Help for one alarm, or for all of them; a drill; staying at home; and an answer to the file on the desk. */
  | { do: "rescue"; id?: number }
  | { do: "drill"; what: Sort }
  | { do: "stayhome"; on: boolean }
  | { do: "decide"; n: number }
  | { do: "sandbox"; on: boolean }
  | { do: "name"; id: number; name: string }
  | { do: "keep" | "redesign"; id: number }
  | { do: "export"; good: Good }
  | { do: "order"; ware: Ware; step: number }
  | { do: "link"; to: Land; way: Way }
  | { do: "travel"; to: Land }
  | { do: "grant"; court: Court }
  | { do: "kindle"; sign: Sign }
  | { do: "feast" | "help" | "skip" }
  /** Goods for the ship, or for merchants in town. */
  | { do: "vend"; cargo: Cargo; n: number; local: boolean }
  | { do: "auto"; on: boolean }
  | { do: "invite"; who: Notable }
  /** A name for the place in the middle of the screen, or for the town itself. */
  | { do: "sign" | "title"; name: string }
  | { do: "unsign"; at: number }
  /** Takes a building up to put it somewhere else. */
  | { do: "carry"; id: number }
  | { do: "claim"; id: string }
  | { do: "learn"; id: string | null }
  | { do: "accept" | "thank"; id: number }
  /** Lays a thing ready on the best free place near a tile, or near the middle of the town. */
  | { do: "site"; item: string; at?: number }
  | { do: "uplift"; ids: number[] }
  | { do: "guide" | "begin" }
  | { do: "finish"; end?: Ending }
  | { do: "fight"; move: Move }
  | { do: "fix"; what: EventKind }
  | { do: "shut"; id: number }
  /** `land` is the town it stands in, when that is not the one on screen. */
  | { do: "upgrade"; id: number; land?: Land }
  | { do: "survey" }
  | { do: "disasters" | "aging" | "seasons"; on: boolean }
  | { do: "era"; to: number }
  | { do: "look"; at: number }
  | { do: "sell"; good: string; n: number }
  | { do: "cook" | "serve"; good: string }
  | { do: "mount"; rider: Rider; key: SpriteKey | null }
  | { do: "revel"; id: string }
  | { do: "wake" | "seen" | "seal" | "pearls" }
  | { do: "settle"; won: boolean; clean: boolean }
  | { do: "pluck" | "net"; at: number }
  | { do: "fish" }
  | { do: "dive"; depth: Depth }
  | { do: "strengthen"; part: Part }
  | { do: "warm"; heat: number }
  /** Looks at a tile, on any island. */
  | { do: "find"; at: number }
  | { do: "follow"; on: boolean }
  | { do: "goto"; x: number; y: number };

/** The calendar of an island for free building. */
export interface TimeView {
  day: number;
  /** 0 for January. */
  month: number;
  year: number;
  age: Age;
  /** Days until the next age, or null when there is none. */
  left: number | null;
  change: boolean;
  seasons: boolean;
  /** Another world, which knows no ages. */
  elsewhere: boolean;
}

export interface LotView {
  key: SpriteKey;
  /** What it looks like in a later age. */
  look?: SpriteKey;
  check: Checkup | null;
  /** `mana` is missing for what needs none. */
  service: { shut: boolean; mana?: boolean } | null;
  /** What another step would bring, for what can grow. */
  upgrade: Upgrade | null;
  zone: ZoneFacts | null;
  /** What it does for the town, or how the people in it are. */
  duty: { text: string; with?: Record<string, string | number>; bad?: boolean }[];
  /** Name that the player gave it. */
  given?: string;
  /** What it costs to put it somewhere else, or null when it has to stay. */
  move: number | null;
}

export interface Draft {
  ok: boolean;
  why: string | null;
  /** In mon, or null where nothing has a price. */
  cost: number | null;
  /** It can stand another way. */
  turns: boolean;
  /** More of the same can follow. */
  again: boolean;
  /** What waits can go back a step, or forward again. */
  undo: boolean;
  redo: boolean;
}

export interface IslandState {
  ready: boolean;
  /** Steps of the first load that are done, 0 to 4. */
  drawn: number;
  /** The first screen covers the page: at the start, and while another island is opened. */
  curtain: boolean;
  /** Another island is on its way. */
  opening: boolean;
  /** Where the player is travelling to, for the screen on the way. */
  voyage: Land | null;
  error: string | null;
  renderer: string;

  /** 0 to 24. */
  hour: number;
  /** Lets the clock run. */
  flow: boolean;
  weather: Weather;
  /** Weather that is really going on, also while `weather` is "auto". */
  now: Exclude<Weather, "auto">;
  season: Season;
  /** Screen pixels for each pixel of art. */
  zoom: number;
  /** The zoom at which the whole island is in view. */
  widest: number;
  wind: number;
  clouds: number;
  /** Freezes wind, water, clouds and petals. The camera still moves. */
  still: boolean;
  /** The same while the days are paused. The button for motion can lift it. */
  hush: boolean;
  /** A game of skill is being played over the island, which rests so that nothing stutters. */
  steady: boolean;
  /** Whatever hides the ground is drawn so that the ground shows through. */
  clear: boolean;
  /** The island turns, and its ground is not quite drawn yet. */
  spinning: boolean;
  /** Debug overlay with the draw order. */
  showDepth: boolean;
  /** Tile the camera starts on. */
  focus: [number, number];

  panel: Panel | null;
  /** Inventory item in hand. */
  item: string | null;
  /** The item is being dragged from its card. */
  carrying: boolean;
  erasing: boolean;
  /** The thing in hand stood on the island already and only changes its place. */
  moving: boolean;
  brush: number;
  /** Zones come in blocks of this side. 0 paints any size. */
  block: number;
  /** A block brings a road of two rows and its twin across. The road runs along this way. */
  twin: "x" | "y" | null;
  /** Rows of a road that is drawn. */
  lanes: 1 | 2;
  /** Marks on the island show where something is missing. */
  helping: boolean;
  /** Object picked on the island, with what the hint bar says about it. */
  person: Person | null;
  /** The camera walks along with the person on the card. */
  follow: boolean;
  /** That person walks about and can be followed. */
  walks: boolean;
  selected: { id: number; label: string; way?: "gate" | "heaven" | "abyss" } | null;
  /** Looks at the zone of the picked building instead of its card, at a level that it may not have yet. */
  zoning: { grade: number | null } | null;
  /** Why the last action did nothing, or what it did. */
  notice: { text: string; at: number } | null;
  canUndo: boolean;
  canRedo: boolean;
  /** Objects on the island: put there by the player, and all of them. */
  count: { mine: number; all: number };
  /** Goes up with every change to the island. */
  revision: number;
  /** How many of those the calendar made and nobody's hand. */
  months: number;
  /** Last change, for its sound. */
  /** Kon's gift for a lesson, until the player has seen it. */
  prize: { name: string; mon: number; goods: string[] } | null;
  cue: { kind: "place" | "erase" | "ground" | "good" | "bad" | "alarm"; at: number } | null;
  /** What goes wrong right now, with the seconds that are left. */
  alarms: AlarmView[];
  /** Somebody is on the way: with a bell in the oldest age, later with a siren. */
  siren: "bell" | "wail" | null;
  /** The sign over the town whose text box is open: "a12" for an emergency, "e.sick" for what lasts longer. */
  call: string | null;
  /** Help that was picked, until the player has shown it where to go. */
  aiming: Aid | null;
  /** The sign that a message at the top leads to, until it has been shown. */
  led: string | null;

  mode: Mode;
  /** The country on screen, also without a town. */
  realm: Land;
  /** Asks what to play. Shown when no island is kept yet. */
  welcome: boolean;
  town: TownView | null;
  /** Collection, festivals and the yearly beast. */
  joy: JoyView | null;
  /** The days of an island without a town. */
  time: TimeView | null;
  speed: Speed;
  layer: Layer | null;
  /** What the drag under way would cost, or why it does not work. */
  quote: { cost: number; why: string | null; builds?: number; warn?: string; far?: number } | null;
  /** How large the drag in hand is, such as "2 x 2". */
  size: string | null;
  /** What lies on the island and waits for the green tick, or why it cannot stay there. */
  draft: Draft | null;
  /** Rank that was just reached. */
  promoted: number | null;
  /** Age that just began. */
  dawn: number | null;
  /** Part of the main story that is being told. `again` only reads it once more. */
  scene: { chapter: number; part: "intro" | "outro"; again?: boolean } | null;
  /** Looks up what a building on the island is like. */
  look: ((id: number) => LotView | null) | null;
  /** What the small map shows. */
  chart: (() => { world: World; terrain: { w: number; h: number; ox: number; oy: number }; view: { left: number; top: number; w: number; h: number }; revision: number }) | null;
  /** Pictures drawn so far. */
  frames: (() => number) | null;
  /** The island as data. Null until it is on screen. */
  pack: (() => Snapshot) | null;

  inbox: Command[];
  send: (c: Command) => void;
  say: (text: string) => void;
  set: (patch: Partial<Omit<IslandState, "set" | "send" | "say">>) => void;
}

/** Close-up steps. The camera adds wider ones, down to the whole island. */
export const ZOOMS = [0.5, 1, 2, 3, 4, 5, 6];
/** Shows where roads and zones can go: a phone needs to stand further back for that. */
export const firstZoom = () => (Math.min(innerWidth, innerHeight) < 600 ? 1 : 2);
export const MAX_BRUSH = 4;

export const useIsland = create<IslandState>((set) => ({
  ready: false,
  drawn: 0,
  curtain: true,
  opening: false,
  voyage: null,
  error: null,
  renderer: "",
  hour: 12.5,
  flow: false,
  weather: "auto",
  now: "clear",
  season: "spring",
  zoom: 3,
  widest: 0,
  wind: 0.6,
  clouds: 0.42,
  still: false,
  hush: false,
  steady: false,
  clear: false,
  spinning: false,
  showDepth: false,
  focus: [93, 79],
  panel: null,
  item: null,
  carrying: false,
  erasing: false,
  moving: false,
  brush: 1,
  block: 0,
  twin: null,
  lanes: 1,
  helping: false,
  person: null,
  follow: false,
  walks: false,
  selected: null,
  zoning: null,
  notice: null,
  canUndo: false,
  canRedo: false,
  count: { mine: 0, all: 0 },
  revision: 0,
  months: 0,
  prize: null,
  cue: null,
  alarms: [],
  siren: null,
  call: null,
  aiming: null,
  led: null,
  pack: null,
  chart: null,
  frames: null,
  mode: "free",
  realm: "home",
  welcome: false,
  town: null,
  joy: null,
  time: null,
  speed: 1,
  layer: null,
  quote: null,
  size: null,
  draft: null,
  promoted: null,
  dawn: null,
  scene: null,
  look: null,
  inbox: [],
  send: (c) => set((s) => ({ inbox: [...s.inbox, c] })),
  say: (text) => set({ notice: { text, at: Date.now() } }),
  // Whoever picks something else is done with looking at a zone.
  set: (patch) => set("selected" in patch && !("zoning" in patch) ? { ...patch, zoning: null } : patch),
}));

/** Stops or starts everything that moves by itself: people, trees, water and clouds. The calendar has its own button. */
export function toggleMotion(): void {
  const s = useIsland.getState();
  const off = frozen(s);
  s.set({ still: !off, hush: false });
  s.say(tr(off ? "Motion is on" : s.speed ? "Motion is off. The days still go on." : "Motion is off"));
}

/** True while nothing moves by itself, because of the button for motion or because the days are paused. */
export const frozen = (s: { still: boolean; hush: boolean }) => s.still || s.hush;

let before: Speed = 1;
useIsland.subscribe((s, was) => {
  if (s.speed) before = s.speed;
  // Paused days stop everything else with them.
  if (!s.speed !== !was.speed) s.set({ hush: !s.speed });
});
/** Stops the days, or lets them go on as fast as before. */
export function togglePause(): void {
  const { speed, set } = useIsland.getState();
  set({ speed: speed ? 0 : before });
}
