/**
 * The road itself: a straight city road in the evening, drawn live (three.js), with houses, shops, trees and lamps along
 * both sides and traffic on it. street.js drives down it with the scroll and stands the signs over it.
 *
 * Everything is built once and stands still; what moves (the camera, the cars, a house going up, the lamps coming on, the
 * evening itself) moves by a few uniforms, so a frame is sixteen draw calls and the drive is as smooth as the scroll. The
 * camera always looks straight down the road, so a tree is a few flat cards one behind the other and a glow is a flat
 * card too: nothing here ever turns.
 *
 * The world is in metres: x to the right, y up, the road runs to -z. LOG's language: night navy, warm windows, one thin
 * line weight, and orange only on what is planned: at every sign the plot across the road is a plan. It goes up in thin
 * orange lines as the drive gets there, and while the sign stands the house fills them and its windows light.
 */
import * as THREE from 'three';
import { color } from '../tokens/tokens.js';
import { EYE, STEP } from './road-plan.js';
import { PEOPLE_V, peopleShader, WALKER, COAT, DOG, CYCLIST, STANDING, WINDOW, TABLE, WAVER } from './road-people.js';

const KERB = 5, WALL = 13.2; // half the road, and from the middle to the house fronts: a lane each way, and room to walk
const CROSS = [3, 13];        // the side street after a sign: from and to, past it
const PLOT = [23, 45];        // the planned building's plot, past the sign, on the right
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

/** The lamps come on one after another, away down the road: whatever stands behind uFront is lit, and what has just caught is brighter for a moment. */
const LIT = /* glsl */ `
  uniform float uFront;
  float lit(float z) { float t = z - uFront; return smoothstep(0.0, 7.0, t) * (1.0 + 0.7 * exp(-max(t, 0.0) / 20.0)); }
`;
const AIR = /* glsl */ `
  uniform vec3 uZenith, uLow, uGlow, uWarm, uDay;
  uniform float uTime, uEve;
  ${LIT}
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  /** The sky just after the sun has gone: navy above, a warm band over the roofs, and the light it left where the road ends. */
  vec3 air(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 c = mix(uLow, uZenith, 1.0 - exp(-h * 4.6));
    float g = exp(-(d.x * d.x * 5.0 + h * h * 26.0)), low = exp(-h * h * 34.0);
    return mix(c, uGlow, low * 0.15) + uGlow * g * 0.5;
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
    vec3 d = vec3(p.x - side * ${(KERB - 0.8).toFixed(1)}, p.y - 8.2, z);
    float under = smoothstep(8.6, 5.0, p.y);
    return lit(p.z - z) * under * 46.0 / (30.0 + dot(d, d) * dot(d, d) * 0.022 + d.x * d.x * 0.6);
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

/**
 * A house that is built while the drive stands before it. aBuild: the sign it belongs to, 1 for the new house and -1 for
 * the old one it takes the place of, and how high it gets. By uStory, the drive in signs: first the plan's lines go up
 * (PLAN_F), the old house comes down, and then the new one fills the lines, floor over floor, and people move in.
 */
const RISEN = /* glsl */ `
  uniform float uStory; flat varying vec3 vB;
  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  float risen() { float q = uStory - vB.x; return vB.y > 0.0 ? (q > 0.075 ? 999.0 : vB.z * ease((q + 0.24) / 0.32)) : vB.z * (1.0 - ease((q + 0.58) / 0.36)) - 0.02; }
  /** A window lights once the floors over it are up, not all at once. */
  float moved(float v, float id) { float q = uStory - vB.x; return vB.y > 0.0 ? smoothstep(0.0, 0.03, q + 0.08 - id * 0.09 - 0.14 * v / vB.z) : 1.0 - ease((q + 0.8) / 0.2); }
`;

const HOUSE_V = /* glsl */ `
  attribute vec4 aHouse; // seed, bay width, how much of it is lit, 1 with shops on the ground
  attribute vec3 aSize;
  #ifdef BUILD
  attribute vec3 aBuild; flat varying vec3 vB;
  #endif
  varying vec3 vN, vL; flat varying vec3 vS; flat varying vec4 vH; // flat: a house's own numbers, the same to the last bit on every pixel, or its windows break into stripes
  ${PLACE}
  void main() {
    vN = normal; vS = aSize; vH = aHouse;
    #ifdef BUILD
    vB = aBuild;
    #endif
    vL = (position + vec3(0.5, 0.0, 0.5)) * aSize; // metres from the house's own corner
    gl_Position = place(position);
  }
