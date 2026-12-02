/* Continuum manual: topic rail that fills as you read, search, copyable anchors and the turn walkthrough. Classic script so it works from file:// too. */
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

  /* ---------- Accent, shared with the home page ---------- */
  const accents = ['deep-blue', 'violet', 'teal', 'warm-orange'];
  const setAccent = (name, save) => {
    if (!accents.includes(name)) return;
    root.dataset.accent = name;
    $$('.accent-picker [data-accent]').forEach(b => b.setAttribute('aria-pressed', b.dataset.accent === name));
    if (save) store.set('continuum-accent', name);
  };
  setAccent(store.get('continuum-accent') || 'deep-blue', false);
  $('.accent-picker')?.addEventListener('click', e => { const b = e.target.closest('[data-accent]'); if (b) setAccent(b.dataset.accent, true); });

  const header = $('.header');
  const sections = $$('.topic');
  const rail = $('.rail');
  const nav = $('.rail-nav');
  const fill = $('.rail-fill');
  const toggle = $('.rail-toggle');
  const currentLabel = $('[data-rail-current]');
  const links = sections.map(s => nav.querySelector(`a[href="#${s.id}"]`));
  const narrow = matchMedia('(max-width: 980px)');

  /* ---------- Rail: node positions, then fill and current topic on scroll ---------- */
  let nodeY = [];
  const measure = () => {
    const top = nav.getBoundingClientRect().top;
    nodeY = links.map(a => { const r = a.querySelector('i').getBoundingClientRect(); return r.top + r.height / 2 - top; });
    nav.style.setProperty('--t', nodeY[0] + 'px');
    nav.style.setProperty('--b', (nav.offsetHeight - nodeY[nodeY.length - 1]) + 'px');
  };

  let current = -1;
  const setCurrent = i => {
    if (i === current) return;
    current = i;
    links.forEach((a, j) => {
      a.classList.toggle('is-passed', j < i);
      if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    currentLabel.textContent = links[i].textContent.trim();
    if (!narrow.matches && rail.scrollHeight > rail.clientHeight) {
      const a = links[i], top = a.offsetTop + nav.offsetTop, bottom = top + a.offsetHeight;
      if (top < rail.scrollTop + 40) rail.scrollTo({ top: top - 40, behavior: reduce ? 'auto' : 'smooth' });
      else if (bottom > rail.scrollTop + rail.clientHeight - 40) rail.scrollTo({ top: bottom - rail.clientHeight + 40, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  let frame = 0;
  const update = () => {
    frame = 0;
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 12);
    const line = innerHeight * .3;
    const visible = sections.map((s, i) => [s, i]).filter(([s]) => !s.hidden);
    if (!visible.length) return;
    let at = visible[0], p = 0;
    for (const v of visible) if (v[0].getBoundingClientRect().top <= line) at = v;
    const r = at[0].getBoundingClientRect();
    p = clamp((line - r.top) / Math.max(1, r.height));
    const next = visible[visible.findIndex(v => v === at) + 1];
    const reachedEnd = innerHeight + y >= document.documentElement.scrollHeight - 4;
    const i = reachedEnd ? visible[visible.length - 1][1] : at[1];
    setCurrent(i);
    if (!nodeY.length) return;
    const from = nodeY[i], to = next && !reachedEnd ? nodeY[next[1]] : from;
    fill.style.height = Math.max(0, from + (to - from) * p - nodeY[0]) + 'px';
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); }, { passive: true });
  document.fonts?.ready.then(() => { measure(); queue(); });
  measure(); update();

  /* ---------- Topic bar on narrow screens ---------- */
  const closeRail = () => { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (open) { measure(); update(); }
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeRail(); });
  document.addEventListener('click', e => { if (!rail.contains(e.target)) closeRail(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { closeRail(); toggle.focus(); } });
  narrow.addEventListener('change', () => { closeRail(); measure(); queue(); });

  /* ---------- Topics arrive: numbered steps light in order, screenshots settle ---------- */
  $$('.steps').forEach(ol => [...ol.children].forEach((li, i) => li.style.setProperty('--i', i)));
  if (reduce || !hasIO) sections.forEach(s => s.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -12% 0px' });
    sections.forEach(s => io.observe(s));
  }

  /* ---------- Heading anchors copy their link ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('.anchor');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('href').slice(1);
    history.replaceState(null, '', '#' + id);
    document.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    const done = () => { a.classList.add('is-copied'); setTimeout(() => a.classList.remove('is-copied'), 1600); };
    if (navigator.clipboard && location.protocol !== 'file:') navigator.clipboard.writeText(location.href).then(done, () => {}); else done();
  });

  /* ---------- Search: filters topics as you type ---------- */
  const input = $('#docs-q');
  const status = $('#docs-status');
  const empty = $('#docs-empty');
  const texts = sections.map(s => s.textContent.replace(/\s+/g, ' ').toLowerCase());
  const search = () => {
    const q = input.value.trim();
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    sections.forEach((s, i) => {
      const hit = terms.every(t => texts[i].includes(t));
      s.hidden = !hit; links[i].classList.toggle('is-filtered', !hit);
      if (hit) n++;
    });
    document.body.classList.toggle('is-searching', terms.length > 0);
    empty.hidden = !terms.length || n > 0;
    $('[data-empty-q]').textContent = q;
    status.textContent = terms.length ? (n ? `${n} of ${sections.length} topics mention “${q}”` : '') : '';
    current = -1; measure(); queue();
  };
  input.addEventListener('input', search);
  input.addEventListener('keydown', e => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; search(); } });
  $('[data-clear]').addEventListener('click', () => { input.value = ''; search(); input.focus(); });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault(); input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- One turn, start to finish ---------- */
  const turn = $('[data-turn]');
  if (turn) {
    const tabs = $$('[role="tab"]', turn);
    const panel = $('[role="tabpanel"]', turn);
    const steps = $$('[data-step]', panel);
    const name = $('[data-turn-name]', turn);
    let at = 0, timer = 0, auto = !reduce, inView = false;
    const select = (i, focus) => {
      at = (i + tabs.length) % tabs.length;
      tabs.forEach((t, j) => {
        t.setAttribute('aria-selected', String(j === at));
        t.tabIndex = j === at ? 0 : -1;
        t.classList.toggle('is-done', j < at);
      });
      steps.forEach((s, j) => { s.hidden = j !== at; });
      name.textContent = `${at + 1} of ${tabs.length}: ${tabs[at].textContent.trim()}`;
      panel.setAttribute('aria-labelledby', tabs[at].id);
      turn.style.setProperty('--turn', at);
      if (focus) tabs[at].focus();
    };
    const stop = () => { auto = false; clearTimeout(timer); };
    const tick = () => {
      clearTimeout(timer);
      if (!auto || !inView || at >= tabs.length - 1) return;
      timer = setTimeout(() => { select(at + 1); tick(); }, 2800);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => { stop(); select(i); }));
    turn.addEventListener('keydown', e => {
      const keys = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys) || !e.target.closest('[role="tab"]')) return;
      e.preventDefault(); stop(); select(keys[e.key], true);
    });
    turn.addEventListener('pointerdown', stop);
    select(0);
    if (auto && hasIO) new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) tick(); else clearTimeout(timer); }, { threshold: .6 }).observe(turn);
  }
})();
