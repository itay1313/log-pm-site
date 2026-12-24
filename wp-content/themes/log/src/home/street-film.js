/**
 * The street itself: a film of one walk down it (assets/video/street-walk-*, made by tools/street-film.sh).
 *
 * The scroll walks. The film is told where the walk has got to and catches up with it: it runs faster while the page
 * moves, walks back when the page goes back up, and at rest goes on by itself at half speed, so the street stays alive
 * behind a sign that is being read. It goes round without a seam.
 *
 * Nothing is fetched until load() (street.js calls it when the street comes near). With Save-Data the poster stays as a
 * still. Where playing is refused (a phone on low power) the film moves with the scroll alone, frame by frame.
 */
const REST = 0.5;  // how fast the street goes on by itself: 60 frames a second at half speed is still 30
const PULL = 2.2;  // how hard the film runs after the walk
const FAST = 3;    // the fastest it runs: more reads as a jump
const BEHIND = 1.6; // seconds it may fall behind; whatever is more than that is let go of

export function streetFilm(video) {
  const net = navigator.connection;
  const lean = !!net && (net.saveData || /2g$/.test(net.effectiveType || ''));
  const cut = innerWidth / innerHeight < 0.8 ? 'tall' : 'wide';
  video.poster = video.dataset[`${cut}Poster`];

  let ready = false, refused = false, asked = false;
  let laps = 0, last = 0; // the film goes round: how many times it has, and where it was
  let own = 0;            // what it walked by itself
  let first = true;

  const at = () => {
    const t = video.currentTime;
    if (!video.seeking && t < last - video.duration / 2) laps++;
    if (!video.seeking) last = t;
    return laps * video.duration + t;
  };
  const seek = (t) => {
    laps = Math.floor(t / video.duration);
    last = t - laps * video.duration;
    video.currentTime = last;
  };
  const play = () => {
    if (!video.paused || asked) return;
    asked = true;
    video.play().catch((err) => { if (err.name === 'NotAllowedError') refused = true; }).finally(() => { asked = false; });
  };

  video.addEventListener('loadeddata', () => { ready = true; }, { once: true });

  return {
    /** The picture's own size, for laying it in the window. */
    get size() { return cut === 'tall' ? [810, 1440] : [1920, 1080]; },
    load() {
      if (lean || video.src) return;
      video.preload = 'auto';
      video.src = video.dataset[cut];
    },
    /** One frame of the page: `walked` is where the scroll has got to, in seconds of film; `alive` whether it goes on by itself. */
    frame(walked, dt, alive) {
      if (!ready) return;
      if (alive && !refused) own += dt * REST;
      let goal = walked + own;
      if (first) { first = false; own += at() - goal; goal = at(); } // the first frame on screen is wherever the film is
      let gap = goal - at();
      if (gap > BEHIND) { own -= gap - BEHIND; gap = BEHIND; }
      if (gap < -0.12 || (refused && gap > 0.06)) { // back up the street, or a film that may not play: by steps
        if (!video.paused) video.pause();
        if (goal < 0) { own -= Math.floor(goal / video.duration) * video.duration; goal = walked + own; }
        if (!video.seeking) seek(goal);
        return;
      }
      const rate = Math.min(FAST, Math.round(((alive ? REST : 0) + gap * PULL) * 4) / 4);
      if (rate <= 0) { if (!video.paused) video.pause(); return; }
      if (video.playbackRate !== rate) video.playbackRate = rate;
      play();
    },
    rest() { if (!video.paused) video.pause(); },
  };
}
