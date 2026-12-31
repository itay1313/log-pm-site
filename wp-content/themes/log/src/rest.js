/**
 * "עצירת התנועה", the round button over the footer's line (on contact, words among the policies): what moves by itself on the site (the films, the clients' strip, the menu's drawings) stops at a press and
 * the choice is kept for later visits (WCAG 2.2.2). With reduced motion nothing moves, so there is nothing to stop.
 */
const KEY = 'log-bg-video'; // the name it had when it stopped films: a choice already made still holds
const read = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };

export function initRest(btn) {
  let off = read();
  const say = () => {
    document.documentElement.classList.toggle('films-off', off);
    btn.setAttribute('aria-pressed', String(off));
    document.dispatchEvent(new CustomEvent('log:rest'));
  };
  btn.hidden = matchMedia('(prefers-reduced-motion: reduce)').matches;
  btn.addEventListener('click', () => {
    off = !off;
    try { if (off) localStorage.setItem(KEY, 'off'); else localStorage.removeItem(KEY); } catch { /* private mode: this visit only */ }
    say();
  });
  say();
}
