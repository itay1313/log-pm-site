/**
 * The hero scene: Israel as a dark navy plate, the city rising in orange as you approach.
 *
 * Three levels of detail from OpenMapTiles vector tiles (OpenFreeMap, no account):
 *   national z8  — sea + main roads, drawn in with a radial reveal on load
 *   regional z11 — the road grid, faded in below ~160 km
 *   detail   z14 — every road + extruded buildings that rise out of the ground below ~40 km
 * LOG's own plan boundaries (from the CMS) sit on top as orange plates with a white edge.
 *
 * The scene knows nothing about the DOM UI; hero.js asks it for screen positions every frame.
 */
import { breathe } from '../breathe.js';
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { gsap } from 'gsap';
import earcut from 'earcut';
import { color } from '../tokens/tokens.js';
import { toLocal, toLngLat, lngLatToTile, tilesInBox, tileBoxLocal, ISRAEL_BOX, LAND } from './geo.js';
import { massing } from './massing.js';
import { T, EASE } from '../motion-values.js';
import { gather, shapeOf, OPEN, LINE, CUT, HALO } from './sign.js';
import BORDER from './israel-border.json'; // Israel's land border without Judea, Samaria and Gaza (OpenStreetMap; round Jerusalem, Natural Earth)

const C = {
  fog: color.mapFog,
  sea: color.mapSea,
  building: color.works, // the pinned orange city (PRODUCT.md brand commitments), in the brand orange itself
  // The city is an architect's line model: navy volumes, drawn in the brand orange (corners, roof line, floors).
  buildingFace: color.mapBuildingFace,
  buildingLine: color.works,
  roadNational: color.mapRoadNational,
  roadRegional: color.mapRoadRegional,
  road: color.mapRoad,
  roadMajor: color.mapRoadMajor,
  plan: color.works,
};
// North is up in every view of the home page (LOG asked for it, 22.12.2026): theta stays 0, so the camera stands
// south of what it looks at, the sea is on the left and the country reads the way every map of it does.
const NATIONAL = { tx: 0, tz: -20000, radius: 620000, phi: 0.3, theta: 0 };
export const HIGHEST = 900000; // as far up as a plan or a group ever takes the camera: Haifa to Eilat, clear of the header
// Home: Gush Dan, from the south, in the middle of the window: nothing stands beside the map (LOG, 23.12.2026).
const [HX, HZ] = toLocal(34.795, 32.05);
const HOME_WIDE = { tx: HX + 500, tz: HZ - 300, radius: 14500, phi: 0.86, theta: 0 };
// A narrow or upright window sees less to the sides, so it stands farther back.
const HOME_TALL = { tx: HX + 600, tz: HZ - 600, radius: 19000, phi: 0.78, theta: 0 };
/** Where the camera rests, for a map of this size. */
const homeFor = (w, h) => (w <= STACKED || w < h * 1.05 ? HOME_TALL : HOME_WIDE);
export const STACKED = 1000; // px: at this width and under, words lie under the map and not beside it
const TURN = 0.38; // with one plan the camera stands a little to its side, the way it does in "how we work": the houses show two walls
const ROUND = 0.16; // and goes this far round it while the visitor reads
const SWAY = 0.05; // the resting camera breathes this far, in tilt only: north never leaves the top
const MID_AT = 9000; // below this the full-detail z14 city takes over from the z13 one
const REGIONAL_AT = 170000;
const DETAIL_AT = 42000;
// Phones and touch screens get a lighter map: fewer tiles held, a lower pixel ratio, no glow pass.
const LIGHT = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const MAX_DETAIL_TILES = LIGHT ? 18 : 30;
const MAX_MID_TILES = LIGHT ? 9 : 12;
const MAX_REGIONAL_TILES = 16;
const MAX_SITE_TILES = LIGHT ? 16 : 30; // the city under one plan; a plan that needs more is a region, and has no houses to show

// The last line of each of the scene's own fragment shaders. three's materials end on this step; a hand-written
// shader has to ask for it. Into the composer's buffer it changes nothing (the output pass does the conversion), but
// the light map draws straight to the canvas, and without it the sea, the roads and the beacons went out as raw
// linear values: the sea near black, the lines faint, the orange too red.
const TO_SCREEN = '#include <colorspace_fragment>';

