/**
 * What a plan proposes to build where nothing stands yet (LOG, 27.12.2026: "בלא מעט מהפרויקטים הבינוי לא עולה").
 *
 * The houses on the map are OpenStreetMap's: they stand today. Many of LOG's plans are for open ground, so nothing rose in
 * them. Here that ground gets blocks of its own: volumes in thin lines, laid on the plan's own direction, off the houses,
 * the roads and the water. They illustrate, they are not the plan's massing, and the map says so beside them.
 *
 * Pure arithmetic, no three: takes what stands on the ground, gives back vertices.
 */
const GRID = 384;          // cells along the longer side of the plan's box
const NEAR_HOUSE = 45;     // metres: ground this near a house belongs to what already stands there
const NEAR_ROAD = 11, NEAR_LINE = 12, NEAR_WATER = 25;
const LEAST = 0.12;        // open ground smaller than this share of the plan is its squares and yards: it stays open
const PLOT = 66, MOST = 160; // metres from street to street, and how many plots at the most; a large plan gets larger ones
const LEVEL = 5.9;         // a storey, as the map's own houses are drawn (HEIGHT_SCALE in tile-worker.js)

/** The same number for the same place, so a plan looks the same on every visit. */
const chance = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * `box` [x0, z0, x1, z1] and `polys` (rings, outer first) of the plan in local metres.
 * `houses` and `water` are lists of triangle arrays (xyz), `roads` a list of segment arrays (xyz).
 * Returns { position, normal, edge } or null when the plan has no open ground to speak of.
 */
export function massing({ box: [x0, z0, x1, z1], polys, houses, roads, water }) {
  const cell = Math.max(x1 - x0, z1 - z0) / GRID;
  const w = Math.ceil((x1 - x0) / cell) + 1, h = Math.ceil((z1 - z0) / cell) + 1;
  const free = new Uint8Array(w * h);

  // The plan's own ground, row by row (even-odd, so a hole stays out).
  for (let j = 0; j < h; j++) {
    const z = z0 + (j + 0.5) * cell, cuts = [];
    for (const poly of polys) for (const r of poly) for (let i = 0, k = r.length - 1; i < r.length; k = i++) {
      if ((r[i][1] > z) !== (r[k][1] > z)) cuts.push(r[i][0] + ((z - r[i][1]) * (r[k][0] - r[i][0])) / (r[k][1] - r[i][1]));
    }
    cuts.sort((a, b) => a - b);
    for (let c = 0; c + 1 < cuts.length; c += 2) free.fill(1, j * w + clamp(Math.ceil((cuts[c] - x0) / cell - 0.5), 0, w), j * w + clamp(Math.ceil((cuts[c + 1] - x0) / cell - 0.5), 0, w));
  }
  const ground = count(free);
  if (!ground) return null;

  const block = (marks, metres) => { const near = spread(marks, w, h, Math.ceil(metres / cell)); for (let i = 0; i < free.length; i++) if (near[i]) free[i] = 0; };
  const inBox = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const at = (x, z) => clamp(Math.floor((z - z0) / cell), 0, h - 1) * w + clamp(Math.floor((x - x0) / cell), 0, w - 1);

  // What is not the plan's: from its line inwards.
  block(free.map((v) => 1 - v), NEAR_LINE);
  const triangles = (lists, metres) => {
    const marks = new Uint8Array(w * h);
    for (const p of lists) for (let i = 0; i < p.length; i += 9) triangle(marks, w, h, (p[i] - x0) / cell, (p[i + 2] - z0) / cell, (p[i + 3] - x0) / cell, (p[i + 5] - z0) / cell, (p[i + 6] - x0) / cell, (p[i + 8] - z0) / cell);
    block(marks, metres);
  };
  triangles(houses, NEAR_HOUSE);
  triangles(water, NEAR_WATER);
  const ways = new Uint8Array(w * h);
  for (const p of roads) for (let i = 0; i < p.length; i += 6) {
    const dx = p[i + 3] - p[i], dz = p[i + 5] - p[i + 2], n = Math.ceil(Math.hypot(dx, dz) / cell) || 1;
    for (let k = 0; k <= n; k++) { const x = p[i] + (dx * k) / n, z = p[i + 2] + (dz * k) / n; if (inBox(x, z)) ways[at(x, z)] = 1; }
  }
  // Counted before the roads go out: a plan full of roads and no houses is still open ground.
  const open = count(free);
  if (open < ground * LEAST) return null;
  block(ways, NEAR_ROAD);

  const plot = Math.max(PLOT, Math.sqrt((open * cell * cell) / MOST)), street = plot * 0.24;
  const turn = direction(polys), cos = Math.cos(turn), sin = Math.sin(turn);
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, reach = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2 / plot);
  const place = (u, v) => [mx + u * cos - v * sin, mz + u * sin + v * cos];
  const fits = (u0, v0, u1, v1) => {
    const n = Math.max(2, Math.ceil(Math.max(u1 - u0, v1 - v0) / cell / 1.5));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) {
      const [x, z] = place(u0 + ((u1 - u0) * a) / n, v0 + ((v1 - v0) * b) / n);
      if (!inBox(x, z) || !free[at(x, z)]) return false;
    }
    return true;
  };

  const out = { position: [], normal: [], edge: [] };
  const side = plot - street, thick = Math.min(side * 0.36, 26 + plot * 0.06);
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
    if (i % 5 === 0 && j % 4 === 0) continue; // a square among the streets
    const u = i * plot, v = j * plot, a = chance(i, j), b = chance(j + 17, i - 5);
    const low = 3 + Math.round(b * 3), high = 9 + Math.round(a * 9);
    // Three kinds of block: a slab with a tower at its end, two slabs round a yard, and four houses.
    const parts = a < 0.42 ? [[0, 0, 1, thick / side, low], [b < 0.5 ? 0 : 1 - thick / side, 1 - thick / side, b < 0.5 ? thick / side : 1, 1, high]]
      : a < 0.74 ? [[0, 0, thick / side, 1, low + 1], [1 - thick / side, 0, 1, 1, low + 3]]
        : [[0, 0, 0.4, 0.4, low], [0.6, 0, 1, 0.4, low + 2], [0, 0.6, 0.4, 1, low + 1], [0.6, 0.6, 1, 1, b < 0.35 ? high : low]];
    for (const [pu0, pv0, pu1, pv1, levels] of parts) {
      const u0 = u + (pu0 - 0.5) * side, v0 = v + (pv0 - 0.5) * side, u1 = u + (pu1 - 0.5) * side, v1 = v + (pv1 - 0.5) * side;
      if (fits(u0, v0, u1, v1)) volume(out, [place(u0, v0), place(u1, v0), place(u1, v1), place(u0, v1)], levels * LEVEL * Math.max(1, (plot / PLOT) ** 0.6));
    }
  }
  if (!out.position.length) return null;
  return { position: new Float32Array(out.position), normal: new Float32Array(out.normal), edge: new Float32Array(out.edge) };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const count = (a) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i]; return n; };

