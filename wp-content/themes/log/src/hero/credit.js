/**
 * The map's credit (template-parts/map-credit.php). OpenStreetMap's guidelines let it fold once it has been seen for five
 * seconds or the map was touched, as long as a button still opens it. Once a visit is enough.
 */
import { T } from '../motion-values.js';

const KEY = 'log-credit', SEEN = 5;

/** `map`: a touch on it folds the credit. Call it when the map is there to be seen. */
export function showCredit(map) {
  const el = map.querySelector('.map-credit') || map.parentElement.querySelector('.map-credit') /* a project's map is a link: beside it */;
  if (!el) return;
  try { if (sessionStorage.getItem(KEY)) return; } catch { /* private mode: it shows on every map */ }
  el.open = true;
  const cookies = document.querySelector('.cookie-banner'); // on a phone it lies over the credit: that time doesn't count
  const covered = () => cookies && !cookies.hidden && innerWidth <= 900;
  let left = SEEN;
  const clock = setInterval(() => { if (!covered() && !document.hidden && --left <= 0) fold(); }, 1000);
  const stop = () => { clearInterval(clock); map.removeEventListener('pointerdown', touched); map.removeEventListener('wheel', fold); };
  const touched = (e) => { if (el.contains(e.target)) stop(); else fold(); }; // a press on the credit itself: it is the visitor's now
  function fold() {
    stop();
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    const words = el.querySelector('p');
    words.animate([{ opacity: 1 }, { opacity: 0 }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : T.touch * 1000 }).finished.then(() => { el.open = false; }, () => {});
  }
  map.addEventListener('pointerdown', touched);
  map.addEventListener('wheel', fold, { passive: true });
}

/** The word that the blocks on the open plan are an illustration: there only while they are. */
export function showNote(map, on) {
  const own = map.querySelectorAll('.map-note'); // the big map has two: beside the i, and with the words where they cover it
  for (const el of own.length ? own : map.parentElement.querySelectorAll('.map-note')) el.hidden = !on;
}
