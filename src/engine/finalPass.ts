import { Mesh, MeshGeometry, Shader, Texture, UniformGroup } from "pixi.js";
import { LEVEL_H } from "../art/iso";
import { glint, LUT_H, LUT_W, R } from "../art/palette";
import { MAX_LEVEL } from "../world/types";

/** Palette slots for falling rain and snow. */
const RAIN = R.tile[4];
const FLAKE = R.plaster[3];

const VERT_GL = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vUV = aUV;
}`;

const FRAG_GL = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uWorld;
uniform sampler2D uLut;
uniform sampler2D uClouds;
uniform vec4 uView;
uniform vec4 uCam;
uniform vec4 uSky;
uniform vec4 uFx;
uniform vec4 uEdge;
uniform vec4 uZone;
uniform vec4 uTint;
uniform sampler2D uReach;
uint mixed(int x, int y) {
  uint n = uint(x) * 374761393u + uint(y) * 668265263u;
  n = (n ^ (n >> 13u)) * 1274126177u;
  return n ^ (n >> 16u);
}
float rnd(int x, int y) { return float(mixed(x, y) & 65535u) / 65536.0; }
const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
// The pattern repeats after 512 pixels, which shows from far away, so it is laid over a slanted copy of itself.
float cloud(ivec2 p) {
  float a = texelFetch(uClouds, p & ivec2(511, 255), 0).r;
  float b = texelFetch(uClouds, ivec2(p.x - (p.y >> 2) + 211, p.y + (p.x >> 3) + 97) & ivec2(511, 255), 0).r;
  return (a + b - 1.0) * 0.7 + 0.5;
}
int zoneAt(ivec2 t) {
  ivec2 n = textureSize(uReach, 0);
  return t.x < 0 || t.y < 0 || t.x >= n.x || t.y >= n.y ? 0 : int(texelFetch(uReach, t, 0).r * 255.0 + 0.5);
}
// The zone of a service: soft inside with a clear rim, and the land around it goes a little dark.
vec3 zoned(vec3 c, ivec2 world, float each) {
  ivec2 n = textureSize(uReach, 0);
  vec2 p = vec2(world) + 0.5 - uZone.xy;
  vec2 t = vec2(0.0);
  for (int l = ${MAX_LEVEL}; l >= 0; l--) {
    float y = p.y + float(l) * ${LEVEL_H.toFixed(1)};
    t = vec2(y / 16.0 + p.x / 32.0, y / 16.0 - p.x / 32.0);
    ivec2 k = ivec2(floor(t));
    if (k.x >= 0 && k.y >= 0 && k.x < n.x && k.y < n.y && int(texelFetch(uReach, k, 0).g * 255.0 + 0.5) >= l) break;
  }
  ivec2 k = ivec2(floor(t));
  vec2 f = t - floor(t);
  int v = zoneAt(k);
  int rim = 0;
  float thin = 0.1 * each;
  bool grid = false;
  for (int s = 0; s < 4; s++) {
    float far = s == 0 ? f.x : s == 1 ? 1.0 - f.x : s == 2 ? f.y : 1.0 - f.y;
    ivec2 to = s == 0 ? ivec2(-1, 0) : s == 1 ? ivec2(1, 0) : s == 2 ? ivec2(0, -1) : ivec2(0, 1);
    if (far >= thin * 1.5) continue;
    int w = zoneAt(k + to);
    if (v >= 2 && w < 2) rim = max(rim, 3);
    if (v == 2 && w == 3) rim = max(rim, 2);
    if (v == 1 && w == 0 && far < thin) rim = max(rim, 1);
    if (s % 2 == 0 && far < thin * 0.65) grid = true;
  }
  vec3 tint = uTint.rgb;
  vec3 pale = mix(tint, vec3(1.0, 0.97, 0.9), 0.55);
  float dim = uZone.w;
  vec3 z = c * (1.0 - dim);
  if (v == 1) z = mix(c * (1.0 - dim * 0.45), tint, 0.12);
  if (v == 2) z = mix(c, tint, grid && each < 2.0 ? 0.36 : 0.2);
  if (v == 3) z = mix(c, tint, ((world.x + world.y * 2) & 15) < 6 ? 0.42 : 0.14);
  if (rim == 1) z = mix(z, tint, 0.5);
  if (rim == 2) z = mix(z, pale, 0.6);
  if (rim == 3) z = mix(z, pale, 0.92);
  return mix(c, z, uZone.z);
}
vec3 colour(vec2 at) {
  // Far out, one pixel of the low picture stands for a square of the world.
  ivec2 cell2 = ivec2(floor((at + uView.zw) / uCam.z));
  int each = int(uCam.w);
  ivec2 world = cell2 * each;
  ivec2 texel = cell2 - ivec2(uCam.xy);
  ivec2 size = textureSize(uWorld, 0);
  float th = (B[(cell2.y & 3) * 4 + (cell2.x & 3)] + 0.5) / 16.0;
  vec4 d = texelFetch(uWorld, clamp(texel, ivec2(0), size - 1), 0);
  int slot = int(d.r * 255.0 + 0.5);
  // Beyond the end of the world the sea goes on, with the cloud pattern as its drifts.
  ivec2 rim = min(world, ivec2(uEdge.xy) - world);
  if (min(rim.x, rim.y) < 0) d = vec4(0.0);
  if (min(rim.x, rim.y) < int(th * 320.0) && (d.a == 0.0 || slot == ${R.water[1]} || (slot >= ${glint(0, 0)} && slot < ${glint(2, 0)}))) slot = cloud(world) + th * 0.035 > 0.53 ? ${R.water[1]} : ${R.water[0]};
  int row = 0;
  if (d.g > 0.1 || cloud(world + ivec2(uSky.xy)) + (th - 0.5) * 0.03 < uSky.z) row = 1;
  if (uSky.w > 0.5 && d.b > th) row = 2;
  vec4 a = texelFetch(uLut, ivec2(slot, row * 2), 0);
  vec3 c = a.rgb;
  if (a.a > th) c = texelFetch(uLut, ivec2(slot, row * 2 + 1), 0).rgb;
  if (uZone.z > 0.0) c = zoned(c, world, uCam.w);
  float t = uFx.z;
  if (uFx.x > 0.0) {
    int col = world.x - (world.y >> 2);
    float y = float(world.y) - t * (300.0 + 120.0 * rnd(col, 1));
    int cell = int(floor(y / 84.0));
    if (y - float(cell) * 84.0 < 5.0 + 5.0 * rnd(col, 2) && rnd(col, cell + 7000) < uFx.x * 0.085) c = texelFetch(uLut, ivec2(${RAIN}, 0), 0).rgb;
    ivec2 drop = ivec2(floor(vec2(world) / vec2(13.0, 7.0)));
    int beat = int(floor(t * 5.0 + rnd(drop.x, drop.y) * 9.0));
    if (rnd(drop.x + beat * 31, drop.y) < uFx.x * 0.05) {
      ivec2 at = world - drop * ivec2(13, 7) - ivec2(6, 4);
      if ((at.y == 0 && abs(at.x) == 2) || (at.y == -1 && abs(at.x) == 1)) c = texelFetch(uLut, ivec2(${RAIN}, 0), 0).rgb;
    }
  }
  if (uFx.y > 0.0) for (int k = 0; k < 3; k++) {
    float s = 21.0 + float(k) * 8.0;
    float y = float(world.y) - t * (13.0 + float(k) * 8.0);
    int row = int(floor(y / s));
    float x = float(world.x) - t * 5.0 - floor(sin(t * 0.9 + rnd(row, k) * 6.3) * 5.0);
    int col = int(floor(x / s));
    vec2 at = floor(vec2(x, y) - vec2(float(col), float(row)) * s) - floor(vec2(rnd(col, row + k * 999), rnd(col + 555, row + k * 999)) * (s - 2.0));
    float size = k == 2 ? 2.0 : 1.0;
    if (rnd(col + 77, row + k * 999) < uFx.y && at.x >= 0.0 && at.y >= 0.0 && at.x < size && at.y < size) c = texelFetch(uLut, ivec2(${FLAKE}, 0), 0).rgb;
  }
  return c;
}
void main() {
  vec2 at = floor(vUV * uView.xy);
  float z = uCam.z;
  if (z >= 2.0 || z == 1.0) outColor = vec4(colour(at + 0.5), 1.0);
  else {
    // Pixels do not fit the screen evenly here, so each one on screen is a mix.
    vec3 c = colour(at + vec2(0.25, 0.25)) + colour(at + vec2(0.75, 0.25)) + colour(at + vec2(0.25, 0.75)) + colour(at + vec2(0.75, 0.75));
    outColor = vec4(c / 4.0, 1.0);
  }
}`;

