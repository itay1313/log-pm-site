/**
 * The roundabout moment (inc/roundabout.php): an aerial roundabout at night shrinks until its ring is the logo's O,
 * the city falls away, the ring turns into the logo, the O's four quarters lock (counter-clockwise, the way traffic
 * turns here), the orange sweeps across the grey, and four thin lines run out of the O to the edges.
 *
 * The stage is fixed over the first screen on the first page of a visit. The page is printed with its first frame already
 * on it, and it waits there for the map (home/opening.js). At the end the map shows through, the logo flies into the
 * header, and the page's own opening starts. Any input hurries it along. Reduced motion never gets here.
 *
 * The camera is one number, the screen size of one logo unit, eased in log space so the rise never stalls high or rushes
 * the end. All this plays while the page is at its busiest, building the map, so nothing here waits for the script: the
 * city is drawn once as a picture, and the browser itself (Web Animations) moves it, the ring and the cars.
 */
import { gsap } from 'gsap';
import { T, EASE } from '../motion-values.js';
import { gates, within, LIFT } from './opening.js';

const LOGO_W = 1005.832; // the logo's viewBox width
const O = { x: 504.108, y: 190, R: 190 }; // the O's centre and outer radius, in logo units
const SCENE = 1200; // the drawing spans -SCENE..SCENE both ways
const TILT = 38, LEVEL = 12; // degrees: how the city lies at the start, and how the ring lies when it becomes the O
const RISE = { delay: 0.35, duration: 2 }; // seconds: a moment over the city with the traffic moving, then the camera rises
const MAX_PIXELS = 16e6; // the largest canvas a phone draws

/** Keyframes of a move the browser plays by itself: `at` gives the frame at each moment of the ease, and the ones between are straight lines. */
const frames = (ease, n, at) => Array.from({ length: n + 1 }, (_, i) => at(gsap.parseEase(ease)(i / n)));

/** An SVG drawing, its styles from the page, on a canvas. */
function paint(g, el) {
  const css = getComputedStyle(el), m = el.transform?.baseVal.consolidate()?.matrix;
  g.save();
  if (m) g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.globalAlpha *= css.opacity;
  if (el.tagName === 'g') {
    for (const child of el.children) paint(g, child);
  } else {
    const of = (name) => +el.getAttribute(name) || 0;
    const shape = new Path2D(el.getAttribute('d') || '');
    if (el.tagName === 'circle') shape.arc(of('cx'), of('cy'), of('r'), 0, 2 * Math.PI);
    if (el.tagName === 'rect') shape.rect(of('x'), of('y'), of('width'), of('height'));
    if (css.fill !== 'none') { g.fillStyle = css.fill; g.fill(shape); }
    if (css.stroke !== 'none') {
      g.strokeStyle = css.stroke;
      g.lineWidth = parseFloat(css.strokeWidth);
      g.setLineDash(css.strokeDasharray === 'none' ? [] : css.strokeDasharray.split(',').map(parseFloat));
      g.stroke(shape);
    }
  }
  g.restore();
}

