/**
 * The logo board (inc/logos.php): drop files, drag tiles, rename in place. Everything saves at once through admin-ajax.
 * The board also sits inside the home page's edit form, so nothing here carries a `name` and Enter never submits.
 */
(function ($) {
  const root = document.getElementById('log-logos-board');
  const cfg = window.logLogos;
  if (!root || !cfg) return;

  const items = new Map(cfg.items.map((i) => [i.id, i]));
  const picked = new Set();

  /* ---------- small tools ---------- */

  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'on') for (const [type, fn] of Object.entries(v)) node.addEventListener(type, fn);
      else if (k in node && k !== 'list') node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...kids);
    return node;
  }
  const button = (text, cls, click) => el('button', { type: 'button', className: cls, textContent: text, on: { click } });

  async function ask(what, data = {}) {
    const body = new FormData();
    body.append('action', 'log_logos');
    body.append('nonce', cfg.nonce);
    body.append('do', what);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) v.forEach((x) => body.append(`${k}[]`, x));
      else if (v instanceof File) body.append(k, v, v.name);
      else body.append(k, v);
    }
    let res;
    try {
      res = await fetch(cfg.url, { method: 'POST', body, credentials: 'same-origin' });
    } catch {
      throw new Error('אין חיבור לשרת.');
    }
    const json = await res.json().catch(() => null);
    if (json?.success) return json.data;
    if (res.status === 403) throw new Error('החיבור לחשבון פג. לרענן את העמוד ולנסות שוב.');
    throw new Error(typeof json?.data === 'string' ? json.data : 'השמירה נכשלה.');
  }

  /* ---------- the frame ---------- */

  const said = el('p', { className: 'log-logos__said', role: 'status' });
  const notes = el('ul', { className: 'log-logos__notes', hidden: true });
  const files = el('input', { type: 'file', multiple: true, hidden: true, accept: '.svg,.png,.jpg,.jpeg,.webp,.gif' });
  const pickAll = button('בחירת הכל', 'button-link log-logos__pick', () => {
    const on = shown();
    const all = on.every((i) => picked.has(i.id));
    on.forEach((i) => (all ? picked.delete(i.id) : picked.add(i.id)));
    paint();
  });
  const hide = button('', 'button', () => show([...picked], false));
  let target = null; // whose logo the file picker is choosing: a client's id, or null for new ones

  files.addEventListener('change', () => {
    const list = [...files.files];
    files.value = '';
    if (list.length) upload(list, target ? { client: target } : {});
  });

  const groups = cfg.groups.map((g) => {
    const count = el('span');
    const tiles = el('ul', { className: 'log-logos__tiles' });
    tiles.dataset.group = g.key;
    return { ...g, count, tiles, box: el('section', { className: 'log-logos__group' }, el('h3', {}, `${g.name} `, count), tiles) };
  });
  const offCount = el('span');
  const offTiles = el('ul', { className: 'log-logos__tiles' });
  const off = el('details', { className: 'log-logos__off' }, el('summary', {}, 'לא מוצגים באתר ', offCount), offTiles);

  root.replaceChildren(
    el('div', { className: 'log-logos__bar' },
      button('העלאת לוגואים', 'button button-primary', () => { target = null; files.multiple = true; files.click(); }),
      button('בחירה מספריית המדיה', 'button', () => library()),
      hide, pickAll),
    el('p', { className: 'log-logos__hint', textContent: 'אפשר לגרור לכאן כמה קבצים יחד. קובץ ששמו כשם לקוח קיים מחליף את הלוגו שלו, ורקע לבן יורד לבד. הכול נשמר מיד ועולה לאתר, לכן מעלים רק לוגו שיש עליו אישור בכתב.' }),
    said, notes, ...groups.map((g) => g.box), off, files,
  );

  /* ---------- tiles ---------- */

  const shown = () => [...items.values()].filter((i) => i.on);

  function tile(item) {
    const stage = el('div', { className: 'log-logo__stage' });
    if (item.src) {
      stage.append(el('img', { src: item.src, alt: '' }), el('img', { src: item.src, alt: '' }));
    } else {
      stage.append(el('span', { className: 'log-logo__none', textContent: 'אין לוגו' }));
    }
    if (item.on) {
      stage.append(
        el('label', { className: 'log-logo__pick' }, el('input', {
          type: 'checkbox', checked: picked.has(item.id), 'aria-label': `בחירת ${item.name}`,
          on: { change: (e) => { picked[e.target.checked ? 'add' : 'delete'](item.id); paint(item.id, '[type=checkbox]'); } },
        })),
        el('button', {
          type: 'button', className: 'log-logo__move', textContent: '⠿', title: 'גרירה, או חצים במקלדת',
          'aria-label': `הזזת ${item.name}: חצים ימינה ושמאלה בתוך הקבוצה, למעלה ולמטה בין קבוצות`,
          on: { keydown: (e) => nudge(e, item) },
        }),
      );
    }
    const name = el('input', {
      type: 'text', className: 'log-logo__name', value: item.name, title: item.name, 'aria-label': 'שם הלקוח',
      on: {
        keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
        change: (e) => rename(item, e.target),
      },
    });
    const swap = button(item.src ? 'החלפה' : 'הוספת לוגו', 'button-link', () => { target = item.id; files.multiple = false; files.click(); });
    const flip = item.src && button(item.on ? 'הורדה מהאתר' : 'הצגה באתר', 'button-link', () => show([item.id], !item.on));
    const li = el('li', { className: 'log-logo' + (item.on && picked.has(item.id) ? ' is-picked' : '') }, stage, name, el('div', { className: 'log-logo__do' }, swap, ...(flip ? [flip] : [])));
    li.dataset.id = item.id;
    li.style.setProperty('--size', item.size);
    return li;
  }

  function paint(focusId, focusOn) {
    const on = shown();
    [...picked].forEach((id) => { if (!items.get(id)?.on) picked.delete(id); });
    for (const g of groups) {
      const own = on.filter((i) => i.group === g.key);
      g.count.textContent = own.length || '';
      g.tiles.replaceChildren(...own.map(tile));
    }
    const rest = [...items.values()].filter((i) => !i.on).sort((a, b) => !a.src - !b.src || a.name.localeCompare(b.name, 'he'));
    offTiles.replaceChildren(...rest.map(tile));
    offCount.textContent = rest.length;
    off.hidden = !rest.length;
    hide.hidden = !picked.size;
    hide.textContent = picked.size === 1 ? 'הורדת הלוגו שנבחר מהאתר' : `הורדת ${picked.size} לוגואים מהאתר`;
    pickAll.hidden = !on.length;
    pickAll.textContent = on.length && on.every((i) => picked.has(i.id)) ? 'ביטול הבחירה' : 'בחירת הכל';
    if (focusId) root.querySelector(`[data-id="${focusId}"] ${focusOn}`)?.focus();
  }

  function say(text, bad = false, list = []) {
    said.textContent = text;
    said.classList.toggle('is-bad', bad);
    notes.replaceChildren(...list.map((t) => el('li', { textContent: t })));
    notes.hidden = !list.length;
  }

  /* ---------- saving ---------- */

  async function rename(item, input) {
    const name = input.value.trim();
    if (!name) { input.value = item.name; return; }
    try {
      const { item: fresh } = await ask('name', { client: item.id, name });
      item.name = input.title = fresh.name;
      say(`השם נשמר: ${fresh.name}`);
    } catch (e) {
      input.value = item.name;
      say(e.message, true);
    }
  }

  async function show(ids, on) {
    try {
      const { items: fresh } = await ask('show', { clients: ids, on: on ? 1 : '' });
      fresh.forEach((i) => Object.assign(items.get(i.id), i));
      paint();
      if (!on) off.open = true;
      const one = ids.length === 1 && items.get(ids[0]).name;
      if (on) say(`${one} מוצג עכשיו באתר.`);
      else say(one ? `${one} ירד מהאתר. הוא מחכה למטה, ואפשר להחזיר אותו.` : `${ids.length} לוגואים ירדו מהאתר. הם מחכים למטה, ואפשר להחזיר אותם.`);
    } catch (e) {
      say(e.message, true);
    }
  }

  let ordering = Promise.resolve();
  function saveOrder() {
    // The screen is the order: read it back into `items`, then send it whole. One at a time, so the last one wins.
    const next = [];
    const data = {};
    for (const g of groups) {
      const ids = [...g.tiles.children].map((li) => +li.dataset.id).filter(Boolean);
      data[`groups[${g.key}]`] = ids;
      ids.forEach((id) => { const i = items.get(id); i.group = g.key; next.push([id, i]); });
    }
    const rest = [...items].filter(([, i]) => !i.on);
    items.clear();
    [...next, ...rest].forEach(([id, i]) => items.set(id, i));
    ordering = ordering.then(() => ask('order', data)).then(() => say('הסדר נשמר.'), (e) => say(e.message, true));
    return ordering;
  }

  function nudge(e, item) {
    const li = e.currentTarget.closest('.log-logo');
    const at = groups.findIndex((g) => g.key === item.group);
    const rtl = getComputedStyle(root).direction === 'rtl';
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    const jump = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step && !jump) return;
    e.preventDefault();
    if (step) {
      const other = step < 0 ? li.previousElementSibling : li.nextElementSibling;
      if (!other) return;
      other[step < 0 ? 'before' : 'after'](li);
    } else {
      const to = groups[at + jump];
      if (!to) return;
      to.tiles.append(li);
    }
    saveOrder();
    paint(item.id, '.log-logo__move');
  }

  $(groups.map((g) => g.tiles)).sortable({
    items: '> .log-logo',
    handle: '.log-logo__stage',
    cancel: 'input,label',
    connectWith: '#log-logos-board .log-logos__group .log-logos__tiles',
    placeholder: 'log-logo log-logo__gap',
    tolerance: 'pointer',
    distance: 6,
    stop: () => { saveOrder(); paint(); },
  });

  /* ---------- files ---------- */

  /**
   * Gets a raster logo ready for a dark strip: a white ground becomes transparent, empty margins go, and a huge file
   * comes down to 1200px. Vector files pass as they are. Returns the file to send and, if the eye should check, why.
   */
  async function prepare(file) {
    if (/\.svg$/i.test(file.name) || /\.gif$/i.test(file.name)) return { file };
    let bmp;
    try {
      bmp = await createImageBitmap(file);
    } catch {
      throw new Error('הקובץ לא נפתח כתמונה.');
    }
    const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k));
    const h = Math.max(1, Math.round(bmp.height * k));
    const cv = el('canvas', { width: w, height: h });
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(bmp, 0, 0, w, h);
    const img = cx.getImageData(0, 0, w, h);
    const px = img.data;

    let rim = 0;
    let rimSolid = 0;
    let rimWhite = 0;
    const edge = (x, y) => {
      const o = (y * w + x) * 4;
      rim++;
      if (px[o + 3] > 250) rimSolid++;
      if (px[o + 3] > 250 && Math.min(px[o], px[o + 1], px[o + 2]) > 238) rimWhite++;
    };
    for (let x = 0; x < w; x++) { edge(x, 0); edge(x, h - 1); }
    for (let y = 0; y < h; y++) { edge(0, y); edge(w - 1, y); }
    const white = rimWhite / rim > 0.95;
    const box = !white && rimSolid / rim > 0.95;

    let x0 = w, y0 = h, x1 = -1, y1 = -1, ink = 0, light = 0;
    for (let y = 0, o = 0; y < h; y++) {
      for (let x = 0; x < w; x++, o += 4) {
        if (white) {
          // From 205 to 245 a pixel is part ink, part paper: give the paper's share to transparency and take it out of the colour.
          const a = Math.min(1, Math.max(0, (245 - Math.min(px[o], px[o + 1], px[o + 2])) / 40));
          if (a < 1) {
            for (let c = 0; c < 3; c++) px[o + c] = a ? Math.max(0, (px[o + c] - 255 * (1 - a)) / a) : 0;
            px[o + 3] = Math.round(px[o + 3] * a);
          }
        }
        if (px[o + 3] > 12) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          if (px[o + 3] > 128) { ink++; if (Math.min(px[o], px[o + 1], px[o + 2]) > 225) light++; }
        }
      }
    }
    if (x1 < 0) throw new Error('התמונה ריקה.');
    const out = el('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
    if (white) cx.putImageData(img, 0, 0);
    out.getContext('2d').drawImage(cv, -x0, -y0);
    const blob = await new Promise((ok) => out.toBlob(ok, 'image/png'));
    let note = '';
    if (box) note = 'יש לו רקע מלא, ולכן הוא ייראה באתר כמלבן. עדיף קובץ עם רקע שקוף.';
    else if (ink && light / ink > 0.9) note = 'הלוגו לבן, ולא ייראה בעמוד אודות, שהרקע שלו בהיר. עדיפה גרסה כהה או צבעונית.';
    return { file: new File([blob], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' }), note };
  }

  let busy = false;
  async function run(list, one) {
    if (busy) { say('ההעלאה הקודמת עוד רצה. רגע אחד.', true); return; }
    busy = true;
    const done = { fresh: 0, swapped: 0 };
    const told = [];
    for (const [n, x] of list.entries()) {
      say(list.length > 1 ? `מעלים ${n + 1} מתוך ${list.length}…` : 'מעלים…');
      try {
        const { item, replaced, note } = await one(x);
        items.set(item.id, Object.assign(items.get(item.id) || {}, item));
        done[replaced ? 'swapped' : 'fresh']++;
        if (note) told.push(`${item.name}: ${note}`);
      } catch (e) {
        told.push(`${x.name || x.title || 'קובץ'}: ${e.message}`);
      }
      paint();
    }
    busy = false;
    const parts = [];
    if (done.fresh) parts.push(done.fresh === 1 ? 'לוגו אחד נוסף' : `${done.fresh} לוגואים נוספו`);
    if (done.swapped) parts.push(done.swapped === 1 ? 'לוגו אחד הוחלף' : `${done.swapped} לוגואים הוחלפו`);
    const failed = list.length - done.fresh - done.swapped;
    if (failed) parts.push(failed === 1 ? 'קובץ אחד לא עלה' : `${failed} קבצים לא עלו`);
    say(`${parts.join(', ')}.`, failed > 0, told);
  }

  const upload = (list, to = {}) => run(list, async (file) => {
    const { file: ready, note } = await prepare(file);
    if (ready.size > cfg.max) throw new Error('הקובץ גדול מדי.');
    return { ...(await ask('upload', { file: ready, name: file.name, ...to })), note };
  });

  function library() {
    const frame = wp.media({ title: 'לוגואים מספריית המדיה', library: { type: 'image' }, multiple: 'add', button: { text: 'הוספה לאתר' } });
    frame.on('select', () => run(frame.state().get('selection').toJSON(), (a) => ask('attach', { attachment: a.id })));
    frame.open();
  }

  // Files from the desktop: on a tile they replace its logo, on a group they join it, anywhere else each finds its place.
  const over = () => root.querySelectorAll('.is-over').forEach((n) => n.classList.remove('is-over'));
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  const under = (e) => e.target.closest('.log-logo') || e.target.closest('.log-logos__group');
  root.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    over();
    under(e)?.classList.add('is-over');
  });
  root.addEventListener('dragleave', (e) => { if (!root.contains(e.relatedTarget)) over(); });
  root.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    over();
    const list = [...e.dataTransfer.files];
    const li = e.target.closest('.log-logo');
    const group = e.target.closest('.log-logos__group')?.querySelector('ul').dataset.group;
    if (list.length === 1 && li) upload(list, { client: li.dataset.id });
    else if (list.length) upload(list, group ? { group } : {});
  });
  // A file that misses the board would otherwise open in the tab and take the unsaved page with it.
  for (const type of ['dragover', 'drop']) document.addEventListener(type, (e) => { if (hasFiles(e) && !e.defaultPrevented) e.preventDefault(); });

  paint();
})(jQuery);
