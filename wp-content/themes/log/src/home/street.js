/**
 * The street (docs/home-scroll-story.md, chapters 3 and 4): after the map, the page comes down into a city street.
 *
 * Chapter 3: a walk along it. The street is real, a film that walks forward with the scroll (street-film.js), and at every
 * corner stands a street sign with one practice area on it. The walk comes close to a sign and stays with it, draws back,
 * and goes on to the next: closer, further, closer. Each sign is the area's link to its projects. In the corner stands the
 * index: every area with its count, the one at hand marked. A row walks to its sign, so a visitor sees all the areas at
 * once and can skip to the one they came for.
 *
 * Chapter 4: the last sign, on the start side, is the control company's. Its face fades, and the window it leaves opens
 * until the control company's world fills the screen. The world is the country in dots: as the
 * window opens the legend rises, the scan goes down over the dots and lights them, the three roles are laid along one
 * thin line, and the orange dot lands on the last of them.
 *
 * The signs are the page's own list, stood in the film's perspective: they come out of the point the street runs to, so
 * they are text, links and focus stops wherever the walk is. It runs where motion is allowed (main.js); without it the
 * chapters read as rows and a night band.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { streetFilm } from './street-film.js';
import { initScan } from '../control/scan.js';

gsap.registerPlugin(ScrollTrigger);

const STAY = 0.17;   // how much of the way between two signs, on each side of one, is spent standing with it
const BLOCK = 5;     // from one sign to the next, in the distance a sign is stood with: the next one shows at a sixth of its size
const PACE = 5;      // seconds of film from one sign to the next
const SIGN = 1.46;   // a sign's width on the street, in metres, and the walk's eyes above it: how long the sign's post is
const EYE = 1.72;
const FIRST = 0.3;   // the first sign is reached this many signs after the street fills the screen (plus --lead)
const DOWN = 1.05;   // and the way to it takes this many
const END = [0.5, 0.49]; // where in the film the street runs to (tools/street-film.sh keeps it there)
const CLOSE = 1.16;  // how much closer the lens is with a sign than between two
const FAR = 1.34;    // and as the street comes up under the chapter above
const SCAN = [0.5, 0.86]; // the scan of the country, in the control company's chapter: it starts while the window still opens
const phone = matchMedia('(max-width: 760px)');

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const span = ([a, b], p) => clamp01((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const glide = (t) => t * t * t * (t * (6 * t - 15) + 10); // sets out and arrives without a jolt
const lerp = (a, b, t) => a + (b - a) * t;

export function initStreet(street) {
  const html = document.documentElement;
  const areas = street.querySelector('.street__areas');
  const square = street.querySelector('.square');
  const stage = street.querySelector('.street__scene');
  const video = stage?.querySelector('video');
  if (!square || !video) return;
  const film = streetFilm(video);
  html.classList.add('street-on');

  const signs = areas ? [...areas.querySelectorAll('.domain')] : [];
  const n = signs.length;
  if (areas) areas.style.setProperty('--n', n);
  const rows = n ? buildIndex(areas, signs, (i) => walkTo(i, false)) : [];
  const corner = areas?.querySelector('.street__legend'); // the title and the index

  const lastSign = square.querySelector('.square-sign');
  const world = square.querySelector('.square-world');
  const body = square.querySelector('.square-world__body');
  const scan = initScan(square); // the country in dots, on the start of the control company's own drawing
  const roles = square.querySelector('.square-roles');
  // The window keeps the sign's keyline while it opens.
  const frame = document.createElement('span');
  frame.className = 'square-frame';
  frame.setAttribute('aria-hidden', 'true');
  square.querySelector('.square__inner').append(frame);

  /* ---------------------------------------------------------------- the lens: where the street runs to, and what is where in the window */

  const header = document.querySelector('.site-header');
  let W = 1, H = 1, end = [0, 0]; // the window, and the point in it the street runs to
  let lead = 0, first = FIRST;    // --lead (drive.css): street before the first sign, while the chapter above is still lifting off
  let plates = [];                // where each sign is stood with: { w, h, x, y }, its own size and its middle
  let laid = { s: 1, x: 0, y: 0 }; // the film in the window: its scale and its place

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    lead = areas ? parseFloat(getComputedStyle(areas).getPropertyValue('--lead')) || 0 : 0;
    first = FIRST + lead;
    const small = phone.matches, top = (header?.getBoundingClientRect().bottom || 84) + (small ? 60 : 16); // on a phone the pause button stands under the header
    end = [W * 0.5, H * (small ? 0.42 : 0.49)];
    // The film covers the window with the street's end on that point.
    const [fw, fh] = film.size, s = Math.max(end[0] / (END[0] * fw), (W - end[0]) / ((1 - END[0]) * fw), end[1] / (END[1] * fh), (H - end[1]) / ((1 - END[1]) * fh));
    laid = { s, x: end[0] - END[0] * fw, y: end[1] - END[1] * fh }; // scaled about the street's end
    Object.assign(video.style, { width: `${fw}px`, height: `${fh}px`, transformOrigin: `${END[0] * 100}% ${END[1] * 100}%` });
    // A sign stands on the pavement: a practice area's on the end side, the control company's across the street.
    plates = [...signs.map((li) => li.querySelector('.domain__link')), lastSign].map((el, i) => {
      const w = el.offsetWidth || 1, h = el.offsetHeight || 1;
      const x = small ? W / 2 : i === n ? W * 0.72 : Math.max(W * 0.3, w / 2 + 40);
      const y = Math.max(top + h / 2, H * (small ? 0.25 : 0.36));
      el.style.setProperty('--post', `${Math.max(0, end[1] + (EYE * w) / SIGN - y - h / 2).toFixed(0)}px`);
      return { w, h, x, y };
    });
  }

  /** The walk at u: with sign i when u is i. It never quite stops: with a sign it still creeps closer. */
  function walk(u) {
    let w, near;
    if (u < 0) { const t = glide(span([-DOWN, -STAY], u)); w = lerp(-1.4, 0, t); near = t; }
    else {
      const i = Math.min(n, Math.floor(u)), s = i === n ? 0 : span([STAY, 1 - STAY], u - i);
      w = i + glide(s);
      near = 1 - Math.sin(Math.PI * s) ** 2;
    }
    const far = u < 0 ? lerp(FAR, 1, ease(span([-DOWN - 0.5, -DOWN * 0.45], u))) : 1;
    return { w: w + Math.sin(2 * Math.PI * u) * 0.006, lens: far * lerp(1, CLOSE, u < 0 ? ease(span([-DOWN * 0.45, -STAY], u)) : ease(near)) };
  }

  /* ---------------------------------------------------------------- drawing it */

  let u = -2, r = 0;      // where the scroll says the walk is: along the signs, and through the square's chapter
  let felt = null;        // where it has got to: a wheel moves in steps, a walk doesn't
  let cur = -1, clear = 1; // the row that is marked; how much of the last sign's face is left
  const aim = () => (n ? (u < n - 1 + STAY ? u : lerp(n - 1 + STAY, n, span([0.05, 0.3], r))) : lerp(-DOWN, 0, span([0, 0.3], r)));

  /** Stand a sign in the street: at its corner, at its distance. */
  function hang(el, i, at, shown = 1) {
    const { w, h, x, y } = plates[i], d = 1 + BLOCK * (i - at.w); // 1 is where it is stood with
    const k = d > 0.05 ? (1 / d) * (at.lens / CLOSE) : 20;
    const o = shown * span([0.1, 0.15], k) * (1 - span([1.5, 2.2], k));
    el.style.transform = `translate(${(end[0] + (x - end[0]) * k - (w * k) / 2).toFixed(1)}px, ${(end[1] + (y - end[1]) * k - (h * k) / 2).toFixed(1)}px) scale(${Math.min(k, 6).toFixed(4)})`;
    el.style.opacity = o.toFixed(3); // opacity only: a sign out of sight must still take keyboard focus
    return o;
  }

  function paint() {
    const at = walk(felt), open = ease(span([0.42, 0.74], r));
    video.style.transform = `translate(${laid.x.toFixed(1)}px, ${laid.y.toFixed(1)}px) scale(${(laid.s * at.lens * (1 + open * 0.14)).toFixed(4)})`; // and closer still as the window opens
    signs.forEach((li, i) => {
      const o = hang(li, i, at);
      li.style.zIndex = String(100 - i); // nearer signs in front
      li.querySelector('.domain__link').style.pointerEvents = o > 0.6 && Math.abs(felt - i) < 0.4 ? 'auto' : 'none';
    });

    // The index marks the sign at hand. It leaves with the last of them, before the chapter lets go of the screen.
    const now = n ? Math.min(n - 1, Math.max(0, Math.round(felt))) : -1;
    if (now !== cur) {
      cur = now;
      rows.forEach((row, i) => row.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    }
    if (corner) {
      const o = 1 - span([n - 0.92, n - 0.42], u);
      corner.style.opacity = o.toFixed(3);
      corner.inert = o < 0.05;
    }

    // The square: the last sign comes up, its face fades, and the window it leaves opens on the control company's world.
    clear = 1 - span([0.36, 0.44], r);
    hang(lastSign, n, at, clear * span([0.02, 0.12], r));
    lastSign.style.visibility = clear > 0.001 ? 'visible' : 'hidden';
    street.classList.toggle('is-covered', covered());
    if (r < 0.36) {
      world.style.clipPath = 'inset(50% 50% 50% 50%)';
      frame.style.opacity = 0;
    } else {
      // Read only while the window opens: these reads come after this frame's writes and force a layout.
      const w = world.getBoundingClientRect(), s = lastSign.getBoundingClientRect();
      const [t, rt, b, l] = [s.top - w.top, w.right - s.right, w.bottom - s.bottom, s.left - w.left].map((v) => Math.max(0, v * (1 - open)));
      world.style.clipPath = `inset(${t.toFixed(1)}px ${rt.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${(10 * (1 - open)).toFixed(1)}px)`;
      // The frame sits on the same rectangle and leaves once the world is open.
      const box = frame.parentElement.getBoundingClientRect();
      Object.assign(frame.style, {
        transform: `translate(${(w.left + l - box.left).toFixed(1)}px, ${(w.top + t - box.top).toFixed(1)}px)`,
        width: `${Math.max(0, w.width - l - rt).toFixed(1)}px`,
        height: `${Math.max(0, w.height - t - b).toFixed(1)}px`,
        opacity: (1 - span([0.7, 0.78], r)).toFixed(3),
      });
    }
    scan?.to(span(SCAN, r));
    const legend = span([0.48, 0.62], r); // up while the window still opens, so it never opens on an empty frame
    body.style.opacity = legend.toFixed(3);
    body.style.transform = `translateY(${((1 - ease(legend)) * 40).toFixed(1)}px)`;
    roles?.classList.toggle('is-in', r > SCAN[0] + (SCAN[1] - SCAN[0]) * 0.55); // CSS lays the lines and raises the rows, staggered (drive.css)
  }

  /* ---------------------------------------------------------------- the street's own life: it draws while it is on screen */

  let seen = false, last = 0, running = false;
  const life = pauseButton(street, () => wake()); // the street going on by itself; the walk is the scroll's
  const covered = () => r > 0.8; // the control company's world lies over all of it
  function frameOf(time) {
    const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016), target = aim();
    last = time;
    felt = felt === null || Math.abs(target - felt) > 1.5 ? target : target + (felt - target) * Math.exp(-dt * 11);
    if (Math.abs(target - felt) < 1e-4) felt = target;
    paint();
    if (covered()) film.rest(); else film.frame(walk(felt).w * PACE, dt, life.on);
    // At rest, with the street stopped or out of sight, there is nothing to draw until the page moves again.
    if (!seen || document.hidden || (felt === target && (!life.on || covered()))) { running = false; last = 0; film.rest(); } else requestAnimationFrame(frameOf);
  }
  function wake() { if (running || !seen || document.hidden) return; running = true; requestAnimationFrame(frameOf); }
  document.addEventListener('visibilitychange', () => (document.hidden ? film.rest() : wake()));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; street.classList.toggle('is-seen', seen); wake(); }).observe(street);
  // The film is fetched when the street comes within reach, not before.
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); film.load(); } }, { rootMargin: '250% 0px' });
  near.observe(street);

  /* ---------------------------------------------------------------- the scroll */

  // The walk starts as the street comes up from the bottom of the screen: the measure runs from there to the end of the
  // chapter, one "lap" of scroll per sign.
  let lane = null;
  const lap = (t) => Math.max(1, (t.end - t.start - innerHeight) / (n + lead));
  if (areas && n) {
    // The first refresh runs inside create(), before `lane` is assigned: read the trigger it hands over.
    const go = (self) => { u = (self.scroll() - self.start - innerHeight) / lap(self) - first; wake(); };
    lane = ScrollTrigger.create({ trigger: areas, start: 'top bottom', end: 'bottom bottom', onUpdate: go, onRefresh: (self) => { measure(); go(self); } });
  }
  const last4 = ScrollTrigger.create({
    trigger: square, start: 'top bottom', end: 'bottom bottom',
    onUpdate: (self) => { r = self.progress; wake(); }, onRefresh: (self) => { if (!lane) measure(); r = self.progress; wake(); },
  });

  // Keyboard: a sign or the control link that takes focus brings its moment of the street on screen.
  const scrollTo = (y, now) => {
    if (window.LOGlenis) window.LOGlenis.scrollTo(y, now ? { immediate: true } : { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: now ? 'auto' : 'smooth' });
  };
  const goTo = (trigger, progress) => scrollTo(trigger.start + (trigger.end - trigger.start) * progress, true);
  /** Stand with sign i: at once for the keyboard, as a short walk from the index. */
  function walkTo(i, now) {
    if (lane) scrollTo(lane.start + innerHeight + (i + first) * lap(lane), now);
  }
  signs.forEach((li, i) => li.querySelector('.domain__link')?.addEventListener('focus', () => walkTo(i, true)));
  body.querySelector('a')?.addEventListener('focus', () => goTo(last4, 0.9));

  measure();
  felt = aim();
  paint();
  dispatchEvent(new Event('resize')); // the chapters just grew: the triggers measure again
  ScrollTrigger.refresh();
}

