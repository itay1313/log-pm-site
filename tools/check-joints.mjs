/*
 * Every place where a dot, a line and a divider meet, measured (LOG, 29.12.2026: a dot stood beside its hair for anyone
 * whose window shows a scrollbar). Opens each kind of page at many widths, with and without a scrollbar, on screens of
 * different density, and fails when a dot isn't centred on its line, when a line stops short of the one it meets or runs
 * past it, or when two hairs that should be one height are a pixel apart. It also holds LOG's own page as the measure of clean
 * (LOG, 29.12.2026): never two orange dots, nor two lines across the window, on one screen; the logo stands in one place on
 * every page; and every button is one kind. Positions are compared after rounding to the screen's own pixels, as
 * the browser paints them.
 *
 *   node tools/check-joints.mjs http://localhost:8899            all pages, all windows
 *   node tools/check-joints.mjs http://localhost:8899 --quick    three windows
 *   ... --still (skip the moving pages)  --only=/about/,/  --w=1440,390  --dpr=1,2  --engine=webkit
 *
 * Needs Playwright (`export NODE_PATH=$(npm root -g)`).
 */
import { createRequire } from 'node:module';
const pw = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:/.test(a)) || 'http://localhost:8899').replace(/\/$/, '');
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const quick = args.includes('--quick');
const engine = opt('engine', 'chromium');
const widths = opt('w', quick ? '1440,1000,390' : '2560,1920,1728,1512,1440,1366,1280,1101,1024,901,900,820,768,430,390,360').split(',').map(Number);
const ratios = opt('dpr', quick ? '1,2' : '1,1.25,1.5,2,3').split(',').map(Number);

