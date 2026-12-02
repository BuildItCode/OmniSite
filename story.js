/* Continuum home. The hero mark unspools into one thread; each chapter is an entry in the run's journal. Classic script so it works from file:// too. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const hasIO = 'IntersectionObserver' in window;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked: the choice lasts for this visit */ } }
  };
  const pageTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const pageLeft = el => { let x = 0; for (let n = el; n; n = n.offsetParent) x += n.offsetLeft; return x; };
  const onceIn = (els, fn, threshold = .3) => {
    if (reduce || !hasIO) { els.forEach(fn); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), { threshold });
    els.forEach(el => io.observe(el));
  };

  /* ---------- Accent: the app's four, from the footer picker ---------- */
  const accents = { 'deep-blue': 'Deep blue', violet: 'Violet', teal: 'Teal', 'warm-orange': 'Warm orange' };
  const setAccent = (name, save) => {
    if (!accents[name]) return;
    root.dataset.accent = name;
    $$('.accent-picker [data-accent]').forEach(b => b.setAttribute('aria-pressed', b.dataset.accent === name));
    if (save) store.set('continuum-accent', name);
  };
  setAccent(store.get('continuum-accent') || 'deep-blue', false);
  $('.accent-picker')?.addEventListener('click', e => { const b = e.target.closest('[data-accent]'); if (b) setAccent(b.dataset.accent, true); });

  /* ---------- Header ---------- */
  const header = $('.header');
  let lastY = scrollY;
  const headerOnScroll = y => {
    header.classList.toggle('is-scrolled', y > 12);
    const menuOpen = $('.menu-toggle')?.getAttribute('aria-expanded') === 'true';
    if (!menuOpen) header.classList.toggle('is-hidden', y > 480 && y > lastY + 2);
    if (y < lastY - 2) header.classList.remove('is-hidden');
    lastY = y;
  };
  const navLinks = $$('.nav-links a[href^="#"]');
  if (hasIO) {
    const navIO = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + e.target.id));
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean).forEach(t => navIO.observe(t));
  }

  /* ---------- Streamed headings: words arrive one after another, like tokens ---------- */
  $$('.stream').forEach(el => {
    const text = el.textContent.trim(), words = text.split(/\s+/);
    el.setAttribute('aria-label', text);
    el.textContent = '';
    words.forEach((word, i) => {
      const w = document.createElement('span');
      w.className = 'w'; w.setAttribute('aria-hidden', 'true'); w.style.setProperty('--i', i); w.textContent = word;
      el.append(w); if (i < words.length - 1) el.append(' ');
    });
    const caret = document.createElement('i'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    el.append(caret);
    el.style.setProperty('--n', words.length);
  });
  onceIn($$('.stream'), el => {
    el.classList.add('is-in');
    const caret = $('.caret', el);
    if (caret) setTimeout(() => caret.remove(), reduce ? 0 : el.querySelectorAll('.w').length * 60 + 900);
  }, .4);
  onceIn($$('[data-connect]'), el => el.classList.add('is-in'), .4);

  /* ---------- OS-aware download ---------- */
  const isMac = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);
  if (isMac) {
    const link = $('[data-os-link]');
    if (link?.dataset.macHref) { link.href = link.dataset.macHref; $('[data-os-label]', link).textContent = 'Download for macOS'; }
    const mac = $('[data-os="macos"]'), win = $('[data-os="windows"]');
    if (mac && win) { mac.parentElement.prepend(mac); mac.classList.replace('button-line', 'button-ink'); win.classList.replace('button-ink', 'button-line'); }
  }

  /* ---------- Hero: prompts typed into the app's own composer ---------- */
  const hero = $('.hero');
  const typed = $('.typed');
  if (typed) {
    const phrases = JSON.parse(typed.dataset.typed);
    if (reduce) typed.textContent = phrases[0];
    else {
      let p = 0, i = 0, deleting = false;
      const tick = () => {
        const text = phrases[p];
        i += deleting ? -1 : 1;
        typed.textContent = text.slice(0, i);
        let wait = deleting ? 16 : 34 + Math.random() * 40;
        if (!deleting && i === text.length) { deleting = true; wait = 2100; }
        else if (deleting && i === 0) { deleting = false; p = (p + 1) % phrases.length; wait = 380; }
        setTimeout(tick, wait);
      };
      setTimeout(tick, 1500);
    }
  }

  /* ---------- 3: revisions of lisbon.html ---------- */
  const revEl = $('[data-revisions]');
  if (revEl) {
    const stack = $('[data-rev-stack]', revEl), changeBtn = $('[data-rev-change]', revEl), noteBtn = $('[data-rev-note]', revEl), status = $('[data-rev-status]', revEl);
    const base = () => ({ rev: 1, day3: 'Sintra palaces and gardens', day2: 'Belém and LX Factory', stay: 360, food: 210, transport: 60, tickets: 70 });
    let doc = base(), note = false, changed = [];
    const requests = [
      { ask: 'Make day three easier', apply: d => { d.day3 = 'Príncipe Real and Estrela'; d.transport = 45; d.tickets = 40; return ['day3', 'transport', 'tickets']; } },
      { ask: 'Keep it under €600', apply: d => { d.stay = 300; d.food = 180; return ['stay', 'food']; } }
    ];
    const euro = n => `€${n}`;
    const render = (replace) => {
      const old = $('.doc:not(.is-replaced)', stack);
      if (old && replace) {
        old.classList.add('is-replaced');
        setTimeout(() => old.remove(), reduce ? 0 : 850);
      } else if (old) old.remove();
      const el = document.createElement('article'); el.className = 'doc';
      const total = doc.stay + doc.food + doc.transport + doc.tickets;
      el.innerHTML = `<div class="doc-top"><b>lisbon.html</b><span>preview</span><span class="doc-rev">rev ${doc.rev}</span></div>
        <h4>Three days in Lisbon</h4>
        <ol class="doc-days">
          <li data-k="day1"><b>Day 1</b><span>Alfama and the castle</span></li>
          <li data-k="day2"><b>Day 2</b><span></span></li>
          <li data-k="day3"><b>Day 3</b><span></span></li>
        </ol>
        <div class="doc-budget"></div>
        <div class="doc-total"><span>Total</span><span>${euro(total)}</span></div>`;
      $('[data-k="day2"] span', el).textContent = doc.day2;
      $('[data-k="day3"] span', el).textContent = doc.day3;
      const budget = $('.doc-budget', el);
      [['Stay', 'stay'], ['Food', 'food'], ['Transport', 'transport'], ['Tickets', 'tickets']].forEach(([label, k]) => {
        const row = document.createElement('div'); row.dataset.k = k;
        row.innerHTML = `<b>${label}</b><i style="--w:${replace ? 0 : doc[k] / 4}%"></i><span>${euro(doc[k])}</span>`;
        budget.append(row);
      });
      changed.forEach(k => $(`[data-k="${k}"]`, el)?.classList.add('is-changed'));
      if (note) addNote(el);
      stack.append(el);
      if (replace) requestAnimationFrame(() => requestAnimationFrame(() => $$('.doc-budget div', el).forEach(row => $('i', row).style.setProperty('--w', doc[row.dataset.k] / 4 + '%'))));
      const next = requests[doc.rev - 1];
      changeBtn.textContent = next ? `Ask: “${next.ask}”` : note ? 'Send the note' : 'Start over';
    };
    const addNote = el => {
      const li = $('[data-k="day2"]', el); li.classList.add('is-noted');
      const n = document.createElement('span'); n.className = 'doc-note'; n.textContent = 'Can this start at 10:30?'; li.append(n);
    };
    changeBtn.addEventListener('click', () => {
      const next = requests[doc.rev - 1];
      const hadNote = note;
      if (!next && !note) { doc = base(); changed = []; render(true); status.innerHTML = 'Back to revision 1 of <code>lisbon.html</code>.'; return; }
      doc.rev++;
      changed = next ? next.apply(doc) : [];
      if (hadNote) { doc.day2 = 'Belém from 10:30, then LX Factory'; changed.push('day2'); note = false; noteBtn.setAttribute('aria-pressed', 'false'); noteBtn.textContent = 'Add a note on day 2'; }
      render(true);
      const said = next ? `You asked: “${next.ask}.” ` : 'Your note went as the next message. ';
      status.textContent = `${said}Revision ${doc.rev} replaces revision ${doc.rev - 1} in the chat and the preview.${hadNote ? ' It answers your note, so the note clears.' : ''}`;
    });
    noteBtn.addEventListener('click', () => {
      note = !note;
      noteBtn.setAttribute('aria-pressed', note);
      noteBtn.textContent = note ? 'Remove the note' : 'Add a note on day 2';
      const cur = $('.doc:not(.is-replaced)', stack);
      const li = $('[data-k="day2"]', cur);
      if (note) { addNote(cur); status.textContent = 'Note added on day 2. It goes to the chat with your next message.'; }
      else { li.classList.remove('is-noted'); $('.doc-note', li)?.remove(); status.textContent = 'Note removed.'; }
      const next = requests[doc.rev - 1];
      changeBtn.textContent = next ? `Ask: “${next.ask}”` : note ? 'Send the note' : 'Start over';
    });
    render(false);
  }

  /* ---------- 5: a goal that keeps going in the tray ---------- */
  const tray = $('[data-tray]');
  if (tray) {
    const steps = [
      ['Open the 12 product pages', '12 of 12 loaded'],
      ['Read each price', '12 prices read'],
      ['Compare with last week', '3 prices dropped'],
      ['Save prices.csv', 'prices.csv, 12 rows']
    ];
    const list = $('[data-goal]', tray), count = $('[data-goal-count]', tray), hint = $('[data-tray-hint]', tray);
    const items = steps.map(([title, proof]) => {
      const li = document.createElement('li');
      const t = document.createElement('span'); t.textContent = title;
      const s = document.createElement('small'); s.textContent = proof;
      li.append(t, s); list.append(li); return li;
    });
    let done = 0, timer = 0, visible = false;
    const render = () => {
      items.forEach((li, i) => { li.classList.toggle('is-done', i < done); li.classList.toggle('is-active', i === done); });
      count.textContent = `${done} of ${steps.length}`;
    };
    const run = () => {
      clearTimeout(timer);
      if (!visible) return;
      timer = setTimeout(() => { done = done >= steps.length ? 0 : done + 1; render(); run(); }, done >= steps.length ? 3600 : 1700);
    };
    const setClosed = closed => {
      tray.classList.toggle('is-closed', closed);
      hint.textContent = closed ? 'Still running in the tray. Click the icon to bring it back.' : `Right where you left it: ${done} of ${steps.length} done.`;
      (closed ? $('[data-tray-open]', tray) : $('[data-tray-toggle]', tray)).focus({ preventScroll: true });
    };
    $('[data-tray-toggle]', tray).addEventListener('click', () => setClosed(true));
    $('[data-tray-open]', tray).addEventListener('click', () => setClosed(!tray.classList.contains('is-closed')));
    render();
    if (hasIO) new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(tray);
    else { visible = true; run(); }
  }

