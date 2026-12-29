/**
 * The drive (docs/home-scroll-story.md): the home page as one journey with the map pinned behind it.
 *
 * At the top the visitor has the map. The first wheel or swipe down takes the camera from them and the scroll
 * moves it from then on; scrolling back to the top lands it exactly where they left it and hands it back.
 *
 * Chapter 1, the whole country: the camera rises straight up from Gush Dan until all of Israel stands on the map's side
 * of the window, upright and north up as on the wall,
 * every project's sign draws itself, rippling out from where the camera stood, the figures count with them,
 * and the legend reads in beats: one sentence of the headline at a time, alone on the line, with its own paragraph.
 *
 * Chapter 2, the build: the camera dives into one real plan and LOG's four steps happen on it. The boundary
 * draws itself as a whole works line; the site fills; the buildings standing inside it (OpenStreetMap's, as on the
 * rest of the map) rise again floor by floor; the camera turns round the site. The plan's figures and
 * the way to its page stand with the text of the step they belong to: nothing is written on the map.
 *
 * Only loaded with WebGL and with motion allowed (hero.js). Without it both chapters are ordinary sections.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { toLocal } from '../hero/geo.js';
import { FILL, extent, staysOpen } from '../hero/plan.js';
import { initSmooth } from '../smooth.js';
import { breathe } from '../breathe.js';
import { T, EASE } from '../motion-values.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

// Israel upright, north up, on the side of the window the map already has: the motto stands beside it, never on it.
const WIDE = { tx: 14000, tz: -13000, radius: 650000, phi: 0.3, theta: 0 };
// Phones stand the country in the band between the header and the legend.
const TALL = { tx: 6000, tz: 8000, radius: 640000, phi: 0.36, theta: 0 };
const phone = matchMedia('(max-width: 760px)');
// How far a drag may take the middle of the picture: Metula to Eilat, the sea's edge to the Golan (local x/z, north west and south east).
const LAND = [toLocal(34.2, 33.35), toLocal(35.95, 29.45)];
const DRIFT = 0.06; // the camera keeps coming down this share of its height while the chapter reads: north stays up

// Chapter 1 beats, as its scroll progress 0 → 1.
const AT = {
  ui: [0, 0.05],        // the map's tools fade
  rise: [0, 0.34],      // the camera climbs to the country while the legend scrolls in
  beacons: [0.3, 0.6],  // projects light up, the figures count with them
  sheet: [0.13, 0.31],  // the sheet draws itself as it comes on screen: line, hair, then the dot
  beats: [0.3, 1],      // the paragraphs take turns across this stretch, one beat each
};
const BEAT_IN = 0.045, BEAT_OUT = 0.035; // how long a paragraph takes to arrive and to leave, in chapter progress

// Chapter 2 beats. The first fifth is the flight in, while the chapter scrolls up; then one step per fifth.
const BUILD = {
  fly: [0, 0.2],
  steps: [[0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1]],
  draw: [0.23, 0.36],   // 1. the boundary draws itself
  fill: [0.42, 0.5],    // 2. the site fills
  rise: [0.62, 0.78],   // 3. the buildings rise floor by floor
  lede: [0.9, 0.96],
};
const RISE_TOP = 320; // scene metres: the tile worker scales heights 1.9×, so this clears any tower
const FLOOR = 6;      // one floor (3.2 m) in scene metres: the rise steps by it
const MAX_SITE = 3e6; // the default plan must be a neighbourhood, not a region (m²)

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const span = ([a, b], p) => clamp01((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
/** 0 → 1 with a small overshoot before it settles: how the dot lands. */
const back = (t) => { const c = 1.7, x = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * x * x * x + c * x * x; };
/** Write a style only when it changes: most frames of a scroll leave most of the page as it was. */
const put = (el, prop, value) => { if (el && el[`_${prop}`] !== value) { el[`_${prop}`] = value; el.style[prop] = value; } };
/** The same for a custom property. */
const mark = (el, name, value) => { if (el[`_${name}`] !== value) { el[`_${name}`] = value; el.style.setProperty(name, value); } };
/** The same for a piece of text: replacing a text node lays its line out again, even with the same words. */
const say = (el, text) => { if (el._text !== text) { el._text = text; el.textContent = text; } };
const turn = (from, to) => { const d = to - from; return Math.atan2(Math.sin(d), Math.cos(d)); };
const fmt = new Intl.NumberFormat('he-IL');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** How far the picture slides to the end side while the country stands beside the motto, as a share of the width. */
const countryShift = () => (innerWidth > 1000 ? Math.min(940, Math.max(520, innerWidth * 0.46)) / 2 / innerWidth : 0);

