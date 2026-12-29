/**
 * The control company's page tells its work in one drawing: some three hundred and seventy dots that stay with the reader.
 * They stand as the country, turn into projects on their way through the stages, and end as the bodies round one table.
 * One orange dot goes through all of it. It is LOG: it scans the country, closes the gap where a project is stuck and
 * takes its place in the middle of the table.
 *
 * The drawing is a diagram, not data: no dot is a real project and nothing here is a number. Words and order are in the
 * page (page-control.php); without this script they stand alone (styles/control.css).
 *
 * The scroll leads and nothing is pinned by script: the stage and the roles are position: sticky. Reduced motion gets
 * the same drawings, each one standing finished.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { country, lamp } from './country.js';
import { color, alpha } from '../tokens/tokens.js';
import { EASE, SCRUB, T } from '../motion-values.js';
import { lineW } from '../lines/weight.js';

gsap.registerPlugin(ScrollTrigger);

const ROWS = 54; // rows of dots from the Galilee to Eilat
const LANES = 11; // the stuck lane is one of them
const STUCK = 5; // its place, from the top
const GAP = 0.58; // where on its way the stuck lane is broken, from the start side
const RINGS = 4; // rows of dots in each arc
const CUT = 0.36; // radians between two arcs, the cuts of the logo's O
const TAU = Math.PI * 2;

const { clamp, interpolate: lerp } = gsap.utils;
const unit = clamp(0, 1);
const ease = gsap.parseEase(EASE.travel);
const smooth = (a, b, v) => { const t = unit((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** One dot's share of a move that starts at its own moment: `at` 0 goes first, 1 last. */
const share = (p, at, spread = 0.45) => ease(unit((p * (1 + spread)) - at * spread));
/** The same scatter on every visit. */
const chance = (i) => { const v = Math.sin((i + 1) * 127.1) * 43758.5453; return v - Math.floor(v); };

