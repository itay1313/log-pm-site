/**
 * The road itself: a straight city road in the evening, drawn live (three.js), with houses, shops, trees and lamps along
 * both sides and traffic on it. street.js drives down it with the scroll and stands the signs over it.
 *
 * Everything is built once and stands still; only the camera and the cars move, so a frame is one uniform and some
 * twenty draw calls, and the drive is as smooth as the scroll. The camera always looks straight down the road, so
 * a tree is a few flat cards one behind the other and a glow is a flat card too: nothing here ever turns.
 *
 * The world is in metres: x to the right, y up, the road runs to -z. LOG's language: night navy, warm windows, one thin
 * line weight, and orange only on what is planned: at every sign the plot across the road is a plan, and its building
 * goes up in thin orange lines as the drive gets there.
 */
import * as THREE from 'three';
import { color } from '../tokens/tokens.js';
import { EYE, STEP } from './road-plan.js';

const KERB = 6.3, WALL = 13.2; // half the road, and from the middle to the house fronts
const CROSS = [3, 13];        // the side street after a sign: from and to, past it
const PLOT = [17, 39];        // the planned building's plot, past the sign, on the right
const LAMPS = 29;             // between two lamps on one side; the other side's stand half way
const FLOOR = 3.3, SHOP = 4.5; // a storey, and the ground floor

const LIGHT = matchMedia('(max-width: 760px), (pointer: coarse)').matches;

/** A token as the numbers that go to the screen: this scene mixes its light in display values, with no conversion. */
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const mixed = (a, b, t) => rgb(a).lerp(rgb(b), t);

/** The same street on every visit. */
function dice(seed) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { of: (a, b) => a + (b - a) * next(), one: (list) => list[Math.floor(next() * list.length)], chance: (p) => next() < p };
}

/* ---------------------------------------------------------------- light and air, shared by everything */

const AIR = /* glsl */ `
  uniform vec3 uZenith, uLow, uGlow, uWarm;
  uniform float uTime;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  /** The evening sky in a direction: navy above, lighter over the roofs, and the city's own glow where the road ends. */
  vec3 air(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 c = mix(uLow, uZenith, 1.0 - exp(-h * 4.6));
    float g = exp(-(d.x * d.x * 9.0 + h * h * 42.0));
    return c + uGlow * g * 0.52;
  }
  vec3 haze(vec3 c, vec3 toP) {
    float d = length(toP);
    vec3 dir = toP / d;
    float k = 1.0 - exp(-pow(d * 0.0062, 1.55));
    return mix(c, air(vec3(dir.x, max(dir.y, 0.0) * 0.35, dir.z)), k);
  }
  /** What the street lamps give a point: they stand every ${LAMPS} m on each side, the two sides half a step apart. */
  float lamp(vec3 p, float side) {
    float z = mod(p.z + side * ${(LAMPS / 4).toFixed(2)}, ${LAMPS.toFixed(1)}) - ${(LAMPS / 2).toFixed(2)};
    vec3 d = vec3(p.x - side * 5.3, p.y - 8.2, z);
    float under = smoothstep(8.6, 5.0, p.y);
    return under * 46.0 / (30.0 + dot(d, d) * dot(d, d) * 0.022 + d.x * d.x * 0.6);
  }
  float lamps(vec3 p) { return lamp(p, 1.0) + lamp(p, -1.0); }
  /** A band between a and b along x, as wide as it is on the screen: no shimmer however far it is. */
  float band(float x, float a, float b, float w) { return clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0); }
`;

const PLACE = /* glsl */ `
  varying vec3 vP;
  vec4 place(vec3 local) { vec4 w = modelMatrix * instanceMatrix * vec4(local, 1.0); vP = vec3(w.x, abs(w.y), w.z); return projectionMatrix * viewMatrix * w; } // the mirrored street is lit as the street is
`;

/* ---------------------------------------------------------------- the houses */

