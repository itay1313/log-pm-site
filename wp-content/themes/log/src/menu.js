/**
 * The menu's drawing: one line, one orange dot and one field of dots that answers the name you point at.
 *
 * The name stands on the thin line, as a title stands on an opener's. The line comes in from the window's edge and
 * stops at its dot, in the middle of what the field draws (LOG's own drawings, 30.12.2026):
 *   projects   the country, with LOG's real projects in orange; the dot is one of them
 *   about      the logo's O: four quarters of arcs, orange and white in turn
 * and in the same four quarters:
 *   control    lanes that pass through one gate
 *   knowledge  lines of text
 *   careers    a team in rows, the middle place open
 *   contact    rings the light goes out over
 * They are the control company's dots (src/control/), so the menu speaks the language of the pages behind it. The
 * drawing is hidden from screen readers and carries nothing the words don't say. It only runs while the menu is open.
 */
import { gsap } from 'gsap';
import { country } from './control/country.js';
import { toLocal } from './hero/geo.js';
import { color, alpha } from './tokens/tokens.js';
import { EASE, T } from './motion-values.js';
import { lineW } from './lines/weight.js';

let weight = 1; // the page's one line weight, read again with the canvas's size

const ROWS = 54; // the country, as on the control company's page
const TAU = Math.PI * 2;
const SPREAD = 0.4; // how much later than the first dot the last one sets out, as a share of the move

