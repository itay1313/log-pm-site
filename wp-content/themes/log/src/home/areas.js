/**
 * The home page's last two chapters, both led by the scroll (story.js).
 *
 * The practice areas: every area is another scale of one drawing, so the scroll takes the camera up. One plot is renewed;
 * a whole town stands inside one line; and round it more towns, under one strategy. The drawing is the planned
 * city of inc/planned-city.php, taken from its SVG and drawn on a canvas, where the camera can move over it. One level line goes
 * from the name of the area at hand to the corner of its plan, and the dot stands on that corner (LOG: one line and one dot,
 * a plan's boundary is a whole line). Without motion the SVG stands still beside the list.
 *
 * The control company: the camera goes on up to the whole country (control/scan.js).
 */
import { gsap, story, span, unit, lerp, crisp } from './story.js';
import { initScan } from '../control/scan.js';
import { alpha, color } from '../tokens/tokens.js';
import { lineW } from '../lines/weight.js';

const TOWN = [40, 30, 1000, 700]; // where the town lies in the drawing, in its own units
const REGION = [[-610, 170], [-80, -425], [740, -355], [1520, -54], [1660, 366], [1090, 814], [290, 884], [-440, 982], [-760, 625]]; // round several towns
const AROUND = [[-.95, .35, .7], [.75, -.8, .62], [.85, .75, .78], [-.5, -.95, .55]]; // the towns beside it: how far off, in towns, and how large
const WIDE = ['strategic', 'national-plans'];

