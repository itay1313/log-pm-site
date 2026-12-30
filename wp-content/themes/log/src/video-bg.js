/**
 * The films behind text (template-parts/video-bg.php).
 *
 * - Nothing loads until a film comes within a screen of the window: first the poster, then the clip (960 wide on phones,
 *   1600 elsewhere). Off screen, or with the tab hidden, it pauses.
 * - Reduced motion, Save-Data or a 2G line: the poster stays as a still and no clip is fetched.
 * - "עצירת התנועה" in the footer (rest.js) stops them with everything else that moves by itself.
 */
export function initVideoBg(nodes) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const net = navigator.connection;
  const lean = !!net && (net.saveData || /2g$/.test(net.effectiveType || ''));
  const narrow = matchMedia('(max-width: 900px)').matches;
  const films = nodes.map((el) => ({ el, video: el.querySelector('video'), near: false, seen: false }));
  const moving = () => !still.matches && !lean && !document.hidden && !document.documentElement.classList.contains('films-off');

  const update = (it) => {
    const { video } = it;
    if (!it.near) return;
    if (!video.poster) video.poster = video.dataset.poster;
    if (!moving()) { video.pause(); return; }
    if (!video.src) video.src = narrow ? video.dataset.narrow : video.dataset.wide; // starts buffering a screen early
    if (it.seen) video.play().catch(() => {}); // autoplay refused (Low Power Mode): the poster stays
    else video.pause();
  };
  const sync = () => films.forEach(update);

  // Two lines of sight: a screen ahead to fetch, the window itself to play.
  const watch = (key, rootMargin) => new IntersectionObserver((entries) => entries.forEach((e) => {
    const it = films.find((i) => i.el === e.target);
    it[key] = e.isIntersecting;
    update(it);
  }), { rootMargin });
  const ahead = watch('near', '100% 0px');
  const inView = watch('seen', '0px');
  films.forEach((it) => { ahead.observe(it.el); inView.observe(it.el); });

  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('log:rest', sync);
}
