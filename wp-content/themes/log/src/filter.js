/**
 * Search and filters over a list that is all on the page (/projects; the knowledge centre uses the free text).
 * One value per filter, or all. Free text matches what the server wrote into data-search (log_project_search_text()).
 */

/** The bar's three filters, then the three only a link can bring (?domain= and ?area= from the home page's practice areas). */
export const PICKS = ['type', 'stage', 'client'];
export const TAGS = ['domain', 'authority', 'area'];
export const FILTERS = [...PICKS, ...TAGS];

/** Lower-case, no niqqud, no geresh/gershayim or quotes, single spaces. */
export const norm = (s) => String(s ?? '').toLowerCase().replace(/[֑-ׇ]/g, '').replace(/["'`׳״“”]/g, '').replace(/\s+/g, ' ').trim();

/** Every word of the query appears in the haystack; a leading ה (the definite article) is optional. */
export function matchesQuery(haystack, q) {
  if (!q) return true;
  const h = norm(haystack);
  return norm(q).split(' ').every((w) => h.includes(w) || (w.length > 2 && w[0] === 'ה' && h.includes(w.slice(1))));
}

/** Does an element's data-* record answer the state { q, type, … }? `skip` ignores one filter (for faceted counts). */
export const matches = (state, rec, skip) => FILTERS.every((k) => k === skip || !state[k] || rec[k] === state[k]) && matchesQuery(rec.search, state.q);

/** How many projects each choice would leave, from a { value: n } map. A choice that would leave none steps out, unless it is the one chosen. */
export function setOptionCounts(select, counts) {
  for (const o of select.options) {
    if (!o.value) continue;
    o.dataset.count = counts[o.value] || 0;
    o.hidden = o.disabled = !counts[o.value] && o.value !== select.value;
  }
}

/**
 * The current query string with our keys rewritten and everything else kept (UTM tags, etc.).
 * `extra` holds page keys (view, p): empty values remove them.
 */
export function mergeQuery(search, state, extra = {}) {
  const q = new URLSearchParams(search);
  for (const k of ['q', ...FILTERS]) { if (state[k]) q.set(k, state[k]); else q.delete(k); }
  for (const [k, v] of Object.entries(extra)) { if (v) q.set(k, v); else q.delete(k); }
  return q.toString();
}

/** The cards a change adds to a list come in one after the other; the ones already there don't move (motion.js). */
let ready = false; // the list as the page arrives with it is the page's own entrance
addEventListener('load', () => setTimeout(() => { ready = true; }));
export function bringIn(cards) {
  if (ready && cards.length && document.documentElement.classList.contains('js-motion')) import('./motion.js').then((m) => m.arrive(cards));
}
