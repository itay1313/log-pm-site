/**
 * A project's sign on a map: LOG's O, a thin ring of four quarters, one for each stage of the work, as on the book's page
 * about the O. The quarter the project stands in is orange, the ones behind it are bright, the ones to come are dim, and
 * a finished project stands in the last one (LOG, 24.12.2026: no dots on the map, something that is theirs).
 *
 * From afar the O stands for a plan too small to be seen. As the camera comes down, from OPEN on, it opens into the
 * plan: the plan's own line and ground come up under it, and the O moves out of the middle to the line's corner, where it
 * stays as the plan's handle. The map (map3d.js) draws its signs in the page and the country's (scene.js) on the canvas;
 * both measure them here.
 */
import { toLocal } from './geo.js';

export const RING = 6.25, LINE = 1.5; // px: the O's radius and its line
export const CUT = LINE * 1.1;        // px: the straight cut between two quarters
export const HALO = 15;               // px: how far past the ring its light reaches (hero.css draws the same one in the page)
export const OPEN = [16, 24];         // px: how large a plan is when its O starts to open, and when it has
const APART = 4;                      // px: two signs nearer than this become one

export const openness = (px) => { const t = Math.min(1, Math.max(0, (px - OPEN[0]) / (OPEN[1] - OPEN[0]))); return t * t * (3 - 2 * t); };

/** 1 to 4; a finished project stands in the last. */
export const stageOf = (p) => (p.completed ? 4 : Math.min(4, Math.max(1, Number(p.stageNumber) || 1)));
/** Several projects on one sign: one orange quarter at most, where most of them stand. */
function stageOfMost(stages) {
  const count = [0, 0, 0, 0, 0];
  for (const s of stages) count[s]++;
  let most = 1, n = 0;
  for (let s = 1; s < 5; s++) if (count[s] > n) { most = s; n = count[s]; }
  return most;
}
const radiusOf = (n) => RING + Math.min(4, 1.4 * Math.log2(n)); // several projects: a slightly larger O

/**
 * Signs that would touch become one, until none do. `points` are { x, y, stage, … } in px; back come
 * { x, y, r, stage, items } in the points' own order.
 */
export function gather(points) {
  let signs = points.map((p) => ({ x: p.x, y: p.y, r: RING, items: [p] }));
  for (let again = true; again;) {
    again = false;
    const kept = [];
    for (const s of signs) {
      const near = kept.find((k) => Math.hypot(k.x - s.x, k.y - s.y) < k.r + s.r + APART);
      if (!near) { kept.push(s); continue; }
      const a = near.items.length, b = s.items.length;
      near.x = (near.x * a + s.x * b) / (a + b);
      near.y = (near.y * a + s.y * b) / (a + b);
      near.items.push(...s.items);
      near.r = radiusOf(a + b);
      again = true;
    }
    signs = kept;
  }
  for (const s of signs) s.stage = stageOfMost(s.items.map((p) => p.stage));
  return signs;
}

/** What a plan is on screen: its rings, its size in metres, and the corners its O may stand at, the top right one first. */
export function shapeOf(boundary) {
  const polys = boundary?.type === 'Polygon' ? [boundary.coordinates] : boundary?.type === 'MultiPolygon' ? boundary.coordinates : [];
  const rings = polys.map((poly) => poly[0].map(([lng, lat]) => toLocal(lng, lat)));
  let size = 0, main = null;
  for (const ring of rings) { // a plan of several pieces is as large as its largest
    const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
    const s = Math.sqrt((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)));
    if (s > size) { size = s; main = ring; }
  }
  const far = (dx, dz) => main.reduce((a, q) => (q[0] * dx + q[1] * dz > a[0] * dx + a[1] * dz ? q : a));
  return { rings, size, corners: main ? [far(1, -0.9), far(-1, -0.9), far(1, 0.9), far(-1, 0.9)] : [] };
}

const OUT = (RING + LINE) * Math.SQRT1_2, AWAY = [[1, -1], [-1, -1], [1, 1], [-1, 1]];
/** Where the O stands (px) at a plan's corner number i, whose place on screen is `at`: outside it, just touching. */
export const beside = (at, i) => ({ x: at.x + AWAY[i][0] * OUT, y: at.y + AWAY[i][1] * OUT });

/** The sign in the page. */
export const SIGN = `<svg class="hero-pin__o" viewBox="-12 -12 24 24" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<path pathLength="1" style="--i:${i}"/>`).join('')}</svg>`;

/** Draw the O of a sign: the first quarter is the top right one, and they run clockwise, as in the book. */
export function drawO(node, r, stage) {
  const key = `${r.toFixed(2)}|${stage}`;
  if (node._drawn === key) return; // its own name: the frame keeps the sign's opacity in _o
  node._drawn = key;
  node.style.setProperty('--o', `${r.toFixed(2)}px`); // the halo starts at the ring
  const gap = CUT / r / 2, at = (a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  node.querySelectorAll('.hero-pin__o path').forEach((path, i) => {
    const a = (i - 1) * (Math.PI / 2) + gap;
    path.setAttribute('d', `M${at(a)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${at(a + Math.PI / 2 - 2 * gap)}`);
    path.setAttribute('class', i + 1 === stage ? 'is-now' : i + 1 < stage ? 'is-past' : '');
  });
}
