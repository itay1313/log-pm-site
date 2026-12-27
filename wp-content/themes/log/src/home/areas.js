/**
 * The home page's last two chapters.
 *
 * The practice areas: a list, and beside it a town in the thin line with a plan in it for each area (inc/planned-city.php).
 * The plan of the row at hand is orange. At rest it is the first; pointing at a row, or reaching it with the keyboard,
 * hands the orange on, and it stays there. The drawing doesn't move.
 *
 * The control company: its chapter stays in the window for a screen or so of scroll, while the orange line goes down over
 * the country in dots and lights it (src/control/scan.js), and then the three roles are laid under it.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initScan } from '../control/scan.js';

gsap.registerPlugin(ScrollTrigger);

export function initAreas(areas) {
  const rows = [...areas.querySelectorAll('.domain')];
  const plans = [...areas.querySelectorAll('.pc-plan')];
  const has = (key) => plans.some((el) => el.dataset.plan === key);
  let now = null;
  const light = (key) => {
    if (key === now || !has(key)) return; // an area the editor added later has no plan in the drawing: the last one stays
    now = key;
    plans.forEach((el) => el.classList.toggle('is-on', el.dataset.plan === key));
  };
  rows.forEach((li) => {
    li.addEventListener('pointerenter', () => light(li.dataset.area));
    li.addEventListener('focusin', () => light(li.dataset.area));
  });
  light(rows.map((li) => li.dataset.area).find(has));
}

const SCAN = [0.12, 0.8]; // the scan's share of the chapter's scroll, from its top at the middle of the window to its end

export function initSquare(square, still) {
  const scan = initScan(square);
  if (still) { scan?.to(1); return; }
  const roles = square.querySelector('.square-roles');
  const go = ({ progress }) => {
    const v = gsap.utils.clamp(0, 1, (progress - SCAN[0]) / (SCAN[1] - SCAN[0]));
    scan?.to(v);
    roles?.classList.toggle('is-in', v > 0.55);
  };
  const run = ScrollTrigger.create({ trigger: square, start: 'top 50%', end: 'bottom bottom', onUpdate: go, onRefresh: go });
  // The keyboard goes to the chapter's link: its moment comes with it.
  square.querySelector('a')?.addEventListener('focus', () => {
    const y = run.end - 2;
    if (window.LOGlenis) window.LOGlenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  });
}