const { clamp, interpolate: lerp } = gsap.utils;
const unit = clamp(0, 1);
const smooth = (a, b, v) => { const t = unit((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = gsap.parseEase(EASE.travel);
const chance = (i) => { const v = Math.sin((i + 1) * 127.1) * 43758.5453; return v - Math.floor(v); }; // the same scatter on every visit

const land = country(ROWS);
const N = land.dots.length;

/* ------------------------------------------------------------------ the drawings */

/*
 * LOG drew it (30.12.2026): a ring of dots in four quarters, orange and white in turn as in the logo's O, each cut straight
 * along the two axes, and the orange dot in the middle of the cross the cuts leave. The line runs in through the cut, so it
 * touches nothing. Every drawing but the country is these four quarters, and only what fills them changes. Each takes
 * { cx, y, R } and returns where every dot stands: at(i, t) → [x, y, size, light, orange]. `round` says the dots walk to it
 * by angle and not row by row, `live` that it keeps moving.
 */
const RING = 0.214;  // the circle's half, as a share of the window's height. LOG's larger one is 0.268
const LAND = 0.71;   // the country's height, the same way
const GAP = 0.151;   // half of a cut, as a share of the circle's half
const LIGHT = [0.85, 1]; // how bright a white dot is, and an orange one
const grain = (R) => clamp(1.1, 2.6, R * 0.0115);
const works = (dx, dy) => +((dx > 0) === (dy < 0)); // the quarters that are orange: start side up, end side down

/** A drawing from its places round the middle, [dx, dy] each in shares of R. Dots with no place wait unseen on one that has. */
const quarters = ({ cx, y, R }, places, more = {}, light = (dx, dy) => LIGHT[works(dx, dy)]) => {
  const r = grain(R), n = Math.min(N, places.length);
  return { ...more, at: (i, t) => { const [dx, dy] = places[i % n]; return [cx + dx * R, y + dy * R, r, i < n ? light(dx, dy, t) : 0, works(dx, dy)]; } };
};

/** Arcs of one spacing, every one of them ending on the cuts. */
function arcs(radii) {
  const long = radii.map((q) => q * (TAU / 4 - 2 * Math.asin(GAP / q)));
  const all = long.reduce((a, b) => a + b, 0), out = [];
  let step = (4 * all) / N, count;
  do { count = long.map((l) => Math.round(l / step) + 1); step *= 1.005; } while (4 * count.reduce((a, b) => a + b, 0) > N);
  radii.forEach((q, l) => {
    const from = Math.asin(GAP / q), wide = TAU / 4 - 2 * from;
    for (let k = 0; k < 4; k++) for (let m = 0; m < count[l]; m++) { const a = (k * TAU) / 4 + from + (m / (count[l] - 1)) * wide; out.push([Math.cos(a) * q, Math.sin(a) * q]); }
  });
  return out;
}

/** Rows and columns inside the circle, the first of each on the cuts: across every `sx`, down every `sy`. */
function grid(sx, sy, keep = () => true) {
  const out = [];
  for (const up of [-1, 1]) for (let l = 0; GAP + l * sy <= 1; l++) for (const side of [-1, 1]) for (let k = 0; GAP + k * sx <= 1; k++) {
    const dx = GAP + k * sx, dy = GAP + l * sy;
    if (Math.hypot(dx, dy) <= 1 && keep(side * dx, up * dy, l)) out.push([side * dx, up * dy]);
  }
  return out;
}

const PLACES = {
  about: arcs([1, 0.918, 0.836, 0.754, 0.672]),
  contact: arcs([1, 0.89, 0.78, 0.67, 0.56, 0.45, 0.34]),
  careers: grid(0.0849, 0.0849),
  // Lines of text, closer along than down, each ragged at its end.
  knowledge: grid(0.0606, 0.1213, (dx, dy, l) => dx > 0 || Math.abs(dx) <= Math.sqrt(1 - dy * dy) * (0.55 + 0.45 * chance(l * 5 + (dy > 0 ? 3 : 1)))),
};

const drawings = {
  projects({ cx, y, left, right, h, top, foot }, lit) {
    // The dot is one of the projects, the one that lets the whole country stand between the top bar and the foot.
    const tall = Math.min((h * LAND) / ROWS, (foot - top) / ROWS);
    const size = (d) => Math.min(tall, (cx - left) / d.c, (right - cx) / (land.cols - d.c));
    const mid = (r) => { const row = land.dots.filter((d) => d.r === r); return row.reduce((a, d) => a + d.c, 0) / row.length; }; // well inside the land, not on its shore
    const cost = (d) => { const s = size(d); return Math.max(0, top - (y - d.r * s)) + Math.max(0, y + (ROWS - d.r) * s - foot) + (tall - s) * ROWS * 0.5 + Math.abs(d.c - mid(d.r)) * 0.5; };
    const own = (lit.size ? land.dots.filter((d) => lit.has(d)) : land.dots).reduce((a, b) => (cost(b) < cost(a) ? b : a));
    const s = size(own), r = Math.max(0.9, s * 0.2);
    return { at: (i) => { const d = land.dots[i]; return [cx + (d.c - own.c) * s, y + (d.r - own.r) * s, r, LIGHT[+lit.has(d)], +lit.has(d)]; } };
  },

  // Lanes of files that pass through the one gate: they go out at a cut and come up again past it.
  control(room) {
    const { cx, y, R } = room, r = grain(R), lanes = 8, sy = (1 - GAP) / lanes, seats = [];
    const wide = Array.from({ length: lanes }, (_, l) => Math.sqrt(1 - (GAP + l * sy) ** 2) - GAP), all = 4 * wide.reduce((a, b) => a + b, 0), step = all / (N * 0.8);
    for (const up of [-1, 1]) for (const side of [-1, 1]) wide.forEach((w, l) => { const n = Math.floor(w / step); for (let k = 0; k < n; k++) seats.push([side, up, l, w, n, k]); });
    return {
      live: true,
      at(i, t) {
        const [side, up, l, w, n, k] = seats[i % seats.length], pace = 0.012 + 0.014 * chance(l * 7 + (up > 0 ? 3 : 5));
        const u = ((k + 0.5) / n + (t * pace) / w) % 1; // from the start side to the end side
        const dx = side > 0 ? GAP + w * (1 - u) : -GAP - w * u, dy = up * (GAP + l * sy);
        return [cx + dx * R, y + dy * R, r, i < seats.length ? LIGHT[works(dx, dy)] * Math.min(smooth(0, 0.05, u), smooth(0, 0.05, 1 - u)) : 0, works(dx, dy)];
      },
    };
  },

  about: (room) => quarters(room, PLACES.about, { round: true }),
  knowledge: (room) => quarters(room, PLACES.knowledge),
  careers: (room) => quarters(room, PLACES.careers),
  // A call going out: the rings stand, and the light passes over them from the dot outwards.
  contact: (room) => quarters(room, PLACES.contact, { round: true, live: true }, (dx, dy, t) => lerp(0.3, 0.95, (0.5 + 0.5 * Math.cos((Math.hypot(dx, dy) * 1.5 - t * 0.28) * TAU)) ** 1.5)),
};

/* ------------------------------------------------------------------ the menu */

/** Sets the menu up once; returns { open(), close() }. */
export function initMenu(menu) {
  const sheet = menu.querySelector('.gantry__sheet');
  const canvas = menu.querySelector('.gantry__field');
  const stage = menu.querySelector('.gantry__stage');
  const rows = [...menu.querySelectorAll('.dest__row')];
  const ctx = canvas?.getContext('2d');
  if (!ctx || !rows.length) return null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // LOG's projects, each on the dot of the country it falls in.
  const lit = new Set();
  const west = land.box[0], north = land.box[1], cell = land.cell;
  for (const [lng, lat] of JSON.parse(canvas.dataset.points || '[]')) {
    const [x, y] = toLocal(lng, lat), c = (x - west) / cell, r = (y - north) / cell;
    let best = null, far = 1.5;
    for (const d of land.dots) { const k = Math.hypot(d.c - c, d.r - r); if (k < far) { far = k; best = d; } }
    if (best) lit.add(best);
  }

  const S = { move: 1, line: 0, land: 0 }; // the field's walk, the line laid, the dot landed
  const L = { x: 0, y: 0 }; // where the line ends, and its height
  let g = null, now = null, active = -1, clock = 0, running = false, dirty = true;
  const from = Array.from({ length: N }, () => [0, 0, 1, 0, 0]); // where every dot set out from
  const here = from.map((d) => [...d]);
  const seat = Array.from({ length: N }, (_, i) => i); // which place in the drawing each dot has
  const late = new Float32Array(N);

  function measure() {
    const at = sheet.getBoundingClientRect(), b = stage.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(at.width * dpr); canvas.height = Math.round(at.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    weight = lineW();
    let left = b.left - at.left, right = b.right - at.left;
    // On a narrow window the drawing stands beside the names, in what the longest of them leaves.
    const ends = rows.map((el) => el.querySelector('.dest__name > span').getBoundingClientRect().left - at.left);
    const narrow = getComputedStyle(sheet).getPropertyValue('--beside').trim() !== '1';
    if (narrow) right = Math.min(right, Math.min(...ends) - Math.max(14, at.width * 0.04));
    const wide = Math.max(60, right - left), top = menu.querySelector('.gantry__top').getBoundingClientRect().bottom - at.top, foot = at.height - 24;
    const lines = rows.map((el) => Math.round((el.getBoundingClientRect().bottom - at.top) * dpr) / dpr - weight / 2); // whole pixels of the screen, so the line is as crisp as the page's own
    g = {
      w: at.width, h: at.height, lines, dot: parseFloat(getComputedStyle(sheet).getPropertyValue('--dot-x')) / 2 || 11,
      room: {
        cx: (left + right) / 2, left, right, h: innerHeight, top, foot,
        R: Math.min(wide / 2, innerHeight * RING),
      },
    };
  }

  // A drawing stands on its name's line, whole: by the window's foot it closes in rather than be cut.
  const place = (i) => { const y = g.lines[i]; return { ...g.room, y, R: Math.min(g.room.R, y - 16, g.h - 16 - y) }; };
  const figure = (i) => (drawings[rows[i].dataset.draw] || drawings.about)(place(i), lit);

  /** Points at a name: the line goes over to it and the dots walk into its drawing. */
  function point(i, { first = false } = {}) {
    if (i === active && !first) return;
    active = i;
    rows.forEach((el, k) => el.classList.toggle('is-on', k === i));
    now = figure(i);
    here.forEach((d, k) => { from[k] = [...d]; });
    if (first) { // the field opens as the logo's O and leaves it for the drawing
      const o = drawings.about(place(i));
      from.forEach((d, k) => { d.splice(0, 5, ...o.at(k)); d[3] = 0; });
    }
    // Everyone takes the place nearest in order, by row or by angle, so the field walks over and doesn't fly about.
    const { cx } = g.room, my = g.lines[i];
    const key = now.round ? (x, y) => (Math.atan2(y - my, x - cx) + TAU) % TAU : (x, y) => Math.round(y / 6) * 1e4 - x;
    const spots = here.map((_, k) => now.at(k, clock)), order = [...seat.keys()];
    const a = [...order].sort((p, q) => key(from[p][0], from[p][1]) - key(from[q][0], from[q][1]));
    const z = [...order].sort((p, q) => key(spots[p][0], spots[p][1]) - key(spots[q][0], spots[q][1]));
    a.forEach((p, k) => { seat[p] = z[k]; late[p] = chance(p) * 0.5 + (k / N) * 0.5; });

    const to = { x: g.room.cx, y: g.lines[i] };
    gsap.killTweensOf([S, L]);
    if (still()) { Object.assign(S, { move: 1, line: 1, land: 1 }); Object.assign(L, to); draw(); return; }
    S.move = 0;
    gsap.to(S, { move: 1, duration: T.scene, ease: 'none' });
    if (first) {
      Object.assign(L, to); S.line = S.land = 0;
      gsap.to(S, { line: 1, duration: T.scene, ease: EASE.line, delay: 0.3 });
      gsap.to(S, { land: 1, duration: T.land, ease: EASE.land, delay: T.scene });
    } else {
      gsap.to(S, { line: 1, land: 1, duration: T.touch });
      gsap.to(L, { ...to, duration: T.land, ease: EASE.out });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, g.w, g.h);
    const walk = S.move < 1;
    for (let i = 0; i < N; i++) {
      const p = now.at(seat[i], clock), d = here[i];
      if (walk) { const k = ease(unit(S.move * (1 + SPREAD) - late[i] * SPREAD)), f = from[i]; for (let n = 0; n < 5; n++) d[n] = lerp(f[n], p[n], k); }
      else for (let n = 0; n < 5; n++) d[n] = p[n];
      if (d[3] < 0.01) continue;
      for (const [fill, a] of [[color.nightInk, d[3] * (1 - d[4])], [color.works, d[3] * d[4]]]) {
        if (a < 0.01) continue;
        ctx.globalAlpha = a; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // The line comes from the start side's edge, under the name, and ends at its dot.
    const end = lerp(g.w, L.x, S.line);
    if (S.line > 0) { ctx.strokeStyle = alpha(color.nightInk, 0.38); ctx.lineWidth = weight; ctx.beginPath(); ctx.moveTo(g.w, L.y); ctx.lineTo(end, L.y); ctx.stroke(); }
    if (S.land > 0) { ctx.fillStyle = color.works; ctx.beginPath(); ctx.arc(L.x, L.y, g.dot * S.land, 0, TAU); ctx.fill(); }
  }

  const tick = (_, ms) => {
    const live = now.live && !document.documentElement.classList.contains('films-off'); // the footer's pause button rests it too
    if (live) clock += Math.min(ms, 50) / 1000;
    const busy = S.move < 1 || gsap.isTweening(L) || gsap.isTweening(S);
    if (busy || live || dirty) draw();
    dirty = busy; // one more frame after the last move, so it comes to rest where it should
  };
  // Another window size: the same drawing, standing finished in its new measures.
  const again = () => {
    if (!running) return;
    measure();
    now = figure(active);
    gsap.killTweensOf([S, L]);
    Object.assign(S, { move: 1, line: 1, land: 1 });
    Object.assign(L, { x: g.room.cx, y: g.lines[active] });
    draw();
  };

  rows.forEach((el, i) => {
    el.addEventListener('pointerenter', () => running && point(i)); // a finger's too: the drawing answers before the page leaves
    el.addEventListener('focus', () => running && point(i));
  });
  let t = 0, size = '';
  new ResizeObserver(() => {
    const next = `${sheet.offsetWidth}x${sheet.offsetHeight}`;
    if (next === size) return;
    size = next; clearTimeout(t); t = setTimeout(again, 60);
  }).observe(sheet);

  const home = Math.max(0, rows.findIndex((el) => el.hasAttribute('aria-current')));
  return {
    open() {
      running = true;
      size = `${sheet.offsetWidth}x${sheet.offsetHeight}`;
      measure();
      point(home, { first: true });
      if (!still()) gsap.ticker.add(tick);
    },
    close() { running = false; gsap.ticker.remove(tick); gsap.killTweensOf([S, L]); },
  };
}
