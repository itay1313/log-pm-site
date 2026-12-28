/**
 * The home page's chapter on the control company opens on the same drawing as the company's own page (control.js): the
 * country in dots, still dim, and the orange line that goes down over it and lights it. Here it does that one thing. The
 * line then runs back into its dot, and the dot comes down on the roles' axis and goes along it to the first role, where the
 * axis starts.
 *
 * areas.js leads it with the scroll; where nothing moves (main.js) it stands lit. It is a drawing and not data, so it
 * is hidden from screen readers, and it takes only the room the chapter's words leave it.
 */
import { gsap } from 'gsap';
import { country, lamp } from './country.js';
import { color } from '../tokens/tokens.js';
import { EASE, T } from '../motion-values.js';
import { lineW } from '../lines/weight.js';

const ROWS = 54; // as on the control company's page
const LEAST = 130; // px: a country smaller than this is a stain, so it isn't drawn
const REST = 0.34; // how much of its light a dot gives up once the scan has gone by: the title stays the brightest thing
const AIR = 18; // px between the drawing and the words beside it

const { clamp, interpolate: lerp } = gsap.utils;
const unit = clamp(0, 1);
const ease = gsap.parseEase(EASE.travel);
const span = (a, b, v) => unit((v - a) / (b - a));

/** Returns { to(v) }: the scan at v, from 0 (dim) to 1 (lit, and the orange dot has landed). */
export function initScan(square) {
  const canvas = square.querySelector('.square-world__land');
  const ctx = canvas?.getContext('2d');
  let weight = 1; // the page's one weight, read again with the size
  if (!ctx) return null;
  const body = square.querySelector('.square-world__body');
  const title = square.querySelector('.section__title');
  const say = square.querySelector('.square-world__say');
  const number = square.querySelector('.chapter-n');
  const roles = [...square.querySelectorAll('.square-roles > li')];
  const { dots, cols } = country(ROWS);
  canvas.closest('.square-world').classList.add('has-land');

  let g = null, v = 0;
  const S = { gone: 0 }; // the circle takes the dot that landed on it

  /** Where the words leave room: the largest country that stands clear of all of them. */
  function measure() {
    const at = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(at.width * dpr);
    canvas.height = Math.round(at.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    weight = lineW();
    // The words may be on their way up: they are measured where they will stand.
    const lift = new DOMMatrix(getComputedStyle(body).transform).m42;
    const box = (r) => ({ left: r.left - at.left, right: r.right - at.left, top: r.top - at.top - lift, bottom: r.bottom - at.top - lift, width: r.width });
    // How far the title's letters reach: its own box, and the lines the motion splits it into, run the whole width.
    const reach = (el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
      let left = Infinity;
      while (walk.nextNode()) {
        r.selectNodeContents(walk.currentNode);
        const q = r.getBoundingClientRect();
        if (q.width) left = Math.min(left, q.left); // the title's dot has no size until it lands, and Safari then puts it at 0
      }
      return left - at.left;
    };
    const place = box(body.getBoundingClientRect());
    const h = reach(title), s = box(say.getBoundingClientRect());
    const n = box((number?.offsetHeight ? number : title).getBoundingClientRect());

    // Over the words, beside the title, or beside all of the lead: whichever lets it stand tallest.
    const free = [[n.top - AIR, at.width], [s.top - AIR, h], [s.bottom, Math.min(h, s.left)]];
    let step = 0, foot = 0;
    for (const [end, side] of free) {
      const k = Math.min(end / ROWS, (side - AIR - place.left) / cols);
      if (k > step) { step = k; foot = end; }
    }
    const row = roles.length > 1 && roles[0].offsetTop === roles[roles.length - 1].offsetTop;
    const last = row ? box(roles[roles.length - 1].getBoundingClientRect()) : null;
    const first = row ? box(roles[0].getBoundingClientRect()) : null;
    const css = row ? getComputedStyle(roles[0], '::before') : null; // the first step's dot, which this one becomes
    const w = cols * step;
    // On a wide window it stands over the last role, in the middle of its column.
    const x = last ? clamp(place.left, h - AIR - w, last.left + (last.width - w) / 2) : Math.max(place.left, Math.min(place.left + 12, h - AIR - w)); // a little in
    g = {
      w: at.width, h: at.height, s: step, x, y: foot - ROWS * step, r: clamp(1, 5, step * 0.28), dot: Math.max(5, step * 0.38),
      end: x + w + AIR / 2,
      land: first ? first.top + parseFloat(css.top) + parseFloat(css.height) / 2 : 0, // on the axis,
      home: first ? first.right - parseFloat(css.width) / 2 : 0, // and where it starts
      shown: step * ROWS >= LEAST,
    };
  }

  function draw() {
    const { s, x: x0, y: y0, r } = g;
    ctx.clearRect(0, 0, g.w, g.h);
    if (!g.shown) return;
    const come = ease(span(0, 0.16, v)), down = span(0.08, 0.8, v), back = ease(span(0.72, 0.86, v)), drop = ease(span(0.76, 0.88, v)), along = g.land ? ease(span(0.86, 1, v)) : 0;
    const south = y0 + (ROWS + 1) * s, scanY = lerp(y0 - s, south, down);
    ctx.fillStyle = color.nightInk;
    for (const d of dots) {
      const y = y0 + d.r * s, { a, k } = lamp(scanY, y, s, v < 1);
      ctx.globalAlpha = a * (1 - REST * Math.max(span(3, 20, (scanY - y) / s), drop)); ctx.beginPath(); ctx.arc(x0 + d.c * s, y0 + d.r * s, r * k, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The line comes in from the window's edge to its dot, and at the end runs back into it.
    const y = g.land ? lerp(scanY, g.land, drop) : scanY, left = g.end * come * (1 - back);
    if (left > 1) { ctx.strokeStyle = color.works; ctx.lineWidth = weight; ctx.beginPath(); ctx.moveTo(g.end * come, y); ctx.lineTo(g.end * back, y); ctx.stroke(); }
    const size = g.dot * span(0, 0.06, v) * (1 - S.gone);
    if (size > 0.1) { ctx.fillStyle = color.works; ctx.beginPath(); ctx.arc(lerp(g.end * come, g.home, along), y, size, 0, Math.PI * 2); ctx.fill(); }
  }

  const to = (next) => {
    if (next === v) return;
    if ((next >= 1) !== (v >= 1)) gsap.to(S, { gone: +(next >= 1), duration: T.land, ease: EASE.travel, overwrite: true, onUpdate: draw });
    v = next;
    square.classList.toggle('is-landed', v >= 1); // the page's own dot takes over (areas.css)
    draw();
  };
  const again = () => { measure(); draw(); };
  again();
  document.fonts.ready.then(again);
  let t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(again, 60); }).observe(canvas);
  return { to };
}