const HOUSE_V = /* glsl */ `
  attribute vec4 aHouse; // seed, bay width, how much of it is lit, 1 with shops on the ground
  attribute vec3 aSize;
  varying vec3 vN, vL, vS; varying vec4 vH;
  ${PLACE}
  void main() {
    vN = normal; vS = aSize; vH = aHouse;
    vL = (position + vec3(0.5, 0.0, 0.5)) * aSize; // metres from the house's own corner
    gl_Position = place(position);
  }
`;
const HOUSE_F = /* glsl */ `
  uniform vec3 uWall, uWallLit, uGlass, uIn, uInWhite, uInCool;
  varying vec3 vP, vN, vL, vS; varying vec4 vH;
  ${AIR}
  void main() {
    vec3 to = vP - cameraPosition;
    bool side = abs(vN.x) > 0.5, roof = vN.y > 0.5;
    float u = side ? vL.z : vL.x, v = vL.y, wide = side ? vS.z : vS.x;
    float seed = vH.x;
    vec3 wall = mix(uWall, uWallLit, 0.25 + 0.75 * fract(seed * 7.13));
    // The sky's last light from above, the lamps' from the street; a wall across the road's line gets less of both.
    float warm = lamps(vP), face = smoothstep(0.42, 0.7, abs(normalize(to).x * vN.x + normalize(to).z * vN.z)); // things inside show only where the wall faces the drive
    vec3 c = wall * (side ? 0.66 : 0.5) * (0.72 + 0.5 * clamp(v / 26.0, 0.0, 1.0)) * (0.94 + 0.12 * noise(vec2(u, v) * 1.7)) + uWarm * wall * (warm * (side ? 1.7 : 0.8) + 0.16 * exp(-v * 0.22));

    if (!roof) {
      float shop = vH.w > 0.5 ? ${SHOP.toFixed(1)} : 0.6;
      float n = max(1.0, floor(wide / vH.y + 0.5)), bay = wide / n;
      float fu = fwidth(u) / bay + 1e-4;
      if (v > shop) {
        float fv0 = (v - shop) / ${FLOOR.toFixed(1)}, row = floor(fv0), fv = fract(fv0), wv = fwidth(fv0) + 1e-4;
        float bu = u / bay, col = floor(bu), x = fract(bu);
        // Three kinds of house: single windows, wide windows with a pier between them, and glass from side to side.
        float kind = fract(seed * 3.71);
        vec2 ex = kind < 0.4 ? vec2(0.26, 0.74) : kind < 0.8 ? vec2(0.12, 0.88) : vec2(0.04, 0.96);
        vec2 ey = kind < 0.4 ? vec2(0.3, 0.8) : vec2(0.16, 0.84);
        float win = band(x, ex.x, ex.y, fu) * band(fv, ey.x, ey.y, wv);
        float frame = win * (1.0 - band(x, ex.x + 0.02, 0.49, fu) - band(x, 0.51, ex.y - 0.02, fu)) * smoothstep(0.07, 0.015, fu);
        float id = hash(vec2(col + seed * 91.0, row + seed * 37.0 + (side ? 0.0 : 50.0)));
        float on = step(1.0 - vH.z, id), tone = fract(id * 57.3), dim = 0.45 + 0.55 * fract(id * 23.7);
        vec3 room = mix(uIn, uInWhite, tone * tone); room = tone > 0.93 ? uInCool : room;
        room *= dim * (0.72 + 0.4 * smoothstep(ey.x, ey.y, fv));                     // the lamp hangs from the ceiling
        room *= 1.0 - 0.45 * face * step(0.62, fract(id * 11.3)) * step(x, mix(ex.x, ex.y, 0.45)); // a curtain
        vec3 dark = uGlass * (0.5 + 0.5 * clamp(v / 30.0, 0.0, 1.0)) + uWarm * warm * 0.06;
        c = mix(c, mix(dark, room, on), win);
        c = mix(c, wall * 0.5, frame * 0.6);
        c *= 1.0 - 0.3 * band(fv, 0.0, 0.05, wv);                                      // the shadow under each floor's edge
        c += uIn * on * 0.05 * smoothstep(0.35, 0.0, abs(fv - 0.88)) * (1.0 - win);     // light on the ceiling's edge
        if (v > vS.y - 1.1) c = wall * (side ? 0.6 : 0.42);                            // the parapet
      } else if (vH.w < 0.5) c = wall * 0.4 + uWarm * wall * warm;
      else {
        // The ground floor: shops, two bays each. Some are closed.
        float s = floor(u / (bay * 2.0)), x = fract(u / (bay * 2.0)), id = hash(vec2(s + seed * 17.0, seed * 5.0));
        float w2 = fu * 0.5, y = v / ${SHOP.toFixed(1)}, wy = fwidth(y) + 1e-4;
        float glass = band(x, 0.05, 0.95, w2) * band(y, 0.08, 0.7, wy);
        float bars = 1.0 - band(fract(x * 4.0), 0.03, 0.97, w2 * 4.0) * band(y, 0.1, 0.68, wy);
        float open = step(0.24, id);
        vec3 room = mix(uIn, mix(uInWhite, uInCool, step(0.8, fract(id * 5.7))), 0.35 + 0.65 * fract(id * 9.1));
        // Inside: a wall that takes the lamps under the ceiling, and a low counter across some of the windows.
        float counter = step(0.45, fract(id * 13.0)) * band(y, 0.0, 0.27, wy) * face;
        room *= (0.7 + 0.42 * smoothstep(0.1, 0.62, y)) * (1.0 - 0.26 * counter) * (0.7 + 0.3 * fract(id * 31.0));
        room += uIn * 0.4 * exp(-pow((y - 0.63) * 26.0, 2.0)) * (0.4 + 0.6 * exp(-pow((fract(u * 0.7) - 0.5) * 7.0, 2.0)));
        c = mix(c, mix(uGlass * 0.55 + uWarm * warm * 0.05, room, open), glass);
        c = mix(c, wall * 0.35, glass * bars * smoothstep(0.06, 0.012, w2 * 4.0) * 0.8);
        float board = band(x, 0.07, 0.93, w2) * band(y, 0.75, 0.9, wy);                 // the shop's board over its window
        c = mix(c, mix(wall * 0.6, mix(uInWhite, uInCool, step(0.7, fract(id * 3.3))) * 0.5, open * step(0.45, fract(id * 77.0))), board);
      }
    }
    gl_FragColor = vec4(haze(c, to), 1.0);
  }
`;

/* What stands out of the houses: floors of balconies and their fronts, awnings, water tanks on the roofs. */
const PART_V = /* glsl */ `
  attribute vec4 aTint; // colour, and how much it shines by itself
  varying vec3 vN; varying vec4 vT; varying float vY;
  ${PLACE}
  void main() { vN = normalize(mat3(instanceMatrix) * normal); vT = aTint; vY = position.y; gl_Position = place(position); }
`;
const PART_F = /* glsl */ `
  varying vec3 vP, vN; varying vec4 vT; varying float vY;
  ${AIR}
  void main() {
    float up = vN.y > 0.5 ? 1.0 : vN.y < -0.5 ? 0.5 : abs(vN.x) > 0.5 ? 0.72 : 0.5;
    vec3 c = vT.rgb * up * 0.8 + uWarm * vT.rgb * lamps(vP) * (1.7 - up * 0.5) + vT.rgb * uWarm * vT.a;
    gl_FragColor = vec4(haze(c, vP - cameraPosition), 1.0);
  }
`;

/* ---------------------------------------------------------------- the ground */

