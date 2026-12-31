import { Application, Container, Particle, ParticleContainer, Rectangle, RenderTexture, Sprite as PixiSprite, Texture, TextureSource } from "pixi.js";
import { PixelCanvas } from "../art/canvas";
import { LEVEL_H } from "../art/iso";
import { fbm } from "../art/noise";
import { buildLut, FIRE, lampsOn, LUT_H, LUT_W, R, type LookState } from "../art/palette";
import { defOf, type SpriteKey } from "../art/registry";
import { Zone } from "../city/rules";
import type { Land } from "../city/realm";
import { crossFree, heartOf, travel } from "../city/region";
import { namesOf, residentOf, strangerOf, type Person } from "../city/person";
import { ageOf, lookOf, roadsOf, type Age } from "../city/eras";
import { fillOf, MAGIC_NAMES, NAMES } from "../city/life";
import { causesOf, SLOGANS } from "../city/unrest";
import { wishOf } from "../city/wishes";
import { realmOf } from "../joy/goods";
import { feel, IDLE, ON_DUTY, VOICES } from "../city/voices";
import { itemOf } from "../art/catalog";
import { GUIDE } from "../city/guide";
import { foundTown } from "../city/start";
import { Town, type Spot } from "../city/town";
import { number, tr } from "../i18n";
import { readPrefs, writePrefs } from "../state/prefs";
import { useOptions } from "../state/options";
import { firstZoom, frozen, useIsland, type Command, type IslandState } from "../state/store";
import { CHUNK, worldSize } from "../world/chunk";
import { shiftOf } from "../world/generate";
import { callsOf, type Call } from "../city/calls";
import { spinPoint, spinWorld, spunFrom } from "../world/spin";
import { applyEdit, isEmpty, tilesUnder, type Edit } from "../world/edit";
import { plainEdit, type Plain } from "../world/plain";
import { levelUnder, pickTile, standing, toScreen, toTile, type Standing } from "../world/place";
import { pack, unpack, type Snapshot } from "../world/save";
import { Mat, placeOf, seenAs, type Beyond, type Placed, type World } from "../world/types";
import { ArtStore, type Art, type ArtId } from "./artStore";
import { AtlasBuilder, dataTexture } from "./atlas";
import { Camera, grain, ratio, type Point } from "./camera";
import { chunkKey, ChunkPool, type Baked, type Wish } from "./chunkPool";
import { Controls } from "./controls";
import { DepthOrder, order, touches, type Box, type Rect } from "./depth";
import type { DepthOverlay } from "./depthOverlay";
import { dirtyRects, subtract } from "./dirty";
import { snapshot } from "./album";
import { Builder } from "./builder";
import { castOf } from "./cast";
import { Crowd, FACES, type Passer } from "./crowd";
import { Fair } from "./fair";
import { Parade, type Extra } from "./parade";
import { DIGS, isOver, isTube, LOW_TRACK, trackLook, tracksOf, tubesOf } from "../world/rails";
import { worldRealm } from "../joy/joy";
import { Editor, type Hand, type Stage, type Turned } from "./editor";
import { CLOUD_H, CLOUD_W, FinalPass } from "./finalPass";
import { GroundMarks } from "./groundMarks";
import { Calendar } from "./calendar";
import { Mayor } from "./mayor";
import { lookNow } from "../world/time";
import { Notes } from "./notes";
import { Rescue, JOBS, type Pin } from "./rescue";
import { onSpot } from "../city/desk";
import { chat as post, rumour } from "../city/civic";
import { ReachMap, type Reach } from "./reachMap";
import { Sky } from "./sky";
import { light, Spectacle } from "./spectacle";
import { Talk, type Head } from "./talk";
import { Walkers, type Walker } from "./walkers";
import { windAt, windFrame } from "./wind";
import { Works } from "./works";

/** Milliseconds of a frame for repainting buildings of a new age. */
const REFIT = 5;
const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
/** Their picture follows what is in them. */
const FILLED: SpriteKey[] = ["decor.trashbin", "building.dump", "building.graveyard"];
interface Actor {
  o: Placed;
  /** Its art in the age of the town. */
  look: ArtId;
  /** Place in the depth order. */
  index: number;
  art: Art;
  /** Art for the season, or in red. Equal to `art` otherwise. */
  worn: Art;
  /** Drawn so that the ground behind it shows. */
  faint?: boolean;
  node: PixiSprite;
  shadow?: PixiSprite;
  glows: PixiSprite[];
  stand: Standing;
  lift: number;
  /** Set on whoever walks about. */
  walker?: Walker;
  /** Away from the place in the depth order. */
  away: boolean;
  /** Where whoever walks belongs among the rest, and the art they walk in. */
  z?: number;
  garb?: { art: Art; facing: number; red: boolean; look: ArtId };
  x: number;
  y: number;
  red: boolean;
  /** Not drawn: out of season, or being moved. */
  gone: boolean;
  /** Dressed for the winter, and when it changes. */
  winter: boolean;
  turnAt: number;
}

/** The tests count people on machines without a graphics card, so there nothing is held back. */
const WEIGHS = !/[?&]test\b/.test(location.search) || /[?&]ease\b/.test(location.search);
/** Frames between two looks at who stands in front of whom. All change places in the same frame, because each time the whole picture is put in order again. */
const BEAT = 5;

/** A chunk seen from far away, at a quarter of its size. It stays when the chunk itself is dropped. */
interface Thumb {
  node: PixiSprite;
  texture: Texture;
  /** The ground has changed since. */
  old: boolean;
}
const FAR = 4;
/** Chunks kept in full, half a megabyte each. The others keep their thumb. */
const KEEP = matchMedia("(pointer: coarse)").matches ? 40 : 84;

interface Cover {
  id: number;
  node: PixiSprite;
  rect: Rect;
}

interface Chunk {
  ground: PixiSprite;
  texture: Texture;
  grass: ParticleContainer;
  tufts: { p: Particle; frames: Texture[]; x: number; y: number }[];
  covers: Cover[];
  x: number;
  y: number;
}

/** Trees that lose their leaves. */
const BARE: SpriteKey[] = ["tree.sakura", "tree.maple", "tree.ginkgo"];

/** Whoever has nothing to say. */
const QUIET = new Set<Passer["gait"]>(["tram", "caravan", "stall", "air", "gift", "sail", "shoal"]);
/** Heard at festivals. */
const CHEERS = ["What a festival!", "Have you tried the food stalls?", "Look, over there!", "I want to stay all night!", "This is the best day of the year!"];
/** How fast people walk at each speed of the calendar. While the days are paused they only walk when the player turns motion on. */
const STRIDE = [1, 1, 1.35, 1.8];
/** Seconds in which one season turns into the next. */
const TURN = 2.8;

/** The low picture gets no larger than this, or phones run out of breath. */
const MAX_LOW = 5e6;

/** Tiles in one change from which the whole island is drawn again. */
const WHOLE = 6000;

/** World pixels for each pixel of the rough map that shows until a chunk is baked. */
const ROUGH = 16;
const ROUGH_SLOT: Partial<Record<Mat, number>> = {
  [Mat.Water]: R.water[1], [Mat.Fresh]: R.water[2], [Mat.Sand]: R.sand[3], [Mat.Path]: R.sand[1], [Mat.Flag]: R.stone[3],
  [Mat.Gravel]: R.plaster[2], [Mat.Board]: R.wood[2], [Mat.Deck]: R.wood[3], [Mat.Paddy]: R.water[3], [Mat.Rail]: R.earth[2], [Mat.Lane]: R.earth[3], [Mat.Grand]: R.stone[4],
  [Mat.Crystal]: R.water[4], [Mat.Rune]: R.stone[3], [Mat.Star]: R.tile[1], [Mat.Cloud]: R.plaster[3], [Mat.Scale]: R.lacquer[1], [Mat.Root]: R.bark[2], [Mat.Mana]: R.tile[4],
  [Mat.Dust]: R.plaster[2], [Mat.Violet]: R.sakura[1], [Mat.Lume]: R.water[4], [Mat.Pool]: R.water[5], [Mat.Setts]: R.stone[2], [Mat.Asphalt]: R.tile[2], [Mat.Avenue]: R.tile[2], [Mat.Glide]: R.plaster[2], [Mat.Paver]: R.sand[2], [Mat.Ice]: R.water[4], [Mat.Ember]: R.lacquer[1], [Mat.Shell]: R.sand[3], [Mat.Rainbow]: R.lamp[1], [Mat.Gear]: R.wood[2],
  [Mat.Lava]: R.lacquer[2], [Mat.Frost]: R.plaster[3], [Mat.Coral]: R.sand[3], [Mat.CloudSea]: R.plaster[3], [Mat.Leaves]: R.earth[3], [Mat.Dry]: R.earth[3], [Mat.Snow]: R.plaster[3], [Mat.Court]: R.earth[3],
  // Above the clouds.
  [Mat.Feather]: R.plaster[3], [Mat.Dawn]: R.sand[3], [Mat.Prism]: R.sakura[4], [Mat.Zodiac]: R.tile[1], [Mat.Slate]: R.stone[2], [Mat.Puffs]: R.plaster[2], [Mat.Ribbon]: R.lacquer[3], [Mat.Moon]: R.tile[3], [Mat.Glass]: R.water[5], [Mat.Petals]: R.sakura[4], [Mat.Breeze]: R.water[5], [Mat.Aurora]: R.foliage[4], [Mat.Chime]: R.lamp[1],
  [Mat.Mint]: R.water[5], [Mat.Rose]: R.sakura[5], [Mat.Gilded]: R.lamp[2], [Mat.Storm]: R.stone[3], [Mat.Night]: R.tile[1], [Mat.Cotton]: R.plaster[2], [Mat.Rainpool]: R.water[3], [Mat.Dew]: R.foliage[4],
  // On the floor of the sea.
  [Mat.Nacre]: R.sand[4], [Mat.Tidal]: R.water[3], [Mat.Kelpway]: R.foliage[2], [Mat.Girder]: R.stone[3], [Mat.Porthole]: R.stone[4], [Mat.Basalt]: R.stone[1], [Mat.Ventway]: R.stone[0], [Mat.Pearled]: R.tile[2], [Mat.Barnacle]: R.stone[3], [Mat.Wreck]: R.wood[1], [Mat.Current]: R.water[1], [Mat.Bonewalk]: R.sand[3], [Mat.Abyssal]: R.tile[1],
  [Mat.Seabed]: R.sand[3], [Mat.Reefbed]: R.lacquer[3], [Mat.Meadow]: R.foliage[3], [Mat.Ooze]: R.tile[2], [Mat.Vents]: R.stone[0], [Mat.Brine]: R.foliage[3], [Mat.Kelpbed]: R.foliage[2], [Mat.Glowbed]: R.water[2],
};

interface Petal {
  node: PixiSprite;
  x: number;
  y: number;
  /** Height above sea level, in pixels. */
  z: number;
  spin: number;
  rest: number;
}

