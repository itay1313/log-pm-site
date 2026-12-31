/**
 * The home page's last two chapters, both led by the scroll (story.js).
 *
 * The practice areas: every area is another scale of one drawing, so the scroll takes the camera up. One plot is renewed;
 * a whole town stands inside one line; and round it more towns, under one strategy. The drawing is the planned
 * city of inc/planned-city.php, taken from its SVG and drawn on a canvas, where the camera can move over it. The line under the
 * title crosses the window and never moves; the plan at hand hangs from it, its far corner on the dot, and the camera climbs
 * round that one point (LOG: one line and one dot, a plan's boundary is a whole line). Without motion the SVG stands still beside the list.
 *
 * The control company: the camera goes on up to the whole country (control/scan.js).
 */
import { story, span, unit, lerp, crisp } from './story.js';
import { initScan } from '../control/scan.js';
import { alpha, color, mix } from '../tokens/tokens.js';
import { lineW } from '../lines/weight.js';

const TOWN = [40, 30, 1000, 700]; // where the town lies in the drawing, in its own units
const REGION = [[-610, 170], [-80, -425], [740, -355], [1520, -54], [1660, 366], [1090, 814], [290, 884], [-440, 982], [-760, 625]]; // round several towns
const AROUND = [[-.8, .32, .64], [.62, -.5, .56], [.52, .37, .54], [-.36, -.76, .5]]; // the towns beside it: how far off, in towns, and how large
const WIDE = ['strategic', 'national-plans'];
const TOWNWIDE = 'town'; // the plans drawn round the whole town light all of it

