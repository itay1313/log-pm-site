/**
 * The site's motion. Times, curves, distance and gaps come from motion-values.js, which the brand book shares.
 *
 * One idea: everything comes out of the line. It is laid first; what stands over it rises from it, what hangs under it comes
 * down from it, and the orange dot lands last. Things arrive once, in the order they are read, and what the window has
 * already passed simply stands there.
 * - A headline rises line by line inside masks. Lines and circles draw from the start side (lines/draw.js).
 * - Pictures unroll from their top edge while the picture itself settles; rows and words come up a little.
 * - A pointer and a finger get their answer in CSS (touch.css): a line is laid round a button, a word takes a step.
 * - One way between pages: a navy sheet rises with the next page's name on the thin line. That line stays where it is and
 *   becomes the next page's own; a name that is the next page's headline grows into it.
 *   From the map to a project it is the same sheet, over a camera that goes on down (leaveTo).
 * Reduced motion: this module never initialises, nothing moves and nothing is hidden (the menu opens without tweens).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initSmooth } from './smooth.js';
import { drawLines } from './lines/draw.js';
import { countUp } from './fx/count.js';
import { breathe } from './breathe.js';
import { T, EASE, RISE, START, step } from './motion-values.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function initMotion() {
  if (reduced()) return;
  document.documentElement.classList.add('js-motion');
  initSmooth();
  remeasure();
  pageCover();
  heroIntro();
  openers();
  await breathe(); // the opening is on its way; what stands further down is prepared after it
  sections();
  await breathe();
  drawLines();
  footer();
  sent();
}

/**
 * Scroll scenes measure where they start and end once; when the page grows after load (the map falling back to
 * its list, a late image, the drive's chapters switching on), they measure again.
 */
function remeasure() {
  let h = document.body.scrollHeight, t = 0;
  new ResizeObserver(() => {
    if (Math.abs(document.body.scrollHeight - h) < 2) return;
    h = document.body.scrollHeight;
    clearTimeout(t);
    t = setTimeout(() => ScrollTrigger.refresh(), 150);
  }).observe(document.body);
}

/**
 * Display headings rise line by line inside masks. Splits again when the
 * width changes. The first split waits for the webfonts: lines measured in the wider fallback break in the wrong places.
 * `trigger` holds the rise until that element comes into view.
 */
export function rise(el, { delay = 0, trigger = null } = {}) {
  if (!el) return null;
  gsap.set(el, { opacity: 0 }); // until it is split: a headline in the first window doesn't stand there and then go
  return document.fonts.ready.then(() => SplitText.create(el, {
    type: 'lines', mask: 'lines', autoSplit: true,
    onSplit(self) {
      gsap.set(el, { opacity: 1 });
      const tl = gsap.timeline({ delay, ...(trigger && { scrollTrigger: { trigger, start: START, once: true, onEnter: () => { el._came = performance.now(); } } }) });
      tl.from(self.lines, { yPercent: 112, duration: T.scene, stagger: step(self.lines.length), ease: EASE.out }, trigger ? 0.12 : 0); // under a section's line, which sets out first
      return tl;
    },
  }));
}

/* ---------------------------------------------------------------- home */

function heroIntro() {
  const hero = document.getElementById('hero');
  if (!hero) return;
  // On the first visit the roundabout opens the page (home/roundabout.js); the headline rises as its night lifts.
  if (document.documentElement.classList.contains('ra-intro')) {
    document.addEventListener('log:opened', () => heroIn(hero), { once: true });
  } else heroIn(hero);
}

/** The map's few tools come in from its own side, one after the other, while the camera is still on its way down. */
function heroIn(hero) {
  const tools = hero.querySelectorAll('.hero-panel, .hero-next');
  gsap.set(tools, { opacity: 1 });
  gsap.from(tools, { y: RISE, opacity: 0, duration: T.enter, stagger: step(tools.length), ease: EASE.out, delay: T.enter, clearProps: 'transform' });
  // Leaving the map is the drive's business (home/drive.js): it fades the tools as the camera is taken.
}