`;
const HOUSE_F = /* glsl */ `
  uniform vec3 uWall, uWallLit, uGlass, uIn, uInWhite, uInCool, uGreen;
  varying vec3 vP, vN, vL; flat varying vec3 vS; flat varying vec4 vH;
  ${AIR}
  #ifdef BUILD
  uniform vec3 uWorks;
  ${RISEN}
  #endif
  void main() {
    #ifdef BUILD
    float top = risen();
    if (vL.y > top) discard;
    #endif
    vec3 to = vP - cameraPosition;
    bool side = abs(vN.x) > 0.5, roof = vN.y > 0.5;
    float u = side ? vL.z : vL.x, v = vL.y, wide = side ? vS.z : vS.x;
    float seed = vH.x;
    vec3 wall = mix(uWall, uWallLit, 0.2 + 0.7 * fract(seed * 7.13)) * (vH.w < 0.5 ? 0.78 : 1.0); // the back rows are quieter: the planned house stands before them
    // The sky's last light from above, the lamps' from the street; a wall across the road's line gets less of both.
    float warm = lamps(vP), face = smoothstep(0.42, 0.7, abs(normalize(to).x * vN.x + normalize(to).z * vN.z)); // things inside show only where the wall faces the drive
    vec3 c = uDay * wall * (side ? 0.66 : 0.5) * (0.72 + 0.5 * clamp(v / 26.0, 0.0, 1.0)) * (0.94 + 0.12 * noise(vec2(u, v) * 1.7)) + uWarm * wall * (warm * (side ? 1.7 : 0.8) + 0.16 * exp(-v * 0.22));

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
        // The windows come on one by one as the evening goes on.
        float dark_ = 1.0 - vH.z * mix(0.5, 1.2, uEve), tone = fract(id * 57.3), dim = 0.45 + 0.55 * fract(id * 23.7);
        #ifdef BUILD
        dark_ = 1.0 - vH.z; dim = 0.8 + 0.25 * dim;                                  // a new house lights up whole: this is its moment
        #endif
        float on = smoothstep(dark_, dark_ + 0.014, id);
        #ifdef BUILD
        on *= moved(v, id);
        #endif
        vec3 room = mix(uIn, uInWhite, tone * tone); room = tone > 0.93 ? uInCool : room;
        room *= dim * (0.72 + 0.4 * smoothstep(ey.x, ey.y, fv));                     // the lamp hangs from the ceiling
        room *= 1.0 - 0.45 * face * step(0.62, fract(id * 11.3)) * step(x, mix(ex.x, ex.y, 0.45)); // a curtain
        vec3 dark = uDay * uGlass * (0.5 + 0.5 * clamp(v / 30.0, 0.0, 1.0)) + uWarm * warm * 0.06;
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
        float at = vP.z + (side ? (s + 0.5) * bay * 2.0 - u : 0.0);                         // the shop's middle, down the road
        float open = step(0.05, id) * smoothstep(0.0, 5.0, at - uFront - id * 24.0), gx = u, lod = smoothstep(0.07, 0.02, fwidth(u)) * face, what = fract(id * 13.0);
        vec3 room = mix(uIn, mix(uInWhite, uInCool, step(0.9, fract(id * 5.7))), 0.12 + 0.5 * fract(id * 9.1));
        // Inside: the lamps under the ceiling light the wall behind, and in front of it stands what the shop sells.
        room *= (0.62 + 0.44 * smoothstep(0.1, 0.62, y)) * (0.78 + 0.22 * fract(id * 31.0));
        vec3 behind = room * vec3(0.44, 0.36, 0.31);
        if (what < 0.42) {                                                             // shelves
          float r = (v - 0.55) / 0.52, cell = floor(gx / 0.26), n1 = hash(vec2(cell, floor(r)) + seed), in_ = step(0.0, r) * step(r, 4.0);
          float thing = step(0.22, n1) * band(fract(gx / 0.26), 0.08, 0.92, 0.08) * step(fract(r), 0.3 + 0.5 * fract(n1 * 7.0));
          vec3 tint = mix(mix(uInWhite, uIn, fract(n1 * 5.0)), uGreen, step(0.8, fract(n1 * 13.0))) * (0.45 + 0.4 * fract(n1 * 17.0));
          room = mix(room, mix(mix(room, behind, 0.55), tint, thing), in_ * lod);
          room = mix(room, behind, in_ * lod * step(0.92, fract(r)));
        } else if (what < 0.74) {                                                      // a cafe: people at a counter, under hanging lamps
          float k = floor(gx / 0.95), n1 = hash(vec2(k, 3.0) + seed); vec2 q = vec2((fract(gx / 0.95) - 0.5) * 0.95 + (n1 - 0.5) * 0.2, v);
          float who = min(length((q - vec2(0.0, 1.42 + 0.1 * n1)) / vec2(0.1, 0.13)) - 1.0, max(abs(q.x) - 0.2 * sqrt(max(0.0, 1.0 - pow(max(0.0, q.y - 1.08 - 0.1 * n1) / 0.2, 2.0))), 0.4 - q.y) * 8.0);
          room = mix(room, behind * 0.9, lod * step(0.45, n1) * smoothstep(0.1, -0.1, who));
          room = mix(room, behind, lod * step(v, 0.98) * 0.75);
          vec2 l = vec2((fract(gx / 1.35) - 0.5) * 1.35, v - 2.45);
          room += uIn * (0.9 * exp(-dot(l, l) * 60.0) + 0.24 * exp(-dot(l, l) * 5.0)) * face;
        } else {                                                                       // plants in the window
          float t = noise(vec2(gx * 2.1 + seed * 40.0, 1.0)), leaf = noise(vec2(gx, v) * 9.0);
          room = mix(room, uGreen * (0.5 + 0.7 * leaf), lod * smoothstep(0.02, 0.1, 0.5 + 1.35 * t * t + 0.34 * leaf - v + 0.1) * step(0.3, leaf + 0.22));
        }
        room += uIn * 0.4 * exp(-pow((y - 0.63) * 26.0, 2.0)) * (0.4 + 0.6 * exp(-pow((fract(u * 0.7) - 0.5) * 7.0, 2.0)));
        c = mix(c, mix(uGlass * 0.55 + uWarm * warm * 0.05, room, open), glass);
        c = mix(c, wall * 0.35, glass * bars * smoothstep(0.06, 0.012, w2 * 4.0) * 0.8);
        float board = band(x, 0.07, 0.93, w2) * band(y, 0.75, 0.9, wy);                 // the shop's board over its window
        c = mix(c, mix(wall * 0.6, mix(uInWhite, uInCool, step(0.7, fract(id * 3.3))) * 0.5, open * step(0.45, fract(id * 77.0))), board);
      }
    }
    #ifdef BUILD
    if (vB.y > 0.0 && top < vS.y) c = mix(c, uWorks, 0.9 * smoothstep(0.1 + fwidth(v), 0.0, top - v)); // the line it is drawn up to
    #endif
    gl_FragColor = vec4(haze(c, to), 1.0);
  }
`;

/* What stands out of the houses: floors of balconies and their fronts, awnings, water tanks on the roofs. */
const PART_V = /* glsl */ `
  attribute vec4 aTint; // colour, and how much it shines by itself
  varying vec3 vN; varying vec4 vT;
  #ifdef BUILD
  attribute vec3 aBuild; flat varying vec3 vB;
  #endif
  ${PLACE}
  void main() {
    vN = normalize(mat3(instanceMatrix) * normal); vT = aTint;
    #ifdef BUILD
    vB = aBuild;
    #endif
    gl_Position = place(position);
  }
`;
const PART_F = /* glsl */ `
  varying vec3 vP, vN; varying vec4 vT;
  ${AIR}
  #ifdef BUILD
  ${RISEN}
  #endif
  void main() {
    #ifdef BUILD
    if (vP.y > risen()) discard;
    #endif
    float up = vN.y > 0.5 ? 1.0 : vN.y < -0.5 ? 0.5 : abs(vN.x) > 0.5 ? 0.72 : 0.5;
    vec3 c = uDay * vT.rgb * up * 0.8 + uWarm * vT.rgb * lamps(vP) * (1.7 - up * 0.5) + vT.rgb * uWarm * vT.a * (vT.a > 1.0 ? lit(vP.z) : 1.0); // over 1: a street lamp's own head
    gl_FragColor = vec4(haze(c, vP - cameraPosition), 1.0);
  }
`;

/* An awning over a shop: striped cloth on a slope with a short fall in front, lit through from under it. */
const CLOTH_V = /* glsl */ `
  attribute vec3 aTint, aSize; varying vec3 vT, vN; varying vec2 vAt;
  ${PLACE}
  void main() { vT = aTint; vN = normal; vAt = vec2(position.z * aSize.z, position.y); gl_Position = place(position); }