/** `home`: where the camera rests: over Gush Dan ('city'), or over the whole country ('country'). */
export async function createScene(container, { reduced = false, home = 'city' } = {}) {
  const homeOf = (w, h) => (home === 'country' ? restFrame?.() || NATIONAL : homeFor(w, h));
  const tiles = tileTemplate(); // the scene is built while the map server answers

  // Where the composer draws (a desktop), the canvas only takes its finished picture: smoothing that again costs a small GPU
  // half its time for nothing.
  const renderer = new THREE.WebGLRenderer({ antialias: LIGHT, stencil: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, LIGHT ? 1.5 : 1.75));
  container.appendChild(renderer.domElement);
  await breathe(); // the graphics card has answered; the scene is the next piece of work

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(C.fog, 1e5, 1e6);
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 1e7);
  // A trace of glow only: the survey sheet is printed, not lit (no SaaS halo).
  // The stencil keeps a plan's ground off the sea (setSite).
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, stencilBuffer: true }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.14, 0.35, 0.78);
  bloom.enabled = !LIGHT;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // Light, not paint: a warm sky over navy ground, and a low warm sun.
  scene.add(new THREE.HemisphereLight(0xfff1e2, color.night2, 1.35)); // colour-ok: light temperature
  const sun = new THREE.DirectionalLight(0xfff4ea, 2.6); // colour-ok: light temperature
  sun.position.set(-0.55, 1, 0.35);
  scene.add(sun);

  const controls = new MapControls(camera, renderer.domElement);
  // MapControls sets touch-action: none on the canvas, which kept a phone from scrolling the page off the map
  // (the map fills the first screen). One finger scrolls the page; two fingers still move and pinch the map.
  renderer.domElement.style.touchAction = 'pan-y';
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.screenSpacePanning = false;
  controls.minDistance = 450;
  controls.maxDistance = 1200000;
  controls.maxPolarAngle = 1.18;
  controls.enableZoom = false; // the wheel is zoomAt()'s and two fingers are pinch()'s, below
  controls.zoomSpeed = 1.4;
  controls.rotateSpeed = 0.5;
  controls.autoRotateSpeed = -0.12;

  // Materials --------------------------------------------------------------
  const fogUniforms = { uFogNear: { value: 1e5 }, uFogFar: { value: 1e6 } };
  const revealUniforms = {
    uReveal: { value: reduced ? 1e9 : 0 },
    uCenter: { value: new THREE.Vector2(NATIONAL.tx, NATIONAL.tz) },
    uBox: { value: new THREE.Vector4(...tileBoxLocal(...ISRAEL_BOX, 8)) },
  };
  // Seen as a country, the roads beyond Israel's border step back, so its shape reads without a word (LOG, 24.12.2026).
  const landUniforms = { ...countryMask(), uOut: { value: 1 } };
  const mat = {
    national: lineMaterial(C.roadNational, 0.42, { ...fogUniforms, ...landUniforms }, revealUniforms),
    regional: lineMaterial(C.roadRegional, 0.0, { ...fogUniforms, ...landUniforms }),
    road: lineMaterial(C.road, 0.0, fogUniforms),
    roadMajor: lineMaterial(C.roadMajor, 0.0, fogUniforms),
    rail: lineMaterial(C.road, 0.0, fogUniforms),
    sea: seaMaterial(C.sea, reduced ? 1 : 0, revealUniforms),
    building: siteBuildings(new THREE.MeshLambertMaterial({ color: C.buildingFace, emissive: color.nightDeep, side: THREE.FrontSide }), C.buildingLine, reduced ? 1 : 0),
    planFill: new THREE.MeshBasicMaterial({ color: C.plan, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
    planFillLarge: new THREE.MeshBasicMaterial({ color: C.plan, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
    planEdge: lineMaterial(C.plan, 1.0, fogUniforms),
    planEdgeLarge: lineMaterial(C.plan, 1.0, fogUniforms),
  };

  // A plan is drawn once it is large enough to be seen; until then its sign stands for it (sign.js). One plan at a time lights under the pointer.
  const planUniforms = { uFocal: { value: 1000 }, uHot: { value: -1 }, uHotK: { value: 0 } };
  for (const line of [mat.planEdge, mat.planEdgeLarge]) { line.defines.PLAN = 1; Object.assign(line.uniforms, planUniforms); }
  for (const fill of [mat.planFill, mat.planFillLarge]) opensInto(fill, planUniforms);

  // Where there is water the stencil says so: a plan's ground is drawn on land only, and its line runs on over the sea, faint.
  Object.assign(mat.sea, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });

  // The plans' fills lie on the land, which is the night sky's fog colour.
  const setPlanFill = glassFill(mat.planFill, C.fog), setPlanFillLarge = glassFill(mat.planFillLarge, C.fog);

  const groups = { national: new THREE.Group(), regional: new THREE.Group(), mid: new THREE.Group(), detail: new THREE.Group(), plans: new THREE.Group() };
  Object.values(groups).forEach((g) => scene.add(g));

  // Tiles -------------------------------------------------------------------
  const pool = [0, 1].map(() => new Worker(new URL('./tile-worker.js', import.meta.url), { type: 'module' }));
  const waiting = new Map();
  let seq = 0, rr = 0;
  pool.forEach((w) => (w.onmessage = (e) => { const cb = waiting.get(e.data.id); waiting.delete(e.data.id); cb?.(e.data); }));
  const fetchTile = (z, x, y, mode) => new Promise((resolve) => {
    const id = ++seq;
    waiting.set(id, resolve);
    tiles.then((tpl) => pool[rr++ % pool.length].postMessage({ id, url: tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y), z, x, y, mode: mode === 'mid' ? 'detail' : mode }));
  });

  const loaded = { regional: new Map(), mid: new Map(), detail: new Map() };
  const places = [];

  function addTile(data, mode, key) {
    if (data.error) return null;
    const holder = new THREE.Group();
    holder.userData.key = key;
    if (data.water) holder.add(mesh(data.water, null, mat.sea, 0));
    if (mode === 'national') {
      if (data.major) holder.add(segments(data.major, mat.national));
    } else if (mode === 'regional') {
      if (data.major) holder.add(segments(data.major, mat.regional));
      if (data.roads) holder.add(segments(data.roads, mat.regional));
    } else {
      if (data.major) holder.add(segments(data.major, mat.roadMajor));
      if (data.roads) holder.add(segments(data.roads, mat.road));
      if (data.rail) holder.add(segments(data.rail, mat.rail));
      if (data.bPos) {
        const b = mesh(data.bPos, data.bNor, mat.building, 2);
        if (data.bEdge) b.geometry.setAttribute('aEdge', new THREE.BufferAttribute(data.bEdge, 2));
        if (data.bSpot) b.geometry.setAttribute('aSpot', new THREE.BufferAttribute(data.bSpot, 2));
        b.userData.buildings = true;
        lightPlans(b);
        // Rise out of the ground, nearest tiles first.
        b.scale.y = 0.001;
        const centre = tileCentre(key);
        const d = centre.distanceTo(new THREE.Vector2(controls.target.x, controls.target.z));
        gsap.to(b.scale, { y: 1, duration: reduced ? 0 : 1.6, delay: reduced ? 0 : Math.min(0.9, d / 6000), ease: 'expo.out' });
        holder.add(b);
      }
    }
    if (data.places?.length) places.push(...data.places);
    const sphere = tileSphere(key);
    holder.traverse((o) => { if (o.geometry && !o.geometry.boundingSphere) o.geometry.boundingSphere = sphere; });
    groups[mode].add(holder);
    holder.traverse((o) => { if (o.geometry) coming.push(o); });
    return holder;
  }

  // A tile goes to the graphics card when it is first drawn. A whole city drawn for the first time stopped the camera for
  // a moment just before it landed, so tiles go ahead of time, one piece a frame: each is "drawn" once with a material
  // that shows nothing. This goes on while the map waits behind the opening.
  // It is drawn beside the canvas: a canvas that was drawn on, even with nothing, is put on the screen again, whole.
  const coming = [], early = new THREE.Scene(), unseen = new THREE.MeshBasicMaterial({ visible: false }), aside = new THREE.WebGLRenderTarget(1, 1);
  function sendAhead() {
    const { geometry } = coming.shift();
    if (geometry.userData.gone) return; // let go before its turn
    const stand = new THREE.Mesh(geometry, unseen);
    stand.frustumCulled = false;
    early.add(stand);
    renderer.setRenderTarget(aside);
    renderer.render(early, camera);
    renderer.setRenderTarget(null);
    early.clear();
  }

  /**
   * A tile's bounding sphere from its address: its square, half again for features drawn past the edge, and
   * room for the towers. Without it three.js scans every vertex of a new tile on its first frame in view.
   */
  function tileSphere(key) {
    const [z, x, y] = key.split('/').map(Number);
    const n = 2 ** z;
    const lng = (t) => (t / n) * 360 - 180;
    const lat = (t) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * t) / n))) * 180) / Math.PI;
    const [x0, z0] = toLocal(lng(x), lat(y)), [x1, z1] = toLocal(lng(x + 1), lat(y + 1));
    return new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 150, (z0 + z1) / 2), 0.75 * Math.hypot(x1 - x0, z1 - z0) + 400);
  }

  function tileCentre(key) {
    const [z, x, y] = key.split('/').map(Number);
    const n = 2 ** z;
    const lng = ((x + 0.5) / n) * 360 - 180;
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI;
    const [lx, lz] = toLocal(lng, lat);
    return new THREE.Vector2(lx, lz);
  }

  /** Ask for a tile once; `onWay` keeps the promise, for whoever has to know when it has landed. */
  const onWay = new Map();
  function bring(z, x, y, mode) {
    const map = loaded[mode], key = `${z}/${x}/${y}`;
    if (map.has(key)) return;
    map.set(key, null);
    onWay.set(key, fetchTile(z, x, y, mode).then((d) => {
      onWay.delete(key);
      if (!map.has(key)) return; // evicted while loading
      map.set(key, addTile(d, mode, key));
      evict(mode);
    }));
  }

  function ensureAround(lng, lat, mode) {
    const z = mode === 'detail' ? 14 : mode === 'mid' ? 13 : 11;
    const [cx, cy] = lngLatToTile(lng, lat, z);
    const ring = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (const [dx, dy] of ring) bring(z, cx + dx, cy + dy, mode);
  }

  // The city under the plan the camera is with: every tile of it, whatever the distance from the middle of the picture.
  const kept = new Set();
  let siteCity = false; // the plan's own houses are being shown from farther than the city usually is
  /** Load the houses a plan stands on (local x/z box). Returns false when it is a region and they would be too many. */
  function coverSite([x0, z0, x1, z1], radius) {
    kept.clear();
    siteCity = false;
    const z = radius < MID_AT ? 14 : 13, mode = z === 14 ? 'detail' : 'mid';
    const [w, n] = toLngLat(x0, z0), [e, s] = toLngLat(x1, z1);
    const [tx0, ty0] = lngLatToTile(w, n, z), [tx1, ty1] = lngLatToTile(e, s, z);
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > MAX_SITE_TILES) return false;
    const [mx, my] = [(tx0 + tx1) / 2, (ty0 + ty1) / 2], want = [];
    for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) want.push([x, y]);
    want.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my)); // the middle first
    for (const [x, y] of want) {
      kept.add(`${z}/${x}/${y}`);
      bring(z, x, y, mode);
    }
    siteCity = true;
    return true;
  }

  /** Raise blocks in thin lines where the plan's ground is open. Once every tile under it is here, so none stands on a house. Resolves true when there are any. */
  async function planOpenGround() {
    const { of, local, box } = site, keys = [...kept];
    if (!keys.length || !local) return false;
    await Promise.all(keys.map((k) => onWay.get(k)));
    await breathe();
    if (site.of !== of) return false; // another plan was opened meanwhile
    const houses = [], roads = [], water = [];
    for (const k of keys) {
      const tile = loaded.detail.get(k) || loaded.mid.get(k);
      if (!tile) return false; // a tile that failed may hide a whole quarter: better no block than one on a house
      tile.traverse((o) => {
        const p = o.geometry?.attributes.position?.array;
        if (p) (o.userData.buildings ? houses : o.material === mat.sea ? water : o.isLineSegments ? roads : []).push(p);
      });
    }
    if (site.planned) return true;
    const made = massing({ box, polys: local, houses, roads, water });
    if (!made) return false;
    const m = mesh(made.position, made.normal, plannedMat, 2);
    m.geometry.setAttribute('aEdge', new THREE.BufferAttribute(made.edge, 2));
    m.frustumCulled = false;
    site.planned = m;
    site.group.add(m);
    gsap.fromTo(plannedMat.uniforms.uGrow, { value: 0 }, { value: 1, duration: reduced ? 0 : T.scene, ease: EASE.travel });
    return true;
  }

  function evict(mode) {
    const map = loaded[mode];
    const max = mode === 'detail' ? MAX_DETAIL_TILES : mode === 'mid' ? MAX_MID_TILES : MAX_REGIONAL_TILES;
    if (map.size <= max) return;
    const t = new THREE.Vector2(controls.target.x, controls.target.z);
    const far = [...map.entries()].filter(([key, g]) => g && !kept.has(key)).sort((a, b) => tileCentre(b[0]).distanceTo(t) - tileCentre(a[0]).distanceTo(t));
    while (map.size > max && far.length) {
      const [key, g] = far.shift();
      g.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.geometry.userData.gone = true; } });
      groups[mode].remove(g);
      map.delete(key);
    }
  }

  // National layer, all at once.
  const nationalReady = Promise.all(tilesInBox(...ISRAEL_BOX, 8).map(([x, y]) => fetchTile(8, x, y, 'national').then((d) => addTile(d, 'national', `8/${x}/${y}`))));

  // Plans from the CMS ------------------------------------------------------
  // Only what LOG plans is orange: a building inside a plan carries aPlan = 1 and takes the orange in the shader,
  // the rest of the city stays in the night's own blue. Written per vertex when a tile arrives or the filter changes.
  const sites = []; // { ring, x0, x1, z0, z1 } for every plan drawn with the full fill
  function lightPlans(b) {
    const spot = b.geometry.attributes.aSpot.array, n = spot.length / 2; // the middle of the building each vertex belongs to
    const on = b.geometry.attributes.aPlan?.array.fill(0) ?? new Uint8Array(n);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = spot[i * 2], z = spot[i * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (const s of sites) {
      if (s.x1 < x0 || s.x0 > x1 || s.z1 < z0 || s.z0 > z1) continue;
      // A building's corners follow one another and share its middle, so each building is asked about once.
      let bx = NaN, bz = NaN, inside = false;
      for (let i = 0; i < n; i++) {
        const x = spot[i * 2], z = spot[i * 2 + 1];
        if (x !== bx || z !== bz) { bx = x; bz = z; inside = x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && inRing(x, z, s.ring); }
        if (inside) on[i] = 1;
      }
    }
    if (b.geometry.attributes.aPlan) b.geometry.attributes.aPlan.needsUpdate = true;
    else b.geometry.setAttribute('aPlan', new THREE.BufferAttribute(on, 1));
  }

  /** Every plan of one kind is one mesh, so a hundred plans cost four draws a frame and not two hundred; each corner says whose it is (aOwn). */
  function setPlans(features) {
    groups.plans.traverse((o) => o.geometry?.dispose());
    groups.plans.clear();
    sites.length = 0;
    const kinds = new Map([mat.planFillLarge, mat.planFill, mat.planEdgeLarge, mat.planEdge].map((m) => [m, { pos: [], own: [] }]));
    for (const f of features) {
      const b = f.properties.boundary;
      if (!b) continue;
      const polys = b.type === 'Polygon' ? [b.coordinates] : b.type === 'MultiPolygon' ? b.coordinates : [];
      const { size } = shapeOf(b);
      const put = (kind, x, y, z) => { const to = kinds.get(kind); to.pos.push(x, y, z); to.own.push(size, f.id); }; // its size and who it is, on every corner, so each plan opens and lights on its own
      for (const poly of polys) {
        const rings = poly.map((r) => r.map(([lng, lat]) => toLocal(lng, lat)));
        const flat = [], holes = [];
        let n = 0;
        rings.forEach((r, i) => { if (i) holes.push(n); for (const [x, z] of r) { flat.push(x, z); n++; } });
        const tri = earcut(flat, holes, 2);
        // Plans the size of a town (over 6 km²) would swamp the map: faint fill, keep the edge.
        let area = 0;
        for (let i = 0; i < tri.length; i += 3) {
          const a = tri[i] * 2, b = tri[i + 1] * 2, c = tri[i + 2] * 2;
          area += Math.abs((flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1])) / 2;
        }
        if (area <= 6e6) {
          const xs = rings[0].map((q) => q[0]), zs = rings[0].map((q) => q[1]);
          sites.push({ ring: rings[0], x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
        }
        const [fill, edge] = area > 6e6 ? [mat.planFillLarge, mat.planEdgeLarge] : [mat.planFill, mat.planEdge];
        for (const k of tri) put(fill, flat[k * 2], 4, flat[k * 2 + 1]);
        for (const r of rings) for (let i = 0; i < r.length - 1; i++) { put(edge, r[i][0], 6, r[i][1]); put(edge, r[i + 1][0], 6, r[i + 1][1]); }
      }
    }
    for (const [kind, { pos, own }] of kinds) {
      if (!pos.length) continue;
      const at = new Float32Array(pos), o = kind === mat.planFill || kind === mat.planFillLarge ? mesh(at, null, kind, 1) : segments(at, kind);
      o.geometry.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(own), 2));
      groups.plans.add(o);
    }
    for (const g of [groups.mid, groups.detail]) g.traverse((o) => { if (o.userData.buildings) lightPlans(o); });
  }

  // Beacons: the projects' signs over the whole country (sign.js), for the opening and the drive's national chapter, lit in turn as uLit runs 0 → 1.
  const beaconMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uLit: { value: 0 }, uAlpha: { value: 1 }, uPx: { value: 1 }, uWorks: { value: new THREE.Color(C.plan) }, uInk: { value: new THREE.Color(color.nightInk) }, uNight: { value: new THREE.Color(color.nightDeep) } },
    vertexShader: /* glsl */ `
      attribute float aOrder;
      attribute vec2 aSign; // the O's radius in CSS px, and its orange quarter
      uniform float uLit, uPx;
      varying float vOn, vSize;
      varying vec2 vSign;
      void main() {
        vOn = smoothstep(aOrder - 0.09, aOrder, uLit);
        vSign = aSign;
        vSize = (aSign.x + ${HALO.toFixed(1)}) * 2.0; // CSS px
        gl_PointSize = vSize * uPx;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uWorks, uInk, uNight;
      uniform float uAlpha, uPx;
      varying float vOn, vSize;
      varying vec2 vSign;
      void main() {
        if (vOn < 0.01) discard;
        vec2 p = (gl_PointCoord - 0.5) * vSize;
        float turn = fract(atan(p.x, -p.y) / 6.2831853); // clockwise from the top, 0 → 1
        float far = length(p), at = floor(turn * 4.0) + 1.0, now = 1.0 - step(0.5, abs(at - vSign.y)), soft = 0.5 / uPx;
        float half_ = (${LINE.toFixed(2)} + 0.5 * now) * 0.5;
        float line = 1.0 - smoothstep(half_ - soft, half_ + soft, abs(far - vSign.x));
        line *= step(turn, vOn); // the ring draws itself as it lights
        line *= smoothstep(${(CUT / 2).toFixed(3)} - soft, ${(CUT / 2).toFixed(3)} + soft, min(abs(p.x), abs(p.y)));
        line *= now > 0.5 ? 1.0 : at < vSign.y ? 0.95 : 0.5;
        // The halo: quiet night inside the ring, and round it a warm light that is gone before the next street.
        float bed = 0.55 * vOn * (1.0 - smoothstep(vSign.x, vSign.x + 4.0, far));
        float glow = vOn * (far < vSign.x ? mix(0.05, 0.36, far / vSign.x) : 0.36 * pow(max(0.0, 1.0 - (far - vSign.x) / ${HALO.toFixed(1)}), 2.2));
        ${LIGHT ? '' : 'bed = pow(bed, 0.65); glow = pow(glow, 1.65); // the wide map mixes in linear light: these shares land on the same colours'}
        vec3 c = mix(mix(uNight * bed, uWorks, glow), mix(uInk, uWorks, now), line); // laid one on the other, premultiplied
        float a = 1.0 - (1.0 - bed) * (1.0 - glow) * (1.0 - line);
        if (a < 0.004) discard;
        gl_FragColor = vec4(c / a, a * uAlpha);
        ${TO_SCREEN}
      }`,
  });
  const beacons = new THREE.Points(new THREE.BufferGeometry(), beaconMat);
  beacons.renderOrder = 10;
  beacons.frustumCulled = false;
  beacons.visible = false;
  scene.add(beacons);
  let marked = null; // what setBeacons() was given: where the signs would touch depends on the window
  /** Signs { x, z, stage } on the ground, as they stand apart from `radius` up, lit in order of distance from (ox, oz): a ripple out from where the camera stood. */
  function setBeacons(points, ox, oz, radius) { marked = { points, ox, oz, radius }; layBeacons(); }
  function layBeacons() {
    if (!marked) return;
    const { points, ox, oz, radius } = marked, mpp = radius / planUniforms.uFocal.value;
    const signs = gather(points.map(({ x, z, stage }) => ({ x: x / mpp, y: z / mpp, stage })))
      .map((s) => ({ ...s, x: s.x * mpp, z: s.y * mpp })).sort((a, b) => Math.hypot(a.x - ox, a.z - oz) - Math.hypot(b.x - ox, b.z - oz));
    const put = (name, size, of) => beacons.geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(signs.flatMap(of)), size));
    beacons.geometry.dispose(); // the count changes with the window
    put('position', 3, (s) => [s.x, 20, s.z]);
    put('aOrder', 1, (s, i) => [0.09 + 0.91 * (i / Math.max(1, signs.length - 1))]);
    put('aSign', 2, (s) => [s.r, s.stage]);
  }

  // The build site (home/drive.js, chapter 2) --------------------------------
  // One plan drawn on its own: a boundary in one whole line that draws itself, its own fill, and a mask that lets
  // the building shader flatten what stands inside and raise it again floor by floor.
  const site = { group: new THREE.Group(), ribbon: null, fill: null, mask: null, soft: null, of: null, planned: null };
  site.group.renderOrder = 11;
  site.group.visible = false;
  scene.add(site.group);
  const ribbonUniforms = { uDraw: { value: 0 }, uTotal: { value: 1 }, uWidth: { value: 6 }, uTail: { value: 540 }, uColor: { value: new THREE.Color(C.plan) }, uPen: { value: new THREE.Color(color.worksLight) } };
  /** On land the line is whole; where the plan runs out over the sea it goes on faint, so the coast stays the coast. */
  const ribbonFor = (alpha, wet) => new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: wet ? THREE.EqualStencilFunc : THREE.NotEqualStencilFunc,
    uniforms: { ...ribbonUniforms, uAlpha: { value: alpha } },
    vertexShader: /* glsl */ `
      attribute float aSide, aDist;
      attribute vec2 aDir;
      uniform float uWidth;
      varying float vDist;
      void main() {
        vDist = aDist;
        vec3 p = position + vec3(-aDir.y, 0.0, aDir.x) * aSide * uWidth * 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDraw, uTotal, uTail, uAlpha;
      uniform vec3 uColor, uPen;
      varying float vDist;
      void main() {
        float drawn = uDraw * uTotal;
        if (vDist > drawn) discard; // whole, never dashes: that is how planners draw a plan's boundary (LOG, 28.12.2026)
        // While the line is being drawn its last stretch is still bright from the pen.
        float pen = uDraw < 1.0 ? smoothstep(uTail, 0.0, drawn - vDist) : 0.0;
        gl_FragColor = vec4(mix(uColor, uPen, pen), uAlpha + (1.0 - uAlpha) * pen);
        ${TO_SCREEN}
      }`,
  });
  const ribbonMats = [ribbonFor(0.92, false), ribbonFor(0.3, true)];
  /**
   * The plan's ground: orange glass that thins out as it nears the boundary, so the line stands on the night and not on
   * the edge of a plate (LOG, 24.12.2026). On land only. uSoft is how far a point is from the boundary, 0 on it.
   * The light map draws straight to the canvas, where a see-through face mixes in sRGB: there the shader gives the
   * colour that lands where the linear mix lands (see glassFill()).
   */
  const siteFillMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    ...(LIGHT ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}),
    uniforms: { uSoft: { value: null }, uMin: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(1, 1) }, uFill: { value: 0 }, uColor: { value: new THREE.Color(C.plan) }, uUnder: { value: new THREE.Color(C.buildingFace) } },
    vertexShader: /* glsl */ `
      uniform vec2 uMin, uSize;
      varying vec2 vUv;
      void main() { vUv = (position.xz - uMin) / uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSoft;
      uniform vec3 uColor, uUnder;
      uniform float uFill;
      varying vec2 vUv;
      vec3 enc(vec3 v) { return mix(1.055 * pow(v, vec3(1.0 / 2.4)) - 0.055, v * 12.92, step(v, vec3(0.0031308))); }
      void main() {
        float a = uFill * mix(0.1, 1.0, smoothstep(0.0, 1.0, texture2D(uSoft, vUv).r));
        ${LIGHT
    ? 'gl_FragColor = vec4(enc(mix(uUnder, uColor, a)) - (1.0 - a) * enc(uUnder), a);'
    : `gl_FragColor = vec4(uColor, a);
        ${TO_SCREEN}`}
      }`,
  });

  /**
   * What a plan may build on open ground (massing.js): orange glass, as the book draws what is planned (chapter 12):
   * the light tells one face from the next, and every edge and storey is a thin orange line. What stands today stays dark.
   */
  const plannedMat = new THREE.ShaderMaterial({
    uniforms: { uRise: { value: 0 }, uTall: { value: 1 }, uTint: { value: 0 }, uGrow: { value: 0 }, uColor: { value: new THREE.Color(color.works) }, uFace: { value: new THREE.Color(C.buildingFace) } },
    vertexShader: /* glsl */ `
      attribute vec2 aEdge;
      uniform float uRise, uTall, uGrow;
      varying vec2 vEdge;
      varying float vY, vUp, vLight;
      void main() {
        vec3 p = position;
        vY = min(p.y * uGrow, uRise);
        p.y = vY * (1.0 + (uTall - 1.0) * exp(-vY / 140.0)); // as the houses round it
        vEdge = aEdge;
        vUp = normal.y;
        vLight = 0.5 + 0.5 * dot(normal, normalize(vec3(-0.55, 1.0, 0.35)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTint;
      uniform vec3 uColor, uFace;
      varying vec2 vEdge;
      varying float vY, vUp, vLight;
      void main() {
        if (uTint < 0.01 || vY < 0.0) discard;
        vec2 fe = max(fwidth(vEdge), vec2(1e-5));
        vec2 near = min(vEdge, 1.0 - vEdge) / (fe * 1.3);
        float side = 1.0 - clamp(min(near.x, near.y), 0.0, 1.0);
        float fy = vY / 5.9, ff = max(fwidth(fy), 1e-5);
        float floors = (1.0 - clamp(abs(fract(fy - 0.5) - 0.5) / ff, 0.0, 1.0)) * 0.4 * (1.0 - smoothstep(0.07, 0.2, ff)) * step(vUp, 0.5);
        // From far up a face is a few pixels wide: the lines would fill it, so they step back and the light on it draws it.
        float far = smoothstep(0.08, 0.4, max(fe.x, fe.y));
        vec3 face = mix(uFace, uColor, mix(0.08 + 0.5 * vLight * vLight, 0.12 + 0.45 * vLight, far));
        gl_FragColor = vec4(mix(face, uColor, max(side, floors) * mix(0.95, 0.35, far)), 1.0);
        ${TO_SCREEN}
      }`,
  });

  /** Rings of one plan (local x/z, outer first) become the site. Returns its centre, size and rings. */
  function setSite(boundary) {
    site.of = boundary;
    site.group.clear();
    site.planned?.geometry.dispose();
    site.planned = null;
    const polys = boundary.type === 'Polygon' ? [boundary.coordinates] : boundary.type === 'MultiPolygon' ? boundary.coordinates : [];
    const local = polys.map((poly) => poly.map((r) => r.map(([lng, lat]) => toLocal(lng, lat))));
    const outer = local.flatMap((poly) => poly[0]);
    if (!outer.length) return null;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of outer) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    const pad = Math.max(maxX - minX, maxZ - minZ) * 0.04 + 10;
    minX -= pad; minZ -= pad; maxX += pad; maxZ += pad;

    site.local = local;
    site.box = [minX, minZ, maxX, maxZ];

    // Mask: the plan painted white on black over its bounding box (even-odd keeps the holes).
    const N = 1024, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; // colour-ok: a mask, not paint
    const toPx = ([x, z]) => [((x - minX) / (maxX - minX)) * N, ((z - minZ) / (maxZ - minZ)) * N];
    for (const poly of local) {
      g.beginPath();
      for (const ring of poly) ring.forEach((pt, i) => { const [px, py] = toPx(pt); i ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.fill('evenodd');
    }
    site.mask?.dispose();
    site.mask = new THREE.CanvasTexture(cv);
    site.mask.flipY = false;
    site.soft?.dispose();
    site.soft = softEdge(cv, maxX - minX, maxZ - minZ);
    siteFillMat.uniforms.uSoft.value = site.soft;
    siteFillMat.uniforms.uMin.value.set(minX, minZ);
    siteFillMat.uniforms.uSize.value.set(maxX - minX, maxZ - minZ);
    Object.assign(mat.building.userData.site, { mask: site.mask, min: [minX, minZ], size: [maxX - minX, maxZ - minZ] });
    mat.building.userData.apply?.();

    // Fill
    const pos = [];
    for (const poly of local) {
      const flat = [], holes = [];
      let n = 0;
      poly.forEach((r, i) => { if (i) holes.push(n); for (const [x, z] of r) { flat.push(x, z); n++; } });
      for (const k of earcut(flat, holes, 2)) pos.push(flat[k * 2], 5, flat[k * 2 + 1]);
    }
    site.fill = mesh(new Float32Array(pos), null, siteFillMat, 11);
    site.group.add(site.fill);

    // Boundary ribbon along every outer ring; twice, for the land and for the sea.
    const { geometry, total } = ribbon(local.map((poly) => poly[0]), 8);
    for (const m of ribbonMats) {
      const line = new THREE.Mesh(geometry, m);
      line.renderOrder = 12;
      line.frustumCulled = false;
      site.group.add(line);
    }
    site.ribbon = true;
    ribbonUniforms.uTotal.value = total;

    const cx = outer.reduce((a, [x]) => a + x, 0) / outer.length, cz = outer.reduce((a, [, z]) => a + z, 0) / outer.length;
    return { cx, cz, span: Math.max(maxX - minX, maxZ - minZ) - 2 * pad, rings: local.map((poly) => poly[0]) };
  }

  // The country's border --------------------------------------------------------
  // One thin line on the land side, without Judea, Samaria and Gaza (LOG, 24.12.2026): it shows, without a word, where
  // the projects are and where there are none. The coast needs no line, the sea draws it.
  const borderMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color.nightInk) }, uOpacity: { value: 0 }, uWidth: { value: 1 }, uReveal: revealUniforms.uReveal, uCenter: revealUniforms.uCenter },
    vertexShader: /* glsl */ `
      attribute float aSide;
      attribute vec2 aDir;
      uniform float uWidth;
      varying vec2 vXZ;
      void main() {
        vec3 p = position + vec3(-aDir.y, 0.0, aDir.x) * aSide * uWidth * 0.5;
        vXZ = p.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity, uReveal; uniform vec2 uCenter;
      varying vec2 vXZ;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(uReveal * 0.82, uReveal, distance(vXZ, uCenter))));
        ${TO_SCREEN}
      }`,
  });
  const border = new THREE.Mesh(ribbon([BORDER.map(([lng, lat]) => toLocal(lng, lat))], 3).geometry, borderMat);
  border.renderOrder = 4;
  border.frustumCulled = false;
  scene.add(border);

  // Camera ------------------------------------------------------------------
  let restFrame = null;
  let HOME = homeOf(container.clientWidth || 1, container.clientHeight || 1);
  const view = { ...NATIONAL };
  function applyView() {
    const t = new THREE.Vector3(view.tx, 0, view.tz);
    camera.position.copy(t).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(view.radius, view.phi, view.theta)));
    controls.target.copy(t);
    camera.lookAt(t);
    camera.updateMatrixWorld(); // toScreen() reads it before the next render (the drive's overlay)
  }
  function readView() {
    const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    Object.assign(view, { tx: controls.target.x, tz: controls.target.z, radius: s.radius, phi: s.phi, theta: s.theta });
  }
  let tween = null, sway = null, settle = null;
  // While the page's scroll drives the camera (home/drive.js), moves and the sway stand aside.
  let held = false, heldSwaying = false, introDone = false;
  let bound = null, cut = null; // where the move in the air is going; and, while held, where the one that was cut short was going
  /** The resting camera breathes in place: a slow tilt, never a turn. With one plan it goes slowly round it, as "how we work" does. */
  function startSway() {
    if (reduced || held) return;
    readView();
    sway?.kill();
    const to = leaning ? { theta: view.theta + Math.sign(view.theta || 1) * ROUND, duration: 28 } : { phi: view.phi - SWAY, duration: 16 };
    sway = gsap.to(view, { ...to, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: applyView });
  }
  function moveTo(to, { duration = 2.2, ease = 'power3.inOut' } = {}) {
    if (held) return Promise.resolve();
    readView();
    zoom = null;
    righting = false;
    opening = false;
    tween?.kill();
    sway?.kill();
    controls.enabled = false;
    controls.autoRotate = false;
    // shortest way round
    if (to.theta !== undefined) {
      let d = to.theta - view.theta;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      to = { ...to, theta: view.theta + d };
    }
    bound = to;
    // A move cut short by another never settles (the opening must not carry on over a visitor's flight);
    // only hold() settles the one in flight.
    return new Promise((resolve) => {
      settle = resolve;
      tween = gsap.to(view, { ...to, duration: reduced ? 0 : duration, ease, onUpdate: applyView, onComplete: () => { settle = null; controls.enabled = true; controls.update(); resolve(); } });
    });
  }

  let introBeacons = null, introGrow = null;
  // The canvas size, read once per resize. Reading clientWidth/Height inside a frame, after the markers have
  // moved, forces a layout every time; this was the biggest cost of the opening.
  const size = { w: container.clientWidth || 1, h: container.clientHeight || 1 };
  const easeZoom = gsap.parseEase('power2.inOut'), easeTilt = gsap.parseEase('sine.inOut');
  /** The opening's flight to a view: radius in log space, the pan tied to the zoom, the tilt held back. */
  function flight(to, duration) {
    if (held) return Promise.resolve();
    readView();
    tween?.kill();
    sway?.kill();
    controls.enabled = false;
    const from = { ...view };
    let dTheta = to.theta - from.theta;
    dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
    const l0 = Math.log(from.radius), l1 = Math.log(to.radius);
    const p = { t: 0 };
    return new Promise((resolve) => {
      settle = resolve;
      tween = gsap.to(p, {
        t: 1, duration, ease: 'none',
        onUpdate() {
          const z = easeZoom(p.t);
          const radius = Math.exp(l0 + (l1 - l0) * z);
          const pan = (from.radius - radius) / (from.radius - to.radius); // the pan lands as the distance does
          const tilt = easeTilt(Math.min(1, Math.max(0, (p.t - 0.18) / 0.82)));
          Object.assign(view, {
            radius,
            tx: from.tx + (to.tx - from.tx) * pan, tz: from.tz + (to.tz - from.tz) * pan,
            phi: from.phi + (to.phi - from.phi) * tilt,
            theta: from.theta + dTheta * easeTilt(p.t),
          });
          applyView();
        },
        onComplete: () => { settle = null; controls.enabled = true; controls.update(); resolve(); },
      });
    });
  }

  // Frame loop --------------------------------------------------------------
  let running = true, raf = 0, lastLod = 0;
  let planFade = 1; // the plans step back while the camera is with one project (map3d.js)
  const planIn = { value: reduced ? 1 : 0 }; // no plan lies in the dark before its land is there: they come in with the opening
  const frameCallbacks = new Set();
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /**
   * The wheel, the pinch and the zoom buttons. The place under the pointer stays under it: the whole view is scaled
   * about that point on the ground, eased towards the goal a little every frame. The nearer the camera, the lower it
   * looks, so from high up the country reads as a map and down in the streets the buildings stand.
   */
  let zoom = null; // { goal, x, z } while one is in the air
  const tiltAt = (r) => 0.3 + 0.62 * smooth(Math.log(520000), Math.log(6000), Math.log(r));
  /** How far it leans over one plan: low, so the plan stands as a model, and only a region is seen from higher up. */
  const leanAt = (r) => 0.96 - 0.34 * smooth(Math.log(45000), Math.log(320000), Math.log(r));
  let leaning = false; // the camera is with one plan: zooming keeps its lean and its turn
  let righting = false; // it let go of one: the view comes back upright, north up, under whatever the visitor does next
  const restTilt = (r) => (leaning ? leanAt(r) : tiltAt(r));
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  function groundAt(px, py) {
    ndc.set((px / size.w) * 2 - 1, 1 - (py / size.h) * 2);
    ray.setFromCamera(ndc, camera);
    const p = ray.ray.intersectPlane(ground, hit);
    // Over the horizon, or so far off that scaling about it would throw the picture away: zoom about the middle.
    if (!p || p.distanceTo(controls.target) > camera.position.distanceTo(controls.target) * 1.6) return [controls.target.x, controls.target.z];
    return [p.x, p.z];
  }
  function stepZoom(dt) {
    readView();
    const gap = Math.log(zoom.goal / view.radius);
    const step = Math.abs(gap) < 0.002 ? gap : gap * (reduced ? 1 : 1 - Math.exp(-dt * 9));
    const k = Math.exp(step);
    view.radius *= k;
    view.tx = zoom.x + (view.tx - zoom.x) * k;
    view.tz = zoom.z + (view.tz - zoom.z) * k;
    view.phi += (restTilt(view.radius) - view.phi) * (1 - Math.exp(-Math.abs(step) * 1.6));
    applyView();
    if (step === gap) zoom = null;
  }

  /** Where the zoom in the air would have ended. */
  function zoomed() {
    const k = zoom.goal / view.radius;
    return { radius: zoom.goal, tx: zoom.x + (view.tx - zoom.x) * k, tz: zoom.z + (view.tz - zoom.z) * k, phi: restTilt(zoom.goal), theta: leaning ? view.theta : 0 };
  }

  /*
   * While the scroll drives the camera, a machine that can't keep up gets fewer pixels, never fewer frames.
   * It is never less than one pixel for one of the page's, and as soon as the page rests the map is whole again.
   * The opening's flight is too short to find out in, and on a retina screen a small graphics card can't hold it: it sets out
   * on fewer pixels, and the map sharpens once the camera stands.
   */
  const FULL = renderer.getPixelRatio(), LEAST = Math.min(FULL, Math.max(1, FULL * 0.6));
  let moving = FULL, moved = -1e9, opening = false, settled = FULL <= LEAST, seen = 0, sum = 0, slow = 0, before = 0;
  function sharpen(ratio) {
    if (renderer.getPixelRatio() === ratio) return;
    renderer.setPixelRatio(ratio);
    composer.setPixelRatio(ratio);
    beaconMat.uniforms.uPx.value = ratio;
    seen = sum = slow = 0; // the frame that changes size is no measure
  }
  function pace(now, dt) {
    if (opening) moved = now;
    const rest = now - moved;
    if (!(held || opening) || rest > 600) return sharpen(FULL);
    if (rest > 120) return; // between two turns of the wheel: neither measured nor changed
    sharpen(moving);
    if (settled || dt > 0.2) return;
    seen++; sum += dt; slow += dt > 0.021 ? 1 : 0;
    if (seen < (opening ? 20 : 45)) return;
    const mean = sum / seen, short = slow > seen / 3, helped = !before || mean < before * 0.92;
    seen = sum = slow = before = 0;
    if (!helped) { settled = true; if (mean > 0.021) moving = FULL; return; } // the pixels weren't the reason: they come back
    if (!short) return;
    if (moving <= LEAST) { settled = true; return; }
    before = mean; moving = Math.max(LEAST, moving * 0.72);
  }

  let halfStep = false, lastInput = 0, warming = false, lastFrame = 0, covered = false;
  let inHand = false; // a drag has the ground: nothing else turns or tilts it meanwhile
  controls.addEventListener('start', () => { lastInput = performance.now(); zoom = null; inHand = true; });
  controls.addEventListener('end', () => { lastInput = performance.now(); inHand = false; });
  /**
   * The middle of the picture never leaves the country: two quick pulls from high up threw the visitor hundreds of
   * kilometres past Eilat, into an empty night (Kobi, 29.12.2026). A view the map itself chose may stand a little outside
   * (a group framed beside the panel); from there it only comes back in.
   */
  const stood = { x: 0, z: 0 };
  function keepIn() {
    const t = controls.target, [w, n] = LAND[0], [e, s] = LAND[1];
    if (held || tween?.isActive()) { stood.x = t.x; stood.z = t.z; return; }
    const x = Math.min(Math.max(e, stood.x), Math.max(Math.min(w, stood.x), t.x)), z = Math.min(Math.max(s, stood.z), Math.max(Math.min(n, stood.z), t.z));
    stood.x = x; stood.z = z;
    if (x === t.x && z === t.z) return;
    camera.position.x += x - t.x; camera.position.z += z - t.z;
    t.x = x; t.z = z;
    camera.updateMatrixWorld();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (coming.length && !warming) sendAhead();
    if (!running || warming || covered) { lastFrame = 0; return; }
    // A phone resting on the swaying map draws every other frame: the sway is 0.05 rad over 16 s, the battery
    // and the heat matter more. Any flight, scroll or touch gets every frame.
    if (LIGHT && sway?.isActive() && !held && !zoom && !tween?.isActive() && now - lastInput > 1500 && (halfStep = !halfStep)) return;
    const real = lastFrame ? (now - lastFrame) / 1000 : 1, dt = Math.min(0.05, real);
    pace(now, real);
    lastFrame = now;
    if (zoom && !held && !tween?.isActive()) stepZoom(dt);
    if (righting && !held && !tween?.isActive() && !inHand && now - lastInput > 160) {
      readView();
      const k = reduced ? 1 : 1 - Math.exp(-dt * 3.4);
      view.theta -= view.theta * k;
      view.phi += (tiltAt(view.radius) - view.phi) * k;
      righting = Math.abs(view.theta) > 0.001;
      if (!righting) view.theta = 0;
      applyView();
    }
    if (!held && !tween?.isActive()) controls.update();
    keepIn();
    const r = camera.position.distanceTo(controls.target);
    camera.near = Math.max(1, r * 0.004);
    camera.far = r * 40;
    camera.updateProjectionMatrix();
    scene.fog.near = r * 1.4;
    scene.fog.far = r * 5.5;
    fogUniforms.uFogNear.value = r * 1.4;
    fogUniforms.uFogFar.value = r * 5.5;

    // Level of detail: fade layers in as the camera comes down.
    mat.regional.uniforms.uOpacity.value = 0.34 * smooth(REGIONAL_AT, REGIONAL_AT * 0.55, r);
    mat.road.uniforms.uOpacity.value = (0.13 + 0.13 * smooth(5000, 1800, r)) * smooth(DETAIL_AT, DETAIL_AT * 0.45, r); // the side streets only whisper until the camera is among them
    mat.rail.uniforms.uOpacity.value = 0.16 * smooth(DETAIL_AT, DETAIL_AT * 0.45, r);
    mat.roadMajor.uniforms.uOpacity.value = 0.3 * smooth(DETAIL_AT, DETAIL_AT * 0.45, r);
    mat.national.uniforms.uOpacity.value = 0.42 * (1 - 0.6 * smooth(DETAIL_AT * 1.5, DETAIL_AT * 0.4, r));
    // The light goes from one plan to the next through none.
    const hotK = planUniforms.uHotK, same = planUniforms.uHot.value === hot;
    hotK.value += ((same && hot >= 0 ? 1 : 0) - hotK.value) * (1 - Math.exp(-dt * 14));
    if (!same && hotK.value < 0.06) planUniforms.uHot.value = hot;
    const plans = planFade * planIn.value;
    setPlanFill(plans * (0.24 - 0.12 * smooth(60000, 16000, r))); // city level: a breath of orange on the ground; the thin edge and the buildings inside it say the rest
    setPlanFillLarge(plans * 0.14 * (1 - smooth(80000, 30000, r))); // regional plans: gone by city level
    mat.planEdge.uniforms.uOpacity.value = plans * 0.9;
    mat.planEdgeLarge.uniforms.uOpacity.value = plans * (0.9 - 0.65 * smooth(80000, 30000, r)); // among the streets a town's outline reads as one more road
    const mpp = (2 * r * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
    // The boundary: one thin whole line.
    ribbonUniforms.uWidth.value = 2 * mpp;
    ribbonUniforms.uTail.value = 200 * mpp;
    // The country's own line: there while the country is, gone among the streets.
    borderMat.uniforms.uWidth.value = 1.25 * mpp;
    borderMat.uniforms.uOpacity.value = 0.62 * smooth(26000, 90000, r);
    border.visible = r > 26000;
    landUniforms.uOut.value = 1 - 0.66 * smooth(26000, 120000, r);
    groups.regional.visible = r < REGIONAL_AT;
    groups.mid.visible = r < DETAIL_AT * (siteCity ? 2 : 1.2) && r >= MID_AT;
    groups.detail.visible = r < MID_AT;

    if (now - lastLod > 250) {
      lastLod = now;
      const [lng, lat] = toLngLat(controls.target.x, controls.target.z);
      if (r < REGIONAL_AT) ensureAround(lng, lat, 'regional');
      if (r < DETAIL_AT && r >= MID_AT * 0.8) ensureAround(lng, lat, 'mid');
      if (r < MID_AT * 1.2) ensureAround(lng, lat, 'detail');
    }

    if (bloom.enabled) composer.render(); else renderer.render(scene, camera); // no glow: skip the composer's extra pass
    frameCallbacks.forEach((cb) => { try { cb(r); } catch (err) { console.error(err); } });
  }

  let hot = -1; // the plan under the pointer
  let shift = 0; // fraction of the width the picture slides towards the end side, clear of what stands on the start side
  let lift = 0; // the same upwards, as a fraction of the height: a phone's words stand under the picture
  /**
   * The view that frames a set of local points: their width against the window's, their depth against the height,
   * whichever asks for more distance. `top` is the share of the height the header and what hangs under it cover,
   * `foot` the share the tools' line and its words take.
   */
  function frameFor(points, { near = 0, foot = 0, top = 0.08 } = {}) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of points) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    const tan = 2 * Math.tan((camera.fov * Math.PI) / 360), aspect = size.w / size.h;
    const radius = Math.min(HIGHEST, Math.max(near || HOME_WIDE.radius, Math.max((maxX - minX) / aspect * 1.35, ((maxZ - minZ) * 1.38) / (1 - top - foot), near ? 0 : 5400) / tan));
    return { tx: (minX + maxX) / 2, tz: (minZ + maxZ) / 2 - ((top - foot) / 2) * radius * tan, radius, phi: tiltAt(radius), theta: 0 };
  }
  let restRadius = HOME.radius; // how far back the last named view stands (home, or a group in the window): where zooming out ends and the page begins
  function applyShift() {
    const { w, h } = size;
    if (shift || lift) camera.setViewOffset(w, h, shift * w, lift * h, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = (size.w = container.clientWidth || 1), h = (size.h = container.clientHeight || 1);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    applyShift();
    rehome(w, h);
    planUniforms.uFocal.value = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    beaconMat.uniforms.uPx.value = renderer.getPixelRatio();
    layBeacons();
  }
  let rehoming = null; // the flight a resize started: while it is in the air, the next resize may redirect it
  /** A tablet turned on its side, a window dragged narrower: home moves, and a camera resting there goes with it. */
  function rehome(w, h) {
    const next = homeOf(w, h);
    if (next === HOME || (next.radius === HOME.radius && next.tx === HOME.tx)) return;
    if (restRadius === HOME.radius) restRadius = next.radius;
    HOME = next;
    const resting = sway?.isActive() || (rehoming && tween === rehoming && tween.isActive());
    if (!introDone || held || !resting) return;
    moveTo(HOME, { duration: 1.6 }).then(startSway);
    rehoming = tween;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  applyView();
  raf = requestAnimationFrame(frame);

  const v3 = new THREE.Vector3();
  return {
    renderer, camera, controls, scene, groups,
    ready: nationalReady,
    places,
    setPlans,
    onFrame: (cb) => frameCallbacks.add(cb),
    pause: () => { running = false; },
    resume: () => { running = true; },
    /** Something opaque lies over all of the map: it isn't drawn until that lifts. */
    cover: (on) => { covered = on; },
    radius: () => camera.position.distanceTo(controls.target),
    theta: () => new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)).theta,
    get national() { return HOME; },

    /** Screen position (CSS px within the container) for a local x/z, and how many px a metre is there; null when behind the camera. */
    toScreen(x, z, y = 0) {
      const far = -v3.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z;
      if (far <= camera.near) return null;
      v3.applyMatrix4(camera.projectionMatrix);
      return { x: (v3.x * 0.5 + 0.5) * size.w, y: (-v3.y * 0.5 + 0.5) * size.h, k: planUniforms.uFocal.value / far };
    },

    /**
     * Compile every shader the opening and the drive will use while the loader is still up, so none compiles
     * mid-flight: the materials of tiles not loaded yet (through probes) and hidden objects (beacons, the build
     * site). Rendering pauses meanwhile; capped at 2.5 s so a slow GPU never holds the loader.
     */
    async warm() {
      if (!renderer.compileAsync) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
      geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(6), 2));
      geo.setAttribute('aSpot', new THREE.BufferAttribute(new Float32Array(6), 2));
      const probes = Object.values(mat).filter((m) => m?.isMaterial).map((m) => new THREE.Mesh(geo, m));
      probes.forEach((p) => scene.add(p));
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      warming = true;
      // A shader is made for where it draws: with the glow that is the composer's buffer and not the canvas. Made for the
      // canvas, all of them were made again on first use, two in the middle of the flight.
      if (bloom.enabled) renderer.setRenderTarget(composer.readBuffer);
      let made;
      try { made = renderer.compileAsync(scene, camera); } catch { /* compiled on first use instead */ }
      renderer.setRenderTarget(null);
      try { await Promise.race([made, new Promise((r) => setTimeout(r, 2500))]); } catch { /* the same */ }
      hidden.forEach((o) => (o.visible = false));
      probes.forEach((p) => scene.remove(p));
      geo.dispose();
      warming = false;
    },

    /** The canvas size in CSS px, as of the last resize (no layout read). */
    size: () => size,

    /** Metres per CSS pixel at the target, for the scale bar. */
    metresPerPixel() {
      const r = camera.position.distanceTo(controls.target);
      return (2 * r * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
    },

    /**
     * Opening move: one unbroken flight from high above the country down into Tel Aviv while the map draws itself.
     * The distance is eased in log space and the pan follows it, so the dive never stalls high or rushes the end.
     * On the way every project's sign draws itself, rippling out from Tel Aviv; onLand fires as the camera
     * settles, when the signs in the page take over from the ones on the canvas. `hold`: what the flight waits for, with
     * the country already standing.
     */
    async intro({ onLand, hold = null } = {}) {
      // Preload Gush Dan, down to the full-detail city, so it is standing when the camera arrives.
      const [hlng, hlat] = toLngLat(HOME.tx, HOME.tz);
      ensureAround(hlng, hlat, 'regional');
      ensureAround(hlng, hlat, 'mid');
      ensureAround(hlng, hlat, 'detail');
      if (reduced) { Object.assign(view, HOME); applyView(); introDone = true; onLand?.(); return; }
      Object.assign(view, { ...NATIONAL, radius: 1000000, phi: 0.02 });
      applyView();
      await hold?.();
      const DUR = 3.3, k = DUR / 6.8; // seconds; the beats along the way were set for 6.8 and keep their places in it
      gsap.to(planIn, { value: 1, duration: 1.8 * k, ease: 'power1.inOut', delay: k });
      gsap.to(mat.sea.uniforms.uOpacity, { value: 1, duration: 2.6 * k, ease: 'power2.out', delay: 0.3 * k });
      gsap.to(revealUniforms.uReveal, { value: 750000, duration: 3.4 * k, ease: 'power2.inOut' });
      const bu = beaconMat.uniforms;
      if (beacons.geometry.getAttribute('position')) {
        bu.uLit.value = 0; bu.uAlpha.value = 1; beacons.visible = true;
        introBeacons = gsap.timeline()
          .to(bu.uLit, { value: 1, duration: 2 * k, ease: 'power1.inOut', delay: 0.3 * k }) // while the whole country is in view
          .to(bu.uAlpha, { value: 0, duration: 1.4 * k, ease: 'power1.in' }, DUR * 0.62)
          .add(() => { introBeacons = null; beacons.visible = false; bu.uLit.value = 0; bu.uAlpha.value = 1; });
      }
      // The city rises out of the ground in a wave from central Tel Aviv, floor by floor, as a wireframe; its volumes
      // dissolve in as the camera settles over it.
      const ud = mat.building.userData;
      ud.growAt.value.set(HX, HZ);
      ud.grow.value = 0;
      introGrow = gsap.to(ud.grow, { value: 24000, duration: 3.6 * k, delay: DUR * 0.44, ease: 'power2.out', onComplete: () => { ud.grow.value = 1e9; introGrow = null; } });
      gsap.to(ud.face, { value: 1, duration: 2.6 * k, delay: DUR * 0.58, ease: 'power1.inOut' });
      let landed = false;
      const landOnce = () => { if (!landed) { landed = true; onLand?.(); } }; // it was called again as the flight ended, and every sign drew itself twice
      gsap.delayedCall(DUR * 0.7, landOnce);
      opening = true;
      moving = Math.max(LEAST, FULL * 0.72);
      await flight(HOME, DUR);
      landOnce();
      opening = false;
      before = 0;
      if (!settled) moving = Math.min(FULL, moving / 0.72); // the scroll starts from what the flight could hold
      if (!held) introDone = true;
      startSway();
    },

    moveTo,

    /** Stand at a view at once, the map already drawn: a visitor who comes back to it, or follows a link to a project. */
    arrive(v) {
      tween?.kill(); // a page the browser kept alive comes back in the middle of its dive into the project it left for
      zoom = null;
      controls.enabled = !held;
      revealUniforms.uReveal.value = 1e9;
      mat.sea.uniforms.uOpacity.value = 1;
      planIn.value = 1;
      mat.building.userData.grow.value = 1e9;
      mat.building.userData.face.value = 1;
      beacons.visible = false;
      introDone = true;
      if (held) return;
      Object.assign(view, HOME, v);
      righting = false;
      applyView();
      const [lng, lat] = toLngLat(view.tx, view.tz);
      ensureAround(lng, lat, 'regional');
      if (view.radius < DETAIL_AT) { ensureAround(lng, lat, 'mid'); ensureAround(lng, lat, 'detail'); }
    },
    view: () => { if (!held) readView(); return { ...view }; },
    landed: () => introDone,

    /**
     * Where the camera stands to show one plan the way "how we work" shows its plan: leaning low, a little to its side,
     * the whole of it inside the window's free part (half of its width and height as shares of the window's). Of the two
     * sides it takes the one that shows the plan larger.
     */
    planView(points, { halfW, halfH, near = 1100 }) {
      const tan = Math.tan((camera.fov * Math.PI) / 360), aspect = size.w / size.h;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of points) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const views = [TURN, -TURN].map((theta) => {
        const v = { tx: (x0 + x1) / 2, tz: (z0 + z1) / 2, radius: Math.max(near, (Math.hypot(x1 - x0, z1 - z0) / tan) * 0.7), phi: 0, theta };
        const sn = Math.sin(theta), cs = Math.cos(theta);
        for (let i = 0; i < 14; i++) {
          v.phi = leanAt(v.radius);
          const sp = Math.sin(v.phi), cp = Math.cos(v.phi), box = [Infinity, -Infinity, Infinity, -Infinity];
          for (const [x, z] of points) {
            const dx = x - v.tx, dz = z - v.tz, along = -(dx * sn + dz * cs); // away from the camera, on the ground
            const depth = v.radius + along * sp, px = (dx * cs - dz * sn) / (Math.max(v.radius * 0.1, depth) * tan * aspect), py = (along * cp) / (Math.max(v.radius * 0.1, depth) * tan);
            box[0] = Math.min(box[0], px); box[1] = Math.max(box[1], px); box[2] = Math.min(box[2], py); box[3] = Math.max(box[3], py);
          }
          const mx = ((box[0] + box[1]) / 2) * v.radius * tan * aspect, my = (((box[2] + box[3]) / 2) * v.radius * tan) / cp;
          v.tx += (mx * cs - my * sn) * 0.8;
          v.tz += (-mx * sn - my * cs) * 0.8;
          v.radius = Math.min(HIGHEST, Math.max(near, v.radius * Math.max((box[1] - box[0]) / 4 / halfW, (box[3] - box[2]) / 4 / halfH)));
        }
        return v;
      });
      return views[0].radius <= views[1].radius * 1.04 ? views[0] : views[1];
    },
    /** Go to a plan's view, and stay with it: the camera keeps its lean, and goes slowly round it while nothing else moves it. */
    goTo(v, { duration = 2.6 } = {}) {
      leaning = true;
      righting = false;
      const [lng, lat] = toLngLat(v.tx, v.tz);
      ensureAround(lng, lat, 'regional');
      if (v.radius < MID_AT * 1.2) ensureAround(lng, lat, 'detail');
      return moveTo(v, { duration, ease: 'power3.inOut' }).then(() => { if (leaning) startSway(); });
    },
    /** Stay with a plan from where the camera already stands. */
    stay() { leaning = true; righting = false; startSway(); },
    /** The houses of the plan the camera is with, and how much taller than life the model stands from there. */
    coverSite: (box, radius) => coverSite(box, radius),
    tall: (radius) => Math.min(7, Math.max(1, (radius / 3600) ** 0.85)),
    /** It let go of the plan: the view rights itself, unless a flight of its own is taking it somewhere. */
    letGo() {
      if (!leaning) return;
      leaning = false;
      righting = !held;
      sway?.kill();
      kept.clear();
      siteCity = false;
    },

    /** Frame a set of local points (frameFor). */
    fit(points, { duration = 2, ...how } = {}) {
      if (!points.length) return Promise.resolve();
      const to = frameFor(points, how);
      if (!how.near) restRadius = to.radius; // `near`: a closer look at a few of them, not a view of its own
      return moveTo(to, { duration });
    },
    /** A map that rests on what it shows (/projects): its own points are its home. */
    rest(points, how) { restFrame = () => frameFor(points, how); HOME = restFrame(); restRadius = HOME.radius; },

    home() { restRadius = HOME.radius; return moveTo(HOME, { duration: 2.4 }).then(startSway); },

    /** Zoom by a factor about a point of the window (CSS px); without one, about the middle of the picture. */
    zoomAt(factor, { px = size.w * (0.5 - shift), py = size.h * (0.5 - lift), near = controls.minDistance, far = HIGHEST } = {}) {
      if (held || tween?.isActive()) return;
      sway?.kill();
      controls.autoRotate = false;
      const from = zoom?.goal ?? camera.position.distanceTo(controls.target);
      const [x, z] = groundAt(px, py);
      zoom = { goal: Math.min(Math.max(from, far), Math.max(Math.min(from, near), from * factor)), x, z };
      return [x, z];
    },
    /** Two fingers: what stood under `from` stands under `to` (CSS px of the window), at once and not eased: the hand is the easing. */
    pinch(from, to, { near = controls.minDistance } = {}) {
      if (held || tween?.isActive()) return;
      sway?.kill();
      controls.autoRotate = false;
      zoom = null;
      lastInput = performance.now();
      const [x, z] = groundAt(from.px, from.py);
      readView();
      const goal = Math.min(Math.max(view.radius, HIGHEST), Math.max(Math.min(view.radius, near), view.radius * (from.d / to.d)));
      const k = goal / view.radius;
      view.radius = goal;
      view.tx = x + (view.tx - x) * k;
      view.tz = z + (view.tz - z) * k;
      view.phi += (restTilt(goal) - view.phi) * (1 - Math.exp(-Math.abs(Math.log(k)) * 1.6));
      applyView();
      const [x2, z2] = groundAt(to.px, to.py);
      view.tx += x - x2;
      view.tz += z - z2;
      applyView();
    },
    zooming: () => !!zoom,
    /** Where the zoom is heading, or where the camera stands. */
    goalRadius: () => zoom?.goal ?? camera.position.distanceTo(controls.target),
    moving: () => held || !!tween?.isActive(),
    isHeld: () => held,
    restRadius: () => restRadius,
    /** The plan under the pointer lights: its own id, or null. */
    lightPlan(id) { hot = id ?? -1; },
    /** The ground under a point of the window (CSS px), as local x/z. */
    groundAt,
    /** 1: every plan is drawn; 0: they have stepped back and only the site stands. */
    fadePlans(v) { planFade = v; },

    country() { restRadius = NATIONAL.radius; return moveTo(NATIONAL, { duration: 2.6 }); },

    /** The page's scroll takes the camera: any move stops where it is, and the view it left is returned. */
    hold() {
      if (held) return { ...view };
      if (introGrow) { introGrow.kill(); introGrow = null; mat.building.userData.grow.value = 1e9; } // the drive gets the whole city
      readView();
      heldSwaying = !!sway?.isActive();
      cut = !introDone ? null : tween?.isActive() ? { ...view, ...bound } : zoom ? zoomed() : null;
      zoom = null;
      tween?.kill();
      sway?.kill();
      held = true;
      settle?.();
      settle = null;
      controls.enabled = false;
      return { ...view };
    },
    /** Set the view outright (the scroll calls this every frame it moves). */
    setView(v) {
      if (Object.keys(v).some((k) => Math.abs(v[k] - view[k]) > 1e-6 * Math.max(1, Math.abs(view[k])))) moved = performance.now();
      Object.assign(view, v); applyView();
    },
    /**
     * Hand the camera back. An interrupted opening finishes its flight home; a resting camera sways again. A zoom or a
     * flight the scroll cut short is returned, for the map to finish(): it is where the visitor was going.
     */
    release() {
      if (!held) return null;
      held = false;
      controls.enabled = true;
      controls.update();
      if (!introDone) { introDone = true; moveTo(HOME, { duration: 2.4 }).then(startSway); } else if (heldSwaying) startSway();
      return cut;
    },
    finish: (v) => moveTo(v, { duration: 1.2 }).then(startSway),
    setBeacons,
    /** 0 → 1 lights the beacons in turn; 0 hides them. */
    lightBeacons(v) {
      // The opening owns the beacons until the scroll takes the camera.
      if (introBeacons) {
        if (!held) return;
        introBeacons.kill(); introBeacons = null; beaconMat.uniforms.uAlpha.value = 1;
      }
      beaconMat.uniforms.uLit.value = v; beacons.visible = v > 0;
    },
    homeView: () => ({ ...HOME }),
    /** How far the picture is slid to the end side now, as a fraction of the width. */
    shift: () => shift,
    lift: () => lift,

    setSite,
    planOpenGround,
    /** The drive is done with its plan: the city thins out with the camera again. A project open on the map keeps its own. */
    leaveSite() { if (!leaning) { kept.clear(); siteCity = false; } },
    siteOf: () => site.of,
    /** The site's state: on (flatten inside), draw (boundary 0 → 1), fill, rise (metres), dim (the city around), tint. */
    site({ on = false, draw = 0, fill = 0, rise = 0, dim = 0, tint = 0, tall = 1 } = {}) {
      const u = mat.building.userData.site;
      Object.assign(u, { on: on ? 1 : 0, rise, dim, tint });
      mat.building.userData.tall.value = tall;
      mat.building.userData.apply?.();
      site.group.visible = on;
      ribbonUniforms.uDraw.value = draw;
      siteFillMat.uniforms.uFill.value = fill;
      plannedMat.uniforms.uRise.value = rise;
      plannedMat.uniforms.uTall.value = tall;
      plannedMat.uniforms.uTint.value = tint;
      if (site.planned) site.planned.visible = tint > 0 && rise > 0;
    },
    /** All the other plans on or off (the build site draws its own). */
    showPlans(v) { groups.plans.visible = v; },
    /** Load the city around a point ahead of the camera. */
    preload(x, z) {
      const [lng, lat] = toLngLat(x, z);
      ensureAround(lng, lat, 'mid');
      ensureAround(lng, lat, 'detail');
    },
    /** Slide the picture by a fraction of its width (positive: towards the end side, the left in RTL). */
    setShift(f, up = 0) {
      if (Math.abs(f - shift) < 1e-4 && Math.abs(up - lift) < 1e-4) return;
      shift = f;
      lift = up;
      applyShift();
    },

    stopDrift() { controls.autoRotate = false; sway?.kill(); },

    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      pool.forEach((w) => w.terminate());
      controls.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}