const points = (d) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const poly = (ps) => { const p = new Path2D(); ps.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return p; };
const boxOf = (ps) => { const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

export function initAreas(areas, still) {
  const svg = areas.querySelector('.pc'), rows = [...areas.querySelectorAll('.domain')];
  const plans = [...areas.querySelectorAll('.pc-plan')];
  const own = (key) => plans.filter((el) => el.dataset.plan === key);
  if (still || !rows.length) {
    const first = rows.map((li) => li.dataset.area).find((key) => own(key).length);
    own(first).forEach((el) => el.classList.add('is-on'));
    return;
  }

  /* ---------------------------------------------------------------- the drawing */

  const roads = new Path2D(svg.querySelector('.pc-roads').getAttribute('d'));
  const things = [...svg.querySelectorAll('.pc-town .pc-house, .pc-town .pc-floors')].map((el) => {
    const path = new Path2D(el.getAttribute('d') || '');
    if (el.tagName === 'circle') path.arc(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r'), 0, 2 * Math.PI);
    const floors = el.matches('.pc-floors'), ps = floors || el.tagName === 'circle' ? [] : points(el.getAttribute('d'));
    // A house's path gives its faces: the six corners of its outline, then the roof's near edge from right to left (planned-city.php).
    const [a, b, c, d, e, h, , n] = ps;
    const faces = ps.length ? { roof: poly([b, c, d, n]), left: poly([a, b, n, h]), right: poly([n, d, e, h]) } : null;
    return { path, floors, faces, foot: ps.length ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : null, top: ps.length ? Math.min(...ps.map((q) => q[1])) : null, area: el.closest('.pc-plan')?.dataset.plan };
  });
  // On a wide window the drawing begins at the line: nothing lit stands behind the title's line or its dot, so a plan's towers end under it.
  const roofs = (key) => Math.min(...things.filter((t) => t.area === key && t.foot).map((t) => t.top));
  const stops = rows.map((li) => {
    const key = li.dataset.area, drawn = own(key).find((el) => el.matches('.pc-ground, .pc-bound'));
    const wide = WIDE.includes(key), ring = wide || !drawn ? (wide ? REGION : points(own('master-plans')[0].getAttribute('d'))) : points(drawn.getAttribute('d'));
    const box = boxOf(ring);
    return { li, key, ring, box, close: !!drawn?.matches('.pc-ground'), wide, corner: ring.reduce((a, p) => (p[1] < a[1] ? p : a)), rise: drawn?.matches('.pc-ground') ? Math.max(0, box[1] - roofs(key)) : 0, name: li.querySelector('.domain__name'), more: li.querySelector('.domain__line') };
  });

  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const bounds = own('master-plans')[0], line = bounds && poly(points(bounds.getAttribute('d')));
  const inTown = (t) => !!line && (t.town ??= t.foot ? ctx.isPointInPath(line, ...t.foot) : t.area === 'open-spaces'); // the trees of a plan stand inside the town
  const city = areas.querySelector('.areas__city'), list = areas.querySelector('.domains'), stage = areas.querySelector('.areas__stage');
  const dot = areas.querySelector('.level__dot');
  city.append(canvas);
  const ground = color.night, faint = alpha(color.nightInk, 0.2), quiet = mix(color.night, color.nightInk, 0.3);
  // The book (chapter 12): what stands is a dark, quiet volume; what is planned is orange glass, a line to every storey.
  const stands = { roof: mix(color.night, color.nightInk, 0.15), left: mix(color.night, color.nightInk, 0.045), right: mix(color.night, color.nightInk, 0.09) };
  const glass = { roof: alpha(color.works, 0.72), left: alpha(color.works, 0.24), right: alpha(color.works, 0.44) };
  /** One house, a tree or a plan's storeys on `g`. */
  function build(g, t, planned) {
    if (t.floors) { if (planned) { g.strokeStyle = alpha(color.works, 0.6); g.stroke(t.path); } return; }
    g.fillStyle = planned ? alpha(ground, 0.72) : ground; g.fill(t.path);
    if (t.faces) for (const side of ['left', 'right', 'roof']) { g.fillStyle = (planned ? glass : stands)[side]; g.fill(t.faces[side]); }
    else { g.fillStyle = planned ? glass.left : stands.right; g.fill(t.path); }
    g.strokeStyle = planned ? color.worksLight ?? color.works : quiet; g.stroke(t.path);
  }

  /** The town from far off, once, as a picture: the towns beside it are only seen from up there. */
  let far = null, farLit = null;
  function picture(dpr, planned) {
    const k = 0.34 * dpr, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = TOWN[2] * k; c.height = TOWN[3] * k;
    g.setTransform(k, 0, 0, k, -TOWN[0] * k, -TOWN[1] * k);
    g.lineWidth = 0.5 / k;
    for (const t of things) if (!t.floors) build(g, t, planned);
    return c;
  }

  let m = null, f = 0, p = 0;
  function measure() {
    const dpr = Math.min(2, devicePixelRatio || 1), at = city.getBoundingClientRect();
    const narrow = innerWidth <= 900;
    if (canvas.width !== Math.round(at.width * dpr) || canvas.height !== Math.round(at.height * dpr)) { canvas.width = Math.round(at.width * dpr); canvas.height = Math.round(at.height * dpr); }
    far ??= picture(dpr); farLit ??= picture(dpr, true);
    const W = at.width, H = at.height;
    const d = dot.getBoundingClientRect(), hook = [crisp(d.left + d.width / 2 - at.left), crisp(d.top + d.height / 2 - at.top)];
    const row = Math.max(...stops.map((s) => s.name.offsetHeight)) + (narrow ? 12 : 24);
    const tall = stops.map((s) => s.more.offsetHeight + 8);
    stops.forEach((s, i) => {
      s.y = i * row; // when it is the one at hand, the rows over it are closed
      const [x0, y0, x1, y1] = s.box;
      // On a wide window the plan hangs from the line by its far corner, where the dot is, clear of the names and of the window's
      // foot; on a phone it stands in the middle, between the line and the words.
      s.scale = narrow ? Math.min((W * (s.close ? 0.78 : 0.92)) / (x1 - x0), (H * (s.close ? 0.5 : 0.86)) / (y1 - y0))
        : Math.min((W * 0.93 - hook[0]) / (x1 - s.corner[0]), (hook[0] * 0.94) / (s.corner[0] - x0), ((H - hook[1]) * 0.86) / (y1 - y0 + s.rise * 1.12));
      s.at = narrow ? [W / 2 + (s.corner[0] - (x0 + x1) / 2) * s.scale, H * (s.close ? 0.6 : 0.5) + (s.corner[1] - (y0 + y1) / 2) * s.scale] : [hook[0], crisp(hook[1] + s.rise * 1.12 * s.scale)];
    });
    list.style.height = `${row * stops.length + Math.max(...tall)}px`;
    m = { dpr, W, H, narrow, line: hook[1], row, tall, weight: lineW() };
    pictures();
  }

  /** A boundary as it is being drawn: `t` of the way round from its corner. */
  function boundary(s, t, k) {
    const n = s.ring.length, from = s.ring.indexOf(s.corner), pts = Array.from({ length: n + 1 }, (_, i) => s.ring[(from + i) % n]);
    const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
    const whole = new Path2D();
    pts.forEach((q, i) => (i ? whole.lineTo(...q) : whole.moveTo(...q)));
    whole.closePath();
    ctx.fillStyle = alpha(color.works, 0.09 * t); ctx.fill(whole);
    ctx.strokeStyle = color.works; ctx.lineWidth = (m.weight * 1.15) / k;
    const len = lens.reduce((a, b) => a + b, 0);
    ctx.setLineDash(t >= 1 ? [] : [len * t, len]);
    ctx.stroke(whole);
    ctx.setLineDash([]);
  }

  /** The camera at f: its height in log space, and everything that slides goes with the height, so the climb is one straight pull. */
  function camera(at) {
    const i = Math.min(stops.length - 1, Math.floor(at)), a = stops[i], b = stops[Math.min(stops.length - 1, i + 1)], e = at - i;
    const k = Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), e));
    const w = a.scale === b.scale ? e : unit((1 / k - 1 / a.scale) / (1 / b.scale - 1 / a.scale));
    return { k, X: lerp(a.corner[0], b.corner[0], w), Y: lerp(a.corner[1], b.corner[1], w), px: lerp(a.at[0], b.at[0], w), py: lerp(a.at[1], b.at[1], w) };
  }

  /**
   * The town as pictures, one for every height the camera stops at and a few on the way: hundreds of houses drawn anew each
   * frame held a small laptop at 38 frames a second, and pictures of them run at 60. At a stop the picture is pixel for pixel.
   * Each holds only what the camera sees while it is in use, and once more with a plan lit where one is.
   */
  let levels = [];
  function town(k, box, lit) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), s = k * m.dpr;
    c.width = Math.max(1, Math.ceil((box[2] - box[0]) * s)); c.height = Math.max(1, Math.ceil((box[3] - box[1]) * s));
    g.setTransform(s, 0, 0, s, -box[0] * s, -box[1] * s);
    g.lineJoin = 'round';
    g.lineWidth = (m.weight * lerp(0.62, 1, span(0.3, 1.1, k))) / k; // from far off the houses are finer, or the town closes up into a stain
    for (const t of things) {
      const own = lit && (lit === TOWNWIDE ? !t.floors && inTown(t) : t.area === lit);
      build(g, t, own);
    }
    return c;
  }
  function pictures() {
    const heights = [...new Set(stops.map((s) => s.scale))].sort((a, b) => b - a), all = [];
    heights.forEach((k, i) => {
      const next = heights[i + 1], n = next ? Math.ceil(Math.log(k / next) / Math.log(1.42)) : 1;
      for (let j = 0; j < n; j++) all.push(next ? k * (next / k) ** (j / n) : k);
    });
    const seen = all.map(() => ({ box: [Infinity, Infinity, -Infinity, -Infinity], lit: new Set() }));
    for (let at = 0; at <= stops.length - 1; at = Math.min(at + 0.02, at < stops.length - 1 ? stops.length - 1 : Infinity)) {
      const c = camera(at), view = [c.X - c.px / c.k, c.Y - c.py / c.k, c.X + (m.W - c.px) / c.k, c.Y + (m.H - c.py) / c.k];
      all.forEach((k, i) => {
        if (c.k > (all[i - 1] ?? Infinity) * 1.05 || c.k < (all[i + 1] ?? 0) * 0.95) return;
        const b = seen[i].box;
        seen[i].box = [Math.min(b[0], view[0]), Math.min(b[1], view[1]), Math.max(b[2], view[2]), Math.max(b[3], view[3])];
        stops.forEach((s, j) => { if (Math.abs(at - j) < 0.65) seen[i].lit.add(s.close ? s.key : TOWNWIDE); });
      });
    }
    levels = all.map((k, i) => {
      // From a whole pixel of the picture where the camera stops at this height, so the lines there stay sharp.
      const stop = stops.find((s) => s.scale === k), s = k * m.dpr, b = seen[i].box;
      const x0 = Math.max(b[0], TOWN[0] - 60), y0 = Math.max(b[1], TOWN[1] - 60), x1 = Math.min(b[2], TOWN[0] + TOWN[2] + 60), y1 = Math.min(b[3], TOWN[1] + TOWN[3] + 60);
      const snap = (v, o) => (stop ? (Math.floor(v * s + o) - o) / s : v);
      const box = stop ? [snap(x0, (stop.at[0] - stop.corner[0] * k) * m.dpr), snap(y0, (stop.at[1] - stop.corner[1] * k) * m.dpr), x1, y1] : [x0, y0, x1, y1];
      return { k, x: box[0], y: box[1], plain: town(k, box), lit: Object.fromEntries([...seen[i].lit].map((key) => [key, town(k, box, key)])) };
    });
  }

  function draw() {
    const near = (j) => unit(1 - Math.abs(f - j)); // how much stop j is at hand
    const { k, X, Y, px, py } = camera(f);
    const { dpr } = m;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k * dpr, 0, 0, k * dpr, (px - X * k) * dpr, (py - Y * k) * dpr);
    ctx.lineJoin = 'round';
    ctx.lineWidth = m.weight / k; ctx.strokeStyle = faint; ctx.stroke(roads);
    // The towns around come in as the camera gets up there.
    const wide = Math.max(0, ...stops.map((s, j) => (s.wide ? span(0.15, 0.8, near(j)) : 0)));
    if (wide) {
      const [x, y, tw, th] = TOWN;
      const lights = Math.max(0, ...stops.map((s, j) => (s.wide ? span(0.6, 1, near(j)) : 0)));
      for (const [pic, share] of [[far, wide], [farLit, lights]]) {
        if (!share) continue;
        ctx.globalAlpha = share;
        for (const [dx, dy, q] of AROUND) ctx.drawImage(pic, x + tw / 2 + dx * tw - (tw * q) / 2, y + th / 2 + dy * th - (th * q) / 2, tw * q, th * q);
      }
      ctx.globalAlpha = 1;
    }
    const lit = Object.fromEntries(stops.filter((s) => s.close).map((s) => [s.key, span(0.35, 0.95, near(stops.indexOf(s)))]));
    lit[TOWNWIDE] = unit(stops.reduce((sum, s, j) => sum + (s.close ? 0 : near(j)), 0) * 1.6 - 0.5); // from the town's own stop on it stays lit
    for (const s of stops) if (s.close && lit[s.key]) boundary(s, lit[s.key], k);
    // The picture at this height or just over it, and the next one coming in on it.
    let l = 0;
    while (l < levels.length - 1 && levels[l + 1].k >= k * 0.9999) l++;
    const over = levels[l], under = levels[l + 1];
    const put = (level, share) => {
      const size = (c) => [c.width / (level.k * dpr), c.height / (level.k * dpr)];
      ctx.globalAlpha = share; ctx.drawImage(level.plain, level.x, level.y, ...size(level.plain));
      for (const [key, c] of Object.entries(level.lit)) if (lit[key]) { ctx.globalAlpha = share * lit[key]; ctx.drawImage(c, level.x, level.y, ...size(c)); }
      ctx.globalAlpha = 1;
    };
    put(over, 1);
    if (under && over.k > k * 1.0001) put(under, unit((over.k - k) / (over.k - under.k)));
    stops.forEach((s, j) => { const t = span(0.3, 0.96, near(j)); if (!s.close && t) boundary(s, t, k); });

    // The drawing thins out before the words.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const [x0, y0, x1, y1] of m.narrow ? [[0, 0, 0, m.H * 0.12], [0, m.H, 0, m.H * 0.86]] : [[m.W, 0, m.W * 0.88, 0]]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, ground); g.addColorStop(1, alpha(ground, 0));
      ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || m.W, Math.abs(y1 - y0) || m.H);
    }

    if (!m.narrow) { ctx.fillStyle = ground; ctx.fillRect(0, 0, m.W, m.line); } // over the line only the title stands

    // The names: the one at hand opens, and the ones under it make room.
    let y = 0;
    stops.forEach((s, j) => {
      const open = near(j);
      s.li.style.transform = `translateY(${(j * m.row + y).toFixed(1)}px)`;
      s.more.style.opacity = span(0.6, 1, open).toFixed(3);
      s.li.classList.toggle('is-on', open > 0.5);
      y += open * m.tall[j];
    });
  }

  const again = () => { measure(); draw(); };
  areas.classList.add('is-live');
  again();
  document.fonts.ready.then(again);
  let t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(again, 60); }).observe(city);
  story(areas, stage, stops.length, (to, at) => { p = at; if (to !== f) { f = to; if (p > 0 || to === 0) draw(); } }, stops.map((s) => s.li.querySelector('a')));
}

export function initSquare(square, still) {
  const roles = [...square.querySelectorAll('.square-role')], scan = initScan(square, roles, still);
  if (still) { scan?.to(roles.length - 1, 1); return; }
  const links = roles.map(() => null);
  links[roles.length - 1] = square.querySelector('.square-roles a');
  story(square, square.querySelector('.square__inner'), roles.length, (f, p) => scan?.to(f, span(0.93, 1, p)), links);
}
