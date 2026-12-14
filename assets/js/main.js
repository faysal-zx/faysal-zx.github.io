/* Mohaiminul Islam Faysal, portfolio: page behaviour. No libraries. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- The swarm: cursors that carry the page into place ---------- */
  const swarm = $('#swarm'), mice = [], aim = { x: 0, y: 0, at: -1e9 };
  const CREW = [['ERP', '#d9431f'], ['Database', '#0c7472'], ['Backend', '#5a4fb0'], ['Infrastructure', '#a8620a'], ['', '#d9431f'], ['', '#0c7472'], ['', '#5a4fb0'], ['', '#a8620a'], ['', '#3c4350']];
  let quietAt = 0, looping = false;

  if (!calm) {
    const count = innerWidth < 700 ? 8 : 16;
    for (let i = 0; i < count; i++) {
      const [name, colour] = CREW[i < 4 ? i : 4 + i % 5], el = document.createElement('div');
      el.className = 'mouse' + (name ? ' lead-m' : ''); el.style.setProperty('--c', colour);
      el.innerHTML = '<svg viewBox="0 0 24 28"><path d="M3 2v20l5.4-4.6L12.6 26l4-1.9-4.1-8.3H20z" fill="currentColor" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>' + (name ? `<b>${name}</b>` : '');
      swarm.append(el);
      mice.push({ el, x: innerWidth * Math.random(), y: innerHeight * (Math.random() < .5 ? -.1 : 1.1), vx: 0, vy: 0, load: null, until: 0, seed: Math.random() * 99, stiff: 34 + Math.random() * 34, shown: false });
    }
  }

  function fly(now) {
    const t = now / 1000, c = window.Scene ? Scene.centre() : { on: false }, busy = now < quietAt;
    let alive = false;
    mice.forEach((m, i) => {
      let x, y, k = m.stiff;
      if (m.load && now < m.until) {                        /* holding the corner of something */
        const r = m.load.getBoundingClientRect();
        x = r.left + Math.min(r.width, 520) - 6; y = r.bottom - 10; k = 260;
      } else if (busy && m.spot) {                          /* helping out nearby */
        const r = m.spot.getBoundingClientRect();
        x = r.left + r.width * (.5 + Math.sin(t * 1.3 + m.seed) * .5); y = r.top + r.height * (.5 + Math.cos(t * 1.7 + m.seed * 2) * .6);
      } else if (c.on) {                                    /* working around the scene, drawn to the visitor */
        const pull = i > 3 && now - aim.at < 2500 ? .6 : 0, a = t * (.22 + (i % 5) * .05) * (i % 2 ? 1 : -1) + m.seed;
        x = c.x + Math.cos(a) * c.r * (1.05 + (i % 3) * .22); y = c.y + Math.sin(a * 1.3) * c.r * (.75 + (i % 4) * .12);
        if (innerWidth > 900) x = Math.max(x, innerWidth * .46); else y = Math.min(y, c.low - 46);   /* keep the text clear */
        x += (aim.x - x) * pull; y += (aim.y - y) * pull; k = 9;
      }
      const show = x !== undefined && (busy || (c.on && i < 9));
      if (show !== m.shown) { m.shown = show; m.el.style.opacity = show ? 1 : 0; }
      if (x === undefined) return;
      alive = true;
      const dt = 1 / 60, damp = 2 * Math.sqrt(k) * .82;
      m.vx += ((x - m.x) * k - m.vx * damp) * dt; m.vy += ((y - m.y) * k - m.vy * damp) * dt;
      m.x = clamp(m.x + m.vx * dt, -40, innerWidth - (i < 4 ? 120 : 18)); m.y += m.vy * dt;
      m.el.style.transform = `translate3d(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px,0)`;
    });
    looping = alive && !document.hidden;
    if (looping) requestAnimationFrame(fly);
  }
  const wake = () => { if (!looping && mice.length) { looping = true; requestAnimationFrame(fly); } };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { aim.x = e.clientX; aim.y = e.clientY; aim.at = performance.now(); } }, { passive: true });
  document.addEventListener('visibilitychange', wake);

  let hand = 0;
  function carry(items) {
    items = items.filter(el => !el.classList.contains('on'));
    if (!items.length) return;
    if (calm) { items.forEach(el => el.classList.add('on')); return; }
    const now = performance.now();
    items.forEach((el, n) => {
      const wait = n * 130, m = mice[hand++ % 4], dx = (n % 2 ? -1 : 1) * (50 + Math.random() * 90), dy = 40 + Math.random() * 70;
      el.classList.add('on');
      el.animate([{ transform: `translate(${dx}px,${dy}px)`, opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: wait, easing: 'cubic-bezier(.3,.7,.15,1)', fill: 'backwards' });
      setTimeout(() => { m.load = el; m.until = performance.now() + 980; }, wait);
    });
    mice.slice(4).forEach((m, n) => { m.spot = items[n % items.length]; });
    quietAt = now + items.length * 130 + 1500;
    wake();
  }

  const arrivals = new IntersectionObserver(list => {
    const ready = list.filter(e => e.isIntersecting).map(e => e.target);
    ready.forEach(el => arrivals.unobserve(el));
    ready.filter(el => el.hasAttribute('data-up')).forEach(el => { el.classList.add('on'); el.dispatchEvent(new Event('arrive')); });
    carry(ready.filter(el => el.hasAttribute('data-in')));
  }, { rootMargin: '0px 0px -10% 0px', threshold: .05 });
  $$('[data-in],[data-up]').forEach(el => arrivals.observe(el));

  /* ---------- Which discipline the scene shows ---------- */
  const chapters = $$('[data-form]');
  const links = $$('nav a'), marks = links.map(a => $(a.getAttribute('href')));
  let ticking = false;
  function where() {
    ticking = false;
    const line = innerHeight * (innerWidth > 900 ? .55 : .72);
    let now = 0;
    chapters.forEach((c, i) => { if (c.getBoundingClientRect().top < line) now = i; });
    if (window.Scene) Scene.go(now);
    let here = -1;
    marks.forEach((m, i) => { if (m.getBoundingClientRect().top < innerHeight * .4) here = i; });
    links.forEach((a, i) => a.classList.toggle('here', i === here));
    $('.top').classList.toggle('solid', scrollY > 24);
    wake();
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(where); } }, { passive: true });
  addEventListener('resize', where);

  /* ---------- Transaction ---------- */
  const IDLE = { lines: '0', stock: '240', owes: '1,150.00' };
  const OK = [
    ['Client', 0, 14, 'Submit order', 'The order is sent with a unique key, so a retry over an unstable connection cannot create a duplicate.', 'POST /api/v1/orders\nIdempotency-Key: 7f3c-91ab\n\n{ "customer": 1042, "lines": [ … ] }'],
    ['API', 14, 24, 'Authenticate and authorize', 'Identity, role and customer scope are verified on the server for every request.', 'user = current_user(request)\nrequire(user, "orders:create")\nrequire_scope(user, order.customer)'],
    ['API', 24, 36, 'Validate against master data', 'Prices, units and discounts are checked against the item master. Values from the device are not trusted.', 'for line in order.lines:\n    item = items[line.item_id]\n    check(line.price == item.price)'],
    ['Database', 36, 46, 'Acquire row locks', 'Only the affected stock rows are locked, in a fixed order, which prevents deadlocks between concurrent orders.', 'START TRANSACTION;\nSELECT item_id, qty FROM stock\n WHERE item_id IN (…)\n ORDER BY item_id\n   FOR UPDATE;'],
    ['Database', 46, 60, 'Insert order lines', 'The order is written inside the transaction and is not yet visible to any other session.', 'INSERT INTO order_line\n  (order_id, item_id, qty, price)\nVALUES (…), (…), (…);', { lines: '3' }],
    ['Database', 60, 76, 'Post stock and ledger', 'Stock is reduced and the receivable is raised by the same amount. Debit and credit must agree.', 'UPDATE stock SET qty = qty - 12\n WHERE item_id = 88;\nINSERT INTO ledger (account, debit, credit)\nVALUES (\'receivable\', 720, 0),\n       (\'sales\', 0, 720);', { stock: '228', owes: '1,870.00' }],
    ['Database', 76, 84, 'Commit', 'All changes become visible together and the locks are released.', 'COMMIT;', null, 'commit'],
    ['API', 84, 94, 'Respond', 'The user receives confirmation. Slower work is deferred until after this point.', 'HTTP/1.1 201 Created\nLocation: /api/v1/orders/58213'],
    ['Worker', 94, 122, 'Refresh aggregates', 'Only the current day is recalculated. Completed days are served from stored totals.', 'REPLACE INTO daily_sales\nSELECT … WHERE order_date = CURRENT_DATE;'],
    ['Worker', 122, 150, 'Update dashboards', 'Managers receive current figures, limited to their own teams.', 'cache.invalidate("dashboard", today)']
  ];
  const FAIL = OK.slice(0, 5).concat([
    ['Database', 60, 70, 'Constraint violation', 'A concurrent order has taken the remaining stock. The database refuses a negative quantity, regardless of application logic.', 'UPDATE stock SET qty = qty - 12\n WHERE item_id = 88;\n\nERROR 3819: Check constraint\n\'stock_not_negative\' is violated.', null, 'bad'],
    ['Database', 70, 80, 'Roll back', 'Every change in the transaction is discarded. Stock and receivable are exactly as they were.', 'ROLLBACK;', null, 'undo'],
    ['API', 80, 92, 'Respond with conflict', 'The response identifies the item and the available quantity, so the order can be corrected.', 'HTTP/1.1 409 Conflict\n\n{ "item": 88, "available": 8 }'],
    ['Worker', 94, 122, 'Refresh aggregates', 'Not required, because no data changed.', '-- skipped', null, 'skip'],
    ['Worker', 122, 150, 'Update dashboards', 'Not required. No incorrect figure was ever published.', '-- skipped', null, 'skip']
  ]);
  const cells = { lines: $('#bLines'), stock: $('#bStock'), owes: $('#bOwes') }, state = $('#bState'), stepsEl = $('#steps');
  let plan = OK, rows = [], raf = 0, follow = true;

  const status = (cls, text) => { state.className = cls; state.textContent = text; };
  function explain(i) {
    rows.forEach((r, n) => r.classList.toggle('sel', n === i));
    $('#exTitle').textContent = plan[i][3]; $('#exText').textContent = plan[i][4]; $('#exCode').textContent = plan[i][5];
  }
  function lay(kind) {
    plan = kind === 'fail' ? FAIL : OK;
    stepsEl.innerHTML = plan.map(([lane, a, b, name, , , , flag], i) =>
      `<li><button type="button" class="step${flag === 'bad' || flag === 'undo' ? ' bad' : flag === 'skip' ? ' off' : ''}" data-i="${i}" style="--l:${a / 1.5}%;--w:${(b - a) / 1.5}%"><span class="lane">${lane}</span><span class="name">${name}</span><span class="track"><i></i></span></button></li>`).join('');
    rows = $$('.step', stepsEl);
    const start = kind === 'fail' ? { ...IDLE, stock: '8' } : IDLE;
    for (const k in cells) { cells[k].textContent = start[k]; cells[k].className = ''; }
    status('draft', 'Idle');
    $$('[data-run]').forEach(b => b.setAttribute('aria-pressed', b.dataset.run === kind));
  }
  function land(i) {
    const change = plan[i][6], flag = plan[i][7];
    if (change) { for (const k in change) { cells[k].textContent = change[k]; cells[k].className = 'draft'; } status('draft', 'Uncommitted'); }
    if (flag === 'commit') { for (const k in cells) cells[k].className = 'ok'; status('ok', 'Committed'); }
    if (flag === 'undo') { cells.lines.textContent = '0'; cells.lines.className = ''; status('bad', 'Rolled back'); }
  }
  function run(kind) {
    cancelAnimationFrame(raf); lay(kind); follow = true;
    const end = kind === 'fail' ? 92 : 150, done = new Set(), began = performance.now();
    let shown = -1;
    const at = t => plan.forEach(([, a, b, , , , , flag], i) => {
      if (flag === 'skip') return;
      rows[i].style.setProperty('--p', clamp((t - a) / (b - a), 0, 1));
      if (t >= a && i > shown) { shown = i; if (follow) explain(i); }
      if (t >= b && !done.has(i)) { done.add(i); land(i); }
    });
    if (calm) { at(end); explain(6); return; }
    const loop = now => { const t = Math.min(end, (now - began) / 72); at(t); if (t < end) raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  stepsEl.addEventListener('click', e => { const b = e.target.closest('.step'); if (b) { follow = false; explain(+b.dataset.i); } });
  $$('[data-run]').forEach(b => b.addEventListener('click', () => run(b.dataset.run)));
  lay('ok'); explain(0);

  /* ---------- Capacity: M/M/c queue ---------- */
  const knobs = $('#knobs'), curve = $('#curve'), pen = curve.getContext('2d'), CACHED = 2;
  const units = { rate: v => v + ' req/s', workers: v => v, query: v => v + ' ms', cache: v => v + '%' };
  function response(rate, workers, service) {            /* mean response in ms, Infinity when saturated */
    const a = rate * service / 1000, p = a / workers;
    if (p >= 1) return Infinity;
    let term = 1, sum = 1;
    for (let n = 1; n < workers; n++) { term *= a / n; sum += term; }
    const last = term * a / workers / (1 - p), queue = last / (sum + last);
    return service + queue * service / (workers - a);
  }
  function capacity() {
    const v = Object.fromEntries([...new FormData(knobs)].map(([k, x]) => [k, +x]));
    $$('input', knobs).forEach(i => { i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'); $(`[data-for=${i.name}]`).textContent = units[i.name](v[i.name]); });
    const service = v.cache / 100 * CACHED + (1 - v.cache / 100) * v.query, max = v.workers * 1000 / service, load = v.rate / max, mean = response(v.rate, v.workers, service);
    const over = !isFinite(mean);
    $('#capMean').textContent = over ? 'Saturated' : mean < 10 ? mean.toFixed(1) + ' ms' : mean < 1000 ? Math.round(mean) + ' ms' : (mean / 1000).toFixed(1) + ' s';
    $('#capLoad').textContent = Math.round(load * 100) + '%'; $('#capMax').textContent = Math.round(max) + ' req/s';
    $('#capMean').className = over ? 'over' : ''; $('#capLoad').className = load > .85 ? 'over' : '';

    const s = getComputedStyle(root), col = n => s.getPropertyValue(n).trim(), d = Math.min(2, devicePixelRatio || 1), w = curve.clientWidth, h = curve.clientHeight;
    if (!w) return;
    curve.width = w * d; curve.height = h * d; pen.setTransform(d, 0, 0, d, 0, 0);
    const L = 58, B = 30, T = 12, span = Math.max(max * 1.12, v.rate * 1.06), top = Math.max(service * 6, 40);
    const X = r => L + r / span * (w - L - 8), Y = m => h - B - Math.min(1, m / top) * (h - B - T);
    pen.font = '14px "Mona Sans",sans-serif'; pen.lineWidth = 1; pen.textBaseline = 'middle';
    const nice = x => { const p = 10 ** Math.floor(Math.log10(x)), q = x / p; return (q > 5 ? 10 : q > 2 ? 5 : q > 1 ? 2 : 1) * p; };
    const gy = nice(top / 5), gx = nice(span / (w < 480 ? 4 : 7));
    pen.textAlign = 'right';
    for (let m = 0; m <= top; m += gy) { pen.strokeStyle = col('--line'); pen.beginPath(); pen.moveTo(L, Y(m)); pen.lineTo(w, Y(m)); pen.stroke(); pen.fillStyle = col('--soft'); pen.fillText(m + ' ms', L - 10, Y(m)); }
    pen.textAlign = 'center';
    for (let r = gx; r < span * .97; r += gx) { pen.fillStyle = col('--soft'); pen.fillText(Math.round(r), X(r), h - 11); }
    pen.fillStyle = col('--tint'); pen.fillRect(X(max), T, w - X(max), h - B - T);
    pen.strokeStyle = col('--ink'); pen.lineWidth = 3; pen.lineJoin = 'round'; pen.beginPath();
    for (let i = 0; i <= 300; i++) { const r = max * .9995 * i / 300, m = response(Math.max(r, .01), v.workers, service); i ? pen.lineTo(X(r), Y(m)) : pen.moveTo(X(r), Y(m)); if (m > top) break; }
    pen.stroke();
    const px = X(v.rate), py = over ? T + 6 : Y(mean);
    pen.strokeStyle = col('--accent'); pen.lineWidth = 1.5; pen.setLineDash([4, 5]); pen.beginPath(); pen.moveTo(px, h - B); pen.lineTo(px, py); pen.stroke(); pen.setLineDash([]);
    pen.fillStyle = col('--accent-fill'); pen.fillRect(px - 8, py - 8, 16, 16);
  }
  knobs.addEventListener('input', capacity);
  new ResizeObserver(capacity).observe(curve);
  document.fonts && document.fonts.ready.then(capacity);

  /* ---------- Controls ---------- */
  const menu = $('.menu-btn'), nav = $('#nav');
  const toggle = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });

  const paint = () => { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--ground').trim(); if (window.Scene) Scene.theme(); capacity(); };
  $('.theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private mode */ }
    paint();
  });

  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget, text = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.mail); } catch { location.href = 'mailto:' + b.dataset.mail; return; }
    b.textContent = 'Address copied'; setTimeout(() => { b.textContent = text; }, 2200);
  });

  $('#steps').closest('[data-up]').addEventListener('arrive', () => run('ok'));
  window.siteReady = true;
  paint(); where();
  if (calm) { $$('[data-in],[data-up]').forEach(el => el.classList.add('on')); run('ok'); }
})();