/** Marks grown by `r` cells each way: along the rows, then down the columns. */
function spread(marks, w, h, r) {
  const pass = (from, n, lines, step, jump) => {
    const to = new Uint8Array(from.length);
    for (let l = 0; l < lines; l++) {
      let last = -1e9;
      for (let i = 0; i < n; i++) { const k = l * jump + i * step; if (from[k]) last = i; if (i - last <= r) to[k] = 1; }
      last = 1e9;
      for (let i = n - 1; i >= 0; i--) { const k = l * jump + i * step; if (from[k]) last = i; if (last - i <= r) to[k] = 1; }
    }
    return to;
  };
  return pass(pass(marks, w, h, 1, w), h, w, w, 1);
}

/** Every cell whose middle a triangle covers, and its corners, so that a small house is never missed. */
function triangle(marks, w, h, ax, ay, bx, by, cx, cy) {
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
  if (x0 > x1 || y0 > y1) return;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5;
    const a = (bx - ax) * (py - ay) - (by - ay) * (px - ax), b = (cx - bx) * (py - by) - (cy - by) * (px - bx), c = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
    if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) marks[y * w + x] = 1;
  }
  for (const [x, y] of [[ax, ay], [bx, by], [cx, cy]]) if (x >= 0 && y >= 0 && x < w && y < h) marks[Math.floor(y) * w + Math.floor(x)] = 1;
}

/** The way most of the plan's line runs, a right angle being the same way. */
function direction(polys) {
  let c = 0, s = 0;
  for (const [r] of polys) for (let i = 0, k = r.length - 1; i < r.length; k = i++) {
    const dx = r[i][0] - r[k][0], dz = r[i][1] - r[k][1], len = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 4;
    c += len * Math.cos(a); s += len * Math.sin(a);
  }
  return Math.atan2(s, c) / 4;
}

/** A box on four corners. `edge` is where a point sits on its face (0 → 1 both ways), so the shader can draw the face's sides. */
function volume({ position, normal, edge }, corners, top) {
  const face = (a, b, c, d, n) => {
    position.push(...a, ...b, ...c, ...a, ...c, ...d);
    edge.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (let k = 0; k < 6; k++) normal.push(...n);
  };
  const [p, q, r, s] = corners.map(([x, z]) => [x, top, z]);
  face(p, s, r, q, [0, 1, 0]);
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4], len = Math.hypot(bx - ax, bz - az);
    face([bx, 0, bz], [ax, 0, az], [ax, top, az], [bx, top, bz], [(bz - az) / len, 0, -(bx - ax) / len]);
  });
}
