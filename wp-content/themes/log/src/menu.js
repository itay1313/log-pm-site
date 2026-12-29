/**
 * The menu's drawing: one line, one orange dot and one field of dots that answers the name you point at.
 *
 * The name stands on the thin line, as a title stands on an opener's. The line comes in from the window's edge, takes on
 * a small orange gradient at its end and stops at its dot, the middle of one small circle in which the field draws:
 *   projects   the country in a thin circle, with LOG's real projects lit; the dot is one of them
 *   control    lanes that cross one gate: dim before it, bright after it; the dot stands on the crossing
 *   about      the four arcs of the logo's O round one table; the dot is its middle
 *   knowledge  lines of text; the dot closes a sentence
 *   careers    a team in rows with one place open; the dot takes it
 *   contact    circles going out from the dot
 * They are the control company's dots (src/control/), so the menu speaks the language of the pages behind it. The
 * drawing is hidden from screen readers and carries nothing the words don't say. It only runs while the menu is open.
 */
import { gsap } from 'gsap';
import { country } from './control/country.js';
import { toLocal } from './hero/geo.js';
import { color, alpha, mix } from './tokens/tokens.js';
import { EASE, T } from './motion-values.js';
import { lineW } from './lines/weight.js';

let weight = 1; // the page's one line weight, read again with the canvas's size

const ROWS = 54; // the country, as on the control company's page
const CUT = 0.36; // radians between two arcs, the cuts of the logo's O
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
 * Every drawing keeps to one small circle, the same for all six (LOG, 27.12.2026), and the dot is its middle. So the line
 * is as long under every name, and only its height changes. Each takes { cx, y, R } and returns where every dot stands:
 * at(i, t) → [x, y, size, light, orange]. `round` says the dots walk to it by angle and not row by row, `live` that it
 * keeps moving, `under` draws the lines it stands on.
 */
const half = (R, dy) => Math.sqrt(Math.max(0, R * R - dy * dy)); // half the circle's width at that height
const grain = (R) => clamp(1, 2.4, R * 0.0135);