const GROUND_V = /* glsl */ `varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GROUND_F = /* glsl */ `
  uniform sampler2D uMirror; uniform vec2 uWindow; uniform vec3 uRoad, uPave, uPaint;
  varying vec3 vP;
  ${AIR}
  /** The street upside down, as wet asphalt holds it: smeared towards the viewer and broken by the grain. */
  vec3 mirror(vec2 at, float rough) {
    vec3 s = vec3(0.0); float w = 0.0;
    for (int i = 0; i < 5; i++) {
      float t = float(i) / 4.0, g = 1.0 - t * 0.75;
      s += texture2D(uMirror, at + vec2(0.0, (t - 0.18) * rough)).rgb * g; w += g;
    }
    return s / w;
  }
  void main() {
    vec3 to = vP - cameraPosition;
    float d = length(to), ax = abs(vP.x), wx = fwidth(vP.x) + 1e-4, wz = fwidth(vP.z) + 1e-4;
    float along = mod(-vP.z, ${STEP.toFixed(1)});            // from the last sign on
    float inCross = band(along, ${CROSS[0].toFixed(1)}, ${CROSS[1].toFixed(1)}, wz);
    float road = max(1.0 - step(${KERB.toFixed(1)}, ax), inCross);
    float near = smoothstep(70.0, 6.0, d);
    float grain = noise(vP.xz * 7.0) * 0.6 + noise(vP.xz * 23.0) * 0.4;
    float wet = noise(vP.xz * vec2(0.5, 0.16) + 9.0);
    float warm = lamps(vP);

    vec3 c = uRoad * (0.9 + (grain - 0.5) * 0.34 * near) * (1.0 - 0.16 * band(mod(ax, 3.1), 0.7, 2.4, 0.7) * road);
    // Pavement: slabs, and a kerb that takes the light.
    vec2 slab = abs(fract(vP.xz / vec2(0.9, 0.9)) - 0.5);
    float joint = 1.0 - smoothstep(0.0, 0.03 + max(wx, wz), 0.5 - max(slab.x, slab.y));
    vec3 pave = uPave * (0.95 + (hash(floor(vP.xz / 0.9)) - 0.5) * 0.16 * near) * (1.0 - joint * 0.35 * smoothstep(40.0, 8.0, d));
    c = mix(pave, c, road);
    c = mix(c, uPave * 1.28, band(ax, ${KERB.toFixed(1)}, ${(KERB + 0.22).toFixed(2)}, wx) * (1.0 - inCross));

    // Paint: the dashes down the middle, the thin edges, and a crossing before every side street.
    float dash = band(mod(vP.z, 9.0), 0.0, 3.6, wz) * band(ax, -1.0, 0.085, wx);
    float edge = band(ax, 5.62, 5.74, wx);
    float zebra = band(along, -0.6, 2.6, wz) * band(ax, 0.0, 5.3, wx) * band(fract(vP.x / 1.1 + 0.25), 0.0, 0.5, wx / 1.1);
    float paint = max(max(dash, edge * 0.55) * (1.0 - inCross) * (1.0 - step(along, 3.0)), zebra * 0.8);
    paint *= 0.82 + 0.3 * (grain - 0.4) * near;
    c = mix(c, uPaint * 0.62, paint * road);

    c += uWarm * (c * 1.5 + 0.045) * warm;                                             // the lamps' pools
    float shops = smoothstep(7.4, 0.0, ${WALL.toFixed(1)} - ax) * step(ax, ${WALL.toFixed(1)}) * (0.35 + 0.65 * noise(vec2(vP.z * 0.14, sign(vP.x) * 7.0))) * (1.0 - inCross);
    c += uWarm * shops * (0.1 + pave * 0.7) * (1.0 - road);                            // the shops' light on the pavement

    float graze = pow(1.0 - clamp(-to.y / d, 0.0, 1.0), 5.0);
    float shine = (0.1 + 0.62 * graze) * mix(0.45, 1.0, wet) * mix(0.3, 1.0, road);
    vec2 at = gl_FragCoord.xy / uWindow + vec2((grain - 0.5) * 0.006, 0.0);
    c = c * (1.0 - shine * 0.45) + mirror(at, 0.05 + 0.05 * wet) * shine * (1.0 - paint * 0.5);
    gl_FragColor = vec4(haze(c, to), 1.0);
  }
