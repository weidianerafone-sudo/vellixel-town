import { Mesh, MeshGeometry, Shader, Texture, UniformGroup } from "pixi.js";
import { LUT_H, LUT_W, R } from "../art/palette";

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
uint mixed(int x, int y) {
  uint n = uint(x) * 374761393u + uint(y) * 668265263u;
  n = (n ^ (n >> 13u)) * 1274126177u;
  return n ^ (n >> 16u);
}
float rnd(int x, int y) { return float(mixed(x, y) & 65535u) / 65536.0; }
const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main() {
  ivec2 texel = ivec2(floor((floor(vUV * uView.xy) + uView.zw) / uCam.z));
  vec4 d = texelFetch(uWorld, texel, 0);
  ivec2 world = texel + ivec2(uCam.xy);
  // Zoomed out, only every second pixel is on screen, so the dither runs on what is left.
  ivec2 cell2 = uCam.z < 1.0 ? world >> 1 : world;
  float th = (B[(cell2.y & 3) * 4 + (cell2.x & 3)] + 0.5) / 16.0;
  int slot = int(d.r * 255.0 + 0.5);
  ivec2 cp = (world + ivec2(uSky.xy)) & ivec2(511, 255);
  float cloud = texelFetch(uClouds, cp, 0).r;
  int row = 0;
  if (d.g > 0.1 || cloud + (th - 0.5) * 0.03 < uSky.z) row = 1;
  if (uSky.w > 0.5 && d.b > th) row = 2;
  vec4 a = texelFetch(uLut, ivec2(slot, row * 2), 0);
  vec3 c = a.rgb;
  if (a.a > th) c = texelFetch(uLut, ivec2(slot, row * 2 + 1), 0).rgb;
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
  outColor = vec4(c, 1.0);
}`;

const WGSL = `
struct Globals { uProjectionMatrix: mat3x3<f32>, uWorldTransformMatrix: mat3x3<f32>, uWorldColorAlpha: vec4<f32>, uResolution: vec2<f32> }
struct Locals { uTransformMatrix: mat3x3<f32>, uColor: vec4<f32>, uRound: f32 }
struct Pass { uView: vec4<f32>, uCam: vec4<f32>, uSky: vec4<f32>, uFx: vec4<f32> }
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
struct VOut { @builtin(position) position: vec4<f32>, @location(0) vUV: vec2<f32> }
@vertex fn mainVert(@location(0) aPosition: vec2<f32>, @location(1) aUV: vec2<f32>) -> VOut {
  let m = globalUniforms.uProjectionMatrix * globalUniforms.uWorldTransformMatrix * localUniforms.uTransformMatrix;
  return VOut(vec4<f32>((m * vec3<f32>(aPosition, 1.0)).xy, 0.0, 1.0), aUV);
}
@fragment fn mainFrag(v: VOut) -> @location(0) vec4<f32> {
  var B = array<f32, 16>(0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  let p = passUniforms;
  let texel = vec2<i32>(floor((floor(v.vUV * p.uView.xy) + p.uView.zw) / p.uCam.z));
  let d = textureLoad(uWorld, texel, 0);
  let world = texel + vec2<i32>(p.uCam.xy);
  let cell2 = select(world, world >> vec2<u32>(1u, 1u), p.uCam.z < 1.0);
  let th = (B[(cell2.y & 3) * 4 + (cell2.x & 3)] + 0.5) / 16.0;
  let slot = i32(d.r * 255.0 + 0.5);
  let cp = (world + vec2<i32>(p.uSky.xy)) & vec2<i32>(511, 255);
  let cloud = textureLoad(uClouds, cp, 0).r;
  var row = 0;
  if (d.g > 0.1 || cloud + (th - 0.5) * 0.03 < p.uSky.z) { row = 1; }
  if (p.uSky.w > 0.5 && d.b > th) { row = 2; }
  let a = textureLoad(uLut, vec2<i32>(slot, row * 2), 0);
  var c = a.rgb;
  if (a.a > th) { c = textureLoad(uLut, vec2<i32>(slot, row * 2 + 1), 0).rgb; }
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
  return vec4<f32>(c, 1.0);
}`;

export const CLOUD_W = 512;
export const CLOUD_H = 256;

/** Turns slots into colours, adds cloud and lamp light, dithers and upscales by a whole number. */
export class FinalPass {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  readonly uniforms: UniformGroup;

  constructor(world: Texture, lut: Texture, clouds: Texture) {
    this.uniforms = new UniformGroup({
      uView: { value: new Float32Array(4), type: "vec4<f32>" },
      uCam: { value: new Float32Array(4), type: "vec4<f32>" },
      uSky: { value: new Float32Array(4), type: "vec4<f32>" },
      uFx: { value: new Float32Array(4), type: "vec4<f32>" },
    });
    const shader = Shader.from({
      gl: { vertex: VERT_GL, fragment: FRAG_GL },
      gpu: { vertex: { source: WGSL, entryPoint: "mainVert" }, fragment: { source: WGSL, entryPoint: "mainFrag" } },
      resources: { passUniforms: this.uniforms, uWorld: world.source, uLut: lut.source, uClouds: clouds.source },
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

  vec(name: "uView" | "uCam" | "uSky" | "uFx", x: number, y: number, z: number, w: number): void {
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
