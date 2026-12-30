/**
 * The first page of a visit: the stage (home/roundabout.js) and the map behind it (hero.js) take turns.
 *
 * The camera rises from the stage at once, while the map loads, so there is no loader and no wait before the first move; the
 * ring turns into the logo once the country is on the map (`here`), and the night lifts only over a map that is whole (`ready`). The map
 * holds its own flight until just before that (`soon`, as the logo locks): the dive from the whole country down to Gush
 * Dan is the best thing on this page, and it used to run out of sight behind the logo. `landed` lets in whatever has to
 * wait for quiet (consent.js).
 *
 * No gate holds anyone for long: whoever waits gives it a time, with within().
 */
const gate = () => { let open; const passed = new Promise((r) => { open = r; }); return { open, passed }; };

export const gates = { here: gate(), ready: gate(), soon: gate(), landed: gate() };
export const LIFT = 0.4; // seconds from the locked logo to the night lifting

/** Wait for it, but no longer than this. */
export const within = (promise, seconds) => Promise.race([promise, wait(seconds)]);
export const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));