/* ---------------------------------------------------------------- inner pages */

/**
 * Bring large type out of a line: up from it when it stands over it, down from it when it hangs under it. The type moves
 * and its clip moves against it, so the edge it comes out of is the line itself and needs no box around it. `tail`: how far
 * a letter's leg may hang over the line, in px.
 */
function outOf(tl, el, line, at, tail = 0) {
  const a = el.getBoundingClientRect(), b = line.getBoundingClientRect(), h = Math.round(a.height);
  if (!h) return; // not shown at this width
  const up = a.top < b.top, gap = (up ? a.bottom - b.top : b.bottom - a.top) - tail;
  const clip = (d) => (up ? `inset(-20% -5% ${gap + d}px -5%)` : `inset(${gap + d}px -5% -20% -5%)`);
  tl.fromTo(el, { y: up ? h : -h, clipPath: clip(h) }, { y: 0, clipPath: clip(0), duration: T.scene, ease: EASE.out, clearProps: 'transform,clipPath' }, at);
}

/**
 * The page opener (template-parts/opener.php) draws itself the way the book's lines do: the line from the start
 * side, the hair down from it between the columns, the dot last with a small overshoot. The title and the page's
 * figure rise out of the line, the figure's word comes down out of it, and what is read under it follows. Coming from
 * another page the line already lies there (pageCover), so everything starts from it.
 */
function openers() {
  const { covered } = document.documentElement.dataset; // '1': the sheet lifts, 'line': its line stayed, 'name': its name stayed too
  const laid = covered === 'line' || covered === 'name';
  const wait = laid ? 0.3 : covered ? 0.4 : 0.1;
  for (const op of document.querySelectorAll('.opener')) {
    const q = (sel) => op.querySelector(sel);
    const [h, v, dot, place, title] = ['.opener__h', '.opener__v', '.opener__dot', '.opener__place > :is(img, video)', '.opener__title'].map(q);
    const quiet = [...op.querySelectorAll('.opener__n, .opener__word, .opener__count')];
    const rest = op.querySelectorAll('.opener__text > *, .opener__side > *, .opener__note, .opener__back');
    gsap.set([q('.opener__cross'), title, ...quiet, ...rest], { opacity: 1 });
    const tl = gsap.timeline({ delay: wait });
    if (!laid) tl.fromTo(h, { scaleX: 0 }, { scaleX: 1, duration: T.scene, ease: EASE.line }, 0);
    if (place) tl.fromTo(place, { scale: 1.06 }, { scale: 1, duration: 2 * T.scene, ease: EASE.out, clearProps: 'transform' }, 0);
    // The title is already set in its lines (inc/ink.php): each comes up onto its own foot. In a narrow window it is one piece.
    const lines = [...title.children];
    if (covered === 'name') gsap.set(title, { opacity: 0 }); // the sheet's name is on its way here (pageCover)
    else if (getComputedStyle(lines[0]).display === 'block') {
      gsap.set(lines, { clipPath: 'inset(-.2em -.1em -.22em)' });
      tl.fromTo(lines.map((l) => l.firstElementChild), { yPercent: 135 }, { yPercent: 0, duration: T.scene, stagger: step(lines.length), ease: EASE.out, clearProps: 'transform' }, 0.2)
        .set(lines, { clearProps: 'clipPath' });
    } else if (!h.offsetWidth) tl.fromTo(title, { opacity: 0, y: RISE }, { opacity: 1, y: 0, duration: T.enter, ease: EASE.out, clearProps: 'transform' }, 0.2); // its line is in the page's drawing
    else outOf(tl, title, h, 0.2, 0.1 * parseFloat(getComputedStyle(title).fontSize));
    for (const el of quiet) outOf(tl, el, h, el.matches('.opener__word') ? 0.42 : 0.3);
    if (rest.length) tl.fromTo(rest, { opacity: 0, y: -RISE }, { opacity: 1, y: 0, duration: T.enter, stagger: step(rest.length), ease: EASE.out, clearProps: 'transform' }, 0.5);
    tl.fromTo(v, { scaleY: 0 }, { scaleY: 1, duration: T.enter, ease: EASE.line }, 0.45)
      .fromTo(dot, { scale: 0 }, { scale: 1, duration: T.land, ease: EASE.land }, T.scene); // last: the two lines have met
  }
  // What stands under the opener is let go (motion.css); what the first window holds of it follows the headline.
  // Not the picture that hangs: it unrolls by itself below, and its opacity stays written on it (cleared, it was hidden again for good).
  const below = [...document.querySelectorAll('.opener ~ :not(.hero, dialog)')];
  const under = below.filter((el) => !el.matches('.opener-hang__media') && getComputedStyle(el).opacity === '0' && el.getBoundingClientRect().top < innerHeight);
  below.forEach((el) => { el.dataset.in = ''; });
  if (under.length) gsap.fromTo(under, { opacity: 0 }, { opacity: 1, duration: T.enter, delay: wait + 0.6, ease: 'power1.out', clearProps: 'opacity' });
  // The picture that hangs from the opener unrolls after the headline has set out, if it is already in the window.
  const hang = document.querySelector('.opener-hang__media');
  if (hang) gsap.set(hang, { opacity: 1 }); // motion.css lets go of it
  if (hang && !document.documentElement.dataset.covered && hang.getBoundingClientRect().top < innerHeight * 0.88) {
    gsap.fromTo(hang, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.scene, delay: wait + 0.5, ease: EASE.out, clearProps: 'clipPath' });
  }
}

