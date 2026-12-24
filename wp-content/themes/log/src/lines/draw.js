/**
 * Lines draw themselves the way a road is laid: from the start side to the end, then the crossing line cuts
 * through, then the dot lands, last, with a small overshoot (the headline's period does the same).
 * Circles close counter-clockwise from the top, the way traffic turns in a roundabout here; a split circle's
 * quarters follow one another; a dashed circle is uncovered through its mask so the dashes never break.
 *
 * Works on .ln and .circ with data-draw (inc/lines.php): "in" draws once as it comes into view, "scrub" ties
 * the line to the scroll. With reduced motion nothing is hidden and nothing moves.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { EASE, SCRUB, START, T, landing, lineTime, step } from '../motion-values.js';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

/** The clip that hides a line, measured in px so it tweens cleanly to the open inset(0). */
function hiddenClip(el) {
  if (el.classList.contains('ln--y')) return `inset(0px 0px ${el.offsetHeight}px 0px)`;
  const w = el.offsetWidth;
  return getComputedStyle(el).direction === 'rtl' ? `inset(0px 0px 0px ${w}px)` : `inset(0px ${w}px 0px 0px)`;
}

function line(el) {
  const scrub = el.dataset.draw === 'scrub';
  const x = el.querySelector('.ln__x');
  const dot = el.querySelector('.ln__dot');
  const len = el.classList.contains('ln--y') ? el.offsetHeight : el.offsetWidth;
  const tl = gsap.timeline({
    scrollTrigger: scrub
      ? { trigger: el, start: 'top 90%', end: 'bottom 45%', scrub: SCRUB }
      : { trigger: el, start: START, once: true },
  });
  tl.fromTo(el, { clipPath: hiddenClip(el) }, {
    clipPath: 'inset(0px 0px 0px 0px)', ease: scrub ? 'none' : EASE.line,
    duration: lineTime(len), clearProps: 'clipPath',
  });
  if (x) tl.fromTo(x, { scale: 0 }, { scale: 1, duration: T.land, ease: EASE.out, clearProps: 'transform' }, '-=0.2');
  if (dot) tl.from(dot, { ...landing }, '-=0.25');
}

function circle(el) {
  const strokes = [...el.querySelectorAll('svg > :is(circle, path)')].filter((s) => !s.closest('mask'));
  const mask = el.querySelector('.circ__mask');
  const inner = el.querySelector('.circ__in');
  const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: START, once: true } });
  // Counter-clockwise: each path runs clockwise, so it is drawn back from its end.
  const ccw = { drawSVG: '100% 100%' };
  const drawn = { drawSVG: '0% 100%', duration: T.scene, ease: EASE.line };
  if (mask) tl.fromTo(mask, ccw, drawn);
  else if (strokes.length > 1) tl.fromTo([...strokes].reverse(), ccw, { ...drawn, duration: T.land, stagger: step(strokes.length) });
  else tl.fromTo(strokes, ccw, drawn);
  if (inner) tl.from(inner, { opacity: 0, scale: 0.9, duration: T.enter, ease: EASE.out, clearProps: 'opacity,transform' }, '-=0.5');
}

/** Draw every line and circle under root. Returns the matchMedia context, so a caller can revert it. */
export function drawLines(root = document) {
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    root.querySelectorAll('.ln[data-draw]').forEach(line);
    root.querySelectorAll('.circ[data-draw]').forEach(circle);
  });
  return mm;
}
