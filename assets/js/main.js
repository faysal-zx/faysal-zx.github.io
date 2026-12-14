/* Mohaiminul Islam Faysal, portfolio. No libraries. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('en-US');

  /* ---------- Illustration: who ordered in which week ---------- */
  {
    const weeks = [[9,11,12,15],[7,7,0,8],[12,10,13,13],[6,8,9,11],[10,0,0,7]];
    const rows = weeks.map((r, y) => r.map((v, x) => {
      const cx = 150 + x * 62, cy = 34 + y * 43;
      return v ? `<circle cx="${cx}" cy="${cy}" r="${v}" fill="${x === 3 ? 'var(--credit)' : '#5f7d56'}"/>`
               : `<circle cx="${cx}" cy="${cy}" r="8" stroke="var(--debit)" stroke-width="2" stroke-dasharray="3 5"/>`;
    }).join('') + `<path class="dim" d="M34 ${34 + y * 43}h${[58, 44, 66, 50, 40][y]}"/>`).join('');
    $('#weeks').innerHTML = rows;
  }

  /* ---------- Building the page, one section at a time ---------- */
  const swarm = $('#swarm'), pick = $('#pick'), txn = $('#txn');
  const word = $('#txnWord'), text = $('#txnText'), fill = $('#txnFill');
  const sections = $$('[data-section]');
  const ARROW = '<svg viewBox="0 0 24 28"><path d="M2 2v19l5-4 4 8 4-2-4-8h8z" fill="currentColor" stroke="#10151b" stroke-width="1.5"/></svg>';
  const crew = [['app', '--app'], ['query', '--db'], ['api', '--api'], ['cache', '--bg']];
  const jobs = new Map();
  const onBuilt = new Map();
  let cursors = [], queue = [], running = null, timer = 0, jitter = 0, hideTimer = 0, spot = null;

  $$('[data-b=words]').forEach(el => {
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 1) return wrap(n);
        if (n.nodeType !== 3) return;
        const f = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(p => {
          if (!p.trim()) { if (p) f.append(p); return; }
          const s = document.createElement('span');
          s.className = 'w'; s.textContent = p; f.append(s);
        });
        n.replaceWith(f);
      });
    };
    wrap(el);
  });

  const steps = sec => $$('[data-b]', sec).flatMap(el => el.dataset.b === 'words' ? $$('.w', el) : [el]);
  const total = sections.reduce((n, s) => n + steps(s).length, 0);
  let written = 0;

  function makeCursors() {
    const count = innerWidth < 700 ? 7 : 15;
    for (let i = 0; i < count; i++) {
      const c = document.createElement('div'), [name, colour] = crew[i % crew.length];
      c.className = 'cur' + (i < 4 ? ' big' : '');
      c.style.setProperty('--c', `var(${colour})`);
      c.style.setProperty('--t', (.45 + (i % 5) * .12) + 's');
      c.innerHTML = ARROW + (i < 4 ? `<b>${name}</b>` : '');
      c.style.transform = `translate(${innerWidth * Math.random()}px,${innerHeight * Math.random()}px)`;
      swarm.append(c); cursors.push(c);
    }
  }

  function gather() {
    if (!spot) return;
    const r = spot.getBoundingClientRect();
    const x = r.left + Math.min(r.width, 260) * .7, y = r.top + Math.min(r.height, 90) * .7;
    cursors.forEach((c, i) => {
      const near = i < 5 || i % 3, reach = i === 1 ? 6 : near ? 130 : innerWidth * .9;
      const px = Math.max(4, Math.min(innerWidth - 74, x + (Math.random() - .5) * reach));
      const py = Math.max(4, Math.min(innerHeight - 40, y + (Math.random() - .5) * (i === 1 ? 6 : near ? 110 : innerHeight * .9)));
      c.style.opacity = 1;
      c.style.transform = `translate(${px}px,${py}px)`;
    });
  }

  function select(el) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return pick.classList.remove('on');
    pick.style.transform = `translate(${r.left - 4}px,${r.top - 3}px)`;
    pick.style.width = r.width + 8 + 'px';
    pick.style.height = r.height + 6 + 'px';
    pick.classList.add('on');
  }

  function report(state, msg) {
    word.textContent = state; text.textContent = msg;
    fill.style.transform = `scaleX(${written / total})`;
  }

  function show(sec) {
    const list = steps(sec).filter(e => !e.classList.contains('in'));
    $$('[data-b],.w', sec).forEach(e => e.classList.add('in'));
    written += list.length;
    (onBuilt.get(sec.id) || (() => {}))();
  }
  function rest() { cursors.forEach(c => c.style.opacity = 0); txn.classList.add('away'); }

  function next() {
    clearInterval(timer); clearInterval(jitter);
    /* Jumped past something? Show it at once and build only what is on screen. */
    const seen = queue.filter(s => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    queue.filter(s => !seen.includes(s)).forEach(show);
    running = seen.shift(); queue = seen;
    if (!running) { hideTimer = setTimeout(rest, 900); return; }
    clearTimeout(hideTimer);
    const sec = running, list = steps(sec).filter(e => !e.classList.contains('in')), began = performance.now();
    const pace = Math.max(38, Math.min(95, 1500 / list.length));
    let i = 0;
    txn.hidden = false; txn.classList.remove('ok', 'away');
    const tick = () => {
      if (i >= list.length) return done(sec, list.length, performance.now() - began);
      spot = list[i++];
      spot.classList.add('in'); written++;
      select(spot);
      report('INSERT', `${sec.dataset.section} ${i}/${list.length}`);
      if (i === 1) gather();
    };
    report('BEGIN', sec.dataset.section);
    timer = setInterval(tick, pace);
    jitter = setInterval(gather, 420);
  }

  function done(sec, rows, ms) {
    clearInterval(timer); clearInterval(jitter);
    $$('[data-b]', sec).forEach(e => e.classList.add('in'));
    pick.classList.remove('on');
    txn.classList.add('ok');
    report('COMMIT', `${rows} rows in ${(ms / 1000).toFixed(1)} s`);
    (onBuilt.get(sec.id) || (() => {}))();
    running = null;
    if (queue.length) return next();
    hideTimer = setTimeout(rest, 1900);
  }

  function finishAll() {
    clearInterval(timer); clearInterval(jitter); clearTimeout(hideTimer);
    queue = []; running = null; watcher.disconnect();
    $$('[data-b],.w').forEach(e => e.classList.add('in'));
    written = total; pick.classList.remove('on'); txn.classList.add('ok');
    report('COMMIT', `${total} rows, page complete`);
    cursors.forEach(c => c.style.opacity = 0);
    onBuilt.forEach(f => f());
    hideTimer = setTimeout(() => txn.classList.add('away'), 1500);
  }

  const watcher = new IntersectionObserver(list => {
    list.forEach(e => {
      if (!e.isIntersecting) return;
      watcher.unobserve(e.target);
      queue.push(e.target);
    });
    if (!running) next();
  }, { rootMargin: '0px 0px -18% 0px' });

  function build() {
    clearInterval(timer); clearInterval(jitter); clearTimeout(hideTimer);
    queue = []; running = null; written = 0; watcher.disconnect();
    $$('[data-b],.w').forEach(e => e.classList.remove('in'));
    sections.forEach(s => watcher.observe(s));
  }

  /* ---------- One order, step by step ---------- */
  const LANES = { app: ['Phone', '--app'], api: ['API', '--api'], db: ['Database', '--db'], bg: ['Later', '--bg'] };
  const START = { lines: '0', stock: '240', owes: '1,150.00' };
  const OK = [
    ['app', 0, 16, 'Save is tapped', 'The order leaves the phone with its own id, so a retry on a weak signal can’t create it twice.'],
    ['api', 16, 24, 'Check who is asking', 'Login, role and route are checked on the server. What the phone says about itself is never enough.'],
    ['api', 24, 34, 'Check prices and units', 'Each line is compared with the item master, so an old price on the phone can’t end up on an invoice.'],
    ['db', 34, 42, 'Lock the stock rows', 'Only the items in this order are locked, always in the same sequence, so two orders don’t end up waiting for each other.'],
    ['db', 42, 56, 'Write the order lines', 'Three lines are written, but nobody else can see them yet.', { lines: '3' }],
    ['db', 56, 70, 'Move stock, post the ledger', 'Stock goes down by 12 cartons and the customer’s balance goes up by 720.00. Both sides must match.', { stock: '228', owes: '1,870.00' }],
    ['db', 70, 78, 'Commit', 'Everything becomes true at the same moment, and the locks are released.', null, 'commit'],
    ['app', 78, 92, 'Green tick on the phone', 'The person gets an answer now. Anything slow waits until after this point.'],
    ['bg', 92, 124, 'Refresh today’s totals', 'Only today is added up again. Finished days are already stored.'],
    ['bg', 124, 150, 'Update dashboards', 'Managers see the new figures, each for their own team.']
  ];
  const FAIL = OK.slice(0, 5).concat([
    ['db', 56, 64, 'Stock would go below zero', 'Another order took the last cartons a moment earlier. The database itself refuses, whatever the code intended.', null, 'bad'],
    ['db', 64, 72, 'Roll back', 'The three lines written a moment ago disappear. Stock and balance are exactly as they were.', null, 'undo'],
    ['app', 72, 86, 'The phone is told why', 'The person sees which item ran short and what is left, and can change the order.'],
    ['bg', 92, 124, 'Refresh today’s totals', 'Not needed. Nothing was saved, so there is nothing to add up.', null, 'skip'],
    ['bg', 124, 150, 'Update dashboards', 'Not needed either. Nobody ever saw a wrong number.', null, 'skip']
  ]);
  const spansEl = $('#spans'), clock = $('#clock');
  const cells = { lines: $('#bLines'), stock: $('#bStock'), owes: $('#bOwes') };
  const state = $('#bState');
  let plan = OK, rows = [], frame = 0, follow = true;

  function draw(list, kind) {
    plan = list;
    spansEl.innerHTML = list.map(([lane, a, b, name, , , flag], i) =>
      `<li><button type="button" class="span${flag === 'bad' || flag === 'undo' ? ' bad' : flag === 'skip' ? ' off' : ''}" data-i="${i}" style="--c:var(${LANES[lane][1]});--l:${a / 1.5}%;--w:${(b - a) / 1.5}%">` +
      `<span class="lane">${LANES[lane][0]}</span><span class="name">${name}</span><span class="track"><i></i></span><span class="ms">${flag === 'skip' ? 'skip' : b - a + ' ms'}</span></button></li>`).join('');
    rows = $$('.span', spansEl);
    const start = kind === 'fail' ? { ...START, stock: '8' } : START;
    for (const k in cells) { cells[k].textContent = start[k]; cells[k].className = ''; }
    setState('', 'Nothing sent yet');
  }
  function setState(cls, msg) { state.className = 'state ' + cls; state.textContent = msg; }
  function explain(i) {
    rows.forEach((r, n) => r.classList.toggle('sel', n === i));
    $('#exTitle').textContent = plan[i][3]; $('#exText').textContent = plan[i][4];
  }
  function land(i, kind) {
    const [, , , , , change, flag] = plan[i];
    if (change) for (const k in change) { cells[k].textContent = change[k]; cells[k].className = 'draft'; setState('draft', 'Written, not committed yet'); }
    if (flag === 'commit') { for (const k in cells) if (cells[k].className) cells[k].className = 'done'; setState('ok', 'Committed, all of it'); }
    if (flag === 'undo') { cells.lines.textContent = '0'; cells.lines.className = ''; setState('bad', 'Rolled back, nothing changed'); }
  }
  function send(kind) {
    cancelAnimationFrame(frame);
    draw(kind === 'fail' ? FAIL : OK, kind);
    follow = true;
    const end = kind === 'fail' ? 86 : 150, landed = new Set(), began = performance.now(), slow = 62;
    let shown = -1;
    const at = t => {
      clock.textContent = Math.round(t);
      plan.forEach(([, a, b, , , , flag], i) => {
        if (flag === 'skip') return;
        rows[i].style.setProperty('--p', Math.max(0, Math.min(1, (t - a) / (b - a))));
        if (t >= a && t <= b && i > shown) { shown = i; if (follow) explain(i); }
        if (t >= b && !landed.has(i)) { landed.add(i); land(i, kind); }
      });
    };
    if (calm) { at(end); explain(kind === 'fail' ? 6 : 6); return; }
    const loop = now => {
      const t = Math.min(end, (now - began) / slow);
      at(t);
      if (t < end) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
  }
  spansEl.addEventListener('click', e => { const b = e.target.closest('.span'); if (b) { follow = false; explain(+b.dataset.i); } });
  $$('[data-run]').forEach(b => b.addEventListener('click', () => send(b.dataset.run)));
  draw(OK); explain(0);
  onBuilt.set('order', () => send('ok'));

  /* ---------- ERP module map ---------- */
  const NOTES = {
    orders: 'Sales orders. Each one starts a chain: price, stock, delivery, invoice and target.',
    customers: 'Customers. Records, routes and buying history, shared by the order screen and the reports.',
    visits: 'Field visits. Check-ins, routes and breaks from the sales app, matched with the orders they led to.',
    targets: 'Targets. Set per salesman and item group, with working days and holidays counted.',
    inventory: 'Inventory. Stock by warehouse, movement history and a product catalog that rebuilds itself every night.',
    payments: 'Payments. Batch payments and customer balances that have to agree with the invoices.',
    reports: 'Reports. Sales, stock and field reports built on the same rules, so totals match from page to page.'
  };
  const mods = $$('.mods [data-m]'), edges = $$('.edges [data-e]');
  function module(name) {
    mods.forEach(m => m.classList.toggle('on', m.dataset.m === name));
    edges.forEach(e => e.classList.toggle('on', e.dataset.e.split(' ').includes(name)));
    $('#mapNote').textContent = NOTES[name];
  }
  mods.forEach(m => {
    /* One solid target, so the gap between dot and label counts too */
    const box = m.getBBox(), hit = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    Object.entries({ x: box.x - 14, y: box.y - 8, width: box.width + 28, height: box.height + 16, fill: 'transparent' }).forEach(([k, v]) => hit.setAttribute(k, v));
    m.prepend(hit);
    ['pointerenter', 'focus', 'click'].forEach(ev => m.addEventListener(ev, () => module(m.dataset.m)));
    m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); module(m.dataset.m); } });
  });

  module('orders');

  /* ---------- Rows read ---------- */
  const DAYS = 960, PER_DAY = 1250, canvas = $('#grid'), ctx = canvas.getContext('2d');
  const MODES = {
    full: { from: 0, kept: 0, time: 1500, note: 'Goes through 960 days to answer a question about 30 of them.' },
    range: { from: DAYS - 30, kept: 0, time: 650, note: 'An index on the date goes straight to this month and skips the rest.' },
    cache: { from: DAYS - 1, kept: 29, time: 450, note: 'The 29 finished days are already added up. Only today is read again.' }
  };
  let mode = 'full', progress = 1, scan = 0;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const ink = { idle: '#1c2921', waste: '#8a4f3f', hit: css('--credit'), kept: css('--bg') };
  function paint() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w) return;
    if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    const cols = w / h > 1.2 ? 40 : 30, size = w / cols, gap = Math.max(1.5, size * .18), m = MODES[mode];
    const head = m.from + (DAYS - m.from) * progress;
    for (let i = 0; i < DAYS; i++) {
      const month = i >= DAYS - 30;
      ctx.fillStyle = i >= m.from && i < head ? (month ? ink.hit : ink.waste) : m.kept && month && i < m.from ? ink.kept : ink.idle;
      ctx.fillRect((i % cols) * size, Math.floor(i / cols) * size, size - gap, size - gap);
    }
    $('#rows').textContent = fmt((DAYS - m.from) * PER_DAY * progress);
  }
  function ask(name) {
    cancelAnimationFrame(scan); mode = name;
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === name));
    $('#rowsNote').textContent = MODES[name].note;
    if (calm) { progress = 1; return paint(); }
    const began = performance.now();
    const loop = now => { progress = Math.min(1, (now - began) / MODES[name].time); paint(); if (progress < 1) scan = requestAnimationFrame(loop); };
    scan = requestAnimationFrame(loop);
  }
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => ask(b.dataset.mode)));
  new ResizeObserver(paint).observe(canvas);
  onBuilt.set('load', () => ask('full'));

  /* ---------- Small things ---------- */
  const menu = $('.menu-btn'), nav = $('#nav');
  const toggle = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });

  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(b.dataset.mail); b.textContent = 'Email copied'; }
    catch { location.href = 'mailto:' + b.dataset.mail; return; }
    setTimeout(() => b.textContent = 'Copy email', 2200);
  });

  $$('[data-replay]').forEach(b => b.addEventListener('click', () => {
    if (calm) return scrollTo(0, 0);
    scrollTo({ top: 0, behavior: 'instant' }); build();
  }));
  $('#skipBuild').addEventListener('click', finishAll);

  window.siteReady = true;
  if (calm) { $$('[data-b],.w').forEach(e => e.classList.add('in')); send('ok'); paint(); }
  else { makeCursors(); build(); }
})();