const PICTURES = '.card__media, .news__media, .opener-hang__media, .offices__item, .gallery__grid figure';
const ROWS = '.domain, .jobs__item, .rows > li, .process li, .results li, .knowledge-list li, .national__list li, .facts > div, .numbers > div, .timeline li, .office, .partners li';
const WORDS = '.site-main .section__lede, .site-main .link-more, .site-main .section__prose, .story-block, .link-row, .section > .container > .btn, .card__body';

function sections() {
  for (const h of document.querySelectorAll('.site-main .section__title, .site-main .section h2:not(.section__title), .featured__title, .national__title')) {
    if (!h.closest('.hero, .opener, .drive-country, .drive-build')) rise(h, { trigger: h }); // the drive moves its own legends
  }
  // Pictures, rows and words share one queue, so whatever comes into view together comes in one after the other, in
  // the order it is read. A piece the visitor already sees when this runs stays as it is: nothing blinks out to come in.
  const covered = !!document.documentElement.dataset.covered;
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.88 && r.bottom > 0; };
  const pieces = gsap.utils.toArray(`${PICTURES}, ${ROWS}, ${WORDS}`)
    .filter((el) => !el.closest('[hidden], .hero, .opener, .gantry, .drive-country, .drive-build, .areas, .square, .city') && !el.parentElement.closest(`${PICTURES}, ${ROWS}`) && (covered || !seen(el)));
  if (!pieces.length) return;
  // Held back by a class (motion.css) and not piece by piece from here: on a page of a hundred projects that is one
  // style pass and not hundreds.
  pieces.forEach((el) => el.classList.add(el.matches(PICTURES) ? 'waits-rolled' : 'waits'));
  ScrollTrigger.batch(pieces, {
    start: START, once: true, interval: 0.06,
    onEnter: (all) => {
      const batch = all.filter((el) => el.matches('.waits, .waits-rolled')); // the keyboard may have brought one in already
      const past = batch.filter((el) => el.getBoundingClientRect().bottom < 0);
      come(past); // jumped over: it stands there when the visitor comes back up
      arrive(batch.filter((el) => !past.includes(el)));
    },
  });

  // The keyboard reaches a row before the scroll does: what holds the focus is never held back.
  document.addEventListener('focusin', (e) => {
    const held = e.target.closest?.('.waits, .waits-rolled');
    if (held) come([held]);
  });

  // Figures count once, from 70% of their value, so nothing ever reads as missing (fx/count.js).
  countUp('.numbers dd');
}

