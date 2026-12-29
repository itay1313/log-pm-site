/**
 * /projects: one bar over two views of the same projects, the gallery and the map (archive-log_project.php).
 *
 * The bar: free search and three filters (plan type, planning status, client), one value each. The state lives in the
 * query string, so a filtered view can be shared and back/forward step through it:
 *   /projects?q=חולון&type=מתארית&stage=stage-2&client=עיריית-חולון&view=map&p={slug}
 *
 * The map is the home page's own map (hero/map3d.js), over the whole country, and works the same way: a dot brings the
 * camera down to its project, Back, Escape or "חזרה למפה" returns, scrolling down from the resting view goes on down
 * the page. It loads the first time it is asked for.
 */
import { gsap } from 'gsap';
import { PICKS, TAGS, FILTERS, bringIn, matches as match, mergeQuery, setOptionCounts } from './filter.js';
import { track } from './consent.js';
import { T, EASE } from './motion-values.js';
import { showCredit } from './hero/credit.js';

export function initProjects() {
  const page = document.getElementById('projects');
  const dock = page.querySelector('.finder-dock');
  const form = page.querySelector('.finder');
  const grid = document.getElementById('projects-grid');
  const stage = document.getElementById('projects-map');
  const national = document.getElementById('projects-national');
  if (!form || !grid) return;
  const search = form.querySelector('input[name=q]');
  const selects = Object.fromEntries(PICKS.map((k) => [k, form.querySelector(`select[name=${k}]`)]).filter(([, el]) => el));
  const tags = Object.fromEntries(TAGS.map((k) => [k, form.querySelector(`.finder__tag[data-param=${k}]`)]));
  const viewButtons = [...form.querySelectorAll('.finder__view button')];
  const openBtn = form.querySelector('.finder__open');
  const clear = form.querySelector('.finder__clear');
  const count = form.querySelector('.finder__count');
  const empty = document.getElementById('projects-empty');
  const featured = document.getElementById('projects-featured');
  const moreBtn = document.getElementById('projects-more');
  const cards = [...grid.children];
  const rows = [...(national?.querySelectorAll('li') || [])];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAGE = 24;

  let limit = PAGE;
  let view = 'grid';
  let state = {};        // the bar as it was last applied
  let found = new Set(); // the ids of the projects that answer it
  let open = null;       // the project the map's camera is with
  let map = null, loading = null;
  let mapHas = '';       // the state the map last framed

  const readUrl = () => {
    const q = new URLSearchParams(location.search);
    return { q: q.get('q') || '', view: q.get('view') === 'map' && webgl() ? 'map' : 'grid', p: q.get('p'), ...Object.fromEntries(FILTERS.map((k) => [k, q.get(k) || ''])) };
  };
  const readBar = () => ({ q: search.value.trim(), ...Object.fromEntries(FILTERS.map((k) => [k, (selects[k] ? selects[k].value : tags[k]?.dataset.value) || ''])) });
  const isOn = (s) => !!s.q || FILTERS.some((k) => s[k]);

  /** Write the address; `push` makes it a step Back can undo, `opened` marks the step that opened a project on the map. */
  function writeUrl({ push = false, opened = false } = {}) {
    const q = mergeQuery(location.search, state, { view: view === 'map' ? 'map' : '', p: view === 'map' ? open : '' });
    const url = location.pathname + (q ? `?${q}` : '');
    if (url === location.pathname + location.search) return;
    if (push) history.pushState({ limit, opened }, '', url); else history.replaceState({ ...history.state, limit }, '', url);
  }

  /* ---------------------------------------------------------------- what answers */

  function apply() {
    state = readBar();
    found = new Set();
    let shown = 0;
    const came = [];
    for (const el of cards) {
      const ok = match(state, el.dataset);
      if (ok) { shown++; found.add(Number(el.dataset.id)); }
      const hide = !ok || shown > limit;
      if (el.hidden && !hide) came.push(el);
      el.hidden = hide;
    }
    for (const el of rows) el.hidden = !match(state, el.dataset);
    bringIn(came);
    moreBtn.hidden = shown <= limit;

    // Each choice says how many it would leave, given the search and the other filters.
    for (const [k, sel] of Object.entries(selects)) {
      const n = {};
      for (const el of cards) if (match(state, el.dataset, k)) n[el.dataset[k]] = (n[el.dataset[k]] || 0) + 1;
      setOptionCounts(sel, n);
      sel.parentElement.classList.toggle('is-set', !!sel.value);
      sel.previousElementSibling.textContent = sel.value ? sel.selectedOptions[0].textContent : '';
    }
    const on = isOn(state), picked = FILTERS.filter((k) => state[k]).length;
    page.classList.toggle('is-filtered', on); // the featured projects stand only over the whole list
    const said = Object.values(selects).filter((sel) => sel.value).map((sel) => sel.selectedOptions[0].textContent); // the words in the row stay as they are, so what was chosen is said here
    count.textContent = on ? [...said, !shown ? 'לא נמצאו פרויקטים' : shown === 1 ? 'פרויקט אחד' : `${shown.toLocaleString('he-IL')} פרויקטים`].join(', ') : '';
    clear.hidden = !on;
    openBtn.dataset.count = picked || '';
    empty.hidden = shown > 0;
    if (national) national.classList.toggle('is-empty', rows.every((el) => el.hidden));
    frameMap();
    return shown;
  }

  /** The map follows the bar: it frames what answers, or the whole country when nothing is asked. */
  let framing = null;
  function frameMap() {
    const now = JSON.stringify(state);
    if (!map || view !== 'map' || mapHas === now) return;
    framing?.kill();
    framing = gsap.delayedCall(mapHas ? 0.25 : 0, () => { // a word being typed isn't followed letter by letter
      mapHas = now;
      if (open && !found.has(map.idOf(open))) { open = null; writeUrl(); }
      map.refilter({ fit: true, all: !isOn(state) });
    });
  }

  /* ---------------------------------------------------------------- the map */

  function mount() {
    loading ||= Promise.all([import('./hero/map3d.js'), fetch(`${window.LOG.rest}map`).then((r) => r.json())]).then(async ([{ mount3D }, { features }]) => {
      map = await mount3D(stage, features, {
        home: 'country',
        covered: () => form.getBoundingClientRect().bottom, // what the header and the bar stand over
        pred: (p) => found.has(p.id),
        onFocus(slug, { push = false } = {}) {
          if (!slug || slug === open) return;
          const opened = push && !open;
          open = slug;
          writeUrl({ push: opened, opened });
          track('map_popup_open', { project: slug });
        },
      });
      stage.addEventListener('log:map-back', () => leaveProject());
      stage.addEventListener('log:map-out', () => leaveProject({ fly: false }));
      mapHas = JSON.stringify(state);
      showCredit(stage);
      const wanted = open;
      if (wanted) { map.arrive(map.scene.homeView()); if (!map.focusSlug(wanted)) { open = null; writeUrl(); } return; }
      await map.settle();
      if (isOn(state)) map.refilter({ fit: true, all: false });
    }).catch((err) => { console.error(err); map = null; setView('grid'); writeUrl(); });
    return loading;
  }
  /** Leave the project: undo the step that opened it, or take it out of the address if there was none. */
  function leaveProject(how) {
    map.close(how);
    if (!open) return;
    open = null;
    if (history.state?.opened && scrollY <= 2) history.back(); else writeUrl();
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view === 'map' && map?.hasPanel() && !document.querySelector('dialog[open], select:open')) leaveProject();
  });

  /* ---------------------------------------------------------------- the two views */

  function setView(next) {
    view = next;
    page.classList.toggle('is-map', view === 'map');
    viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    stage.hidden = view !== 'map';
    if (national) national.hidden = view !== 'map';
    if (view !== 'map') return;
    if (map) frameMap(); else mount();
  }
  /** Change the view on a press: the bar keeps its place in the window and only what is under it changes. */
  function turnTo(next) {
    openPicks(false);
    if (next === view) return;
    const from = form.getBoundingClientRect().top;
    const change = () => {
      if (open && map) { map.close({ fly: false }); }
      open = null;
      setView(next);
      const to = next === 'map' ? 0 : Math.max(0, rest() + 1);
      if (window.LOGlenis) window.LOGlenis.scrollTo(to, { immediate: true, force: true }); else scrollTo(0, to);
      writeUrl({ push: true });
      if (still) return;
      const shows = next === 'map' ? stage : grid;
      gsap.fromTo(shows, { opacity: 0 }, { opacity: 1, duration: T.enter, ease: EASE.out, clearProps: 'opacity' });
      gsap.fromTo(form, { y: from - form.getBoundingClientRect().top }, { y: 0, duration: T.land, ease: EASE.travel, clearProps: 'transform' });
    };
    if (still) return change();
    gsap.to(view === 'map' ? stage : [featured, grid].filter(Boolean), { opacity: 0, duration: T.touch, ease: 'none', onComplete() { gsap.set(this.targets(), { clearProps: 'opacity' }); change(); } });
  }

  /* ---------------------------------------------------------------- the bar */

  function setTag(k, value) {
    const el = tags[k];
    if (!el) return;
    const label = JSON.parse(el.dataset.names || '{}')[value];
    el.dataset.value = label ? value : '';
    el.hidden = !label;
    el.firstElementChild.textContent = label || '';
    if (label) el.setAttribute('aria-label', `להסיר את הסינון: ${label}`);
  }
  function restore() {
    const s = readUrl();
    limit = Math.max(PAGE, Number(history.state?.limit) || PAGE); // "חזרה לפרויקטים" brings back the cards that were loaded
    search.value = s.q;
    for (const [k, sel] of Object.entries(selects)) { for (const o of sel.options) o.disabled = false; sel.value = [...sel.options].some((o) => o.value === s[k]) ? s[k] : ''; }
    TAGS.forEach((k) => setTag(k, s[k]));
    const was = open;
    open = s.view === 'map' ? s.p : null;
    if (map && view === 'map' && was !== open) { if (open) map.focusSlug(open); else map.close({ fly: s.view === 'map' }); }
    apply();
    if (s.view !== view || (s.view === 'map' && !loading)) setView(s.view);
  }
  function changed() { limit = PAGE; const n = apply(); writeUrl({ push: true }); return n; }

  // Once the row has reached the header it stands on the page's own night, so the cards leave under one edge.
  let at = 0;
  const rest = () => (at = page.querySelector('.opener').getBoundingClientRect().bottom + scrollY - dock.offsetHeight - parseFloat(getComputedStyle(dock).top));
  const stick = () => dock.classList.toggle('is-stuck', view === 'grid' && scrollY > at);
  addEventListener('scroll', stick, { passive: true });
  new ResizeObserver(() => { rest(); stick(); }).observe(page);

  let typing = 0;
  search.addEventListener('input', () => {
    limit = PAGE;
    const n = apply();
    clearTimeout(typing);
    typing = setTimeout(() => { writeUrl(); if (state.q) track('search', { term: state.q, where: view === 'map' ? 'map' : 'list', results: n }); }, 900);
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); writeUrl({ push: true }); });
  Object.entries(selects).forEach(([k, sel]) => sel.addEventListener('change', () => { changed(); track('filter', { filter: k, value: sel.value || 'all', where: view === 'map' ? 'map' : 'list' }); }));
  Object.entries(tags).forEach(([k, el]) => el?.addEventListener('click', () => { setTag(k, ''); changed(); (Object.values(selects)[0] || search).focus({ preventScroll: true }); }));
  const reset = () => {
    search.value = '';
    Object.values(selects).forEach((sel) => (sel.value = ''));
    TAGS.forEach((k) => setTag(k, ''));
    changed();
  };
  clear.addEventListener('click', () => { reset(); search.focus({ preventScroll: true }); });
  page.querySelector('.finder__reset')?.addEventListener('click', () => { reset(); search.focus({ preventScroll: true }); });
  // On a phone the three filters open under the search.
  const openPicks = (on) => { form.classList.toggle('is-open', on); openBtn.setAttribute('aria-expanded', String(on)); };
  openBtn.addEventListener('click', () => openPicks(!form.classList.contains('is-open')));
  document.addEventListener('pointerdown', (e) => { if (!form.contains(e.target)) openPicks(false); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape' && form.classList.contains('is-open')) { openPicks(false); openBtn.focus(); e.stopPropagation(); } });

  viewButtons.forEach((b) => b.addEventListener('click', () => turnTo(b.dataset.view)));
  moreBtn.addEventListener('click', () => {
    const first = cards.filter((el) => !el.hidden).length;
    limit += PAGE;
    history.replaceState({ ...history.state, limit }, '');
    apply();
    cards.filter((el) => !el.hidden)[first]?.querySelector('a, .card__map')?.focus({ preventScroll: true });
  });
  addEventListener('popstate', restore);

  if (!webgl()) form.querySelector('.finder__view').hidden = true;
  // Old links from before spec v6: #view=map&p=123 or #map=123.
  if (/view=map|map=/.test(location.hash)) history.replaceState(null, '', `${location.pathname}?view=map`);
  restore();
}

let gl = null;
function webgl() {
  if (gl === null) { try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { gl = false; } }
  return gl;
}