`;
const CLOTH_F = /* glsl */ `
  uniform vec3 uCloth; varying vec3 vP, vT, vN; varying vec2 vAt;
  ${AIR}
  void main() {
    float w = fwidth(vAt.x) / 0.5 + 1e-4, stripe = mix(band(fract(vAt.x / 0.5), 0.0, 0.5, w), 0.5, smoothstep(0.3, 1.0, w));
    vec3 cloth = mix(vT, uCloth, stripe);
    float fall = step(vAt.y, 0.26);
    vec3 c = uDay * cloth * mix(0.42, 0.3, fall) + uWarm * cloth * (lamps(vP) * 1.5 + mix(0.16, 0.5, fall) * lit(vP.z));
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

    vec3 c = uRoad * (0.9 + (grain - 0.5) * 0.34 * near) * (1.0 - 0.16 * band(ax, 1.4, 3.2, 0.7) * road);
    // Pavement: slabs, and a kerb that takes the light.
    vec2 slab = abs(fract(vP.xz / vec2(0.9, 0.9)) - 0.5);
    float joint = 1.0 - smoothstep(0.0, 0.03 + max(wx, wz), 0.5 - max(slab.x, slab.y));
    vec3 pave = uPave * (0.95 + (hash(floor(vP.xz / 0.9)) - 0.5) * 0.16 * near) * (1.0 - joint * 0.35 * smoothstep(40.0, 8.0, d));
    c = mix(pave, c, road);
    c = mix(c, uPave * 1.28, band(ax, ${KERB.toFixed(1)}, ${(KERB + 0.22).toFixed(2)}, wx) * (1.0 - inCross));

    // Paint: the dashes down the middle, the thin edges, and a crossing before every side street.
    float dash = band(mod(vP.z, 9.0), 0.0, 3.6, wz) * band(ax, -1.0, 0.085, wx);
    float edge = band(ax, ${(KERB - 0.66).toFixed(2)}, ${(KERB - 0.54).toFixed(2)}, wx);
    float zebra = band(along, -0.6, 2.6, wz) * band(ax, 0.0, ${(KERB - 0.9).toFixed(1)}, wx) * band(fract(vP.x / 1.1 + 0.25), 0.0, 0.5, wx / 1.1);
    float paint = max(max(dash, edge * 0.55) * (1.0 - inCross) * (1.0 - step(along, 3.0)), zebra * 0.8);
    paint *= 0.82 + 0.3 * (grain - 0.4) * near;
    c = mix(c, uPaint * 0.62, paint * road);

    c = c * mix(vec3(1.0), uDay, 0.45) + uWarm * (c * 1.5 + 0.045) * warm;                                   // the lamps' pools
    float shops = smoothstep(7.4, 0.0, ${WALL.toFixed(1)} - ax) * step(ax, ${WALL.toFixed(1)}) * (0.35 + 0.65 * noise(vec2(vP.z * 0.14, sign(vP.x) * 7.0))) * (1.0 - inCross);
    c += uWarm * shops * lit(vP.z) * (0.16 + pave * 1.25) * (1.0 - road);                            // the shops' light on the pavement

    float graze = pow(1.0 - clamp(-to.y / d, 0.0, 1.0), 5.0);
    float shine = (0.06 + 0.5 * graze) * mix(0.3, 1.0, wet) * mix(0.3, 1.0, road); // damp, not flooded
    vec2 at = gl_FragCoord.xy / uWindow + vec2((grain - 0.5) * 0.006, 0.0);
    c = c * (1.0 - shine * 0.45) + mirror(at, 0.05 + 0.05 * wet) * shine * (1.0 - paint * 0.5);
    gl_FragColor = vec4(haze(c, to), 1.0);
  }
`;

/* ---------------------------------------------------------------- cards: trees and glows */

const TREE_V = /* glsl */ `
  attribute vec3 aLeaf; varying vec2 vUv; varying vec2 vLeaf; uniform float uTime, uStory; // aLeaf: which picture, its shade, and the sign it grows up at (none under -50)
  ${PLACE}
  void main() {
    vUv = uv; vLeaf = aLeaf.xy;
    vec3 p = position * (aLeaf.z < -50.0 ? 1.0 : smoothstep(0.0, 1.0, (uStory - aLeaf.z + 0.18) / 0.4)); p.x += sin(uTime * 0.7 + aLeaf.y * 60.0) * 0.007 * p.y;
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
    vec3 c = uDay * leaf * (0.3 + 0.42 * t.r) * vLeaf.y;
    c += uWarm * leaf * lamps(vec3(vP.x, min(vP.y, 5.2), vP.z)) * (0.25 + 0.75 * t.g * t.g) * smoothstep(9.0, 3.0, vP.y) * 1.15;
    gl_FragColor = vec4(haze(c, vP - cameraPosition), 1.0);
  }
