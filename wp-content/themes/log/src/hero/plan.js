/**
 * One plan, shown the way "how we work" shows its plan: the city goes quiet, the boundary draws itself dashed, the ground
 * takes its colour and the houses inside rise in the light. The big map (map3d.js) and a project's own page
 * (project-map.js) lay a plan out through here, so the two can't drift apart.
 */
import { gsap } from 'gsap';
import { T, EASE } from '../motion-values.js';
import { toLocal } from './geo.js';

const RISE_TOP = 320, FLOOR = 6; // scene metres, as in home/drive.js: the buildings rise a floor at a time
export const FILL = 0.26; // the plan's ground at its fullest, in its middle; it thins out towards the line (scene.js)

/** What the scene shows of a plan, tweened as one. REST is a map with none open. */
export const REST = { draw: 0, fill: 0, rise: RISE_TOP, dim: 0, tint: 0, tall: 1, plans: 1 };

/** A plan of open spaces is there to keep the ground open: nothing is raised on it, however empty it is. */
export const staysOpen = (p) => /שטחים פתוחים/.test(p.domainName || '');

/** Put a state on the scene. */
export function show(scene, s) {
  scene.site({
    on: s.on, draw: s.draw, fill: FILL * s.fill, dim: s.dim, tint: s.tint, tall: s.tall,
    rise: s.rise >= RISE_TOP ? 1e5 : Math.floor(s.rise / FLOOR) * FLOOR,
  });
  scene.fadePlans(s.plans);
}

/** The order of "how we work" as a timeline over a state: `wait` is how long the camera flies before the line sets out. */
export function layOut(state, { wait = 0, slow = 1, tall = 1 } = {}) {
  return gsap.timeline()
    .to(state, { plans: 0, dim: 1, duration: T.scene * slow, ease: 'power1.inOut' }, wait * 0.5)
    .to(state, { rise: 0, duration: T.land * slow, ease: 'power2.in' }, wait)
    .to(state, { draw: 1, duration: 2.1 * slow, ease: EASE.travel }, wait)
    .set(state, { tint: 1, tall }, wait + 0.62 * slow)
    .to(state, { fill: 1, duration: T.scene * slow, ease: 'power1.inOut' }, wait + 0.9 * slow)
    .to(state, { rise: RISE_TOP, duration: 1.9 * slow, ease: EASE.travel }, wait + 1.2 * slow);
}

/** A plan's outline as local points, its middle, its box and the longer side of it, in metres; without a boundary, a block round the point. */
export function extent(boundary, x, z) {
  const polys = boundary?.type === 'Polygon' ? [boundary.coordinates] : boundary?.type === 'MultiPolygon' ? boundary.coordinates : [];
  let ring = polys.flatMap((poly) => poly[0].map(([lng, lat]) => toLocal(lng, lat)));
  if (!ring.length) ring = [[x - 250, z - 250], [x + 250, z - 250], [x + 250, z + 250], [x - 250, z + 250]];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [a, b] of ring) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
  const w = x1 - x0, d = z1 - z0;
  return { ring, box: [x0, z0, x1, z1], cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w, d, span: Math.max(w, d) };
}