/** What meets what, read off the page. Runs in the browser. */
function measure() {
  const dpr = devicePixelRatio, snap = (v) => Math.round(v * dpr - 1e-3) / dpr;
  const dots = [], hs = [], vs = [];
  const probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'var(--works)'; const works = getComputedStyle(probe).color; probe.remove();
  const alpha = (c) => { const m = c.match(/[\d.]+/g); return !m ? 0 : c.includes('/') ? +m[m.length - 1] : c.startsWith('rgba') ? +m[3] : 1; };
  const shown = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } return true; };
  const name = (el) => (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : el.tagName.toLowerCase());
  const scaleOf = (s) => (s.scale && s.scale !== 'none' ? parseFloat(s.scale) : s.transform.startsWith('matrix(') ? Math.hypot(...s.transform.slice(7, -1).split(',').slice(0, 2).map(Number)) : 1);
  const add = (n, x, y, w, h, s, el) => {
    if (w <= 0 || h <= 0) return;
    const painted = alpha(s.backgroundColor) > .04 || s.backgroundImage !== 'none';
    const l = snap(x), t = snap(y), o = { n, l, t, r: l + snap(w), b: t + snap(h), el };
    o.r = snap(x + w); o.b = snap(y + h);
    if (painted) {
      if (parseFloat(s.borderTopLeftRadius) >= (s.borderTopLeftRadius.includes('%') ? 50 : w / 2) && w >= 4 && w <= 30 && Math.abs(w - h) < .1) { o.orange = s.backgroundColor === works; o.lands = Math.abs(scaleOf(s) - 1) > .01; dots.push(o); } // `lands`: caught while it grows into its place
      else if (h <= 3 && w >= 12) hs.push(o);
      else if (w <= 3 && h >= 12) vs.push(o);
    }
    const bw = (k) => (s[`border${k}Style`] !== 'none' && alpha(s[`border${k}Color`]) > .04 ? parseFloat(s[`border${k}Width`]) : 0);
    if (parseFloat(s.borderTopLeftRadius) > 2) return;
    const T = bw('Top'), B = bw('Bottom'), L = bw('Left'), R = bw('Right');
    if (T && T <= 3) hs.push({ ...o, n: n + ' top', b: o.t + T });
    if (B && B <= 3) hs.push({ ...o, n: n + ' bottom', t: o.b - B });
    if (L && L <= 3) vs.push({ ...o, n: n + ' left', r: o.l + L });
    if (R && R <= 3) vs.push({ ...o, n: n + ' right', l: o.r - R });
  };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, dialog:not([open]), [hidden], .screen-reader-text, .site-header')) continue; // the header floats over whatever goes by under it
    const s = getComputedStyle(el);
    if (s.display === 'none') continue;
    let vis; const ok = () => (vis ??= shown(el));
    const r = el.getBoundingClientRect(), x = r.left + scrollX, y = r.top + scrollY;
    if ((alpha(s.backgroundColor) > .04 || s.backgroundImage !== 'none' || s.borderStyle !== 'none') && ok()) add(name(el), x, y, r.width, r.height, s, el);
    for (const p of ['::before', '::after']) {
      const q = getComputedStyle(el, p);
      if (q.content === 'none' || q.content === 'normal' || q.position !== 'absolute' || q.display === 'none' || +q.opacity < .05 || q.visibility === 'hidden' || !ok()) continue;
      const k = scaleOf(q);
      if (k < .05) continue;
      let box = el;
      while (box && getComputedStyle(box).position === 'static' && getComputedStyle(box).transform === 'none') box = box.parentElement;
      if (!box) continue;
      const b = box.getBoundingClientRect(), bs = getComputedStyle(box);
      add(name(el) + p, b.left + parseFloat(bs.borderLeftWidth) + parseFloat(q.left) + parseFloat(q.marginLeft) + scrollX, b.top + parseFloat(bs.borderTopWidth) + parseFloat(q.top) + parseFloat(q.marginTop) + scrollY, parseFloat(q.width), parseFloat(q.height), q, el);
    }
  }
  const out = [], say = (kind, a, b, d, at) => out.push({ kind, a: a.n, b: b.n, d: +d.toFixed(2), x: Math.round(at.l ?? at.x), y: Math.round(at.t ?? at.y) });
  // On a screen of 1.25, 1.5 or 3 a place may round by one of its pixels, less than half of ours; anything more is a fault.
  const eps = dpr === 1 || dpr === 2 ? .02 : 1 / dpr + .02, near = 14;
  for (const d of dots) {
    const cx = (d.l + d.r) / 2, cy = (d.t + d.b) / 2, rad = (d.r - d.l) / 2, slack = d.lands ? .6 : eps;
    for (const h of hs) { const off = cy - (h.t + h.b) / 2; if (cx > h.l - near && cx < h.r + near && Math.abs(off) > slack && Math.abs(off) < rad + 6) say('dot off line, up/down', d, h, off, d); }
    for (const v of vs) { const off = cx - (v.l + v.r) / 2; if (cy > v.t - near && cy < v.b + near && Math.abs(off) > slack && Math.abs(off) < rad + 12) say('dot off line, sideways', d, v, off, d); }
  }
  // The quiet number and its word are as wide as their column, to the pixel the letters allow.
  const n = document.querySelector('.opener__word'), side = document.querySelector('.opener__v');
  if (n?.offsetHeight && side?.offsetHeight && innerWidth > 900) {
    const r = document.createRange(); r.selectNodeContents(n);
    const off = r.getBoundingClientRect().right - side.getBoundingClientRect().left;
    if (off > 0) say('the word runs over the hair', { n: '.opener__word' }, { n: '.opener__v' }, off, { x: n.getBoundingClientRect().left, y: n.getBoundingClientRect().top + scrollY });
  }
  // One dot and one line to a screen.
  const wide = hs.filter((h) => h.r - h.l > innerWidth * .97).filter((h, i, all) => all.findIndex((o) => o.t === h.t && o.b === h.b) === i), /* a line and its lit part lie on each other: one line */ orange = dots.filter((d) => d.orange), screen = innerHeight * .75;
  for (const [what, all] of [['two dots on one screen', orange], ['two lines on one screen', wide]]) {
    all.sort((a, b) => a.t - b.t).forEach((d, i) => { const e = all[i + 1]; if (e && e.t - d.t < screen && (e.t - d.t > 1 || Math.abs(e.l - d.l) > 4)) say(what, d, e, e.t - d.t, d); });
  }
  for (const v of vs) for (const h of hs) {
    if (v.r < h.l - 8 || v.l > h.r + 8) continue;
    const within = v.l >= h.l - eps && v.r <= h.r + eps;
    if (Math.abs(h.t - v.t - (v.b - h.b)) <= Math.max(1, dpr - 1) / dpr + .02) continue; // a tick: it goes through the line, as far on both sides
    if (Math.abs(v.l - h.l - (h.r - v.r)) <= Math.max(1, dpr - 1) / dpr + .02) continue; // the same, lying across a standing line
    for (const [end, gap] of [['top', v.t - h.b], ['bottom', h.t - v.b]]) {
      if (within && gap > eps && gap < 6) say(`gap at ${end}`, v, h, gap, v);
      const past = end === 'top' ? h.t - v.t : v.b - h.b;
      if (within && past > eps && past < 8) say(`runs past at ${end}`, v, h, past, { l: v.l, t: h.t });
    }
    if (v.t <= h.b + eps && v.b >= h.t - eps) {
      for (const [side, gap, past] of [['left', h.l - v.r, v.l - h.l], ['right', v.l - h.r, h.r - v.r]]) {
        if (gap > eps && gap < 6) say(`gap at ${side} end`, h, v, gap, { l: v.l, t: h.t });
        if (past > eps && past < 8) say(`runs past at ${side} end`, h, v, past, { l: v.l, t: h.t });
      }
    }
  }
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
    const a = hs[i], b = hs[j], dy = Math.abs(a.t - b.t);
    if (dy <= Math.max(eps, 1 / dpr + .02) || dy > 4) continue;
    say(Math.min(a.r, b.r) > Math.max(a.l, b.l) ? 'two lines almost on each other' : 'side by side, not one height', a, b, dy, a);
  }
  const logo = document.querySelector('.site-header__logo .logo')?.getBoundingClientRect();
  const kinds = [...document.querySelectorAll('main .btn, .site-footer .btn')].filter(shown).filter((b) => b.offsetHeight).map((b) => { const s = getComputedStyle(b); return [b.offsetHeight, s.paddingInlineStart, s.fontSize, s.borderTopLeftRadius].join(' '); });
  if (new Set(kinds).size > 1) say('buttons of two kinds', { n: [...new Set(kinds)].join(' and ') }, { n: '' }, kinds.length, { x: 0, y: 0 });
  return { out, logo: logo && [logo.x, logo.y, logo.width].map((v) => +v.toFixed(1)), n: [dots.length, hs.length, vs.length], over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}

