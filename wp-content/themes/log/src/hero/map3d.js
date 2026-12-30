/**
 * The 3D layer of the home map. Mounted by hero.js. The opening screen is the map and nothing else (LOG, 23.12.2026).
 *
 *  - Signs: every public project with a place is LOG's O, its orange quarter the stage it stands in (sign.js). As the
 *    camera comes down the O opens into the plan's own outline and stays at its corner. Pointed at, a sign
 *    raises its name on a glass label over a thin stem, and an open plan lights and is pressed anywhere on its ground.
 *    Projects too close to tell apart share one O, which opens on a click.
 *  - A project up close: the camera comes down to it and it is shown the way "how we work" shows its plan. The boundary
 *    draws itself in one whole line, the ground fills, the buildings inside rise in orange, the city round it goes quiet, and its
 *    name and facts stand on the start side. The O at its corner stays, and a press on it goes on to the project's page. Zooming in
 *    on a project by hand ends in the same place; zooming out, Escape, the browser's Back or "חזרה למפה" leaves it.
 *  - The wheel zooms, with no key to hold, and the browser never zooms the page under it. Scrolling up comes nearer;
 *    scrolling down goes back out as far as the view the visitor started from, and from there it scrolls the page,
 *    whose first chapter carries on with the same move, up to the whole country (home/drive.js).
 *  - Touch: one finger scrolls the page, two move and pinch the map.
 *  - North is up. The compass brings the opening view back.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { createScene, inRing, HIGHEST, STACKED } from './scene.js';
import { within } from '../home/opening.js';
import { SIGN, RING, beside, drawO, gather, openness, shapeOf, stageOf } from './sign.js';
import { leaveTo } from '../motion.js';
import { breathe } from '../breathe.js';
import { T, EASE, RISE, step } from '../motion-values.js';
import { toLocal } from './geo.js';
import { REST as PLAN, extent, layOut, show as lay, staysOpen } from './plan.js';
import { showNote } from './credit.js';

const fmt = new Intl.NumberFormat('he-IL');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** A project's name; a dash stays with the word before it, never first on a line (log_name() in PHP). */
const name = (s) => esc(s).replace(/(\S+ [–-])(?= )/g, '<span class="tied">$1</span>');
/** The same name as a headline: a name of two parts stands on two lines, and the dash between them is only heard. */
const nameLines = (s) => {
  const [a, b, more] = String(s ?? '').split(/ [–-] /);
  return b && more === undefined ? `${esc(a)}<span class="screen-reader-text"> – </span><br>${esc(b)}` : name(s);
};
const slugOf = (p) => decodeURIComponent(p.slug || '');
const COARSE = matchMedia('(pointer: coarse)');
const EDGE_OUT = 24;    // px outside the window a sign still counts, so the ones at its edge don't join and part as they leave
const OVERLAP_M = 60;   // closer than this, projects can't be told apart by zooming
const NEAR_IN = 1.7, NEAR_OUT = 2; // times a project's own distance: closer than the first it opens, farther than the second it closes
const MOVED = 0.04; // this far from the opening view (a share of its height, or radians of turn) there is a way back to it
const GESTURE = 180;    // ms without a wheel event that end one gesture