/**
 * The building material: an architect's line model. Navy volumes lit by the sun, drawn in orange at their
 * corners, along the roof line and at every floor (object-space height, one floor = 3.1 m before HEIGHT_SCALE).
 * Floors show only close up: they fade out before they pack tight enough to tint the walls or shimmer.
 * uFace 0 → 1 fills the volumes in through a pixel dissolve (the opening shows the wireframe first).
 * uGrow is the radius (metres) of the risen city around uGrowAt: the opening raises it floor by floor in a wave.
 *
 * Taught about the build site too: inside the site's mask the buildings are cut down to uRise (metres, risen
 * floor by floor by the drive) and tinted towards white; the city around can be dimmed.
 * Values live in material.userData.site and are pushed to the shader by userData.apply().
 */
function siteBuildings(material, line, face = 1) {
  const u = {
    uSiteMask: { value: null }, uSiteMin: { value: new THREE.Vector2() }, uSiteSize: { value: new THREE.Vector2(1, 1) },
    uSiteOn: { value: 0 }, uRise: { value: 0 }, uDim: { value: 0 }, uTint: { value: 0 },
    // Inside the plan, what rises is orange: only what is planned is ever orange (LOG, 2.12.2026). Around it the city
    // goes quiet: dark volumes whose lines fade from orange to the night's own line (uQuiet).
    uSiteColor: { value: new THREE.Color(color.works) }, uDimColor: { value: new THREE.Color(color.night2) },
    uQuiet: { value: new THREE.Color(color.nightLine) },
    uLine: { value: new THREE.Color(line) }, uFace: { value: face },
    uTall: { value: 1 },
    uGrow: { value: 1e9 }, uGrowAt: { value: new THREE.Vector2() },
  };
  material.userData.face = u.uFace;
  material.userData.grow = u.uGrow;
  material.userData.tall = u.uTall;
  material.userData.growAt = u.uGrowAt;
  material.userData.site = { mask: null, min: [0, 0], size: [1, 1], on: 0, rise: 0, dim: 0, tint: 0 };
  material.userData.apply = () => {
    const s = material.userData.site;
    u.uSiteMask.value = s.mask;
    u.uSiteMin.value.set(...s.min);
    u.uSiteSize.value.set(...s.size);
    u.uSiteOn.value = s.mask ? s.on : 0;
    u.uRise.value = s.rise;
    u.uDim.value = s.dim;
    u.uTint.value = s.tint;
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `#define LIE_LOW 0.62
        uniform sampler2D uSiteMask;
        uniform vec2 uSiteMin, uSiteSize;
        uniform float uSiteOn, uRise, uGrow, uDim, uTall;
        uniform vec2 uGrowAt;
        attribute vec2 aEdge, aSpot;
        attribute float aPlan;
        varying float vSite, vY, vPlan;
        varying vec2 vEdge;
        void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // The opening's wave: the city rises out of the ground from uGrowAt outward, over a 1.8 km front.
        float grow = clamp((uGrow - distance((modelMatrix * vec4(transformed, 1.0)).xz, uGrowAt)) / 1800.0, 0.0, 1.0);
        transformed.y *= grow * grow * (3.0 - 2.0 * grow);
        vSite = 0.0;
        if (uSiteOn > 0.5) {
          vec2 siteUv = ((modelMatrix * vec4(aSpot.x, 0.0, aSpot.y, 1.0)).xz - uSiteMin) / uSiteSize; // the building's middle: it is in or out whole
          if (siteUv.x >= 0.0 && siteUv.y >= 0.0 && siteUv.x <= 1.0 && siteUv.y <= 1.0) vSite = step(0.5, texture2D(uSiteMask, siteUv).r);
          if (vSite > 0.5) transformed.y = min(transformed.y, uRise);
          else transformed.y *= 1.0 - LIE_LOW * uDim; // the city lies low round the site, so no tower stands before it
        }
        // From far up a whole city's houses would lie flat as specks: the model is built taller, the low houses most.
        float stands = transformed.y;
        transformed.y *= 1.0 + (uTall - 1.0) * exp(-stands / 140.0);
        vEdge = aEdge;
        vPlan = aPlan * (1.0 - uDim * uSiteOn); // the other plans cool with the city round the site
        vY = stands;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform float uDim, uTint, uSiteOn, uFace;
        uniform vec3 uSiteColor, uDimColor, uLine, uQuiet;
        varying float vSite, vY, vPlan;
        varying vec2 vEdge;
        void main() {
          float wall = step(-0.5, vEdge.y);
          vec2 fe = max(fwidth(vEdge), vec2(1e-5));
          float corner = 1.0 - clamp(min(vEdge.x, 1.0 - vEdge.x) / (fe.x * 1.3), 0.0, 1.0);
          float roofLine = 1.0 - clamp((1.0 - vEdge.y) / (fe.y * 1.3), 0.0, 1.0);
          float fy = vY / 5.9;
          float ff = max(fwidth(fy), 1e-5);
          float floors = 1.0 - clamp(abs(fract(fy - 0.5) - 0.5) / ff, 0.0, 1.0);
          floors *= 0.5 * (1.0 - smoothstep(0.07, 0.15, ff));
          float lines = wall * max(max(corner, roofLine) * 0.95, floors);
          float grain = fract(sin(dot(floor(gl_FragCoord.xy / 4.0), vec2(12.9898, 78.233))) * 43758.5453);
          if (lines < 0.3 && grain >= uFace) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, uSiteColor * 0.42, max(vSite * uTint, vPlan * uFace) * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSiteColor * mix(0.86, 0.3, wall), vSite * uTint * uSiteOn * smoothstep(0.1, 0.42, fe.x)); // there the faces carry the orange
        diffuseColor.rgb = mix(diffuseColor.rgb, uDimColor, (1.0 - vSite) * uDim * uSiteOn);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        // The opening draws the whole city in orange; as its volumes fill in (uFace) it cools to the night's own line,
        // and the orange stays only on what LOG plans.
        float far = smoothstep(0.05, 0.6, ff) * (1.0 - uSiteOn);
        float ours = max(vSite * uTint, vPlan);
        vec3 lineColor = mix(mix(uLine, uQuiet, uFace), uSiteColor, ours);
        // From afar a plan's lines pack into a slab of plain orange: they sink into its walls, and the project's sign stays the brightest thing on it.
        float lineOn = lines * (1.0 - far * mix(0.4, 0.78, ours * uFace)) * (1.0 - (1.0 - vSite) * uDim * uSiteOn * 0.55);
        // Over one plan from far up (a whole city) a wall is a few pixels wide: its lines step back and the light on its faces draws it.
        lineOn *= 1.0 - 0.82 * uSiteOn * smoothstep(0.1, 0.42, fe.x);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, lineColor, lineOn);`);
  };
  return material;
}

