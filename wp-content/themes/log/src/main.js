import { initRest } from './rest.js';
import './styles/main.css';
import { initConsent, track } from './consent.js';

// A page that opens on its map says so before anything stands on that edge of the screen: the cookie bar would jump.
if (document.getElementById('hero') && scrollY < innerHeight * 0.4) document.body.classList.add('at-map');
initConsent();
// Projects archive: search and filters, gallery ↔ map, URL state. The map itself loads the first time it is asked for.
// It says which cards the page starts with, so the motion waits for it and prepares only those.
const list = document.getElementById('projects')
  && import('./projects.js').then((m) => m.initProjects()).catch((err) => console.error(err)).then(() => document.getElementById('projects-grid')?.classList.add('is-ready'));
import('./motion.js').then(async (m) => { await list; return m.initMotion(); }).catch(() => document.documentElement.classList.remove('js-motion'));

// Measurement events that belong to a page load (spec v6 §21). Nothing personal is sent.
{
  const from = (() => {
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (!r || r.origin !== location.origin) return r ? 'external' : 'direct';
      if (r.pathname === '/') return new URLSearchParams(r.search).get('p') ? 'map' : 'home';
      if (r.pathname.startsWith('/projects')) return new URLSearchParams(r.search).get('view') === 'map' ? 'map' : 'list';
      if (r.pathname.startsWith('/search')) return 'search';
      return 'site';
    } catch { return 'direct'; }
  })();
  const utm = new URLSearchParams(location.search).get('utm_source');
  const project = document.querySelector('.project[data-project]');
  if (project) track('project_view', { project: project.dataset.project, from });
  const job = document.querySelector('.job[data-job]');
  if (job) track('job_view', { job: job.dataset.job, source: utm || from });
  const search = document.querySelector('[data-search-term]');
  if (search?.dataset.searchTerm) track('search', { term: search.dataset.searchTerm, where: 'site', results: Number(search.dataset.searchResults) });
}

/**
 * Entry. Everything heavy (the map) is a dynamic import, so pages that don't
 * mount it never pay for it.
 */

// The gantry: the header turns into a solid navy bar once the page moves.
const header = document.querySelector('.site-header');
if (header) {
  const solid = () => header.classList.toggle('is-solid', scrollY > 8);
  addEventListener('scroll', solid, { passive: true });
  solid();
}

// The book's print on the night of an opener that stands on no photograph (fx/riso.js).
for (const op of document.querySelectorAll('.opener:not(.opener--place, .control-story *, .control-story)')) {
  const print = document.createElement('canvas');
  print.className = 'sheet-print';
  print.setAttribute('aria-hidden', 'true');
  op.append(print);
  import('./fx/riso.js').then((m) => m.riso(print, op, { cell: innerWidth < 700 ? 4 : 6, density: 0.4, still: matchMedia('(prefers-reduced-motion: reduce)').matches }));
}

// The logo assembles on the first page of a visit. The head script set .logo-intro (motion allowed, not seen yet).
// On the home the roundabout does it instead (.ra-intro): the aerial ring becomes the O and lands in the header.
{
  const html = document.documentElement;
  const logo = document.querySelector('.site-header .logo[data-animate]');
  const ra = document.querySelector('.ra--home');
  if (ra && html.classList.contains('ra-intro')) {
    html.classList.remove('logo-intro');
    import('./home/roundabout.js').then((m) => m.openHome(ra)).catch(() => {
      html.classList.remove('ra-intro');
      document.dispatchEvent(new CustomEvent('log:opened'));
    });
  } else if (logo && html.classList.contains('logo-intro')) {
    import('./lines/logo.js').then((m) => m.assemble(logo)).catch(() => html.classList.remove('logo-intro'));
  } else {
    html.classList.remove('logo-intro');
  }
}

// The menu: a modal dialog (focus stays inside, Esc closes, the page behind is inert). The map pauses under it. Its
// drawing (menu.js) is fetched as the pointer or the focus comes near the button, and the names work without it.
const menu = document.getElementById('site-menu');
const menuBtn = document.querySelector('.menu-toggle');
if (menu?.showModal && menuBtn) {
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let closing = false, field = null;
  const fetchField = () => (field ??= import('./menu.js').then((m) => m.initMenu(menu)).catch(() => null));
  for (const e of ['pointerenter', 'focus', 'touchstart']) menuBtn.addEventListener(e, fetchField, { once: true, passive: true });
  const open = () => {
    // The scrollbar goes and its room stays (header.css). Measured before and after: innerWidth has no fractions, the page does.
    const root = document.documentElement, wide = () => root.getBoundingClientRect().width;
    root.style.removeProperty('--bar');
    const page = wide();
    document.body.classList.add('menu-open');
    root.style.setProperty('--bar', `${wide() - page}px`);
    menu.showModal();
    menuBtn.setAttribute('aria-expanded', 'true');
    window.LOGhero?.pause();
    fetchField().then((f) => menu.open && f?.open());
    if (!still()) import('./motion.js').then((m) => m.menuIn(menu)).catch(() => {});
  };
  const close = async () => {
    if (closing || !menu.open) return;
    closing = true;
    if (!still()) await import('./motion.js').then((m) => m.menuOut(menu)).catch(() => {});
    menu.close();
    closing = false;
  };
  menuBtn.addEventListener('click', open);
  menu.querySelector('.gantry__close')?.addEventListener('click', close);
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  menu.addEventListener('close', () => {
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    window.LOGhero?.resume();
    field?.then((f) => f?.close());
    menuBtn.focus();
  });
}