`;
const GLOW_V = /* glsl */ `
  attribute vec4 aGlow; varying vec2 vUv; varying vec4 vG; varying vec3 vP;
  ${LIT}
  void main() {
    vUv = uv * 2.0 - 1.0; vG = aGlow;
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz;
    #ifdef LAMP
    vG.a *= lit(w.z);
    #endif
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
  uniform vec3 uWorks;
  varying vec3 vP, vN, vL; flat varying vec3 vS; flat varying vec4 vH; // vH: bay width in the second
  ${AIR}
  ${RISEN}
  void main() {
    // It goes up as the drive comes to its sign, a floor at a time; then the house fills it, and the lines have done their work.
    float t = ease((uStory - vB.x + 0.74) / 0.5), solid = risen();
    float top = floor(t * vS.y / ${FLOOR.toFixed(1)} + 0.001) * ${FLOOR.toFixed(1)};
    if (vL.y > top + 0.02 || t <= 0.0 || vL.y < solid - ${FLOOR.toFixed(1)}) discard;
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
    a *= smoothstep(solid - ${FLOOR.toFixed(1)}, solid, vL.y + 0.01);
    a *= exp(-pow(length(vP - cameraPosition) * 0.0062, 1.6));
    gl_FragColor = vec4(uWorks * a, a * 0.55);
  }
`;
/* The crane that builds it: thin steel lattice, drawn on the faces of a few boxes. */
const CRANE_V = /* glsl */ `
  attribute vec4 aBar; varying vec2 vAt, vOf; varying float vFull; // its size in metres, and whether it is a full plate and no lattice
  ${PLACE}
  void main() {
    vec3 q = position * aBar.xyz, n = abs(normal); vFull = aBar.w;
    bool lies = aBar.x > aBar.y;
    vAt = lies ? vec2(q.x, n.y > 0.5 ? q.z + aBar.z * 0.5 : q.y) : vec2(q.y, (n.x > 0.5 ? q.z : q.x) + 0.5 * (n.x > 0.5 ? aBar.z : aBar.x));
    vOf = lies ? vec2(aBar.x, n.y > 0.5 ? aBar.z : aBar.y) : vec2(aBar.y, n.x > 0.5 ? aBar.z : aBar.x);
    gl_Position = place(position);
  }
`;
const CRANE_F = /* glsl */ `
  uniform vec3 uSteel; varying vec3 vP; varying vec2 vAt, vOf; varying float vFull;
  ${AIR}
  void main() {
    float w = max(fwidth(vAt.x), fwidth(vAt.y)) + 1e-4, half_ = max(0.05, w * 0.6);
    float rail = min(vAt.y, vOf.y - vAt.y), t = abs(fract(vAt.x / vOf.y * 0.5) * 2.0 - 1.0) * vOf.y;
    float a = max(1.0 - smoothstep(half_, half_ + w, rail), (1.0 - smoothstep(half_ * 0.6, half_ * 0.6 + w, abs(vAt.y - t) * 0.707)) * 0.7);
    a = mix(a, 1.0, vFull) * (gl_FrontFacing ? 1.0 : 0.45);
    if (a < 0.02) discard;
    gl_FragColor = vec4(haze(uSteel * (uDay * 0.5 + 0.22 * uWarm), vP - cameraPosition), a);
  }
`;

/* Birds that leave the trees as the drive comes: two wings each, and nothing more. They fly by the scroll and flap by the clock. */
const BIRD_V = /* glsl */ `
  attribute vec4 aBird; uniform float uStory, uTime; varying vec3 vP; // the sign, the side they leave from, and each one's own two numbers
  void main() {
    float s = clamp((uStory - aBird.x + 0.86) / 0.8, 0.0, 1.0), w = aBird.w * 6.283, own = aBird.z - 0.5;
    vec3 at = vec3(aBird.y * (8.4 - 30.0 * s * s), 6.4 + 27.0 * pow(s, 0.8), -aBird.x * ${STEP.toFixed(1)} + 9.0 - 46.0 * s);
    at += vec3(own * 11.0, sin(w) * 3.4, cos(w) * 7.0) * (0.25 + s) + vec3(sin(uTime * 0.6 + w), sin(uTime * 0.9 + w * 2.0) * 0.6, 0.0) * 0.9;
    float beat = sin(uTime * (9.0 + own * 3.0) + w * 3.0);
    vec3 p = position; p.y += abs(p.x) * (0.18 + 0.75 * beat) - 0.1 * beat;
    vec4 q = vec4(at + p * 0.62 * smoothstep(0.0, 0.06, s) * smoothstep(1.0, 0.9, s), 1.0); vP = q.xyz;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * q;
  }
`;
const BIRD_F = /* glsl */ `
  uniform vec3 uBird; varying vec3 vP;
  ${AIR}
  void main() { gl_FragColor = vec4(haze(uBird, vP - cameraPosition), 1.0); }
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
    vec3 c = uDay * paint * (0.22 + 0.5 * up) + uLow * up * up * 0.22 + uWarm * paint * warm * (0.5 + up * 0.9) + uWarm * 0.09 * pow(1.0 - abs(n.y), 3.0) * smoothstep(0.3, 0.8, vL.y);
    // The glass: a screen in front and behind under the roof's edge, and the doors' windows with a pillar between them.
    float z = vL.z, x = abs(vL.x), y = vL.y;
    c += uLow * up * (0.26 * smoothstep(0.1, 1.35, z) * step(z, 1.4) + 0.2 * smoothstep(3.4, 2.1, z) * step(1.9, z)); // the evening lies along the bonnet and the roof
    float seam = max(step(z, 1.34) * smoothstep(0.02, 0.006, abs(x - 0.6 - 0.1 * z)) * smoothstep(0.2, 0.3, z), step(x, 0.72) * smoothstep(0.022, 0.008, abs(z - 1.35))) * up;
    seam = max(seam, step(0.5, x) * (1.0 - up) * smoothstep(0.016, 0.006, min(abs(z - 1.55), abs(z - 2.62))) * step(0.4, y) * step(y, 0.95));
    c *= 1.0 - 0.5 * seam;                                                              // the bonnet's edge and the doors'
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
  varying vec2 vAt; uniform float uDot; uniform vec3 uLens; // half the window over the focal length, and where the horizon is
  ${AIR}
  void main() { vec3 d = normalize(vec3(vAt.x * uLens.x, (vAt.y - uLens.z) * uLens.y, -1.0)); d.y = abs(d.y);
    vec2 cell = floor(gl_FragCoord.xy / uDot); float star = hash(cell * 0.731), s = length(fract(gl_FragCoord.xy / uDot) - 0.5); // a few stars, once it is dark
    vec3 stars = vec3(0.85) * step(0.9982, star) * smoothstep(0.5, 0.1, s) * uEve * uEve * smoothstep(0.1, 0.5, d.y) * (0.5 + 0.5 * sin(uTime * (0.6 + fract(star * 977.0)) + star * 9000.0) * 0.5);
    gl_FragColor = vec4(air(d) + stars + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
  }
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
  const rubber = at.length;
  for (const x of [-0.98, 0.98]) { // the mirrors
    const w = new THREE.BoxGeometry(0.2, 0.13, 0.1).translate(x, 0.99, 1.72), n = at.length, p = w.attributes.position;
    for (let i = 0; i < p.count; i++) at.push([p.getX(i), p.getY(i), p.getZ(i)]);
    faces.push(...[...w.index.array].map((i) => i + n));
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3));
  g.setAttribute('aWheel', new THREE.Float32BufferAttribute(at.map((_, i) => (i >= cut.length * R && i < rubber ? 1 : 0)), 1));
  g.setIndex(faces); g.computeVertexNormals();
  return g;
}

/** The cloth of an awning, from the wall (x = 0) out over the pavement (x = -1), a unit long: a slope and its fall. */
function clothShape() {
  const g = new THREE.BufferGeometry(), a = [0, 1, -0.5], b = [0, 1, 0.5], c = [-1, 0.26, -0.5], d = [-1, 0.26, 0.5], e = [-1, 0, -0.5], f = [-1, 0, 0.5];
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, b, d, c, c, d, e, d, f, e].flat(), 3));
  g.computeVertexNormals();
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

/**
 * What each practice area builds on its plot, its own moment on the street. `up`: its houses, each [back from the front
 * line, from, to along the plot, deep, floors]; `old`: floors of the house that makes room for them; `green`: trees that
 * grow with it. An area this list doesn't know gets the plain one.
 */