function roundabout(stage, { headerLogo, onOpen, onDone }) {
  const find = (sel) => stage.querySelector(sel);
  const city = find('.ra__city'), ring = find('.ra__o'), traffic = find('.ra__traffic'), logo = find('.ra__logo .logo');
  const mark = logo?.querySelector('svg');
  if (!city || !ring || !traffic || !mark) return null;

  const cars = [...traffic.children];
  const lines = stage.querySelectorAll('.ra__line');
  const across = stage.querySelectorAll('.ra__line--e, .ra__line--w');
  const down = stage.querySelectorAll('.ra__line--n, .ra__line--s');
  const quarters = [...mark.querySelectorAll('[data-q]')];
  const rest = [...mark.children].filter((el) => el.tagName !== 'defs' && !el.hasAttribute('data-q'));
  const on = mark.querySelector('[data-sweep="on"]');
  const off = mark.querySelector('[data-sweep="off"]');
  let rise, hurried = false, risen = false;
  const moving = []; // what the browser plays by itself
  const move = (el, keys, timing) => { const a = el.animate(keys, { fill: 'both', ...timing }); moving.push(a); return a; };

  // Read the window once, before anything is written.
  const box = stage.getBoundingClientRect(), mb = mark.getBoundingClientRect(), ground = getComputedStyle(stage).backgroundColor;
  const W = box.width, H = box.height;
  const k = mb.width / LOGO_W; // px per logo unit when the ring has become the O
  const cx = mb.left - box.left + O.x * k; // the O's centre on the stage
  const cy = mb.top - box.top + O.y * k;
  const s0 = (0.62 * Math.min(W, H)) / (2 * O.R); // at the start the ring fills most of the short side: the frame inc/roundabout.php prints
  const sEdge = Math.min((Math.max(W, H) / (2 * SCENE)) * 1.15, s0 * 0.8); // below this the drawing's edge would show
  // The city stays whole for most of the rise and goes just before its edge would show. On a wide screen the
  // edge comes early, so the fade starts as late as the edge allows, never at the first frame.
  const sFade = Math.max(Math.min(s0 * 0.9, sEdge * 1.3), sEdge * 1.05); // a very wide window still gets a fade
  const gone = Math.log(s0 / sEdge) / Math.log(s0 / k); // where on the camera's way the city is gone
  /** The camera at c, from the city (0) to the logo (1). The ring lights up while the city goes, so the night is never empty. */
  const camera = (c) => {
    const s = Math.exp(Math.log(s0) + (Math.log(k) - Math.log(s0)) * c);
    return { s, turn: TILT + (LEVEL - TILT) * c, city: gsap.utils.clamp(0, 1, (s - sEdge) / (sFade - sEdge)), lit: gsap.utils.clamp(0, 1, (c - gone + 0.15) / 0.35) };
  };

  /** The city as a picture: as much of it as the camera sees before it is gone, as sharp as the first frame. */
  function picture() {
    const turned = ((TILT - LEVEL) * gone * Math.PI) / 180;
    const x = Math.max(cx, W - cx) / sEdge, y = Math.max(cy, H - cy) / sEdge;
    const w = 2 * (x * Math.cos(turned) + y * Math.sin(turned)), h = 2 * (x * Math.sin(turned) + y * Math.cos(turned)); // logo units
    const px = Math.min(s0 * Math.min(devicePixelRatio, 2), Math.sqrt(MAX_PIXELS / (w * h)));
    const canvas = document.createElement('canvas');
    canvas.className = 'ra__picture';
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(h * px);
    Object.assign(canvas.style, { width: `${w * s0}px`, height: `${h * s0}px`, left: `${cx - (w * s0) / 2}px`, top: `${cy - (h * s0) / 2}px` });
    const g = canvas.getContext('2d', { alpha: false });
    g.fillStyle = ground;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(px, 0, 0, px, canvas.width / 2, canvas.height / 2);
    for (const child of city.children) paint(g, child);
    return canvas;
  }

  // Cars keep moving under everything: round the ring counter-clockwise, in and out along the arms.
  function drive() {
    const [turning, ...driving] = cars;
    move(turning, { transform: ['rotate(0deg)', 'rotate(-360deg)'] }, { duration: 22000, iterations: Infinity });
    driving.forEach((car, i) => {
      const inbound = car.dataset.raLane === 'in';
      const [from, to] = inbound ? [1150, 215] : [205, 1150];
      const keys = frames(inbound ? 'power1.out' : 'power1.in', 12, (p) => ({ transform: `rotate(${car.dataset.deg}deg) translateX(${((from + (to - from) * p) * s0).toFixed(1)}px)` }));
      move(car, keys, { duration: 6500, iterations: Infinity, delay: -i * 1700 });
    });
    move(traffic, { opacity: [0, 1] }, { duration: T.land * 1000 }); // they fade with the city one by one (goUp): one animation to a property
  }

  /** The camera rises. */
  function goUp() {
    if (rise) return;
    const timing = { delay: RISE.delay * 1000, duration: RISE.duration * 1000 };
    const film = (at) => frames(EASE.travel, 48, (c) => at(camera(c)));
    rise = move(find('.ra__picture'), film((v) => ({ transform: `rotate(${v.turn - TILT}deg) scale(${v.s / s0})`, opacity: v.city })), timing);
    move(ring, film((v) => ({ transform: `rotate(${v.turn}deg) scale(${v.s / (2 * k)})`, opacity: v.lit })), timing);
    move(traffic, film((v) => ({ transform: `rotate(${v.turn}deg) scale(${v.s / s0})` })), timing);
    const fade = film((v) => ({ opacity: v.city }));
    cars.forEach((car) => move(car, fade, timing));
    if (hurried) moving.forEach((a) => a.updatePlaybackRate(4));
    rise.finished.then(() => { risen = true; tl.play(); }, () => {});
  }

  // The first frame: deep in the city, the logo not there yet, the lines not drawn.
  const drawn = picture();
  city.replaceWith(drawn);
  Object.assign(ring.style, { left: `${cx - 2 * O.R * k}px`, top: `${cy - 2 * O.R * k}px`, width: `${4 * O.R * k}px` }); // twice the size it ends on: sharp on the way there too
  Object.assign(traffic.style, { left: `${cx}px`, top: `${cy}px`, transform: `rotate(${TILT}deg)` });
  traffic.style.setProperty('--ra-u', `${s0}px`);
  gsap.set(logo, { opacity: 0 });
  gsap.set(across, { scaleX: 0 });
  gsap.set(down, { scaleY: 0 });
  gsap.set(quarters, { svgOrigin: `${O.x} ${O.y}`, rotation: LEVEL });
  gsap.set(rest, { opacity: 0 });
  if (on && off) { gsap.set(on, { attr: { width: 0 } }); gsap.set(off, { attr: { x: 0, width: LOGO_W } }); }
  stage.classList.add('is-live');
  drive();

  const tl = gsap.timeline({ paused: true, onComplete: onDone });
  // The ring is the O now: the logo takes over, its letters come up beside it, its quarters lock.
  tl.set(logo, { opacity: 1 })
    .add(() => { moving.forEach((a) => a.cancel()); [drawn, ring, traffic].forEach((el) => el.remove()); }, '<')
    .to(rest, { opacity: 1, duration: 0.5, ease: 'power1.out', stagger: 0.04 }, '<')
    .to(quarters, { rotation: 0, duration: T.enter, ease: EASE.land }, '<')
    .addLabel('locked', '-=0.2');
  if (on && off) {
    tl.to(on, { attr: { width: LOGO_W }, duration: T.enter, ease: EASE.line }, 'locked')
      .to(off, { attr: { x: LOGO_W, width: 0 }, duration: T.enter, ease: EASE.line }, 'locked');
  }
  // The roads go on without the city: four thin lines out of the O's cuts, to the edges.
  tl.to(across, { scaleX: 1, duration: T.enter, ease: EASE.line, stagger: 0.06 }, 'locked+=0.25')
    .to(down, { scaleY: 1, duration: T.enter, ease: EASE.line, stagger: 0.06 }, 'locked+=0.31')
    .add(gates.soon.open, 'locked')
    .addLabel('open', `locked+=${LIFT}`) // the lines are nearly at the edges: the night lifts as they get there
    .addPause('open-=0.01', () => within(gates.ready.passed, hurried ? 0 : 4).then(() => tl.play()))
    .add(onOpen, 'open')
    .to(stage, { backgroundColor: 'transparent', duration: T.enter, ease: EASE.travel }, 'open')
    .to(lines, { opacity: 0, duration: 0.7, ease: 'power1.in' }, 'open+=0.15');
  if (headerLogo) {
    tl.add(() => {
      // The stage's logo flies into the header's, then hands over to it.
      const a = logo.getBoundingClientRect();
      const b = headerLogo.getBoundingClientRect();
      gsap.to(logo, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: b.width / a.width,
        duration: T.scene, ease: EASE.line,
      });
    }, 'open');
    tl.to({}, { duration: T.scene }, 'open');
  } else {
    tl.to(logo, { opacity: 0, duration: 0.6 }, 'open+=0.3');
  }

  within(gates.here.passed, 6).then(goUp);
  return {
    hurry() {
      if (!hurried) moving.forEach((a) => a.updatePlaybackRate(4));
      hurried = true;
      tl.timeScale(4);
      if (risen) tl.play(); else goUp();
    },
  };
}

/** The home's opening: the first page of a visit, motion allowed (the head script set .ra-intro). */
export function openHome(stage) {
  const html = document.documentElement;
  const headerLogo = document.querySelector('.site-header__logo .logo');
  stage.style.animation = 'none'; // the CSS fallback that hides a stage the script never took
  if (headerLogo) headerLogo.style.animation = 'none';
  try { sessionStorage.setItem('log-ra', '1'); sessionStorage.setItem('log-logo', '1'); } catch { /* storage blocked */ }

  const events = ['pointerdown', 'wheel', 'keydown', 'touchstart'];
  let hurry = () => {};
  const off = () => events.forEach((e) => removeEventListener(e, hurry));
  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    document.dispatchEvent(new CustomEvent('log:opened'));
  };
  const finish = () => {
    gates.soon.open();
    open();
    if (headerLogo) headerLogo.style.opacity = '';
    stage.remove();
    html.classList.remove('ra-intro');
    off();
  };
  const ra = roundabout(stage, { headerLogo, onOpen: open, onDone: finish });
  if (!ra) return finish();

  // Any input means "I'm here for the site": the moment plays out four times faster.
  hurry = () => ra.hurry();
  events.forEach((e) => addEventListener(e, hurry, { passive: true }));
}
