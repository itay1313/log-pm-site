/**
 * The home page's chapter on the control company: the country in dots, as on the company's own page (control.js), and one level
 * line that goes down over it. Each of the company's roles stands under the line in its turn; what the line has gone by is
 * lit, and at the end the whole country is. The one dot rides on the line, where the window's last third begins.
 *
 * areas.js leads it with the scroll; where nothing moves (main.js) it stands at its end. The country is a drawing and not
 * data, so it is hidden from screen readers.
 */
import { country } from './country.js';
import { color } from '../tokens/tokens.js';
import { clamp, crisp, lerp, unit } from '../home/story.js';

const ROWS = 54; // as on the control company's page
const DIM = 0.2, LIT = 0.62, BRIGHT = 0.96; // a dot the line hasn't reached, one it has gone by, and one it stands on

/** Returns { to(f, all) }: the line at role f (0 is the first), and how far the rest of the country has lit up at the end. `still`: every role is read at once. */
export function initScan(square, roles, still) {
  const canvas = square.querySelector('.square-world__land'), ctx = canvas?.getContext('2d');
  if (!ctx || !roles.length) return null;
  const world = square.querySelector('.square-world'), line = square.querySelector('.square-line'), end = square.querySelector('.square-world__end');
  const { dots, cols } = country(ROWS);

  let g = null, f = 0, all = 0;
  function measure() {
    const at = world.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), room = end.getBoundingClientRect();
    canvas.width = Math.round(at.width * dpr);
    canvas.height = Math.round(at.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = Math.min(room.height / ROWS, room.width / cols);
    g = {
      w: at.width, h: at.height, s, x: room.left - at.left + (room.width - cols * s) / 2, y: room.top - at.top + (room.height - ROWS * s) / 2, r: clamp(1, 6, s * 0.3),
      stops: roles.map((li) => li.offsetTop), // the line lies along the top of its role (areas.css)
    };
  }

  function draw() {
    const i = Math.floor(f), y = crisp(lerp(g.stops[i], g.stops[Math.min(roles.length - 1, i + 1)], f - i));
    line.style.transform = `translateY(${y}px)`;
    roles.forEach((li, j) => {
      const on = still ? '1' : unit(1 - Math.abs(f - j) * 1.6).toFixed(3);
      if (li._on !== on) { li._on = on; li.style.setProperty('--on', on); li.classList.toggle('is-on', on > 0.5); }
    });
    ctx.clearRect(0, 0, g.w, g.h);
    ctx.fillStyle = color.nightInk;
    for (const d of dots) {
      const dy = g.y + d.r * g.s, off = (y - dy) / g.s, near = Math.exp(-((off / 2) ** 2));
      const lit = unit(off + 0.8); // over a row or so, not at once
      ctx.globalAlpha = lerp(lerp(DIM, LIT, all), lerp(LIT, BRIGHT, near * (1 - all)), lit);
      ctx.beginPath(); ctx.arc(g.x + d.c * g.s, dy, g.r * (1 + 0.25 * near * lit * (1 - all)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const to = (next, whole = 0) => {
    if (next === f && whole === all) return;
    f = next; all = whole;
    draw();
  };
  square.classList.toggle('is-drawn', !still); // the line is the scroll's; with everything read at once there is nothing for it to pass
  const again = () => { measure(); draw(); };
  again();
  document.fonts.ready.then(again);
  let t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(again, 60); }).observe(canvas);
  return { to };
}