`;

/* ---------------------------------------------------------------- cards: trees and glows */

const TREE_V = /* glsl */ `
  attribute vec2 aLeaf; varying vec2 vUv; varying vec2 vLeaf; uniform float uTime;
  ${PLACE}
  void main() {
    vUv = uv; vLeaf = aLeaf;
    vec3 p = position; p.x += sin(uTime * 0.7 + aLeaf.y * 60.0) * 0.007 * p.y;
    gl_Position = place(p);
    // The loose crowns make a near tree full. Far away and in the wet road nobody sees them, so they aren't drawn there.
    if (aLeaf.x > 0.45 && (modelMatrix[1][1] < 0.0 || gl_Position.w > 85.0)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const TREE_F = /* glsl */ `
  uniform sampler2D uLeaves; uniform vec3 uTree, uTreeLit;
  varying vec3 vP; varying vec2 vUv, vLeaf;
  ${AIR}
  void main() {
    vec4 t = texture2D(uLeaves, vec2((vUv.x * 0.98 + 0.01) * 0.25 + floor(vLeaf.x * 4.0) * 0.25, vUv.y));
    if (t.a < 0.4) discard;
    // Lit from under by the lamps, from above by what is left of the day.
    vec3 leaf = mix(mix(uTree, uTreeLit, t.r), uTree * 0.55, t.b);
    vec3 c = leaf * (0.3 + 0.42 * t.r) * vLeaf.y;
    c += uWarm * leaf * lamps(vec3(vP.x, min(vP.y, 5.2), vP.z)) * (0.25 + 0.75 * t.g * t.g) * smoothstep(9.0, 3.0, vP.y) * 1.15;
    gl_FragColor = vec4(haze(c, vP - cameraPosition), 1.0);
  }
`;
const GLOW_V = /* glsl */ `
  attribute vec4 aGlow; varying vec2 vUv; varying vec4 vG; varying vec3 vP;
  void main() {
    vUv = uv * 2.0 - 1.0; vG = aGlow;
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const GLOW_F = /* glsl */ `
  varying vec2 vUv; varying vec4 vG; varying vec3 vP;
  void main() {
    float r = length(vUv), d = length(vP - cameraPosition);
    float a = exp(-r * r * 7.0) * 0.34 + exp(-r * r * 90.0) * 0.9;
    a *= smoothstep(1.0, 0.7, r) * vG.a * exp(-pow(d * 0.0052, 1.6)) * smoothstep(1.5, 9.0, d);
    gl_FragColor = vec4(vG.rgb * a, a);
  }
`;

/* ---------------------------------------------------------------- the planned house, and the cars */

const PLAN_F = /* glsl */ `
  uniform vec3 uWorks; uniform float uAt;
  varying vec3 vP, vN, vL, vS; varying vec4 vH; // vH: its sign, bay width
  ${AIR}
  void main() {
    // It goes up as the drive comes to its sign, a floor at a time.
    float t = clamp((uAt - vH.x + 0.78) / 0.62, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    float top = floor(t * vS.y / ${FLOOR.toFixed(1)} + 0.001) * ${FLOOR.toFixed(1)};
    if (vL.y > top + 0.02 || t <= 0.0) discard;
    bool side = abs(vN.x) > 0.5, flat_ = abs(vN.y) > 0.5;
    if (flat_ && vN.y < 0.0) discard;
    float u = side ? vL.z : vL.x, wide = side ? vS.z : vS.x, bay = wide / max(1.0, floor(wide / vH.y + 0.5));
    float pu = fwidth(u) + 1e-4, pv = fwidth(vL.y) + 1e-4;
    float edge = 0.0, floors = 0.0, bays = 0.0;
    if (!flat_) {
      edge = 1.0 - smoothstep(0.4, 1.4, min(u, wide - u) / pu);
      floors = (1.0 - smoothstep(0.2, 1.1, abs(mod(vL.y + ${(FLOOR / 2).toFixed(2)}, ${FLOOR.toFixed(1)}) - ${(FLOOR / 2).toFixed(2)}) / pv)) * smoothstep(1.2, 0.25, pv);
      bays = (1.0 - smoothstep(0.4, 1.3, abs(mod(u + bay * 0.5, bay) - bay * 0.5) / pu)) * smoothstep(0.9, 0.12, pu);
    }
    float a = max(max(edge * 0.95, floors * 0.6), bays * 0.22) + 0.05;
    if (!gl_FrontFacing) a *= 0.3; // the far walls show through, quieter
    a *= exp(-pow(length(vP - cameraPosition) * 0.0062, 1.6));
    gl_FragColor = vec4(uWorks * a, a * 0.55);
  }
`;
const CAR_V = /* glsl */ `
  varying vec3 vN, vL; attribute vec4 aTint; attribute float aWheel; varying vec4 vT; varying float vW;
  ${PLACE}
  void main() { vN = normal; vL = position; vT = aTint; vW = aWheel; gl_Position = place(position); }
`;
const CAR_F = /* glsl */ `
  uniform vec3 uTail, uHead, uGlass, uPlate;
  varying vec3 vP, vN, vL; varying vec4 vT; varying float vW;
  ${AIR}
  float edges(float v, float from, float to) { return smoothstep(from, from + 0.012, v) * smoothstep(to, to - 0.012, v); }
  void main() {
    vec3 to = vP - cameraPosition, n = normalize(vN);
    float warm = lamps(vP), up = clamp(n.y, 0.0, 1.0);
    vec3 paint = vT.rgb;
    // Painted metal: the sky on what faces up, the lamps on it, and the street's glow along its sides.
    vec3 c = paint * (0.22 + 0.5 * up) + uLow * up * up * 0.22 + uWarm * paint * warm * (0.5 + up * 0.9) + uWarm * 0.09 * pow(1.0 - abs(n.y), 3.0) * smoothstep(0.3, 0.8, vL.y);
    // The glass: a screen in front and behind under the roof's edge, and the doors' windows with a pillar between them.
    float z = vL.z, x = abs(vL.x), y = vL.y;
    float top = z < 2.05 ? mix(0.97, 1.4, (z - 1.3) / 0.75) : z < 3.25 ? 1.43 : mix(1.42, 1.06, (z - 3.25) / 0.7);
    float screen = max(edges(z, 1.42, 1.98), edges(z, 3.36, 3.86)) * step(top - 0.05, y) * smoothstep(0.6, 0.575, x);
    float doors = edges(z, 1.62, 3.62) * smoothstep(0.945, 0.96, y) * smoothstep(top - 0.075, top - 0.09, y) * smoothstep(0.03, 0.045, abs(z - 2.6)) * step(0.5, x);
    vec3 pane = uGlass * 0.26 + uLow * 0.34 * smoothstep(0.98, 1.4, y) + uWarm * (0.05 + warm * 0.12) * smoothstep(1.4, 1.0, y);
    c = mix(c, pane, max(screen, doors));
    float rear = smoothstep(4.2, 4.26, z), front = smoothstep(0.2, 0.1, z), lampAt = smoothstep(0.42, 0.46, x);
    c = mix(c, uGlass * 0.14, max(front, rear) * smoothstep(0.5, 0.47, x) * edges(y, 0.31, 0.43));   // the air intake
    c = mix(c, uGlass * 0.2, front * smoothstep(0.42, 0.4, x) * edges(y, 0.63, 0.7));                 // the grille between the lamps
    c = mix(c, uTail * 1.2, rear * lampAt * edges(y, 0.63, 0.86));
    c = mix(c, uHead * 1.3, front * smoothstep(0.44, 0.48, x) * edges(y, 0.64, 0.77 - 0.09 * smoothstep(0.75, 0.45, x)));
    c = mix(c, uPlate * 0.5, max(smoothstep(4.3, 4.32, z), smoothstep(0.06, 0.03, z)) * step(x, 0.27) * edges(y, 0.46, 0.56));
    c = mix(c, uGlass * 0.1, max(vW, smoothstep(0.34, 0.3, vL.y)));
    gl_FragColor = vec4(haze(c, to), 1.0);
  }
`;

/* The dark under a car: without it the car floats. */
const UNDER_V = /* glsl */ `varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const UNDER_F = /* glsl */ `varying vec2 vAt; void main() { gl_FragColor = vec4(vec3(0.0), 0.78 * smoothstep(0.5, 0.36, abs(vAt.x)) * smoothstep(0.5, 0.4, abs(vAt.y))); }`;

const SKY_V = /* glsl */ `varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.99999, 1.0); }`;
const SKY_F = /* glsl */ `
  varying vec2 vAt; uniform vec3 uLens; // half the window over the focal length, and where the horizon is
  ${AIR}
  void main() { vec3 d = normalize(vec3(vAt.x * uLens.x, (vAt.y - uLens.z) * uLens.y, -1.0)); d.y = abs(d.y); gl_FragColor = vec4(air(d) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }
`;

/* ---------------------------------------------------------------- building it */

/**
 * Four trees side by side, painted once: two whole ones, trunk and branches in, and two loose crowns to hang in front and
 * behind. Red is how light a leaf is, green a change from leaf to leaf, blue the wood.
 */
function leaves() {
  const N = LIGHT ? 256 : 512, k = N / 512, c = document.createElement('canvas'), g = c.getContext('2d'), d = dice(23);
  c.width = N * 4; c.height = N;
  g.scale(k, k); g.lineCap = 'round';
  const tone = (light, change, wood) => `rgb(${[light, change, wood].map((v) => Math.round(255 * Math.min(1, Math.max(0, v)))).join()})`; // colour-ok: numbers for the shader
  for (let t = 0; t < 4; t++) {
    const ox = 512 * t, whole = t < 2, tufts = [];
    const branch = (x, y, a, l, w, depth) => {
      const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, bend = d.of(-10, 10);
      if (whole) { g.strokeStyle = tone(0.2 + depth * 0.05, 0.5, 1); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + bend, (y + y2) / 2, x2, y2); g.stroke(); }
      if (depth >= 2) tufts.push([x2, y2, d.of(34, 58)]);
      if (depth < 4) for (let i = 0, n = depth ? 2 : 3; i < n; i++) branch(x2, y2, a + (i - (n - 1) / 2) * d.of(0.5, 0.85) + d.of(-0.12, 0.12), l * d.of(0.6, 0.78), w * 0.6, depth + 1);
    };
    branch(ox + 256, whole ? 508 : 470, -Math.PI / 2 + d.of(-0.05, 0.05), whole ? 176 : 130, 15, 0);
    const per = whole ? 170 : 105;
    for (const [x, y, size] of tufts) for (let i = 0; i < per / 6; i++) {
      const a = d.of(0, 6.28), q = size * Math.sqrt(d.of(0, 1)), lx = x + Math.cos(a) * q * 1.2, ly = y + Math.sin(a) * q * 0.8;
      if (lx < ox + 10 || lx > ox + 502 || ly < 8) continue; // no tree touches its neighbour's picture
      const light = 0.24 + 0.5 * (1 - ly / 400) - Math.sin(a) * 0.16 * (q / size) + d.of(-0.14, 0.2);
      g.fillStyle = tone(light, d.of(0.1, 1), 0);
      g.beginPath(); g.ellipse(lx, ly, d.of(3.2, 6.4), d.of(1.7, 3), d.of(0, 3.14), 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2; t.premultiplyAlpha = false;
  return t;
}

/** A car, as sections from its nose to its tail: how high the body, the windows and the roof stand there, and how wide. */
function carShape() {
  const cut = [ // z, belt, top, half width at the belt, at the top
    [0, 0.6, 0.62, 0.62, 0.5], [0.14, 0.7, 0.74, 0.8, 0.66], [0.6, 0.79, 0.86, 0.88, 0.74], [1.3, 0.87, 0.97, 0.9, 0.76], [2.05, 0.92, 1.4, 0.9, 0.62], [2.5, 0.93, 1.45, 0.9, 0.62],
    [3.25, 0.93, 1.42, 0.9, 0.61], [3.95, 0.93, 1.06, 0.88, 0.66], [4.24, 0.9, 0.98, 0.84, 0.66], [4.34, 0.66, 0.7, 0.8, 0.62],
  ];
  const ring = ([z, belt, top, w, t]) => { const half = [[0, 0.26], [w * 0.92, 0.26], [w, 0.38], [w * 1.01, belt - 0.12], [w * 0.97, belt], [t + 0.05, top - 0.05], [t - 0.06, top], [0, top + 0.015]]; return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, z]); };
  const at = [], faces = [], R = 14;
  cut.forEach((q) => at.push(...ring(q)));
  for (let i = 0; i < cut.length - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + ((j + 1) % R), c = a + R, e = b + R; faces.push(a, b, c, b, e, c); }
  for (const [i, turn] of [[0, 0], [cut.length - 1, 1]]) for (let j = 1; j < R - 1; j++) faces.push(i * R, ...(turn ? [i * R + j, i * R + j + 1] : [i * R + j + 1, i * R + j]));
  for (const z of [0.86, 3.5]) for (const x of [-0.76, 0.76]) {
    const w = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 16).rotateZ(Math.PI / 2).translate(x, 0.31, z), n = at.length, p = w.attributes.position;
    for (let i = 0; i < p.count; i++) at.push([p.getX(i), p.getY(i), p.getZ(i)]);
    faces.push(...[...w.index.array].map((i) => i + n));
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3));
  g.setAttribute('aWheel', new THREE.Float32BufferAttribute(at.map((_, i) => (i >= cut.length * R ? 1 : 0)), 1));
  g.setIndex(faces); g.computeVertexNormals();
  return g;
}

/** Many of one shape: `list` holds [x, y, z, w, h, d, ...what the shape's own attribute takes]. */
function many(geometry, material, list, attrs) {
  const g = geometry.clone(), m = new THREE.InstancedMesh(g, material, list.length), M = new THREE.Matrix4();
  let at = 6;
  for (const [name, n] of attrs) { const a = new Float32Array(list.length * n); list.forEach((q, i) => { for (let k = 0; k < n; k++) a[i * n + k] = name === 'aSize' ? q[3 + k] : q[at + k]; }); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, n)); if (name !== 'aSize') at += n; }
  list.forEach((q, i) => m.setMatrixAt(i, M.makeScale(q[3], q[4], q[5]).setPosition(q[0], q[1], q[2])));
  m.frustumCulled = false; m.matrixAutoUpdate = false;
  return m;
}