const PLAIN = { up: [[0, 0, 22, 12, 4], [7, 9, 21, 11, 6]], green: 3 };
const BUILDS = { // low enough for their roofs, and the crane over them, to be in the window from where the drive stands
  'urban-renewal': { old: 2, up: [[0, 0, 22, 12, 4], [7, 9, 21, 11, 6]], green: 4 },                               // the old house makes room for a new one
  'master-plans': { up: [[0, 0, 7, 10, 2], [0, 8.4, 14.6, 10, 3], [0, 16, 22, 10, 4], [13, 5, 16, 11, 6]], green: 5 }, // a whole quarter, step by step
  'detailed-plans': { up: [[0, 1, 21, 13, 5]], green: 5 },
  'national-plans': { up: [[0, 0, 6.4, 12, 5], [0, 7.8, 14.2, 12, 5], [0, 15.6, 22, 12, 5]], green: 3 },
  'open-spaces': { park: true, up: [[9, 9, 14, 5, 1]], green: 16 },
  'rural-arab': { up: [[0, 0, 6.4, 9, 1], [0, 8, 13.6, 10, 2], [0, 15.4, 22, 9, 1], [11, 3, 11, 9, 3], [12, 13, 21, 9, 3]], green: 7 },
};

/** The whole street for the signs of these areas and the control company's after them: what stands where, and who. */
function survey(areas) {
  const stops = areas.length + 1;
  const d = dice(20261224), houses = [], parts = [], trees = [], glows = [], built = [], fittings = [], cranes = [], cloths = [], people = [];
  const plaster = [mixed(color.mapBuildingFace, color.worksLight, 0.34), mixed(color.mapBuildingFace, color.nightInk, 0.24), mixed(color.nightLine, color.worksLight, 0.16)];
  const dark = mixed(color.nightDeep, color.mapBuildingFace, 0.45), steel = mixed(color.nightDeep, color.mapSky, 0.4), white = mixed(color.mapSky, color.nightInk, 0.5);
  const part = (x, y, z, w, h, l, c, self = 0) => parts.push([x, y, z, w, h, l, c.x, c.y, c.z, self]);
  const warm = mixed(color.works, color.worksLight, 0.75);
  const cloth = [mixed(color.mapTree, color.night2, 0.2), mixed(color.mapSky, color.night2, 0.25), mixed(color.danger, color.mapBuildingFace, 0.62)], timber = mixed(color.worksDeep, color.mapBuildingFace, 0.76), pot = mixed(color.mapBuildingFace, color.nightInk, 0.2);
  /** Something green: loose leaves on two cards, as wide and as high as they are. */
  const green = (x, y, z, w, h) => { for (const k of [0, 1]) trees.push([x + d.of(-0.06, 0.06), y - h * 0.32, z + (k - 0.5) * 0.3, w * d.of(0.9, 1.15), h * d.of(1, 1.25), 1, d.one([0.5, 0.75]) + 0.01, d.of(0.95, 1.3), -99]); };
  /** A tree: two whole ones in one, and loose crowns before and behind it. `sign`: it grows up as the drive stands there. */
  const tree = (x, z, h, w, shade, sign = -99) => {
    trees.push([x, 0, z, w, h, 1, d.one([0, 0.25]) + 0.01, shade, sign]);
    for (let c = 0; c < (LIGHT ? 2 : 4); c++) trees.push([x + d.of(-0.7, 0.7), h * d.of(0.3, 0.42), z + (c - 1.5) * 0.9, w * d.of(0.7, 0.92), h * d.of(0.5, 0.62), 1, d.one([0.5, 0.75]) + 0.01, shade * d.of(0.84, 1.1), sign]);
  };

  // Who is on the road: clothes in the scene's own colours, and nobody in orange, which is what LOG plans.
  const wear = [mixed(color.mapSky, color.nightInk, 0.16), mixed(color.mapTreeLit, color.mapSky, 0.3), mixed(color.mapRoadNational, color.nightInk, 0.35), mixed(color.nightInk, color.mapSky, 0.18), mixed(color.danger, color.mapBuildingFace, 0.58), rgb(color.nightLine), mixed(color.mapSea, color.mapSky, 0.4)];
  const trousers = [rgb(color.night2), rgb(color.nightLine), mixed(color.night2, color.worksDeep, 0.3), mixed(color.mapSky, color.night2, 0.4)];
  const CARD = { [WALKER]: [0.9, 1.86], [COAT]: [0.9, 1.86], [DOG]: [1.5, 1.86], [CYCLIST]: [0.9, 1.86], [STANDING]: [0.9, 1.86], [WINDOW]: [0.8, 1.86], [TABLE]: [2.3, 1.56], [WAVER]: [1.2, 2] };
  /** `id` picks the hair, the bag and which way someone faces; `v` is how fast they go, away from the drive under zero. */
  let last = null;
  const person = (kind, x, z, { v = 0, tall = d.of(0.94, 1.05), id = d.of(0, 1), y = 0 } = {}) => {
    const [w, h] = CARD[kind], t = (last = d.one(wear.filter((c) => c !== last))), l = d.one(trousers); // no two in a row in the same coat
    people.push([x, y, z, w * tall, h * tall, 1, kind, id, v, tall, t.x, t.y, t.z, l.x, l.y, l.z]);
  };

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
        if (back === 0 && d.chance(0.34)) for (let g = 0; g < 2; g++) green(s * (front - out + 0.22), y + 0.55, z + d.of(-0.4, 0.4) * w, d.of(0.7, 1.1), d.of(0.6, 1));
        if (back === 0 && f < 4 && d.chance(0.07)) person(STANDING, s * (front - out + 0.45), z + d.of(-0.3, 0.3) * w, { y });
      }
    }
    if (shops && back === 0) for (let z = from + 2.6; z < to - 2.2; z += d.of(4.4, 6)) {
      if (d.chance(0.62)) { const t = d.one(cloth); cloths.push([s * front, 2.72, -z, s * 1.7, 0.92, d.of(3.2, 4.2), t.x, t.y, t.z]); }
      if (d.chance(0.45)) { const at = -z - 2.4, x = s * (front - 0.42); part(x, 0, at, 0.5, 0.5, 0.95, pot); green(x, 0.44, at, 0.95, 0.9); }
      if (d.chance(0.16)) person(WINDOW, s * (front - 1.15), -z + d.of(-0.8, 0.8));
    }
    if (floors < 11) for (let k = 0; k < l / 5; k++) { // water tanks and their panels: the roofs of this country
      const z = -(from + d.of(1.5, l - 1.5)), x = s * (front + d.of(0.8, deep * 0.5));
      part(x, h, z, 0.62, 1.15, 0.62, white); part(x - s * 0.9, h, z, 0.9, 0.7, 1.5, dark);
    }
    return h;
  }

  /** What goes up on the plot past sign k. It has dice of its own, so the street round it stays the same whatever is built. */
  function raise(k, { up, old, green: grow = 0, park }) {
    const o = k * STEP + PLOT[0], e = dice(900 + k), high = Math.max(...up.map((u) => u[4]));
    if (old) built.push([WALL + 1 + 5.5, 0, -(o + 11), 11, SHOP + old * FLOOR, 19, e.of(0, 1), 3.4, 0.5, 0, k, -1, SHOP + old * FLOOR]);
    up.forEach(([back, from, to, deep, floors], i) => {
      const shops = back === 0 && floors > 3 ? 1 : 0, h = floors * FLOOR + (shops ? SHOP : 0.6) + 1.1, l = to - from, late = k + i * 0.035, x = WALL + back, z = -(o + (from + to) / 2);
      built.push([x + deep / 2, 0, z, deep, h, l, 0.12 + 0.1 * i, 3.4, 0.86, shops, late, 1, h]);
      const c = plaster[i % 2], base = shops ? SHOP : 0.6, w = l * (l > 12 ? 0.36 : 0.62);
      const fit = (px, py, pz, pw, ph, pl, q) => fittings.push([px, py, pz, pw, ph, pl, q.x, q.y, q.z, 0, late, 1, h]);
      if (!park) for (let f = shops ? 0 : 1; f < floors; f++) for (const s of l > 12 ? [-0.25, 0.25] : [0]) {
        const y = base + f * FLOOR, pz = z + s * l;
        fit(x - 0.75, y - 0.1, pz, 1.5, 0.18, w, c); fit(x - 1.5, y + 0.08, pz, 0.09, 0.85, w, dark); fit(x - 1.5, y + 0.93, pz, 0.1, 0.07, w, white);
      }
    });
    // The trees of the new place, along its front, or all over it where it is a park.
    for (let i = 0; i < grow; i++) {
      const h = e.of(4.6, 6.4), x = park ? WALL + e.of(-1.5, 17) : WALL - 1.4, z = -(o + (park ? e.of(0, 22) : 1.5 + (i * 20) / Math.max(1, grow - 1)));
      tree(x, z, h, h * 0.9, e.of(0.95, 1.2), k + e.of(0, 0.08));
    }
    if (park) {
      part(WALL + 9, 0.02, -(o + 11), 20, 0.05, 23, mixed(color.mapTree, color.mapTreeLit, 0.35), 0.12);
      for (let i = 0; i < 6; i++) glows.push([WALL + (i % 2 ? 3 : 8), 2.6, -(o + 1.5 + i * 3.8), 2.2, 2.2, 1, warm.x, warm.y, warm.z, 0.8]);
    } else if (high > 3) cranes.push({ sign: k, x: WALL + 15, z: -(o + 25), high: 26 });
  }

  for (let k = -3; k < stops + 6; k++) {
    const o = k * STEP, a = o + CROSS[1] + 0.8, b = o + STEP + CROSS[0] - 0.8;
    for (const s of [-1, 1]) {
      const plan = s === 1 && k >= 0 && k < stops - 1;
      let z = a;
      if (plan) {
        raise(k, BUILDS[areas[k]] || PLAIN);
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
        tree(x, -t, h, w, shade);
        if (d.chance(0.3)) { // a bench by the tree
          const bx = s * (KERB + 3.1); part(bx, 0.42, -t - 2.6, 0.46, 0.06, 1.7, timber, 0.1); part(bx - s * 0.24, 0.6, -t - 2.6, 0.05, 0.3, 1.7, timber, 0.1);
          for (const k of [-0.65, 0.65]) part(bx, 0, -t - 2.6 + k, 0.4, 0.42, 0.06, dark);
        }
      }
    }
  }

  // A cafe on the corner before every sign, its tables out on the pavement under a string of small lamps.
  for (let k = -1; k < stops + 3; k++) {
    const s = -1, z0 = -(k * STEP) + 7.4;
    for (let t = 0; t < 4; t++) {
      const x = s * (t % 2 ? 10.3 : 12), z = z0 - t * 1.9;
      if (t !== 2) person(TABLE, x, z, { tall: 1 }); else { part(x, 0.7, z, 0.66, 0.04, 0.66, timber, 0.2); part(x, 0, z, 0.05, 0.7, 0.05, dark); }
    }
    person(STANDING, s * 12.3, z0 - 7.4, { id: 0.61 });
    // Across the side street somebody waits with a child, and the child waves to whoever drives by.
    person(COAT, s * 9.5, z0 - 23.2, { id: 0.3, v: 0 }); person(WAVER, s * 8.8, z0 - 23, { tall: 0.72, id: 0.53 });
    for (const [z, x0, x1] of [[z0 + 0.9, 12.9, 7.6], [z0 - 6.2, 12.9, 7.6]]) for (let i = 0; i <= 10; i++) {
      const t = i / 10; glows.push([s * (x0 + (x1 - x0) * t), 3.5 - 0.62 * Math.sin(Math.PI * t) + 0.3 * t, z, 0.5, 0.5, 1, warm.x, warm.y, warm.z, 1]);
    }
    for (const x of [8.3, 12.6]) { part(s * x, 0, z0 + 1.6, 0.5, 0.5, 0.5, pot); green(s * x, 0.44, z0 + 1.6, 0.9, 1.1); }
  }
  // The people on their way, both sides, and a bicycle by each kerb. They go round in the stretch the drive can see.
  const N = LIGHT ? 5 : 8;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const v = (d.chance(0.5) ? -1 : 1) * d.of(0.95, 1.3), x = s * d.of(8.2, 9.1), z = -(i + d.of(0.15, 0.85)) * (132 / N), kind = d.one([WALKER, COAT, WALKER, COAT, DOG]);
    person(kind, x, z, { v });
    if (kind !== DOG && d.chance(0.42)) person(d.one([WALKER, COAT]), x + s * 0.6, z - 0.12, { v, tall: d.chance(0.35) ? 0.68 : d.of(0.94, 1.05) }); // with someone: a friend, or a child
  }
  person(CYCLIST, KERB - 0.75, -34, { v: -4.4, id: 0.3 }); person(CYCLIST, -(KERB - 0.75), -92, { v: 4.1, id: 0.72 });

  // Lamps: a thin post by the kerb, an arm over the road.
  for (let z = 4 * LAMPS; z > -(stops + 6) * STEP; z -= LAMPS) for (const s of [-1, 1]) {
    const at = z - s * (LAMPS / 4) + LAMPS / 2;
    part(s * (KERB + 0.7), 0, at, 0.13, 8.3, 0.13, steel);
    part(s * (KERB - 0.1), 8.24, at, 1.7, 0.09, 0.09, steel);
    part(s * (KERB - 0.8), 8.14, at, 0.9, 0.09, 0.24, warm, 2.6);
    glows.push([s * (KERB - 0.8), 8.1, at, 4.4, 4.4, 1, warm.x, warm.y, warm.z, 0.95]);
  }
  const birds = [];
  for (let k = 0; k < stops; k++) { const e = dice(77 + k); for (let i = 0; i < (LIGHT ? 7 : 11); i++) birds.push([k, k % 2 ? -1 : 1, e.of(0, 1), e.of(0, 1)]); }
  return { houses, parts, trees, glows, built, fittings, cranes, birds, cloths, people };
}