/* ---------- A2UI demo: a budget planner inside a reply ---------- */
  const a2 = $('[data-a2ui]');
  if (a2) {
    const form = $('[data-a2-form]', a2), chart = $('[data-a2-chart]', a2), totalEl = $('[data-a2-total]', a2), toggle = $('[data-a2-toggle]', a2), sent = $('[data-a2-sent]', a2);
    const nightsIn = $('[data-a2-nights]', a2), out = k => $(`[data-a2-out="${k}"]`, a2);
    let people = 2, table = false;
    const rates = { budget: [70, 25, 20], comfort: [110, 40, 35], treat: [190, 70, 60] };
    const styleName = { budget: 'Budget', comfort: 'Comfort', treat: 'Treat' };
    const calc = () => {
      const nights = +nightsIn.value, style = form.elements['a2-style'].value, [room, food, tickets] = rates[style];
      const rooms = Math.ceil(people / 2);
      const rows = [['Stay', room * nights * rooms], ['Food', food * (nights + 1) * people], ['Transport', 8 * (nights + 1) * people], ['Tickets', tickets * people]];
      return { nights, style, rows, total: rows.reduce((s, r) => s + r[1], 0) };
    };
    const render = () => {
      const c = calc(), max = Math.max(...c.rows.map(r => r[1]));
      out('nights').textContent = c.nights; out('people').textContent = people;
      totalEl.textContent = `€${c.total.toLocaleString("en")}`;
      if (table) {
        chart.innerHTML = '<table><thead><tr><th scope="col">Item</th><th scope="col">Cost</th></tr></thead><tbody></tbody></table>';
        const tb = $('tbody', chart);
        c.rows.forEach(([k, v]) => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${k}</td><td>€${v}</td>`; tb.append(tr); });
      } else {
        if (!$('div', chart)) chart.innerHTML = c.rows.map(([k]) => `<div><b>${k}</b><i style="--w:0%"></i><span></span></div>`).join('');
        $$('div', chart).forEach((row, i) => { $('i', row).style.setProperty('--w', (c.rows[i][1] / max * 100).toFixed(1) + '%'); $('span', row).textContent = `€${c.rows[i][1]}`; });
      }
    };
    form.addEventListener('input', render);
    $$('[data-step]', a2).forEach(b => b.addEventListener('click', () => { people = clamp(people + +b.dataset.step, 1, 6); render(); }));
    toggle.addEventListener('click', () => { table = !table; toggle.setAttribute('aria-pressed', table); toggle.textContent = table ? 'Show chart' : 'Show table'; chart.innerHTML = ''; render(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const c = calc();
      sent.innerHTML = '';
      const p = document.createElement('p');
      p.textContent = `${c.nights} nights, ${people} ${people === 1 ? 'traveller' : 'travellers'}, ${styleName[c.style]}. Total €${c.total.toLocaleString("en")}.`;
      sent.append(p);
    });
    render();
  }

  /* ---------- A2A demo: tasks moving through the Agents hub ---------- */
  const hub = $('[data-hub]');
  if (hub) {
    const cols = Object.fromEntries($$('[data-col]', hub).map(c => [c.dataset.col, c]));
    const tasks = [
      { id: 'ferry', agent: 'Scout', title: 'Compare ferry times to Cacilhas', proof: 'Every 20 min from Cais do Sodré' },
      { id: 'table', agent: 'Booker', title: 'Hold a table for Saturday', ask: 'Saturday at 20:00 or 21:30?', answers: ['20:00', '21:30'] },
      { id: 'maps', agent: 'Mapper', title: 'Draw a map card for each day', proof: '3 cards saved' },
      { id: 'museums', agent: 'Scout', title: 'Check museum closing days', proof: '2 closed on Mondays' },
      { id: 'hotels', agent: 'Booker', title: 'Price three hotels in Chiado', proof: '3 quotes saved' }
    ];
    const script = [['ferry', 'working'], ['table', 'working'], ['maps', 'working'], ['ferry', 'finished'], ['museums', 'working'], ['table', 'needs'], ['maps', 'finished'], ['hotels', 'working'], ['museums', 'finished'], ['hotels', 'finished']];
    const cards = {};
    let step = 0, timer = 0, visible = false, answered = null;
    const count = () => Object.values(cols).forEach(c => { $('h3 span', c).textContent = $$('li', c).length; });
    const place = (id, col) => {
      const card = cards[id], t = tasks.find(x => x.id === id);
      const first = card.isConnected ? card.getBoundingClientRect() : null;
      card.className = `hub-card is-${col}`;
      $('.hub-extra', card)?.remove();
      const extra = document.createElement('div'); extra.className = 'hub-extra';
      if (col === 'needs') {
        extra.innerHTML = `<p class="hub-ask"></p><div class="hub-answers"></div>`;
        $('.hub-ask', extra).textContent = t.ask;
        t.answers.forEach(a => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a; b.addEventListener('click', () => answer(a)); $('.hub-answers', extra).append(b); });
      } else if (col === 'finished') {
        const em = document.createElement('em'); em.textContent = t.proof || `Table for 2 at ${answered}`; extra.append(em);
      }
      card.append(extra);
      $('ol', cols[col]).append(card);
      count();
      if (first && !reduce) {
        const last = card.getBoundingClientRect();
        card.animate([{ transform: `translate(${first.left - last.left}px, ${first.top - last.top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.1,1)' });
      }
    };
    const reset = () => {
      step = 0; answered = null;
      tasks.forEach(t => {
        const li = document.createElement('li'); li.dataset.id = t.id;
        li.innerHTML = '<small></small><p></p>';
        $('small', li).textContent = t.agent; $('p', li).textContent = t.title;
        cards[t.id]?.remove(); cards[t.id] = li;
        place(t.id, 'queued');
      });
    };
    const answer = a => {
      answered = a;
      place('table', 'working');
      $('[data-hub-live]', hub).textContent = `You answered ${a}. The chat carries on.`;
      setTimeout(() => place('table', 'finished'), 1600);
    };
    const run = () => {
      clearTimeout(timer);
      if (!visible) return;
      const done = step >= script.length;
      const allDone = $$('li', cols.finished).length === tasks.length;
      timer = setTimeout(() => {
        if (!done) { const [id, col] = script[step++]; if (!(id === 'table' && answered)) place(id, col); }
        else if (allDone || step++ > script.length + 6) { reset(); $('[data-hub-live]', hub).textContent = 'Checking every 5 seconds'; }
        run();
      }, !done ? 1300 : allDone ? 4500 : 1500);
    };
    reset();
    if (hasIO) new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: .25 }).observe(hub);
  }

  /* ---------- Ending sign ---------- */
  const sign = $('[data-sign]');
  const letters = [];
  if (sign) {
    for (const ch of 'CONTINUUM') {
      const l = document.createElement('span'); l.className = 'l'; l.dataset.l = ch; l.textContent = ch; l.setAttribute('aria-hidden', 'true');
      sign.append(l); letters.push(l);
    }
  }

  /* ---------- Scroll engine ---------- */
  const main = $('#main');
  const thread = $('.thread', main), line = $('.thread-line', thread), trace = $('.thread-trace', thread), head = $('.thread-head', thread);
  const nodes = $$('[data-node]', main);
  const items = $$('[data-scroll="item"]');
  const marquee = $('.marquee-track');
  const zoom = $('[data-zoom]');
  const curtain = $('.curtain-bg');
  const reelPin = $('[data-reel]'), reelTrack = reelPin && $('.reel-track', reelPin), reelFrames = reelPin ? $$('.reel-frame', reelPin) : [], reelBar = reelPin && $('.reel-progress', reelPin);
  const types = $('.types'), typeItems = types ? $$('span', types) : [];
