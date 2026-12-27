/**
 * A project's own page: the plan lit on the quiet city, as on the big map (LOG, 24.12.2026: "ככה זה צריך להיות"). It is a
 * picture and not a tool: nothing on it takes the wheel or a finger, and a press goes to the project on the big map.
 * It lays itself out once, as it comes into view, and then the camera goes slowly round it.
 */
import { createScene } from './scene.js';
import { REST, extent, layOut, show } from './plan.js';
import { SIGN, RING, beside, drawO, shapeOf } from './sign.js';
import { toLocal } from './geo.js';
import { showCredit, showNote } from './credit.js';

export async function mountPlan(el) {
  const stage = el.querySelector('.plan__stage'), sign = el.querySelector('.plan__sign');
  const { lng, lat, boundary, stage: step, open } = JSON.parse(el.querySelector('script').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [x, z] = toLocal(lng, lat);
  const plan = extent(boundary, x, z);
  // The same sign as on the big map: the O at the plan's corner, or on its place where there is no outline to draw.
  const corner = shapeOf(boundary).corners[0];
  sign.innerHTML = SIGN;
  drawO(sign, RING, step);

  const scene = await createScene(stage, { reduced });
  const view = () => scene.planView(plan.ring, innerWidth <= 760 ? { halfW: 0.4, halfH: 0.3 } : { halfW: 0.3, halfH: 0.34 });
  let at = view();
  const state = { ...REST, on: !!boundary, plans: 0 };
  if (boundary) scene.setSite(boundary);
  show(scene, state);
  scene.arrive(reduced ? at : { ...at, radius: at.radius * 1.5, phi: at.phi * 0.7, theta: 0 });
  const tall = boundary && scene.coverSite(plan.box, at.radius) ? scene.tall(at.radius) : 1;
  if (boundary && !open) scene.planOpenGround().then((any) => showNote(el, any));
  if (!reduced) await scene.warm();
  scene.onFrame(() => {
    const at = scene.toScreen(...(corner || [x, z])), s = at && corner ? beside(at, 0) : at;
    sign.hidden = !s;
    if (s) sign.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
  });
  el.classList.add('is-ready');

  let laid = false;
  const lay = () => {
    laid = true;
    showCredit(el);
    const tl = layOut(state, { wait: 0.7, tall }).eventCallback('onUpdate', () => show(scene, state));
    if (reduced) { tl.progress(1); show(scene, state); } else scene.goTo(at, { duration: 2.6 });
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) scene.resume(); else scene.pause();
    if (!laid && e.intersectionRatio > 0.35) lay();
  }, { threshold: [0, 0.35] }).observe(el);
  document.addEventListener('visibilitychange', () => (document.hidden ? scene.pause() : scene.resume()));
  addEventListener('resize', () => { at = view(); if (laid) scene.goTo(at, { duration: reduced ? 0 : 0.9 }); });
}