export async function mount3D(hero, features, { pred, onFocus, onHere = null, home = 'city', covered = null }) {
  const stage = hero.querySelector('.hero-stage');
  const pinsEl = hero.querySelector('.hero-pins');
  const labelsEl = hero.querySelector('.hero-labels');
  const panel = hero.querySelector('.hero-focus');
  const compass = hero.querySelector('.hero-compass');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const under = matchMedia(`(max-width: ${STACKED}px)`); // the words stand under the picture and not beside it

  const scene = await createScene(stage, { reduced, home });

  // Projects with a place on the map. A plan's own middle and size say where the camera stands to see it whole.
  const all = features
    .filter((f) => f.geometry && !f.properties.national)
    .map((f) => { const [x, z] = toLocal(...f.geometry.coordinates); return { id: f.id, p: f.properties, x, z, ...extent(f.properties.boundary, x, z), ...shapeOf(f.properties.boundary), stage: stageOf(f.properties) }; });
  const shown = () => all.filter((it) => pred(it.p));
  await breathe();
  scene.setPlans(features.filter((f) => pred(f.properties)));
  scene.ready.then(() => onHere?.()); // the whole country is on the map
  // Shaders compile behind the loader, not during the opening, and the country comes in whole, never sheet by sheet.
  if (!reduced) await Promise.all([scene.warm(), within(scene.ready, 5)]);

  await breathe();
  hero.classList.add('is-ready');
  window.LOGhero = scene;

  // Where the tools' line runs: a group is framed over it and no city's name stands under it. Read once per size, never in the frame.
  const areas = hero.querySelector('.hero-panel');
  let toolsAt = null;
  function tools() {
    if (toolsAt) return toolsAt;
    const s = stage.getBoundingClientRect(), a = areas.getBoundingClientRect();
    return (toolsAt = { left: a.left - s.left, right: a.right - s.left, top: a.top - s.top, bottom: s.height, foot: areas.matches('.hero-panel--low') ? 0 : (s.bottom - a.top) / s.height });
  }
  let edgeAt = null; // where the header ends and the signs are cut (hero.css); read once per size as well
  const headerEdge = () => (edgeAt ??= parseFloat(getComputedStyle(pinsEl).clipPath.replace('inset(', '')) || 0);
  addEventListener('resize', () => { toolsAt = edgeAt = null; });

  // /projects opens on everything it has, whole, under the header and the bar that floats there.
  const topOf = () => (covered ? { top: covered() / scene.size().h } : {});
  if (home === 'country' && all.length) scene.rest(all.flatMap(corners), topOf());

  // Where the camera stands to show a project: worked out once for each, and again when the window changes.
  let views = new Map();
  addEventListener('resize', () => { views = new Map(); });
  function viewOf(it) {
    if (!views.has(it)) views.set(it, scene.planView(it.ring, under.matches ? { halfW: 0.42, halfH: 0.2 } : { halfW: stand().half, halfH: 0.33 }));
    return views.get(it);
  }
  /** Between the tools on the end side and the words on the start side: half its width, and how far its middle is off the window's (shares of the width). */
  function stand() {
    const { w } = scene.size(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const from = tools().left, to = w - parseFloat(getComputedStyle(panel).paddingInlineStart || 0) - 32 * rem;
    return { half: Math.max(0.16, (to - from) / 2 / w), off: Math.max(0.04, 0.5 - (from + to) / 2 / w) };
  }
  const distance = (it) => viewOf(it).radius;
  /** Zooming by hand opens a project only if it is a place in the view the visitor started from, not the ground under all of it. */
  const opensByZoom = (it) => distance(it) * NEAR_IN < scene.restRadius();

  /* ---------------------------------------------------------------- one project up close */

  let focus = null;   // the project the camera is with
  let before = null;  // the view it was opened from
  let parked = null;  // the project the page's scroll took the camera from
  let cameFrom = null; // what had the keyboard's focus
  // What the site shows, tweened as one: the same states the build chapter goes through.
  const REST = { ...PLAN, shift: 0, lift: 0 };
  const now = { ...REST, on: false };
  let show = null;
  function paint() {
    if (scene.isHeld()) return;
    lay(scene, now);
    scene.setShift(now.shift, now.lift);
  }

  /** Come down to a project and lay it out. `fly: false` stays where the camera already is. */
  function openProject(it, { fly = true, push = false, by = null } = {}) {
    if (focus === it) return;
    const r = distance(it), at = scene.view();
    if (!focus) before = push || at.radius > r * NEAR_OUT ? at : { tx: it.cx, tz: it.cz, radius: Math.min(HIGHEST, r * 3), phi: 0.7 };
    focus = it;
    regroup?.progress(1).kill();
    parked = null;
    cameFrom = by;
    hero.classList.add('is-focused');
    if (it.p.boundary && scene.siteOf() !== it.p.boundary) scene.setSite(it.p.boundary);
    Object.assign(now, { on: !!it.p.boundary, draw: 0, fill: 0, tint: 0, rise: PLAN.rise, tall: 1 });
    const houses = !!it.p.boundary && scene.coverSite(it.box, r);
    showNote(hero, false);
    if (houses && !staysOpen(it.p)) scene.planOpenGround().then((any) => { if (focus === it) showNote(hero, any); });
    // The line is drawn round the plan while the camera is still coming down to it.
    const slow = fly ? 1 : 0.7;
    const wait = fly ? 0.7 : 0;
    tell(project(it), fly ? 0.75 : 0.1);
    show?.kill();
    show = gsap.timeline({ onUpdate: paint })
      .to(now, { ...slide(), duration: 1.6 * slow, ease: 'power3.inOut' }, 0)
      .add(layOut(now, { wait, slow, tall: houses ? scene.tall(r) : 1 }), 0);
    if (reduced) show.progress(1);
    if (fly) scene.goTo(viewOf(it), { duration: 2.6 }); else scene.stay();
    onFocus(slugOf(it.p), { push });
  }
  /** The picture slides to the middle of what the words and the tools on the other side leave free. */
  function slide() {
    if (under.matches) { // between what covers the top and the first of the words, however many lines the name takes
      const h = hero.clientHeight || 1, top = covered ? covered() : 72, words = panel.offsetTop + (panel.querySelector('.hero-focus__back')?.offsetTop || 0);
      return { shift: 0, lift: Math.min(hero.clientWidth > h ? 0.17 : 0.26, Math.max(0.12, 0.5 - (top + words) / 2 / h)) };
    }
    return { shift: stand().off, lift: 0 };
  }

  /** Back to the whole map: to the view it was opened from, or only let go of the project and stay. */
  function closeProject({ fly = true } = {}) {
    if (!focus) return closePanel();
    const it = focus;
    focus = null;
    showNote(hero, false);
    hero.classList.remove('is-focused');
    scene.letGo();
    show?.kill();
    show = gsap.timeline({ onUpdate: paint, onComplete: () => { Object.assign(now, { on: false, tall: 1 }); paint(); } })
      .to(now, { draw: 0, fill: 0, duration: 0.7, ease: 'power2.inOut' }, 0)
      .to(now, { tint: 0, dim: 0, tall: 1, plans: 1, duration: T.enter, ease: 'power1.inOut' }, 0.1)
      .to(now, { rise: PLAN.rise, duration: 0.4 }, 0)
      .to(now, { shift: 0, lift: 0, duration: 1.4, ease: 'power3.inOut' }, 0);
    if (reduced) show.progress(1);
    const hadFocus = panel.contains(document.activeElement);
    closePanel();
    // The keyboard goes back to the project's sign, once the frame has laid the signs out again.
    if (fly && before) scene.moveTo({ ...before, theta: 0 }, { duration: 1.9 }).then(() => { if (hadFocus) gsap.delayedCall(0.1, () => pinOf(it)?.focus({ preventScroll: true })); });
    onFocus(null);
  }
  function go(it) {
    hero.dispatchEvent(new CustomEvent('log:map-go'));
    const v = scene.view();
    scene.goTo({ ...v, tx: it.cx, tz: it.cz, radius: distance(it) * 0.5, phi: v.phi + 0.12 }, { duration: 1.8 }); // the camera goes on down under the rising sheet
    leaveTo(it.p.url, it.p.title);
  }

  /* ---------------------------------------------------------------- the words beside it */

  const back = '<button type="button" class="back-link hero-focus__back">חזרה למפה</button>';
  function project({ p }) {
    const place = [...new Set([p.city, p.authorityName].filter(Boolean))].filter((s) => !p.title.includes(s)); // a name that says its city doesn't need it twice
    const about = [p.domainName, ...place].filter(Boolean).join(' · ');
    const facts = [[p.units, 'יחידות דיור', ''], [p.dunam, 'שטח', ' דונם'], [p.sqm, 'תעסוקה ומסחר', ' מ"ר']].filter(([n]) => n).slice(0, 2);
    const label = String(p.stageLabel || ''), [count, stage] = label.includes(' · ') ? label.split(' · ') : ['שלב', label];
    return `<p class="map-note map-note--words" hidden>הבינוי להמחשה</p>${back}
      <h2 class="hero-focus__title">${nameLines(p.title)}</h2>
      ${about ? `<p class="hero-focus__meta">${esc(about)}</p>` : ''}
      <dl class="facts hero-focus__facts">
        ${facts.map(([n, k, unit]) => `<div><dt>${k}</dt><dd>${fmt.format(n)}${unit}</dd></div>`).join('')}
        <div><dt>${esc(count)}</dt><dd>${esc(stage)}</dd></div>
      </dl>
      ${p.page ? `<a class="btn btn--go hero-focus__go" href="${esc(p.url)}">לעמוד הפרויקט</a>` : ''}`;
  }
  /** Projects with no sign of their own to press: several on one spot, or plans of the whole country. */
  function list(title, items) {
    return `${back}
      <h2 class="hero-focus__title">${esc(title)}</h2>
      <ul class="hero-focus__list" data-lenis-prevent>${items.map(({ id, p }) => {
        const words = `<strong>${esc(p.title)}</strong><span>${esc([p.domainName, p.city].filter(Boolean).join(' · '))}</span>`;
        return `<li>${all.some((it) => it.id === id) ? `<button type="button" data-id="${id}">${words}</button>` : p.page ? `<a href="${esc(p.url)}">${words}</a>` : words}</li>`;
      }).join('')}</ul>`;
  }
  let telling = null;
  function tell(html, delay = 0) {
    telling?.kill();
    panel.innerHTML = html;
    panel.hidden = false;
    hero.classList.add('has-words');
    const parts = [...panel.children].flatMap((el) => (el.matches('dl') ? [...el.children] : el)); // the facts arrive row by row
    if (reduced) { gsap.set(panel, { '--scrim': 1 }); return; }
    // The night comes up first; then what is read first: the name rises and the facts follow as the camera lands.
    const title = panel.querySelector('.hero-focus__title');
    const rest = parts.filter((el) => el !== title);
    const lines = SplitText.create(title, { type: 'lines', mask: 'lines' }).lines;
    telling = gsap.timeline({ delay })
      .fromTo(panel, { '--scrim': 0 }, { '--scrim': 1, duration: T.enter, ease: 'none' }, 0)
      .fromTo(lines, { yPercent: 112 }, { yPercent: 0, duration: T.scene, stagger: step(lines.length), ease: EASE.out }, 0.15)
      .fromTo(rest, { opacity: 0, y: RISE }, { opacity: 1, y: 0, duration: T.enter, stagger: step(rest.length), ease: EASE.out, clearProps: 'transform' }, 0.3);
    if (COARSE.matches) telling.call(() => panel.querySelector('.hero-focus__go')?.classList.add('is-lit')); // a finger never points: the light goes round the button once, last of all
    gsap.set(rest, { opacity: 0 });
    gsap.set(lines, { yPercent: 112 });
  }
  function closePanel() {
    if (panel.hidden) return;
    telling?.kill();
    hero.classList.remove('has-words');
    const done = () => { panel.hidden = true; panel.innerHTML = ''; };
    if (reduced) return done();
    telling = gsap.timeline({ onComplete: done })
      .to([...panel.children], { opacity: 0, duration: T.touch, ease: 'none' }, 0)
      .to(panel, { '--scrim': 0, duration: T.land, ease: 'none' }, 0);
  }
  const intoPanel = () => (panel.querySelector('.hero-focus__go, .hero-focus__list :is(a, button)') || panel.querySelector('.hero-focus__back'))?.focus({ preventScroll: true });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.hero-focus__back')) return hero.dispatchEvent(new CustomEvent('log:map-back'));
    const b = e.target.closest('button[data-id]');
    if (b) { const it = all.find((x) => x.id === Number(b.dataset.id)); if (it) { openProject(it, { push: true, by: 'key' }); if (e.detail === 0) intoPanel(); } return; }
    const a = e.target.closest('.hero-focus__go');
    if (a && focus && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); go(focus); }
  });

  /* ---------------------------------------------------------------- the wheel, the pinch, the buttons */

  let lastPage = -1e9; // the last moment the page itself was scrolling
  let latch = false, lastWheel = 0; // a project just opened under the wheel: what is left of that gesture doesn't push past its framing
  let gate = 0, gateFrom = 0; // the gesture that brought the camera back out to where it rests ends here
  addEventListener('scroll', () => { if (scrollY > 2) lastPage = performance.now(); }, { passive: true });

  /** Nearer or farther by a factor; a project the camera closes in on opens, and one it backs away from lets go. */
  function zoom(factor, at = {}) {
    if (!scene.landed() || scene.moving()) return;
    const near = focus ? distance(focus) * 0.55 : 700;
    const p = scene.zoomAt(factor, { near, ...at });
    if (!p) return;
    const r = scene.goalRadius();
    if (focus) { if (factor > 1 && r > distance(focus) * NEAR_OUT) hero.dispatchEvent(new CustomEvent('log:map-out')); return; }
    if (factor > 1) return;
    // The project under the pointer, by its own size: a large neighbour doesn't open in place of the one pointed at.
    let best = null, d = Infinity;
    for (const it of shown()) {
      const e = Math.hypot(it.cx - p[0], it.cz - p[1]) / Math.max(it.span * 0.7, r * 0.12);
      if (e < d) { best = it; d = e; }
    }
    if (best && d < 1 && r < distance(best) * NEAR_IN && opensByZoom(best)) { openProject(best); latch = true; }
  }
  hero.addEventListener('wheel', (e) => {
    if (e.target.closest('.hero-focus__list, .hero-drawer')) return;
    const pinch = e.ctrlKey || e.metaKey;
    if (pinch) e.preventDefault(); // never the browser's own zoom while the pointer is on the map
    const t = performance.now();
    if (scrollY > 2 || hero.classList.contains('is-driving')) { lastPage = t; return; }
    const step = Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1))) * (pinch && Math.abs(e.deltaY) < 50 ? 5 : 1);
    if (!step) return;
    const out = step > 0, far = focus ? Math.max(scene.restRadius(), distance(focus) * NEAR_OUT * 1.1) : scene.restRadius();
    if (out && !pinch && scene.goalRadius() >= far * 0.98 && !focus) {
      // Back where the visitor started. The rest of this gesture stops here; the next one scrolls the page.
      if (t - gate < GESTURE && t - gateFrom < 700) { gate = t; e.preventDefault(); e.stopPropagation(); return; }
      lastPage = t;
      return;
    }
    e.preventDefault();
    e.stopPropagation(); // the page's smooth scroll doesn't hear it
    if (!out && t - lastPage < 260) { lastPage = t; return; } // the tail of a scroll back up to the map
    const rest = latch && t - lastWheel < GESTURE * 2;
    lastWheel = t;
    if (rest || scene.moving()) return;
    latch = false;
    zoom(Math.exp(step * 0.0021), { ...pointer(e), ...(pinch ? {} : { far }) });
    if (out && !pinch && scene.goalRadius() >= far * 0.98) gate = gateFrom = t;
  }, { capture: true, passive: false });
  const pointer = (e) => { const r = stage.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; };
  /**
   * Touch: one finger scrolls the page, two hold the map, and the ground under them stays under them. Read here and
   * not by three's controls: a finger that lands on a sign or a button counts too, and iOS reports the same pinch twice.
   */
  let fingers = 0, grip = null; // how many are down, and where two of them stood last
  scene.controls.touches.ONE = scene.controls.touches.TWO = -1;
  stage.addEventListener('pointerdown', () => scene.stopDrift(), { capture: true });
  const gripOf = ([a, b]) => ({ ...pointer({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }), d: Math.max(24, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) });
  const free = () => scene.landed() && !scene.moving() && !hero.classList.contains('is-driving');
  hero.addEventListener('touchstart', (e) => {
    fingers = e.touches.length;
    grip = fingers === 2 && free() ? gripOf(e.touches) : null;
  }, { passive: true });
  hero.addEventListener('touchmove', (e) => {
    if (e.touches.length < 2 || hero.classList.contains('is-driving')) return;
    if (e.cancelable) e.preventDefault(); // never the browser's own zoom while the fingers are on the map
    if (!grip || e.touches.length > 2 || !free()) return;
    const now = gripOf(e.touches);
    scene.pinch(grip, now, { near: focus ? distance(focus) * 0.55 : 700 });
    grip = now;
  }, { passive: false });
  const letGo = (e) => {
    fingers = e.touches.length;
    if (!grip) return;
    grip = null;
    if (!free()) return;
    // Let go close to a project, it opens; far from the open one, it closes.
    const v = scene.view();
    if (focus) { if (v.radius > distance(focus) * NEAR_OUT) hero.dispatchEvent(new CustomEvent('log:map-out')); return; }
    const it = shown().filter((x) => v.radius < distance(x) * NEAR_IN && opensByZoom(x)).sort((a, b) => Math.hypot(a.cx - v.tx, a.cz - v.tz) - Math.hypot(b.cx - v.tx, b.cz - v.tz))[0];
    if (it && Math.hypot(it.cx - v.tx, it.cz - v.tz) < Math.max(it.span, v.radius * 0.2)) openProject(it);
  };
  hero.addEventListener('touchend', letGo);
  hero.addEventListener('touchcancel', letGo);
  // Safari reports a trackpad pinch as gestures of its own; with fingers down the lines above have it already.
  let scale = 1;
  hero.addEventListener('gesturestart', (e) => { e.preventDefault(); scale = 1; });
  hero.addEventListener('gesturechange', (e) => { e.preventDefault(); if (scrollY > 2 || fingers) return; zoom(scale / e.scale, pointer(e)); scale = e.scale; });

  hero.querySelector('.hero-zoom__in')?.addEventListener('click', () => zoom(0.5));
  hero.querySelector('.hero-zoom__out')?.addEventListener('click', () => zoom(2));
  // The north sign is a button only while there is a way back: the map moved, came nearer, or turned. In the opening view
  // it isn't there (hero.css): the map opens north up.
  let away = null;
  function wayBack() {
    const v = scene.view(), at = scene.homeView();
    const is = !flying && (Math.abs(v.radius / at.radius - 1) > MOVED || Math.hypot(v.tx - at.tx, v.tz - at.tz) > at.radius * MOVED || Math.abs(v.theta) > MOVED);
    if (is !== away) { away = is; compass.classList.toggle('is-away', is); }
    // A press sends it home and leaves the keyboard on it: it goes dead only once the focus has moved on.
    const off = !is && document.activeElement !== compass;
    if (compass.disabled !== off) compass.disabled = off;
  }
  compass?.addEventListener('click', () => { hero.dispatchEvent(new CustomEvent('log:map-out')); scene.home(); });

  /* ---------------------------------------------------------------- signs */

  // One button for every sign on the map, moved every frame. It stays with its project (or the first of several), so the
  // keyboard's focus and the pointer's hover stay where they are while signs join and part around it.
  const pins = new Map();
  const pinOf = (it) => [...pins.values()].find((b) => !b.hidden && (b._item === it || b._cluster?.includes(it)));
  function pinNode(id) {
    if (!pins.has(id)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero-pin';
      b.innerHTML = `${SIGN}<span class="hero-pin__label" aria-hidden="true"><span class="glass glass--dark hero-pin__say"></span><i></i></span>`;
      pinsEl.appendChild(b);
      b.addEventListener('click', (e) => {
        const key = e.detail === 0, hit = !key && COARSE.matches ? nearest(e) || b : b;
        if (hit._cluster) return clusterClick(hit._cluster, key);
        if (!hit._item) return;
        if (hit._item === focus) { if (focus.p.page) go(focus); return; }
        openProject(hit._item, { push: true });
        if (key) intoPanel(); // Escape or "חזרה למפה" brings the focus back to the sign
      });
      pins.set(id, b);
    }
    return pins.get(id);
  }

  /*
   * A plan that is open on the map is pressed anywhere on its ground, and lights as the pointer comes over it. One that
   * takes most of the window is not a place in it: that one has only its corner.
   */
  let over = null, pressed = null; // where the mouse stands over the map; where it, or a finger, went down
  function planAt({ px, py }) {
    if (focus || !scene.landed() || scene.moving() || hero.classList.contains('is-driving')) return null;
    const [x, z] = scene.groundAt(px, py), { w, h } = scene.size();
    let best = null;
    for (const it of shown()) {
      if (!(it.open >= 0.5) || it.px > 0.45 * Math.min(w, h) || (best && it.size >= best.size)) continue;
      if (it.rings.some((ring) => inRing(x, z, ring))) best = it;
    }
    return best;
  }
  stage.addEventListener('pointermove', (e) => { over = e.pointerType === 'mouse' && !e.buttons ? pointer(e) : null; });
  stage.addEventListener('pointerleave', () => { over = null; });
  stage.addEventListener('pointerdown', (e) => { pressed = pointer(e); }, { capture: true });
  stage.addEventListener('click', (e) => {
    const at = pointer(e), from = pressed;
    if (!from || Math.hypot(at.px - from.px, at.py - from.py) > 6) return; // it was a drag
    const it = planAt(at);
    if (it) openProject(it, { push: true });
  });
  // A drag that starts on a sign is still a drag of the map: past a few pixels the sign lets go, and the map has the hand.
  let onSign = null;
  pinsEl.addEventListener('pointerdown', (e) => { onSign = e.pointerType !== 'touch' && !e.button ? e : null; });
  pinsEl.addEventListener('pointermove', (e) => {
    if (!onSign || !e.buttons || Math.hypot(e.clientX - onSign.clientX, e.clientY - onSign.clientY) < 6) return;
    const { clientX, clientY, pointerId, pointerType, button, buttons } = onSign;
    onSign = null;
    scene.stopDrift();
    scene.controls.domElement.dispatchEvent(new PointerEvent('pointerdown', { clientX, clientY, pointerId, pointerType, button, buttons, bubbles: true, cancelable: true }));
  });
  addEventListener('pointerup', () => { onSign = null; });
  let pointed = null; // the sign under the pointer or the keyboard's focus: its plan lights with it
  pinsEl.addEventListener('pointerover', (e) => { pointed = e.target.closest('.hero-pin'); });
  pinsEl.addEventListener('pointerout', () => { pointed = null; });
  pinsEl.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pointed = e.target; });
  pinsEl.addEventListener('focusout', () => { pointed = null; });
  let lit = null; // the plan that is lit, and says its name over its corner
  function light(it) {
    if (it === lit) return;
    if (lit) pinOf(lit)?.classList.remove('is-lit');
    lit = it;
    hero.classList.toggle('is-over-plan', !!it);
    scene.lightPlan(it?.id);
  }

  // A finger's 44px round one sign reaches over its neighbours, so the one nearest the finger is the one it meant.
  function nearest({ clientX, clientY }) {
    let best = null, d = Infinity;
    for (const b of pins.values()) {
      if (b.hidden) continue;
      const r = b.getBoundingClientRect(), at = Math.hypot(r.left + r.width / 2 - clientX, r.top + r.height / 2 - clientY);
      if (at < d) { d = at; best = b; }
    }
    return best;
  }
  function clusterClick(items, key) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const it of items) { minX = Math.min(minX, it.x); maxX = Math.max(maxX, it.x); minZ = Math.min(minZ, it.z); maxZ = Math.max(maxZ, it.z); }
    if (Math.max(maxX - minX, maxZ - minZ) < OVERLAP_M || scene.radius() < 900) {
      tell(list(`${items.length} פרויקטים במקום אחד`, items));
      if (key) intoPanel();
      return;
    }
    scene.fit(items.map((it) => [it.x, it.z]), { near: 1500 });
  }

  /* ---------------------------------------------------------------- labels */

  // Major city names at the national level, from where LOG works: of the group on the map, so no name stands without a sign.
  let cities = [], labelNodes = [];
  function nameCities() {
    const m = new Map();
    for (const it of shown()) {
      const c = it.p.city;
      if (!c) continue;
      const e = m.get(c) || { name: c, x: 0, z: 0, n: 0 };
      e.x += it.x; e.z += it.z; e.n++;
      m.set(c, e);
    }
    // Out to the sea on the coast, to the east inland, where others lie to the west.
    cities = [...m.values()].map((e) => ({ ...e, x: e.x / e.n, z: e.z / e.n })).sort((a, b) => b.n - a.n).slice(0, 12)
      .map((c) => ({ ...c, side: all.some((it) => Math.abs(it.z - c.z) < 7000 && it.x < c.x - 25000) ? 1 : -1 }));
    labelNodes.forEach((n) => labelSizes.unobserve(n));
    labelsEl.innerHTML = cities.map((c) => `<span class="hero-label">${esc(c.name)}</span>`).join('');
    labelNodes = [...labelsEl.children];
    labelNodes.forEach((n) => labelSizes.observe(n));
  }
  // Each name's width, kept by a ResizeObserver so the frame never measures: a name is held inside the window by it.
  const labelSizes = new ResizeObserver((entries) => entries.forEach((e) => { e.target._w = e.borderBoxSize?.[0]?.inlineSize ?? e.target.offsetWidth; }));
  nameCities();
  /**
   * How far a point on screen lies under the drive's first legend, 0 → 1. Wide windows have the legend in the
   * bottom start corner (the page is right to left), narrow ones across the bottom; the names thin out towards it.
   */
  function underLegend(x, y, W, H) {
    if (W <= 900) return Math.min(1, Math.max(0, (y / H - 0.24) / 0.16));
    const d = Math.hypot((W - x) / (0.62 * W), (y - 0.78 * H) / (0.74 * H));
    return Math.min(1, Math.max(0, (1 - d) / 0.38, (y / H - 0.56) / 0.06)); // and nothing under the sheet's line
  }
  const EDGE = 10; // px a name keeps from the window's side
  /** `marks`: the signs as they stand in this frame; a name hangs on its own city's sign. In the opening's flight there are none yet. */
  function layoutLabels(r, marks = null) {
    const op = r > 120000 ? Math.min(1, (r - 120000) / 90000) : 0;
    if (labelsEl._o !== op) { labelsEl._o = op; labelsEl.style.opacity = op; }
    if (!op) return;
    // While the drive's first chapter reads, no city name stands behind its text: drive.js sets labelsEl.veil,
    // 0 → 1, as the legend arrives, and a name under the legend fades by that much.
    const veil = labelsEl.veil || 0;
    const { w: W, h: H } = scene.size();
    // Two names never overlap: the city with more projects keeps its place, a smaller one beside it waits until
    // the camera is near enough for both.
    const taken = [], edge = headerEdge(), rests = !scene.moving() && !scene.zooming();
    cities.forEach((c, i) => {
      const node = labelNodes[i], mid = scene.toScreen(c.x, c.z);
      let s = mid && { ...mid, r: RING }, most = 0;
      if (mid && marks) {
        s = null;
        for (const m of marks) {
          const own = m.items.filter(({ it }) => it.p.city === c.name).length;
          if (own > most || (own && own === most && Math.hypot(m.x - mid.x, m.y - mid.y) < Math.hypot(s.x - mid.x, s.y - mid.y))) { most = own; s = m; }
        }
      }
      if (node._on !== !!s) { node._on = !!s; node.style.display = s ? '' : 'none'; }
      if (!s) return;
      // A name whose place nears the window's edge stays whole inside it; it leaves as the place itself does.
      const half = (node._w || 90) / 2 + EDGE, y = s.y;
      const under = hero.classList.contains('is-driving') ? null : tools();
      const stands = (side) => {
        const x = s.x + side * (half + s.r - 3);
        const clash = x < half || x > W - half || (under && x - half < under.right && y > under.top - 14 && y < under.bottom + 14)
          || taken.some((t) => Math.abs(t.x - x) < t.half + half - EDGE && Math.abs(t.y - y) < 20)
          || marks?.some((m) => m !== s && Math.abs(m.y - y) < m.r + 9 && Math.abs(m.x - x) < m.r + half - EDGE);
        return { x, clash };
      };
      // Its own side first; with a neighbour's sign or name there, the other. With no room on either it waits.
      const first = rests || !c.now ? c.side : c.now; // on the move it keeps the side it has: it never hops to and fro
      let at = stands(first);
      c.now = first;
      if (at.clash) { const other = stands(-first); if (!other.clash) { at = other; c.now = -first; } }
      const { x, clash } = at;
      if (!clash) taken.push({ x, y, half });
      const out = Math.max(-s.x, s.x - W, 0);
      const keep = clash ? 0 : (veil ? 1 - veil * underLegend(x, y, W, H) : 1) * Math.max(0, 1 - out / 24) * Math.min(1, Math.max(0, (y - 10 - edge) / 14));
      const place = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      if (node._place !== place) { node._place = place; node.style.transform = place; }
      const o = keep < 1 ? keep.toFixed(2) : '';
      if (node._o !== o) { node._o = o; node.style.opacity = o; }
    });
  }

  /* ---------------------------------------------------------------- frame */

  /** Where a sign is on its way from the middle of its plan to the corner. */
  const way = (from, to, k) => (from ? { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k } : to);
  let flying = false; // the opening: the signs are hidden, so they aren't laid out either
  let hiddenAt = 0; // when the drive put the signs out of sight
  let ripple = false; // the signs land one after another from the middle of the picture out, once the camera is nearly there
  const landDots = () => { ripple = !reduced; };
  function startRipple(W, H) {
    ripple = false;
    const far = [...pins.values()].filter((b) => !b.hidden).sort((a, b) => Math.hypot(a._at.x - W / 2, a._at.y - H / 2) - Math.hypot(b._at.x - W / 2, b._at.y - H / 2));
    const gap = Math.min(0.05, 0.7 / Math.max(1, far.length));
    far.forEach((b, n) => b.style.setProperty('--wait', `${(n * gap).toFixed(3)}s`));
    if (pinsEl.classList.contains('is-landing')) { pinsEl.classList.remove('is-landing'); void pinsEl.offsetWidth; } // start again if the last ripple is still running
    pinsEl.classList.add('is-landing');
    pinsEl.style.opacity = '';
    gsap.delayedCall(T.land + 0.75, () => pinsEl.classList.remove('is-landing'));
  }
  scene.onFrame((r) => {
    if (flying) { layoutLabels(r); return; }
    const { w: W, h: H } = scene.size(); // no layout reads in the frame: the signs move right after
    if (focus && !scene.moving() && !scene.zooming()) { // dragged away from it
      const v = scene.view();
      if (Math.hypot(v.tx - focus.cx, v.tz - focus.cz) > Math.max(focus.span * 0.8, v.radius * 0.45)) hero.dispatchEvent(new CustomEvent('log:map-out'));
    }
    // With one project up close, only its own sign is on the map.
    const small = [], opened = [], marks = [];
    const inside = (s, d) => s && s.x > d && s.x < W - d && s.y > d && s.y < H - d;
    const under = headerEdge() + RING + 4; // an O with another free corner is not left to be cut by the header
    for (const it of focus ? [focus] : shown()) {
      const s = scene.toScreen(it.x, it.z);
      it.px = s ? it.size * s.k : 0;
      it.open = openness(it.px);
      if (it.open >= 0.5) opened.push([it, s]); else if (inside(s, -EDGE_OUT)) small.push({ x: s.x, y: s.y, stage: it.stage, it });
    }
    /** How far (px) a place is from the nearest sign that already stands; under 0 they would touch. */
    const room = (q, mine) => marks.reduce((d, m) => (m === mine ? d : Math.min(d, Math.hypot(m.x - q.x, m.y - q.y) - m.r - RING - 3)), Infinity);
    marks.push(...gather(small));
    for (const m of [...marks]) {
      const it = m.items.length === 1 ? m.items[0].it : null;
      if (!it || !it.open) continue;
      const to = way(m, beside(scene.toScreen(...it.corners[0]), 0), it.open);
      it.corner = 0;
      if (room(to, m) >= 0) Object.assign(m, to);
    }
    // The O of an open plan stands at one of its corners, and stays there until that corner leaves the window or another
    // sign comes to it. With no corner free it stands on the plan's place, or wherever it has the most room.
    for (const [it, s] of opened) {
      const at = it.corners.map((c, i) => { const q = scene.toScreen(...c); return inside(q, 14) ? way(s, beside(q, i), it.open) : null; });
      if (!at.some(Boolean)) continue;
      at.push(inside(s, 14) ? { x: s.x, y: s.y } : null);
      const free = at.map((q) => (q ? room(q) : -Infinity));
      const clear = (i) => free[i] >= 0 && at[i].y > under;
      if (!clear(it.corner)) {
        const i = free.findIndex((d, n) => clear(n));
        if (i >= 0) it.corner = i; else if (!(free[it.corner] >= 0)) { const n = free.findIndex((d) => d >= 0); it.corner = n < 0 ? free.indexOf(Math.max(...free)) : n; }
      }
      marks.push({ ...at[it.corner], r: RING, stage: it.stage, items: [{ it }] });
    }
    const still = !scene.moving() && !scene.zooming(), px = still ? Math.round : (v) => Math.round(v * 10) / 10; // sharp at rest, smooth on the move
    const seen = new Set();
    // While the scroll holds the camera the signs are out of sight (drive.css), so they rest: moving a hundred of them that
    // nobody sees took most of every frame. They are back in place in the first frame after the camera is given back.
    const drives = hero.classList.contains('is-driving');
    if (!drives) hiddenAt = 0; else hiddenAt ||= performance.now();
    if (drives && !ripple && performance.now() - hiddenAt > T.touch * 1000 + 50) { layoutLabels(r, marks); return; }
    for (const c of marks) {
      const it = c.items.length === 1 ? c.items[0].it : null, id = c.items[0].it.id;
      const b = pinNode(id);
      seen.add(id);
      b._item = it;
      b._cluster = it ? null : c.items.map((p) => p.it);
      b._at = c;
      const up = !!it && it === focus;
      const many = `${c.items.length} פרויקטים`;
      const say = !it ? many : !up ? it.p.title : it.p.page ? 'לעמוד הפרויקט' : '';
      const name = !it ? `${many} במקום הזה` : up ? `לעמוד הפרויקט ${it.p.title}` : `${it.p.title}${it.p.city ? `, ${it.p.city}` : ''}`;
      if (b._say !== say) { b._say = say; b.querySelector('.hero-pin__say').textContent = say; }
      if (b._name !== name) { b._name = name; b.setAttribute('aria-label', name); }
      drawO(b, c.r, c.stage);
      b.classList.toggle('is-open', up);
      const side = c.x < 150 ? 'start' : c.x > W - 150 ? 'end' : ''; // a label near the window's side leans into the map
      if (b._side !== side) { b._side = side; b.dataset.lean = side; }
      const place = `translate(${px(c.x)}px, ${px(c.y)}px)`;
      if (b._place !== place) { b._place = place; b.style.transform = place; }
      const clear = Math.min(1, Math.max(0, (c.y - c.r - headerEdge()) / 10)), o = clear < 1 ? clear.toFixed(2) : ''; // it fades out before the header, never cut in half by it
      if (b._o !== o) { b._o = o; b.style.opacity = o; }
      if (b.hidden) b.hidden = false;
    }
    for (const [id, b] of pins) if (!seen.has(id) && !b.hidden) b.hidden = true;
    if (ripple) startRipple(W, H);
    light((over && planAt(over)) || (pointed && !pointed.hidden && !focus && pointed._item?.open >= 0.5 ? pointed._item : null));
    if (lit) pinOf(lit)?.classList.add('is-lit');

    layoutLabels(r, marks);
    if (compass) {
      const rot = `${((-scene.theta() * 180) / Math.PI).toFixed(2)}deg`;
      if (compass._rot !== rot) { compass._rot = rot; compass.style.setProperty('--rot', rot); }
      wayBack();
    }
  });

  // Pause when off-screen or hidden
  new IntersectionObserver(([e]) => (e.isIntersecting ? scene.resume() : scene.pause())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? scene.pause() : scene.resume()));
  under.addEventListener('change', () => { if (focus) { Object.assign(now, slide()); paint(); } });

  const land = () => { flying = false; hero.classList.remove('is-intro'); };
  let regroup = null;
  return {
    async intro({ hold = null, onLanded = null } = {}) {
      hero.classList.add('is-intro');
      flying = true;
      const home = scene.homeView();
      scene.setBeacons(all, home.tx, home.tz, 1e6);
      // The signs the camera will come down to are made and laid out now, unseen: made as it landed, they stopped it for a moment.
      if (!reduced) for (const it of shown()) if (Math.hypot(it.x - home.tx, it.z - home.tz) < home.radius * 0.6) pinNode(it.id);
      await scene.intro({ hold, onLand: () => { land(); landDots(); onLanded?.(); } });
    },
    /** Straight to a view, with no opening: back from a project's page, or a link to one. */
    arrive(view) { scene.arrive(view); land(); },
    /** A map that opens on a press (/projects): it is there at once, comes a little nearer, and its signs land. */
    async settle() {
      const at = scene.homeView();
      scene.arrive(reduced ? at : { ...at, radius: at.radius * 1.4, phi: 0.12 });
      land();
      if (reduced) return;
      pinsEl.style.opacity = '0';
      gsap.delayedCall(T.land, landDots);
      await scene.home();
    },
    /**
     * One group of projects, or all of them. The camera frames the group; the plans in it that have no place on the
     * map (the whole country's) are named on the start side, if the group has a name (`title`). `all`: no group is chosen.
     */
    refilter({ fit = false, title = '', all: every = !title } = {}) {
      if (focus && !pred(focus.p)) closeProject({ fly: false });
      else if (!focus) closePanel();
      scene.setPlans(features.filter((f) => pred(f.properties)));
      nameCities();
      if (!fit) return;
      if (focus) closeProject({ fly: false });
      // The old group's signs leave at once and the new one's land as the camera gets there; its grounds come up under them.
      if (!reduced) {
        regroup?.kill();
        pinsEl.style.opacity = '0';
        gsap.killTweensOf(now, 'plans');
        now.plans = 0; paint();
        regroup = gsap.timeline().add(landDots, T.scene).to(now, { plans: 1, duration: T.enter, ease: 'power1.out', onUpdate: paint }, T.scene);
      }
      const pts = shown();
      const rest = title ? features.filter((f) => pred(f.properties) && (f.properties.national || !f.geometry)).map((f) => ({ id: f.id, p: f.properties })) : [];
      if (every) scene.home(); else if (pts.length) scene.fit(pts.flatMap(corners), { foot: tools().foot, ...topOf() }); else if (home === 'country') scene.home(); else scene.country();
      if (title && !pts.length) tell(rest.length ? list(title, rest) : `${back}<h2 class="hero-focus__title">${esc(title)}</h2><p class="hero-focus__meta">עדיין אין במפה פרויקטים בקבוצה הזו.</p>`, 0.6);
    },
    focusSlug(slug, opts = {}) {
      const it = all.find((x) => slugOf(x.p) === slug);
      if (!it) return false;
      if (opts.fly === false) scene.arrive(viewOf(it));
      openProject(it, opts);
      return true;
    },
    idOf: (slug) => all.find((x) => slugOf(x.p) === slug)?.id,
    close: closeProject,
    hasPanel: () => !panel.hidden,
    focused: () => (focus ? slugOf(focus.p) : null),
    /** The page's scroll takes the camera (home/drive.js): the project lets go at once, and comes back with the map. */
    park() {
      const it = focus;
      if (it) closeProject({ fly: false }); else closePanel();
      show?.kill();
      regroup?.progress(1).kill();
      Object.assign(now, REST, { on: false });
      scene.site({ on: false });
      scene.fadePlans(1);
      parked = it;
    },
    unpark(cut) {
      if (parked) return openProject(parked, { fly: !!cut });
      Object.assign(now, REST, { on: false });
      paint();
      if (cut) scene.finish(cut);
    },
    scene,
    /** Every project on the map, for the drive's signs over the country. */
    points: all,
  };
}

/** What a group's view has to hold of one project: its place, and the whole of a plan too big to be one place. */
const corners = (it) => (it.span < 8000 ? [[it.x, it.z]] : [[it.x, it.z], [it.cx - it.w / 2, it.cz - it.d / 2], [it.cx + it.w / 2, it.cz + it.d / 2]]);
