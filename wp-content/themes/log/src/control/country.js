/**
 * Israel as an even grid of dots: a drawing of the country, not a map of places. The land border is the one the home map
 * uses (hero/israel-border.json: Jerusalem and the Golan in, Judea, Samaria and Gaza out); the coast is a short line of
 * points, plenty for a grid whose step is about seven kilometres.
 */
import BORDER from '../hero/israel-border.json';
import { toLocal } from '../hero/geo.js';

const COAST = [ // from the north end of the Gaza border up to Rosh HaNikra
  [34.54, 31.67], [34.63, 31.8], [34.738, 32.02], [34.765, 32.08], [34.795, 32.17], [34.85, 32.33], [34.875, 32.45],
  [34.888, 32.5], [34.915, 32.61], [34.93, 32.7], [34.955, 32.835], [35.005, 32.815], [35.03, 32.83], [35.066, 32.92], [35.088, 33.006],
];
const LAND = [...BORDER, ...COAST].map(([lng, lat]) => toLocal(lng, lat));

const inside = (x, y) => {
  let hit = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [xi, yi] = LAND[i], [xj, yj] = LAND[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/** A dot as the scan goes over it: how bright it stands (`a`) and how much it swells while the line is on it (`k`). */
export function lamp(scanY, y, step, passing) {
  const d = (scanY - y) / step, t = Math.min(1, Math.max(0, (d + 0.6) / 1.5));
  return { a: 0.17 + 0.75 * t * t * (3 - 2 * t), k: passing ? 1 + 0.28 * Math.exp(-((d / 1.6) ** 2)) : 1 };
}

/** LOG's place in the country, on both drawings of it: near its office, a step in from the shore, so the whole dot stands on land. */
const HOME = [34.87, 32.0];

/** The dots row by row from the north, in units of one grid step, and the size of the grid; `box` and `cell` place a point of the map in it. */
export function country(rows) {
  const xs = LAND.map((p) => p[0]), ys = LAND.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = (y1 - y0) / rows;
  const cols = Math.ceil((x1 - x0) / s);
  const dots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (inside(x0 + (c + 0.5) * s, y0 + (r + 0.5) * s)) dots.push({ c: c + 0.5, r: r + 0.5 });
    }
  }
  const [hx, hy] = toLocal(...HOME), far = (d) => Math.hypot(d.c - (hx - x0) / s, d.r - (hy - y0) / s);
  const home = dots.reduce((a, d) => (far(d) < far(a) ? d : a));
  return { dots, cols, rows, home, box: [x0, y0], cell: s };
}