const points = (d) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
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
    return { path, floors: el.matches('.pc-floors'), area: el.closest('.pc-plan')?.dataset.plan };
  });
  const stops = rows.map((li) => {
    const key = li.dataset.area, drawn = own(key).find((el) => el.matches('.pc-ground, .pc-bound'));
    const wide = WIDE.includes(key), ring = wide || !drawn ? (wide ? REGION : points(own('master-plans')[0].getAttribute('d'))) : points(drawn.getAttribute('d'));
    const box = boxOf(ring);
    return { li, key, ring, box, close: !!drawn?.matches('.pc-ground'), wide, corner: ring.reduce((a, p) => (p[0] > a[0] ? p : a)), name: li.querySelector('.domain__name'), more: li.querySelector('.domain__line') };
  });

  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const city = areas.querySelector('.areas__city'), list = areas.querySelector('.domains'), stage = areas.querySelector('.areas__stage');
  const line = areas.querySelector('.areas__line'), dot = areas.querySelector('.areas__dot');
  city.append(canvas);
  const ground = color.night, faint = alpha(color.nightInk, 0.2), quiet = alpha(color.nightInk, 0.5);

  /** The town from far off, once, as a picture: the towns beside it are only seen from up there. */
  let far = null;
  function picture(dpr) {
    const k = 0.34 * dpr, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = TOWN[2] * k; c.height = TOWN[3] * k;
    g.setTransform(k, 0, 0, k, -TOWN[0] * k, -TOWN[1] * k);
    g.lineWidth = 0.8 / k; g.strokeStyle = alpha(color.nightInk, 0.42); g.fillStyle = ground;
    for (const t of things) if (!t.floors) { g.fill(t.path); g.stroke(t.path); }
    return c;
  }

  let m = null, f = 0, p = 0;
  function measure() {
    const dpr = Math.min(2, devicePixelRatio || 1), at = city.getBoundingClientRect(), st = stage.getBoundingClientRect(), ls = list.getBoundingClientRect();
    const narrow = innerWidth <= 900;
    if (canvas.width !== Math.round(at.width * dpr) || canvas.height !== Math.round(at.height * dpr)) { canvas.width = Math.round(at.width * dpr); canvas.height = Math.round(at.height * dpr); }
    far ??= picture(dpr);
    const W = at.width, H = at.height;
    let y = 0;
    const row = Math.max(...stops.map((s) => s.name.offsetHeight)) + (narrow ? 12 : 24);
    const tall = stops.map((s) => s.more.offsetHeight + 8);
    stops.forEach((s, i) => {
      s.y = i * row; // when it is the one at hand, the rows over it are closed
      const words = document.createRange(); words.selectNodeContents(s.name);
      const w = words.getBoundingClientRect();
      s.edge = w.left - st.left - 20; // where the line starts
      s.level = ls.top - st.top + s.y + s.name.offsetHeight / 2;
      const [x0, y0, x1, y1] = s.box, room = narrow ? [W * (s.close ? 0.78 : 0.92), H * (s.close ? 0.5 : 0.86)] : [W * (s.close ? 0.66 : 0.88), H * (s.close ? 0.5 : 0.74)];
      s.scale = Math.min(room[0] / (x1 - x0), room[1] / (y1 - y0));
      // On a wide window the plan's corner stands level with its name; on a phone the plan stands in the middle, over the words.
      s.at = narrow ? [W / 2 + (s.corner[0] - (x0 + x1) / 2) * s.scale, H * (s.close ? 0.6 : 0.5) + (s.corner[1] - (y0 + y1) / 2) * s.scale] : [W * (s.close ? 0.84 : 0.95), s.level - (at.top - st.top)];
    });
    list.style.height = `${row * stops.length + Math.max(...tall)}px`;
    m = { dpr, W, H, narrow, row, tall, left: at.left - st.left, top: at.top - st.top, weight: lineW() };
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

  function draw() {
    const n = stops.length, i = Math.min(n - 1, Math.floor(f)), a = stops[i], b = stops[Math.min(n - 1, i + 1)], e = f - i;
    const near = (j) => unit(1 - Math.abs(f - j)); // how much stop j is at hand
    // The camera: its height in log space, and everything that slides goes with the height, so the climb is one straight pull.
    const k = Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), e));
    const w = a.scale === b.scale ? e : unit((1 / k - 1 / a.scale) / (1 / b.scale - 1 / a.scale));
    const X = lerp(a.corner[0], b.corner[0], w), Y = lerp(a.corner[1], b.corner[1], w);
    const px = lerp(a.at[0], b.at[0], w), py = lerp(a.at[1], b.at[1], w);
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
      ctx.globalAlpha = 0.7 * wide;
      for (const [dx, dy, q] of AROUND) ctx.drawImage(far, x + tw / 2 + dx * tw - (tw * q) / 2, y + th / 2 + dy * th - (th * q) / 2, tw * q, th * q);
      ctx.globalAlpha = 1;
    }
    const lit = Object.fromEntries(stops.filter((s) => s.close).map((s) => [s.key, span(0.35, 0.95, near(stops.indexOf(s)))]));
    const body = Object.fromEntries(Object.entries(lit).map(([key, v]) => [key, v ? [alpha(color.works, v), alpha(color.works, 0.09 * v), alpha(color.works, 0.5 * v)] : null]));
    ctx.lineWidth = (m.weight * lerp(0.62, 1, span(0.3, 1.1, k))) / k; // from far off the houses are finer, or the town closes up into a stain
    for (const s of stops) if (s.close && lit[s.key]) boundary(s, lit[s.key], k);
    ctx.lineWidth = (m.weight * lerp(0.62, 1, span(0.3, 1.1, k))) / k;
    ctx.strokeStyle = quiet;
    for (const t of things) {
      const own = t.area && body[t.area];
      if (t.floors) { if (own) { ctx.strokeStyle = own[2]; ctx.stroke(t.path); ctx.strokeStyle = quiet; } continue; }
      ctx.fillStyle = ground; ctx.fill(t.path);
      if (own) { ctx.fillStyle = own[1]; ctx.fill(t.path); }
      ctx.stroke(t.path);
      if (own) { ctx.strokeStyle = own[0]; ctx.stroke(t.path); ctx.strokeStyle = quiet; }
    }
    stops.forEach((s, j) => { const t = span(0.3, 0.96, near(j)); if (!s.close && t) boundary(s, t, k); });

    // The names: the one at hand opens, and the ones under it make room.
    let y = 0;
    stops.forEach((s, j) => {
      const open = near(j);
      s.li.style.transform = `translateY(${(j * m.row + y).toFixed(1)}px)`;
      s.more.style.opacity = span(0.6, 1, open).toFixed(3);
      s.li.classList.toggle('is-on', open > 0.5);
      y += open * m.tall[j];
    });
    // The line slides from one name to the next and is never let go of: at its one end the word, at the other the plan's corner.
    if (!m.narrow) {
      const ly = crisp(py + m.top), lx = crisp(px + m.left), rx = crisp(lerp(a.edge, b.edge, e));
      line.style.transform = `translate(${lx}px, ${ly}px) scaleX(${rx - lx})`;
      dot.style.transform = `translate(${lx}px, ${ly}px)`;
    }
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
  // The footer has the page's next line and dot, so this one is gone by the time they come up.
  gsap.to(square.querySelector('.square-line'), { opacity: 0, ease: 'none', scrollTrigger: { trigger: square, start: 'bottom bottom', end: 'bottom 82%', scrub: true } });
  story(square, square.querySelector('.square__inner'), roles.length, (f, p) => scan?.to(f, span(0.93, 1, p)), links);
}
