// Progressive enhancement only: the page works without this file.
(() => {
  const D = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- open now (America/New_York) ---------- */
  const fmt = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`; };
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function nowNY() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
  }
  function status() {
    const { d, m } = nowNY();
    const h = D.hours[d], open = toMin(h.open), close = toMin(h.close), last = close - D.kitchenEarly;
    if (m >= open && m < last) return ['open', 'Open now', `kitchen open until ${fmt(last)}`];
    if (m >= last && m < close) return ['closing', 'Kitchen closed', `doors close at ${fmt(close)}`];
    if (m < open) return ['closed', 'Closed now', `opens today at ${fmt(open)}`];
    const t = D.hours[(d + 1) % 7];
    return ['closed', 'Closed now', `opens tomorrow at ${fmt(toMin(t.open))}`];
  }
  function paint() {
    const [state, main, sub] = status();
    $$('[data-status]').forEach((el) => { el.dataset.state = state; $('.s-main', el).textContent = main; $('.s-sub', el).textContent = sub; });
    const d = nowNY().d;
    $$('.hours tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.day === d));
  }
  paint(); setInterval(paint, 60000);

  /* ---------- pitch notes (?notes=1) ---------- */
  if (document.documentElement.classList.contains('notes-on')) {
    let pop;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.pn');
      if (!b) { pop?.remove(); pop = null; return; }
      if (pop && pop.dataset.for === b.dataset.note) { pop.remove(); pop = null; return; }
      e.preventDefault();
      const n = D.notes[b.dataset.note];
      if (pop) pop.remove();
      pop = document.createElement('div'); pop.className = 'note-pop'; pop.setAttribute('role', 'status'); pop.dataset.for = b.dataset.note;
      pop.innerHTML = `<b></b><span></span>`; pop.firstChild.textContent = `${n.n}. ${n.title}`; pop.lastChild.textContent = n.text;
      document.body.append(pop);
    });
    $('.notes-off')?.addEventListener('click', () => { document.documentElement.classList.remove('notes-on'); pop?.remove(); });
  }

  /* ---------- menu: search + filters + active chip ---------- */
  const menu = $('#menu-body');
  if (menu) {
    const q = $('#menu-q'), rows = $$('.mi', menu), cats = $$('.mcat', menu), out = $('#menu-result'), empty = $('#menu-empty');
    const on = new Set();
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.& ]/g, ' ');
    const run = () => {
      const terms = norm(q.value).split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r) => {
        const t = r.dataset.t || '';
        let ok = terms.every((w) => r.dataset.s.includes(w));
        if (on.has('spicy') && !t.includes('spicy')) ok = false;
        if (on.has('rec') && !t.includes('rec')) ok = false;
        if (on.has('nopeanut') && t.includes('peanut')) ok = false;
        r.hidden = !ok; if (ok) n++;
      });
      cats.forEach((c) => { c.hidden = !$$('.mi', c).some((r) => !r.hidden); });
      const filtered = terms.length || on.size;
      menu.classList.toggle('filtering', !!filtered);
      out.textContent = filtered ? `${n} of ${rows.length} dishes shown` : '';
      empty.classList.toggle('show', n === 0);
    };
    let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    // phones: lift the search box to just under the header so the result count stays in view
    q.addEventListener('focus', () => {
      if (innerWidth >= 860) return;
      const y = q.getBoundingClientRect().top + scrollY - 72;
      if (Math.abs(y - scrollY) > 40) window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    $$('.more', menu).forEach((b) => b.addEventListener('click', () => {
      const c = b.closest('.mcat'); c.classList.add('open'); b.setAttribute('aria-expanded', 'true');
      const r = $$('.mi', c)[5]; r && r.querySelector('.mi-name') && (r.tabIndex = -1, r.focus({ preventScroll: true }));
    }));
    $$('.chip').forEach((a) => a.addEventListener('click', () => { const c = document.getElementById(a.hash.slice(1)); c?.classList.contains('mcat') && c.classList.add('open'); }));
    q.closest('form').addEventListener('submit', (e) => { e.preventDefault(); run(); q.blur(); });
    $$('.fbtn').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.f, p = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', p); p ? on.add(k) : on.delete(k); run();
    }));
    $('#menu-reset')?.addEventListener('click', () => { q.value = ''; on.clear(); $$('.fbtn').forEach((b) => b.setAttribute('aria-pressed', 'false')); run(); q.focus(); });

    const chips = $$('.chip'), rail = $('.chips');
    const mark = (id) => chips.forEach((c) => {
      const hit = c.hash === '#' + id;
      c.classList.toggle('on', hit);
      if (hit) { c.setAttribute('aria-current', 'true'); const l = c.offsetLeft - rail.clientWidth / 2 + c.clientWidth / 2; rail.scrollTo({ left: l, behavior: 'smooth' }); } else c.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-30% 0px -60% 0px' });
    cats.forEach((c) => io.observe(c));
  }

  /* ---------- click-to-load map ---------- */
  $('[data-map-load]')?.addEventListener('click', (e) => {
    e.preventDefault();
    const card = $('[data-map]');
    const f = document.createElement('iframe');
    f.src = D.mapEmbed; f.title = "Map of Bob's Shanghai 66, 305 N Washington St, Rockville"; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    card.append(f); e.currentTarget.parentElement.remove();
  });
})();
