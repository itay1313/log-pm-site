/**
 * The road (docs/home-scroll-story.md, chapters 3 and 4): after the map, the drive goes on along a straight city road.
 *
 * Chapter 3: a drive down it. The road is a live scene (road-scene.js): houses, shops, trees and lamps on both sides,
 * traffic, and it runs forward with the scroll. Before every side street hangs a sign with one practice area on it, on
 * an arm from the pavement. The drive slows as it comes to a sign, so the sign stands at reading size for most of its
 * stretch of scroll, and hurries on to the next. Each sign is the area's link to its projects. In the corner stands the
 * index: every area with its count, the one at hand marked. A row drives to its sign, so a visitor sees all the areas at
 * once and can skip to the one they came for.
 *
 * Chapter 4: the last sign, on the start side, is the control company's. Its face fades, and the window it leaves opens
 * until the control company's world fills the screen. The world is the country in dots: as the
 * window opens the legend rises, the scan goes down over the dots and lights them, the three roles are laid along one
 * thin line, and the orange dot lands on the last of them.
 *
 * The signs are the page's own list, hung in the scene's perspective: they stand at a place on the road, in metres, so
 * they are text, links and focus stops wherever the drive is. It runs where motion is allowed (main.js); without it the
 * chapters read as rows and a night band under a still of the same road.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EYE, STEP, POST } from './road-plan.js';
import { initScan } from '../control/scan.js';
import { night } from './night.js';

gsap.registerPlugin(ScrollTrigger);

const STAY = 0.17;   // how much of the way between two signs, on each side of one, is spent standing with it
const SIGN = 7;      // metres: how wide a sign is,
const CLEAR = 5;     // and how high over the road it hangs
const FIRST = 0.3;   // the first sign is reached this many signs after the road fills the screen (plus --lead)
const DOWN = 1.05;   // and the way to it takes this many
const PULL = 11;     // how firmly the drive follows the hand: it sets out and comes to rest softly, about a fifth of a second behind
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
  const canvas = stage?.querySelector('canvas');
  if (!square || !canvas) return;
  let road = null;  // the live scene, once it is loaded; until then, and where there is no WebGL, its still
  let clock = 0;    // the traffic's time: it stops with the button
  html.classList.add('street-on'); // main.js has usually done it already

  const signs = areas ? [...areas.querySelectorAll('.domain')] : [];
  const n = signs.length;
  if (areas) areas.style.setProperty('--n', n);
  const rows = n ? buildIndex(areas, signs, (i) => driveTo(i, false)) : [];
  const corner = areas?.querySelector('.street__legend'); // the title and the index

  const lastSign = square.querySelector('.square-sign');
  const world = square.querySelector('.square-world');
  const body = square.querySelector('.square-world__body');
  let scan = null; // the country in dots, on the start of the control company's own drawing
  const roles = square.querySelector('.square-roles');
  // The window keeps the sign's keyline while it opens.
  const frame = document.createElement('span');
  frame.className = 'square-frame';
  frame.setAttribute('aria-hidden', 'true');
  square.querySelector('.square__inner').append(frame);

  /* ---------------------------------------------------------------- the lens: where the road runs to, and what is where in the window */

  const header = document.querySelector('.site-header');
  let W = 1, H = 1, end = [0, 0]; // the window, and the point in it the road runs to
  let lens = 1, stand = 15;       // the lens in px (a metre at a metre), and how far before a sign the drive slows, in metres
  let lead = 0, first = FIRST;    // --lead (drive.css): road before the first sign, while the chapter above is still lifting off
  let plates = [];                // where each sign is read: { w, h, x, y }, its own size and its middle

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    lead = areas ? parseFloat(getComputedStyle(areas).getPropertyValue('--lead')) || 0 : 0;
    first = FIRST + lead;
    const small = phone.matches, top = (header?.getBoundingClientRect().bottom || 84) + (small ? 60 : 16); // on a phone the pause button stands under the header
    end = [W * 0.5, H * (small ? 0.42 : 0.49)];
    lens = H * (W < H * 0.9 ? 0.62 : W < H * 1.3 ? 0.85 : 1.1); // a narrow window takes a wider lens, or it would see no houses
    const links = [...signs.map((li) => li.querySelector('.domain__link')), lastSign];
    stand = (lens * SIGN) / (links[0].offsetWidth || 400);
    const metre = lens / stand; // in px, at a sign
    // A practice area's sign hangs over the end side of the road, the control company's over the other.
    plates = links.map((el, i) => {
      const w = el.offsetWidth || 1, h = el.offsetHeight || 1, side = i === n ? 1 : -1;
      const x = small ? W / 2 : i === n ? W * 0.72 : Math.max(W * 0.3, w / 2 + 40);
      const y = Math.max(top + h / 2, end[1] - (CLEAR - EYE) * metre - h / 2);
      return { w, h, x, y, side };
    });
    if (!road) return;
    // The steel that carries them is in the scene, so a car or a tree in front hides it and the wet road mirrors it.
    road.posts(plates.map(({ w, h, x, y, side }) => ({ post: side * POST, from: (x - w / 2 - W / 2) / metre, to: (x + w / 2 - W / 2) / metre, foot: EYE + (end[1] - y - h / 2) / metre, tall: h / metre })));
    road.size(W, H, lens, end[1]);
  }

  /** The drive at u: with sign i when u is i. It never quite stops: with a sign it still rolls closer. */
  function drive(u) {
    if (u < 0) return lerp(-1.5, 0, glide(span([-DOWN, -STAY], u))) + roll(u);
    const i = Math.min(n, Math.floor(u));
    return i + (i === n ? 0 : glide(span([STAY, 1 - STAY], u - i))) + roll(u);
  }
  const roll = (u) => Math.sin(2 * Math.PI * u) * 0.018;

  /* ---------------------------------------------------------------- drawing it */

  let u = -2, r = 0;      // where the scroll says the drive is: along the signs, and through the square's chapter
  let felt = null, push = 0; // where it has got to, and how fast: a wheel moves in steps, a drive doesn't
  let was = null, wide = 1;  // the lens opens a little with the speed, and closes again as the drive comes to a sign
  let cur = -1, clear = 1; // the row that is marked; how much of the last sign's face is left
  const aim = () => (n ? (u < n - 1 + STAY ? u : lerp(n - 1 + STAY, n, span([0.05, 0.3], r))) : lerp(-DOWN, 0, span([0, 0.3], r)));

  /** Hang a sign over the road: at its side street, at its distance. `low` is how far its chapter still has to come up. */
  function hang(el, i, at, shown = 1, low = 0) {
    const { w, h, x, y } = plates[i], d = stand + STEP * (i - at);
    const k = (d > 0.5 ? stand / d : 40) / wide;
    const o = shown * span([0.09, 0.15], k) * (1 - span([1.7, 2.6], k));
    el.style.transform = `translate(${(end[0] + (x - end[0]) * k - (w * k) / 2).toFixed(1)}px, ${(end[1] + (y - end[1]) * k - (h * k) / 2 - low).toFixed(1)}px) scale(${Math.min(k, 6).toFixed(4)})`;
    el.style.opacity = o.toFixed(3); // opacity only: a sign out of sight must still take keyboard focus
    return o;
  }

  /** What the scene is shown with: the lamps come on as the road comes up into the window. */
  const view = (at, on = 0) => ({ z: stand - STEP * (at + on * 0.22), story: felt, lamps: n ? span([-first - 0.05, -first + 0.44], felt) : 1, wide, time: clock });
  function paint() {
    const at = drive(felt), open = ease(span([0.42, 0.74], r));
    if (drawn()) road?.draw(view(at, open)); // and on past the last sign as its window opens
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
    // Its orange line is the scroll's own: it runs along the row as what is planned at the sign goes up.
    if (cur >= 0) rows[cur].style.setProperty('--done', span([cur - 0.5, cur + 0.17], felt).toFixed(3));
    if (corner) {
      const o = 1 - span([n - 0.92, n - 0.42], u);
      corner.style.opacity = o.toFixed(3);
      corner.inert = o < 0.05;
    }

    // The square: the last sign comes up, its face fades, and the window it leaves opens on the control company's world.
    clear = 1 - span([0.36, 0.44], r);
    // Its chapter is still scrolling up over the road while the sign comes near, and the sign keeps to its post all the same.
    hang(lastSign, n, at, clear * span([0.02, 0.12], r), Math.max(0, innerHeight - r * (last4.end - last4.start)));
    lastSign.style.visibility = clear > 0.001 && r > 0.02 ? 'visible' : 'hidden'; // hidden, so its ring doesn't turn unseen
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
  const life = pauseButton(street, () => wake()); // the traffic going on by itself; the drive is the scroll's
  const covered = () => r > 0.8; // the control company's world lies over all of it
  const drawn = () => night.near && !covered(); // before the night the map is still on, and the road waits unseen under it
  function frameOf(time) {
    const real = last ? (time - last) / 1000 : 0, dt = Math.min(0.05, real || 0.016), target = aim();
    last = time;
    if (life.on) clock += dt;
    if (felt === null || Math.abs(target - felt) > 1.5) { felt = target; push = 0; }
    else { // a spring that never swings past where it is going
      const off = felt - target, q = (push + PULL * off) * dt, e = Math.exp(-PULL * dt);
      felt = target + (off + q) * e; push = (push - PULL * q) * e;
      if (Math.abs(target - felt) < 1e-4 && Math.abs(push) < 1e-3) { felt = target; push = 0; }
    }
    const at = drive(felt), pace = was === null ? 0 : Math.min(1, Math.abs(at - was) / dt / 0.9);
    was = at; wide += (1 + 0.07 * pace - wide) * (1 - Math.exp(-dt * 4)); if (pace === 0 && wide < 1.0005) wide = 1;
    if (road && real && drawn()) road.pace(real);
    paint();
    // At rest, with the traffic stopped or out of sight, there is nothing to draw until the page moves again.
    if (!seen || document.hidden || (felt === target && wide === 1 && (!life.on || !road || covered()))) { running = false; last = 0; } else requestAnimationFrame(frameOf);
  }
  function wake() { if (running || !seen || document.hidden) return; running = true; requestAnimationFrame(frameOf); }
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; street.classList.toggle('is-seen', seen); wake(); }).observe(street);
  // The road is built when it comes within reach, not before, and drawn once out of sight, so its first frame on screen is not its first.
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    scan = initScan(square);
    try {
      const { roadScene } = await import('./road-scene.js');
      const built = roadScene(canvas, signs.map((li) => li.dataset.area));
      built.size(W, H, lens, end[1]);
      await built.warm();
      road = built;
      measure();
      road.draw(view(drive(felt)));
      stage.classList.add('is-live');
      canvas.addEventListener('webglcontextlost', () => stage.classList.remove('is-live')); // a phone took the memory back: the still, until it returns
      canvas.addEventListener('webglcontextrestored', () => { stage.classList.add('is-live'); wake(); });
      wake();
    } catch (err) { console.warn('road:', err); } // no WebGL: the still stays under the signs
  }, { rootMargin: '250% 0px' });
  // Not while the page opens: with a visitor's first sign (a pointer, a finger, a key, the wheel), and in an idle moment
  // after it, so neither the opening nor the first scroll waits for the road to be built.
  const hints = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];
  // The still under it is fetched with the same sign: on a phone it is 100 KB the map would wait for (drive.css).
  const come = () => { stage.classList.add('is-near'); hints.forEach((type) => removeEventListener(type, come)); (window.requestIdleCallback || setTimeout)(() => near.observe(street), window.requestIdleCallback ? { timeout: 600 } : 60); };
  if (scrollY > 0 || location.hash) come(); else hints.forEach((type) => addEventListener(type, come, { passive: true }));

  /* ---------------------------------------------------------------- the scroll */

  // The drive starts as the road comes up from the bottom of the screen: the measure runs from there to the end of the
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

  // Keyboard: a sign or the control link that takes focus brings its moment of the road on screen.
  const scrollTo = (y, now) => {
    if (window.LOGlenis) window.LOGlenis.scrollTo(y, now ? { immediate: true } : { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: now ? 'auto' : 'smooth' });
  };
  const goTo = (trigger, progress) => scrollTo(trigger.start + (trigger.end - trigger.start) * progress, true);
  /** Stand with sign i: at once for the keyboard, as a short drive from the index. */
  function driveTo(i, now) {
    if (lane) scrollTo(lane.start + innerHeight + (i + first) * lap(lane), now);
  }
  signs.forEach((li, i) => li.querySelector('.domain__link')?.addEventListener('focus', () => driveTo(i, true)));
  body.querySelector('a')?.addEventListener('focus', () => goTo(last4, 0.9));

  measure();
  felt = aim();
  paint();
  dispatchEvent(new Event('resize')); // the chapters just grew: the triggers measure again
  ScrollTrigger.refresh();
}

/**
 * At rest the traffic goes on by itself, so it can be stopped: the same button, and the same remembered choice, as the
 * background videos (video-bg.js). Stopped, the road moves only with the scroll.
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