/** The class that held a piece back lets go of it. */
const come = (els) => els.forEach((el) => el.classList.remove('waits', 'waits-rolled'));

/** Bring pieces in, in the order given: also the cards a filter or "טעינת עוד" adds to a list. */
export function arrive(els) {
  if (!els.length || reduced()) return;
  const title = els[0].closest('.section')?.querySelector('.section__title');
  const head = title?._came && performance.now() - title._came < 250 ? 0.24 : 0; // the headline leads its rows
  const gap = step(els.length);
  come(els); // the tweens below hold them from here, from the same place
  els.forEach((el, i) => {
    const delay = head + i * gap;
    el.style.setProperty('--turn', `${delay.toFixed(2)}s`); // the hair over a row is laid as the row comes (touch.css)
    if (el.matches(PICTURES)) {
      const img = el.querySelector('img');
      if (img) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.5 * T.scene, delay, ease: EASE.out, clearProps: 'transform' }); // it settles inside its frame
      gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.scene, delay, ease: EASE.out, overwrite: true, clearProps: 'clipPath' });
    } else {
      gsap.fromTo(el, { opacity: 0, y: RISE }, { opacity: 1, y: 0, duration: T.enter, delay, ease: EASE.out, overwrite: true, clearProps: 'transform,opacity' });
    }
  });
}

/** After sending, the thanks rises the way a headline does (forms.js says when). */
function sent() {
  document.addEventListener('log:sent', (e) => rise(e.target.querySelector('.form__success')));
}

/** The last junction draws itself the way an opener does, once: the call rises out of the line, the ways on come down from it. */
function footer() {
  const f = document.querySelector('.site-footer');
  const cta = f?.querySelector('.site-footer__cta');
  if (!cta) return;
  rise(cta.firstElementChild, { trigger: cta, delay: 0.25 }); // the line sets out first
  const [h, v, dot] = ['h', 'v', 'dot'].map((k) => f.querySelector(`.site-footer__${k}`));
  const cols = ['us', 'on'].map((k) => f.querySelectorAll(`.site-footer__${k} .site-footer__row`)); // both columns at once, row by row
  gsap.timeline({ scrollTrigger: { trigger: cta, start: START, once: true } })
    .from(h, { scaleX: 0, duration: T.scene, ease: EASE.line }, 0)
    .from(cols[0], { opacity: 0, y: -RISE, duration: T.enter, stagger: 0.08, ease: EASE.out, clearProps: 'transform,opacity' }, 0.5)
    .from(cols[1], { opacity: 0, y: -RISE, duration: T.enter, stagger: 0.08, ease: EASE.out, clearProps: 'transform,opacity' }, 0.58)
    .from(v, { scaleY: 0, duration: T.enter, ease: EASE.line }, 0.45)
    .from(dot, { scale: 0, duration: T.land, ease: EASE.land }, T.scene);
}

/* ---------------------------------------------------------------- menu */

/** The sheet comes down over the page; the names rise in their order and the foot settles. The line and the dot are menu.js's. */
export function menuIn(menu) {
  const plate = menu.querySelector('.gantry__plate');
  const names = menu.querySelectorAll('.dest__name > span');
  const rest = menu.querySelectorAll('.gantry__foot > *');
  gsap.killTweensOf([plate, names, rest]);
  return gsap.timeline()
    .fromTo(plate, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.enter, ease: EASE.line, clearProps: 'clipPath' }, 0)
    .fromTo(names, { yPercent: 115 }, { yPercent: 0, duration: T.enter, stagger: step(names.length), ease: EASE.out }, 0.4)
    .fromTo(rest, { opacity: 0, y: RISE }, { opacity: 1, y: 0, duration: T.enter, stagger: step(rest.length), ease: EASE.out, clearProps: 'transform' }, 0.7);
}

export function menuOut(menu) {
  const plate = menu.querySelector('.gantry__plate');
  gsap.killTweensOf(plate);
  return gsap.fromTo(plate, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: T.land, ease: EASE.line })
    .then(() => gsap.set(plate, { clearProps: 'clipPath' }));
}

