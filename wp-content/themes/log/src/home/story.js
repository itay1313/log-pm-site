/**
 * What the home page's last two chapters share. Each stands in the window while the scroll goes through its stops, one
 * after another: at a stop everything rests and can be read, and between two it moves with the hand, forwards and back.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const { clamp, interpolate: lerp } = gsap.utils;
export const unit = clamp(0, 1);
export const span = (a, b, v) => unit((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
/** On a whole pixel of this screen, so a line and the dot on it keep one middle. */
export const crisp = (v) => Math.round(v * (devicePixelRatio || 1)) / (devicePixelRatio || 1);

const REST = 1, WAY = 1.1; // a stop, and the way to the next one, as shares of the scroll
const IN = 0.07, OUT = 0.1; // the chapter comes up out of the one before it, and the last stop holds a little longer

/** Where the story is at p: 0 at the first stop, 1 at the second, and everything between. */
export function stopAt(p, n) {
  if (n < 2) return 0;
  let at = span(IN, 1 - OUT, p) * (n * REST + (n - 1) * WAY);
  for (let i = 0; i < n - 1; i++) {
    if (at <= REST) return i;
    at -= REST;
    if (at < WAY) return i + smooth(at / WAY);
    at -= WAY;
  }
  return n - 1;
}
/** The scroll progress in the middle of stop i. */
const restOf = (i, n) => lerp(IN, 1 - OUT, (i * (REST + WAY) + REST / 2) / (n * REST + (n - 1) * WAY));

/**
 * `el` is the chapter, `stage` what stands in the window, `n` its stops. Calls to(f, p) with the scroll. When the chapter lies over the end
 * of the one before it (areas.css), it comes up out of its night. Focus on a stop's own link brings the stop.
 */
export function story(el, stage, n, to, links = []) {
  const before = el.previousElementSibling, under = before?.matches('.areas') ? before : before?.querySelector('.drive-build');
  let over = false, shade = '';
  const go = (self) => {
    const p = self.progress;
    // First its ground, over the words of the chapter before, and only then its own: two texts never show through each other.
    const o = over ? span(0, IN * 0.45, p).toFixed(3) : '1', w = over ? span(IN * 0.45, IN, p).toFixed(3) : '1';
    if (o + w !== shade) {
      shade = o + w;
      stage.style.opacity = o; el.classList.toggle('is-waiting', o === '0.000'); // never hidden: the keyboard has to reach its links from the chapter before
      stage.style.setProperty('--come', w);
      if (under) under.style.opacity = over && o === '1.000' ? '0' : ''; // out of sight, still there for the keyboard
    }
    to(stopAt(p, n), p);
  };
  const run = ScrollTrigger.create({
    trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: go,
    onRefresh: (self) => { over = parseFloat(getComputedStyle(el).marginTop) < 0; go(self); },
  });
  links.forEach((a, i) => a?.addEventListener('focus', () => {
    if (!a.matches(':focus-visible')) return;
    const y = lerp(run.start, run.end, restOf(Math.min(i, n - 1), n));
    if (window.LOGlenis) window.LOGlenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  }));
  return run;
}
