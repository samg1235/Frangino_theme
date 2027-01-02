(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = () => (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  const money = (p) => new Intl.NumberFormat('en', { style: 'currency', currency: window.FR_CUR || 'GBP', currencyDisplay: 'narrowSymbol', minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(p / 100);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- delivery dates: same count as the delivery policy ----------
     Ordered before 12 noon UK time on a working day: that day is day 0. Later, at the weekend or on a public holiday: the next working day is. */
  const OFF = window.FR_TO === 'AU'
    ? ['2026-12-25', '2026-12-28', '2027-01-01', '2027-01-26', '2027-03-26', '2027-03-29', '2027-04-26', '2027-06-14', '2027-12-27', '2027-12-28', '2028-01-03']
    : ['2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28', '2028-01-03'];
  const works = (d) => d.getUTCDay() % 6 > 0 && !OFF.includes(d.toISOString().slice(0, 10));
  const plus = (n) => {
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(window.FR_NOW || new Date()).forEach((x) => { p[x.type] = +x.value; });
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day)), next = () => d.setUTCDate(d.getUTCDate() + 1);
    if (!works(d) || p.hour >= 12) do next(); while (!works(d));
    while (n > 0) { next(); if (works(d)) n--; }
    return d;
  };
  const day = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  function dates(r) {
    $$('[data-when]', r).forEach((e) => { const [a, b] = e.dataset.when.split(',').map(Number); e.textContent = day(plus(a)) + ' and ' + day(plus(b)); });
  }

  /* ---------- one ring at a time ---------- */
  function swapper(s) {
    const t = $('.track', s), li = $$('li', t), tx = $$('.txt>div', s), n = $('.n', s);
    let at = -1, tick = 0;
    const draw = () => {
      tick = 0;
      const mid = t.scrollLeft + t.clientWidth / 2; let best = 0, bd = 9;
      li.forEach((x, i) => {
        const d = (x.offsetLeft + x.offsetWidth / 2 - mid) / x.offsetWidth, a = Math.min(Math.abs(d), 1), k = x.firstElementChild;
        k.style.setProperty('--s', (1 - 0.2 * a).toFixed(3));
        k.style.setProperty('--o', Math.max(0, 1 - (d < 0 ? 1.35 : 0.68) * a).toFixed(3));
        if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
      });
      if (best !== at) { at = best; tx.forEach((x, i) => { x.classList.toggle('on', i === at); }); li.forEach((x, i) => { x.firstElementChild.tabIndex = i === at ? 0 : -1; }); if (n) n.textContent = (at + 1) + ' of ' + li.length; }
    };
    const go = (i) => { i = (i + li.length) % li.length; t.scrollTo({ left: li[i].offsetLeft + li[i].offsetWidth / 2 - t.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); };
    t.addEventListener('scroll', () => { tick = tick || requestAnimationFrame(draw); }, { passive: true });
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); } });
    $$('.ar button', s).forEach((b) => b.addEventListener('click', () => go(at + (b.classList.contains('p') ? -1 : 1))));
    addEventListener('resize', draw); draw();
  }

  /* ---------- swipe the rings: everything follows the finger ---------- */
  function roll(s) {
    const t = $('.rl-track', s), li = $$('li', t); if (!li.length) return;
    const tx = $('.rl-txt', s), h = $('h3', tx), go = $('.rl-buy .btn', s), peek = $('.rl-peek', s), small = $('img', peek), big = $('.rl-hand img', s), dots = $('.rl-dots', s);
    const rgb = li.map((x) => { const c = (x.dataset.glow || '#B0713A').replace('#', ''); return [0, 2, 4].map((i) => parseInt(c.substr(i, 2), 16)); });
    dots.replaceChildren(...li.map(() => el('i'))); const dot = [...dots.children];
    let at = -1, tick = 0, seen = false, rest = 0;
    const hand = (on) => { s.classList.toggle('hand-on', on); peek.setAttribute('aria-pressed', on); $('b', peek).textContent = on ? 'Close' : 'See it on'; if (on && li[at].dataset.hand) big.src = li[at].dataset.hand; };
    const show = (i, first) => {
      at = i; const d = li[i].dataset; h.textContent = d.name; go.href = d.url; go.setAttribute('aria-label', go.textContent + ': ' + d.name);
      peek.hidden = !d.hand; if (d.hand) small.src = d.hand.replace('width=1000', 'width=200');
      li.forEach((x, k) => { x.firstElementChild.tabIndex = k === i ? 0 : -1; });
      if (!first && seen && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* not allowed, fine */ } }
    };
    const draw = () => {
      tick = 0; const step = li[0].offsetWidth; if (!step) return; const x = Math.max(0, Math.min(li.length - 1, t.scrollLeft / step)), a = Math.floor(x), f = x - a, near = Math.round(x), off = x - near, turn = calm.matches ? 0 : 1;
      li.forEach((e, i) => {
        const d = i - x, m = Math.min(Math.abs(d), 1.4), st = e.style;
        st.setProperty('--r', (d * 38 * turn).toFixed(2) + 'deg'); st.setProperty('--s', (1 - 0.36 * Math.min(m, 1)).toFixed(3));
        st.setProperty('--x', (-d * 5).toFixed(2) + '%'); st.setProperty('--y', (m * 9).toFixed(2) + '%'); st.setProperty('--o', Math.max(0.12, 1 - 0.72 * m).toFixed(3));
        dot[i].style.setProperty('--k', Math.max(0, 1 - Math.abs(d)).toFixed(3));
      });
      const c = rgb[a].map((v, k) => Math.round(v + ((rgb[a + 1] || rgb[a])[k] - v) * f)); s.style.setProperty('--g', c.join(','));
      if (near !== at) show(near, at < 0);
      tx.style.setProperty('--to', Math.max(0, 1 - Math.abs(off) * 2.1).toFixed(3)); tx.style.setProperty('--tx', (-off * 90).toFixed(1) + 'px');
    };
    const settle = () => { li.forEach((e, i) => e.classList.toggle('on', i === at)); const u = at > -1 && li[at].dataset.hand; if (u && !s.classList.contains('hand-on')) big.src = u; };
    const to = (i) => { i = Math.max(0, Math.min(li.length - 1, i)); t.scrollTo({ left: i * li[0].offsetWidth, behavior: calm.matches ? 'auto' : 'smooth' }); };
    t.addEventListener('scroll', () => { seen = true; if (s.classList.contains('hand-on')) hand(false); li.forEach((e) => e.classList.remove('on')); tick = tick || requestAnimationFrame(draw); clearTimeout(rest); rest = setTimeout(settle, 110); }, { passive: true });
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); to(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); to(at - 1); } });
    t.addEventListener('click', (e) => { const i = li.indexOf(e.target.closest('li')); if (i > -1 && i !== at) { e.preventDefault(); to(i); } });
    $$('.rl-go', s).forEach((b) => b.addEventListener('click', () => to(at + (b.classList.contains('p') ? -1 : 1))));
    peek.addEventListener('click', () => hand(!s.classList.contains('hand-on')));
    addEventListener('resize', draw); draw();
    /* a small pull the first time it is on screen, so people know it moves */
    if ('IntersectionObserver' in window) new IntersectionObserver((en, ob) => { if (!en[0].isIntersecting) return; ob.disconnect(); settle(); if (!seen && !calm.matches && t.animate) t.animate([{ transform: 'none' }, { transform: 'translateX(-46px)', easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: 'translateX(9px)' }, { transform: 'none' }], { duration: 1050, delay: 350, easing: 'ease-out' }); }, { threshold: 0.6 }).observe(t);
  }

  /* ---------- ring page photos ---------- */
  function gallery(g) {
    const t = $('.track', g), li = $$('li', t), th = $$('.thumbs button', g), pos = $('.pos', g);
    const mark = () => { const i = Math.round(t.scrollLeft / t.clientWidth) || 0; th.forEach((b, k) => b.setAttribute('aria-current', k === i)); if (pos) pos.textContent = (i + 1) + ' / ' + li.length; };
    const go = (i) => t.scrollTo({ left: i * t.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' });
    th.forEach((b, i) => b.addEventListener('click', () => go(i)));
    t.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    t.addEventListener('keydown', (e) => { const i = Math.round(t.scrollLeft / t.clientWidth); if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.min(i + 1, li.length - 1)); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.max(i - 1, 0)); } });
    g.showPhoto = (name) => { const i = li.findIndex((x) => x.dataset.name === name); if (i > -1) go(i); };
    mark();
  }

  /* ---------- buying ---------- */
  const isKit = (v) => /sizer|sizing kit/i.test(v);
  let sizeTarget = null;
  function buy(f) {
    const data = JSON.parse($('[data-variants]', f).textContent), size = $('select[data-size]', f), err = $('.err', f), note = $('.note', f), page = f.closest('[data-page]') || document;
    const width = () => { const w = $('input[name=width]:checked', f); return w ? w.value : data[0].w; };
    const fill = () => {
      if (!size) return;
      const keep = size.value; size.replaceChildren(new Option('Choose a size', ''));
      data.filter((v) => v.w === width()).forEach((v) => { const o = new Option(v.s + (v.ok ? '' : ', sold out'), v.s); o.disabled = !v.ok; size.add(o); });
      if ([...size.options].some((o) => o.value === keep && !o.disabled)) size.value = keep;
    };
    const kit = () => (size ? [size] : $$('select[data-prop]', f)).some((x) => isKit(x.value));
    const say = () => { if (note) note.hidden = !kit(); if (!size) return; err.hidden = true; size.parentElement.classList.remove('bad'); };
    const grid = $('.sizes', f);
    const face = () => { const v = size && data.find((x) => x.w === width() && x.s === size.value); $$('[data-label]', f.closest('[data-page]') || f).forEach((b) => { b.textContent = !size || v ? b.dataset.label : 'Choose a size'; }); if (grid) $$('button', grid).forEach((b) => b.setAttribute('aria-pressed', b.value === size.value)); };
    const half = $('[data-half]', f);
    const tiles = () => { if (!grid) return; if (half) half.hidden = !['S½', 'T½'].every((z) => data.some((v) => v.w === width() && v.s === z)); grid.replaceChildren(...[...size.options].slice(1).map((o) => { const b = el('button', isKit(o.value) ? 'wide' : '', isKit(o.value) ? 'Not sure? Order the ring and get a sizing kit first' : o.value); b.type = 'button'; b.value = o.value; b.disabled = o.disabled; b.onclick = () => { size.value = o.value; size.dispatchEvent(new Event('change', { bubbles: true })); }; return b; })); };
    const kitLine = $('[data-kit]', f), idf = $('[data-id]', f), fast = $('[data-fast]', f);
    const ready = () => {
      const v = size ? data.find((x) => x.w === width() && x.s === size.value) : data[0], ok = !!v && v.ok && $$('select[data-prop]', f).every((s) => s.value);
      if (idf) { idf.disabled = !v; if (v && idf.value !== String(v.id)) { idf.value = v.id; idf.dispatchEvent(new Event('change', { bubbles: true })); } }
      if (kitLine) { const on = kit(), d = $('[data-when]', kitLine.parentElement); kitLine.hidden = !on; kitLine.previousElementSibling.hidden = on; if (d) $('[data-kit-days]', kitLine).textContent = d.dataset.when.replace(',', ' to ') + ' working days'; }
      if (fast) fast.hidden = !ok || !!$('[data-engrave]:checked', f);
    };
    fill(); say(); tiles(); face(); ready();
    f.addEventListener('change', ready);
    $$('input[name=width]', f).forEach((r) => r.addEventListener('change', () => { fill(); say(); tiles(); face(); const n = parseInt(r.value, 10), g = $('.gal', page); if (g && g.showPhoto) g.showPhoto('hand-' + n); pickHand(page, n); }));
    if (size) size.addEventListener('change', () => { say(); face(); });
    $$('select[data-prop]', f).forEach((s) => s.addEventListener('change', () => { say(); err.hidden = true; s.parentElement.classList.remove('bad'); }));
    const eb = $('[data-eng]', f), eg = eb && engrave(eb, f, page, ready);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (eg && !eg.check()) return;
      const props = {}, miss = [size, ...$$('select[data-prop]', f)].filter((s) => s && !s.value)[0];
      if (miss) { err.hidden = false; miss.parentElement.classList.add('bad'); miss.focus({ preventScroll: true }); (grid || miss).scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return; }
      $$('select[data-prop]', f).forEach((s) => { props[s.dataset.prop] = s.value; });
      const v = size ? data.find((x) => x.w === width() && x.s === size.value) : data[0], b = $('.btn', f), was = b.textContent;
      b.disabled = true; b.textContent = 'Adding…';
      try {
        const r = await fetch(root() + 'cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: [{ id: v.id, quantity: 1, properties: { ...props, ...(eg ? eg.props() : {}) } }] }) });
        if (!r.ok) throw new Error((await r.json()).description || 'That didn’t go through. Please try again.');
        await basket(true);
      } catch (x) { err.textContent = x.message; err.hidden = false; }
      b.disabled = false; b.textContent = was; face();
    });
    const st = $('.stick', page);
    if (st) {
      const b = $('.btn', f);
      /* phones: price and button from the first screen; wider screens: once the real button is scrolled past */
      const phone = matchMedia('(max-width: 999px)');
      new IntersectionObserver(([x]) => st.classList.toggle('on', !x.isIntersecting && (phone.matches || x.boundingClientRect.top < 0))).observe(b);
      $('.btn', st).addEventListener('click', () => { if (size && size.value) f.requestSubmit(); else { const s = size || $('select[data-prop]', f); (grid || s).scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); } });
    }
  }

  /* ---------- free engraving, with their own ring turning in 3D ---------- */
  const clean = (t) => t.replace(/\u2764\uFE0F?|\u2661/g, '\u2665').replace(/[^A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF .,'\u2019&+\-!?:/()#@\u2665\u221E\u00B7]/g, '').replace(/ {2,}/g, ' ').replace(/^ /, '');
  let lib = null;
  const load3d = (url) => lib || (lib = new Promise((ok, no) => {
    if (window.FrEng3D) return ok(window.FrEng3D);
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => (window.FrEng3D ? ok(window.FrEng3D) : no(new Error('3d'))); s.onerror = () => { lib = null; no(new Error('3d')); };
    document.head.append(s);
  }));
  function engrave(box, f, page, ready) {
    const tog = $('[data-engrave]', box), panel = $('.ep', box), stage = $('[data-stage]', box), cv = $('canvas', stage), lines = $$('.eline input', box), fonts = $$('[data-font]', box), samples = $$('[data-sample]', box), err = $('[data-eerr]', box), full = $('[data-full]', stage);
    const when = $('[data-when]', page), base = when && when.dataset.when, days = Number(box.dataset.days) || 2, url = (n) => box.dataset.base + n;
    let v = null, tried = false, at = 0, view = 'inside', last = lines[0];
    const font = () => ($('[data-font]:checked', box) || fonts[0]).dataset.font;
    const width = () => { const w = $('input[name=width]:checked', f); return (w && parseInt(w.value, 10)) || 8; };
    const specs = (L) => (L.SPECS[box.dataset.handle] || []).map((x, k) => ({ ...x, tex: url('eng-tex-' + x.tex + '.jpg'), width: k ? L.HER_W[box.dataset.handle] || 4 : width(), inner: k ? 8.3 : 9.6, thick: k ? 1.6 : width() >= 7 ? 2.1 : 1.9 }));
    const sample = () => { const t = (lines[at] || lines[0]).value.trim() || (lines.find((i) => i.value.trim()) || {}).value || ''; samples.forEach((x) => { x.textContent = t.trim().slice(0, 16).trim() || 'Forever'; }); };
    const look = (w) => { view = w; $$('[data-v]', stage).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === w)); if (v) v.setView(w); };
    const pick = (k) => { at = k; $$('.ewho [data-i]', stage).forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.i) === k)); if (v) v.focus(k); sample(); };
    const start = async () => {
      if (tried) return; tried = true;
      try {
        const L = await load3d(box.dataset.js);
        v = await L.createViewer(cv, { still: calm.matches, font: font(), fonts: { classic: url('eng-classic.woff2'), modern: url('eng-modern.woff2'), script: url('eng-script.woff2'), round: url('eng-round.woff2') } });
        lines.forEach((i) => v.setText(Number(i.dataset.i), i.value.trim()));
        await v.setRings(specs(L)); v.focus(at); stage.classList.add('ok'); setTimeout(() => v.setView(view), 350);
        if ('IntersectionObserver' in window) new IntersectionObserver(([x]) => v.pause(!x.isIntersecting || panel.hidden)).observe(stage);
        $$('input[name=width]', f).forEach((r) => r.addEventListener('change', () => v.setRings(specs(L)).then(() => { v.focus(at); v.setView(view); })));
      } catch (x) { stage.hidden = true; }
    };
    const set = (on) => {
      panel.hidden = !on; [...lines, ...fonts].forEach((i) => { i.disabled = !on; }); err.hidden = true;
      if (when && base) { const [a, b] = base.split(',').map(Number); when.dataset.when = on ? a + days + ',' + (b + days) : base; dates(page); }
      if (on) { start(); if (v) v.pause(false); const r = stage.getBoundingClientRect(); if (r.top > innerHeight * 0.55) stage.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); } else if (v) v.pause(true);
      ready();
    };
    tog.addEventListener('change', () => set(tog.checked));
    ['pointerenter', 'touchstart', 'focusin'].forEach((ev) => tog.closest('label').addEventListener(ev, () => load3d(box.dataset.js).catch(() => {}), { once: true, passive: true }));
    lines.forEach((i) => {
      const k = Number(i.dataset.i), cnt = $('[data-count]', i.closest('.eline'));
      const upd = () => {
        const c = clean(i.value); if (c !== i.value) { const p = Math.max(0, (i.selectionStart || 0) - (i.value.length - c.length)); i.value = c; try { i.setSelectionRange(p, p); } catch (x) { /* fine */ } }
        cnt.textContent = i.value.length + ' / ' + i.maxLength; i.classList.remove('bad'); err.hidden = true;
        if (k !== at) pick(k); if (view !== 'inside') look('inside'); if (v) v.setText(k, i.value.trim()); sample();
      };
      i.addEventListener('input', upd);
      i.addEventListener('focus', () => { last = i; if (k !== at) pick(k); });
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    });
    $$('[data-sym]', box).forEach((b) => b.addEventListener('click', () => {
      const i = last, s0 = i.selectionStart == null ? i.value.length : i.selectionStart, e0 = i.selectionEnd == null ? s0 : i.selectionEnd;
      const add = (s0 && i.value[s0 - 1] !== ' ' ? ' ' : '') + b.dataset.sym + ' ';
      if (i.value.length - (e0 - s0) + add.length > i.maxLength) { i.classList.add('bad'); return; }
      i.value = i.value.slice(0, s0) + add + i.value.slice(e0); i.focus(); i.setSelectionRange(s0 + add.length, s0 + add.length); i.dispatchEvent(new Event('input', { bubbles: true }));
    }));
    fonts.forEach((r) => r.addEventListener('change', () => { if (v) v.setFont(r.dataset.font); if (view !== 'inside') look('inside'); }));
    $$('[data-v]', stage).forEach((b) => b.addEventListener('click', () => look(b.dataset.v)));
    $$('.ewho [data-i]', stage).forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.i))));
    cv.addEventListener('pointerdown', () => stage.classList.add('moved'), { passive: true });
    const fs = (on) => { stage.classList.toggle('full', on); document.documentElement.classList.toggle('e3d-open', on); full.setAttribute('aria-pressed', on); full.setAttribute('aria-label', on ? 'Close full screen' : 'Full screen'); };
    full.addEventListener('click', () => fs(!stage.classList.contains('full')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stage.classList.contains('full')) fs(false); });
    return {
      check() {
        if (!tog.checked) return true;
        if (lines.some((i) => i.value.trim())) return true;
        err.hidden = false; lines.forEach((i) => i.classList.add('bad')); lines[0].focus({ preventScroll: true }); lines[0].scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return false;
      },
      props() {
        const o = {}; if (!tog.checked) return o;
        lines.forEach((i) => { const t = i.value.trim(); if (t) o[i.name.slice(11, -1)] = t; });
        const r = $('[data-font]:checked', box); if (r) o['Engraving font'] = r.value;
        return o;
      }
    };
  }

  /* ---------- same hand, other width ---------- */
  function pickHand(r, n) {
    const h = $('.hand', r); if (!h) return;
    $$('.ph img', h).forEach((i) => i.classList.toggle('on', i.dataset.w === String(n)));
    $$('.seg button', h).forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === String(n)));
  }

  /* ---------- basket ---------- */
  const short = (t) => (window.FR_NAMES && FR_NAMES[t]) || t.split(/ (?:men’s|men's|matching) /)[0] + (/ matching /.test(t) ? ' pair' : '');
  function paint(box, c) {
    const lines = $('.lines', box), foot = $('.cf', box); lines.replaceChildren();
    if (!c.items.length) { const e = el('div', 'empty'); e.append(el('p', '', 'Your basket is empty.')); const a = el('a', 'btn', 'See all rings'); a.href = root() + 'collections/all'; e.append(a); lines.append(e); foot.hidden = true; return; }
    c.items.forEach((it, i) => {
      const r = el('div', 'ln'), g = el('div', 'g'), t = el('div', 't'), im = el('img'); im.src = it.image; im.alt = ''; im.width = 84; im.height = 84;
      t.append(el('b', '', short(it.product_title)), el('span', '', money(it.final_line_price))); g.append(t);
      if (it.variant_title) g.append(el('small', '', it.variant_title.replace(' / ', ', size ').replace(/size .*(sizer|sizing kit).*/i, 'sizing kit first, then the ring')));
      Object.entries(it.properties || {}).forEach(([k, v]) => g.append(el('small', '', k + ': ' + v)));
      const q = el('div', 'qty'), w = el('div', 'q'), m = el('button', '', '−'), p = el('button', '', '+'), x = el('button', 'link', 'Remove');
      m.type = p.type = x.type = 'button'; m.setAttribute('aria-label', 'One less ' + short(it.product_title)); p.setAttribute('aria-label', 'One more ' + short(it.product_title));
      const set = (n) => change(it.key || i + 1, n); m.onclick = () => set(it.quantity - 1); p.onclick = () => set(it.quantity + 1); x.onclick = () => set(0);
      w.append(m, el('span', '', it.quantity), p); q.append(w, x); g.append(q); r.append(im, g); lines.append(r);
    });
    foot.hidden = false; $('[data-total]', foot).textContent = money(c.total_price);
  }
  async function change(key, quantity) {
    const by = typeof key === 'number' ? { line: key } : { id: key };
    const r = await fetch(root() + 'cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...by, quantity }) });
    await basket(); if (!r.ok) { const d = (await r.json().catch(() => ({}))).description; if (d) alertLine(d); }
  }
  function alertLine(text) { $$('[data-basket] .lines').forEach((l) => { const p = el('p', 'err', text); p.setAttribute('role', 'alert'); l.prepend(p); }); }
  async function basket(open) {
    const c = await (await fetch(root() + 'cart.js', { headers: { Accept: 'application/json' } })).json();
    $$('[data-count]').forEach((e) => { e.textContent = c.item_count || ''; });
    $$('[data-basket]').forEach((b) => paint(b, c));
    if (open) { const d = $('#basket'); if (!d.open) d.showModal(); }
  }

  /* ---------- size finder: millimetres across a ring that fits ---------- */
  function finder(d) {
    const UK = JSON.parse($('[data-uk]', d).textContent), mm = $('#fz-mm', d), big = $('.dia b', d), dia = $('.dia', d), res = $('.res', d), use = $('[data-use]', d), [less, more] = $$('.rng button', d);
    const pick = (v) => { const o = sizeTarget && [...sizeTarget.options].find((x) => (v ? x.value === v : isKit(x.value)) && !x.disabled); if (o) { sizeTarget.value = o.value; sizeTarget.dispatchEvent(new Event('change', { bubbles: true })); } return !!o; };
    const draw = () => {
      const [uk, w] = UK[mm.value]; big.textContent = w.toFixed(1) + ' mm'; dia.style.setProperty('--z', (0.8 + mm.value * 0.0135).toFixed(3));
      res.innerHTML = ''; res.append('Size: ', el('strong', '', uk)); use.textContent = sizeTarget ? 'Use size ' + uk : 'Got it, size ' + uk;
    };
    mm.addEventListener('input', draw); less.onclick = () => { mm.stepDown(); draw(); }; more.onclick = () => { mm.stepUp(); draw(); };
    use.onclick = () => { const uk = UK[mm.value][0]; if (sizeTarget && !pick(uk)) { res.textContent = 'This ring doesn’t come in ' + uk + '. Try another width or ring.'; return; } d.close(); };
    $('[data-sizer]', d).onclick = () => { if (sizeTarget) { pick(''); d.close(); } else location.href = root() + 'collections/rings'; };
    d.openFor = (t) => { sizeTarget = t || $('select#size') || $('select#his'); draw(); d.showModal(); d.scrollTop = 0; };
  }

  /* ---------- start ---------- */
  function page(r) {
    $$('.chips', r).forEach((c) => { const on = $('[aria-current]', c); if (on) c.scrollLeft = on.offsetLeft - c.clientWidth / 2 + on.offsetWidth / 2; });
    dates(r); $$('.swap', r).forEach(swapper); $$('[data-roll]', r).forEach(roll); $$('.gal', r).forEach(gallery); $$('form[data-buy]', r).forEach(buy);
    $$('.seg button', r).forEach((b) => b.addEventListener('click', () => pickHand(b.closest('[data-page]') || r, b.dataset.w)));
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); const id = o.dataset.open; $$('dialog[open]').forEach((d) => d.close()); if (id === 'finder') { const f = o.closest('form'), s = o.dataset.for && f ? f.querySelector(o.dataset.for) : null; $('#finder').openFor(s); } else if (id === 'basket') basket(true); else $('#' + id).showModal(); }
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
    if (e.target.tagName === 'DIALOG') { const q = e.target.getBoundingClientRect(); if (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) e.target.close(); }
  });
  /* in Australia every link keeps its /en-au, also the ones typed inside a policy */
  const stay = () => { const r = root(); if (r === '/') return; $$('a[href^="/"]').forEach((a) => { const h = a.getAttribute('href'); if (!h.startsWith(r) && h + '/' !== r && !/^\/(cdn|\/)/.test(h)) a.setAttribute('href', r + h.slice(1)); }); };
  const start = () => { stay(); $$('#finder').forEach(finder); page(document); basket(); };
  window.Frangino = { page, basket, start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  document.addEventListener('shopify:section:load', (e) => page(e.target));
})();

// filter buttons above the reviews
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  const box = b.closest('.rv'), list = box.querySelector('.rvs');
  box.querySelectorAll('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  [...list.children].forEach((li) => { li.hidden = !!b.value && !li.dataset.k.split(' ').includes(b.value); });
  list.scrollTo(0, 0);
});

// arrows beside a row of photos or reviews
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-slide]'); if (!b) return;
  const list = b.closest('section').querySelector('.rvs, .ohs'), one = [...list.children].find((x) => !x.hidden);
  list.scrollBy({ left: Number(b.dataset.slide) * one.offsetWidth * 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