/**
 * The scene on a canvas, for the signs of these areas. draw() shows it from z metres down the road. `story` is how far the
 * scroll is, in signs: what is planned goes up by it and the evening goes on by it, also while the drive stands. `lamps`
 * is how far the street lamps have come on, 0 to 1, and `wide` how much wider the lens is than at rest. `time` moves the
 * traffic, so stopping the clock stops the street.
 */
export function roadScene(canvas, areas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.autoClear = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders give display values

  const cream = mixed(color.worksLight, color.nightInk, 0.55);
  // The evening, from the last of the sun to the dark: the sky over the houses, the band above the roofs, the light at the
  // end of the road, and what the sky still gives the walls.
  const v3 = (...v) => new THREE.Vector3(...v);
  const EVENING = [
    { uZenith: mixed(color.mapSea, color.mapSky, 0.3), uLow: rgb(color.mapSky).lerp(mixed(color.danger, color.worksLight, 0.42), 0.62), uGlow: mixed(color.logoOrangeDeep, color.worksLight, 0.55).multiplyScalar(1.2), uDay: v3(1.6, 1.36, 1.3) },
    { uZenith: mixed(color.night, color.mapSea, 0.22), uLow: rgb(color.mapSky).lerp(mixed(color.danger, color.worksLight, 0.42), 0.26), uGlow: mixed(color.logoOrangeDeep, color.worksLight, 0.62).multiplyScalar(1.06), uDay: v3(1.14, 1.08, 1.08) },
    { uZenith: mixed(color.nightDeep, color.night, 0.6), uLow: mixed(color.night2, color.mapSky, 0.42), uGlow: mixed(color.logoOrangeDeep, color.worksLight, 0.5).multiplyScalar(0.62), uDay: v3(0.8, 0.86, 0.96) },
  ];
  const air = { uZenith: { value: v3() }, uLow: { value: v3() }, uGlow: { value: v3() }, uDay: { value: v3() }, uWarm: { value: mixed(color.works, color.worksLight, 0.62) }, uTime: { value: 0 }, uEve: { value: 0 }, uFront: { value: 0 }, uStory: { value: -2 } };
  function evening(t) { // 0 the sun has just gone, 1 night
    const [a, b, k] = t < 0.45 ? [EVENING[0], EVENING[1], t / 0.45] : [EVENING[1], EVENING[2], (t - 0.45) / 0.55];
    for (const key in a) air[key].value.lerpVectors(a[key], b[key], k);
    air.uEve.value = t;
  }
  const shade = (vertexShader, fragmentShader, uniforms = {}, more = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...air, ...uniforms }, ...more });
  const BUILD = { defines: { BUILD: 1 } };
  const glass = { uGlass: { value: mixed(color.night, color.mapSky, 0.42) } };
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), flat = new THREE.PlaneGeometry(1, 1);

  const town = survey(areas), scene = new THREE.Scene(), street = new THREE.Group(), over = new THREE.Group();
  scene.matrixAutoUpdate = false;
  const uLens = { value: new THREE.Vector3(1, 1, 0) }, uDot = { value: 2 };
  const sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), shade(SKY_V, SKY_F, { uLens, uDot }, { depthWrite: false, depthTest: false }));
  sky.frustumCulled = false; sky.renderOrder = -1;

  const cars = traffic(), cranes = yard(town.cranes), partMat = shade(PART_V, PART_F);
  const people = many(card, shade(PEOPLE_V, peopleShader(AIR), { uSkin: { value: mixed(color.worksLight, color.slate, 0.36) }, uHair: { value: mixed(color.nightDeep, color.worksDeep, 0.24) }, uShoe: { value: rgb(color.nightDeep) }, uLamp: { value: mixed(color.worksLight, color.nightInk, 0.4) }, uTail: { value: mixed(color.danger, color.logoOrangeDeep, 0.38) } }, { transparent: true, depthWrite: false }), town.people, [['aWho', 4], ['aTop', 3], ['aLow', 3], ['aSize', 3]]);
  people.renderOrder = 1; // over the glass of the planned house, under nothing
  const glowMat = shade(GLOW_V, GLOW_F, {}, { defines: { LAMP: 1 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const walls = { ...glass, uGreen: { value: mixed(color.mapTreeLit, color.worksLight, 0.2) }, uWall: { value: mixed(color.night2, color.worksDeep, 0.16) }, uWallLit: { value: mixed(color.mapSky, color.worksLight, 0.2) }, uIn: { value: mixed(color.worksLight, color.nightInk, 0.08) }, uInWhite: { value: cream }, uInCool: { value: mixed(color.mapRoadNational, color.nightInk, 0.3) } };
  const works = { uWorks: { value: rgb(color.works) } };
  street.add(
    many(box, shade(HOUSE_V, HOUSE_F, walls), town.houses, [['aHouse', 4], ['aSize', 3]]),
    many(box, partMat, town.parts, [['aTint', 4]]),
    birds(town.birds),
    many(clothShape(), shade(CLOTH_V, CLOTH_F, { uCloth: { value: mixed(color.nightInk, color.worksLight, 0.35) } }, { side: THREE.DoubleSide }), town.cloths, [['aTint', 3], ['aSize', 3]]),
    many(card, shade(TREE_V, TREE_F, { uLeaves: { value: leaves() }, uTree: { value: mixed(color.mapTree, color.night, 0.35) }, uTreeLit: { value: rgb(color.mapTreeLit) } }), town.trees, [['aLeaf', 3]]),
    cars.bodies,
    people,
  );
  if (areas.length) {
    street.add(
      many(box, shade(HOUSE_V, HOUSE_F, { ...walls, ...works, uWall: { value: mixed(color.mapSky, color.nightInk, 0.24) }, uWallLit: { value: mixed(color.mapSky, color.worksLight, 0.5) } }, BUILD), town.built, [['aHouse', 4], ['aBuild', 3], ['aSize', 3]]),
      many(box, shade(PART_V, PART_F, {}, BUILD), town.fittings, [['aTint', 4], ['aBuild', 3]]),
    );
    if (cranes) over.add(cranes.bars);
  }
  if (areas.length) over.add(
    many(box, shade(HOUSE_V, PLAN_F, works, { ...BUILD, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), town.built.filter((q) => q[11] > 0), [['aHouse', 4], ['aBuild', 3], ['aSize', 3]]),
  );
  over.add(
    many(flat, glowMat, town.glows, [['aGlow', 4]]),
    cars.lights,
  );
  const mirror = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false });
  const uWindow = { value: new THREE.Vector2(1, 1) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 1200, 1, 1).rotateX(-Math.PI / 2), shade(GROUND_V, GROUND_F, { uMirror: { value: mirror.texture }, uWindow, uRoad: { value: mixed(color.nightDeep, color.slate, 0.36) }, uPave: { value: mixed(color.slate, color.worksLight, 0.12) }, uPaint: { value: rgb(color.nightInk) } }));
  const world = new THREE.Group().add(street, over);
  scene.add(sky, world, ground, cars.under);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.4, 900);

  /** Cars on two lanes, away on the right and coming on the left; each goes round in the stretch the drive can see. */
  function traffic() {
    const d = dice(5), N = LIGHT ? 6 : 8, SPAN = 330, list = [], bodies = [], lights = [];
    const tail = mixed(color.danger, color.logoOrangeDeep, 0.38), head = mixed(color.worksLight, color.nightInk, 0.55);
    for (let i = 0; i < N; i++) {
      const away = i % 2 === 0;
      list.push({ away, x: away ? 2.15 : -2.15, from: (i / N) * SPAN + d.of(-12, 12), v: away ? 6.4 : 7 }); // one lane, one speed: nobody drives through anybody
      // The ones that pull out on the right cross the chapter's title, so those are the dark ones.
      const c = d.one(away ? [mixed(color.nightDeep, color.mapBuildingFace, 0.8), rgb(color.nightLine), mixed(color.nightDeep, color.night2, 0.6)] : [mixed(color.mapSea, color.mapRoadNational, 0.5), mixed(color.danger, color.night2, 0.55), mixed(color.mapTreeLit, color.mapSky, 0.35), mixed(color.worksLight, color.nightInk, 0.42)]);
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

  function birds(list) {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -0.1, 0, 0, 0.12, 0, 1, 0.02, 0, 0, 0.12, 0, 0, -0.1, 0, -1, 0.02, 0], 3));
    return many(g, shade(BIRD_V, BIRD_F, { uBird: { value: mixed(color.nightDeep, color.mapSky, 0.3) } }, { side: THREE.DoubleSide }), list.map((q) => [0, 0, 0, 1, 1, 1, ...q]), [['aBird', 4]]);
  }

  /** The cranes, one behind every house that goes up: it rises with the plan's lines, swings its loads up while the floors go up, and leaves. */
  function yard(list) {
    if (!list.length) return null;
    const REACH = 25, bars = list.flatMap(({ high }) => [[1.2, high, 1.2, 0], [REACH, 1, 1, 0], [2, 1.2, 1.2, 1], [1.2, 1.5, 1.2, 1], [0.07, 1, 0.07, 1], [3.6, 0.28, 2.2, 1]]);
    const mesh = many(box, shade(CRANE_V, CRANE_F, { uSteel: { value: mixed(color.mapSky, color.nightInk, 0.5) } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), bars.map((q) => [0, 0, 0, 1, 1, 1, ...q]), [['aBar', 4]]);
    const turn = new THREE.Matrix4(), M = new THREE.Matrix4(), S = new THREE.Matrix4();
    const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    return {
      bars: mesh,
      to(story, time) {
        list.forEach(({ sign, x, z, high }, i) => {
          const q = story - sign, h = high * soft((q + 0.74) / 0.36) * (1 - soft((q - 0.14) / 0.3));
          const put = (n, m, w, t, l) => mesh.setMatrixAt(i * 6 + n, m.multiply(S.makeScale(w, t, l)));
          if (h < 1) { for (let n = 0; n < 6; n++) mesh.setMatrixAt(i * 6 + n, S.makeScale(0, 0, 0)); return; }
          const work = soft((q + 0.42) / 0.54), at = (work * 3) % 1, down = Math.sin(Math.PI * at) ** 2, rope = 2 + (h - 9) * 0.8 * down;
          turn.makeRotationY(2.5 - 2.1 * work + 0.03 * Math.sin(time * 0.5)).setPosition(x, 0, z);
          const on = (dx, dy) => M.copy(turn).multiply(S.makeTranslation(dx, dy, 0));
          put(0, on(0, 0), 1.2, h, 1.2); put(1, on(REACH / 2 - 6.5, h - 3), REACH, 1, 1); put(2, on(-5.4, h - 4.1), 2, 1.2, 1.2); put(3, on(0.9, h - 4.6), 1.2, 1.5, 1.2);
          put(4, on(12, h - 3 - rope), 0.07, rope, 0.07); put(5, on(12, h - 3.3 - rope), 3.6, 0.28, 2.2);
        });
        mesh.instanceMatrix.needsUpdate = true;
      },
    };
  }

  const FULL = Math.min(devicePixelRatio || 1, LIGHT ? 1.5 : 1.75);
  let W = 1, H = 1, ratio = FULL, shown = null;
  function fit() {
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    renderer.getDrawingBufferSize(uWindow.value);
    uDot.value = 1.6 * ratio;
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
    seen0 = [camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5], uLens.value.x, uLens.value.y];
    fit();
  }

  let seen0 = [1, 1, 1, 1]; // the lens at rest
  function draw(view) {
    const { z, time, story, lamps = 1, wide = 1 } = shown = view, E = camera.projectionMatrix.elements;
    air.uTime.value = time; air.uStory.value = story;
    // The dusk is long, as one wishes it: it stays warm by every sign, and the night comes down on the way to the last.
    const last = areas.length - 1;
    evening(story <= last ? 0.5 * Math.max(0, (story + 1.1) / (last + 1.1)) : Math.min(1, 0.5 + 0.42 * (story - last)));
    air.uFront.value = lamps >= 1 ? -1e5 : 112 - 620 * lamps ** 1.6;
    E[0] = seen0[0] / wide; E[5] = seen0[1] / wide; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    uLens.value.x = seen0[2] * wide; uLens.value.y = seen0[3] * wide;
    cranes?.to(story, time);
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
