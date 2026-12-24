/**
 * The method's four drawings (template-parts/figure-method.php) hold the same dots in the same order. Each one starts
 * where the step before left them and settles into its own: records come in, line up, are counted, and go back as one line.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE, START, T } from '../motion-values.js';

gsap.registerPlugin(ScrollTrigger);

const read = (el) => ['cx', 'cy', 'r'].map((k) => Number(el.getAttribute(k)));

export function initMethod(figures) {
  const sets = [...figures].map((svg) => [...svg.querySelectorAll('circle')]);
  sets.forEach((dots, s) => {
    const from = s ? sets[s - 1].map(read) : null;
    const { width, height } = figures[s].viewBox.baseVal;
    const tl = gsap.timeline({ scrollTrigger: { trigger: figures[s], start: START, once: true }, delay: innerWidth > 700 ? s * 0.24 : 0 });
    dots.forEach((el, i) => {
      const [x, y, r] = read(el);
      // The first drawing gathers its records from all round it.
      const [fx, fy, fr] = from?.[i] ?? [width / 2 + (x - width / 2) * 1.7, height / 2 + (y - height / 2) * 1.7, r];
      const start = { x: fx - x, y: fy - y, scale: fr / r, transformOrigin: '50% 50%' };
      if (!s) start.opacity = 0;
      tl.from(el, { ...start, duration: T.scene, ease: EASE.line }, 0.2 + (i % 7) * 0.04);
    });
  });
}