/**
 * At rest the street goes on by itself, so it can be stopped: the same button, and the same remembered choice, as the
 * background videos (video-bg.js). Stopped, it moves only with the scroll.
 */
function pauseButton(street, onChange) {
  const KEY = 'log-bg-video', state = { on: true };
  const btn = street.querySelector('.street__toggle');
  try { state.on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode: this visit only */ }
  if (!btn) return state;
  const say = () => btn.setAttribute('aria-pressed', String(!state.on));
  btn.hidden = false;
  say();
  btn.addEventListener('click', () => {
    state.on = !state.on;
    try { if (state.on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch { /* as above */ }
    say();
    onChange();
  });
  return state;
}

/**
 * The index of the practice areas: number, name, how many projects. It stands with the chapter's title in the
 * start corner, clear of the signs. Rows are buttons (they move the page, they don't leave it); the sign itself
 * stays the link to the area's projects. Returns the buttons, in order.
 */
function buildIndex(areas, signs, onPick) {
  const inner = areas.querySelector('.street__inner');
  const title = areas.querySelector('.section__title');
  const legend = document.createElement('div');
  legend.className = 'street__legend';
  const list = document.createElement('ol');
  list.className = 'lanes';
  list.setAttribute('aria-label', 'תחומי הפעילות: מעבר לשלט');
  const cell = (cls, text, hide) => {
    const el = document.createElement('span');
    el.className = cls;
    el.textContent = text;
    if (hide) el.setAttribute('aria-hidden', 'true');
    return el;
  };
  const rows = signs.map((li, i) => {
    const row = document.createElement('li');
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'lanes__go';
    go.append(
      cell('lanes__n', String(i + 1).padStart(2, '0'), true),
      cell('lanes__name', li.querySelector('.domain__name')?.textContent.trim() || ''),
      cell('lanes__count', li.dataset.count || '', true),
    );
    go.addEventListener('click', () => onPick(i));
    row.append(go);
    list.append(row);
    return go;
  });
  const chapter = inner.querySelector(':scope > .chapter-n');
  if (chapter) legend.append(chapter);
  if (title) legend.append(title);
  legend.append(list);
  inner.prepend(legend);
  return rows;
}