// Back links on level-3 pages (spec v6 §5): when the visitor came from the area page (or, for projects,
// from the home map), go back in history so search, filters, view, open popup and scroll are as they left them.
// From outside the site, the link simply leads to the area page.
for (const link of document.querySelectorAll('a[data-back]')) {
  let from = null;
  try { from = document.referrer ? new URL(document.referrer) : null; } catch { /* no referrer */ }
  if (!from || from.origin !== location.origin) continue;
  const trim = (p) => p.replace(/\/+$/, '');
  const fromHome = from.pathname === '/' && link.dataset.backHome;
  if (!fromHome && trim(from.pathname) !== trim(new URL(link.href).pathname)) continue; // the area page itself, not a sibling item
  if (fromHome) { link.textContent = link.dataset.backHome; link.href = from.href; }
  link.addEventListener('click', (e) => {
    if (history.length < 2) return;
    e.preventDefault();
    history.back();
  });
}

// Job application in a dialog over the job page (spec v6 §14). Closing returns to the page.
const applyDialog = document.getElementById('apply');
if (applyDialog?.showModal) {
  let opener = null;
  const open = (btn) => { opener = btn || null; applyDialog.showModal(); applyDialog.querySelector('input:not([type=hidden]):not(.hp)')?.focus(); };
  document.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => open(b)));
  applyDialog.querySelector('.apply-dialog__close')?.addEventListener('click', () => applyDialog.close());
  applyDialog.addEventListener('click', (e) => { if (e.target === applyDialog) applyDialog.close(); });
  applyDialog.addEventListener('close', () => opener?.focus());
  if (location.hash === '#apply') open();
}

// Tabs (clients by body type): arrow keys move between tabs, one panel shown at a time.
for (const wrap of document.querySelectorAll('[data-tabs]')) {
  const tabs = [...wrap.querySelectorAll('[role=tab]')];
  if (!tabs.length) continue;
  const select = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; // RTL: left is next
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });
  select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0]);
}

// Team tabs: filter people by organisational unit
const teamGrid = document.getElementById('team-grid');
if (teamGrid) {
  const chips = document.querySelectorAll('.filters--chips .chip');
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
      const f = chip.dataset.filter;
      for (const card of teamGrid.children) card.hidden = !!f && !(card.dataset.unit || '').split(' ').includes(f);
    })
  );
}

// Knowledge center: type tabs, search, year, load more
if (document.getElementById('knowledge-grid')) {
  import('./knowledge.js').then((m) => m.initKnowledge());
}

// Forms: contact and apply
if (document.querySelector('form[data-endpoint]')) {
  import('./forms.js').then((m) => m.initForms());
}

// Project page: mini-map, lightbox, video in view
if (document.querySelector('.project')) {
  import('./project.js').then((m) => m.initProject());
}

// Home map: interface first, then the 3D layer (reduced motion gets the map without animation).
const hero = document.getElementById('hero');
// While a map fills the screen (home, /projects), phones park the lane bar: the map's own tools stand on that edge. Off
// screen the map stops drawing.
const mapStage = document.querySelector('.hero');
if (mapStage) {
  new IntersectionObserver(([e]) => {
    document.body.classList.toggle('at-map', e.intersectionRatio > 0.35 && !mapStage.classList.contains('is-driving'));
    if (document.body.classList.contains('menu-open')) return;
    if (e.isIntersecting) window.LOGhero?.resume(); else window.LOGhero?.pause();
  }, { threshold: [0, 0.35, 0.6] }).observe(mapStage);
}
if (hero) import('./hero.js').then((m) => m.initHero(hero)).catch((err) => { console.error(err); hero.classList.add('no-webgl'); });

// The clients' strip runs only while it is seen: a strip that moves out of the window still costs every frame of the page.
const strips = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting)), { rootMargin: '10% 0px' });
document.querySelectorAll('.logo-run').forEach((el) => strips.observe(el));

// Under the map: the practice areas beside their town, and the control company's chapter.
{
  const areas = document.querySelector('.areas'), square = document.querySelector('.square');
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 480px)').matches;
  // The chapters take their height now, with the page's first layout, and not in a second one when the script arrives.
  if ((areas || square) && !still) document.documentElement.classList.add('scan-on');
  if (areas || square) import('./home/areas.js').then((m) => { if (areas) m.initAreas(areas, still); if (square) m.initSquare(square, still); })
    .catch((err) => { console.error(err); document.documentElement.classList.remove('scan-on'); });
}

// The control company: one drawing beside the words, and the method's four small ones.
{
  const story = document.querySelector('.control-story');
  if (story) import('./control/control.js').then((m) => m.initControl(story)).catch((err) => { console.error(err); story.classList.add('is-plain'); });
  const steps = document.querySelectorAll('[data-method-figure]');
  if (steps.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) import('./control/method.js').then((m) => m.initMethod(steps)).catch(() => {});
}

// What moves by itself, and the one switch that stops it: the film behind a band of text (template-parts/video-bg.php) and the rest.
{
  const rest = document.querySelector('[data-rest]');
  if (rest) initRest(rest);
  const films = [...document.querySelectorAll('[data-vbg]')];
  if (films.length) import('./video-bg.js').then((m) => m.initVideoBg(films)).catch(() => {});
  const city = document.querySelector('.city');
  if (city && !matchMedia('(prefers-reduced-motion: reduce)').matches) import('./home/film.js').then((m) => m.initCity(city)).catch(() => {});
}
