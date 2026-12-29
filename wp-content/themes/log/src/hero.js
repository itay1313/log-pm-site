/**
 * Home map: what the visitor can do with it, and where that is kept.
 *
 * The opening screen is the map and nothing else (LOG, 23.12.2026): three buttons on its own side choose which group of
 * projects it shows, and the dots do the rest (hero/map3d.js). Searching and filtering by stage or authority live on
 * /projects, where there is a list to filter.
 *
 * State is in the address: /?area=renewal&p={slug}. Opening a project from its dot is a step in the browser's history,
 * so Back closes it and returns to the map; Back from the project's page returns to the project on the map. The view
 * itself (where the camera stood) is kept for the session, so coming back never plays the opening again.
 *
 * Without WebGL, or if the map fails, the list of projects takes its place.
 */
import { gates, wait, within, LIFT } from './home/opening.js';
import { track } from './consent.js';
import { breathe } from './breathe.js';
import { showCredit } from './hero/credit.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const placeOf = (p) => [...new Set([p.city, p.authorityName].filter(Boolean))].join(' · ');
const VIEW = 'log-map-view';

export async function initHero(hero) {
  const buttons = [...hero.querySelectorAll('.hero-area')];
  const said = hero.querySelector('.hero-said');
  const drawer = hero.querySelector('.hero-drawer');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const query = () => new URLSearchParams(location.search);
  const known = (a) => (buttons.some((b) => b.dataset.area === a) ? a : '');
  let area = known(query().get('area'));
  let open = query().get('p'); // the project the camera is with
  let map = null;

  // The map's code and its projects set out together: neither waits for the other.
  const code = webgl() ? import('./hero/map3d.js') : null;
  code?.catch(() => {}); // answered below, where the list takes the map's place
  const features = (await fetch(`${window.LOG.rest}map`).then((r) => r.json())).features;
  const pred = (p) => !area || p.area === area;

  /* ---------------------------------------------------------------- the address */

  /** Write the state; `push` makes it a step Back can undo. Everything else in the address (UTM tags) stays. */
  function write({ push = false } = {}) {
    const q = query();
    for (const [k, v] of [['area', area], ['p', open]]) { if (v) q.set(k, v); else q.delete(k); }
    const qs = q.toString();
    const url = location.pathname + (qs ? `?${qs}` : '') + location.hash;
    if (url === location.pathname + location.search + location.hash) return;
    if (push) history.pushState({ mapStep: true }, '', url); else history.replaceState(history.state, '', url);
  }
  /** Leave the project: undo the step that opened it, or take it out of the address if there was none. */
  function leaveProject(how) {
    map.close(how);
    if (!open) return;
    open = null;
    if (history.state?.mapStep && scrollY <= 2) history.back(); else write();
  }
  addEventListener('popstate', () => {
    const p = query().get('p'), a = known(query().get('area'));
    if (a !== area) setArea(a, { silent: true });
    if (p === open || !map) return;
    open = p;
    if (p) map.focusSlug(p); else map.close();
  });

  /* ---------------------------------------------------------------- the three groups */

  const name = () => buttons.find((b) => b.dataset.area === area)?.textContent.trim() || '';
  function mark() {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.area === area)));
    hero.classList.toggle('is-filtered', !!area);
  }
  function setArea(next, { silent = false } = {}) {
    area = next;
    slide();
    open = null; // the group is looked at from above: a project that was open lets go
    mark();
    const n = features.filter((f) => pred(f.properties)).length;
    said.textContent = `${area ? name() : 'כל הפרויקטים'}: ${n === 1 ? 'פרויקט אחד' : `${n} פרויקטים`}`;
    if (map) { map.refilter({ fit: true, title: name() }); } else if (!drawer.hidden) renderList();
    if (silent) return;
    write();
    track('filter', { filter: 'area', value: area || 'all', where: 'map' });
  }
  buttons.forEach((b) => b.addEventListener('click', () => setArea(b.dataset.area === area ? '' : b.dataset.area)));
  mark();
  // The dot goes to stand over the group that was chosen, and back to the crossing.
  const rail = hero.querySelector('.hero-rail'), dot = rail?.querySelector('.hero-rail__dot');
  function slide() {
    const on = buttons.find((b) => b.dataset.area === area);
    if (!dot) return;
    const at = on?.getBoundingClientRect();
    rail.style.setProperty('--slide', at ? `${Math.round(at.left + at.width / 2 - rail.getBoundingClientRect().left - dot.offsetLeft - dot.offsetWidth / 2)}px` : '0px');
  }
  slide();
  addEventListener('resize', slide);
  document.fonts.ready.then(slide);

  /* ---------------------------------------------------------------- without the map: the list */

  function renderList() {
    const items = features.filter((f) => pred(f.properties)).sort((a, b) => a.properties.title.localeCompare(b.properties.title, 'he'));
    drawer.innerHTML = `<table class="hero-table">
        <thead><tr>${['שם', 'מקום', 'תחום', 'שלב'].map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
        <tbody>${items.map(({ properties: p }) => `<tr><th scope="row">${p.page ? `<a href="${esc(p.url)}">${esc(p.title)}</a>` : esc(p.title)}</th>${[placeOf(p), p.domainName, p.stageLabel].map((v) => `<td>${esc(v || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="link-row"><a href="${esc(drawer.dataset.projects)}">לכל הפרויקטים</a></p>`;
    drawer.hidden = false;
  }
  const letIn = () => { for (const g of ['here', 'ready', 'landed']) gates[g].open(); }; // nothing on this page to wait for
  const fallback = (err) => {
    if (err) console.error(err);
    letIn();
    map = null;
    hero.classList.add('no-webgl');
    renderList();
  };
  if (!code) return fallback();

  /* ---------------------------------------------------------------- the map */

  try {
    const { mount3D } = await code;
    map = await mount3D(hero, features, {
      pred,
      onHere: gates.here.open,
      onFocus(slug, { push = false } = {}) {
        if (!slug || slug === open) return; // leaving is leaveProject()'s, which knows about the history
        const step = push && !open;
        open = slug;
        write({ push: step });
        track('map_popup_open', { project: slug });
      },
    });
  } catch (err) {
    return fallback(err);
  }
  gates.landed.passed.then(() => showCredit(hero));
  hero.addEventListener('log:map-back', () => leaveProject());
  hero.addEventListener('log:map-out', () => leaveProject({ fly: false }));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !map.hasPanel() || hero.classList.contains('is-driving') || document.querySelector('dialog[open]')) return;
    leaveProject();
  });

  /** On the first page of a visit the stage goes first (home/opening.js). Out of sight behind it, the map draws nothing. */
  async function turn() {
    gates.ready.open();
    await within(gates.soon.passed, 0.4); // long enough for the country to be drawn once
    map.scene.pause();
    await gates.soon.passed;
    map.scene.resume();
    await wait(LIFT / 2); // the land is already drawing itself as the night lifts
  }

  // Where the camera stood, for whoever comes back to this page.
  const home = map.scene.homeView();
  let stood = null;
  const keep = () => { try { sessionStorage.setItem(VIEW, JSON.stringify({ at: location.search, view: stood || map.scene.view() })); } catch { /* storage blocked */ } };
  addEventListener('pagehide', keep);
  hero.addEventListener('log:map-go', () => { stood = map.scene.view(); }); // before it dives on into the project's page
  // Back from a project's page to a page the browser kept alive: stand where it stood (motion.js lifts the cover).
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (stood && scrollY <= 2) map.scene.arrive(stood);
    stood = null;
  });
  let saved = null;
  if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    try { saved = JSON.parse(sessionStorage.getItem(VIEW) || 'null'); } catch { /* nothing kept */ }
    if (saved?.at !== location.search) saved = saved && { view: null };
  }

  await breathe(); // the scene was one long piece of work: let the visitor in before the next
  // The drive: the scroll takes the camera from here on down the page (reduced motion keeps the map still).
  // A phone on its side is too low for chapters of one screen each: there they follow one another as plain sections.
  if (!still && !matchMedia('(max-height: 480px)').matches) import('./home/drive.js').then((m) => m.initDrive(hero, map, features)).catch((err) => console.error(err));
  if (open) {
    // A project in the address: come straight to it. A visitor who comes back stands there already.
    letIn();
    map.arrive(home);
    if (!map.focusSlug(open, { fly: !saved })) { open = null; write(); }
  } else if (saved) {
    letIn();
    map.arrive(saved.view || home);
    if (area && !saved.view) map.refilter({ fit: true, title: name() });
  } else {
    await map.intro({ hold: document.documentElement.classList.contains('ra-intro') ? turn : null, onLanded: gates.landed.open });
    if (area) map.refilter({ fit: true, title: name() });
  }
}

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