/**
 * A setter for the opacity of a see-through fill (a plan on the map, the site in the drive).
 *
 * The light map has no glow pass, so its frame goes straight to the canvas, where a see-through face mixes in sRGB
 * and not in linear light as the composer's buffer does: the same share of orange over the night ground leaves far
 * less colour, and the fills came out grey on phones and touch screens. There the fill takes the colour that, mixed
 * in sRGB at the same opacity over `ground`, lands where the linear mix lands. That colour runs past 1 (the mix
 * brings it back down), so the material is premultiplied: times the opacity it is in range before the canvas clamps it.
 * The wide map only gets the opacity.
 */
function glassFill(material, ground) {
  if (!LIGHT) return (a) => { material.opacity = a; };
  const enc = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); // linear → sRGB
  const face = material.color.clone(), under = new THREE.Color(ground), out = new THREE.Color(); // linear, as three keeps them
  material.premultipliedAlpha = true;
  let last = -1;
  return (a) => {
    material.opacity = a;
    if (a === last || a < 0.002) return;
    last = a;
    const ch = (k) => (enc(a * face[k] + (1 - a) * under[k]) - (1 - a) * enc(under[k])) / a;
    material.color.copy(out.setRGB(ch('r'), ch('g'), ch('b'), THREE.SRGBColorSpace));
  };
}