/** The whole street for so many signs: what stands where. */
function survey(stops) {
  const d = dice(20261224), houses = [], parts = [], trees = [], glows = [], plans = [];
  const plaster = [mixed(color.mapBuildingFace, color.nightInk, 0.3), mixed(color.mapBuildingFace, color.nightInk, 0.12), rgb(color.nightLine)];
  const dark = mixed(color.nightDeep, color.mapBuildingFace, 0.45), steel = mixed(color.nightDeep, color.mapSky, 0.4), white = mixed(color.mapSky, color.nightInk, 0.5);
  const part = (x, y, z, w, h, l, c, self = 0) => parts.push([x, y, z, w, h, l, c.x, c.y, c.z, self]);
  const warm = mixed(color.works, color.worksLight, 0.75);
  const near = LIGHT ? 0.7 : 1;

  /** A house on side s, its front between two points along the road, standing `back` behind the front line. */
  function house(s, from, to, { floors, back = 0, deep = d.of(12, 16), shops = d.chance(0.82), balconies = true }) {
    const l = to - from, h = (shops ? SHOP : 0.6) + floors * FLOOR + 1.1, seed = d.of(0, 1), front = WALL + back;
    houses.push([s * (front + deep / 2), 0, -(from + to) / 2, deep, h, l, seed, d.of(2.7, 4), floors > 14 ? d.of(0.3, 0.46) : d.of(0.36, 0.56), shops ? 1 : 0]);
    const base = shops ? SHOP : 0.6, c = d.one(plaster);
    if (balconies) {
      const cols = l > 17 ? 2 : 1, w = Math.min(7, (l / cols) * d.of(0.5, 0.8)), solid = d.chance(0.5), out = d.of(1.3, 1.8), skip = d.chance(0.3);
      for (let k = 0; k < cols; k++) for (let f = shops ? 0 : 1; f < floors; f++) {
        if (skip && (f + k) % 2) continue;
        const z = -(from + (l * (k + 0.5)) / cols), x = s * (front - out / 2), y = base + f * FLOOR;
        part(x, y - 0.1, z, out, 0.18, w, c);
        part(s * (front - out), y + 0.08, z, 0.09, solid ? 0.92 : 0.85, w, solid ? c : dark);
        if (!solid) part(s * (front - out), y + 0.93, z, 0.1, 0.07, w, white);
      }
    }
    if (shops && back === 0) for (let z = from + 2.4; z < to - 2; z += d.of(5, 7)) if (d.chance(0.5)) part(s * (front - 0.75), 3.25, -z, 1.5, 0.12, d.of(3.2, 4.6), d.one([dark, mixed(color.night2, color.mapSky, 0.4), mixed(color.worksDeep, color.night2, 0.5)]), 0.35);
    if (floors < 11) for (let k = 0; k < l / 5; k++) { // water tanks and their panels: the roofs of this country
      const z = -(from + d.of(1.5, l - 1.5)), x = s * (front + d.of(0.8, deep * 0.5));
      part(x, h, z, 0.62, 1.15, 0.62, white); part(x - s * 0.9, h, z, 0.9, 0.7, 1.5, dark);
    }
    return h;
  }

  for (let k = -3; k < stops + 6; k++) {
    const o = k * STEP, a = o + CROSS[1] + 0.8, b = o + STEP + CROSS[0] - 0.8;
    for (const s of [-1, 1]) {
      const plan = s === 1 && k >= 0 && k < stops - 1;
      let z = a;
      if (plan) {
        // The planned house, in two parts: along the street, and higher behind.
        plans.push([WALL + 6, 0, -(o + (PLOT[0] + PLOT[1]) / 2), 12, FLOOR * 6, PLOT[1] - PLOT[0], k, 3.6, 0, 0]);
        plans.push([WALL + 9, 0, -(o + PLOT[0] + 14), 11, FLOOR * d.one([12, 14, 16]), 12, k, 3.6, 0, 0]);
        z = o + PLOT[1] + 3;
      }
      while (z < b - 8) {
        let l = d.of(14, 23);
        if (b - z - l < 13) l = b - z;
        house(s, z, z + l, { floors: d.one([4, 5, 5, 6, 7, 8]), back: d.one([0, 0, 0, 1.2]) });
        z += l + d.of(3.4, 5);
      }
      // Behind them a second row, and towers over the city.
      if (!plan) house(s, o + d.of(8, 14), o + d.of(28, 34), { floors: d.one([8, 9, 11]), back: d.of(20, 24), shops: false, balconies: false });
      house(s, o + d.of(38, 42), o + d.of(56, 62), { floors: d.one([9, 10, 12]), back: d.of(20, 26), shops: false, balconies: false });
      if (d.chance(0.62)) { const z0 = o + d.of(4, 38); house(s, z0, z0 + d.of(15, 20), { floors: d.one([18, 22, 26, 31]), back: d.of(44, 74), deep: d.of(15, 20), shops: false, balconies: false }); }

      // Trees along the kerb, clear of the crossing and the side street.
      for (let t = a + d.of(1, 3); t < b - 4; t += d.of(8.4, 11.5)) {
        const x = s * (KERB + d.of(2, 2.6)), h = d.of(6.6, 8.8), shade = d.of(0.8, 1.12), w = h * d.of(0.86, 1);
        trees.push([x, 0, -t, w, h, 1, d.one([0, 0.25]) + 0.01, shade]);
        for (let c = 0; c < (LIGHT ? 2 : 4); c++) trees.push([x + d.of(-0.7, 0.7), h * d.of(0.3, 0.42), -t + (c - 1.5) * 0.9, w * d.of(0.7, 0.92), h * d.of(0.5, 0.62), 1, d.one([0.5, 0.75]) + 0.01, shade * d.of(0.84, 1.1)]);
      }
    }
  }

  // Lamps: a thin post by the kerb, an arm over the road.
  for (let z = 4 * LAMPS; z > -(stops + 6) * STEP; z -= LAMPS) for (const s of [-1, 1]) {
    const at = z - s * (LAMPS / 4) + LAMPS / 2;
    part(s * (KERB + 0.7), 0, at, 0.13, 8.3, 0.13, steel);
    part(s * (KERB - 0.1), 8.24, at, 1.7, 0.09, 0.09, steel);
    part(s * 5.5, 8.14, at, 0.9, 0.09, 0.24, warm, 2.6);
    glows.push([s * 5.5, 8.1, at, 4.4, 4.4, 1, warm.x, warm.y, warm.z, 0.95]);
  }
  return { houses, parts, trees, glows, plans };
}