function cloudTexture(): Texture {
  const data = new Uint8Array(CLOUD_W * CLOUD_H * 4);
  // Blend against wrapped copies so the field tiles.
  const n = (x: number, y: number) => fbm(x / 84, y / 44, 201, 4);
  for (let y = 0; y < CLOUD_H; y++)
    for (let x = 0; x < CLOUD_W; x++) {
      const fx = x / CLOUD_W;
      const fy = y / CLOUD_H;
      const a = n(x, y) * (1 - fx) + n(x - CLOUD_W, y) * fx;
      const b = n(x, y - CLOUD_H) * (1 - fx) + n(x - CLOUD_W, y - CLOUD_H) * fx;
      const v = a * (1 - fy) + b * fy;
      const i = (y * CLOUD_W + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
      data[i + 3] = 255;
    }
  return dataTexture(data, CLOUD_W, CLOUD_H, true);
}

/** Outline of one tile. Flame colours stay bright at night. */
function diamond(slot: number): PixelCanvas {
  const c = new PixelCanvas(33, 17, 16, 0);
  for (let t = 0; t <= 16; t++) for (const x of [-t, t]) for (const y of [t >> 1, 16 - (t >> 1)]) c.set(x, y, slot);
  return c;
}

const isSeen = (r: Rect, left: number, top: number, w: number, h: number) => r.x < left + w && r.x + r.w > left && r.y < top + h && r.y + r.h > top;

export class Game implements Stage {
  private app = new Application();
  world!: World;
  private terrain!: ReturnType<typeof worldSize>;
  private pool = new ChunkPool(
    (b) => this.addBaked(b),
    (message) => {
      console.error(message);
      useIsland.getState().set({ error: "Part of the island could not be drawn. Reload the page to try again." });
    },
  );
  private art = new ArtStore();
  private chunks = new Map<string, Chunk>();
  private thumbs = new Map<string, Thumb>();
  /** Chunks in or beside the view. */
  private close = new Set<string>();
  private notes!: Notes;
  private rescue!: Rescue;
  private helpers = new Set<Passer>();
  private criedAt = 0;
  private talk!: Talk;
  /** Buildings that a zone would get. */
  private plans: PixiSprite[] = [];
  private planned = "";
  private coach = new Container();
  private coachMid = 0;
  private coachHeld = 0;
  private coachSpot: { from: number; to: number } | null = null;
  private coachAt = -1;
  private coachStep = "";
  private rough: PixiSprite | null = null;
  private grounds = new Container();
  private shadows = new Container();
  private grasses = new Container();
  /** Everything that stands or flies, ordered by zIndex: whole numbers for objects, fractions for what slots between. */
  private objects = new Container({ sortableChildren: true });
  private works = new Works(this.art, this.objects);
  private halos = new Container();
  private marks = new Container();
  private sorted!: DepthOrder;
  /** Set when lifted objects need a new order, which can wait until a stroke pauses. */
  private sortAt = 0;
  private overlay: DepthOverlay | null = null;
  private overlayAsked = false;
  private depthErrors: [number, number][] = [];
  private checkedAt = -1;
  private tuftFrames: Texture[][] = [];
  private petalFrames: Texture[] = [];
  private markFrames: Texture[] = [];
  private low!: RenderTexture;
  private pass!: FinalPass;
  private lutData = new Uint8Array(LUT_W * LUT_H * 4);
  private lut!: Texture;
  private textures: Texture[] = [];
  private root = new Container();
  private actors = new Map<number, Actor>();
  /** Actors in the order of the world's list, which the depth order uses too. */
  private list: Actor[] = [];
  private ghost = new PixiSprite(Texture.EMPTY);
  private ghostShadow = new PixiSprite(Texture.EMPTY);
  private red: number[] = [];
  private petals: Petal[] = [];
  /** How many walked away from their place in the depth order since it was made. */
  private strays = 0;
  private walkers = new Walkers();
  private cam!: Camera;
  private controls: Controls | null = null;
  private editor: Hand | null = null;
  /** Set while a town is on screen. */
  private mayor: Mayor | null = null;
  /** The days of an island without a town. */
  private calendar: Calendar | null = null;
  private mapped = false;
  private ground = new GroundMarks();
  private crowd = new Crowd();
  private parade = new Parade();
  private fair: Fair | null = null;
  private marching = new Set<Passer>();
  /** Tracks above the streets, by tile. */
  private roofs = new Map<number, Actor>();
  private tracks: ReadonlyMap<number, number> = new Map();
  private tubes: ReadonlySet<number> = new Set();
  private roofsAt = -1;
  /** Buildings that started to go up since the last frame. */
  private begun: Placed[] = [];
  private spectacle = new Spectacle(this.art, this.objects, this.shadows, (x, y) => this.works.cloud(x, y, 1e6));
  /** What a mana leak keeps in the air. */
  private floats = new Set<number>();
  private passers = new Map<Passer, { node: PixiSprite; shadow: PixiSprite; glow?: PixiSprite; z: number }>();
  private fires = new Map<number, { nodes: PixiSprite[]; spots: [x: number, y: number][]; glow: PixiSprite }>();
  /** Goes up with every change, also those that the town makes itself. */
  private version = 0;
  private sky = new Sky();
  private glide: Point | null = null;
  private zone = new ReachMap();
  private winter = false;
  private time = 0;
  /** Runs on while motion is off. */
  private clock = 0;
  private frame = 0;
  private drawnAt = 0;
  /** World pixels for each pixel of the low picture. More than 1 when the view is very wide. */
  private each = 1;
  /** The light that is there, the one it turns into, and how far that is. */
  private from: LookState | null = null;
  private to: LookState | null = null;
  private turn = 1;
  private turnFor = 1;
  private lutFrom = new Uint8Array(LUT_W * LUT_H * 4);
  private lutTime = 0;
  private lutTick = -1;
  private turning = 0;
  /** Seconds of building work in this frame. */
  private workDt = 0;
  private lastZoom = 0;
  private dead = false;
  private started = false;
  private bakeMs = 0;
  private bakes = 0;
  private spare: Texture[] = [];

  constructor(private host: HTMLElement) {}

  async start(preference: "webgl" | "webgpu" | undefined, saved: Snapshot | null): Promise<void> {
    // The page may have gone while the saved island was being read.
    if (this.dead) return;
    TextureSource.defaultOptions.scaleMode = "nearest";
    // The island grows in a worker while the graphics start.
    const making = this.worldFrom(saved);
    await this.app.init({
      // Runs everywhere, and is what the tests look at. A browser without it gets WebGPU.
      preference: preference ?? "webgl",
      antialias: false,
      roundPixels: true,
      resolution: 1,
      autoDensity: false,
      backgroundColor: 0x1a3357,
      autoStart: false,
      sharedTicker: false,
      width: 64,
      height: 64,
    });
    const world = this.dead ? null : await making;
    if (this.dead || !world) {
      this.app.destroy(true, { children: true });
      return;
    }
    this.started = true;
    useIsland.getState().set({ drawn: 2 });
    const { canvas } = this.app;
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;image-rendering:pixelated";
    canvas.dataset.island = "";
    this.host.appendChild(canvas);
    this.notes = new Notes(this.host);
    this.talk = new Talk(this.host);
    this.rescue = new Rescue(this.host, (pin, away) => {
      const s = useIsland.getState();
      if (away) s.send({ do: "look", at: pin.at });
      if (s.aiming && pin.id !== undefined && !away) return this.sendHelp(pin.id);
      s.set({ call: s.call === pin.key && !away ? null : pin.key, aiming: null, panel: null, selected: null, person: null, item: null, erasing: false });
    });
    this.cam = new Camera(canvas);
    if (this.effort > 1 && !useOptions.getState().sharp && (window.devicePixelRatio || 1) >= 2) grain.size = 2;
    this.build();
    this.show(world);
    this.resize();
    this.cam.glide(0);
    const [fx, fy] = (world.city || world.place) && !new URLSearchParams(location.search).has("at") ? heartOf(world) : this.spotOf(world);
    const focus = toScreen(fx, fy, this.terrain);
    this.cam.x = focus.x;
    this.cam.y = focus.y - 3 * LEVEL_H;
    const hand = () => this.editor!;
    this.controls = new Controls(canvas, this.cam, {
      hover: (p, touch) => hand().hover(p, touch), leave: () => hand().leave(), press: (p) => hand().press(p), drag: (p) => hand().drag(p),
      release: (p) => hand().release(p), cancel: () => hand().cancel(), tap: (p, touch) => (useIsland.getState().aiming ? this.sendTo(p) : hand().tap(p, touch)), drop: (p) => hand().drop(p),
    });
    new ResizeObserver((_e, ob) => (this.dead ? ob.disconnect() : this.resize())).observe(this.host);
    // The picture is drawn by the tick itself, so that a tick without anything new costs nothing.
    this.app.ticker.remove(this.app.render, this.app);
    this.app.ticker.add((t) => this.weigh(t.elapsedMS));
    this.app.ticker.add((t) => {
      this.passed = Math.min(0.5, this.passed + t.elapsedMS / 1000);
      if (this.tick(Math.min(0.05, t.deltaMS / 1000))) this.app.render();
    });
    this.app.ticker.start();
    this.app.stage.addChild(this.pass.mesh);
    useIsland.getState().set({ renderer: this.app.renderer.name });
    this.watchGraphics();
  }

  /** The place in the address, or the shrine. It is given in tiles of the first islands. */
  private spotOf(world: World): [number, number] {
    const { focus } = useIsland.getState();
    const [sx, sy] = shiftOf(world.size);
    return spunFrom(world, [focus[0] + sx, focus[1] + sy]);
  }

  /** The system can take the graphics away: when its memory is full, or while the game waits in the background of a phone. */
  private watchGraphics(): void {
    const lost = () => {
      if (this.dead) return;
      this.app.ticker.stop();
      // The page then starts again by itself, once the island is written down. When that does not help, the player decides.
      const { at } = readPrefs("lost");
      if (typeof at !== "number" || Date.now() - at > 60000) {
        writePrefs("lost", { at: Date.now() });
        if (typeof readPrefs("lost").at === "number") {
          window.dispatchEvent(new Event("pagehide"));
          const again = () => document.visibilityState === "visible" && setTimeout(() => location.reload(), 500);
          document.addEventListener("visibilitychange", again);
          return void again();
        }
      }
      this.app.canvas.style.visibility = "hidden";
      useIsland.getState().set({ error: "The graphics stopped, often because memory ran out. Your island is still kept. Reload the page to go on." });
    };
    this.app.canvas.addEventListener("webglcontextlost", lost);
    const { gpu } = this.app.renderer as { gpu?: { device: GPUDevice } };
    void gpu?.device.lost.then(lost);
  }

  private async worldFrom(saved: Snapshot | null): Promise<World> {
    if (saved)
      try {
        return unpack(saved);
      } catch (e) {
        console.warn(e);
        useIsland.getState().say(tr("Your last island could not be read, so this is a new one."));
      }
    return this.pool.make();
  }

  private build(): void {
    this.lut = dataTexture(this.lutData, LUT_W, LUT_H);
    const clouds = cloudTexture();
    const atlas = new AtlasBuilder();
    const marks = [diamond(FIRE[2]), diamond(FIRE[0])].map((c) => atlas.solid(c));
    const flat = GroundMarks.draw(atlas);
    const dust = Works.draw(atlas);
    const { texture, slice } = atlas.build();
    this.markFrames = marks.map(slice);
    this.ground.use(flat.map(slice));
    this.works.use(dust.map(slice));
    this.works.onDone = (id) => this.finished(id);
    this.textures.push(this.lut, clouds, texture);
    this.art.load([...Array.from({ length: 6 }, (_, variant): ArtId => ({ key: "ground.tuft", variant, facing: 0 })), { key: "fx.petal", variant: 0, facing: 0 }]);
    this.tuftFrames = Array.from({ length: 6 }, (_, variant) => this.art.get({ key: "ground.tuft", variant, facing: 0 }).frames);
    this.petalFrames = this.art.get({ key: "fx.petal", variant: 0, facing: 0 }).frames;
    for (let i = 0; i < 60; i++) {
      const node = new PixiSprite(this.petalFrames[0]);
      node.zIndex = -1;
      node.visible = false;
      this.objects.addChild(node);
      this.petals.push({ node, x: 0, y: 0, z: -1, spin: Math.random() * 4, rest: Math.random() * 6 });
    }
    this.ghost.visible = this.ghostShadow.visible = false;
    this.objects.addChild(this.ghost);
    this.root.addChild(this.grounds, this.ground.node, this.shadows, this.ghostShadow, this.grasses, this.objects, this.halos, this.coach, this.marks);
    this.low = RenderTexture.create({ width: 64, height: 64, antialias: false, scaleMode: "nearest" });
    this.pass = new FinalPass(this.low, this.lut, clouds, this.zone.texture);
  }

  /** Puts a whole island on screen in place of the last one. */
  private show(world: World, anew = true, turned?: Turned): void {
    for (const c of [...this.chunks.keys()]) this.dropChunk(c);
    for (const t of this.thumbs.values()) {
      t.node.destroy();
      t.texture.destroy(true);
    }
    this.thumbs.clear();
    this.works.clear();
    this.notes.clear();
    this.plan([]);
    this.coachSpot = null;
    this.coachAt = -1;
    this.wait.clear();
    for (const a of this.actors.values()) this.dropActor(a);
    this.world = world;
    world.age = world.city ? roadsOf(world.city) : world.time?.age;
    this.terrain = worldSize(world.size);
    useIsland.getState().set({ ready: false, pack: () => pack(this.world), chart: () => ({ world: this.world, terrain: this.terrain, view: this.cam, revision: this.version }), frames: () => this.frame });
    this.cam.frame(this.landOf(world));
    this.pool.use(world);
    this.walkers.use(world);
    this.winter = useIsland.getState().season === "winter";
    this.drawRough();
    for (const o of world.objects) this.walkers.add(o);
    this.art.load(world.objects.flatMap((o) => [o, this.wear(o), ...(this.walkers.all.has(o.id) ? [{ ...o, facing: 1 - o.facing }] : [])]));
    for (const o of world.objects) this.addActor(o);
    this.sort();
    if (anew) this.settle(turned);
    else {
      this.version++;
      this.preview(null);
      this.outline([], true);
      this.red = [];
    }
  }

  /** Hands the island to the rules of the town, or to free building. */
  private settle(turned?: Turned): void {
    const { world } = this;
    const [hand, before] = [turned ? this.editor : null, this.mayor?.town];
    if (!hand) this.editor?.destroy();
    this.mayor?.destroy();
    this.mayor = null;
    this.calendar?.destroy();
    this.calendar = null;
    this.crowd.clear();
    this.fair?.destroy();
    this.fair = null;
    this.parade.use(world);
    this.marching.clear();
    this.talk.clear();
    this.filledAt = -1;
    this.begun = [];
    this.floats.clear();
    for (const p of this.passers.keys()) this.dropPasser(p);
    for (const id of this.fires.keys()) this.dropFire(id);
    this.rescue.clear();
    this.helpers.clear();
    this.halos.visible = true;
    this.version++;
    this.preview(null);
    this.outline([], true);
    this.red = [];
    this.zone.clear();
    const { set } = useIsland.getState();
    set({ mode: world.city ? "city" : "free", realm: placeOf(world), ...(world.city ? {} : { town: null, layer: null, quote: null, promoted: null, scene: null }) });
    if (world.city) {
      const town = new Town(world, (e) => this.commit(e));
      if (hand && before) town.inherit(before);
      this.mayor = new Mayor(town, (k) => this.goTo(k), () => this.payday(town), (art) => this.snap(art), () => this.centre());
      this.editor = hand ?? new Builder(this, town, () => this.mayor?.touch());
      this.art.load([0, 1].flatMap((facing) => [...FACES, ...castOf(world, town)].flatMap(([key, count]) => Array.from({ length: count }, (_, variant): ArtId => ({ key, variant: variant % defOf(key).variants, facing })))));
      set({ town: this.mayor.view(), ...(hand ? {} : { speed: 1 as const }) });
    } else {
      this.editor = hand ?? new Editor(this);
      this.calendar = new Calendar(world);
      if (!hand) set({ speed: 1 });
    }
    this.fair = new Fair(world, this.mayor?.town ?? null, this.parade, (text, o) => {
      const a = this.actors.get(o.id);
      if (a && this.inView(a) && this.cam.scale > 0.8) this.notes.add(text, "gain", a.x, a.y - a.lift - 14);
    });
    this.spectacle.open(this.mayor?.town ?? null);
    if (hand && turned) hand.spun(turned, this.mayor?.town ?? null);
    else this.editor.reset();
  }

  /** Box around all land, in world pixels. */
  private landOf(world: World): { x0: number; y0: number; x1: number; y1: number } {
    const n = world.size;
    const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    world.mat.forEach((m, k) => {
      if (m === Mat.Water) return;
      const p = toScreen(k % n, Math.floor(k / n), this.terrain);
      const y = p.y - world.level[k] * LEVEL_H;
      r.x0 = Math.min(r.x0, p.x - 16);
      r.x1 = Math.max(r.x1, p.x + 16);
      // Trees and roofs rise above the ground.
      r.y0 = Math.min(r.y0, y - 40);
      r.y1 = Math.max(r.y1, p.y + 16);
    });
    if (r.x0 > r.x1) return { x0: 0, y0: 0, x1: this.terrain.w, y1: this.terrain.h };
    return r;
  }

  /** Seconds since the last picture. The calendar goes by them, so that a day takes as long on a slow computer. */
  private passed = 0;
  visit(x: number, y: number, tiles: number): void {
    const s = useIsland.getState();
    // Two tiles fill the width of one, and the bars above and below need their part of the height.
    const fits = Math.min((innerWidth * 0.94) / (tiles * 16), (innerHeight * 0.6) / (tiles * 8));
    if (fits < s.zoom) s.set({ zoom: Math.max(s.widest, fits) });
    this.goTo(Math.min(this.world.size - 1, y) * this.world.size + Math.min(this.world.size - 1, x));
  }

  private goTo(k: number): void {
    const n = this.world.size;
    const p = toScreen((k % n) + 0.5, Math.floor(k / n) + 0.5, this.terrain);
    // An open menu covers the ground, so the tile goes to the middle of what is left.
    const over = [...document.querySelectorAll("[data-menu], [data-zone]")].find((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))?.getBoundingClientRect();
    const menu = over && over.left < innerWidth / 2 ? over.top : undefined;
    const news = document.querySelector("[data-news]")?.getBoundingClientRect().bottom ?? 0;
    this.cam.slack = menu ? innerHeight - menu : 0;
    const off = menu ? (innerHeight - menu - news) / 2 : 0;
    this.glide = { x: p.x, y: p.y - this.world.level[k] * LEVEL_H + (off * ratio()) / this.cam.scaleOf(useIsland.getState().zoom) };
  }

  private drawRough(): void {
    const [w, h] = [Math.ceil(this.terrain.w / ROUGH), Math.ceil(this.terrain.h / ROUGH)];
    const data = new Uint8Array(w * h * 4);
    const n = this.world.size;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const t = pickTile(this.world, (x + 0.5) * ROUGH, (y + 0.5) * ROUGH, this.terrain);
        const m = t.x < 0 || t.y < 0 || t.x >= n || t.y >= n ? Mat.Water : seenAs(this.world.mat[Math.floor(t.y) * n + Math.floor(t.x)], this.world.age);
        data.set([ROUGH_SLOT[m as Mat] ?? R.grass[2], 0, 0, 255], (y * w + x) * 4);
      }
    if (this.rough) {
      this.rough.destroy();
      this.rough = null;
    }
    const texture = dataTexture(data, w, h);
    this.textures.push(texture);
    this.rough = new PixiSprite(texture);
    this.rough.scale.set(ROUGH);
    this.grounds.addChildAt(this.rough, 0);
  }

  // Objects

  /** Art that an object has in the age of its town. */
  private lookFor(o: Omit<Placed, "id">): ArtId {
    const { city } = this.world;
    if (o.key.startsWith("rail.")) return { key: o.key, variant: trackLook(this.world, this.tracks, this.tubes, o), facing: o.facing };
    const later: { key: SpriteKey; variant: number; grade?: number } | null = city ? lookOf(city, o as Placed) : lookNow(this.world, o);
    const grade = city ? city.grades.get((o as Placed).id) : later?.grade;
    return { ...(later ?? { key: o.key, variant: o.variant }), facing: o.facing, ...(grade ? { grade } : {}) };
  }

  /** Other worlds have one look all year. */
  private elsewhere(): Beyond | null {
    const place = placeOf(this.world);
    return place === "moon" || place === "sky" || place === "deep" ? place : null;
  }

  /** Buildings take on the looks of a new age one after another, and all roads at once. */
  private follow(age: number, anew: boolean): void {
    if ((this.world.age ?? 0) !== age) {
      this.world.age = age;
      this.pool.repave(age);
      for (const t of this.thumbs.values()) t.old = true;
    }
    if (!age && !anew) return;
    for (const a of this.list) if (!a.red && this.outdated(a)) this.wait.add(a);
    this.scaffolds = 6;
    this.refit();
  }

  /** Buildings that get the look of a new age as soon as there is time. */
  private wait = new Set<Actor>();
  private scaffolds = 0;

  private outdated(a: Actor): ArtId | null {
    const to = this.lookFor(a.o);
    return to.key === a.look.key && to.variant === a.look.variant && to.grade === a.look.grade ? null : to;
  }

  /** Changes what waits, a few at a time: a new picture has to be painted for most of them. */
  private refit(): void {
    if (!this.wait.size) return;
    const until = performance.now() + REFIT;
    const gone = new Set<Actor>();
    let whole = false;
    for (const a of this.wait) {
      if (performance.now() > until) break;
      this.wait.delete(a);
      const to = !a.red && this.actors.get(a.o.id) === a && this.outdated(a);
      if (!to) continue;
      if (a.walker) {
        this.disguise(a, to);
        continue;
      }
      gone.add(a);
      this.dropActor(a);
      this.addActor(a.o);
      const b = this.actors.get(a.o.id)!;
      const { reach } = b.art;
      b.index = this.sorted.add({ over: isOver(b.o.key), box: b.stand.box, rect: { x: b.x + reach.x, y: b.y + reach.y - b.lift, w: reach.w, h: reach.h } });
      if (b.index < 0) whole = true;
      else b.node.zIndex = this.sorted.rank[b.index];
      this.list.push(b);
      // A few at a time stand in scaffolding, the others are done overnight.
      if (this.scaffolds > 0 && !a.o.key.startsWith("rail.") && this.inView(b) && !useIsland.getState().still) {
        this.scaffolds--;
        this.works.begin(b);
      }
    }
    if (!gone.size) return;
    this.list = this.list.filter((a) => !gone.has(a));
    if (whole) this.sort();
  }

  /** Art that an object shows in this season. */
  private wear(o: Omit<Placed, "id">, winter = this.winter): ArtId {
    const key = winter && BARE.includes(o.key) ? "tree.sakura.bare" : o.key;
    // Bins, dumps and graveyards show how full they are.
    if (this.mayor && FILLED.includes(key)) return { ...this.lookFor(o), key, variant: fillOf(this.mayor.town, key, (o as Placed).id ?? -1) };
    return key === o.key ? this.lookFor(o) : { key, variant: o.variant, facing: o.facing };
  }

  private addActor(o: Placed): void {
    const look = this.lookFor(o);
    const art = this.art.get(look);
    const node = new PixiSprite(art.frames[0]);
    const shadow = art.shadow && new PixiSprite(art.shadow);
    const glows = art.glows.map((g) => new PixiSprite(g));
    const a: Actor = { o, look, index: -1, art, worn: art, node, shadow, glows, stand: standing(this.world, o), lift: 0, winter: this.winter, turnAt: 0, walker: this.walkers.all.get(o.id), away: false, x: 0, y: 0, red: false, gone: false };
    this.actors.set(o.id, a);
    this.dress(a);
  }

  /** Whoever walks about changes clothes on the way. */
  private disguise(a: Actor, look: ArtId): void {
    a.look = look;
    a.art = this.art.get(look);
    for (const g of a.glows) g.destroy();
    a.glows = a.art.glows.map((g) => new PixiSprite(g));
    if (a.glows.length && a.node.parent) this.halos.addChild(...a.glows);
    if (!a.shadow && a.art.shadow) {
      a.shadow = new PixiSprite(a.art.shadow);
      if (a.node.parent) this.shadows.addChild(a.shadow);
    }
    if (!a.away) this.dress(a);
  }

  private dropActor(a: Actor): void {
    this.actors.delete(a.o.id);
    this.walkers.remove(a.o.id);
    if (a.index >= 0) this.sorted.remove(a.index);
    a.node.destroy();
    a.shadow?.destroy();
    for (const g of a.glows) g.destroy();
  }

  /** Sets textures and position for the season and the ground an object stands on. */
  private dress(a: Actor): void {
    const id = this.wear(a.o, a.winter);
    a.worn = this.art.get({ ...id, red: a.red, faint: !a.red && a.faint });
    a.gone = a.winter && a.o.key === "nature.flowers" && !a.o.mine;
    a.stand = standing(this.world, a.o);
    const { lift, at } = a.stand;
    a.lift = lift;
    const p = toScreen(...at, this.terrain);
    [a.x, a.y] = [p.x, p.y];
    const { sprite } = a.worn;
    a.node.texture = a.worn.frames[0];
    a.node.position.set(p.x - sprite.frames[0].ox, p.y - sprite.frames[0].oy - lift);
    if (a.shadow && sprite.shadow && a.worn.shadow) {
      a.shadow.texture = a.worn.shadow;
      a.shadow.position.set(p.x - sprite.shadow.ox, p.y - sprite.shadow.oy - lift);
    }
    (a.art.sprite.glows ?? []).forEach((g, i) => a.glows[i].position.set(p.x + g.x - g.r, p.y + g.y - g.r - lift));
  }

  /** Moves people and animals. Whoever is picked stands still. */
  private stroll(dt: number, s: IslandState): void {
    const { walkers } = this;
    const picked = s.selected?.id ?? null;
    if (walkers.held !== picked) {
      walkers.held = picked;
      const w = picked === null ? undefined : walkers.all.get(picked);
      if (w) walkers.halt(w);
    }
    if (dt) walkers.step(dt);
    if (this.moversOf !== this.list || this.moversAt !== this.list.length) {
      [this.moversOf, this.moversAt] = [this.list, this.list.length];
      this.movers = this.list.filter((a) => a.walker);
    }
    const { left, top, w: wide, h: high } = this.cam;
    const beat = this.frame % BEAT === 0;
    for (const a of this.movers) {
      const w = a.walker!;
      if (!w.away) continue;
      const first = !a.away;
      if (beat && a.z !== undefined && a.node.zIndex !== a.z) a.node.zIndex = a.z;
      if (!first && w.to === null && (this.frame + a.o.id) % 8) continue;
      const [tx, ty] = walkers.at(w);
      const p = toScreen(tx, ty, this.terrain);
      const { lift } = a.stand;
      [a.x, a.y] = [p.x, p.y];
      // Whoever is out of sight only has to be in the right place when they come back.
      const turn = first || (this.frame + a.o.id) % BEAT === 0;
      const seen = p.x > left - 60 && p.x < left + wide + 60 && p.y - lift > top - 40 && p.y - lift < top + high + 90;
      if (!seen && !first) {
        if (turn) a.stand = { ...a.stand, box: { x0: tx - 0.3, y0: ty - 0.3, x1: tx + 0.3, y1: ty + 0.3 } };
        continue;
      }
      if (!a.garb || a.garb.art !== a.worn || a.garb.facing !== w.facing || a.garb.red !== a.red || a.garb.look !== a.look) {
        const art = this.art.get({ ...a.look, facing: w.facing, red: a.red });
        if (art !== a.worn) a.node.texture = art.frames[0];
        a.worn = art;
        a.garb = { art, facing: w.facing, red: a.red, look: a.look };
      }
      const { sprite, reach, shadow } = a.worn;
      a.node.position.set(p.x - sprite.frames[0].ox, p.y - sprite.frames[0].oy - lift);
      if (a.shadow && sprite.shadow && shadow) {
        if (a.shadow.texture !== shadow) a.shadow.texture = shadow;
        a.shadow.position.set(p.x - sprite.shadow.ox, p.y - sprite.shadow.oy - lift);
      }
      if (sprite.glows) for (const [i, g] of sprite.glows.entries()) a.glows[i]?.position.set(p.x + g.x - g.r, p.y + g.y - g.r - lift);
      if (!turn) continue;
      // Finding the place in the order is the dear part, so they take turns. Among themselves the one further down stands in front.
      const box = { x0: tx - 0.3, y0: ty - 0.3, x1: tx + 0.3, y1: ty + 0.3 };
      a.stand = { ...a.stand, box };
      if (first) {
        a.away = true;
        this.sorted.remove(a.index);
        // Once many have left their first place, the order is made anew without them.
        if (++this.strays > 40) this.sortAt ||= performance.now() + 400;
      }
      a.z = this.sorted.fit({ box, rect: { x: p.x + reach.x, y: p.y + reach.y - lift, w: reach.w, h: reach.h } }) + (tx + ty) * 0.0002;
      if (first) a.node.zIndex = a.z;
    }
  }

  private movers: Actor[] = [];
  private moversOf: Actor[] | null = null;
  private moversAt = 0;

  /**
   * What stands in the view or close to it, and everybody who walks. A large town has thousands of things and shows a few hundred,
   * so the rest is only looked through when the view has moved on or the island has changed.
   */
  private nearby(): Actor[] {
    const { left, top, w, h } = this.cam;
    const v = this.view;
    if (v.list === this.list && v.count === this.list.length && v.version === this.version && this.frame - v.frame < 30 && left >= v.x0 && top >= v.y0 && left + w <= v.x1 && top + h <= v.y1) return v.near;
    const [mx, my] = [Math.min(400, w * 0.25), Math.min(400, h * 0.25)];
    const near: Actor[] = [];
    const [x0, y0, x1, y1] = [left - mx, top - my, left + w + mx, top + h + my];
    for (const a of this.list) {
      const e = a.worn.extent;
      const [x, y] = [a.x + e.x, a.y + e.y - a.stand.lift];
      if (a.walker || (x < x1 && x + e.w > x0 && y < y1 && y + e.h > y0) || this.works.busy(a.o.id)) {
        near.push(a);
        if (a.node.parent) continue;
        this.objects.addChild(a.node);
        if (a.shadow) this.shadows.addChild(a.shadow);
        if (a.glows.length) this.halos.addChild(...a.glows);
      } else if (a.node.parent) {
        // Pixi goes through everything it holds, so what is far away is not even in its list.
        a.node.visible = false;
        a.node.removeFromParent();
        a.shadow?.removeFromParent();
        for (const g of a.glows) g.removeFromParent();
      }
    }
    this.view = { near, list: this.list, count: this.list.length, version: this.version, frame: this.frame, x0, y0, x1, y1 };
    return near;
  }
  private view: { near: Actor[]; list: Actor[] | null; count: number; version: number; frame: number; x0: number; y0: number; x1: number; y1: number } = { near: [], list: null, count: 0, version: -1, frame: 0, x0: 0, y0: 0, x1: 0, y1: 0 };

  private sort(): void {
    this.sortAt = 0;
    // A thing without a picture is left out, so that one of them can never stop the whole game.
    this.list = this.world.objects.flatMap((o) => this.actors.get(o.id) ?? []);
    this.sorted = new DepthOrder(
      this.list.map((a) => {
        const { reach } = a.art;
        return { over: isOver(a.o.key), box: a.stand.box, rect: { x: a.x + reach.x, y: a.y + reach.y - a.stand.lift, w: reach.w, h: reach.h }, loose: a.away };
      }),
    );
    this.list.forEach((a, i) => {
      a.index = i;
      if (!a.away) a.node.zIndex = this.sorted.rank[i];
    });
    this.strays = 0;
    for (const c of this.chunks.values()) for (const k of c.covers) k.node.zIndex = this.rankOf(k.id) + 0.25;
  }

  private rankOf(id: number): number {
    const a = this.actors.get(id);
    return a ? this.sorted.rank[a.index] : -1;
  }

  /** Makes a change to the island: data, workers and picture. A town that changes by itself does so in silence. */
  commit(e: Edit): void {
    // So much new ground is quicker to draw again as a whole than piece by piece.
    if (e.tiles.length > WHOLE) {
      applyEdit(this.world, e);
      this.show(this.world, false);
      const s = useIsland.getState();
      return s.set({ revision: s.revision + 1, cue: { kind: "ground", at: performance.now() } });
    }
    this.version++;
    const seen = useIsland.getState().ready && !frozen(useIsland.getState());
    const lifted = new Set(e.tiles.filter(([, , l0, , l1]) => l0 !== l1).map(([k]) => k));
    for (const o of e.remove) {
      const a = this.actors.get(o.id);
      if (!a) continue;
      if (seen && this.inView(a)) this.works.end(a, a.node.zIndex);
      this.dropActor(a);
    }
    // What is new on a free island begins its own life today.
    if (this.world.time) for (const o of e.add) if (o.mine && !o.key.startsWith("tree.")) o.born ??= this.world.time.aged;
    applyEdit(this.world, e);
    this.walkers.changed(lifted);
    const moved: Placed[] = [];
    if (lifted.size)
      for (const a of this.actors.values()) {
        if (!tilesUnder(this.world, a.o).some((k) => lifted.has(k))) continue;
        moved.push(a.o);
        if (a.walker) this.walkers.halt(a.walker);
        this.dress(a);
      }
    if (e.remove.length) this.list = this.list.filter((a) => this.actors.has(a.o.id));
    let whole = false;
    for (const o of e.add) {
      this.walkers.add(o);
      this.addActor(o);
      const a = this.actors.get(o.id)!;
      const { reach } = a.art;
      a.index = this.sorted.add({ over: isOver(a.o.key), box: a.stand.box, rect: { x: a.x + reach.x, y: a.y + reach.y - a.lift, w: reach.w, h: reach.h } });
      if (a.index < 0) whole = true;
      else {
        a.node.zIndex = this.sorted.rank[a.index];
        this.list.push(a);
      }
      if (seen && !isOver(o.key)) {
        this.works.begin(a);
        this.begun.push(o);
      }
    }
    if (whole) this.sort();
    else if (moved.length) this.sortAt = performance.now() + 150;
    const rects = dirtyRects(this.world, e, moved, this.terrain, (o) => this.art.get(this.lookFor(o)).reach);
    this.pool.edit(e, rects);
    // Ground that is only kept small has to be drawn again.
    for (const r of rects)
      for (let cy = Math.floor(r.y / CHUNK); cy * CHUNK < r.y + r.h; cy++)
        for (let cx = Math.floor(r.x / CHUNK); cx * CHUNK < r.x + r.w; cx++) {
          const t = this.thumbs.get(chunkKey(cx, cy));
          if (t && !this.chunks.has(chunkKey(cx, cy))) t.old = true;
        }
    if (!this.hasHand) return;
    const s = useIsland.getState();
    s.set({ revision: s.revision + 1, cue: { kind: e.add.length ? "place" : e.remove.length ? "erase" : "ground", at: performance.now() } });
  }

  private inView(a: Actor): boolean {
    const { left, top, w, h } = this.cam;
    return a.x > left - 100 && a.x < left + w + 100 && a.y > top - 60 && a.y < top + h + 200;
  }

  /** A building is ready. In a young town its name says what has come. */
  private finished(id: number): void {
    const a = this.actors.get(id);
    const lot = this.mayor?.town.city.lots.get(id);
    if (!a || !lot || this.mayor!.town.city.lots.size > 40 || !this.inView(a)) return;
    this.notes.add(tr(this.mayor!.town.tiers[lot.zone][lot.tier - 1].name), "good", a.x, a.y - a.lift - a.worn.sprite.frames[0].oy + 8);
  }

  /** A sum of money over a tile. */
  float(sum: number, k: number): void {
    const n = this.world.size;
    const p = toScreen((k % n) + 0.5, Math.floor(k / n) + 0.5, this.terrain);
    this.notes.add(`${sum > 0 ? "+" : "-"}${number(Math.abs(sum))}`, sum > 0 ? "gain" : "cost", p.x, p.y - this.world.level[k] * LEVEL_H - 14);
  }

  /** Dust of a star that was picked up at a place. */
  sparkle(dust: number, p: { x: number; y: number }): void {
    this.notes.add(tr("+{n} star dust", { n: dust }), "gain", p.x, p.y - 14);
    useIsland.getState().set({ cue: { kind: "good", at: performance.now() } });
  }

  /** Shows a zone with the buildings that it would get. */
  plan(spots: Spot[], look: "thin" | "solid" | "red" = "thin"): void {
    const name = look + spots.map((s) => [s.key, s.facing, s.x, s.y].join()).join(";");
    if (name === this.planned) return;
    this.planned = name;
    while (this.plans.length < spots.length) this.plans.push(this.objects.addChild(new PixiSprite(Texture.EMPTY)));
    this.plans.forEach((node, i) => {
      const s = spots[i];
      node.visible = !!s;
      if (!s) return;
      const art = this.art.get({ key: s.key, variant: s.variant, facing: s.facing, ...(look === "solid" ? {} : { [look]: true }) });
      const { at, box, lift } = standing(this.world, s);
      const p = toScreen(...at, this.terrain);
      const { sprite, reach } = art;
      node.texture = art.frames[0];
      node.position.set(p.x - sprite.frames[0].ox, p.y - sprite.frames[0].oy - lift);
      node.zIndex = this.sorted.fit({ box, rect: { x: p.x + reach.x, y: p.y + reach.y - lift, w: reach.w, h: reach.h } }) + (box.x0 + box.y0) * 0.0002;
    });
  }

  /** The guide shows on the ground what to do: the tiles glow, and a hand makes the move. */
  private teach(town: Town, s: IslandState): void {
    // First the guide, and later whatever Kon teaches.
    const guide = GUIDE[town.city.guide];
    const lesson = guide ? null : (s.town?.lesson ?? null);
    const step = guide?.room ? { id: guide.id, item: guide.item } : lesson?.item ? { id: `${lesson.id}.${lesson.at}.${lesson.have}.${town.city.place}`, item: lesson.item } : null;
    if (!step || s.welcome || (s.panel && s.panel !== "inventory")) {
      this.coach.visible = false;
      this.notes.point(null);
      return;
    }
    // Finding a place in a whole town takes a while, so a lesson keeps the one it has until it is taken.
    const stays = !!lesson && this.coachStep === step.id && (!this.coachSpot || !town.full[this.coachSpot.from]);
    if (!stays && (this.coachAt !== this.version || this.coachStep !== step.id)) {
      if (this.coachStep === step.id && this.frame % 20) return;
      this.coachStep = step.id;
      this.coachAt = this.version;
      const was = this.coachSpot;
      const look = this.cam;
      const eye = lesson ? pickTile(this.world, look.x, look.y, this.terrain) : null;
      const spot = eye ? town.lessonSpot(step.item!, Math.min(this.world.size - 8, Math.max(8, Math.floor(eye.y))) * this.world.size + Math.min(this.world.size - 8, Math.max(8, Math.floor(eye.x)))) : town.guideSpot();
      this.coachSpot = spot;
      if (!spot) {
        this.coach.visible = false;
        this.notes.point(null);
        return;
      }
      const n = this.world.size;
      const [x0, x1] = [Math.min(spot.from % n, spot.to % n), Math.max(spot.from % n, spot.to % n)];
      const [y0, y1] = [Math.min(Math.floor(spot.from / n), Math.floor(spot.to / n)), Math.max(Math.floor(spot.from / n), Math.floor(spot.to / n))];
      const tiles: number[] = [...((spot as { tiles?: number[] }).tiles ?? [])];
      if (!tiles.length) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push(y * n + x);
      this.lay(this.coach, tiles, 0);
      this.coachMid = Math.round((y0 + y1) / 2) * n + Math.round((x0 + x1) / 2);
      if (was?.from !== spot.from || was.to !== spot.to) this.goTo(this.coachMid);
    }
    const move = this.coachSpot;
    if (!move) return;
    // The player may have looked elsewhere before the tool was in hand.
    const held = s.item === step.item;
    // The menu needs a moment to make way, and the tile goes to the middle of what is then left.
    this.coachHeld = held ? this.coachHeld + 1 : 0;
    if (this.coachHeld === 4) this.goTo(this.coachMid);
    this.coach.visible = !s.still && Math.floor(this.clock * 3) % 3 === 0 ? false : true;
    const { from, to } = move;
    // One move takes two seconds, with a rest before the next.
    const t = s.still ? 1 : Math.min(1, ((this.clock * 0.42) % 1) * 1.5);
    const n = this.world.size;
    const mix = (a: number, b: number) => a + (b - a) * (t * t * (3 - 2 * t)) + 0.5;
    const p = toScreen(mix(from % n, to % n), mix(Math.floor(from / n), Math.floor(to / n)), this.terrain);
    this.notes.point(s.item === step.item && !s.draft && !this.controls?.busy ? { x: p.x, y: p.y - this.world.level[from] * LEVEL_H } : null);
  }

  /** The change comes from the player and not from the calendar. */
  private hasHand = true;

  reach(r: Reach | null): void {
    if (!this.zone.show(r, this.world, this.version)) return;
    this.pass.setReach(this.zone.texture);
    this.zone.handed();
  }

  private dropPasser(p: Passer): void {
    const a = this.passers.get(p)!;
    a.node.destroy();
    a.shadow.destroy();
    a.glow?.destroy();
    this.passers.delete(p);
    if (p === this.friend) this.part();
  }

  private dropFire(id: number): void {
    const f = this.fires.get(id)!;
    for (const q of f.nodes) q.destroy();
    f.glow.destroy();
    this.fires.delete(id);
  }

  /** Day on which bins and graveyards were last looked at. */
  private filledAt = -1;
  private chatAt = 0;

  /** Somewhere to put a bubble: over the head of whoever walks there. */
  private headOf(node: PixiSprite, gone: () => boolean): Head {
    return () => (gone() || !node.visible ? null : { x: node.x + node.width / 2, y: node.y + 1 });
  }

  /** Lets somebody in view say or show what they feel. */
  private speak(who: Passer | Actor, aloud: boolean): void {
    const { talk, mayor } = this;
    if ("gait" in who) {
      const a = this.passers.get(who);
      if (!a) return;
      const head = this.headOf(a.node, () => this.passers.get(who) !== a);
      if (!mayor || this.marching.has(who)) {
        const wild = who.gait === "foe";
        const { sign, lines } = any(IDLE[this.world.place === "deep" ? "deep" : this.world.place ? "magic" : "people"]);
        const fest = this.fair?.revel();
        const line = fest && Math.random() < 0.6 ? any(CHEERS) : lines.length ? any(lines) : undefined;
        return talk.say(who, head, wild ? 16 : fest ? 14 : sign, wild ? -1 : 1, aloud && !wild && who.gait !== "caravan" ? line : undefined);
      }
      const { town } = mayor;
      if (who.gait === "errand" || who.gait === "pet" || who.gait === "haunt" || who.gait === "mob") {
        const [sign, text] = who.gait === "mob" ? [16, any(SLOGANS[town.city.unrest.stage >= 3 ? causesOf(town)[0]?.id ?? "gloom" : "gloom"])] : who.gait === "pet" ? [13, undefined] : who.gait === "haunt" ? [16, undefined] : (ON_DUTY[who.key] ?? [14, undefined]);
        return talk.say(who, head, sign, sign === 15 ? -1 : 1, aloud ? text : undefined);
      }
      if (who.key === "people.hooded") return talk.say(who, head, 16, -1, aloud ? any(JOBS.rite.cries) : undefined);
      // Those who are ill show it, and what the whole town talks about is heard in every street.
      const said = rumour(town);
      if (said) return talk.say(who, head, said.sign, said.sign === 14 ? 1 : -1, aloud ? said.text : undefined, aloud ? any(namesOf(realmOf(town.city.place))) : undefined);
      const k = who.path[who.i];
      const home = town.nearestLot(k);
      if (!home) return;
      const id = feel(town, home);
      // Not only what hurts: everybody has a wish of their own as well.
      const wish = aloud && !["raise", "hurt", "storm", "ill"].includes(id) && Math.random() < 0.4 ? wishOf(any(this.mayor!.lacks())?.id) : undefined;
      if (wish) return talk.say(who, head, 23, -1, wish.text, any(namesOf(realmOf(town.city.place))), { n: wish.want ?? 1 });
      const v = VOICES[id];
      const names = who.key === "people.elf" || who.key === "people.dwarf" || who.key === "people.mage" || who.key === "people.beast" ? MAGIC_NAMES : NAMES;
      return talk.say(who, head, v.sign, v.mood, aloud ? any(v.lines) : undefined, aloud ? names[(home.id + who.variant) % names.length] : undefined);
    }
    const { o } = who;
    const from = itemOf(o.key)?.realm;
    const kind = o.key.startsWith("animal.") ? "animal" : from === "Abyss" ? "deep" : from === "Magic" || from === "Cloud" ? "magic" : "people";
    const { sign, lines } = any(IDLE[kind]);
    talk.say(who, this.headOf(who.node, () => this.actors.get(o.id) !== who), sign, sign === 15 ? -1 : 1, aloud && lines.length ? any(lines) : undefined);
  }

  /** Now and then somebody in view opens their mouth. */
  private chatter(dt: number, s: IslandState): void {
    const { talk } = this;
    const size = { w: this.host.clientWidth, h: this.host.clientHeight };
    const { voices } = useOptions.getState();
    const busy = s.curtain || s.welcome || s.scene || !voices || this.each > 1;
    if (busy) talk.clear();
    else if (!frozen(s) && (this.chatAt -= dt) < 0) {
      this.chatAt = 0.5 + Math.random() * 0.9;
      const small = size.w < 760;
      const close = s.zoom >= 1.5;
      const inside = (n: PixiSprite) => n.visible && n.x > this.cam.left + 12 && n.x < this.cam.left + this.cam.w - 24 && n.y > this.cam.top + this.cam.h * 0.2 && n.y < this.cam.top + this.cam.h * 0.85;
      const crowd: (Passer | Actor)[] = [];
      for (const [p, a] of this.passers) if (inside(a.node) && p.site === undefined && !QUIET.has(p.gait) && !talk.busy(p)) crowd.push(p);
      for (const a of this.list) if (/^(people|animal)\./.test(a.o.key) && inside(a.node) && !talk.busy(a)) crowd.push(a);
      if (crowd.length) {
        const aloud = close && talk.words < (small ? 1 : 3) && Math.random() < 0.6;
        const who = any(crowd);
        const node = "gait" in who ? this.passers.get(who)!.node : who.node;
        const free = !talk.crowded(node, this.cam.scale / ratio());
        if (free && (aloud || talk.signs < (small ? 4 : 7))) this.speak(who, aloud);
      }
    }
    talk.place(this.cam, dt, size);
  }

  chat(p: Point): boolean {
    useIsland.getState().set({ person: null });
    this.part();
    let best: Passer | null = null;
    let top = -1;
    for (const [w, a] of this.passers) {
      const f = this.art.get({ key: w.key, variant: w.variant, facing: w.facing }).sprite.frames[0];
      if (!a.node.visible || a.node.zIndex < top) continue;
      const [x, y] = [p.x - a.node.x - f.ox, p.y - a.node.y - f.oy];
      // Fish never keep still, so the water around them counts too.
      if (w.gait === "shoal" && x > -f.ox && y > -f.oy && x < f.w - f.ox && y < f.h - f.oy) {
        [best, top] = [w, a.node.zIndex];
        continue;
      }
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]].some(([dx, dy]) => f.get(Math.floor(x) + dx, Math.floor(y) + dy))) [best, top] = [w, a.node.zIndex];
    }
    const o = this.objectAt(p);
    if (best?.gait === "gift") {
      useIsland.getState().send({ do: "pluck", at: (best as Extra).gift! });
      return true;
    }
    if (best?.gait === "shoal") {
      useIsland.getState().send({ do: "net", at: (best as Extra).net! });
      return true;
    }
    if (best?.gait === "foe") {
      useIsland.getState().set({ panel: "hunt", selected: null });
      return true;
    }
    if (best?.gait === "stall") {
      useIsland.getState().set({ panel: "joy", selected: null });
      return true;
    }
    const mine = (best as Extra | null)?.owner;
    if (mine !== undefined && this.actors.has(mine)) {
      const own = this.actors.get(mine)!.o;
      useIsland.getState().set({ selected: { id: own.id, label: defOf(own.key).label }, panel: null });
      return true;
    }
    if (best && best.gait !== "sail" && !(o && this.actors.get(o.id)!.node.zIndex > top)) {
      this.meet(best);
      return true;
    }
    if (o && /^(people|animal)\./.test(o.key)) {
      const a = this.actors.get(o.id)!;
      if (o.key.startsWith("animal.") || this.mayor) this.speak(a, true);
      else {
        const person = strangerOf(worldRealm(this.world), a.look.key, a.look.variant, o.id * 7);
        useIsland.getState().set({ person, walks: false, panel: null, selected: null });
        this.talk.say(a, this.headOf(a.node, () => this.actors.get(o.id) !== a), person.sign, person.feels, person.line, person.name);
      }
    }
    return false;
  }

  /** Somebody of the streets tells who they are. */
  private meet(p: Passer): void {
    const s = useIsland.getState();
    const a = this.passers.get(p)!;
    p.soul ??= Math.floor(Math.random() * 1e6);
    const { spot } = p as Extra;
    const k = spot ? Math.floor(spot[1]) * this.world.size + Math.floor(spot[0]) : p.path[p.i];
    if (p.key.startsWith("people.aid") || p.key.startsWith("fx.")) return this.talk.say(p, this.headOf(a.node, () => this.passers.get(p) !== a), 21, 1, "Make way! Every second counts!");
    const animal = p.gait === "pet" || p.gait === "haunt" || p.key.startsWith("animal.");
    if (animal) return this.speak(p, true);
    let person: Person;
    if (this.mayor) {
      const full = residentOf(this.mayor.town, p.key, p.variant, k, p.soul, p.home, p.gait === "errand");
      p.home = full.homeId;
      person = full;
    } else person = strangerOf(worldRealm(this.world), p.key, p.variant, p.soul, this.fair?.revel() ? CHEERS[p.soul % CHEERS.length] : undefined);
    this.friend = p;
    s.set({ person, walks: p.gait === "walk" || p.gait === "errand" || p.gait === "caravan", panel: null, selected: null });
    this.talk.say(p, this.headOf(a.node, () => this.passers.get(p) !== a), person.sign, person.feels, person.line, person.name);
  }

  /** Whoever is on the card, and lets the camera walk along with them. */
  private friend: Passer | null = null;
  private part(): void {
    if (this.friend) this.friend.kept = false;
    this.friend = null;
    if (useIsland.getState().follow) useIsland.getState().set({ follow: false });
  }
  private follows(s: IslandState): void {
    // Who opens a panel is done with this person, unless they walk along.
    if (s.person && s.panel && !s.follow) s.set({ person: null });
    const p = this.friend;
    if (!p) return;
    if (!s.person) return this.part();
    p.kept = s.follow;
    const a = s.follow ? this.passers.get(p) : undefined;
    if (!a) return;
    if (this.cam.grabbed || this.controls!.arrows.x || this.controls!.arrows.y) return s.set({ follow: false });
    this.glide = { x: a.node.x + 8, y: a.node.y + 8 };
  }

  /** The town: its calendar, zones on the ground, people on the roads and flames. */
  private live(dt: number, s: IslandState): void {
    this.refit();
    const { mayor } = this;
    if (!mayor) {
      // Zones of the town before must not stay on the ground.
      this.ground.update(this.world, null, this.version, false, null, this.terrain);
      const { calendar } = this;
      if (!calendar) return;
      if (s.ready && !s.curtain) calendar.tick(this.passed);
      if (calendar.stale) {
        calendar.stale = false;
        this.follow(this.world.time!.age, true);
      }
      if (s.ready && !s.curtain) this.fair?.tick();
      if (this.roofsAt !== this.version) this.cover();
      this.march(frozen(s) ? 0 : dt * STRIDE[s.speed], s);
      return;
    }
    const { town } = mayor;
    const before = this.version;
    this.hasHand = false;
    if (s.ready && !s.curtain) mayor.tick(this.passed);
    this.hasHand = true;
    if (this.version !== before) (this.editor as Builder).grown();
    const now = useIsland.getState();
    // A map lies over the roofs, or a dense town would hide it.
    const map = now.layer !== null || now.panel === "layers";
    if (map !== this.mapped) {
      this.mapped = map;
      this.root.removeChild(this.ground.node);
      this.root.addChildAt(this.ground.node, map ? this.root.getChildIndex(this.marks) : this.root.getChildIndex(this.shadows));
    }
    this.ground.update(this.world, town, this.version, map || s.item?.startsWith("zone.") === true || useOptions.getState().zones, now.layer, this.terrain);
    if (this.roofsAt !== this.version) this.cover();
    this.walk(frozen(s) ? 0 : dt * STRIDE[s.speed], town, s);
    if (s.ready && !s.curtain) this.fair?.tick();
    this.march(frozen(s) ? 0 : dt * STRIDE[s.speed], s);
    this.teach(town, s);
    this.recall(town, s);
    this.burn(town);
    this.aid(town, dt, s);
    this.halos.visible = !town.dark;
    const calm = frozen(s) || map || this.each > 1;
    this.spectacle.update(frozen(s) ? 0 : dt, this.time, town, this.terrain, this.cam, (id) => this.actors.get(id), calm);
    this.hover(town, frozen(s));
    if (town.city.day !== this.filledAt || town.restyled) {
      this.filledAt = town.city.day;
      this.follow(roadsOf(town.city), town.restyled);
      town.restyled = false;
      for (const a of this.list) if (FILLED.includes(a.o.key) && a.worn !== this.art.get(this.wear(a.o))) this.dress(a);
    }
  }

  /** Lifts whatever is light around a mana leak, and puts it down again afterwards. */
  private hover(town: Town, still: boolean): void {
    const leak = town.city.events.find((e) => e.kind === "leak" && !e.handled);
    if (!leak && !this.floats.size) return;
    if (!leak || still) {
      for (const id of this.floats) if (this.actors.has(id)) this.dress(this.actors.get(id)!);
      return this.floats.clear();
    }
    const n = this.world.size;
    const [x, y] = [leak.at! % n, Math.floor(leak.at! / n)];
    if (this.frame % 60 === 0) {
      for (const o of this.world.objects) if (Math.hypot(o.x - x, o.y - y) < 8 && light(o)) this.floats.add(o.id);
    }
    for (const id of this.floats) {
      const a = this.actors.get(id);
      if (!a) this.floats.delete(id);
      else if (!a.away) a.node.y = a.y - a.worn.sprite.frames[0].oy - a.lift - 7 - Math.round(Math.sin(this.time * 1.7 + id) * 3.4);
    }
  }

  private walk(dt: number, town: Town, s: IslandState): void {
    const { crowd, passers, cam } = this;
    const n = this.world.size;
    const near = (k: number) => {
      const p = toScreen(k % n, Math.floor(k / n), this.terrain);
      return Math.abs(p.x - cam.x) < cam.w * 0.6 && Math.abs(p.y - cam.y) < cam.h * 0.6;
    };
    // The town enters a new building in its books after it is on the island.
    for (const o of this.begun.splice(0)) if (town.city.lots.has(o.id)) crowd.build(o.id, tilesUnder(this.world, o), town);
    // With motion off they stand where they are, but they are there.
    crowd.closed = this.parade.closed;
    crowd.step(dt, town, s.hour, near, (id) => this.works.busy(id), useOptions.getState().people * this.ease);
    const out = new Set(crowd.all);
    for (const p of passers.keys()) if (!out.has(p) && !this.marching.has(p) && !this.helpers.has(p)) this.dropPasser(p);
    crowd.all.forEach((p, i) => this.stand(p, crowd.at(p, town), dt, i));
  }

  /** Trains, vehicles, festivals and beasts, and on a free island everybody else. */
  private march(dt: number, s: IslandState): void {
    const { parade, cam, world } = this;
    const n = world.size;
    const age = (world.city ? ageOf(world.city) : placeOf(world) === "home" ? (world.time?.age ?? 0) : 0) as Age;
    parade.step(dt, this.version, {
      realm: worldRealm(world), age, hour: s.hour, season: this.elsewhere() ? "spring" : s.season, amount: useOptions.getState().people * this.ease, revel: this.fair?.revel() ?? null, town: !!world.city, dim: !!this.mayor?.town.dim,
      near: (k) => {
        const p = toScreen(k % n, Math.floor(k / n), this.terrain);
        return Math.abs(p.x - cam.x) < cam.w * 0.65 && Math.abs(p.y - cam.y) < cam.h * 0.65;
      },
    });
    const out = new Set<Passer>(parade.all);
    for (const p of this.marching) if (!out.has(p)) this.dropPasser(p);
    this.marching = out;
    parade.all.forEach((p, i) => this.stand(p, p.spot, dt, i, p));
  }

  /** Puts somebody of the streets on screen. */
  private stand(p: Passer, [tx, ty, lift]: [number, number, number], dt: number, i: number, e?: Extra): void {
    const { cam, passers } = this;
    let a = passers.get(p);
    const fresh = !a;
    if (!a) {
      a = { node: new PixiSprite(Texture.EMPTY), shadow: new PixiSprite(Texture.EMPTY), z: 0 };
      this.objects.addChild(a.node);
      this.shadows.addChild(a.shadow);
      passers.set(p, a);
    }
    const q = toScreen(tx, ty, this.terrain);
    const y = q.y - lift;
    const wide = e?.box ? 90 : 34;
    const seen = (!e?.deep || this.digging) && q.x > cam.left - wide && q.x < cam.left + cam.w + wide && y > cam.top - 10 && y < cam.top + cam.h + (e?.box ? 160 : 60);
    a.node.visible = a.shadow.visible = seen;
    if (a.glow) a.glow.visible = seen;
    if (!seen) return;
    const art = this.art.get({ key: p.key, variant: p.variant, facing: p.facing });
    const { sprite, reach, frames } = art;
    const idle = sprite.idle ?? 0;
    const still = p.gait === "stall" || p.gait === "foe" || p.gait === "gift" || p.gait === "shoal";
    const at = e?.frame !== undefined ? e.frame % frames.length : still ? Math.floor(this.time * 4) % frames.length : p.site !== undefined ? Math.floor(p.run / 5) % idle : dt && idle < frames.length ? idle + (Math.floor(p.run / 4) % (frames.length - idle)) : 0;
    const f = frames[at];
    if (a.node.texture !== f) a.node.texture = f;
    a.node.position.set(Math.round(q.x) - sprite.frames[0].ox, Math.round(y) - sprite.frames[0].oy);
    const g = sprite.glows?.[0];
    if (g && art.glows[0]) {
      if (!a.glow) this.halos.addChild((a.glow = new PixiSprite(art.glows[0])));
      a.glow.texture = art.glows[0];
      a.glow.position.set(Math.round(q.x) + g.x - g.r, Math.round(y) + g.y - g.r);
    }
    if (sprite.shadow && art.shadow) {
      a.shadow.texture = art.shadow;
      a.shadow.position.set(q.x - sprite.shadow.ox, y + (e && p.gait === "tram" ? lift - this.footAt(tx, ty) : 0) - sprite.shadow.oy);
    }
    if (e?.air) {
      a.node.zIndex = 5e6;
      return;
    }
    // Finding the place in the order is the dear part, so people take turns.
    if (fresh || !a.z || (!still && (this.frame + i) % BEAT === 0) || (still && (this.frame + i) % 90 === 0)) {
      // A train lies above the track that is in front of its middle too.
      const train = e && p.gait === "tram";
      const [bx, by] = train ? [tx + (p.facing ? 0.3 : 1.1), ty + (p.facing ? 1.1 : 0.3)] : [tx, ty];
      const box = e?.box ?? { x0: bx - 0.25, y0: by - 0.25, x1: bx + 0.25, y1: by + 0.25 };
      // Whoever walks below a track is behind it.
      const roof = train || e?.box ? undefined : this.roofs.get(Math.floor(ty) * this.world.size + Math.floor(tx));
      a.z = this.sorted.fit({ over: e?.over, box, rect: { x: q.x + reach.x, y: y + reach.y, w: reach.w, h: reach.h } }, roof && ((k) => k === roof.index)) + (tx + ty) * 0.0002;
      if (fresh) a.node.zIndex = a.z;
    }
    if (this.frame % BEAT === 0 && a.node.zIndex !== a.z) a.node.zIndex = a.z;
  }

  /** Joins tracks to their neighbours, and notes where they run above the streets. */
  private cover(): void {
    this.roofsAt = this.version;
    const n = this.world.size;
    const before = this.tracks.size;
    this.tracks = tracksOf(this.world);
    const dug = this.tubes.size;
    this.tubes = tubesOf(this.world);
    if (before || dug || this.tracks.size || this.tubes.size)
      for (const a of this.list) if (a.o.key.startsWith("rail.") && this.lookFor(a.o).variant !== a.look.variant) {
        this.follow(this.world.age ?? 0, true);
        break;
      }
    this.roofs.clear();
    for (const a of this.list) if (a.o.key.startsWith("rail.") && !isTube(a.o.key) && !LOW_TRACK.test(a.o.key)) this.roofs.set(Math.floor(a.o.y) * n + Math.floor(a.o.x), a);
  }

  private footAt(tx: number, ty: number): number {
    return this.world.level[Math.floor(ty) * this.world.size + Math.floor(tx)] * LEVEL_H;
  }

  /** At the end of a month, some of the taxes show where they come from. */
  private payday(town: Town): void {
    const lots = [...town.city.lots.values()].filter((l) => l.pop >= 1 && this.actors.has(l.id) && this.inView(this.actors.get(l.id)!));
    for (let i = 0; i < 6 && lots.length; i++) {
      const [l] = lots.splice(Math.floor(Math.random() * lots.length), 1);
      const a = this.actors.get(l.id)!;
      const sum = Math.round(l.pop * town.tiers[l.zone][l.tier - 1].tax * ((l.zone === Zone.Home ? town.city.tax : l.zone === Zone.Shop ? town.city.shopTax : l.zone === Zone.Farm ? town.city.rates.Farms : town.city.workTax) / 10));
      if (sum > 0) this.notes.add(`+${number(sum)}`, "gain", a.x, a.y - a.lift - 10);
    }
  }

  /** The help in hand goes to this emergency, when it is the right one. */
  private sendHelp(id: number): void {
    const s = useIsland.getState();
    const { alarms } = this.mayor!.town.desk;
    const a = alarms.find((q) => q.id === id)!;
    if (JOBS[a.sort].aid !== s.aiming) return s.say(tr("They need other help there. Press the sign to see what happened."));
    s.send({ do: "rescue", id });
    // More of the same can be sent at once.
    if (!alarms.some((q) => q !== a && q.state === "open" && JOBS[q.sort].aid === s.aiming)) s.set({ aiming: null });
  }

  /** Finds the emergency at a point that was pressed: the building itself, or what lies close to it. */
  private sendTo(p: Point): void {
    const town = this.mayor?.town;
    if (!town) return;
    const hit = this.objectAt(p)?.id;
    const t = this.tileAt(p);
    const n = this.world.size;
    const far = (a: { at: number }) => Math.hypot((a.at % n) + 0.5 - t.x, Math.floor(a.at / n) + 0.5 - t.y);
    const open = town.desk.alarms.filter((a) => a.state === "open");
    const a = open.find((q) => q.lot !== undefined && q.lot === hit) ?? open.filter((q) => far(q) < 4).sort((q, r) => far(q) - far(r))[0];
    if (a) this.sendHelp(a.id);
    else useIsland.getState().say(tr("Nobody needs help here. Press the place under the sign."));
  }

  /** Engines, what they drive to, and the shouts from there. */
  private led: { key: string | null; until: number } = { key: null, until: 0 };
  private aid(town: Town, dt: number, s: IslandState): void {
    const { rescue, talk, cam } = this;
    rescue.step(town, this.time);
    const out = new Set<Passer>(rescue.all);
    for (const p of this.helpers) if (!out.has(p)) this.dropPasser(p);
    this.helpers = out;
    rescue.all.forEach((p, i) => this.stand(p, p.spot, dt, i, p));
    const top = (a: { at: number; lot?: number }) => {
      const act = a.lot === undefined ? undefined : this.actors.get(a.lot);
      if (act) {
        const f = act.worn.sprite.frames[0];
        return { x: act.x - f.ox + f.w / 2, y: act.y - act.lift - f.oy + 4 };
      }
      const n = this.world.size;
      const p = toScreen((a.at % n) + 0.5, Math.floor(a.at / n) + 0.5, this.terrain);
      return { x: p.x, y: p.y - this.world.level[a.at] * LEVEL_H - 30 };
    };
    const size = { w: this.host.clientWidth, h: this.host.clientHeight };
    // The sign hangs over the station of those who help. Once their help is picked, the places in need show themselves.
    const marks: Pin[] = [];
    for (const a of [...town.desk.alarms].sort((q, r) => q.left - r.left)) {
      if (a.state !== "open") continue;
      const { aid } = JOBS[a.sort];
      const mark = { state: a.state, sort: a.sort, share: a.left / a.of, late: a.left < 12, aid };
      const home = a.home === undefined ? undefined : town.objects.get(a.home);
      if (!home || s.aiming === aid) marks.push({ key: `a${a.id}`, id: a.id, at: a.at, lot: a.lot, ...mark });
      else if (!marks.some((q) => q.key === `s.${aid}`)) marks.push({ key: `s.${aid}`, at: town.tileOf(home), lot: home.id, ...mark });
    }
    for (const e of s.town?.events ?? []) {
      const home = e.home === undefined ? undefined : town.objects.get(e.home);
      if (onSpot(e)) marks.push({ key: `e.${e.kind}`, at: home ? town.tileOf(home) : e.at!, lot: home?.id, state: "open", sort: e.kind, share: 1, late: false });
    }
    // A message at the top was pressed: the view goes to its sign, and the player presses that.
    if (s.led !== this.led.key) {
      const to = marks.find((q) => q.key === s.led);
      this.led = { key: s.led, until: performance.now() + 6000 };
      if (to) s.send({ do: "look", at: to.at });
    } else if (s.led && (performance.now() > this.led.until || s.call)) s.set({ led: null });
    rescue.place(marks, s, cam, size, top, !!s.curtain || !!s.welcome || !!s.scene || s.panel === "hunt");
    const cry = (a: (typeof town.desk.alarms)[number], aloud: boolean) => {
      const { cries, sign } = JOBS[a.sort];
      const text = any(cries);
      const name = any(namesOf(realmOf(town.city.place)));
      if (aloud) post(town, text, { who: name, bad: true, at: a.at });
      if (!useOptions.getState().voices || this.each > 1) return;
      const head = () => {
        const p = top(a);
        const seen = p.x > cam.left && p.x < cam.left + cam.w && p.y > cam.top && p.y < cam.top + cam.h;
        // Beside the clock and not under it.
        return seen && town.desk.alarms.includes(a) ? { x: p.x, y: p.y - 40 / (cam.scale / ratio()) } : null;
      };
      talk.say(a, head, sign, -1, text, name);
    };
    for (const a of town.alarmed.splice(0)) {
      cry(a, true);
      s.set({ cue: { kind: "alarm", at: performance.now() } });
      this.mayor?.touch();
      this.criedAt = this.time;
    }
    const open = town.desk.alarms.filter((a) => a.state === "open");
    if (open.length && this.time - this.criedAt > 6) {
      this.criedAt = this.time;
      cry(any(open), Math.random() < 0.5);
    }
  }

  private burn(town: Town): void {
    const burning = town.city.events.some((e) => e.kind === "fire");
    if (!burning && !this.fires.size) return;
    for (const id of [...this.fires.keys()]) if (!town.city.lots.get(id)?.burn || !this.actors.has(id)) this.dropFire(id);
    const art = this.art.get({ key: "fx.fire", variant: 0, facing: 0 });
    for (const l of town.city.lots.values()) {
      const a = l.burn ? this.actors.get(l.id) : undefined;
      if (!a) continue;
      let f = this.fires.get(l.id);
      if (!f) {
        // Flames stand along the roof, as many as the building is wide.
        const house = a.worn.sprite.frames[0];
        const spots: [number, number][] = [];
        const many = Math.max(2, Math.min(7, Math.round(house.w / 26)));
        for (let i = 0; i < many; i++) {
          const x = Math.floor(((i + 0.5) / many) * house.w);
          let y = 0;
          while (y < house.h && !house.get(x - house.ox, y - house.oy)) y++;
          if (y < house.h) spots.push([x - house.ox, Math.min(house.h, y + 6 + ((i * 7) % 11)) - house.oy]);
        }
        f = { spots, nodes: spots.map(() => new PixiSprite(art.frames[0])), glow: new PixiSprite(art.glows[0]) };
        this.objects.addChild(...f.nodes);
        this.halos.addChild(f.glow);
        this.fires.set(l.id, f);
      }
      const { box, lift } = a.stand;
      const p = toScreen((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, this.terrain);
      f.nodes.forEach((node, i) => {
        node.texture = art.frames[Math.floor(this.time * 8 + i * 1.7) % art.frames.length];
        node.position.set(a.x + f.spots[i][0] - art.sprite.frames[0].ox, a.y + f.spots[i][1] - lift - art.sprite.frames[0].oy);
        node.zIndex = a.node.zIndex + 0.3 + i / 100;
      });
      const [g] = art.sprite.glows!;
      f.glow.position.set(p.x + g.x - g.r, p.y + g.y - g.r - lift);
    }
  }

  objectAt(p: Point): Placed | undefined {
    const [px, py] = [Math.floor(p.x), Math.floor(p.y)];
    // Those who walk about are not where the order has them.
    const about = this.list.filter((a) => a.away && Math.abs(a.x - px) < 40 && Math.abs(a.y - py) < 60).sort((a, b) => b.node.zIndex - a.node.zIndex);
    const under = [...about, ...this.sorted.under(px, py).reverse().map((i) => this.byIndex(i)).filter((a) => a && !a.away)].sort((a, b) => b!.node.zIndex - a!.node.zIndex);
    // Thin things such as stems are hard to hit, so a near miss counts when nothing is hit.
    for (const d of [0, 1, 2])
      for (const a of under) {
        if (!a || a.gone || (!this.digging && isTube(a.o.key))) continue;
        const f = a.worn.sprite.frames[0];
        const [x, y] = [px - a.x, py - a.y + a.stand.lift];
        if ([[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => f.get(x + dx, y + dy))) return a.o;
      }
    return undefined;
  }

  private byIndex(i: number): Actor | undefined {
    // Removing leaves gaps in the numbers, never a new order, so this finds it at or before i.
    for (let k = Math.min(i, this.list.length - 1); k >= 0 && this.list[k].index >= i; k--) if (this.list[k].index === i) return this.list[k];
    return undefined;
  }

  /** Looks at the place where every town begins. */
  private goHome(): void {
    this.glide = null;
    const p = toScreen(...heartOf(this.world), this.terrain);
    this.cam.x = p.x;
    this.cam.y = p.y - LEVEL_H;
  }

  tileAt(p: Point): Point {
    return pickTile(this.world, p.x, p.y, this.terrain);
  }

  frontOf(o: Omit<Placed, "id">): Point {
    const p = toScreen(o.x, o.y, this.terrain);
    return { x: p.x, y: p.y - levelUnder(this.world, o) * LEVEL_H };
  }

  cornerAt(x: number, y: number): Point {
    const p = toScreen(x, y, this.terrain);
    const n = this.world.size;
    return { x: p.x, y: p.y - (this.world.level[Math.min(n - 1, y - 1) * n + Math.min(n - 1, x - 1)] ?? 0) * LEVEL_H };
  }

  hide(ids: number[]): void {
    for (const id of ids) {
      const a = this.actors.get(id);
      if (a) a.node.renderable = false;
    }
  }

  middle(): Point {
    return { x: this.cam.x, y: this.cam.y };
  }

  /** The tick and the cross stay beside what waits, and inside the screen. */
  private placeDraft(): void {
    const tip = document.querySelector<HTMLElement>("[data-size]");
    const q = tip && this.editor?.tip?.();
    if (tip && q) {
      const k = this.cam.scale / ratio();
      const ui = tip.getBoundingClientRect().width / (tip.offsetWidth || 1) || 1;
      const x = Math.max(8, Math.min(innerWidth - tip.offsetWidth * ui - 8, (q.x - this.cam.left) * k - (tip.offsetWidth * ui) / 2));
      const y = Math.max(72, (q.y - this.cam.top) * k - tip.offsetHeight * ui - (matchMedia("(pointer: coarse)").matches ? 52 : 26));
      tip.style.transform = `translate(${Math.round(x / ui)}px, ${Math.round(y / ui)}px)`;
      tip.style.visibility = "visible";
    }
    const el = document.querySelector<HTMLElement>("[data-draft]");
    const p = el && this.editor?.pin();
    if (!el || !p) return;
    const k = this.cam.scale / ratio();
    const ui = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;
    const [w, h] = [el.offsetWidth * ui, el.offsetHeight * ui];
    // The sizes in the hint bar stay in reach.
    const low = document.querySelector("[data-hint], [data-foot]")?.getBoundingClientRect().top ?? innerHeight;
    const want = (p.y - this.cam.top) * k + 44;
    const y = Math.max(72, Math.min(low - h - 8, want));
    // On a small screen the island slips up a little, so that the bar does not lie on what was just laid.
    const { draft } = useIsland.getState();
    if (draft !== this.laid) [this.laid, this.laidAt] = [draft, performance.now()];
    if (want > y + 1 && performance.now() - this.laidAt < 700 && innerWidth < 620) this.cam.y += (want - y) * 0.25 / k;
    // Beside the columns of buttons, and not under them, as long as there is room between the two.
    let [left, right] = [8, innerWidth - 8];
    for (const q of document.querySelectorAll("[data-opens], [data-help], [data-photo], [data-spin], [data-clear]")) {
      const r = q.getBoundingClientRect();
      if (!r.width || r.bottom < y || r.top > y + h) continue;
      if (r.right < innerWidth / 2 && r.width < innerWidth / 3) left = Math.max(left, r.right + 8);
      else if (r.left > innerWidth / 2) right = Math.min(right, r.left - 8);
    }
    if (right - left < w) [left, right] = [8, innerWidth - 8];
    // Where there is little height it waits in the corner, as it would lie on top of everything.
    const x = innerHeight <= 520 ? left : Math.max(left, Math.min(right - w, (p.x - this.cam.left) * k - w / 2));
    el.style.transform = `translate(${Math.round(x / ui)}px, ${Math.round(y / ui)}px)`;
    el.style.visibility = "visible";
  }

  private laid: unknown = null;
  private laidAt = 0;

  preview(p: { spot: Omit<Placed, "id">; ok: boolean; lifted?: number } | null): void {
    for (const a of this.actors.values()) if (a.node.renderable === false) a.node.renderable = true;
    this.ghost.visible = this.ghostShadow.visible = !!p;
    if (!p) return;
    const lifted = p.lifted === undefined ? undefined : this.actors.get(p.lifted);
    if (lifted) lifted.node.renderable = false;
    const { spot } = p;
    const n = this.world.size;
    if (spot.x < 2 || spot.y < 2 || spot.x > n - 2 || spot.y > n - 2) {
      this.ghost.visible = this.ghostShadow.visible = false;
      return;
    }
    const art = this.art.get({ ...this.wear(spot), red: !p.ok });
    const { at, box, lift } = standing(this.world, spot);
    const q = toScreen(...at, this.terrain);
    const { sprite, reach } = art;
    this.ghost.texture = art.frames[0];
    this.ghost.position.set(q.x - sprite.frames[0].ox, q.y - sprite.frames[0].oy - lift);
    this.ghost.zIndex = this.sorted.fit({ over: isOver(spot.key), box, rect: { x: q.x + reach.x, y: q.y + reach.y - lift, w: reach.w, h: reach.h } });
    if (sprite.shadow && art.shadow) {
      this.ghostShadow.texture = art.shadow;
      this.ghostShadow.position.set(q.x - sprite.shadow.ox, q.y - sprite.shadow.oy - lift);
    } else this.ghostShadow.visible = false;
  }

  outline(tiles: number[], ok: boolean): void {
    this.lay(this.marks, tiles, ok ? 0 : 1);
    this.focus = this.aimAt(tiles);
  }

  /** What the hand is about to build on, as ground and as pixels. */
  private focus: { box: Box; rect: Rect } | null = null;
  private aimAt(tiles: number[]): Game["focus"] {
    if (!tiles.length) return null;
    const { world, terrain } = this;
    const n = world.size;
    const box = { x0: n, y0: n, x1: 0, y1: 0 };
    let [top, low] = [Infinity, -Infinity];
    for (const k of tiles) {
      const [x, y] = [k % n, Math.floor(k / n)];
      [box.x0, box.y0, box.x1, box.y1] = [Math.min(box.x0, x), Math.min(box.y0, y), Math.max(box.x1, x + 1), Math.max(box.y1, y + 1)];
      const py = toScreen(x, y, terrain).y - world.level[k] * LEVEL_H;
      [top, low] = [Math.min(top, py), Math.max(low, py + 16)];
    }
    const [x0, x1] = [toScreen(box.x0, box.y1, terrain).x, toScreen(box.x1, box.y0, terrain).x];
    return { box, rect: { x: x0, y: top, w: x1 - x0, h: low - top } };
  }

  /** True for what stands between the eye and the ground that counts: before the place in hand, or everywhere when the player asked to look through. */
  private inTheWay(a: Actor, s: IslandState): boolean {
    if (a.walker || a.red) return false;
    const { h } = a.art.reach;
    const { x0, y0, x1, y1 } = a.stand.box;
    // What is no higher than the ground it stands on hides nothing.
    if (h - (x1 - x0 + y1 - y0) * 8 < 14) return false;
    if (s.clear) return true;
    const { focus } = this;
    if (!focus || !s.item || !useOptions.getState().through) return false;
    const { reach } = a.art;
    const { box, rect } = focus;
    return order(a.stand.box, box) === 1 && touches({ x: a.x + reach.x, y: a.y + reach.y - a.stand.lift, w: reach.w, h: reach.h }, rect);
  }

  private lay(into: Container, tiles: number[], frame: number): void {
    const n = this.world.size;
    while (into.children.length < tiles.length) into.addChild(new PixiSprite(this.markFrames[0]));
    into.children.forEach((c, i) => {
      c.visible = i < tiles.length;
      if (!c.visible) return;
      const k = tiles[i];
      const p = toScreen(k % n, Math.floor(k / n), this.terrain);
      (c as PixiSprite).texture = this.markFrames[frame];
      c.position.set(p.x - 16, p.y - this.world.level[k] * LEVEL_H);
    });
  }

  redden(ids: number[]): void {
    if (ids.length === this.red.length && ids.every((id, i) => id === this.red[i])) return;
    const now = new Set(ids);
    const was = new Set(this.red);
    this.red = ids;
    for (const id of new Set([...ids, ...was])) {
      const a = this.actors.get(id);
      if (!a || a.red === now.has(id)) continue;
      a.red = now.has(id);
      this.dress(a);
    }
  }

  // Ground

  private addBaked(b: Baked): void {
    if (this.dead) return;
    this.bakeMs += b.ms;
    this.bakes++;
    if (b.chunk) this.shrink(b.chunk, b);
    if (b.chunk && !this.chunks.has(b.chunk) && !this.close.has(b.chunk) && this.chunks.size >= KEEP) {
      this.pool.forget(b.chunk);
      return;
    }
    if (b.chunk && !this.chunks.has(b.chunk)) {
      const texture = this.spare.pop() ?? dataTexture(new Uint8Array(CHUNK * CHUNK * 2), CHUNK, CHUNK, false, "rg8unorm");
      const ground = new PixiSprite(texture);
      ground.position.set(b.x, b.y);
      this.grounds.addChild(ground);
      const grass = new ParticleContainer({
        texture: this.tuftFrames[0][0],
        dynamicProperties: { position: false, uvs: true, vertex: false, rotation: false, color: false },
      });
      this.grasses.addChild(grass);
      this.chunks.set(b.chunk, { ground, texture, grass, tufts: [], covers: [], x: b.x, y: b.y });
    }
    for (let cy = Math.floor(b.y / CHUNK); cy * CHUNK < b.y + b.h; cy++)
      for (let cx = Math.floor(b.x / CHUNK); cx * CHUNK < b.x + b.w; cx++) {
        const c = this.chunks.get(chunkKey(cx, cy));
        if (!c) continue;
        this.patch(c, b);
        if (!b.chunk) this.shrinkPart(chunkKey(cx, cy), c, Math.max(c.x, b.x), Math.max(c.y, b.y), Math.min(c.x + CHUNK, b.x + b.w), Math.min(c.y + CHUNK, b.y + b.h));
      }
  }

  /** Keeps a small picture of a chunk for the view from far away. */
  private shrink(key: string, b: Baked): void {
    let t = this.thumbs.get(key);
    if (!t) {
      const texture = dataTexture(new Uint8Array((CHUNK / FAR) ** 2 * 2), CHUNK / FAR, CHUNK / FAR, false, "rg8unorm");
      const node = new PixiSprite(texture);
      node.position.set(b.x, b.y);
      node.scale.set(FAR);
      this.grounds.addChildAt(node, 1);
      this.thumbs.set(key, (t = { node, texture, old: false }));
    }
    t.old = false;
    const px = t.texture.source.resource as Uint8Array;
    let to = 0;
    for (let y = 1; y < CHUNK; y += FAR)
      for (let x = 1; x < CHUNK; x += FAR) {
        const from = (y * b.w + x) * 4;
        px[to++] = b.data[from];
        px[to++] = b.data[from + 1];
      }
    t.texture.source.update();
  }

  /** The same after a part of the chunk changed. */
  private shrinkPart(key: string, c: Chunk, x0: number, y0: number, x1: number, y1: number): void {
    const t = this.thumbs.get(key);
    if (!t) return;
    const [px, full] = [t.texture.source.resource as Uint8Array, c.texture.source.resource as Uint8Array];
    const n = CHUNK / FAR;
    for (let y = Math.floor((y0 - c.y) / FAR); y < n && y * FAR < y1 - c.y; y++)
      for (let x = Math.floor((x0 - c.x) / FAR); x < n && x * FAR < x1 - c.x; x++) {
        const from = ((y * FAR + 1) * CHUNK + x * FAR + 1) * 2;
        px[(y * n + x) * 2] = full[from];
        px[(y * n + x) * 2 + 1] = full[from + 1];
      }
    t.texture.source.update();
  }

  /** Copies baked ground into the part of a chunk that it covers. */
  private patch(c: Chunk, b: Baked): void {
    const [x0, y0] = [Math.max(c.x, b.x), Math.max(c.y, b.y)];
    const [x1, y1] = [Math.min(c.x + CHUNK, b.x + b.w), Math.min(c.y + CHUNK, b.y + b.h)];
    if (x0 >= x1 || y0 >= y1) return;
    const px = c.texture.source.resource as Uint8Array;
    for (let y = y0; y < y1; y++) {
      let from = ((y - b.y) * b.w + x0 - b.x) * 4;
      let to = ((y - c.y) * CHUNK + x0 - c.x) * 2;
      for (let x = x0; x < x1; x++, from += 4, to += 2) {
        px[to] = b.data[from];
        px[to + 1] = b.data[from + 1];
      }
    }
    c.texture.source.update();

    const inside = (x: number, y: number) => x >= x0 && x < x1 && y >= y0 && y < y1;
    c.tufts = c.tufts.filter((t) => !inside(t.x, t.y));
    for (let i = 0; i < b.tufts.length; i += 3) {
      const [x, y, v] = b.tufts.subarray(i, i + 3);
      if (!inside(x, y)) continue;
      const frames = this.tuftFrames[v];
      c.tufts.push({ p: new Particle({ texture: frames[0], x: x - 8, y: y - 8 }), frames, x, y });
    }
    c.tufts.sort((p, q) => p.y - q.y);
    c.grass.particleChildren = c.tufts.map((t) => t.p);
    c.grass.update();

    const area = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    const old = c.covers;
    c.covers = [];
    for (const k of old) {
      const kept = subtract(k.rect, area);
      if (kept.length === 1 && kept[0] === k.rect) c.covers.push(k);
      else {
        this.dropCover(k);
        for (const r of kept) this.addCover(c, k.id, r);
      }
    }
    for (let i = 0; i < b.covers.length; i += 5) {
      const [id, x, y, w, h] = b.covers.subarray(i, i + 5);
      const [l, t] = [Math.max(x, x0), Math.max(y, y0)];
      const [r, d] = [Math.min(x + w, x1), Math.min(y + h, y1)];
      if (l < r && t < d) this.addCover(c, id, { x: l, y: t, w: r - l, h: d - t });
    }
  }

  private addCover(c: Chunk, id: number, rect: Rect): void {
    if (!this.actors.has(id)) return;
    const node = new PixiSprite(new Texture({ source: c.texture.source, frame: new Rectangle(rect.x - c.x, rect.y - c.y, rect.w, rect.h) }));
    node.position.set(rect.x, rect.y);
    node.zIndex = this.rankOf(id) + 0.25;
    c.covers.push({ id, node, rect });
  }

  private dropCover(k: Cover): void {
    const frame = k.node.texture;
    k.node.destroy();
    frame.destroy(false);
  }

  private dropChunk(key: string): void {
    const c = this.chunks.get(key)!;
    this.chunks.delete(key);
    c.ground.destroy();
    c.grass.destroy();
    c.covers.forEach((k) => this.dropCover(k));
    // The renderer may still have this texture bound, so it goes back into use instead of being destroyed.
    this.spare.push(c.texture);
    this.pool.forget(key);
  }

  /** Shows baked chunks in view and asks for missing ones: nearest first, then a ring around the view, then all others. */
  private streamChunks(): void {
    const { left, top, w, h, scale } = this.cam;
    const cols = Math.ceil(this.terrain.w / CHUNK);
    const rows = Math.ceil(this.terrain.h / CHUNK);
    const wanted: (Wish & { d: number })[] = [];
    let missing = 0;
    let inView = 0;
    const { ready } = useIsland.getState();
    const wide = this.each > 1;
    this.close.clear();
    // Far out there are thousands of tufts, so they take turns, and then they are too small to see.
    const turns = scale < 1 ? 6 : scale < 2 ? 3 : 1;
    for (let cy = 0; cy < rows; cy++)
      for (let cx = 0; cx < cols; cx++) {
        const x = cx * CHUNK;
        const y = cy * CHUNK;
        const seen = x < left + w && x + CHUNK > left && y < top + h && y + CHUNK > top;
        const d = Math.hypot(x + CHUNK / 2 - left - w / 2, y + CHUNK / 2 - top - h / 2);
        const key = chunkKey(cx, cy);
        const chunk = this.chunks.get(key);
        const thumb = this.thumbs.get(key);
        // Bake a ring just past the view, so a normal pan never meets a gap.
        const soon = x < left + w + CHUNK / 2 && x + CHUNK * 1.5 > left && y < top + h + CHUNK / 2 && y + CHUNK * 1.5 > top;
        if (soon && !wide) this.close.add(key);
        if (thumb) thumb.node.visible = seen && (wide || !chunk);
        if (chunk || (soon && !wide) || ((soon || ready) && (!thumb || thumb.old))) wanted.push({ cx, cy, d: seen ? d : soon ? d + 1e5 : d + 2e5, rest: !soon });
        if (seen) inView++;
        if (seen && !(wide ? thumb : chunk)) missing++;
        if (!chunk) continue;
        chunk.ground.visible = chunk.grass.visible = seen && !wide;
        for (const k of chunk.covers) if ((seen && !wide) !== !!k.node.parent) seen && !wide ? this.objects.addChild(k.node) : k.node.removeFromParent();
        if (!chunk.grass.visible) continue;
        for (let i = this.frame % turns; i < chunk.tufts.length; i += turns) {
          const g = chunk.tufts[i];
          if (g.x < left - 10 || g.x > left + w + 10 || g.y < top - 10 || g.y > top + h + 10) continue;
          g.p.texture = g.frames[windFrame(windAt(g.x, g.y, this.time, this.sky.wind), 4)];
        }
      }
    if (this.chunks.size > KEEP) {
      const [mx, my] = [left + w / 2 - CHUNK / 2, top + h / 2 - CHUNK / 2];
      const spare = [...this.chunks].filter(([k]) => !this.close.has(k)).sort(([, a], [, b]) => Math.hypot(b.x - mx, b.y - my) - Math.hypot(a.x - mx, a.y - my));
      for (const [k] of spare.slice(0, this.chunks.size - KEEP)) this.dropChunk(k);
    }
    this.pool.request(wanted.sort((a, b) => a.d - b.d));
    this.rough!.visible = missing > 0;
    const s = useIsland.getState();
    if (!missing && !s.ready) {
      this.host.dataset.renderer = this.app.renderer.name;
      s.set({ ready: true });
    } else if (!s.ready) {
      const drawn = 2 + Math.floor((2 * (inView - missing)) / Math.max(1, inView));
      if (drawn > s.drawn) s.set({ drawn });
    }
    const { dataset } = this.host;
    dataset.chunks = String(this.chunks.size);
    dataset.missing = String(missing);
    dataset.busy = String(missing > 0 || this.pool.behind({ x: left, y: top, w, h }));
    dataset.bakeMs = (this.bakeMs / Math.max(1, this.bakes)).toFixed(0);
  }

  // Frame

  private resize(): void {
    this.rested = 0;
    const dpr = ratio();
    const w = Math.max(1, Math.round(this.host.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.host.clientHeight * dpr));
    this.app.renderer.resize(w, h);
    this.cam.resize(w, h);
    this.pass.mesh.scale.set(w, h);
    this.resizeLow();
  }

  /** The low picture has room for the widest view of a glide, so it changes size once and not every frame. */
  private resizeLow(): void {
    const { width, height } = this.app.renderer;
    const scale = (this.drawnAt = this.cam.widest);
    const [w, h] = [Math.min(width / scale, this.terrain.w), Math.min(height / scale, this.terrain.h)];
    this.each = Math.max(1, Math.ceil(0.5 / scale - 0.05));
    while ((w * h) / this.each ** 2 > MAX_LOW) this.each++;
    this.low.resize(Math.ceil(w / this.each) + 2, Math.ceil(h / this.each) + 2);
    this.pass.setWorld(this.low);
  }

  private look(s: IslandState, dt: number): void {
    // One step every 180 ms drives foam, ripples and glints.
    const tick = Math.floor(this.time / 0.18);
    const { gloom } = this.sky;
    // Snow lies all winter long in the Snow Country, also under a clear sky.
    const white = this.sky.white || (this.world.city?.place === "snow" && s.season === "winter");
    // Without its sun, the land above the clouds lies in twilight.
    const dim = this.world.city?.place === "sky" && !this.world.city.heaven.sun ? 0.5 : 0;
    const want: LookState = { hour: Math.round(s.hour * 4) / 4, season: this.elsewhere() ?? s.season, tick, snow: white, gloom: Math.round(Math.max(gloom, dim) * 8) / 8 };
    const { to } = this;
    if (!to || to.hour !== want.hour || to.season !== want.season || to.snow !== want.snow || to.gloom !== want.gloom) {
      // Light and season melt into the next instead of jumping there.
      this.from = to && this.turn < 0.5 ? this.from : to;
      this.to = want;
      const hours = to ? Math.abs(to.hour - want.hour) % 23.5 : 0;
      this.turnFor = to?.season !== want.season || to?.snow !== want.snow ? TURN : hours && hours < 0.3 ? 4.6 : 0.9;
      this.turn = !to || s.still || !s.ready ? 1 : 0;
      this.lutTick = -1;
    }
    const now = performance.now();
    if (this.turn < 1) {
      this.turn = Math.min(1, this.turn + dt / this.turnFor);
      if (now - this.lutTime < 45 && this.turn < 1) return;
    } else if (tick === this.lutTick) return;
    this.lutTick = tick;
    this.lutTime = now;
    buildLut({ ...this.to!, tick }, this.lutData);
    if (this.turn < 1 && this.from) {
      buildLut({ ...this.from, tick }, this.lutFrom);
      const t = this.turn * this.turn * (3 - 2 * this.turn);
      for (let i = 0; i < this.lutData.length; i++) this.lutData[i] = this.lutFrom[i] + (this.lutData[i] - this.lutFrom[i]) * t;
    }
    this.lut.source.update();
  }

  private run(c: Command): void {
    const s = useIsland.getState();
    const editor = this.editor!;
    switch (c.do) {
      case "undo":
      case "redo":
        return editor.step(c.do === "undo");
      case "turn":
        return editor.turn();
      case "confirm":
        return editor.confirm(!!c.again);
      case "discard":
        return editor.discard();
      case "remove":
        return editor.removePicked();
      case "calls":
        return this.help(c.off, c.next);
      case "fish": {
        const at = this.parade.sailors.leaping;
        return at < 0 ? useIsland.getState().say(tr("No fish leap right now. Let the days run for a moment.")) : this.goTo(at);
      }
      case "site":
        return this.site(c.item as SpriteKey, c.at);
      case "clear-view":
        return useIsland.getState().set({ clear: !s.clear });
      case "spin":
        return this.spin(c.back ? 3 : 1);
      case "clear":
        return editor.clear(c.what);
      case "flatten":
        return this.flatten(c.what);
      case "zoom":
        return this.cam.zoomBy(c.by);
      case "find":
        return this.goTo(c.at);
      case "photo":
        return this.photo();
      case "carry":
        if (editor instanceof Builder) editor.carry(c.id);
        return;
      case "follow": {
        const s = useIsland.getState();
        s.set({ follow: c.on && !!this.friend, zoom: c.on ? Math.max(s.zoom, 2) : s.zoom });
        return;
      }
      case "goto":
        this.glide = { x: c.x, y: c.y };
        return;
      case "shrine": {
        const o = this.world.objects.find((q) => q.key === (this.world.place === "sky" ? "building.rocket" : this.world.place === "deep" ? "building.subdock" : this.world.place ? "building.moongate" : "building.shrine"));
        const p = toScreen(...((o ? [o.x - 2, o.y - 1.5] : this.spotOf(this.world)) as [number, number]), this.terrain);
        this.glide = { x: p.x, y: p.y - 3 * LEVEL_H };
        return;
      }
      case "open":
        // Changes from another device come in on the spot, without the picture that covers a journey.
        if (c.stay) return this.open(c);
        // The work holds the page, so the picture that covers it is drawn first.
        useIsland.getState().set({ curtain: true, opening: true, drawn: 1 });
        setTimeout(() => !this.dead && this.open(c), 120);
        return;
      case "travel":
        // A free island needs no gate and no rocket: the list of worlds leads everywhere.
        if (!this.mayor && placeOf(this.world) === c.to) return;
        useIsland.getState().set({ curtain: true, opening: true, drawn: 1, voyage: c.to });
        setTimeout(() => !this.dead && this.depart(c.to), 260);
    }
  }

  private calls: Call[] = [];
  private callTurn = 0;
  private callsAt = -1;
  /** Shows where something is missing, or takes the marks away again. `next` goes on from place to place. */
  private help(off = false, next = false): void {
    const { helping, set, say } = useIsland.getState();
    const town = this.mayor?.town;
    if (!town) return;
    if (off || (helping && !next)) return this.hush();
    if (!helping) {
      this.calls = callsOf(town);
      this.callTurn = -1;
      if (!this.calls.length) return say(tr("Nothing is missing right now. Everybody has what they need."));
      set({ helping: true, panel: null, item: null, selected: null, erasing: false });
      say(tr("{n} places need something. Press a mark to build there, or X to hide them.", { n: this.calls.length }));
    }
    this.callTurn = (this.callTurn + 1) % this.calls.length;
    this.markCalls(town);
    this.goTo(this.calls[this.callTurn].at);
  }
  /** Lays a thing ready on the best free place, and shows it. */
  private site(key: SpriteKey, at?: number): void {
    const { set, say } = useIsland.getState();
    const { editor } = this;
    const town = this.mayor?.town;
    if (!town || !(editor instanceof Builder)) return set({ item: key, panel: null, selected: null, erasing: false });
    const mid = this.centre();
    const from = at !== undefined && at >= 0 ? at : Math.floor(mid.y) * this.world.size + Math.floor(mid.x);
    const why = town.whyNot(key);
    if (why) return say(tr(why));
    const spot = town.siteFor(key, from);
    if (!spot) {
      set({ item: key, panel: null, selected: null, erasing: false });
      return say(tr("There is no free place left for this. Clear some ground, or widen the island."));
    }
    editor.suggest(key, spot.x, spot.y, spot.facing);
    this.goTo(Math.min(this.world.size - 1, Math.floor(spot.y)) * this.world.size + Math.floor(spot.x));
    say(tr(spot.far > 12 ? "It is full there, so this is the nearest free place. It counts anywhere: drag it wherever you like, then press the tick." : "This is a good place. It counts anywhere in town: drag it if you like, then press the tick."));
  }
  private hush(): void {
    this.calls = [];
    this.notes.calls([]);
    if (useIsland.getState().helping) useIsland.getState().set({ helping: false });
  }
  private markCalls(town: Town, but?: Call): void {
    const n = this.world.size;
    this.callsAt = this.version;
    this.notes.calls(this.calls.filter((c) => c !== but).map((c) => {
      const p = this.cornerAt((c.at % n) + 1, Math.floor(c.at / n) + 1);
      return {
        x: p.x, y: p.y - 10, hot: c.kind === "burning",
        text: tr(c.text, c.what ? { what: c.what } : undefined),
        more: tr(c.kind === "road" ? "{n} plots" : "{n} buildings", { n: c.n }),
        act: () => {
          const { editor } = this;
          if (!(editor instanceof Builder)) return;
          this.goTo(c.at);
          this.markCalls(town, c);
          if (c.spot) editor.suggest(c.item as SpriteKey, c.spot.x, c.spot.y, c.spot.facing);
          else useIsland.getState().set({ item: c.item, panel: null, selected: null, erasing: false });
        },
      };
    }));
  }
  /** What was missing may be there by now. */
  private recall(town: Town, s: IslandState): void {
    if (!s.helping || s.item || s.draft || this.callsAt === this.version || this.frame % 30) return;
    this.calls = callsOf(town);
    this.callTurn = Math.min(this.callTurn, this.calls.length - 1);
    if (this.calls.length) return this.markCalls(town);
    this.hush();
    s.say(tr("Nothing is missing right now. Everybody has what they need."));
  }

  /** Turns the island by quarters. What is in the middle of the screen stays there. */
  private spin(quarters: number): void {
    const { opening, voyage, set } = useIsland.getState();
    if (opening || voyage || this.controls?.busy) return;
    // Whoever presses again while it turns gets another quarter right after this one.
    if (this.whirl) {
      this.after = (this.after + quarters) % 4;
      return;
    }
    this.whirl = true;
    set({ spinning: true });
    const from = performance.now();
    const old = this.still();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const way = quarters === 3 ? -1 : 1;
    // The picture of before begins to turn at once, on its own, while the new one is made below it.
    const last = old?.animate(calm ? [{ opacity: 1 }, { opacity: 1 }] : [{ transform: "none" }, { transform: `rotate(${way * 4}deg) scale(1.12)` }], { duration: 260, easing: "ease-in", fill: "forwards" });
    const show = () => {
      if (this.dead) return;
      const { canvas } = this.app;
      this.turnMs = performance.now() - from;
      old?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" }).finished.finally(() => old.remove());
      if (!calm) canvas.animate([{ transform: `rotate(${way * -4}deg) scale(1.12)` }, { transform: "none" }], { duration: 220, easing: "ease-out" });
      this.whirl = false;
      if (this.after) {
        const more = this.after;
        this.after = 0;
        return this.spin(more);
      }
      // The ground gets its last details while one looks at it already.
      const end = performance.now() + 4000;
      const look = () => {
        if (this.dead || this.whirl) return;
        if (useIsland.getState().ready || performance.now() > end) set({ spinning: false });
        else setTimeout(look, 40);
      };
      look();
    };
    // Two frames, so that the turning picture is on the screen before the work begins.
    requestAnimationFrame(() => setTimeout(() => {
      if (this.dead) return;
      const t = performance.now();
      this.quarter(quarters);
      this.spinMs = performance.now() - t;
      const wait = () => {
        if (this.dead) return;
        const gone = performance.now() - from;
        if ((useIsland.getState().ready && gone > 160) || gone > 420 || !last) requestAnimationFrame(show);
        else setTimeout(wait, 16);
      };
      setTimeout(wait, 0);
    }, 0));
  }
  private whirl = false;
  private after = 0;

  /** The picture as it is now, laid over the island. */
  private still(): HTMLCanvasElement | null {
    const { canvas } = this.app;
    const c = document.createElement("canvas");
    [c.width, c.height] = [canvas.width, canvas.height];
    const g = c.getContext("2d");
    if (!g) return null;
    this.draw();
    this.app.render();
    g.drawImage(canvas as HTMLCanvasElement, 0, 0);
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated;will-change:transform,opacity";
    c.dataset.turning = "";
    this.host.insertBefore(c, canvas.nextSibling);
    return c;
  }

  /** How long the work of the last turn took, and how long it was until the new side showed, for the tests. */
  spinMs = 0;
  turnMs = 0;
  private quarter(times: number): void {
    const { cam, world, terrain } = this;
    const was = { ...world };
    const n = world.size;
    const at = (p: Point): Point => {
      const t = pickTile(was, p.x, p.y, terrain);
      let [x, y] = [t.x, t.y];
      for (let i = 0; i < times; i++) [x, y] = spinPoint(n, x, y);
      const q = toScreen(x, y, terrain);
      const k = Math.max(0, Math.min(n - 1, Math.floor(y))) * n + Math.max(0, Math.min(n - 1, Math.floor(x)));
      return { x: q.x, y: q.y - world.level[k] * LEVEL_H };
    };
    const eye = { x: cam.x, y: cam.y };
    for (let i = 0; i < times; i++) spinWorld(world);
    this.glide = null;
    this.show(world, true, { at, times });
    Object.assign(cam, at(eye));
    const s = useIsland.getState();
    s.set({ revision: s.revision + 1 });
  }

  /** Level ground from coast to coast. In a town it cannot be undone, because people build on it at once. */
  private flatten(what: Plain): void {
    const e = plainEdit(this.world, what);
    const s = useIsland.getState();
    if (isEmpty(e)) return s.say(tr("The island is flat already."));
    if (this.editor instanceof Editor) this.editor.lay(e);
    else {
      const { speed } = s;
      applyEdit(this.world, e);
      this.show(this.world);
      const now = useIsland.getState();
      now.set({ speed, revision: now.revision + 1, cue: { kind: "ground", at: performance.now() } });
    }
    s.say(tr("The island is flat now. {n} things were cleared away.", { n: e.remove.length }));
  }

  private open(c: Extract<Command, { do: "open" }>): void {
    const { set } = useIsland.getState();
    if (c.island)
      try {
        const world = unpack(c.island);
        const { speed } = useIsland.getState();
        const { x, y } = this.cam;
        const stay = c.stay && placeOf(world) === placeOf(this.world) && world.size === this.world.size;
        this.show(world);
        if (stay) {
          Object.assign(this.cam, { x, y });
          if (world.city) set({ speed });
        } else if (world.city || world.place) this.goHome();
        set({ opening: false });
        c.then?.();
      } catch (e) {
        set({ opening: false });
        c.then?.(e instanceof Error ? e.message : "This island could not be opened.");
      }
    else
      void this.pool.make(c.terrain).then((w) => {
        if (this.dead) return;
        if (c.terrain === "plain") applyEdit(w, plainEdit(w, c.mode === "city" ? "water" : "bare"));
        if (c.mode === "city") {
          foundTown(w, Math.floor(Math.random() * 0xffffffff));
        }
        this.show(w);
        if (c.mode === "city") {
          useIsland.getState().set({ zoom: firstZoom() });
          this.goHome();
        }
        set({ opening: false });
        c.then?.();
      });
  }

  /** Leaves this town for another one of the player. */
  private depart(to: Land): void {
    const { set, say } = useIsland.getState();
    try {
      const world = this.mayor ? travel(this.mayor.town, to, Math.floor(Math.random() * 0xffffffff)) : crossFree(this.world, to);
      this.show(world);
      set({ zoom: firstZoom(), panel: null, layer: null });
      this.goHome();
      const s = useIsland.getState();
      s.set({ revision: s.revision + 1 });
    } catch (e) {
      console.warn(e);
      say(tr("The other town could not be opened."));
      set({ curtain: false, voyage: null });
    }
    set({ opening: false });
  }

  /** The tile in the middle of the free part of the screen. A road close by is meant itself. */
  private centre(): { x: number; y: number; road: boolean } {
    const { cam, world } = this;
    const at = this.tileAt({ x: cam.left + cam.w / 2, y: cam.top + cam.h / 2 });
    const n = world.size;
    const [x, y] = [Math.max(0, Math.min(n - 1, Math.floor(at.x))), Math.max(0, Math.min(n - 1, Math.floor(at.y)))];
    const town = this.mayor?.town;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) if (town?.isRoadAt((y + b) * n + x + a)) return { x: x + a + 0.5, y: y + b + 0.5, road: true };
    return { x: x + 0.5, y: y + 0.5, road: false };
  }

  /** A small picture of what is on the screen, for the album. */
  private snap(art: boolean): string | null {
    try {
      this.draw();
      this.app.render();
      return snapshot(this.app.canvas as HTMLCanvasElement, art);
    } catch {
      return null;
    }
  }

  private photo(): void {
    this.outline([], true);
    this.redden([]);
    this.preview(null);
    this.draw();
    this.app.render();
    this.app.canvas.toBlob!((blob) => {
      const s = useIsland.getState();
      if (!blob) return s.say(tr("The photo could not be taken."));
      const file = new File([blob], "vellixel-town.png", { type: "image/png" });
      // A phone offers its own list of apps to send the picture to.
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch((e: Error) => e.name !== "AbortError" && this.keepPhoto(file));
      this.keepPhoto(file);
    });
  }

  private keepPhoto(file: File): void {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    useIsland.getState().say(tr("Photo saved to your downloads."));
  }

  /** Part of the usual crowd that this device can carry. The number of residents has nothing to do with it. */
  /** What the last visit found out about this device. */
  private readonly learnt = this.memory();
  private ease = this.learnt.ease;
  private easeTop = 1;
  private slow = 16;
  private sinceEase = 0;
  private raised = false;
  /** 0 draws and lives in every frame, 1 lives in every other one, 2 draws larger points as well, 3 shows 30 even pictures a second. */
  private effort = this.learnt.effort;
  /** The tests count people on machines without a graphics card. */
  private get weighs(): boolean {
    return WEIGHS;
  }
  private memory(): { ease: number; effort: number } {
    const phone = matchMedia("(pointer: coarse)").matches;
    if (!WEIGHS) return { ease: 1, effort: 0 };
    const { ease, effort, at } = readPrefs("speed");
    // Now and then it tries again whether more is possible.
    if (typeof ease !== "number" || typeof effort !== "number" || typeof at !== "number" || Date.now() - at > 3 * 864e5) return { ease: phone ? 0.7 : 1, effort: phone ? 1 : 0 };
    return { ease: Math.max(0.4, Math.min(1, ease)), effort: Math.max(0, Math.min(3, Math.round(effort))) };
  }
  private learn(): void {
    const size = this.effort > 1 && !useOptions.getState().sharp && (window.devicePixelRatio || 1) >= 2 ? 2 : 1;
    if (grain.size !== size) {
      grain.size = size;
      this.resize();
    }
    writePrefs("speed", { ease: this.ease, effort: this.effort, at: Date.now() });
  }
  /** Less is done while the picture stutters: fewer people come out, then the island lives in every other frame, then the points get larger. More people come back when it has run smoothly for a while. */
  private weigh(ms: number): void {
    const { ready, steady, curtain } = useIsland.getState();
    if (!WEIGHS || !ready || steady || curtain || ms > 400) return;
    const { rate } = useOptions.getState();
    const goal = Math.max(1000 / 60, 1000 / (rate || (this.effort === 3 ? 30 : 60)));
    this.slow += (ms - this.slow) * 0.03;
    this.sinceEase += ms / 1000;
    if (this.slow > goal * 1.35 && this.sinceEase > 2 && (this.ease > 0.4 || this.effort < 3)) {
      if (this.effort < 1) this.effort = 1;
      else if (this.ease > 0.4) this.ease = Math.max(0.4, this.ease - 0.15);
      else this.effort++;
      // What was too much a moment ago is not tried again.
      if (this.raised) this.easeTop = this.ease;
      [this.sinceEase, this.raised] = [0, false];
      this.slow = goal;
      this.learn();
    } else if (this.slow < goal * 1.12 && this.sinceEase > 12 && this.ease < this.easeTop) {
      this.ease = Math.min(this.easeTop, this.ease + 0.1);
      [this.sinceEase, this.raised] = [0, true];
      this.learn();
    } else if (this.sinceEase > 20) this.raised = false;
    this.walkers.share = this.ease;
  }

  private rested = 0;
  /** One step of the island. False when nothing has to be drawn. */
  private tick(dt: number): boolean {
    const { inbox, set } = useIsland.getState();
    if (inbox.length) {
      set({ inbox: [] });
      for (const c of inbox) if (!this.fair?.run(c) && !this.mayor?.run(c) && !this.calendar?.run(c)) this.run(c);
    }
    // The game with the beast asks for a steady hand and a steady picture, so the island behind it rests.
    if (!useIsland.getState().steady) this.rested = 0;
    else if (++this.rested > 3) return false;
    const { rate, notes } = useOptions.getState();
    const most = rate || (this.effort === 3 ? 30 : 0);
    if (this.app.ticker.maxFPS !== most) this.app.ticker.maxFPS = most;
    // Where time is short, the island takes a step in every other frame, and the frame between only follows the view.
    this.owed += dt;
    this.resting = this.weighs && this.effort > 0 && this.effort < 3 && !this.resting && useIsland.getState().ready;
    if (this.resting) return this.between(dt);
    const own = dt;
    dt = Math.min(0.1, this.owed);
    this.owed = 0;
    this.frame++;
    this.notes.quiet = !notes;
    this.sky.update(dt, useIsland.getState());
    const s = useIsland.getState();
    const live = frozen(s) ? 0 : dt;
    this.time += live;
    const { cam } = this;
    cam.glide(own);
    if (cam.widest !== this.drawnAt) this.resizeLow();
    this.clock += dt;
    this.workDt = s.still ? 1e3 : dt * (1 + s.speed * 0.3);
    this.works.step(this.workDt);
    const { arrows } = this.controls!;
    if (this.mayor && (this.controls!.moved || arrows.x || arrows.y || (this.lastZoom && this.lastZoom !== s.zoom && s.ready))) this.mayor.town.seen.moved = true;
    this.lastZoom = s.zoom;
    this.follows(s);
    // The view moves in every frame, by the time of that frame.
    this.steer(own);
    if (this.sortAt && performance.now() > this.sortAt) this.sort();
    if ((s.season === "winter") !== this.winter) {
      this.winter = !this.winter;
      this.art.load(this.list.map((a) => this.wear(a.o)));
      // Trees lose and find their leaves one after another.
      const now = performance.now();
      this.turning = s.still || !s.ready ? now : now + TURN * 1000;
      for (const a of this.list) a.turnAt = now + Math.random() * (this.turning - now);
    }
    if (this.turning) {
      const now = performance.now();
      for (const a of this.list) {
        if (a.winter === this.winter || a.turnAt > now) continue;
        a.winter = this.winter;
        if (BARE.includes(a.o.key) || a.o.key === "nature.flowers") this.dress(a);
      }
      if (now > this.turning) this.turning = 0;
    }
    this.streamChunks();
    this.stroll(live, s);
    this.live(dt, s);
    this.chatter(dt, s);
    if (live) this.movePetals(live, s);
    this.look(s, dt);
    this.zone.step(dt, s.still);
    this.draw();
    this.passed = 0;
    this.moved();
    if (this.frame % 4 === 0) this.art.send(this.app.renderer);
    const { left, top, w, h } = cam;
    this.drawOverlay(s.showDepth && s.ready, left, top, w, h);
    return true;
  }

  /** Time that the island has not lived through yet. */
  private owed = 0;
  private resting = false;
  private sight = "";
  /** Whether the view is another one than in the last picture. */
  private moved(): boolean {
    const { left, top, scale } = this.cam;
    const now = `${left.toFixed(2)} ${top.toFixed(2)} ${scale}`;
    if (now === this.sight) return false;
    this.sight = now;
    return true;
  }
  /** A frame in which only the view moves. */
  private between(dt: number): boolean {
    const { cam } = this;
    cam.glide(dt);
    if (cam.widest !== this.drawnAt) this.resizeLow();
    this.steer(dt);
    if (!this.moved()) return false;
    this.streamChunks();
    this.draw();
    return true;
  }
  /** Moves the view by keys, by the rim of the window, and to a place that was asked for. */
  private steer(dt: number): void {
    const { cam } = this;
    const s = useIsland.getState();
    const arrows = this.controls!.arrows;
    const edge = this.controls!.edge();
    const [kx, ky] = [arrows.x + edge.x, arrows.y + edge.y];
    if (this.glide) {
      const t = s.still ? 1 : 1 - Math.exp(-5 * dt);
      const [dx, dy] = [this.glide.x - cam.x, this.glide.y - cam.y];
      cam.x += dx * t;
      cam.y += dy * t;
      if (Math.hypot(dx, dy) < 1 || kx || ky || cam.grabbed) this.glide = null;
    }
    if (cam.slack && !s.panel && !s.selected) cam.slack = 0;
    cam.move(dt, kx, ky, this.terrain);
    if (edge.x || edge.y) this.controls!.again();
  }

  private named = "";
  /** Names of roads and districts stand over the island. */
  private nameplates(): void {
    const list = useOptions.getState().names ? (this.mayor?.town.city.annals.signs ?? []) : [];
    const key = JSON.stringify(list);
    if (key !== this.named) {
      this.named = key;
      this.notes.signs(list.map((q) => ({ ...this.cornerAt(q.x, q.y), text: q.name, road: !!q.road })));
    }
  }

  /** All see-through pictures at once, because each load makes a page of its own. */
  /** Tunnels show while somebody works on them, erases, or looks through the houses. */
  private get digging(): boolean {
    const s = useIsland.getState();
    return s.clear || s.erasing || (!!s.item && DIGS.test(s.item));
  }
  private wasClear = false;
  private thinOut(s: IslandState): void {
    if (s.clear === this.wasClear) return;
    this.wasClear = s.clear;
    if (s.clear) this.art.load(this.nearby().filter((a) => this.inTheWay(a, s)).map((a) => ({ ...this.wear(a.o, a.winter), faint: true })));
  }

  private draw(): void {
    this.thinOut(useIsland.getState());
    const { left, top, w, h, scale } = this.cam;
    const { time, sky, each } = this;
    const s = useIsland.getState();
    // Counted in pixels of the low picture, which never reaches past the world.
    const ix = Math.max(0, Math.floor(left / each));
    const iy = Math.max(0, Math.floor(top / each));
    const [sx, sy] = s.still || !useOptions.getState().shake ? [0, 0] : this.spectacle.shake();
    this.root.position.set(sx - ix, sy - iy);
    this.root.scale.set(1 / each);
    for (const a of this.nearby()) {
      const e = a.worn.extent;
      const [x, y] = [a.x + e.x, a.y + e.y - a.stand.lift];
      // From very far, small things are less than a pixel.
      const seen = !a.gone && (this.digging || !isTube(a.o.key)) && !this.parade.adopted.has(a.o.id) && !(each > 2 && a.art.reach.h < 15) && x < left + w && x + e.w > left && y < top + h && y + e.h > top;
      a.node.visible = seen;
      if (seen) {
        const faint = this.inTheWay(a, s);
        if (faint !== !!a.faint) {
          a.faint = faint;
          this.dress(a);
        }
      }
      if (a.shadow) a.shadow.visible = seen;
      for (const g of a.glows) g.visible = seen;
      if (this.works.busy(a.o.id) && this.works.dress(a, this.workDt)) continue;
      const { frames, sprite } = a.worn;
      // Seen from far away, the wind moves things a few at a time.
      if (!seen || frames.length < 2 || (each > 1 && !a.walker && (this.frame + a.o.id) % 8)) continue;
      const idle = sprite.idle ?? frames.length;
      const f =
        a.walker && a.walker.to !== null && idle < frames.length
          ? idle + (Math.floor(a.walker.run / 4) % (frames.length - idle))
          : sprite.fps
            ? Math.floor(time * sprite.fps + a.o.id * 0.37) % idle
            : windFrame(windAt(a.x, a.y, time, sky.wind), frames.length);
      if (a.node.texture !== frames[f]) a.node.texture = frames[f];
    }
    this.workDt = 0;
    this.nameplates();
    this.notes.place(this.cam);
    this.placeDraft();
    const { width, height } = this.app.renderer;
    this.pass.vec("uView", width, height, Math.round(left * scale), Math.round(top * scale));
    this.pass.vec("uCam", ix, iy, scale * each, each);
    this.pass.vec("uEdge", this.terrain.w, this.terrain.h, 0, 0);
    this.pass.vec("uSky", 8192 - Math.floor(time * (3 + sky.wind * 7)), 8192 - Math.floor(time * 2.5), sky.clouds, lampsOn(s.hour) ? 1 : 0);
    this.pass.vec("uFx", sky.rain, sky.snow * 0.5, time % 3600, 0);
    const { shown, strength } = this.zone;
    this.pass.vec("uZone", this.terrain.ox, this.terrain.oy, shown ? strength : 0, shown?.dim ?? 0);
    if (shown) this.pass.vec("uTint", shown.tint[0] / 255, shown.tint[1] / 255, shown.tint[2] / 255, 0);
    this.app.renderer.render({ container: this.root, target: this.low, clear: true, clearColor: [R.water[0] / 255, 0, 0, 1] });
  }

  private groundAt(px: number, py: number): number {
    const { x, y } = toTile(px, py, this.terrain);
    const n = this.world.size;
    return x < 0 || y < 0 || x >= n || y >= n ? 0 : this.world.level[Math.floor(y) * n + Math.floor(x)] * LEVEL_H;
  }

  private drawOverlay(show: boolean, left: number, top: number, w: number, h: number): void {
    if (!show) {
      this.overlay?.destroy();
      this.overlay = null;
      this.overlayAsked = false;
      return;
    }
    if (!this.overlay) {
      if (this.overlayAsked) return;
      this.overlayAsked = true;
      void import("./depthOverlay").then((m) => {
        if (!this.dead && this.overlayAsked && !this.overlay) this.overlay = new m.DepthOverlay(this.host);
      });
      return;
    }
    const now = performance.now();
    if (this.checkedAt < 0 || now - this.checkedAt > 1000) {
      this.checkedAt = now;
      // Read back the order Pixi really draws in, not the ranks it was given.
      const place = new Map(this.objects.children.map((c, i) => [c, i]));
      const drawn = new Float64Array(this.sorted.items.length);
      // Nobody is at the home of a walker who is out, so nothing there can be wrong.
      for (const a of this.list) drawn[a.index] = a.away ? NaN : place.get(a.node)!;
      this.depthErrors = this.sorted.errors(drawn);
      this.host.dataset.depthErrors = String(this.depthErrors.length);
    }
    const covers = [...this.chunks.values()].flatMap((c) => c.covers.map((k) => k.rect)).filter((r) => isSeen(r, left, top, w, h));
    this.host.dataset.covers = String(covers.length);
    this.overlay.draw({
      left,
      top,
      scale: this.cam.scale / ratio(),
      sorted: this.sorted,
      objects: this.list
        .filter((a) => a.node.visible && !a.away && isSeen(this.sorted.items[a.index].rect, left, top, w, h))
        .map((a) => ({ index: a.index, name: a.o.key, box: a.stand.box, lift: a.stand.lift })),
      covers,
      movers: [...this.petals.filter((p) => p.node.visible).map((p) => p.node.position), ...this.list.filter((a) => a.away && a.node.visible).map((a) => ({ x: a.x, y: a.y - a.stand.lift }))],
      errors: this.depthErrors,
      toPixel: (x, y) => toScreen(x, y, this.terrain),
    });
  }

  private movePetals(dt: number, s: IslandState): void {
    const trees = this.view.near.filter((a) => a.node.visible && (a.o.key === "tree.sakura" || (a.o.key === "tree.maple" && s.season === "autumn")));
    const active = useOptions.getState().petals && (s.season === "spring" || s.season === "autumn");
    for (const p of this.petals) {
      p.node.visible = active && p.z >= 0;
      if (!active) continue;
      if (p.rest > 0) {
        p.rest -= dt;
        if (p.rest > 0) continue;
        const tree = trees[Math.floor(Math.random() * trees.length)];
        if (!tree) {
          p.rest = 0.5;
          p.z = -1;
          continue;
        }
        if (p.z <= this.groundAt(p.x, p.y)) {
          p.x = tree.x + (Math.random() - 0.5) * 66;
          p.y = tree.y + (Math.random() - 0.3) * 22;
          p.z = tree.stand.lift + 38 + Math.random() * 28;
        }
      }
      const wind = windAt(p.x, p.y, this.time, this.sky.wind);
      p.x += (6 + wind * 34) * dt;
      p.y += (2 + wind * 6) * dt;
      p.z -= (9 - wind * 4) * dt;
      p.spin += (2 + wind * 6) * dt;
      const ground = this.groundAt(p.x, p.y);
      const landed = p.z <= ground;
      if (landed) {
        p.z = ground;
        p.rest = 2 + Math.random() * 3;
      }
      p.node.texture = this.petalFrames[landed ? 1 : Math.floor(p.spin) & 3];
      const at = { x: Math.round(p.x), y: Math.round(p.y - p.z) };
      p.node.position.set(at.x, at.y);
      const tile = toTile(p.x, p.y, this.terrain);
      const slot = this.sorted.slot(tile.x, tile.y, at.x + 1, at.y + 1, p.node.zIndex);
      if (slot !== p.node.zIndex) p.node.zIndex = slot;
    }
  }

  destroy(): void {
    if (this.dead) return;
    this.dead = true;
    this.controls?.destroy();
    this.editor?.destroy();
    this.mayor?.destroy();
    this.spectacle.clear();
    this.pool.destroy();
    this.notes?.destroy();
    this.overlay?.destroy();
    if (!this.started) return;
    useIsland.getState().set({ pack: null, chart: null, frames: null });
    this.app.ticker.stop();
    this.app.stage.removeChildren();
    this.textures.push(...this.spare, ...[...this.chunks.values()].map((c) => c.texture), ...[...this.thumbs.values()].map((t) => t.texture));
    this.pass.destroy();
    this.zone.destroy();
    this.root.destroy({ children: true });
    this.low.destroy(true);
    this.art.destroy();
    for (const t of this.textures) t.destroy(true);
    this.app.destroy(true, { children: true });
    useIsland.getState().set({ ready: false });
  }
}