const zoomScale = zoom && $('[data-zoom-scale]', zoom), zoomTicks = zoom && $('[data-zoom-ticks]', zoom), zoomMark = zoom && $('[data-zoom-mark]', zoom), zoomModel = zoom && $('[data-zoom-model]', zoom), zoomNote = zoom && $('[data-zoom-note]', zoom);
  const OVERHEAD = .38; // ms, p95 time to first text
  const fmt = ms => ms >= 1000 ? `${+(ms / 1000).toFixed(2)} s` : ms >= 1 ? `${+ms.toFixed(2)} ms` : `${Math.round(ms * 1000)} µs`;
  const notes = ['At the scale of a second, Continuum’s part doesn’t register.', 'Zoom to a tenth of a second. Still nothing to see.', 'At ten milliseconds it’s a thin line next to zero.', 'At one millisecond, there it is: 0.38 ms before the first text reaches you. The rest is your model.'];
  let lastZoom = -1;
  const updateZoom = () => {
    const r = zoom.getBoundingClientRect();
    const p = reduce ? 1 : clamp((-r.top + vh * .1) / Math.max(1, r.height - vh * 1.1));
    if (Math.abs(p - lastZoom) < .0005) return;
    lastZoom = p;
    const span = 1000 * Math.pow(10, -3 * p); // ms shown across the ruler
    zoomScale.textContent = `0 to ${fmt(+span.toPrecision(2))}`;
    const raw = span / 10, mag = Math.pow(10, Math.floor(Math.log10(raw))), stepMs = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw);
    const ticks = Math.floor(span / stepMs);
    while (zoomTicks.children.length < 12) { const i = document.createElement('i'); i.append(document.createElement('span')); zoomTicks.append(i); }
    [...zoomTicks.children].forEach((t, n) => {
      if (n > ticks) { t.style.display = 'none'; return; }
      t.style.display = ''; t.style.left = (n * stepMs / span * 100) + '%';
      t.classList.toggle('major', n % 5 === 0);
      t.firstChild.textContent = n === 0 ? '0' : fmt(n * stepMs);
    });
    const x = Math.min(100, OVERHEAD / span * 100);
    zoomMark.style.setProperty('--x', x + '%'); zoomModel.style.setProperty('--x', x + '%');
    zoomMark.style.setProperty('--show', clamp((x - 1) / 4));
    zoomNote.textContent = notes[span > 200 ? 0 : span > 30 ? 1 : span > 4 ? 2 : 3];
  };

  let vh = innerHeight, vw = innerWidth, mainTop = 0, samples = [], pathLen = 0, nodeYs = [], reelDistance = 0;

  const layout = () => {
    vh = innerHeight; vw = innerWidth;
    const mobile = vw <= 680;
    if (reelPin && reelTrack) {
      if (mobile || reduce) { reelPin.style.height = ''; reelDistance = 0; reelTrack.style.transform = ''; }
      else { reelDistance = Math.max(0, reelTrack.scrollWidth - vw); reelPin.style.height = (vh + reelDistance * 1.15) + 'px'; }
    }
    if (!thread) return;
    mainTop = pageTop(main);
    thread.style.height = main.offsetHeight + 'px';
    // Hidden nodes (the hero mark's on phones) are left off the line.
    const shown = nodes.filter(n => n.offsetParent);
    const pts = shown.map(n => ({ x: pageLeft(n) + n.offsetWidth / 2, y: pageTop(n) - mainTop + n.offsetHeight / 2 }));
    nodeYs = nodes.map(n => { const i = shown.indexOf(n); return i < 0 ? Infinity : pts[i].y; });
    // Before the last node, run down the gutter to the top of the download section, then sweep to centre.
    const dl = $('.download');
    if (dl && pts.length > 1) {
      const prev = pts[pts.length - 2];
      pts.splice(pts.length - 1, 0, { x: prev.x, y: Math.max(prev.y + 1, pageTop(dl) - mainTop + 24) });
    }
    let d = '';
    pts.forEach((p, i) => {
      if (!i) { d = `M${p.x} ${p.y}`; return; }
      const a = pts[i - 1], dy = p.y - a.y;
      d += ` C${a.x} ${a.y + dy * .5} ${p.x} ${p.y - dy * .5} ${p.x} ${p.y}`;
    });
    line.setAttribute('d', d); trace.setAttribute('d', d);
    pathLen = line.getTotalLength();
    line.style.strokeDasharray = pathLen;
    samples = [];
    for (let i = 0; i <= 600; i++) { const l = pathLen * i / 600; samples.push([l, line.getPointAtLength(l).y]); }
    update(true);
  };

  const lengthAtY = y => {
    if (!samples.length || y <= samples[0][1]) return 0;
    let lo = 0, hi = samples.length - 1;
    if (y >= samples[hi][1]) return pathLen;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (samples[mid][1] < y) lo = mid; else hi = mid; }
    const [l0, y0] = samples[lo], [l1, y1] = samples[hi];
    return l0 + (l1 - l0) * ((y - y0) / Math.max(1e-6, y1 - y0));
  };

  let lastScroll = -1, velocity = 0, prevScroll = scrollY;
  function update(force) {
    const y = scrollY;
    velocity = velocity * .85 + (y - prevScroll) * .15; prevScroll = y;
    if (!force && y === lastScroll) return;
    lastScroll = y;
    headerOnScroll(y);

    if (hero) hero.style.setProperty('--p', reduce ? 1 : clamp(y / (vh * .7)).toFixed(4));
    items.forEach(el => { const r = el.getBoundingClientRect(); el.style.setProperty('--p', reduce ? 1 : clamp((vh - r.top) / (vh * .45)).toFixed(3)); });

    if (zoom) updateZoom();

    if (types) {
      const r = types.getBoundingClientRect();
      const lit = reduce ? typeItems.length : Math.round(clamp((vh * .92 - r.top) / (vh * .4)) * typeItems.length);
      typeItems.forEach((s, i) => s.classList.toggle('is-lit', i < lit));
    }

    if (sign) {
      const r = sign.getBoundingClientRect();
      const lit = reduce ? letters.length : Math.round(clamp((vh * .95 - r.top) / (vh * .45)) * letters.length);
      letters.forEach((l, i) => l.classList.toggle('is-lit', i < lit));
    }

    if (reduce) {
      if (thread && pathLen) { line.style.strokeDashoffset = 0; head.style.display = 'none'; nodes.forEach(n => n.classList.add('is-lit')); }
      return;
    }

    if (curtain) { const r = curtain.getBoundingClientRect(); curtain.style.setProperty('--p', clamp((vh - r.top) / (vh * .75)).toFixed(4)); }

    if (reelPin && reelDistance > 0) {
      const r = reelPin.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      reelTrack.style.transform = `translate3d(${(-p * reelDistance).toFixed(1)}px,0,0)`;
      reelBar.style.setProperty('--reel', p.toFixed(4));
      reelFrames.forEach(f => {
        const fr = f.getBoundingClientRect();
        f.style.setProperty('--d', ((fr.left + fr.width / 2 - vw / 2) / (fr.width + vw * .05)).toFixed(3));
      });
    }

    if (thread && pathLen) {
      const headY = y + vh * .62 - mainTop;
      const l = lengthAtY(headY);
      line.style.strokeDashoffset = (pathLen - l).toFixed(1);
      const pt = line.getPointAtLength(l);
      head.setAttribute('cx', pt.x.toFixed(1)); head.setAttribute('cy', pt.y.toFixed(1));
      head.style.opacity = l > 2 && l < pathLen - 2 ? 1 : 0;
      nodes.forEach((n, i) => n.classList.toggle('is-lit', nodeYs[i] <= headY + 1));
    }
  }

  // The provider marquee drifts on its own and speeds up with scroll.
  let mx = 0, marqueeVisible = true;
  if (marquee && hasIO) new IntersectionObserver(([e]) => { marqueeVisible = e.isIntersecting; }).observe(marquee);
  const frame = () => {
    update(false);
    if (marquee && marqueeVisible && !reduce) {
      const half = marquee.scrollWidth / 2;
      mx -= .45 + Math.min(14, Math.abs(velocity) * .35);
      if (-mx >= half) mx += half;
      marquee.style.transform = `translate3d(${mx.toFixed(1)}px,0,0)`;
    }
    requestAnimationFrame(frame);
  };
  let resizeTimer = 0;
  const queueLayout = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 80); };
  addEventListener('resize', queueLayout, { passive: true });
  addEventListener('load', layout);
  document.fonts?.ready.then(layout);
  if ('ResizeObserver' in window) new ResizeObserver(queueLayout).observe(main);
  $$('img', main).forEach(img => { if (!img.complete) img.addEventListener('load', queueLayout, { once: true }); });
  layout();
  requestAnimationFrame(frame);
  root.classList.add('js');
})();