/**
 * The scene on a canvas, for so many signs. draw() shows it from z metres down the road: `at` is the drive in signs
 * (the planned houses go up by it) and `time` moves the traffic, so stopping the clock stops the street.
 */
export function roadScene(canvas, stops) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.autoClear = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders give display values

  const cream = mixed(color.worksLight, color.nightInk, 0.55);
  const air = {
    uZenith: { value: mixed(color.mapSkyZenith, color.night, 0.45) }, uLow: { value: mixed(color.mapSky, color.mapSea, 0.45) },
    uGlow: { value: mixed(color.logoOrangeDeep, color.worksLight, 0.5) }, uWarm: { value: mixed(color.works, color.worksLight, 0.62) }, uTime: { value: 0 },
  };
  const shade = (vertexShader, fragmentShader, uniforms = {}, more = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...air, ...uniforms }, ...more });
  const glass = { uGlass: { value: mixed(color.night, color.mapSky, 0.42) } };
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), flat = new THREE.PlaneGeometry(1, 1);

  const town = survey(stops), scene = new THREE.Scene(), street = new THREE.Group(), over = new THREE.Group();
  scene.matrixAutoUpdate = false;
  const uLens = { value: new THREE.Vector3(1, 1, 0) };
  const sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), shade(SKY_V, SKY_F, { uLens }, { depthWrite: false, depthTest: false }));
  sky.frustumCulled = false; sky.renderOrder = -1;

  const uAt = { value: -2 };
  const cars = traffic(), partMat = shade(PART_V, PART_F);
  const glowMat = shade(GLOW_V, GLOW_F, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  street.add(
    many(box, shade(HOUSE_V, HOUSE_F, { ...glass, uWall: { value: rgb(color.night2) }, uWallLit: { value: mixed(color.mapBuildingFace, color.mapSky, 0.45) }, uIn: { value: mixed(color.worksLight, color.nightInk, 0.08) }, uInWhite: { value: cream }, uInCool: { value: mixed(color.mapRoadNational, color.nightInk, 0.3) } }), town.houses, [['aHouse', 4], ['aSize', 3]]),
    many(box, partMat, town.parts, [['aTint', 4]]),
    many(card, shade(TREE_V, TREE_F, { uLeaves: { value: leaves() }, uTree: { value: mixed(color.mapTree, color.night, 0.35) }, uTreeLit: { value: rgb(color.mapTreeLit) } }), town.trees, [['aLeaf', 2]]),
    cars.bodies,
  );
  over.add(
    many(box, shade(HOUSE_V, PLAN_F, { uWorks: { value: rgb(color.works) }, uAt }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), town.plans, [['aHouse', 4], ['aSize', 3]]),
    many(flat, glowMat, town.glows, [['aGlow', 4]]),
    cars.lights,
  );
  const mirror = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false });
  const uWindow = { value: new THREE.Vector2(1, 1) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 1200, 1, 1).rotateX(-Math.PI / 2), shade(GROUND_V, GROUND_F, { uMirror: { value: mirror.texture }, uWindow, uRoad: { value: mixed(color.nightDeep, color.mapBuildingFace, 0.42) }, uPave: { value: mixed(color.mapBuildingFace, color.slate, 0.35) }, uPaint: { value: rgb(color.nightInk) } }));
  const world = new THREE.Group().add(street, over);
  scene.add(sky, world, ground, cars.under);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.4, 900);

  /** Cars on four lanes, away on the right and coming on the left; each goes round in the stretch the drive can see. */
  function traffic() {
    const d = dice(5), N = LIGHT ? 7 : 12, SPAN = 330, list = [], bodies = [], lights = [];
    const tail = mixed(color.danger, color.logoOrangeDeep, 0.38), head = mixed(color.worksLight, color.nightInk, 0.55);
    for (let i = 0; i < N; i++) {
      const away = i % 2 === 0, lane = d.chance(0.5) ? 2.5 : 4.7;
      list.push({ away, x: away ? lane : -lane, from: (i / N) * SPAN + d.of(-9, 9), v: d.of(8, 11.5) * (lane > 3 ? 0.85 : 1.1) });
      const c = d.one([mixed(color.nightDeep, color.mapBuildingFace, 0.8), rgb(color.nightLine), mixed(color.mapSky, color.nightInk, 0.55), mixed(color.nightDeep, color.night2, 0.6)]);
      bodies.push([0, 0, 0, 1, 1, 1, c.x, c.y, c.z, 1]);
      for (const s of [-1, 1]) { const l = away ? tail : head, k = away ? 1.5 : 3.2; lights.push([s, 0.76, 0, k, k, 1, l.x, l.y, l.z, away ? 0.6 : 1]); }
    }
    const body = many(carShape(), shade(CAR_V, CAR_F, { ...glass, uTail: { value: tail }, uHead: { value: head }, uPlate: { value: rgb(color.works) } }), bodies, [['aTint', 4]]);
    const light = many(flat, shade(GLOW_V, GLOW_F, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }), lights, [['aGlow', 4]]);
    const under = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade(UNDER_V, UNDER_F, {}, { transparent: true, depthWrite: false }), bodies, []);
    under.renderOrder = -1; // on the road, under every light
    const M = new THREE.Matrix4(), T = new THREE.Matrix4().makeRotationY(Math.PI);
    return {
      bodies: body, lights: light, under,
      to(z, time) {
        list.forEach((c, i) => {
          const run = c.from + (c.away ? 1 : -1) * c.v * time, ahead = ((((run + z) % SPAN) + SPAN) % SPAN) - 26; // metres in front of the drive
          const at = z - ahead;
          M.makeTranslation(c.x, 0, c.away ? at - 4.3 : at + 4.3);
          if (!c.away) M.multiply(T);
          body.setMatrixAt(i, M);
          under.setMatrixAt(i, M.makeScale(2.3, 1, 5).setPosition(c.x, 0.02, at + (c.away ? -2.17 : 2.17)));
          for (let k = 0; k < 2; k++) { const g = c.away ? 1.5 : 3.2; light.setMatrixAt(i * 2 + k, M.makeScale(g, g, 1).setPosition(c.x + (k ? 0.64 : -0.64), 0.74, at + 0.1)); }
        });
        body.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = true;
      },
    };
  }

  const FULL = Math.min(devicePixelRatio || 1, LIGHT ? 1.5 : 1.75);
  let W = 1, H = 1, ratio = FULL, shown = null;
  function fit() {
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    renderer.getDrawingBufferSize(uWindow.value);
    mirror.setSize(Math.max(2, Math.round(uWindow.value.x / 4)), Math.max(2, Math.round(uWindow.value.y / 4)));
    if (shown) draw(shown); // a canvas that changes size is empty until it is drawn: never leave it so for a frame
  }

  /**
   * What carries the signs, one entry a sign, in metres: where its post stands from the middle of the road (`post`), the
   * plate's two edges (`from`, `to`), its lower edge over the road (`foot`) and its height (`tall`). The post stands on the
   * pavement under the plate; where the plate hangs clear of it, two rails reach out to it.
   */
  let steel = null;
  function posts(list) {
    if (steel) { street.remove(steel); steel.geometry.dispose(); steel.dispose(); }
    const c = mixed(color.nightDeep, color.mapSky, 0.55), bars = [];
    const bar = (x, y, z, w, h) => bars.push([x, y, z, w, h, w > 1 ? 0.07 : 0.13, c.x, c.y, c.z, 0]);
    list.forEach(({ post, from, to, foot, tall }, i) => {
      const z = -i * STEP - 0.1, edge = post < from ? from : post > to ? to : null;
      bar(post, 0, z, 0.13, edge === null ? foot + 0.1 : foot + tall * 0.7);
      if (edge !== null) for (const at of [0.3, 0.68]) bar((post + edge) / 2, foot + tall * at, z, Math.abs(edge - post) + 0.1, 0.07);
    });
    street.add((steel = many(box, partMat, bars, [['aTint', 4]])));
  }

  /** The window, how long the lens is (px) and how far down the window the horizon stands (px). */
  function size(w, h, lens, horizon) {
    W = Math.max(1, w); H = Math.max(1, h);
    camera.fov = (2 * Math.atan(H / 2 / lens) * 180) / Math.PI; camera.aspect = W / H;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = (2 * horizon) / H - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    uLens.value.set(W / 2 / lens, H / 2 / lens, 1 - (2 * horizon) / H);
    fit();
  }

  function draw(view) {
    const { z, at, time } = shown = view;
    air.uTime.value = time; uAt.value = at;
    camera.position.set(0, EYE, z); camera.updateMatrixWorld();
    cars.to(z, time);
    ground.position.z = z - 560; ground.updateMatrixWorld();
    // First the street upside down, small: what the wet road holds.
    ground.visible = cars.under.visible = false; world.scale.y = -1; world.updateMatrixWorld(true);
    renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, camera);
    ground.visible = cars.under.visible = true; world.scale.y = 1; world.updateMatrixWorld(true);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
  }

  // A machine that can't keep up gets fewer pixels, never fewer frames. Where that doesn't help (a phone saving power
  // draws thirty frames a second whatever is in them) the pixels come back, and it isn't tried again.
  let slow = 0, sum = 0, seen = 0, before = 0, settled = false;
  function pace(dt) {
    if (settled || dt > 0.2) return; // 0.2: the page was away
    seen++; sum += dt; slow += dt > 0.021 ? 1 : 0;
    if (seen < 45) return;
    const mean = sum / seen, short = slow > 16;
    seen = sum = slow = 0;
    const helped = !before || mean < before * 0.92;
    before = 0;
    if (!helped) { settled = true; if (mean > 0.021) { ratio = FULL; fit(); } return; }
    if (!short) return;
    if (ratio <= 0.8) { settled = true; return; }
    before = mean; ratio = Math.max(0.8, ratio * 0.72); fit();
  }

  return {
    size, posts, draw, pace,
    warm: () => renderer.compileAsync(scene, camera).catch(() => {}),
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio }),
  };
}