// A real screen's density comes with the browser (--force-device-scale-factor): Playwright's own emulation rounds to CSS
// pixels, where a real screen rounds to its own, and draws a line of three pixels as two or four.
const launch = (dpr) => pw[engine].launch(engine === 'chromium' ? { ignoreDefaultArgs: ['--hide-scrollbars'], args: [`--force-device-scale-factor=${dpr}`] } : {});
const real = {};
for (const dpr of new Set([1, ...ratios, 2])) real[dpr] = await launch(dpr);
const browser = real[1];
const open = async ({ w, h, dpr, still }) => {
  const more = still ? { reducedMotion: 'reduce' } : {};
  if (engine !== 'chromium') return real[dpr].newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, ...more });
  const ctx = await real[dpr].newContext({ viewport: null, ...more });
  ctx.sized = async (page) => (await ctx.newCDPSession(page)).send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 0, mobile: false });
  return ctx;
};
const list = async () => {
  const p = await browser.newPage();
  const first = async (path, sel) => { await p.goto(base + path, { waitUntil: 'domcontentloaded' }); return p.evaluate((s) => { const a = document.querySelector(s); return a ? new URL(a.href).pathname : null; }, sel); };
  const some = [await first('/projects/', 'main a[href*="/projects/"]:not([href$="/projects/"]):not([href*="?"])'), await first('/careers/', 'main a[href*="/careers/"]:not([href$="/careers/"])'), await first('/knowledge/', 'main a[href*="/knowledge/"]:not([href$="/knowledge/"])')];
  await p.close();
  return ['/', '/projects/', '/control/', '/about/', '/careers/', '/knowledge/', '/contact/', '/?s=תכנון', '/?s=zzzz', '/privacy/', '/no-such-page/', ...some.filter(Boolean)];
};
// The same with everything moving: the chapters over the map, and what draws itself in as it is reached.
const moving = opt('only', '') ? [] : ['/', '/about/', '/control/'];
const paths = opt('only', '') ? opt('only', '').split(',') : await list();
const found = new Map();
let views = 0, dots = 0;
const jobs = [];
for (const w of widths) for (const dpr of ratios) for (const bar of (w > 900 && engine === 'chromium' ? [true, false] : [false])) jobs.push({ w, dpr, bar });
const note = (path, o, w, dpr, bar) => {
  const key = [decodeURI(path), o.kind, o.a, o.b].join(' | ');
  const e = found.get(key) || { n: 0, max: 0, at: '' };
  e.n++;
  if (Math.abs(o.d) > Math.abs(e.max)) { e.max = o.d; e.at = `${w}@${dpr}${bar ? ' scrollbar' : ''} (${o.x},${o.y})`; }
  found.set(key, e);
};
const run = async ({ w, dpr, bar }) => {
  const ctx = await open({ w, h: w > 900 ? 900 : 844, dpr, still: true });
  if (!bar && engine === 'chromium') await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{scrollbar-width:none!important;scrollbar-gutter:auto!important}'; document.head.append(s); dispatchEvent(new Event('resize')); }));
  const page = await ctx.newPage();
  await ctx.sized?.(page);
  let home;
  for (const path of paths) {
    const got = await page.goto(base + path, { waitUntil: 'load' });
    if (got.status() >= 400 && !path.includes('no-such')) note(path, { kind: 'page is missing', a: '', b: '', d: got.status() }, w, dpr, bar);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const r = await page.evaluate(measure);
    views++; dots += r.n[0];
    home ??= r.logo;
    if (String(r.logo) !== String(home)) r.out.push({ kind: 'the logo moved', a: String(home), b: String(r.logo), d: 1 });
    // The open menu has its own logo: it must land on the page's, also where the scrollbar takes room.
    const inMenu = await page.evaluate(async () => {
      const button = document.querySelector('.menu-toggle'), menu = document.getElementById('site-menu');
      if (!button || !menu) return null;
      button.click();
      await new Promise((ok) => setTimeout(ok, 120));
      return [menu.querySelector('.logo'), document.querySelector('.site-header__logo .logo')].filter(Boolean).map((el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width].map((v) => +v.toFixed(1)); });
    });
    for (const at of inMenu || []) if (at.some((v, i) => Math.abs(v - r.logo[i]) > .15)) r.out.push({ kind: 'the logo moved as the menu opened', a: String(r.logo), b: String(at), d: 1 });
    if (r.over > 0) r.out.push({ kind: 'page slides sideways', a: '', b: '', d: r.over });
    for (const o of r.out) note(path, o, w, dpr, bar);
  }
  await ctx.close();
};
const move = async ({ w, dpr, bar }) => {
  const ctx = await open({ w, h: 900, dpr });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('log-logo', '1'); sessionStorage.setItem('log-ra', '1'); } catch {} });
  const page = await ctx.newPage();
  await ctx.sized?.(page);
  for (const path of moving) {
    await page.goto(base + path, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; ; y = Math.min(end, y + 700)) {
      await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y);
      await page.waitForTimeout(1600);
      const r = await page.evaluate(measure);
      views++; dots += r.n[0];
      // Two on one screen are two that are in the window together: what stands under its foot is another moment of the scroll.
      for (const o of r.out) if (o.y > y && o.y + (o.kind.startsWith('two ') ? o.d : 0) < y + 900) note(`${path} (moving)`, o, w, dpr, bar);
      if (y >= end) break;
    }
  }
  await ctx.close();
};
await Promise.all(Array.from({ length: +opt('jobs', 4) }, async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
if (moving.length && !args.includes('--still')) await Promise.all(widths.filter((w) => [1728, 1440, 1000, 390].includes(w)).map((w) => move({ w, dpr: w === 1440 ? 1 : 2, bar: engine === 'chromium' })));
for (const b of Object.values(real)) await b.close();
for (const [k, e] of found) console.log(`${k}  ${e.max}px at ${e.at}, ${e.n} times`);
console.log(`${views} views, ${dots} dots measured, ${found.size} faults`);
process.exit(found.size ? 1 : 0);
