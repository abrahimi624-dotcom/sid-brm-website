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

  /* ---- 3D header camera (phones): the same ray-marched camera model as the 3D props, drawn live.
     It turns to look around, now and then spins all the way round, follows your finger, and snaps
     with a real flash on its flash window. Tap = take a picture (plus a quick white flash on the page).
     No WebGL -> the 3D camera picture floats instead. ---- */
  const cam = $('#snapcam');
  if (cam) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = $('canvas', cam), glow = $('.snapcam__glow', cam);
    const gl = cv.getContext('webgl2', { premultipliedAlpha: false, alpha: true, antialias: false });
    let snapAt = -1e9, kick = 0;
    const pageFlash = () => { if (still) return; const f = document.createElement('div'); f.className = 'snapflash'; document.body.append(f); setTimeout(() => f.remove(), 420); };
    const snap = () => {
      snapAt = performance.now(); kick = 1;
      cam.classList.remove('is-snap'); void cam.offsetWidth; cam.classList.add('is-snap');
      setTimeout(() => cam.classList.remove('is-snap'), 450);
    };
    cam.addEventListener('click', () => { snap(); pageFlash(); });

    if (!gl) { cam.classList.add('no-gl'); }
    else {
      const FS = `#version 300 es
precision highp float;
uniform mat3 uInv; uniform float uRes, uFlash, uShut;
out vec4 o;
const vec3 cBody=vec3(.102,.102,.118), cDark=vec3(.043,.043,.047), cGlass=vec3(.165,.078,.376),
           cAccent=vec3(.831,1.,.227), cMetal=vec3(.788,.8,.824), cRec=vec3(.545,.239,1.);
float sdRB(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdCyl(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.xy),p.z))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float rCyl(vec3 p, float r, float h, float e){ return sdCyl(p, r-e, h-e)-e; }
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 p){
  vec2 d=vec2(sdRB(p, vec3(.92,.56,.34), .16), 1.);
  d=U(d, vec2(sdRB(p-vec3(-.05,.6,0.), vec3(.34,.17,.27), .09), 1.));
  d=U(d, vec2(sdRB(p-vec3(.68,-.02,.1), vec3(.23,.52,.3), .15), 2.));
  vec3 q=p-vec3(-.08,-.05,.36);
  d=U(d, vec2(rCyl(q-vec3(0,0,.2), .46,.22,.05), 2.));
  d=U(d, vec2(rCyl(q-vec3(0,0,.34), .49,.04,.02), 4.));
  d=U(d, vec2(rCyl(q-vec3(0,0,.44), .36,.04,.03), 3.));
  d=U(d, vec2(rCyl((p-vec3(.58,.62,.08)).xzy, .11,.05,.02), 4.));
  d=U(d, vec2(sdRB(p-vec3(-.62,.4,.33), vec3(.13,.07,.03), .03), 5.));
  return d;
}
vec3 nrm(vec3 p){ const vec2 k=vec2(1,-1); float e=.002;
  return normalize(k.xyy*map(p+k.xyy*e).x + k.yyx*map(p+k.yyx*e).x + k.yxy*map(p+k.yxy*e).x + k.xxx*map(p+k.xxx*e).x); }
vec3 env(vec3 r){ float y=r.y*.5+.5; vec3 c=mix(vec3(.16,.14,.2), vec3(.95), smoothstep(.2,1.,y));
  return mix(c, cRec, smoothstep(.85,1.,1.-abs(r.x-.3))*.35); }
void main(){
  vec2 uv=(gl_FragCoord.xy/uRes)*2.-1.;
  vec3 ro=uInv*vec3(0.,0.,4.4), rd=uInv*normalize(vec3(uv*.34,-1.));
  float b=dot(ro,rd), c=dot(ro,ro)-1.45*1.45, h=b*b-c;
  if(h<0.){ o=vec4(0.); return; }
  float t=-b-sqrt(h), tEnd=-b+sqrt(h), md=1e9, mt=t; vec2 res=vec2(1e9,0.);
  for(int i=0;i<90;i++){ vec3 p=ro+rd*t; res=map(p); if(res.x<md){ md=res.x; mt=t; }
    if(res.x<.0008*t) break; t+=res.x; if(t>tEnd) break; }
  float pix=2.*.34/uRes*mt; bool hit=res.x<.0008*t;
  float cov=hit ? 1. : 1.-clamp(md/pix,0.,1.);
  if(cov<=0.){ o=vec4(0.); return; }
  if(!hit){ t=mt; res=map(ro+rd*t); }
  vec3 p=ro+rd*t, n=nrm(p), v=-rd; float id=res.y;
  vec3 alb; float rough=.5, metal=0.;
  if(id<1.5){ alb=cBody; rough=.45; } else if(id<2.5){ alb=cDark; rough=.3; }
  else if(id<3.5){ alb=cGlass*(1.-.85*uShut); rough=.05; } else if(id<4.5){ alb=cAccent; rough=.35; }
  else { alb=cMetal; rough=.25; metal=1.; }
  vec3 L1=normalize(uInv*vec3(-.55,.75,.6)), L2=normalize(uInv*vec3(.7,.1,.45)), L3=normalize(uInv*vec3(.1,.6,-.8));
  float ao=0.; for(int k=1;k<=3;k++){ float hh=.05*float(k); ao+=(hh-map(p+n*hh).x)/hh; } ao=clamp(1.-ao*.25,.35,1.);
  float d1=max(dot(n,L1),0.), d2=max(dot(n,L2),0.), d3=max(dot(n,L3),0.);
  float sp=mix(90.,8.,rough), s1=pow(max(dot(n,normalize(L1+v)),0.),sp)*(1.-rough)*1.6;
  float fr=pow(1.-max(dot(n,v),0.),4.); vec3 refl=env(reflect(-v,n));
  vec3 col=mix(alb*(.34+.85*d1+.25*d2), alb*refl*1.1+.08, metal)*ao;
  col+=vec3(1.)*s1 + refl*fr*(.25+.5*(1.-rough)) + cRec*d3*.55*fr;
  if(id>2.5&&id<3.5) col+=refl*.4*(1.-fr)*cRec*(1.-uShut);
  if(id>4.5) col+=vec3(1.,1.,.96)*uFlash*3.;                       // the flash window fires
  col+=vec3(.9,.95,1.)*uFlash*.22*max(dot(n,normalize(uInv*vec3(0,0,1))),0.);   // the burst lights the camera itself
  col=col/(1.+col*.15);
  o=vec4(pow(col,vec3(1./1.08)), cov);
}`;
      const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
      const P = gl.createProgram();
      gl.attachShader(P, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }'));
      gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P);
      if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { cam.classList.add('no-gl'); }
      else {
        gl.useProgram(P);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const uInv = gl.getUniformLocation(P, 'uInv'), uRes = gl.getUniformLocation(P, 'uRes'),
              uFlash = gl.getUniformLocation(P, 'uFlash'), uShut = gl.getUniformLocation(P, 'uShut');
        const rotM = (yaw, pitch, roll) => {
          const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
          const Ry = [[cy,0,sy],[0,1,0],[-sy,0,cy]], Rx = [[1,0,0],[0,cx,-sx],[0,sx,cx]], Rz = [[cz,-sz,0],[sz,cz,0],[0,0,1]];
          const mm = (A, B) => A.map(r => B[0].map((_, j) => r[0]*B[0][j] + r[1]*B[1][j] + r[2]*B[2][j]));
          return mm(mm(Ry, Rx), Rz);
        };
        // pose: yaw 0 = lens looking straight at you
        const pose = { yaw: -.55, pitch: .3, roll: .05 }, aim = { yaw: -.55, pitch: .3 };
        let lastMove = -1e9, nextWander = 0, spinFrom = null, spinT = 0;
        const follow = e => {
          lastMove = performance.now();
          const r = cam.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          aim.yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(dx, 260) * 1.1));
          aim.pitch = Math.max(-.2, Math.min(.75, Math.atan2(dy, 320) * .9));
        };
        addEventListener('pointermove', follow, { passive: true });
        addEventListener('pointerdown', follow, { passive: true });

        const SIZE = () => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cam.clientWidth * d); if (cv.width !== w) { cv.width = cv.height = w; } return w; };
        const flashPoint = (M, W) => {   // where the flash window is on screen, so the glow sits on it
          const p = [-.62, .4, .38], v = [0, 1, 2].map(i => M[i][0]*p[0] + M[i][1]*p[1] + M[i][2]*p[2]);
          const k = 1 / ((4.4 - v[2]) * .34);
          return { x: (v[0] * k + 1) / 2 * cam.clientWidth, y: (1 - (v[1] * k + 1) / 2) * cam.clientWidth, front: v[2] > -.1 };
        };
        let last = performance.now(), nextAuto = last + 2500;
        const frame = now => {
          requestAnimationFrame(frame);
          if (document.hidden || !cam.offsetParent) { last = now; return; }
          const dt = Math.min(.05, (now - last) / 1000); last = now;
          if (!still) {
            // nobody touching? look around the room, and every so often spin all the way round
            if (now - lastMove > 2500 && now > nextWander) {
              nextWander = now + 1800 + Math.random() * 2200;
              if (!spinFrom && Math.random() < .18) { spinFrom = pose.yaw; spinT = 0; }
              aim.yaw = (Math.random() * 2 - 1) * .95; aim.pitch = -.05 + Math.random() * .55;
            }
            if (now > nextAuto) { snap(); nextAuto = now + 5000 + Math.random() * 4000; }
          }
          if (spinFrom !== null) {               // a full 360° turn, eased
            spinT += dt / 1.5; const e = spinT < 1 ? (1 - Math.cos(Math.PI * spinT)) / 2 : 1;
            pose.yaw = spinFrom + e * Math.PI * 2;
            if (spinT >= 1) { pose.yaw -= Math.PI * 2; spinFrom = null; }
          } else {
            const k = 1 - Math.exp(-dt * (now - lastMove < 2500 ? 7 : 2.6));
            pose.yaw += (aim.yaw - pose.yaw) * k;
          }
          pose.pitch += (aim.pitch - pose.pitch) * (1 - Math.exp(-dt * 4));
          kick *= Math.exp(-dt * 7);
          const s = (now - snapAt) / 1000;
          const flash = s >= .08 && s < .5 ? Math.exp(-(s - .08) * 9) : 0;   // shutter first, then the flash
          const shut = s >= 0 && s < .22 ? Math.sin(s / .22 * Math.PI) : 0;
          const bob = still ? 0 : Math.sin(now / 900) * .05;
          const M = rotM(pose.yaw, pose.pitch + kick * .12, pose.roll + bob - kick * .22);
          const W = SIZE();
          gl.viewport(0, 0, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniformMatrix3fv(uInv, false, new Float32Array(M.flat()));
          gl.uniform1f(uRes, W); gl.uniform1f(uFlash, flash); gl.uniform1f(uShut, shut);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          // glow sprite on the flash window (only when the flash faces us)
          const fp = flashPoint(M, W);
          glow.style.opacity = fp.front ? Math.min(1, flash * 1.4).toFixed(3) : 0;
          glow.style.transform = `translate(${fp.x.toFixed(1)}px, ${fp.y.toFixed(1)}px) scale(${(1 + (1 - flash) * 3.5).toFixed(2)})`;
        };
        requestAnimationFrame(frame);
      }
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