/** For a plan's own vertices: how far its sign has opened into it from where the camera stands (sign.js), and whether it is the one under the pointer. */
const PLAN_V = /* glsl */ `
  attribute vec2 aOwn; // the plan's size in metres, and its id
  uniform float uFocal, uHot, uHotK;
  varying float vOpen, vHot;
  void own(float far) {
    vOpen = smoothstep(${OPEN[0].toFixed(1)}, ${OPEN[1].toFixed(1)}, aOwn.x * uFocal / max(far, 1.0));
    vHot = uHotK * (1.0 - step(0.5, abs(aOwn.y - uHot)));
  }`;
/** A plan's ground comes up as its sign opens, and lights under the pointer. */
function opensInto(material, uniforms) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('void main() {', `${PLAN_V}\nvoid main() {`).replace('#include <project_vertex>', '#include <project_vertex>\n  own(-mvPosition.z);');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vOpen, vHot;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a = mix(diffuseColor.a, max(diffuseColor.a, 0.3 * step(0.002, diffuseColor.a)), vHot) * vOpen;');
  };
}

/** The navy sky behind everything (was CSS; now in-scene so the glow pass has a background). */
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(110, 50, 10, 200, 160, 620);
  grd.addColorStop(0, color.mapSky);
  grd.addColorStop(0.32, color.nightRuleSoft);
  grd.addColorStop(0.62, color.mapFog);
  grd.addColorStop(1, color.mapSkyZenith);
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