/**
 * A flight between two views: radius in log space, and the target follows the radius so the place under the
 * camera holds still while it climbs (or comes down) and only slides while far out.
 */
function fly(a, b, t) {
  const radius = Math.exp(lerp(Math.log(a.radius), Math.log(b.radius), t));
  const k = a.radius === b.radius ? t : clamp01((radius - a.radius) / (b.radius - a.radius));
  return { tx: lerp(a.tx, b.tx, k), tz: lerp(a.tz, b.tz, k), radius, phi: lerp(a.phi, b.phi, t), theta: a.theta + turn(a.theta, b.theta) * t };
}

export async function initDrive(hero, map, features) {
  const { scene, points } = map;
  const drive = document.getElementById('drive');
  const chapter = drive?.querySelector('.drive-country');
  if (!drive || !chapter) return;

  const root = document.documentElement;
  root.classList.add('drive-on');
  initSmooth(); // motion.js has usually started it already

  const tools = [...hero.querySelectorAll('.hero-areas, .hero-bar, .hero-next')];
  const inner = chapter.querySelector('.drive-country__inner');
  const title = chapter.querySelector('.section__title');
  const prose = chapter.querySelector('.section__prose');
  const figureList = chapter.querySelector('.drive-figures');
  const figures = [...chapter.querySelectorAll('.drive-figures dd[data-count]')].map((dd) => ({ dd, n: Number(dd.dataset.count) }));

  const home = scene.homeView();
  const country = () => (phone.matches ? TALL : WIDE).radius;
  scene.setBeacons(points, home.tx, home.tz, country());
  phone.addEventListener('change', () => scene.setBeacons(points, home.tx, home.tz, country()));

  // The legend reads in beats, and each beat has the reader's whole attention: one sentence of the headline
  // ("מתכננים." "מחברים." "מובילים.") stands alone on the line, large, over its own paragraph. The sentences that
  // wait and the ones already read are out of sight under the line, never dimmed beside the one being read. That
  // needs a sentence for every paragraph; when the counts don't match, the whole headline stands with all of them.
  // Sentences and paragraphs leave by opacity only, so a screen reader still has all of them.
  const paras = [...prose.querySelectorAll('p')];
  const beats = Math.max(1, paras.length);
  const words = SplitText.create(title, { type: 'words' }).words.filter((w) => !w.closest('.shield') && !w.closest('.period'));
  const sentences = [];
  for (const w of words) {
    const open = sentences.at(-1);
    if (open && !open.done) open.words.push(w); else sentences.push({ words: [w], done: false });
    if (/[.!?]$/.test(w.textContent.trim())) sentences.at(-1).done = true;
  }
  const beatAt = (i) => lerp(AT.beats[0], AT.beats[1], i / beats);
  // One slot per sentence, all in the same place on the line (drive.css). A sentence alone on screen is a headline
  // of its own, so each closes on the orange period, as the last one already does.
  const slots = sentences.length === beats && beats > 1 ? sentences.map(({ words: own }) => {
    const top = (n) => (n.parentNode === title ? n : top(n.parentNode));
    const nodes = [...new Set(own.map(top))];
    const slot = document.createElement('span');
    slot.className = 'motto-beat';
    nodes[0].before(slot);
    slot.append(...nodes);
    const last = own.at(-1);
    if (!slot.querySelector('.period--dot') && last.childElementCount === 0 && /\.$/.test(last.textContent.trim())) {
      last.textContent = last.textContent.trim().slice(0, -1);
      const period = document.createElement('span');
      period.className = 'period period--dot';
      period.textContent = '.';
      last.append(period);
    }
    return slot;
  }) : null;
  if (slots) chapter.classList.add('is-beats');
  // The opener's pieces (front-page.php, drive.css).
  const sheet = {
    h: chapter.querySelector('.sheet-cross__h'), v: chapter.querySelector('.sheet-cross__v'), dot: chapter.querySelector('.sheet-cross__dot'),
    periods: [...title.querySelectorAll('.period--dot')],
  };
  // The map's city names step out from under the legend while it reads (map3d.js fades the ones under it).
  const mapLabels = hero.querySelector('.hero-labels');

  await breathe(); // two chapters, two pieces of work
  const build = buildChapter(drive.querySelector('.drive-build'), scene, features, hero);

  dispatchEvent(new Event('resize')); // the chapters just grew: the lane line and the triggers measure again

  let from = null; // the view the visitor left, while the scroll holds the camera
  let slid = { shift: 0, lift: 0 }; // and how far the picture was slid
  let p1 = 0, p2 = 0;

  function take() {
    from = scene.hold();
    slid = { shift: scene.shift(), lift: scene.lift() };
    map.park(); // a project that was open lets go
    hero.classList.add('is-driving');
    document.body.classList.remove('at-map'); // the phones' lane-split bar comes back
    tools.forEach((el) => (el.inert = true));
    document.activeElement?.closest?.('.hero') && document.activeElement.blur();
  }
  function giveBack() {
    gsap.killTweensOf(pull);
    Object.assign(pull, { x: 0, z: 0 });
    hand = null;
    scene.setView(from);
    from = null;
    scene.setShift(slid.shift, slid.lift);
    map.unpark(scene.release());
    hero.classList.remove('is-driving');
    document.body.classList.add('at-map');
    tools.forEach((el) => (el.inert = false));
  }

  /** Chapter 1's camera at progress p: from the visitor's view up to the country, then slowly nearer. */
  function countryView(p) {
    const C = phone.matches ? TALL : WIDE;
    const v = fly(from, C, ease(span(AT.rise, p)));
    v.radius *= 1 - DRIFT * span([AT.rise[1], 1], p);
    return v;
  }

  /*
   * The map answers the hand here too (LOG, 27.12.2026: down to Eilat). The scroll keeps the camera, and a drag moves the
   * picture off its place; the page scrolling on brings it back, so the story is always read over the view it was made for.
   */
  const pull = { x: 0, z: 0, at: 0 }; // metres off the scroll's view, and where on the page it was pulled
  const goal = { x: 0, z: 0 };
  let hand = null;
  const held = () => 1 - ease(span([0.02, 0.2], Math.abs(p1 + p2 - pull.at)));
  function grab(x, y) {
    const k = held(); // what the scroll has already taken back stays taken
    gsap.killTweensOf(pull);
    pull.x *= k; pull.z *= k; pull.at = p1 + p2;
    Object.assign(goal, { x: pull.x, z: pull.z });
    hand = { x, y };
  }
  function drag(x, y) {
    const v = scene.view(), m = (2 * v.radius * Math.tan((scene.camera.fov * Math.PI) / 360)) / innerHeight; // metres to a pixel
    const right = (hand.x - x) * m, down = ((hand.y - y) * m) / Math.max(0.35, Math.cos(v.phi)), cos = Math.cos(v.theta), sin = Math.sin(v.theta);
    const base = scrolled(), [w, n] = LAND[0], [e, so] = LAND[1];
    // The middle of the picture never leaves the country, so nobody is lost at sea.
    goal.x = Math.min(e, Math.max(w, base.tx + goal.x + right * cos + down * sin)) - base.tx;
    goal.z = Math.min(so, Math.max(n, base.tz + goal.z - right * sin + down * cos)) - base.tz;
    hand = { x, y };
    gsap.to(pull, { x: goal.x, z: goal.z, duration: T.land, ease: EASE.out, overwrite: true, onUpdate: update });
  }
  const stage = hero.querySelector('.hero-stage');
  stage.addEventListener('pointerdown', (e) => {
    if (!from || e.pointerType === 'touch' || e.button) return;
    e.preventDefault(); // never a selection of the words over the map
    stage.setPointerCapture(e.pointerId);
    grab(e.clientX, e.clientY);
  });
  stage.addEventListener('pointermove', (e) => { if (hand && e.pointerType !== 'touch') drag(e.clientX, e.clientY); });
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, (e) => { if (e.pointerType !== 'touch') hand = null; });
  // One finger is the page's; two hold the map, as on its first screen.
  const middle = ([a, b]) => [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2];
  hero.addEventListener('touchstart', (e) => { if (from && e.touches.length === 2) grab(...middle(e.touches)); else hand = null; }, { passive: true });
  hero.addEventListener('touchmove', (e) => {
    if (!from || !hand || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    drag(...middle(e.touches));
  }, { passive: false });
  for (const end of ['touchend', 'touchcancel']) hero.addEventListener(end, () => { hand = null; });

  /** The camera as the scroll has it. */
  const scrolled = () => (build && p2 > 0 ? build.view(countryView(1), p2) : countryView(p1));

  function update() {
    if (p1 > 0.001 && !from) take();
    else if (p1 <= 0.001 && from) giveBack();

    const shown = (1 - span(AT.ui, p1)).toFixed(3);
    tools.forEach((el) => put(el, 'opacity', shown));

    if (from) {
      const v = scrolled(), pulled = held();
      v.tx += pull.x * pulled; v.tz += pull.z * pulled;
      scene.setView(v);
      // The country stands on the end side of the window, the words on the start side; under 1000px it stays centred.
      const k = ease(span(AT.rise, p1));
      if (p2 <= 0) scene.setShift(lerp(slid.shift, countryShift(), k), slid.lift * (1 - k));
    }
    build?.render(p2, p1);

    const lit = span(AT.beacons, p1) * (1 - span([0.04, 0.14], p2));
    scene.lightBeacons(lit);
    for (const { dd, n } of figures) say(dd, fmt.format(Math.round(n * span(AT.beacons, p1))));
    put(figureList, 'opacity', span([AT.beacons[0], AT.beacons[0] + 0.05], p1).toFixed(3)); // they come in already counting: no zeros on screen

    // The scrim leaves with its chapter: by the time the legend has scrolled off, the next chapter's has taken over.
    const scrim = (span([0.12, 0.34], p1) * (1 - span([0.02, 0.16], p2))).toFixed(3);
    if (scrim !== inner._scrim) { inner._scrim = scrim; inner.style.setProperty('--scrim', scrim); }
    read(p1);
  }

  /** The beats at chapter progress p: one paragraph on screen, and over it the one sentence of the headline it belongs to. */
  function read(p) {
    paras.forEach((el, i) => {
      const a = beatAt(i), b = beatAt(i + 1);
      const inn = ease(span([a, a + BEAT_IN], p));
      const out = i < beats - 1 ? ease(span([b - BEAT_OUT, b], p)) : 0;
      put(el, 'opacity', (inn * (1 - out)).toFixed(3));
      put(el, 'transform', `translateY(${((1 - inn) * 22 - out * 16).toFixed(1)}px)`);
    });
    // The motto: the first sentence comes up onto the line with the sheet. At the end of its beat it sinks back
    // under the line and the next one rises in its place, so there is never more than one to read.
    const rise = ease(span([AT.sheet[0], AT.sheet[0] + 0.1], p));
    if (slots) {
      slots.forEach((el, i) => {
        const a = beatAt(i), b = beatAt(i + 1);
        const inn = i ? ease(span([a, a + BEAT_IN], p)) : rise;
        const out = i < beats - 1 ? ease(span([b - BEAT_OUT, b], p)) : 0;
        const under = 1 - inn + out; // how far under the line: 0 standing on it, 1 gone
        put(el, 'transform', `translateY(${(under * 1.15).toFixed(3)}em)`);
        put(el, 'opacity', under >= 1 ? '0' : '1');
      });
    } else {
      const y = `translateY(${((1 - rise) * 0.55).toFixed(3)}em)`;
      for (const w of words) { put(w, 'opacity', rise.toFixed(3)); put(w, 'transform', y); }
    }
    // The city names under the legend leave as it arrives and come back when it has gone.
    if (mapLabels) mapLabels.veil = span(AT.sheet, p) * (1 - span([0.02, 0.12], p2));
    // The sheet draws itself the way the book's lines do: the line from the start side, the hair down between
    // the text and the figures, and the dot where they meet last, landing with a small overshoot. Each piece is
    // written on its own element, and only when its value changes: a custom property on the chapter would
    // restyle everything inside it on every frame of the scroll.
    const draw = ease(span(AT.sheet, p)).toFixed(3);
    const land = back(span([AT.sheet[1] - 0.03, AT.sheet[1] + 0.07], p)).toFixed(3);
    put(sheet.h, 'transform', `scaleX(${draw})`);
    put(sheet.v, 'transform', `scaleY(${draw})`);
    put(sheet.dot, 'scale', land);
    for (const period of sheet.periods) put(period, 'scale', land);
  }

  const track = (el, set) => ScrollTrigger.create({
    trigger: el, start: 'top bottom', end: 'bottom bottom',
    onUpdate: (self) => { set(self.progress); update(); },
    onRefresh: (self) => { set(self.progress); update(); },
  });
  track(chapter, (p) => { p1 = p; if (p > 0.5) build?.preload(); });
  if (build) track(build.el, (p) => { p2 = p; });
  ScrollTrigger.refresh();
}