export function initControl(root) {
  const canvas = root.querySelector('.control-stage__canvas');
  const ctx = canvas?.getContext('2d');
  let weight = 1; // the page's one weight, read again with the size
  if (!ctx) return;
  const stage = root.querySelector('.control-stage');
  const box = root.querySelector('.control-stage__box');
  const panel = root.querySelector('.control-roles__panel');
  const opener = root.querySelector('.opener');
  const line = root.querySelector('.opener__h');
  const what = root.querySelector('.control-what');
  const roles = root.querySelector('.control-roles');
  const items = [...root.querySelectorAll('.control-role')];
  const bodies = [...root.querySelectorAll('.control-bodies li')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // What the scroll writes and the drawing reads. Every value runs from 0 to 1.
  const S = { intro: still ? 1 : 0, scan: 0, state: 0, lanes: 0, join: 0, run: 0, ring: 0, table: 0 };

  /* ------------------------------------------------------------------ the dots */

  const { dots, cols } = country(ROWS);
  const N = dots.length;
  const perLane = Math.round(N / LANES);
  // The projects that are stuck stand all over the country, never two side by side.
  const stuck = new Set();
  for (const i of [...dots.keys()].sort((a, b) => chance(a) - chance(b))) {
    if (stuck.size === perLane) break;
    if ([...stuck].every((j) => Math.hypot(dots[i].c - dots[j].c, dots[i].r - dots[j].r) > 2.3)) stuck.add(i);
  }
  // Each lane takes a band of the country, north on top, so the dots move over rather than fly about.
  const open = [...dots.keys()].filter((i) => !stuck.has(i));
  const lanes = Array.from({ length: LANES }, (_, l) => {
    if (l === STUCK) return [...stuck];
    const k = l > STUCK ? l - 1 : l;
    return open.slice(Math.round((k * open.length) / (LANES - 1)), Math.round(((k + 1) * open.length) / (LANES - 1)));
  });
  lanes.forEach((lane, l) => lane.sort((a, b) => dots[a].c - dots[b].c).forEach((i, k) => Object.assign(dots[i], {
    lane: l, slot: k, of: lane.length, stuck: l === STUCK,
    late: unit(dots[i].r / ROWS), // north first
  })));
  // The one LOG goes to: a stuck project near the middle of the country.
  const found = dots[[...stuck].sort((i, j) => Math.abs(dots[i].r - ROWS * 0.42) - Math.abs(dots[j].r - ROWS * 0.42))[0]];
  const pace = lanes.map((_, l) => 0.012 + 0.012 * chance(l * 7 + 3)); // of a lane's length a second
  const phase = lanes.map((_, l) => chance(l * 3 + 1));
  phase[STUCK] = 0;

  /* ------------------------------------------------------------------ the measures of this window */

  let g = null;
  function measure() {
    const st = stage.getBoundingClientRect();
    const bx = box.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(st.width * dpr);
    canvas.height = Math.round(st.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    weight = lineW();
    const b = { x: bx.left - st.left, y: bx.top - st.top, w: bx.width, h: bx.height };
    b.cx = b.x + b.w / 2; b.cy = b.y + b.h / 2;
    const s = Math.min(b.h / ROWS, b.w / cols);
    const land = { s, x: b.cx - (cols * s) / 2, y: b.cy - (ROWS * s) / 2 };
    // The opener's own line is where the scan rests until the page moves; where the title stands under the drawing the
    // scan waits a third of the way down the country.
    const own = line.getBoundingClientRect().top - opener.getBoundingClientRect().top;
    const beside = getComputedStyle(root).getPropertyValue('--beside').trim() === '1';
    g = {
      w: st.width, h: st.height, b, land, beside,
      r: clamp(1, 5, s * 0.28), lr: clamp(1.7, 5, s * 0.28), dot: Math.max(5, s * 0.38),
      rest: beside ? own + weight / 2 : land.y + ROWS * s * 0.36,
      end: b.x + b.w - 5,
      gapX: b.x + b.w * (1 - GAP), laneGap: b.h / LANES, lane0: b.y + b.h / LANES / 2, axis: b.x + b.w, joins: [],
    };
    if (beside) { // the crossing of the opener: the dot stands on it
      const v = root.querySelector('.opener__v').getBoundingClientRect();
      g.end = g.axis = v.left - st.left + v.width / 2;
      // The hairs between the roles run on into the lanes, one line each (itay, 29.12.2026). The roles stand at one distance
      // from each other (control.css); the lanes share it out, and the broken one goes on from the role that frees it.
      const from = panel.getBoundingClientRect().top; // the panel hangs where the stage does
      const at = items.map((el) => Math.round((el.getBoundingClientRect().top - from) * dpr) / dpr + weight / 2);
      const apart = at[1] - at[0], room = Math.min(at[1] - b.y, b.y + b.h - at[1]) / STUCK;
      if (apart > 0) {
        const share = Math.max(Math.round(apart / g.laneGap), Math.ceil(apart / (room + 2)));
        g.laneGap = apart / share; g.lane0 = at[1] - STUCK * g.laneGap;
        g.joins = at.map((y) => Math.round((y - g.lane0) / g.laneGap));
      }
    }
    seat();
  }

  /**
   * The bodies round the table. Each name stands at the box's own edge beside its arc, and the circle takes the largest
   * size that leaves every name clear of it.
   */
  function seat() {
    const { b } = g;
    const n = Math.max(1, bodies.length);
    // One size for all of them, the largest: a short name stands as far from the table as a long one.
    bodies.forEach((el) => { el.style.cssText = ''; });
    const lw = Math.max(0, ...bodies.map((el) => el.offsetWidth)), lh = Math.max(0, ...bodies.map((el) => el.offsetHeight));
    const mid = (k) => ((k + 0.5) * TAU) / n; // from the top, clockwise: the first body sits on the start side
    const air = 12;
    let R = Math.min(b.w / 2 - 2, b.h / 2 - 2, Math.max(236, b.h * 0.38));
    const place = (k) => {
      const w = lw, h = lh, sin = Math.sin(mid(k)), cos = Math.cos(mid(k));
      if (Math.abs(sin) < 0.2) return { x: 0, y: cos > 0 ? -R - air - h / 2 : R + air + h / 2, ok: R + air + h <= b.h / 2 };
      const inner = b.w / 2 - w;
      const x = Math.sign(sin) * (b.w / 2 - w / 2);
      if (inner >= R + air) return { x, y: clamp(-b.h / 2 + h / 2, b.h / 2 - h / 2, -cos * R), ok: true };
      const clear = Math.sqrt(Math.max(0, (R + air) ** 2 - Math.max(0, inner) ** 2));
      return { x, y: (cos > 0 ? -1 : 1) * (clear + h / 2), ok: Math.abs(cos) > 0.2 && clear + h <= b.h / 2 };
    };
    const most = R;
    while (R > 0 && !bodies.every((_, k) => place(k).ok)) R -= 4;
    // Too small a window for names and a circle that can be read: the circle stays, and the role's own words name them.
    const bare = R < 84;
    if (bare) R = most;
    root.classList.toggle('is-bare', bare);
    bodies.forEach((el, k) => {
      const p = place(k);
      el.style.cssText = `left:${b.cx + p.x - lw / 2}px;top:${b.cy + p.y - lh / 2}px;width:${lw}px;height:${lh}px`;
      el.dataset.side = p.x > 1 ? 'start' : p.x < -1 ? 'end' : '';
      el.dataset.at = p.y < -lh / 2 ? 'top' : p.y > lh / 2 ? 'foot' : '';
    });
    // Every dot has a seat: rows of one spacing along and across, shared out between the arcs.
    const cut = n > 1 ? CUT : 0;
    const A = TAU - n * cut;
    const d = (RINGS * R * A) / (N + (A * RINGS * (RINGS - 1)) / 2);
    g.rr = Math.min(g.lr, d * 0.34);
    const rows = Array.from({ length: RINGS }, (_, q) => R - q * d - g.rr);
    const all = rows.reduce((sum, v) => sum + v, 0);
    const seats = [];
    for (let k = 0; k < n; k++) {
      const mine = Math.floor(((k + 1) * N) / n) - Math.floor((k * N) / n);
      let done = 0, sum = 0;
      for (const rad of rows) {
        sum += rad;
        const count = Math.round((mine * sum) / all) - done;
        done += count;
        for (let m = 0; m < count; m++) {
          const t = mid(k) + ((m / Math.max(1, count - 1)) - 0.5) * (A / n);
          seats.push({ k, t, x: b.cx + Math.sin(t) * rad, y: b.cy - Math.cos(t) * rad });
        }
      }
    }
    // A dot goes to the arc on its own side of the table, so the lanes close into a circle without crossing.
    const angle = (x, y) => (Math.atan2(x, -y) + TAU) % TAU;
    const laneAt = (i) => [b.w * (0.5 - (dots[i].slot + 0.5) / dots[i].of), (dots[i].lane + 0.5) * g.laneGap - b.h / 2];
    const order = [...dots.keys()].sort((i, j) => angle(...laneAt(i)) - angle(...laneAt(j)));
    seats.sort((p, q) => p.t - q.t);
    order.forEach((i, m) => { dots[i].seat = seats[m]; });
    g.R = R; g.n = n;
  }

  /* ------------------------------------------------------------------ one frame */

  /**
   * The first role's hair comes up as the scan ends. Where it reaches the orange line it takes the dot with it, so the grey
   * hair and the orange line are one line with the dot between them, and never two that just miss (itay, 29.12.2026).
   */
  const carried = (y) => {
    if (!g.beside || !items.length || S.scan < 0.4 || S.state >= 1) return y;
    return Math.min(y, items[0].getBoundingClientRect().top - stage.getBoundingClientRect().top + weight / 2);
  };

  const INK = color.nightInk, ORANGE = color.works;
  const LINE = alpha(color.nightInk, 0.2);
  const HAIR = getComputedStyle(root.querySelector('.control-role'), '::before').backgroundColor; // the hair between two roles
  const fine = Math.min(2, devicePixelRatio || 1);
  const laneY = (l) => Math.round((g.lane0 + l * g.laneGap - weight / 2) * fine) / fine + weight / 2; // on the screen's own pixels: the dots stand exactly on their hair

  function draw() {
    const { b, land, r, lr } = g;
    const { s } = land;
    ctx.clearRect(0, 0, g.w, g.h);

    const top = land.y - s, south = land.y + (ROWS + 1) * s;
    const scanY = S.scan > 0 ? lerp(g.rest, south, S.scan) : lerp(top, g.rest, S.intro);
    const passing = S.scan < 1 && S.intro > 0;

    // The lanes: a hair each, laid from the start side, and one of them broken.
    const laid = smooth(0.25, 1, S.lanes) * (1 - smooth(0, 0.35, S.ring));
    if (laid > 0) {
      const x1 = g.axis, len = (x1 - b.x) * laid, hole = 15 * (1 - S.join);
      // A lane that goes on from a role's hair leaves it in the hair's own strength.
      const joined = ctx.createLinearGradient(x1, 0, x1 - (x1 - b.x) * 0.4, 0);
      joined.addColorStop(0, HAIR); joined.addColorStop(1, LINE);
      ctx.lineWidth = weight; ctx.globalAlpha = 1 - smooth(0, 0.35, S.ring);
      for (let l = 0; l < LANES; l++) {
        const y = laneY(l);
        ctx.strokeStyle = g.joins.includes(l) ? joined : LINE; ctx.beginPath();
        if (l !== STUCK) { ctx.moveTo(x1, y); ctx.lineTo(x1 - len, y); ctx.stroke(); continue; }
        ctx.moveTo(x1, y); ctx.lineTo(Math.max(x1 - len, g.gapX + hole), y);
        if (x1 - len < g.gapX - hole) { ctx.moveTo(g.gapX - hole, y); ctx.lineTo(x1 - len, y); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // The table.
    if (S.table > 0) {
      ctx.strokeStyle = alpha(color.nightInk, 0.38); ctx.lineWidth = weight; ctx.beginPath();
      ctx.arc(b.cx, b.cy, g.R * 0.42, -Math.PI / 2, -Math.PI / 2 - TAU * Math.min(0.9999, ease(S.table)), true);
      ctx.stroke();
    }

    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, r * 0.42);
    const pack = Math.min(lr * 2.9, (b.w * GAP - 20) / perLane);
    for (let i = 0; i < N; i++) {
      const d = dots[i];
      const cx = land.x + d.c * s, cy = land.y + d.r * s;
      const seen = lamp(scanY, cy, s, passing);
      let x = cx, y = cy, a = seen.a, size = r * seen.k;
      let hollow = d.stuck ? S.state : 0;

      if (S.lanes > 0) {
        const go = share(S.lanes, d.late);
        const u = (((d.slot + 0.5) / d.of + phase[d.lane]) % 1 + 1) % 1;
        let lx = g.axis - (g.axis - b.x) * u, edge = Math.min(smooth(0, 0.05, u), smooth(0, 0.05, 1 - u));
        if (d.stuck) {
          // Packed behind the gap; once it is closed the first in line goes first and the rest follow at their distance.
          const from = d.of - 1 - d.slot; // 0 is at the gap
          const off = share(S.run, from / d.of, 0.9);
          lx = lerp(g.gapX + 15 + lr + from * pack, lx, off);
          edge = lerp(1, edge, off);
          hollow *= 1 - off;
        }
        x = lerp(x, lx, go); y = lerp(y, laneY(d.lane), go);
        a = lerp(a, 0.92 * edge, go); size = lerp(size, lr, go);
      }
      if (S.ring > 0) {
        const come = share(S.ring, d.seat.k / g.n, 0.8);
        x = lerp(x, d.seat.x, come); y = lerp(y, d.seat.y, come);
        a = lerp(a, 0.92, come); size = lerp(size, g.rr, come); hollow *= 1 - come;
      }
      if (hollow < 1) { ctx.globalAlpha = a * (1 - hollow); ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill(); }
      if (hollow > 0) { ctx.globalAlpha = a * hollow; ctx.beginPath(); ctx.arc(x, y, size - ctx.lineWidth / 2 + 0.3, 0, TAU); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    orange(scanY);
  }

  /** The orange line and its dot: a scan across the window, then a short bridge over the gap, then the dot alone. */
  function orange(scanY) {
    const { b, land: { s, x: x0, y: y0 } } = g;
    const jamY = laneY(STUCK);
    const back = ease(unit(S.state / 0.45)); // the line runs back into its dot, and the dot goes to what the scan found
    const toFound = ease(unit((S.state - 0.35) / 0.65)), toGap = ease(unit(S.lanes * 1.15)), toTable = ease(unit((S.ring - 0.3) / 0.7));
    const x = lerp(lerp(lerp(g.end, x0 + found.c * s, toFound), g.gapX, toGap), b.cx, toTable);
    const y = lerp(lerp(lerp(carried(scanY), y0 + found.r * s, toFound), jamY, toGap), b.cy, toTable);
    const reach = g.beside ? g.end : g.end - b.x;
    const left = reach * S.intro * (1 - back);
    ctx.lineWidth = weight;
    if (left > 1) {
      ctx.strokeStyle = ORANGE; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - left, y); ctx.stroke();
    }
    const bridge = 15 * S.join * (1 - smooth(0, 0.3, S.ring));
    if (bridge > 0.5) {
      ctx.strokeStyle = ORANGE; ctx.beginPath(); ctx.moveTo(x - bridge, y); ctx.lineTo(x + bridge, y); ctx.stroke();
    }
    const land = still ? 1 : unit((S.intro - 0.82) / 0.18);
    if (land > 0) { ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(x, y, g.dot * land * (1 + 0.5 * Math.sin(Math.PI * land) * (land < 1)), 0, TAU); ctx.fill(); }
  }

  /* ------------------------------------------------------------------ the scroll writes */

  const n = items.length;
  const head = () => parseFloat(getComputedStyle(stage).top) || 0; // the header's height: the stage hangs from it
  let active = -1;
  const step = (p) => {
    const at = p * n;
    const now = Math.min(n - 1, Math.max(0, Math.floor(at + 0.08)));
    items.forEach((el, k) => el.style.setProperty('--p', unit(at - k).toFixed(3)));
    if (now === active) return;
    active = now;
    items.forEach((el, k) => el.classList.toggle('is-now', k === now));
    root.dataset.beat = String(now + 1);
  };
  const names = () => {
    bodies.forEach((el, k) => el.classList.toggle('is-on', S.ring > (1 + (0.8 * k) / g.n) / 1.8 - 0.06)); // a name comes as its arc closes
    root.classList.toggle('has-state', S.state > 0.5 && S.ring < 0.2);
    root.classList.toggle('has-table', S.ring > 0.42);
  };

  function scenes() {
    if (still) {
      // No travel: each drawing stands finished as its words come up.
      const at = (el, start, set) => ScrollTrigger.create({ trigger: el, start, end: 'max', onEnter: () => set(true), onLeaveBack: () => set(false) });
      at(what, 'top 60%', (on) => { S.scan = +on; draw(); });
      at(roles, 'top 60%', (on) => { S.state = +on; draw(); });
      ScrollTrigger.create({
        trigger: roles, start: () => `top top+=${head()}`, end: 'bottom bottom',
        onUpdate: ({ progress }) => { step(progress); S.lanes = +(active >= 1); S.join = S.run = +(progress * n >= 1.55); S.ring = S.table = +(active >= 2); names(); draw(); },
      });
      return;
    }
    gsap.to(S, { scan: 1, ease: 'none', scrollTrigger: { trigger: what, start: () => 0, end: () => `top top+=${head()}`, scrub: SCRUB } });
    gsap.fromTo(S, { state: 0 }, { state: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: roles, start: 'top 45%', end: () => `top top+=${head()}`, scrub: SCRUB } });
    // One beat a role, in the order they stand on the page.
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: roles, start: () => `top top+=${head()}`, end: 'bottom bottom', scrub: SCRUB, onUpdate: ({ progress }) => step(progress) },
    });
    tl.to(S, { lanes: 1, duration: 0.5 }, 0.72)
      .to(S, { join: 1, duration: 0.12 }, 1.42)
      .to(S, { run: 1, duration: 0.34 }, 1.5)
      .to(S, { ring: 1, duration: 0.62 }, 1.92)
      .to(S, { table: 1, duration: 0.24 }, 2.42)
      .to(S, { duration: Math.max(0.01, n - 2.66) }, 2.66);
  }

  /* ------------------------------------------------------------------ on the way */

  // The list is also the way through it: a press on a role brings the page to its drawing.
  const goTo = (k) => {
    const t = roles.getBoundingClientRect().top + scrollY - head();
    const y = t + ((k + (k === 1 ? 0.62 : k ? 0.8 : 0.1)) / n) * (roles.offsetHeight - (innerHeight - head()));
    if (window.LOGlenis) window.LOGlenis.scrollTo(y, { duration: T.scene }); else scrollTo({ top: y });
  };
  items.forEach((el, k) => {
    const h = el.querySelector('h3');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'control-role__go'; btn.append(...h.childNodes);
    btn.addEventListener('click', () => goTo(k));
    // One role at a time: a role reached by the keyboard is brought to the front before it is read.
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible') && getComputedStyle(h).opacity < 0.5) goTo(k); });
    h.append(btn);
  });

  let seen = false, last = 0;
  const frame = (time) => {
    if (!seen) { last = time; return; }
    const dt = Math.min(0.05, time - last); last = time;
    if (S.lanes > 0 && S.ring < 1) {
      for (let l = 0; l < LANES; l++) if (l !== STUCK || S.run >= 1) phase[l] += pace[l] * dt * (l === STUCK ? 1.6 : 1);
      if (S.run === 0) phase[STUCK] = 0;
    }
    const key = `${S.intro}|${S.scan}|${S.state}|${S.lanes}|${S.join}|${S.run}|${S.ring}|${S.table}|${g.beside && S.scan >= 0.4 && S.state < 1 ? scrollY : ''}`; // while a hair carries the dot, the page's own move is a move of the drawing
    if (key === frame.key && !(S.lanes > 0 && S.ring < 1)) return;
    frame.key = key;
    names();
    draw();
  };

  measure();
  step(0);
  scenes();
  draw();
  document.fonts.ready.then(() => { measure(); frame.key = ''; draw(); });
  let t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { measure(); frame.key = ''; draw(); }, 60); }).observe(stage);
  if (still) return;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
  gsap.ticker.add(frame);
  // The line comes in from the far side, then goes down over the country as far as the title's line.
  gsap.to(S, { intro: 1, duration: T.scene * 1.5, ease: EASE.line, delay: document.documentElement.dataset.covered ? 0.6 : 0.3 });
}