async function tileTemplate() {
  try {
    const j = await fetch('https://tiles.openfreemap.org/planet').then((r) => r.json());
    return j.tiles[0];
  } catch {
    return 'https://tiles.openfreemap.org/planet/20261011_080001_pt/{z}/{x}/{y}.pbf';
  }
}

/** A line on the ground as quads, one per segment; the shaders give it its width. Carries the distance along it, for the draw. */
function ribbon(lines, y) {
  const P = [], side = [], dir = [], dist = [], idx = [];
  let total = 0;
  for (const r of lines) {
    for (let i = 0; i < r.length - 1; i++) {
      const [ax, az] = r[i], [bx, bz] = r[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (!len) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len, b = P.length / 3;
      for (const [x, z, d] of [[ax, az, total], [bx, bz, total + len]]) for (const sd of [-1, 1]) { P.push(x, y, z); side.push(sd); dir.push(dx, dz); dist.push(d); }
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      total += len;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  geometry.setAttribute('aDir', new THREE.Float32BufferAttribute(dir, 2));
  geometry.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
  geometry.setIndex(idx);
  return { geometry, total };
}

/**
 * How far every point of a plan is from its boundary, as a texture: 0 on the line, 1 where the ground has its full colour.
 * `mask` is the plan painted white on black, w × d metres. The band is a share of the plan's own depth, so a narrow
 * strip and a whole city both keep a full middle. Two passes over a small grid (a chamfer), once per plan.
 */
function softEdge(mask, w, d) {
  const N = 256, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(mask, 0, 0, N, N);
  const px = g.getImageData(0, 0, N, N).data, D = new Float32Array(N * N);
  const sx = w / N, sz = d / N, sd = Math.hypot(sx, sz);
  for (let i = 0; i < D.length; i++) D[i] = px[i * 4] > 127 ? 1e9 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : D[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], at(x - 1, y) + sx, at(x, y - 1) + sz, at(x - 1, y - 1) + sd, at(x + 1, y - 1) + sd); }
  let deep = 0;
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], at(x + 1, y) + sx, at(x, y + 1) + sz, at(x + 1, y + 1) + sd, at(x - 1, y + 1) + sd); deep = Math.max(deep, D[i]); }
  const band = Math.max(1e-6, deep * 0.36);
  const out = new Uint8Array(N * N * 4);
  for (let i = 0; i < D.length; i++) out[i * 4] = Math.min(255, (D[i] / band) * 255);
  const tex = new THREE.DataTexture(out, N, N);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Israel as a texture, white inside its border (the line is closed out at sea), and the box it covers in local metres. */