const drawings = {
  projects({ cx, y, R }, lit) {
    // The dot is the project nearest to the country's middle, and the country is laid round it.
    const mid = { r: ROWS / 2, c: land.cols / 2 };
    const own = (lit.size ? land.dots.filter((d) => lit.has(d)) : land.dots).reduce((a, b) => (Math.hypot(b.r - mid.r, b.c - mid.c) < Math.hypot(a.r - mid.r, a.c - mid.c) ? b : a));
    const s = (R * 0.92) / Math.max(...land.dots.map((d) => Math.hypot(d.r - own.r, d.c - own.c))), r = Math.max(0.9, s * 0.28); // all of it inside the circle
    return {
      at: (i) => { const d = land.dots[i], on = lit.has(d); return [cx + (d.c - own.c) * s, y + (d.r - own.r) * s, on ? r * 1.25 : r, on ? 1 : 0.55, +on]; },
      under(ctx, a) { ctx.strokeStyle = alpha(color.nightInk, 0.38 * a); ctx.lineWidth = weight; ctx.beginPath(); ctx.arc(cx, y, R, 0, TAU); ctx.stroke(); },
    };
  },

  control({ cx, y, R }) {
    const lanes = 11, gap = (R * 2) / lanes, r = grain(R);
    const wide = Array.from({ length: lanes }, (_, l) => 2 * half(R, (l - (lanes - 1) / 2) * gap)), all = wide.reduce((a, b) => a + b, 0);
    const seats = [];
    wide.forEach((w, l) => { // a lane has as many dots as its length asks for
      const n = Math.min(N - seats.length, Math.round((N * 0.62 * w) / all));
      for (let k = 0; k < n; k++) seats.push([l, k / n]);
    });
    return {
      live: true,
      at(i, t) {
        const [l, k] = seats[i % seats.length], w = wide[l], ly = y + (l - (lanes - 1) / 2) * gap;
        const u = (k + chance(l * 3 + 1) + t * (0.02 + 0.02 * chance(l * 7 + 3))) % 1, x = cx + w / 2 - u * w;
        if (i >= seats.length) return [x, ly, r, 0, 0];
        const past = smooth(cx + gap * 0.3, cx - gap * 0.3, x), own = l === (lanes - 1) / 2; // the line itself is this lane up to the gate
        return [x, ly, r, Math.min(smooth(0, 0.08, u), smooth(0, 0.08, 1 - u)) * lerp(own ? 0 : 0.32, 0.95, past), 0];
      },
      under(ctx, a) {
        ctx.strokeStyle = alpha(color.nightInk, 0.38 * a); ctx.lineWidth = weight;
        ctx.beginPath(); ctx.moveTo(Math.round(cx) + 0.5, y - R); ctx.lineTo(Math.round(cx) + 0.5, y + R); ctx.stroke();
      },
    };
  },

  about({ cx, y, R }) {
    const rings = 5, d = (R * 0.5) / rings, arc = TAU / 4 - CUT;
    const radii = Array.from({ length: rings }, (_, q) => R - q * d), all = radii.reduce((a, b) => a + b, 0), seats = [];
    for (let k = 0; k < 4; k++) {
      const mine = Math.floor(((k + 1) * N) / 4) - Math.floor((k * N) / 4);
      let done = 0, sum = 0;
      for (const rad of radii) {
        sum += rad;
        const count = Math.round((mine * sum) / all) - done;
        done += count;
        for (let m = 0; m < count; m++) {
          const a = (k * TAU) / 4 + CUT / 2 + (m / Math.max(1, count - 1)) * arc;
          seats.push([cx + Math.cos(a) * rad, y + Math.sin(a) * rad]);
        }
      }
    }
    const r = grain(R);
    return { round: true, at: (i) => [...seats[i], r, 0.85, 0] };
  },

  knowledge({ cx, y, R }) {
    // Lines of text set in a circle, every one ragged at its end. The middle one stops at the dot, and the line is its words.
    const rows = 13, gap = (R * 2) / rows, seats = [];
    const lines = Array.from({ length: rows }, (_, l) => { const dy = (l - (rows - 1) / 2) * gap, w = half(R, dy); return { dy, w, long: l === (rows - 1) / 2 ? 0 : w * (1.62 + 0.38 * chance(l + 40)) }; });
    const s = lines.reduce((a, b) => a + b.long, 0) / N;
    for (const { dy, w, long } of lines) for (let k = 0; (k + 0.5) * s < long && seats.length < N; k++) seats.push([cx + w - (k + 0.5) * s, y + dy]);
    const r = grain(R);
    return { at: (i) => [...seats[i % seats.length], r, i < seats.length ? 0.85 : 0, 0] };
  },

  careers({ cx, y, R }) {
    // A team in rows with the middle place open; the places before it in its row are the way in, and the line runs there.
    const s = R * Math.sqrt(Math.PI / N) * 1.02, reach = Math.ceil(R / s), seats = [];
    for (let q = -reach; q <= reach; q++) for (let k = -reach; k <= reach; k++) if (Math.hypot(k, q) * s <= R && !(q === 0 && k >= 0)) seats.push([cx + k * s, y + q * s]);
    const r = grain(R);
    return { at: (i) => [...seats[i % seats.length], r, i < seats.length ? 0.85 : 0, 0] };
  },

  contact({ cx, y, R }) {
    const rings = 7, from = R * 0.2, count = Array.from({ length: rings }, (_, q) => q + 3), all = count.reduce((a, b) => a + b, 0), seats = [];
    let sum = 0;
    count.forEach((c, q) => {
      const first = seats.length;
      sum += c;
      const n = Math.round((N * sum) / all) - first;
      for (let m = 0; m < n; m++) seats.push([q, (m / n) * TAU + q * 0.4]);
    });
    const r = grain(R);
    return {
      round: true, live: true,
      at(i, t) {
        const [q, a] = seats[i], u = (q / rings + t * 0.035) % 1, rad = lerp(from, R, u);
        const x = Math.cos(a) * rad, up = Math.sin(a) * rad;
        const clear = x > 0 ? smooth(r * 2, r * 5, Math.abs(up)) : 1; // nothing stands on the line
        return [cx + x, y + up, r, 0.95 * smooth(0, 0.12, u) * (1 - smooth(0.45, 1, u)) * clear, 0];
      },
    };
  },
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
      w: at.width, h: at.height, lines, dot: 5,
      // One circle for all: it has to fit under the first name as well as over the foot.
      room: { cx: (left + right) / 2, R: Math.min(wide / 2, b.height * 0.36, foot - lines[lines.length - 1], lines[0] - top) },
      fade: clamp(96, 288, at.width * 0.18), // --line-fade
    };
  }

  const figure = (i) => (drawings[rows[i].dataset.draw] || drawings.about)({ ...g.room, y: g.lines[i] }, lit);

  /** Points at a name: the line goes over to it and the dots walk into its drawing. */
  function point(i, { first = false } = {}) {
    if (i === active && !first) return;
    active = i;
    rows.forEach((el, k) => el.classList.toggle('is-on', k === i));
    now = figure(i);
    here.forEach((d, k) => { from[k] = [...d]; });
    if (first) { // the field opens as the logo's O and leaves it for the drawing
      const o = drawings.about({ ...g.room, y: g.lines[i] });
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
    if (now.under) now.under(ctx, smooth(0.45, 1, S.move));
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
    // The line comes from the start side's edge, under the name, turns orange on its way and ends at its dot.
    const end = lerp(g.w, L.x, S.line);
    if (S.line > 0) {
      const ink = ctx.createLinearGradient(L.x, 0, L.x + g.fade, 0), grey = color.nightInk; // a small gradient at the line's end
      for (const [at, k] of [[0, 1], [0.3, 0.62], [0.62, 0.2], [1, 0]]) ink.addColorStop(at, alpha(mix(grey, color.works, k), lerp(0.38, 1, k)));
      ctx.strokeStyle = ink; ctx.lineWidth = weight; ctx.beginPath(); ctx.moveTo(g.w, L.y); ctx.lineTo(end, L.y); ctx.stroke();
    }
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
