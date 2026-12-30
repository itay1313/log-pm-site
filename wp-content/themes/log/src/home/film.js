/**
 * Home: the frame round the film opens to the whole window as the page is scrolled, and then the sentence comes up onto
 * its line. Everything follows the hand, forwards and back.
 */
import { ScrollTrigger, span, smooth } from './story.js';

export function initCity(city) {
  const q = (s) => city.querySelector(s);
  const [top, foot, start, end] = ['top', 'foot', 'start', 'end'].map((n) => q(`.city__side--${n}`));
  const title = q('.section__title'), line = q('.city__h'), dot = q('.city__dot');
  city.classList.add('is-live');
  let come = 0, gone = 0; // the line and its dot are off again before the next chapter's come up: one of each to a screen
  const sheet = () => {
    const drawn = smooth(span(0.55, 0.74, come)) * (1 - gone), landed = smooth(span(0.72, 0.8, come)) * (1 - gone);
    line.style.transform = `scaleX(${drawn.toFixed(4)})`;
    dot.style.scale = landed.toFixed(3);
    line.style.visibility = drawn > 0 ? '' : 'hidden';
    dot.style.visibility = landed > 0 ? '' : 'hidden';
  };
  const set = (p) => {
    come = p;
    const shut = (1 - smooth(span(0.3, 0.68, p))).toFixed(4), words = smooth(span(0.6, 0.76, p));
    top.style.transform = foot.style.transform = `scaleY(${shut})`;
    start.style.transform = end.style.transform = `scaleX(${shut})`;
    title.style.opacity = words.toFixed(3);
    title.style.transform = `translateY(${((1 - words) * 0.3).toFixed(3)}em)`;
    sheet();
  };
  ScrollTrigger.create({ trigger: city, start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => set(s.progress), onRefresh: (s) => set(s.progress) });
  const leave = (s) => { gone = smooth(s.progress); sheet(); };
  ScrollTrigger.create({ trigger: city, start: 'bottom bottom', end: 'bottom 92%', onUpdate: leave, onRefresh: leave });
  ScrollTrigger.refresh();
}