function countryMask() {
  const ring = [...BORDER, [34.1, 31.9], [34.7, 33.3]].map(([lng, lat]) => toLocal(lng, lat));
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), pad = 4000;
  const box = [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad];
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 1024;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; // colour-ok: a mask
  g.fillRect(0, 0, 512, 1024);
  g.beginPath();
  ring.forEach(([x, z]) => g.lineTo(((x - box[0]) / (box[2] - box[0])) * 512, ((z - box[1]) / (box[3] - box[1])) * 1024));
  g.fillStyle = '#fff'; // colour-ok: a mask
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  return { uLand: { value: tex }, uLandBox: { value: new THREE.Vector4(...box) } };
}

/** Is a point inside a closed ring of [x, z]? Even-odd. */
export function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function mesh(pos, nor, material, renderOrder) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const m = new THREE.Mesh(g, material);
  m.renderOrder = renderOrder;
  m.frustumCulled = true;
  return m;
}

function segments(pos, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const l = new THREE.LineSegments(g, material);
  l.renderOrder = 3;
  return l;
}

/** 1 inside the loaded tile box, easing to 0 over `feather` metres at its edges (rounded corners, no visible square). */
const BOX_FADE = /* glsl */ `
  float boxFade(vec2 p, vec4 box, float feather) {
    vec2 c = (box.xy + box.zw) * 0.5;
    vec2 q = abs(p - c) - ((box.zw - box.xy) * 0.5 - feather);
    float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    return 1.0 - smoothstep(0.0, feather, outside);
  }`;