const WGSL = `
struct Globals { uProjectionMatrix: mat3x3<f32>, uWorldTransformMatrix: mat3x3<f32>, uWorldColorAlpha: vec4<f32>, uResolution: vec2<f32> }
struct Locals { uTransformMatrix: mat3x3<f32>, uColor: vec4<f32>, uRound: f32 }
struct Pass { uView: vec4<f32>, uCam: vec4<f32>, uSky: vec4<f32>, uFx: vec4<f32>, uEdge: vec4<f32>, uZone: vec4<f32>, uTint: vec4<f32> }
fn mixed(x: i32, y: i32) -> u32 {
  var n = bitcast<u32>(x) * 374761393u + bitcast<u32>(y) * 668265263u;
  n = (n ^ (n >> 13u)) * 1274126177u;
  return n ^ (n >> 16u);
}
fn rnd(x: i32, y: i32) -> f32 { return f32(mixed(x, y) & 65535u) / 65536.0; }
@group(0) @binding(0) var<uniform> globalUniforms: Globals;
@group(1) @binding(0) var<uniform> localUniforms: Locals;
@group(2) @binding(0) var<uniform> passUniforms: Pass;
@group(2) @binding(1) var uWorld: texture_2d<f32>;
@group(2) @binding(2) var uLut: texture_2d<f32>;
@group(2) @binding(3) var uClouds: texture_2d<f32>;
@group(2) @binding(4) var uReach: texture_2d<f32>;
struct VOut { @builtin(position) position: vec4<f32>, @location(0) vUV: vec2<f32> }
@vertex fn mainVert(@location(0) aPosition: vec2<f32>, @location(1) aUV: vec2<f32>) -> VOut {
  let m = globalUniforms.uProjectionMatrix * globalUniforms.uWorldTransformMatrix * localUniforms.uTransformMatrix;
  return VOut(vec4<f32>((m * vec3<f32>(aPosition, 1.0)).xy, 0.0, 1.0), aUV);
}
fn cloud(p: vec2<i32>) -> f32 {
  let a = textureLoad(uClouds, p & vec2<i32>(511, 255), 0).r;
  let b = textureLoad(uClouds, vec2<i32>(p.x - (p.y >> 2u) + 211, p.y + (p.x >> 3u) + 97) & vec2<i32>(511, 255), 0).r;
  return (a + b - 1.0) * 0.7 + 0.5;
}
fn zoneAt(t: vec2<i32>) -> i32 {
  let n = vec2<i32>(textureDimensions(uReach));
  if (t.x < 0 || t.y < 0 || t.x >= n.x || t.y >= n.y) { return 0; }
  return i32(textureLoad(uReach, t, 0).r * 255.0 + 0.5);
}
fn zoned(c: vec3<f32>, world: vec2<i32>, each: f32) -> vec3<f32> {
  let zone = passUniforms.uZone;
  let n = vec2<i32>(textureDimensions(uReach));
  let p = vec2<f32>(world) + 0.5 - zone.xy;
  var t = vec2<f32>(0.0);
  for (var l = ${MAX_LEVEL}; l >= 0; l--) {
    let y = p.y + f32(l) * ${LEVEL_H.toFixed(1)};
    t = vec2<f32>(y / 16.0 + p.x / 32.0, y / 16.0 - p.x / 32.0);
    let q = vec2<i32>(floor(t));
    if (q.x >= 0 && q.y >= 0 && q.x < n.x && q.y < n.y && i32(textureLoad(uReach, q, 0).g * 255.0 + 0.5) >= l) { break; }
  }
  let k = vec2<i32>(floor(t));
  let f = t - floor(t);
  let v = zoneAt(k);
  let thin = 0.1 * each;
  var fars = array<f32, 4>(f.x, 1.0 - f.x, f.y, 1.0 - f.y);
  var ways = array<vec2<i32>, 4>(vec2<i32>(-1, 0), vec2<i32>(1, 0), vec2<i32>(0, -1), vec2<i32>(0, 1));
  var rim = 0;
  var grid = false;
  for (var s = 0; s < 4; s++) {
    let far = fars[s];
    if (far >= thin * 1.5) { continue; }
    let w = zoneAt(k + ways[s]);
    if (v >= 2 && w < 2) { rim = max(rim, 3); }
    if (v == 2 && w == 3) { rim = max(rim, 2); }
    if (v == 1 && w == 0 && far < thin) { rim = max(rim, 1); }
    if (s % 2 == 0 && far < thin * 0.65) { grid = true; }
  }
  let tint = passUniforms.uTint.rgb;
  let pale = mix(tint, vec3<f32>(1.0, 0.97, 0.9), 0.55);
  let dim = zone.w;
  var z = c * (1.0 - dim);
  if (v == 1) { z = mix(c * (1.0 - dim * 0.45), tint, 0.12); }
  if (v == 2) { z = mix(c, tint, select(0.2, 0.36, grid && each < 2.0)); }
  if (v == 3) { z = mix(c, tint, select(0.14, 0.42, ((world.x + world.y * 2) & 15) < 6)); }
  if (rim == 1) { z = mix(z, tint, 0.5); }
  if (rim == 2) { z = mix(z, pale, 0.6); }
  if (rim == 3) { z = mix(z, pale, 0.92); }
  return mix(c, z, zone.z);
}
fn colour(at: vec2<f32>) -> vec3<f32> {
  var B = array<f32, 16>(0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  let p = passUniforms;
  let cell2 = vec2<i32>(floor((at + p.uView.zw) / p.uCam.z));
  let world = cell2 * i32(p.uCam.w);
  let texel = cell2 - vec2<i32>(p.uCam.xy);
  let size = vec2<i32>(textureDimensions(uWorld));
  let th = (B[(cell2.y & 3) * 4 + (cell2.x & 3)] + 0.5) / 16.0;
  var d = textureLoad(uWorld, clamp(texel, vec2<i32>(0, 0), size - vec2<i32>(1, 1)), 0);
  var slot = i32(d.r * 255.0 + 0.5);
  let rim2 = min(world, vec2<i32>(p.uEdge.xy) - world);
  let rim = min(rim2.x, rim2.y);
  if (rim < 0) { d = vec4<f32>(0.0); }
  if (rim < i32(th * 320.0) && (d.a == 0.0 || slot == ${R.water[1]} || (slot >= ${glint(0, 0)} && slot < ${glint(2, 0)}))) { slot = select(${R.water[0]}, ${R.water[1]}, cloud(world) + th * 0.035 > 0.53); }
  var row = 0;
  if (d.g > 0.1 || cloud(world + vec2<i32>(p.uSky.xy)) + (th - 0.5) * 0.03 < p.uSky.z) { row = 1; }
  if (p.uSky.w > 0.5 && d.b > th) { row = 2; }
  let a = textureLoad(uLut, vec2<i32>(slot, row * 2), 0);
  var c = a.rgb;
  if (a.a > th) { c = textureLoad(uLut, vec2<i32>(slot, row * 2 + 1), 0).rgb; }
  if (p.uZone.z > 0.0) { c = zoned(c, world, p.uCam.w); }
  let t = p.uFx.z;
  if (p.uFx.x > 0.0) {
    let col = world.x - (world.y >> 2u);
    let y = f32(world.y) - t * (300.0 + 120.0 * rnd(col, 1));
    let cell = i32(floor(y / 84.0));
    if (y - f32(cell) * 84.0 < 5.0 + 5.0 * rnd(col, 2) && rnd(col, cell + 7000) < p.uFx.x * 0.085) { c = textureLoad(uLut, vec2<i32>(${RAIN}, 0), 0).rgb; }
    let drop = vec2<i32>(floor(vec2<f32>(world) / vec2<f32>(13.0, 7.0)));
    let beat = i32(floor(t * 5.0 + rnd(drop.x, drop.y) * 9.0));
    if (rnd(drop.x + beat * 31, drop.y) < p.uFx.x * 0.05) {
      let at = world - drop * vec2<i32>(13, 7) - vec2<i32>(6, 4);
      if ((at.y == 0 && abs(at.x) == 2) || (at.y == -1 && abs(at.x) == 1)) { c = textureLoad(uLut, vec2<i32>(${RAIN}, 0), 0).rgb; }
    }
  }
  if (p.uFx.y > 0.0) {
    for (var k = 0; k < 3; k++) {
      let s = 21.0 + f32(k) * 8.0;
      let y = f32(world.y) - t * (13.0 + f32(k) * 8.0);
      let row = i32(floor(y / s));
      let x = f32(world.x) - t * 5.0 - floor(sin(t * 0.9 + rnd(row, k) * 6.3) * 5.0);
      let col = i32(floor(x / s));
      let at = floor(vec2<f32>(x, y) - vec2<f32>(f32(col), f32(row)) * s) - floor(vec2<f32>(rnd(col, row + k * 999), rnd(col + 555, row + k * 999)) * (s - 2.0));
      let size = select(1.0, 2.0, k == 2);
      if (rnd(col + 77, row + k * 999) < p.uFx.y && at.x >= 0.0 && at.y >= 0.0 && at.x < size && at.y < size) { c = textureLoad(uLut, vec2<i32>(${FLAKE}, 0), 0).rgb; }
    }
  }
  return c;
}
@fragment fn mainFrag(v: VOut) -> @location(0) vec4<f32> {
  let at = floor(v.vUV * passUniforms.uView.xy);
  let z = passUniforms.uCam.z;
  if (z >= 2.0 || z == 1.0) { return vec4<f32>(colour(at + vec2<f32>(0.5, 0.5)), 1.0); }
  let c = colour(at + vec2<f32>(0.25, 0.25)) + colour(at + vec2<f32>(0.75, 0.25)) + colour(at + vec2<f32>(0.25, 0.75)) + colour(at + vec2<f32>(0.75, 0.75));
  return vec4<f32>(c / 4.0, 1.0);
}`;

