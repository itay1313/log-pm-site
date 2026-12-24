/**
 * The menu's drawing: one line, one orange dot and one field of dots that answers the name you point at.
 *
 * The name stands on the thin line, as a title stands on an opener's. The line comes in from the window's edge, turns
 * orange where the words end and stops at its dot, and the dot has a place in what the field is drawing:
 *   projects   the country, with LOG's real projects lit; the dot is one of them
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
import { color, alpha } from './tokens/tokens.js';
import { EASE, T } from './motion-values.js';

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
 * Each takes the room it has, { cx, cy, w, h, y } (y is the line's height, that of its name; top and foot are the sheet's own limits), and returns where every dot
 * stands: at(i, t) → [x, y, size, light, orange]. `dot` is where the line ends, `round` says the dots walk to it by angle
 * and not row by row, `live` that it keeps moving, `under` draws the lines it stands on.
 */
const drawings = {
  projects({ cx, cy, w, h, y }, lit) {
    const s = Math.min(h / ROWS, w / land.cols);
    const x0 = cx - (land.cols * s) / 2;
    let y0 = cy - (ROWS * s) / 2;
    // The project whose row is nearest to the line; the country moves by the last few pixels.
    const near = (list) => list.reduce((a, b) => (Math.abs(y0 + b.r * s - y) - (b.c - a.c) * 0.01 < Math.abs(y0 + a.r * s - y) ? b : a));
    const own = near(lit.size ? land.dots.filter((d) => lit.has(d)) : land.dots);
    y0 += clamp(-3 * s, 3 * s, y - (y0 + own.r * s));
    const r = Math.max(1, s * 0.28);
    return {
      dot: [x0 + own.c * s, y0 + own.r * s],
      at: (i) => { const d = land.dots[i], on = lit.has(d); return [x0 + d.c * s, y0 + d.r * s, on ? r * 1.2 : r, on ? 1 : 0.42, +on]; },
    };
  },

  control({ cx, w, h, y, top }) {
    const lanes = 11, wide = Math.min(w, h * 0.8), gap = Math.min(h / 14, wide / 8), x1 = cx + wide / 2;
    const first = Math.max(-5, Math.ceil((top - y) / gap + 0.6)); // the lanes stay clear of the bar over them
    const gate = cx + wide * 0.08, r = clamp(1.2, 3.4, gap * 0.075);
    const every = Math.ceil(r * 3.4 / ((wide * lanes) / N)); // in a small window the lanes keep every second dot or third, or they close into lines
    const laneY = (l) => y + (first + l) * gap;
    return {
      dot: [gate, y], live: true,
      at(i, t) {
        const l = i % lanes, k = Math.floor(i / lanes), per = Math.ceil((N - l) / lanes / every);
        const u = (k / every / per + chance(l * 3 + 1) + t * (0.012 + 0.012 * chance(l * 7 + 3))) % 1;
        const x = x1 - u * wide, past = smooth(gate + gap * 0.2, gate - gap * 0.2, x);
        if (k % every) return [x, laneY(l), r, 0, 0];
        const own = first + l === 0; // the line itself is this lane up to the gate
        return [x, laneY(l), r, Math.min(smooth(0, 0.06, u), smooth(0, 0.06, 1 - u)) * lerp(own ? 0 : 0.3, 0.95, past), 0];
      },
      under(ctx, a) {
        ctx.strokeStyle = alpha(color.nightInk, 0.38 * a); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(Math.round(gate) + 0.5, laneY(0) - gap * 0.6); ctx.lineTo(Math.round(gate) + 0.5, laneY(lanes - 1) + gap * 0.6); ctx.stroke();
      },
    };
  },

  about({ cx, cy, w, h, y }) {
    const R = Math.min(w / 2, h * 0.36), rings = 5, d = (R * 0.44) / rings, arc = TAU / 4 - CUT;
    const my = Math.abs(y - cy) < h / 6 ? y : cy;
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
          seats.push([cx + Math.cos(a) * rad, my + Math.sin(a) * rad]);
        }
      }
    }
    const r = Math.max(1, d * 0.25);
    return { dot: [cx, my], round: true, at: (i) => [...seats[i], r, 0.85, 0] };
  },

  knowledge({ cx, cy, w, h, y }) {
    const wide = Math.min(w, h * 0.62), cols = 26, s = wide / cols, gap = s * 1.9, x1 = cx + wide / 2, r = Math.max(1, s * 0.26);
    const lines = Math.ceil(N / (cols * 0.76)), top = -Math.min(lines - 3, Math.max(2, Math.round((y - (cy - (lines * gap) / 2)) / gap)));
    const seats = [];
    let end = 0;
    for (let l = top; seats.length < N && l < top + lines * 2; l++) {
      const len = l === 0 ? 9 : (l - top) % 5 === 4 ? Math.round(cols * 0.4) : Math.round(cols * (0.78 + 0.22 * chance(l + 40)));
      for (let k = 0; k < len && seats.length < N; k++) seats.push([x1 - (k + 0.5) * s, y + l * gap, l === 0 ? 0 : 0.85]);
      if (l === 0) end = x1 - (len + 0.5) * s;
    }
    return { dot: [end, y], at: (i) => { const p = seats[i] || seats[seats.length - 1]; return [p[0], p[1], r, seats[i] ? p[2] : 0, 0]; } };
  },

  careers({ cx, cy, w, h, y }) {
    const side = 19, wide = Math.min(w, h * 0.66), s = wide / side, r = Math.max(1, s * 0.2);
    const row = clamp(3, side - 4, Math.round((y - (cy - wide / 2)) / s - 0.5)), seat = 8; // the open place, counted from the start side
    const x1 = cx + wide / 2, y0 = y - (row + 0.5) * s;
    // The places before it in its row are the way in, and the line runs there.
    const seats = [];
    for (let q = 0; q < side; q++) for (let k = 0; k < side; k++) if (q !== row || k > seat) seats.push([x1 - (k + 0.5) * s, y0 + (q + 0.5) * s]);
    return { dot: [x1 - (seat + 0.5) * s, y], at: (i) => { const p = seats[i % seats.length]; return [...p, r, i < seats.length ? 0.85 : 0, 0]; } };
  },

  contact({ cx, w, h, y, foot }) {
    const R = Math.min(w / 2, h * 0.36, foot - y), rings = 7;
    const from = R * 0.2, count = Array.from({ length: rings }, (_, q) => q + 3), all = count.reduce((a, b) => a + b, 0), seats = [];
    let sum = 0;
    count.forEach((c, q) => {
      const first = seats.length;
      sum += c;
      const n = Math.round((N * sum) / all) - first;
      for (let m = 0; m < n; m++) seats.push([q, (m / n) * TAU + q * 0.4]);
    });
    const r = clamp(1, 3, R * 0.0125);
    return {
      dot: [cx, y], round: true, live: true,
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
  const L = { x: 0, y: 0, turn: 0 }; // where the line ends, its height, and where it turns orange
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
    let left = b.left - at.left, right = b.right - at.left;
    // On a narrow window the drawing stands beside the names, in what the longest of them leaves.
    const ends = rows.map((el) => el.querySelector('.dest__name > span').getBoundingClientRect().left - at.left);
    const narrow = getComputedStyle(sheet).getPropertyValue('--beside').trim() !== '1';
    if (narrow) right = Math.min(right, Math.min(...ends) - Math.max(14, at.width * 0.04));
    g = {
      w: at.width, h: at.height, narrow, ends,
      room: { cx: (left + right) / 2, cy: (b.top + b.bottom) / 2 - at.top, w: Math.max(60, right - left), h: b.height, top: menu.querySelector('.gantry__top').getBoundingClientRect().bottom - at.top, foot: at.height - 12 },
      lines: rows.map((el) => Math.round(el.getBoundingClientRect().bottom - at.top) - 0.75),
      turn: rows.map((_, i) => (narrow ? ends[i] - 6 : right + 24)),
      dot: 5,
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
      const o = drawings.about({ ...g.room, y: g.room.cy });
      from.forEach((d, k) => { d.splice(0, 5, ...o.at(k)); d[3] = 0; });
    }
    // Everyone takes the place nearest in order, by row or by angle, so the field walks over and doesn't fly about.
    const { cx } = g.room, my = now.dot[1];
    const key = now.round ? (x, y) => (Math.atan2(y - my, x - cx) + TAU) % TAU : (x, y) => Math.round(y / 6) * 1e4 - x;
    const spots = here.map((_, k) => now.at(k, clock)), order = [...seat.keys()];
    const a = [...order].sort((p, q) => key(from[p][0], from[p][1]) - key(from[q][0], from[q][1]));
    const z = [...order].sort((p, q) => key(spots[p][0], spots[p][1]) - key(spots[q][0], spots[q][1]));
    a.forEach((p, k) => { seat[p] = z[k]; late[p] = chance(p) * 0.5 + (k / N) * 0.5; });

    const to = { x: now.dot[0], y: now.dot[1], turn: g.turn[i] };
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
    // The line comes from the start side's edge, under the name, and ends at its dot.
    const end = lerp(g.w, L.x, S.line);
    if (S.line > 0) {
      const blend = g.narrow ? 12 : 40, ink = ctx.createLinearGradient(L.turn - blend, 0, L.turn + blend, 0);
      ink.addColorStop(0, color.works); ink.addColorStop(1, alpha(color.nightInk, 0.38));
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(g.w, L.y); ctx.lineTo(end, L.y); ctx.stroke();
    }
    if (S.land > 0) { ctx.fillStyle = color.works; ctx.beginPath(); ctx.arc(L.x, L.y, g.dot * S.land, 0, TAU); ctx.fill(); }
  }

  const tick = (_, ms) => {
    if (now.live) clock += Math.min(ms, 50) / 1000;
    const busy = S.move < 1 || gsap.isTweening(L) || gsap.isTweening(S);
    if (busy || now.live || dirty) draw();
    dirty = busy; // one more frame after the last move, so it comes to rest where it should
  };
  // Another window size: the same drawing, standing finished in its new measures.
  const again = () => {
    if (!running) return;
    measure();
    now = figure(active);
    gsap.killTweensOf([S, L]);
    Object.assign(S, { move: 1, line: 1, land: 1 });
    Object.assign(L, { x: now.dot[0], y: now.dot[1], turn: g.turn[active] });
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