/* ---------------------------------------------------------------- page change */

/** The name of the page a link leads to: as the menu writes it, or the heading or words of the link itself. */
function destination(a, url) {
  const at = (p) => p.replace(/\/+$/, '') || '/';
  if (at(url.pathname) === '/') return 'לוג';
  const row = [...document.querySelectorAll('.dest__row')].find((r) => at(new URL(r.href).pathname) === at(url.pathname));
  const from = row?.querySelector('.dest__name') || a.querySelector('h1, h2, h3, h4, .jobs__title');
  const text = (from || a).textContent.replace(/\s+/g, ' ').trim();
  return text.length <= 42 ? text : '';
}

/** Go to a page under the sheet, with its name on the line. The map uses it too (hero/map3d.js). Without motion it simply goes. */
export let leaveTo = (href) => location.assign(href);

/**
 * The name on the sheet grows into the page's headline when the two are the same words. The headline may stand in two
 * lines: each takes its own words from the name. The copies are set in the headline's size and drawn small, so they are
 * sharp all the way, and the headline itself takes over where they land. Returns the tween, or null when it can't.
 */
function grow(cover, say, title) {
  const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const text = say.textContent, size = parseFloat(getComputedStyle(title).fontSize);
  if (!text || words(title) !== text || title.getBoundingClientRect().bottom > innerHeight) return null;
  const set = getComputedStyle(title.firstElementChild).display === 'block';
  if (!set && title.getBoundingClientRect().height > 1.4 * size) return null; // a narrow window breaks it by itself
  const small = parseFloat(getComputedStyle(say).fontSize), foot = say.getBoundingClientRect().bottom - 0.1325 * small; // the letters' feet, in ems from the foot of the line box
  const range = document.createRange(), tl = gsap.timeline();
  let at = 0;
  for (const l of set ? [...title.children].map((c) => c.firstElementChild) : [title]) {
    const part = words(l), i = text.indexOf(part, at), to = l.getBoundingClientRect();
    range.setStart(say.firstChild, i); range.setEnd(say.firstChild, (at = i + part.length));
    const from = range.getBoundingClientRect(), copy = document.createElement('span'), h = 0.92 * size;
    copy.className = 'page-cover__copy';
    copy.textContent = part;
    copy.style.cssText = `font-size:${size}px;top:${to.bottom - h}px;right:${document.documentElement.clientWidth - to.right}px`;
    cover.append(copy);
    gsap.set(copy, { transformOrigin: `100% ${h - 0.1175 * size}px`, x: from.right - to.right, y: foot - (to.bottom - 0.1175 * size), scale: small / size });
    // First each line goes up to its own height, then it grows: grown at once, they would run over each other.
    tl.to(copy, { y: 0, duration: T.enter, ease: EASE.line }, 0)
      .to(copy, { x: 0, scale: 1, duration: T.enter, ease: EASE.line }, set && title.children.length > 1 ? 0.3 : 0.1);
  }
  gsap.set(say, { opacity: 0 });
  return tl.call(() => { gsap.set(title, { opacity: 1 }); cover.querySelectorAll('.page-cover__copy').forEach((c) => c.remove()); });
}

/**
 * Between pages: the navy sheet rises with the next page's name on the line. The next page's own line lies at the same
 * height, so on arrival the sheet clears around it and the line stays. When the name is the page's headline it grows into
 * it along the line; another headline takes its place from below. A page with no opener (home) has the sheet lift off it.
 */