export const CLOUD_W = 512;
export const CLOUD_H = 256;

/** Turns slots into colours, adds cloud and lamp light, dithers and fits the picture to the screen. */
export class FinalPass {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  readonly uniforms: UniformGroup;

  constructor(world: Texture, lut: Texture, clouds: Texture, reach: Texture) {
    this.uniforms = new UniformGroup({
      uView: { value: new Float32Array(4), type: "vec4<f32>" },
      uCam: { value: new Float32Array(4), type: "vec4<f32>" },
      uSky: { value: new Float32Array(4), type: "vec4<f32>" },
      uFx: { value: new Float32Array(4), type: "vec4<f32>" },
      uEdge: { value: new Float32Array(4), type: "vec4<f32>" },
      uZone: { value: new Float32Array(4), type: "vec4<f32>" },
      uTint: { value: new Float32Array(4), type: "vec4<f32>" },
    });
    const shader = Shader.from({
      gl: { vertex: VERT_GL, fragment: FRAG_GL },
      gpu: { vertex: { source: WGSL, entryPoint: "mainVert" }, fragment: { source: WGSL, entryPoint: "mainFrag" } },
      resources: { passUniforms: this.uniforms, uWorld: world.source, uLut: lut.source, uClouds: clouds.source, uReach: reach.source },
    });
    const geometry = new MeshGeometry({
      positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    });
    this.mesh = new Mesh({ geometry, shader });
  }

  setWorld(world: Texture): void {
    this.mesh.shader!.resources.uWorld = world.source;
  }

  setReach(reach: Texture): void {
    this.mesh.shader!.resources.uReach = reach.source;
  }

  vec(name: "uView" | "uCam" | "uSky" | "uFx" | "uEdge" | "uZone" | "uTint", x: number, y: number, z: number, w: number): void {
    (this.uniforms.uniforms[name] as Float32Array).set([x, y, z, w]);
    this.uniforms.update();
  }

  destroy(): void {
    this.mesh.shader?.destroy(true);
    this.mesh.geometry.destroy(true);
    this.mesh.destroy();
  }
}

export const LUT_SIZE = [LUT_W, LUT_H] as const;
