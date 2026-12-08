/* sid.brm website: gallery, filters, lightbox, menu, scroll reveal, booking DM composer. */
(() => {
  const WORK = [
    { file: 'assets/work/04-flashlight.jpg', title: 'Flashlight', cat: 'portraits' },
    { file: 'assets/work/08-celebration.jpg', title: 'Celebration', cat: 'graduation' },
    { file: 'assets/work/06-in-the-field.jpg', title: 'In the Field', cat: 'outdoor' },
    { file: 'assets/work/05-sunset.jpg', title: 'Sunset', cat: 'portraits' },
    { file: 'assets/work/12-dragon.jpg', title: 'Dragon', cat: 'graduation' },
    { file: 'assets/work/11-the-sea.jpg', title: 'The Sea', cat: 'outdoor' },
    { file: 'assets/work/15-big-shoot.jpg', title: 'Big Shoot', cat: 'portraits' },
    { file: 'assets/work/10-the-last-dance.jpg', title: 'The Last Dance', cat: 'graduation' },
    { file: 'assets/work/14-on-the-edge.jpg', title: 'On the Edge', cat: 'outdoor' },
    { file: 'assets/work/09-gang.jpg', title: 'Gang', cat: 'graduation' },
    { file: 'assets/work/13-graduation.jpg', title: 'Graduation', cat: 'graduation' },
    { file: 'assets/work/07-me.jpg', title: 'Self', cat: 'portraits' },
  ];
  const LABEL = { portraits: 'Portrait', graduation: 'Graduation', outdoor: 'Outdoor' };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- gallery ---- */
  const grid = $('#grid');
  grid.innerHTML = WORK.map((w, i) => `
    <figure class="tile reveal" data-cat="${w.cat}" data-i="${i}" tabindex="0" role="button" aria-label="Open ${w.title}">
      <img src="${w.file}" alt="${w.title}: ${LABEL[w.cat].toLowerCase()} photography by sid.brm" loading="lazy" decoding="async">
      <figcaption><b>${w.title}</b><span>${LABEL[w.cat]}</span></figcaption>
    </figure>`).join('');

  $$('.chip').forEach(chip => chip.addEventListener('click', () => {
    $$('.chip').forEach(c => { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-selected', c === chip); });
    const f = chip.dataset.filter;
    $$('.tile', grid).forEach(t => t.classList.toggle('is-hidden', f !== 'all' && t.dataset.cat !== f));
  }));

  /* ---- lightbox ---- */
  const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  let cur = 0, lastFocus = null;
  const visible = () => $$('.tile', grid).filter(t => !t.classList.contains('is-hidden')).map(t => +t.dataset.i);
  const show = i => { cur = i; const w = WORK[i]; lbImg.src = w.file; lbImg.alt = w.title; lbCap.textContent = `${w.title} · ${LABEL[w.cat]}`; };
  const open = i => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb__close').focus(); };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); };
  const step = d => { const v = visible(); const k = v.indexOf(cur); show(v[(k + d + v.length) % v.length]); };
  grid.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) open(+t.dataset.i); });
  grid.addEventListener('keydown', e => { const t = e.target.closest('.tile'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(+t.dataset.i); } });
  $('.lb__close').addEventListener('click', close);
  $('.lb__prev').addEventListener('click', () => step(-1));
  $('.lb__next').addEventListener('click', () => step(1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  let sx = null;
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null; });

  /* (phones use the bottom tab bar; there is no ☰ menu) */

  /* ---- little header camera: its lens follows you, it snaps now and then, tap = take a picture ---- */
  const cam = $('#snapcam');
  if (cam) {
    const eye = $('.snapcam__eye', cam);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastMove = 0;
    const lookAt = (x, y) => {
      const r = cam.getBoundingClientRect(), cx = r.left + r.width * .46, cy = r.top + r.height * .55;
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, m = Math.min(3.6, d / 30);
      eye.style.transform = `translate(${(dx / d * m).toFixed(2)}px, ${(dy / d * m).toFixed(2)}px)`;
    };
    const follow = e => { lastMove = Date.now(); lookAt(e.clientX, e.clientY); };
    addEventListener('pointermove', follow, { passive: true });
    addEventListener('pointerdown', follow, { passive: true });
    const snap = () => { cam.classList.remove('is-snap'); void cam.offsetWidth; cam.classList.add('is-snap'); };
    cam.addEventListener('animationend', e => { if (e.animationName === 'camPhoto') cam.classList.remove('is-snap'); });
    cam.addEventListener('click', () => {
      snap();
      if (!still) { const f = document.createElement('div'); f.className = 'snapflash'; document.body.append(f); setTimeout(() => f.remove(), 420); }
    });
    if (!still) {
      // nobody moving? the lens wanders around the page on its own
      setInterval(() => {
        if (document.hidden || Date.now() - lastMove < 2500) return;
        lookAt(Math.random() * innerWidth, innerHeight * (.2 + Math.random() * .8));
      }, 1800);
      // every few seconds it takes a picture by itself (camera flash only, never the whole page)
      const auto = () => setTimeout(() => { if (!document.hidden && cam.offsetParent) snap(); auto(); }, 5000 + Math.random() * 4000);
      auto();
    }
  }

  /* ---- pages: each part of the site is its own page. Every #link teleports to its page
     (Home, Work, Services, About, Book, FAQ, Links). The back button works, and a shared
     link like .../#links opens straight on that page. ---- */
  const SHOT = location.search.includes('shot');          // screenshot mode keeps the long page
  const main = $('main'), pageParts = $$('[data-page]');
  const NAMES = { work: 'Work', services: 'Services', about: 'About', book: 'Book a shoot', links: 'Links' };
  const baseTitle = document.title;
  const pageOf = id => {
    if (!id || id === 'top' || id === 'home') return 'home';
    const el = document.getElementById(id), p = el && el.closest('[data-page]');
    return p ? p.dataset.page : null;
  };
  let page = null;
  function go(id) {
    const next = pageOf(id) || 'home';
    if (next !== page) {
      page = next;
      pageParts.forEach(el => { el.hidden = el.dataset.page !== page; });
      document.body.dataset.page = page;
      document.title = NAMES[page] ? `${NAMES[page]} · sid.brm` : baseTitle;
      $$('.nav__links a, .tabbar a').forEach(a => {
        if (pageOf(a.getAttribute('href').slice(1)) === page) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      main.classList.remove('is-entering'); void main.offsetWidth; main.classList.add('is-entering');
    }
    const el = id && document.getElementById(id);
    // first section of a page -> top of the page; a section further down (e.g. #process) -> that section
    if (el && el.closest('[data-page]') && el !== $(`[data-page="${page}"]`)) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    else scrollTo({ top: 0, behavior: 'instant' });
    // whatever is on screen after the jump shows at once (the page itself slides in);
    // things further down still fade in as you scroll
    $$(`[data-page="${page}"] .reveal:not(.is-in)`).forEach(r => {
      if (r.getBoundingClientRect().top < innerHeight) {
        r.style.transition = 'none'; r.classList.add('is-in'); void r.offsetWidth; r.style.transition = '';
      }
    });
  }
  if (!SHOT) {
    document.documentElement.classList.add('is-paged');
    addEventListener('hashchange', () => go(location.hash.slice(1)));
    // tapping the tab you're already on brings you back to its top
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); go(location.hash.slice(1)); }
    });
    go(location.hash.slice(1));
  }

  /* ---- ?shot = full-page screenshot mode: show everything, load every image ---- */
  if (SHOT) {
    $$('img[loading="lazy"]').forEach(i => i.loading = 'eager');
    $$('.reveal').forEach(el => el.classList.add('is-in'));
    window.ready = Promise.all($$('img').map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  }

  /* ---- reveal on scroll ---- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 110}ms`; io ? io.observe(el) : el.classList.add('is-in'); });

  /* ---- booking: compose a DM, copy it, open Instagram ---- */
  const form = $('#bookForm'), note = $('#formNote');
  const thanks = $('#thanks'), tMsg = $('#thanksMsg'), tCopied = $('#thanksCopied'), word = $('#thanksWord');
  // split THANK YOU into letters so each one can slam in on its own beat
  word.innerHTML = [...word.textContent].map((c, k) => c === ' ' ? '<span class="ch" style="--k:' + k + '">&nbsp;</span>'
    : `<span class="ch" style="--k:${k}">${c}</span>`).join('');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* confetti: lime, violet, jet and chalk squares burst from the badge */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = 0;
  function burst() {
    const r = devicePixelRatio || 1;
    cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0);
    const logo = $('.thanks__logo').getBoundingClientRect();
    const ox = logo.left + logo.width / 2, oy = logo.top + logo.height / 2;
    const cols = ['#8B3DFF', '#0B0B0C', '#F4F4F1', '#8B3DFF', '#D4FF3A'];
    parts = Array.from({ length: 140 }, (_, i) => {
      const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 11;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, s: 6 + Math.random() * 9,
        r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], round: i % 3 === 0 };
    });
    parts.forEach(p => { p.x0 = p.x; p.y0 = p.y; p.vx0 = p.vx; p.vy0 = p.vy; p.r0 = p.r; });
    const t0 = performance.now();
    cancelAnimationFrame(raf);
    const tick = now => { const life = (now - t0) / 1000; drawConfetti(life); if (life < 2.7) raf = requestAnimationFrame(tick); };
    if (!window.__manual) raf = requestAnimationFrame(tick);
  }
  /* confetti at any moment (seconds after the burst): pure function of time, so it can also be recorded */
  function drawConfetti(life) {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    if (life <= 0 || life >= 2.7) return;
    const n = life * 60, k = .985, g = .35;
    const geo = (1 - Math.pow(k, n)) / (1 - k);                     // sum of k^i, i<n
    for (const p of parts) {
      const x = p.x0 + p.vx0 * geo;
      const y = p.y0 + p.vy0 * geo + g * (n - geo) / (1 - k);
      cx.save(); cx.globalAlpha = Math.max(0, 1 - life / 2.6); cx.translate(x, y); cx.rotate(p.r0 + p.vr * n); cx.fillStyle = p.c;
      if (p.round) { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .62);
      cx.restore();
    }
  }
  /* recording hook (?shot): freeze every CSS animation of the overlay at time t (seconds after Send) */
  if (location.search.includes('shot')) {
    window.__manual = true;
    window.__thanksAt = t => {
      for (const a of thanks.getAnimations({ subtree: true })) { a.pause(); a.currentTime = t * 1000; }
      drawConfetti(t - .56);
    };
  }

  let lastFocusThanks = null, burstTimer = 0;
  function openThanks(text, copied) {
    lastFocusThanks = document.activeElement;
    tMsg.textContent = text;
    tCopied.textContent = copied ? 'Copied: just paste it in the chat.' : '';
    thanks.hidden = false; thanks.classList.remove('is-on', 'is-closing');
    void thanks.offsetWidth;                       // restart the CSS animations every time
    thanks.classList.add('is-on');
    document.body.style.overflow = 'hidden';
    clearTimeout(burstTimer);
    if (!reduce) { if (window.__manual) burst(); else burstTimer = setTimeout(burst, 560); }
    setTimeout(() => $('#thanksDm').focus({ preventScroll: true }), reduce ? 0 : 1500);
  }
  function closeThanks() {
    thanks.classList.add('is-closing');
    setTimeout(() => { thanks.hidden = true; thanks.classList.remove('is-on', 'is-closing'); document.body.style.overflow = ''; lastFocusThanks && lastFocusThanks.focus(); }, reduce ? 0 : 340);
  }
  $('#thanksClose').addEventListener('click', closeThanks);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !thanks.hidden) closeThanks(); });
  $('#thanksCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(tMsg.textContent); tCopied.textContent = 'Copied: just paste it in the chat.'; }
    catch { const s = getSelection(), rg = document.createRange(); rg.selectNodeContents(tMsg); s.removeAllRanges(); s.addRange(rg); tCopied.textContent = 'Selected: press copy, then paste it in the chat.'; }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const nameEl = form.elements.name;
    if (!d.name.trim()) { nameEl.classList.add('is-invalid'); nameEl.focus(); note.textContent = 'Add your name first.'; return; }
    nameEl.classList.remove('is-invalid');
    const lines = [
      `Hi Sid! I'm ${d.name.trim()} and I'd like to book a shoot.`,
      `Type: ${d.type}`,
      d.date ? `Date: ${d.date}` : '',
      d.place.trim() ? `Where: ${d.place.trim()}` : '',
      d.idea.trim() ? `Idea: ${d.idea.trim()}` : '',
    ].filter(Boolean).join('\n');
    note.textContent = '';
    let copied = false;
    const copying = navigator.clipboard ? navigator.clipboard.writeText(lines).then(() => { copied = true; }, () => {}) : Promise.resolve();
    openThanks(lines, false);
    await copying;
    if (copied) tCopied.textContent = 'Copied: just paste it in the chat.';
  });

  /* ---- background music: never autoplays; fades in/out; pauses with the tab; remembers the choice ---- */
  const bgm = $('#bgm'), sBtn = $('#sound');
  const VOL = 0.5;
  let fadeRaf = 0, fadeTimer = 0, wantOn = false, pausedByTab = false;
  const store = { get: () => { try { return localStorage.getItem('sb-sound'); } catch { return null; } },
                  set: v => { try { localStorage.setItem('sb-sound', v); } catch {} } };
  function fadeTo(target, secs, done) {
    cancelAnimationFrame(fadeRaf); clearTimeout(fadeTimer);
    const from = bgm.volume, t0 = performance.now();
    let finished = false;
    const finish = () => { if (finished) return; finished = true; cancelAnimationFrame(fadeRaf); bgm.volume = target; done && done(); };
    const step = now => {
      const k = Math.min(1, (now - t0) / (secs * 1000));
      bgm.volume = from + (target - from) * k * k * (3 - 2 * k);
      if (k < 1) fadeRaf = requestAnimationFrame(step); else finish();
    };
    fadeRaf = requestAnimationFrame(step);
    fadeTimer = setTimeout(finish, secs * 1000 + 80);   // animation frames slow down in background tabs: always land
  }
  function setUi(on) {
    sBtn.setAttribute('aria-pressed', on);
    sBtn.setAttribute('aria-label', on ? 'Turn music off' : 'Turn music on');
  }
  async function musicOn() {
    wantOn = true; setUi(true);
    if (bgm.paused) bgm.volume = 0;
    try { await bgm.play(); fadeTo(VOL, 3); } catch { wantOn = false; setUi(false); }
  }
  function musicOff() { wantOn = false; setUi(false); fadeTo(0, 0.8, () => { if (!wantOn) bgm.pause(); }); }
  const turnOn = () => { musicOn(); store.set('on'); };
  const turnOff = () => { musicOff(); store.set('off'); };
  sBtn.addEventListener('click', () => (wantOn ? turnOff() : turnOn()));   // one icon: tap on, tap off
  // M toggles the music from anywhere, except while typing in the form
  document.addEventListener('keydown', e => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
    wantOn ? turnOff() : turnOn();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && wantOn) { pausedByTab = true; bgm.pause(); }
    else if (!document.hidden && pausedByTab) { pausedByTab = false; bgm.volume = 0; bgm.play().then(() => fadeTo(VOL, 1.5), () => {}); }
  });
  // a returning visitor who chose music last time: start on their first tap/key (browsers need a gesture)
  if (store.get() === 'on') {
    const resume = e => {
      removeEventListener('pointerdown', resume, true); removeEventListener('keydown', resume, true);
      if (e.target.closest && e.target.closest('#sound')) return;   // their tap on the icon decides by itself
      if (e.type === 'keydown' && (e.key === 'm' || e.key === 'M')) return;
      if (!wantOn) musicOn();
    };
    addEventListener('pointerdown', resume, true);
    addEventListener('keydown', resume, true);
  }

  $('#year').textContent = new Date().getFullYear();
})();