function pageCover() {
  const html = document.documentElement;
  const cover = document.createElement('div');
  cover.className = 'page-cover';
  cover.setAttribute('aria-hidden', 'true');
  cover.innerHTML = '<i class="page-cover__sheet"></i><i class="page-cover__line"></i><p class="page-cover__say"><span></span></p>';
  document.body.appendChild(cover);
  const [sheet, line, say] = [cover.firstChild, cover.children[1], cover.querySelector('span')];

  if (html.classList.contains('is-covered')) {
    html.dataset.covered = '1';
    try { say.textContent = sessionStorage.getItem('log-cover') || ''; sessionStorage.removeItem('log-cover'); } catch { /* storage blocked */ }
    gsap.set(cover, { visibility: 'visible', clipPath: 'inset(0% 0% 0% 0%)' });
    html.classList.remove('is-covered');
    const h = document.querySelector('.opener .opener__h'), to = h?.getBoundingClientRect();
    const tl = gsap.timeline({ delay: 0.05, onComplete: () => gsap.set(cover, { visibility: 'hidden' }) });
    const own = !!to?.width && to.top > 0 && to.top < innerHeight; // the control company's drawing has the line on a phone
    const grown = scrollY < 4 && h && grow(cover, say, document.querySelector('.opener__title'));
    if (scrollY < 4 && (own || grown)) {
      const from = line.getBoundingClientRect();
      html.dataset.covered = grown ? 'name' : 'line';
      tl.to(line, own ? { y: to.top - from.top, scaleX: to.width / from.width, duration: T.enter, ease: EASE.line } : { scaleX: 0, duration: T.land, ease: EASE.line }, 0)
        .to(sheet, { opacity: 0, duration: T.enter, ease: 'power1.inOut' }, 0.1);
      if (grown) tl.add(grown, 0);
      else tl.to(say.parentElement, { y: to.top - from.top, duration: T.enter, ease: EASE.line }, 0).to(say, { yPercent: -115, opacity: 0, duration: T.touch, ease: 'power2.in' }, 0);
      tl.set([sheet, line, say, say.parentElement], { clearProps: 'transform,opacity' });
    } else {
      tl.to(say, { yPercent: -115, duration: T.land, ease: 'power2.in' }, 0)
        .to(cover, { clipPath: 'inset(0% 0% 100% 0%)', duration: T.enter, ease: EASE.line }, 0.1);
    }
  }

  const leads = (a) => {
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:/.test(url.protocol)) return null;
    if (url.pathname === location.pathname && url.search === location.search) return null; // same page, a #hash
    if (/\/wp-(admin|login)|\.(pdf|zip|docx?|xlsx?|pptx?)$/i.test(url.pathname)) return null;
    return url;
  };

  // A page is fetched while the pointer rests on its link, so the sheet covers a page that is already on its way.
  const fetched = new Set();
  const ahead = (e) => {
    const url = leads(e.target.closest?.('a[href]'));
    if (!url || fetched.has(url.pathname + url.search) || navigator.connection?.saveData) return;
    fetched.add(url.pathname + url.search);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url.href.split('#')[0];
    document.head.appendChild(link);
  };
  let rest = 0;
  document.addEventListener('pointerover', (e) => { clearTimeout(rest); if (e.pointerType === 'mouse') rest = setTimeout(ahead, 90, e); }, { passive: true });
  document.addEventListener('pointerdown', ahead, { passive: true });

  let leaving = false;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    const url = leads(a);
    if (!url) return;
    e.preventDefault();
    leaveTo(url.href, destination(a, url));
  });
  leaveTo = (href, name) => {
    if (leaving) return;
    leaving = true;
    say.textContent = name;
    try { sessionStorage.setItem('log-cover', name); } catch { /* storage blocked */ }
    (document.querySelector('dialog[open]') || document.body).append(cover); // an open menu lies over everything on the page
    gsap.set(cover, { visibility: 'visible' });
    gsap.timeline({ onComplete: () => location.assign(href) })
      .fromTo(cover, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.land, ease: EASE.line }, 0)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: T.land, ease: EASE.line }, 0.2)
      .fromTo(say, { yPercent: 115 }, { yPercent: 0, duration: T.land, ease: EASE.out }, 0.3);
  };

  // Back from the bfcache: the page must not come back covered.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    gsap.set(cover, { visibility: 'hidden', clipPath: 'inset(0% 0% 100% 0%)' });
    html.classList.remove('is-covered');
  });
}