/**
 * Chapter 2. Finds the plan (the editor's choice, or the most housing units on up to 3 km²), lays it into the
 * scene, builds the overlay, and returns view(start, q) for the camera and render(q) for everything else.
 * Returns null, leaving the section as plain "how we work", when no plan has a boundary to build on.
 */
function buildChapter(el, scene, features, hero) {
  if (!el) return null;
  const f = pickPlan(features, Number(el.dataset.project) || 0);
  if (!f) return null;
  const open = scene.siteOf(); // a link or a way back may have opened a project on the map already
  const site = scene.setSite(f.properties.boundary);
  if (open) scene.setSite(open);
  if (!site) return null;
  el.classList.add('is-live');

  const p = f.properties;
  const projectsUrl = hero.querySelector('.hero-drawer')?.dataset.projects || '/projects/';
  const href = p.page && p.url ? p.url : `${projectsUrl}?view=map&p=${encodeURIComponent(decodeURIComponent(p.slug || ''))}`;

  const innerEl = el.querySelector('.drive-build__inner');
  const projectLine = el.querySelector('.build-project');
  projectLine.innerHTML = `על תכנית אמיתית: <a href="${esc(href)}"><strong>${esc(p.title)}</strong></a>${p.city ? `, ${esc(p.city)}` : ''}`;
  projectLine.hidden = false;
  const steps = [...el.querySelectorAll('.process li')];
  // Step 3 raises the buildings standing in the plan area today (OpenStreetMap's), not the plan's own massing.
  const note = document.createElement('p');
  note.className = 'build-note';
  const standing = '<b>המחשה:</b> הבניינים שעומדים היום בתחום התכנית, לא הבינוי שהיא מציעה.';
  note.innerHTML = standing;
  steps[2]?.append(note);
  // The plan's figures stand with the text, never on the map: its area with the step that draws it, its housing
  // and the way to its page with the last one. Its real stage is on that page: a second progress line beside the
  // rail, usually at another step, read as a contradiction.
  const dunam = Number(p.dunam) || null;
  const figure = (n, unit) => `<p class="build-figure"><b>${fmt.format(n)}</b> ${unit}</p>`;
  if (dunam) steps[1]?.insertAdjacentHTML('beforeend', figure(dunam, 'דונם בתחום התכנית'));
  steps[3]?.insertAdjacentHTML('beforeend', `
    <div class="build-facts">
      ${Number(p.units) ? figure(Number(p.units), 'יחידות דיור') : ''}
      <p class="link-row"><a href="${esc(href)}">${p.page ? 'לעמוד הפרויקט' : 'התכנית במפת הפרויקטים'}</a></p>
    </div>`);
  const lede = el.querySelector('.section__lede');

  // The rail: the four steps as numbers on one line along the bottom, lit as far as the work has come. It only keeps
  // the place. The step's name and sentence are said once, under the title, so the rail carries no names and is
  // hidden from assistive tech: the list is the content.
  const rail = document.createElement('ol');
  rail.className = 'build-rail';
  rail.setAttribute('aria-hidden', 'true');
  const stops = steps.map((li, i) => {
    const stop = document.createElement('li');
    const n = document.createElement('span');
    n.className = 'build-rail__n';
    n.textContent = String(i + 1).padStart(2, '0');
    stop.append(n);
    rail.append(stop);
    return { stop, state: '' };
  });
  innerEl.append(rail);

  // The title comes up onto the page word by word as the chapter arrives, and its orange period lands last.
  const title = el.querySelector('.section__title');
  if (title) {
    const split = SplitText.create(title, { type: 'words' });
    const dot = title.querySelector('.period--dot');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' } });
    tl.from(split.words.filter((w) => !w.closest('.period')), { yPercent: 70, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out' });
    if (dot) tl.from(dot, { scale: 0, transformOrigin: '50% 80%', duration: T.land, ease: EASE.land }, '-=0.55');
    const more = [el.querySelector('.chapter-n'), projectLine].filter(Boolean);
    tl.from(more, { opacity: 0, y: 12, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 0.15);
  }

  const box = { shift: 0.13 };
  // How far the picture slides off the text's side: half the share of the window the title and the steps take, so
  // the plan sits in the middle of what is left. A narrow window, where the text takes more, slides it further.
  const texts = [title, ...steps.flatMap((li) => [...li.children])].filter(Boolean);
  new ResizeObserver(() => {
    const edge = Math.min(...texts.map((t) => t.getBoundingClientRect().left).filter((x) => x > 0));
    box.shift = Number.isFinite(edge) ? Math.min(0.24, Math.max(0.13, (innerWidth - edge) / (2 * innerWidth))) : 0.13;
  }).observe(innerEl);

  let preloaded = false;
  const preload = () => { if (!preloaded) { preloaded = true; scene.preload(site.cx, site.cz); } };
  // Open ground gets its blocks in thin lines, as on the map (hero/massing.js), and the note says which are which.
  const { box: ground } = extent(p.boundary);
  function settle() {
    if (!scene.coverSite(ground, far()) || staysOpen(p)) return;
    scene.planOpenGround().then((any) => { note.innerHTML = any ? '<b>המחשה:</b> הבינוי המוצע מצויר בקווים דקים, לא לפי מסמכי התכנית.' : standing; });
  }

  /** The camera: fly in from the country, then a short path round the site, a beat per step. */
  const lens = 2 * Math.tan((scene.camera.fov * Math.PI) / 360);
  // The whole plan, clear of the rail under it; in an upright window its width decides, with a little air on both sides.
  const far = () => Math.min(9000, Math.max(1400, site.span * Math.max(2.1, innerHeight / (innerWidth * lens * 0.78))));
  function view(start, q) {
    const R = far();
    const theta0 = start.theta + 0.3;
    const keys = [
      [0.2, { tx: site.cx, tz: site.cz, radius: R, phi: 0.92, theta: theta0 }],
      [0.4, { tx: site.cx, tz: site.cz, radius: R * 0.96, phi: 0.88, theta: theta0 + 0.1 }],
      [0.6, { tx: site.cx, tz: site.cz, radius: R * 1.06, phi: 0.76, theta: theta0 + 0.2 }],
      [0.8, { tx: site.cx, tz: site.cz, radius: R * 0.88, phi: 1.02, theta: theta0 + 0.36 }],
      [1, { tx: site.cx, tz: site.cz, radius: R * 0.94, phi: 0.98, theta: theta0 + 1.25 }],
    ];
    if (q <= keys[0][0]) return fly(start, keys[0][1], ease(span(BUILD.fly, q)));
    let i = 1;
    while (i < keys.length - 1 && q > keys[i][0]) i++;
    const [qa, a] = keys[i - 1], [qb, b] = keys[i];
    const t = ease(span([qa, qb], q));
    return { tx: a.tx, tz: a.tz, radius: lerp(a.radius, b.radius, t), phi: lerp(a.phi, b.phi, t), theta: lerp(a.theta, b.theta, t) };
  }

  let wasOnSite = false, wasLive = false;
  function render(q) {
    const live = q > 0;
    const mine = live || wasLive; // before and after its own stretch the scene belongs to the map, or to the project open on it
    if (!live && wasLive) scene.leaveSite();
    if (live) {
      preload();
      const other = scene.siteOf() !== f.properties.boundary; // the map may have opened another project
      if (other) scene.setSite(f.properties.boundary);
      if (other || !wasLive) settle();
      // From the country's share of the window to this chapter's.
      const t = ease(span(BUILD.fly, q));
      if (phone.matches) scene.setShift(0, 0.08 * t); else scene.setShift(lerp(countryShift(), box.shift, t), 0.05 * t); // and up a little, off the rail and a phone's text
    }
    wasLive = live;
    if (mine) scene.showPlans(!live);
    // A phone's hero keeps a night over the top half for its headline; here it lay over the plan (hero.css lifts it,
    // once the flight in is over and the chapter stands on its own night).
    const onSite = q >= BUILD.steps[0][0];
    if (onSite !== wasOnSite) { wasOnSite = onSite; hero.classList.toggle('is-site', onSite); }
    const risen = span(BUILD.rise, q);
    const h = risen >= 1 ? 1e5 : Math.floor((RISE_TOP * ease(risen)) / FLOOR) * FLOOR;
    if (mine) scene.site({
      on: live,
      draw: span(BUILD.draw, q),
      fill: FILL * span(BUILD.fill, q), // orange glass, the streets showing through
      rise: h,
      dim: span([0.1, 0.22], q), // the city around goes quiet: no orange outside the plan
      tint: span([BUILD.rise[0], BUILD.rise[0] + 0.05], q),
    });

    mark(innerEl, '--scrim', span([0.08, 0.2], q).toFixed(3));
    // Night falls over the site as the chapter ends, so the map hands over to the next chapter at night without a cut, and
    // stops drawing once the night is whole.
    const fall = ease(span([0.93, 1], q));
    mark(innerEl, '--fall', fall.toFixed(3));
    scene.cover(live && fall > 0.995);

    // One step at a time, under the title: it comes up into place and leaves upwards before the next arrives, the
    // way the paragraphs of the chapter before it do. Nothing of the other three steps is on screen.
    steps.forEach((li, i) => {
      const [a, b] = BUILD.steps[i];
      const inn = ease(span([a, a + 0.035], q));
      const out = i < steps.length - 1 ? ease(span([b - 0.03, b], q)) : 0;
      const o = inn * (1 - out);
      put(li, 'opacity', o.toFixed(3));
      put(li, 'visibility', o > 0.001 ? 'visible' : 'hidden');
      put(li, 'transform', `translateY(${((1 - inn) * 22 - out * 16).toFixed(1)}px)`);
    });
    put(lede, 'opacity', span(BUILD.lede, q).toFixed(3));
    // The rail: the orange grows along the axis with the scroll, a step's stretch for every step.
    let gone = 0;
    stops.forEach((s, i) => {
      const [a, b] = BUILD.steps[i];
      gone += span([a, b], q) / stops.length;
      const state = q >= b ? 'is-done' : q >= a ? 'is-now' : '';
      if (state !== s.state) { s.stop.className = state; s.state = state; }
    });
    mark(rail, '--p', gone.toFixed(4));
    put(rail, 'opacity', span([0.1, 0.2], q).toFixed(3));
  }

  return { el, view, render, preload };
}

/** The editor's plan if it has a boundary; otherwise the most housing units among plans of up to 3 km². */
function pickPlan(features, id) {
  const usable = features.filter((f) => f.properties.boundary && f.geometry && !f.properties.national);
  if (id) {
    const chosen = usable.find((f) => f.id === id);
    if (chosen) return chosen;
  }
  const area = (b) => {
    const polys = b.type === 'Polygon' ? [b.coordinates] : b.type === 'MultiPolygon' ? b.coordinates : [];
    let a = 0;
    for (const poly of polys) {
      const r = poly[0].map(([lng, lat]) => toLocal(lng, lat));
      for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    }
    return Math.abs(a) / 2;
  };
  return usable
    .filter((f) => area(f.properties.boundary) <= MAX_SITE)
    .sort((a, b) => (Number(b.properties.units) || 0) - (Number(a.properties.units) || 0))[0] || null;
}
