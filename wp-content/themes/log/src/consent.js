/**
 * Cookie consent and measurement (spec v6 §6, §18, §21).
 * - The choice is kept in localStorage ('yes' | 'no'). No choice yet: the banner shows, once the page has opened: a
 *   visitor's first sight is the page and not a question about it. Nothing is measured before the answer.
 * - No measurement id in the settings: there is nothing to ask about, so nothing asks. The day an id is entered, it does.
 * - Measurement (GA4, id from settings) loads only after 'yes'. Until then track() is a no-op.
 * - track(name, params) never sends personal details; callers pass ids, topics and places only.
 */
import { gates, wait, within } from './home/opening.js';

const KEY = 'log-consent';
let loaded = false;

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode: ask again next visit */ } };

export function consent() { return read() === 'yes'; }

export function track(name, params = {}) {
  if (!consent() || typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}

function loadMeasurement() {
  const id = window.LOG?.ga;
  if (loaded || !id || !consent()) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', id, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** The page has opened: the map has landed, or the opener's line, headline and dot are in their places. */
async function quiet() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const map = document.getElementById('hero');
  if (map) await within(gates.landed.passed, 16);
  await wait(2.4); // the camera has come to rest too, two seconds after the signs land
}

export function initConsent() {
  const banner = document.querySelector('.cookie-banner');
  let asked = null; // the button that opened it again: the focus goes back there
  const show = (e) => { if (banner) { asked = e.currentTarget; banner.hidden = false; banner.querySelector('[data-consent]')?.focus({ preventScroll: true }); } };
  banner?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-consent]');
    if (!b) return;
    write(b.dataset.consent);
    banner.hidden = true;
    asked?.focus({ preventScroll: true });
    asked = null;
    if (b.dataset.consent === 'yes') loadMeasurement();
    else if (loaded) location.reload(); // withdrawing consent: drop the loaded scripts
  });
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', show));
  const v = read();
  if (v === 'yes') loadMeasurement();
  else if (v === null && banner && window.LOG?.ga) quiet().then(() => { if (read() === null) banner.hidden = false; });
  window.logTrack = track;
}