/** Sea: flat colour that fades out radially from Israel, so square tile edges never show. */
function seaMaterial(color, opacity, reveal) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uCenter: reveal.uCenter, uReveal: reveal.uReveal, uBox: reveal.uBox },
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vXZ = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform vec2 uCenter; uniform float uReveal; uniform vec4 uBox;
      varying vec2 vXZ;
      ${BOX_FADE}
      void main() {
        float d = distance(vXZ, uCenter);
        float edge = (1.0 - smoothstep(170000.0, 330000.0, d)) * boxFade(vXZ, uBox, 110000.0);
        float reveal = 1.0 - smoothstep(uReveal * 0.8, uReveal, d);
        gl_FragColor = vec4(uColor, uOpacity * edge * reveal);
        ${TO_SCREEN}
      }`,
  });
}

/** Thin lines with distance fog and an optional radial reveal (the intro "drawing" of the country). */
function lineMaterial(color, opacity, fog, reveal = null) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    defines: fog.uLand ? { LAND: 1 } : {},
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uReveal: reveal ? reveal.uReveal : { value: 1e9 },
      uCenter: reveal ? reveal.uCenter : { value: new THREE.Vector2() },
      uBox: reveal ? reveal.uBox : { value: new THREE.Vector4(-1e9, -1e9, 1e9, 1e9) },
      ...fog,
    },
    vertexShader: /* glsl */ `
      varying vec2 vXZ; varying float vDepth;
      #ifdef PLAN
        ${PLAN_V}
      #endif
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vXZ = wp.xz;
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        #ifdef PLAN
          own(vDepth);
        #endif
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      #ifdef PLAN
        varying float vOpen, vHot;
      #endif
      uniform vec3 uColor; uniform float uOpacity; uniform float uReveal; uniform vec2 uCenter;
      uniform float uFogNear; uniform float uFogFar; uniform vec4 uBox;
      varying vec2 vXZ; varying float vDepth;
      #ifdef LAND
        uniform sampler2D uLand; uniform vec4 uLandBox; uniform float uOut;
      #endif
      ${BOX_FADE}
      void main() {
        float reveal = 1.0 - smoothstep(uReveal * 0.82, uReveal, distance(vXZ, uCenter));
        float fog = 1.0 - smoothstep(uFogNear, uFogFar, vDepth);
        float land = 1.0;
        #ifdef LAND
          land = mix(uOut, 1.0, texture2D(uLand, (vXZ - uLandBox.xy) / (uLandBox.zw - uLandBox.xy)).r);
        #endif
        float strong = uOpacity;
        #ifdef PLAN
          strong = mix(uOpacity, max(uOpacity, step(0.01, uOpacity)), vHot) * vOpen;
        #endif
        gl_FragColor = vec4(uColor, strong * land * reveal * fog * boxFade(vXZ, uBox, 60000.0));
        ${TO_SCREEN}
      }`,
  });
}
