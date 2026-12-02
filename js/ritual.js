/* Ritual: the daily cube-opening + brew experience. Global `Ritual`.
   Ritual.open({ day, fromRect, typeHint, note, color, onRate(info), onClose() })
   Ritual.isOpen()
   Owner: ritual worker. Uses Motion (springs, tilt, sfx) and Art (characters, icons, cup). */
'use strict';
(function () {
  const M = window.Motion;
  const RM = !!(M && M.reduced);
  const LIQUOR = { Rooibos: '#b5532f', Herbal: '#c9a640', Fruit: '#c92a5c', Other: '#8a5a3a' };
  const WATER = '#dfe8e2';
  const TYPES = ['Rooibos', 'Herbal', 'Fruit', 'Other'];
  const BREWS = [{ key: '3', min: 3 }, { key: '4', min: 4 }, { key: '4+', min: 5 }];
  const LINES = [
    'Cats sleep up to 16 hours a day. Miso is aiming for 17.',
    'Rooibos means “red bush” in Afrikaans.',
    'Mochi is guarding the tea bag. Very seriously.',
    'Caffeine-free: this cup is welcome at any hour.',
    'Miso says: warm paws, slow breaths.',
    'Rooibos only grows in one corner of South Africa.',
    'A watched pot never boils. A watched cup steeps fine.',
    'Fruit teas love a longer steep. They get jammier.',
    'Steam is just the tea saying hello.',
    'Holding a warm cup is basically a hug for your hands.',
    'Herbal teas are called tisanes by very fancy people.',
  ];

  /* ---------------- tiny helpers ---------------- */
  const $ = (root, sel) => root.querySelector(sel);
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sfx = (n) => { try { M.sfx.play(n); } catch (_) {} };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------------- Art adapter (falls back to simple shapes) ---------------- */
  const OL = 'stroke="#3a2a20" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  function art(kind, a, b) {
    const A = window.Art;
    try {
      if (A && typeof A[kind] === 'function') { const s = A[kind](a, b); if (s) return s; }
    } catch (e) { console.warn('[ritual] Art.' + kind + ' failed', e); }
    return fallbackArt(kind, a, b);
  }
  function fallbackArt(kind, a, b) {
    const size = ((kind === 'cup' ? a : b) || {}).size || 100;
    if (kind === 'cat') return `<svg class="art art-cat art-pose-${a}" viewBox="0 0 100 100" width="${size}" height="${size}"><g class="art-body"><ellipse cx="50" cy="78" rx="30" ry="20" fill="#fff4e2" ${OL}/><path d="M22 40 L28 14 L44 30 M78 40 L72 14 L56 30" fill="#e8964a" ${OL}/><circle cx="50" cy="46" r="30" fill="#fff4e2" ${OL}/><g class="art-eyes"><ellipse cx="40" cy="46" rx="4" ry="5" fill="#2b1d16"/><ellipse cx="60" cy="46" rx="4" ry="5" fill="#2b1d16"/></g></g></svg>`;
    if (kind === 'miso') return `<svg class="art art-miso art-pose-${a}" viewBox="0 0 100 100" width="${size}" height="${size}"><g class="art-body">${a === 'bath' ? '<path d="M8 60 h84 q-4 34 -42 34 q-38 0 -42 -34z" fill="#fbf5ea" ' + OL + '/>' : ''}<ellipse cx="50" cy="76" rx="30" ry="20" fill="#9a9aa3" ${OL}/><path d="M22 40 L28 14 L44 30 M78 40 L72 14 L56 30" fill="#9a9aa3" ${OL}/><circle cx="50" cy="46" r="30" fill="#9a9aa3" ${OL}/><path d="M40 47 q4 3 8 0 M52 47 q4 3 8 0" fill="none" ${OL}/></g></svg>`;
    if (kind === 'icon') return ICONS[a] ? ICONS[a](size) : `<svg viewBox="0 0 24 24" width="${size}" height="${size}"><circle cx="12" cy="12" r="6" fill="#f0c66b"/></svg>`;
    if (kind === 'cup') {
      const o = a || {}, lv = clamp(o.level ?? 0.8, 0, 1), y = 88 - lv * 46;
      return `<svg class="art art-cup" viewBox="0 0 120 110" width="${size}" height="${size * 110 / 120}"><defs><clipPath id="ritfcup"><path d="M22 40 h70 l-6 44 q-2 12 -14 12 h-30 q-12 0 -14 -12z"/></clipPath></defs><ellipse cx="57" cy="100" rx="46" ry="7" fill="#f3e8d4" ${OL}/><path d="M92 50 q22 0 16 18 q-5 12 -20 10" fill="none" ${OL}/><path d="M22 40 h70 l-6 44 q-2 12 -14 12 h-30 q-12 0 -14 -12z" fill="#fbf5ea" ${OL}/><g clip-path="url(#ritfcup)"><rect class="art-liquid" x="20" y="${y}" width="76" height="60" fill="${o.liquor || '#b5532f'}"/></g><ellipse cx="57" cy="40" rx="35" ry="6" fill="none" ${OL}/></svg>`;
    }
    return '';
  }
  // My own small drawings in the Art style (things Art doesn't provide).
  const ICONS = {
    close: (s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  };
  function icon(name, size, alt) {
    const A = window.Art;
    if (A && typeof A.icon === 'function') {
      try { const s = A.icon(name, { size }); if (s && s.indexOf('<svg') > -1) return s; } catch (_) {}
      if (alt) return icon(alt, size);
    }
    return fallbackArt('icon', name, { size });
  }
  const KETTLE = `<svg viewBox="0 0 120 100" width="140" height="117"><g ${OL}>
    <path d="M34 40 C34 6 86 6 86 40" fill="none" stroke-width="9"/><path d="M34 40 C34 6 86 6 86 40" fill="none" stroke="#f0c66b" stroke-width="4"/>
    <path d="M30 64 C18 62 12 52 4 41 L11 36 C18 45 23 51 33 53 Z" fill="#e0457a"/>
    <path d="M24 88 C13 62 30 35 60 35 C90 35 107 62 96 88 Z" fill="#e0457a"/>
    <path d="M23 66 Q60 77 97 66" fill="none" stroke="#fbf5ea" stroke-width="6" stroke-linecap="butt"/>
    <path d="M25 88 h70 q5 0 5 5 v1 h-80 v-1 q0 -5 5 -5z" fill="#c92a5c"/>
    <ellipse cx="60" cy="35" rx="21" ry="6" fill="#f3e8d4"/><circle cx="60" cy="27" r="5" fill="#f0c66b"/>
    <path d="M40 50 Q46 43 55 42" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>
  </g><g fill="#d9a441"><circle cx="42" cy="71" r="1.6"/><circle cx="60" cy="73.5" r="1.6"/><circle cx="78" cy="71" r="1.6"/></g></svg><i class="rit-spout"></i>`;
  const BAG = `<svg viewBox="0 0 60 80" width="60" height="80"><g ${OL}><path d="M30 2 v18" fill="none" stroke-width="1.6"/><path d="M14 22 h32 l4 50 q0 6 -6 6 h-28 q-6 0 -6 -6z" fill="#f3e8d4"/><path d="M18 40 q12 6 24 0 M18 54 q12 6 24 0" fill="none" stroke="#c9b48e" stroke-width="2"/><path d="M14 22 h32 v6 h-32z" fill="#e0d2b4"/></g></svg>`;
  const TAGSVG = (txt) => `<div class="rit-tagpaper"><span>${txt}</span></div>`;
  const TEAPOT = `<svg viewBox="0 0 32 24" width="30" height="22"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9 h14 q2 12 -7 13 q-9 -1 -7 -13z"/><path d="M22 12 q5 -1 4 4 q-1 3 -5 3"/><path d="M8 12 l-5 -4"/><path d="M12 9 q3 -4 6 0"/><circle cx="15" cy="5" r="1.2"/></g></svg>`;

  /* ---------------- state ---------------- */
  let S = null; // current session
  let SPEED = 1; // debug: brew time multiplier
  let HOLD = ''; // debug: freeze a moment for screenshots
  try { const sp = parseFloat(new URLSearchParams(location.search).get('speed')); if (sp > 0) SPEED = sp; } catch (_) {}

  function beat(ms) {
    const s = S;
    return new Promise((resolve) => {
      if (!s) return;
      const done = () => { clearTimeout(t); s.beats.delete(done); resolve(); };
      const t = setTimeout(done, RM ? Math.min(ms, 150) : ms * s.tscale);
      s.beats.add(done);
      s.timers.add(t);
    });
  }
  function hurry() { if (!S || S.tscale < 1) return; S.tscale = 0.15; [...S.beats].forEach((f) => f()); }
  const alive = (s) => S === s && !s.leaving;

  /* ---------------- markup ---------------- */
  function build(o) {
    const day = o.day;
    const paper = o.color === 'green' ? 'green' : 'pink';
    const root = el(`
<div class="rit rit-${paper}" role="dialog" aria-modal="true" aria-label="Day ${day}">
  <div class="rit-bg"></div>
  <div class="rit-snow" aria-hidden="true"></div>
  <div class="rit-stage">
    <header class="rit-head">
      <div class="rit-eyebrow"><span class="rit-foiltext">December ${day}</span></div>
      <button class="rit-close" aria-label="Close">${icon('close', 20)}</button>
    </header>
    <div class="rit-burst" aria-hidden="true"></div>
    <div class="rit-cubewrap">
      <div class="rit-rays"><div class="rit-rays-in"></div></div>
      <div class="rit-floor"></div>
      <div class="rit-twinkles" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="rit-tw rit-tw${i}">${icon('sparkle', 18)}</i>`).join('')}</div>
      <div class="rit-cube">
        <div class="rit-face rit-f-back"></div>
        <div class="rit-face rit-f-left"></div>
        <div class="rit-face rit-f-bottom"></div>
        <div class="rit-face rit-f-mouth"><i class="rit-mk rit-mk-mouth"></i></div>
        <div class="rit-face rit-f-right"></div>
        <div class="rit-face rit-f-front">
          <i class="rit-mk rit-mk-edge"></i><i class="rit-mk rit-mk-tag"></i>
          <span class="rit-num">${day}</span><span class="rit-shine"></span>
        </div>
        <div class="rit-lid">
          <div class="rit-face rit-l-top"><span class="rit-shine"></span></div>
          <div class="rit-face rit-l-back"></div>
          <div class="rit-face rit-l-left"></div>
          <div class="rit-face rit-l-right"></div>
          <div class="rit-face rit-l-front"></div>
        </div>
      </div>
      <div class="rit-pop"><div class="rit-mochi rit-char"></div></div>
      <div class="rit-tag"><i class="rit-string"></i>${TAGSVG('Day ' + day)}</div>
    </div>
    <div class="rit-miso rit-char"></div>
    <div class="rit-hint"><span class="rit-hint-ico"></span><span>Swipe up to open</span></div>
    <div class="rit-note"${o.note ? '' : ' hidden'}>
      <div class="rit-note-card"><div class="rit-note-text">${o.note ? esc(o.note) : ''}</div><span class="rit-note-heart"></span></div>
    </div>
    <div class="rit-actions">
      <button class="rit-btn rit-primary" data-act="brew"><span class="rit-btn-ico">${icon('teabag', 24)}</span>Brew it with us</button>
      <button class="rit-btn rit-secondary" data-act="rate"><span class="rit-btn-ico">${icon('star', 22)}</span>Rate it now</button>
    </div>

    <div class="rit-brew">
      <div class="rit-ringwrap">
        <div class="rit-tint"></div>
        <svg class="rit-ring" viewBox="0 0 200 200">
          <defs>
            <linearGradient id="ritFoil" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#f0c66b"/>
              <stop offset=".6" stop-color="#b8892a"/><stop offset="1" stop-color="#f3d987"/>
              ${RM ? '' : '<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="6s" repeatCount="indefinite"/>'}
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="92" class="rit-ring-track"/>
          <circle cx="100" cy="100" r="92" class="rit-ring-dash"/>
          <circle cx="100" cy="100" r="92" class="rit-ring-prog"/>
        </svg>
        <div class="rit-ring-knob"><i></i></div>
        <div class="rit-cupbox">
          <div class="rit-kettle">${KETTLE}</div>
          <div class="rit-stream"></div>
          <div class="rit-bagclip"><div class="rit-bag">${BAG}</div></div>
          <div class="rit-cup"></div>
          <div class="rit-cuptag"><i class="rit-string"></i>${TAGSVG(day)}</div>
          <div class="rit-fx"></div>
        </div>
      </div>
      <div class="rit-time"><span class="rit-foiltext">4:00</span></div>
      <div class="rit-fact"><span></span></div>
      <div class="rit-slot rit-slot-mochi"></div>
      <div class="rit-slot rit-slot-miso"></div>
      <div class="rit-sheet">
        <div class="rit-label">Steep time</div>
        <div class="rit-chips">${BREWS.map((b) => `<button class="rit-chip" data-brew="${b.key}"><span class="rit-chip-pot">${TEAPOT}</span><b>${b.min}</b><small>min</small></button>`).join('')}</div>
        <div class="rit-label">Tea type</div>
        <div class="rit-swatches">${TYPES.map((t) => `<button class="rit-swatch" data-type="${t}" style="--c:${LIQUOR[t]}"><i>${icon(t.toLowerCase(), 20)}</i><span>${t}</span></button>`).join('')}</div>
        <button class="rit-btn rit-primary rit-start" data-act="start">Start brewing</button>
      </div>
      <div class="rit-brewbar">
        <button class="rit-btn rit-secondary rit-small" data-act="early">Done early</button>
        <button class="rit-btn rit-secondary rit-small" data-act="more">+30s</button>
      </div>
      <div class="rit-ready">
        <h2 class="rit-ready-title">${'Your tea is ready!'.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h2>
        <p class="rit-ready-sub">Take a slow first sip, then tell us everything.</p>
        <button class="rit-btn rit-primary" data-act="taste">Taste &amp; rate</button>
      </div>
    </div>
    <div class="rit-confirm" hidden>
      <div class="rit-confirm-card">
        <p>Stop brewing?</p>
        <div><button class="rit-btn rit-secondary rit-small" data-act="stop">Stop</button><button class="rit-btn rit-primary rit-small" data-act="keep">Keep brewing</button></div>
      </div>
    </div>
  </div>
</div>`);
    // snow
    const snow = $(root, '.rit-snow');
    const rnd = M.rng(day * 97 + 3);
    for (let i = 0; i < (RM ? 0 : 26); i++) {
      const f = document.createElement('i');
      const z = rnd();
      f.style.cssText = `left:${(rnd() * 100).toFixed(1)}%;--d:${(7 + rnd() * 9).toFixed(1)}s;--dl:-${(rnd() * 14).toFixed(1)}s;--sz:${(2 + z * 4).toFixed(1)}px;--dx:${(-20 + rnd() * 40).toFixed(0)}px;opacity:${(0.35 + z * 0.5).toFixed(2)}`;
      snow.appendChild(f);
    }
    $(root, '.rit-hint-ico').innerHTML = '<i class="rit-chev"></i>' + icon('paw', 22);
    $(root, '.rit-note-heart').innerHTML = icon('heart', 20, 'sparkle');
    return root;
  }

  /* ---------------- open ---------------- */
  function open(opts = {}) {
    if (S) destroy(true);
    const o = {
      day: clamp(parseInt(opts.day, 10) || 1, 1, 24),
      fromRect: opts.fromRect || null,
      typeHint: TYPES.includes(opts.typeHint) ? opts.typeHint : '',
      note: opts.note ? String(opts.note) : null,
      color: opts.color === 'green' ? 'green' : 'pink',
      onRate: typeof opts.onRate === 'function' ? opts.onRate : () => {},
      onClose: typeof opts.onClose === 'function' ? opts.onClose : () => {},
    };
    const root = build(o);
    document.body.appendChild(root);
    const s = S = {
      o, root, phase: 'intro', tscale: 1, beats: new Set(), timers: new Set(), rafs: new Set(), unsubs: [],
      brew: '4', type: o.typeHint || '', lid: 0, poseMix: 0, wobble: 0, leaving: false,
      q: (sel) => $(root, sel),
    };
    s.prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    wire(s);
    intro(s, opts._jump);
    return true;
  }

  function wire(s) {
    const { root } = s;
    root.querySelectorAll('.rit-btn, .rit-close, .rit-chip, .rit-swatch').forEach((b) => M.pressable(b, b.classList.contains('rit-close') ? 'tap' : 'tap'));
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act], .rit-close, .rit-chip, .rit-swatch');
      if (!b || s.leaving) return;
      if (b.classList.contains('rit-close')) return requestClose(s);
      if (b.dataset.brew) return pickBrew(s, b.dataset.brew, true);
      if (b.dataset.type) return pickType(s, b.dataset.type, true);
      const act = b.dataset.act;
      if (act === 'brew') return toBrew(s);
      if (act === 'rate') return leave(s, 'rate', { brew: '', type: s.type });
      if (act === 'start') return startBrew(s);
      if (act === 'early') return finishBrew(s, true);
      if (act === 'more') return addTime(s, b);
      if (act === 'taste') return leave(s, 'rate', { brew: s.brew, type: s.type });
      if (act === 'keep') return hideConfirm(s);
      if (act === 'stop') { stopBrewClock(s); return leave(s, 'close'); }
    });
    // tap anywhere during an auto sequence = hurry it along
    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      if (s.phase === 'opening' || s.phase === 'tobrew') hurry();
    });
    s.onKey = (e) => { if (e.key === 'Escape') requestClose(s); };
    window.addEventListener('keydown', s.onKey);
    s.onVis = () => {
      if (document.visibilityState === 'visible' && s.phase === 'brewing') { requestWake(s); tickBrew(s, true); }
    };
    document.addEventListener('visibilitychange', s.onVis);
    // tilt drives the cube & parallax
    if (!RM) {
      s.unsubs.push(M.tilt.subscribe((t) => applyTilt(s, t)));
    } else applyTilt(s, { x: 0, y: 0 });
    // lid drag
    wireLid(s);
  }

  /* ---------------- cube pose + parallax (runs every frame while subscribed) ---------------- */
  function applyTilt(s, t) {
    if (!alive(s) && !s.leaving) return;
    const cube = s.q('.rit-cube');
    const m = s.poseMix, now = performance.now() / 1000;
    const wob = RM ? 0 : s.wobble * Math.sin(now * 1.7) * 3;
    const rx = lerp(0, -21, m) + t.y * 7 * m + wob * 0.4;
    const ry = lerp(0, -22, m) + t.x * 12 * m + wob;
    cube.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    s.q('.rit-lid').style.transform = `rotateX(${s.lid.toFixed(2)}deg)`;
    s.root.style.setProperty('--fx', (50 + t.x * 40).toFixed(1) + '%');
    s.q('.rit-snow').style.transform = `translate3d(${(-t.x * 4).toFixed(1)}px, ${(-t.y * 4).toFixed(1)}px, 0)`;
    s.q('.rit-rays').style.translate = `${(t.x * 4).toFixed(1)}px ${(t.y * 3).toFixed(1)}px`;
    const k = s.q('.rit-miso');
    k.style.translate = `${(t.x * 10).toFixed(1)}px ${(t.y * 6).toFixed(1)}px`;
    if (s.popTrack) trackPop(s);
  }
  // keep Mochi's clip line glued to the cube's (projected) front-top edge
  function trackPop(s) {
    const wrap = s.q('.rit-cubewrap'), mk = s.q('.rit-mk-edge');
    const wr = wrap.getBoundingClientRect(), r = mk.getBoundingClientRect();
    const sc = (wrap.__m && wrap.__m.s) || 1;
    const y = (r.top - wr.top) / sc, x = (r.left - wr.left) / sc;
    const pop = s.q('.rit-pop');
    pop.style.top = (y - 240) + 'px';
    pop.style.left = (x - pop.offsetWidth / 2) + 'px';
    const tg = s.q('.rit-mk-tag').getBoundingClientRect();
    const tag = s.q('.rit-tag');
    tag.style.left = ((tg.left - wr.left) / sc) + 'px';
    tag.style.top = ((tg.top - wr.top) / sc) + 'px';
  }

  /* ---------------- 1. intro: overlay + FLIP cube to centre ---------------- */
  async function intro(s, jump) {
    const { root } = s;
    const wrap = s.q('.rit-cubewrap');
    void root.offsetWidth; // commit the start state, then let the backdrop fade in
    root.classList.add('rit-in');
    const home = wrap.getBoundingClientRect();
    const cx = home.left + home.width / 2, cy = home.top + home.height / 2;
    // the closed cube waits big in the optical centre of the screen
    const centreY = innerHeight * 0.47 - cy;
    s.closedPose = { x: 0, y: centreY, s: 1.2 };
    const fr = s.o.fromRect;
    if (fr && fr.width && !RM) {
      M.set(wrap, { x: fr.left + fr.width / 2 - cx, y: fr.top + fr.height / 2 - cy, s: fr.width / home.width, r: 0, o: 1 });
    } else {
      M.set(wrap, { x: 0, y: centreY + 120, s: 0.5, o: 0 });
    }
    s.poseMix = 0;
    sfx('whoosh');
    // flight: heavy spring, with a little extra arc via the rotation pose
    M.to(wrap, { ...s.closedPose, o: 1 }, { k: 120, d: 17 });
    M.animate({ from: 0, to: 1, k: 90, d: 13, onUpdate: (v) => { s.poseMix = v; } });
    M.animate({ from: 0, to: 1, k: 60, d: 12, delay: 250, onUpdate: (v) => { s.wobble = v; } });
    if (RM) { s.poseMix = 1; s.wobble = 0; applyTilt(s, { x: 0, y: 0 }); }
    if (jump) return runJump(s, jump);
    await beat(750);
    if (!alive(s)) return;
    s.phase = 'closed';
    showHint(s);
    idleRattle(s);
  }

  function showHint(s) {
    const h = s.q('.rit-hint');
    h.classList.add('on');
    M.set(h, { y: 24, o: 0 });
    M.to(h, { y: 0, o: 1 }, { k: 260, d: 18 });
  }
  // "something's inside": the lid rattles every couple of seconds until she opens it
  async function idleRattle(s) {
    await beat(1300);
    while (alive(s) && s.phase === 'closed') {
      if (!s.dragging) {
        const wrap = s.q('.rit-cubewrap');
        M.to(wrap, { ...s.closedPose, y: s.closedPose.y - 10, sx: 0.97, sy: 1.04, o: 1 }, { k: 400, d: 20 }).then(() => {
          if (s.phase === 'closed') M.to(wrap, { y: s.closedPose.y, sx: 1, sy: 1 }, { k: 260, d: 12 });
        });
        lidTo(s, 14, { k: 500, d: 16 }).then(() => { if (s.phase === 'closed' && !s.dragging) lidTo(s, 0, { k: 300, d: 9 }); });
      }
      await beat(2400 + Math.random() * 900);
    }
  }
  function lidTo(s, target, { k = 260, d = 14 } = {}) {
    if (s.lidAnim) s.lidAnim.stop();
    const from = s.lid;
    s.lidAnim = M.animate({ from, to: target, k, d, onUpdate: (v) => { s.lid = v; if (RM) applyTilt(s, { x: 0, y: 0 }); } });
    return s.lidAnim.finished;
  }

  /* ---------------- 2. lid: drag up (or tap) to open ---------------- */
  function wireLid(s) {
    const stage = s.q('.rit-stage');
    let sy = 0, sx = 0, t0 = 0, id = null, papered = false;
    stage.addEventListener('pointerdown', (e) => {
      if (s.phase !== 'closed' || e.target.closest('button')) return;
      id = e.pointerId; sy = e.clientY; sx = e.clientX; t0 = performance.now(); papered = false;
      s.dragging = true;
      try { stage.setPointerCapture(id); } catch (_) {}
      if (s.lidAnim) s.lidAnim.stop();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!s.dragging || e.pointerId !== id) return;
      const dy = Math.max(0, sy - e.clientY);
      // rubber-band resistance: follows the finger, but gets heavier
      s.lid = 75 * (1 - Math.exp(-dy / 170));
      if (RM) applyTilt(s, { x: 0, y: 0 });
      if (dy > 12 && !papered) { papered = true; sfx('paper'); M.haptic(6); }
      const wrap = s.q('.rit-cubewrap');
      M.set(wrap, { ...s.closedPose, o: 1, y: s.closedPose.y - Math.min(14, dy * 0.06), sy: 1 + Math.min(0.04, dy / 3000), sx: 1 - Math.min(0.02, dy / 6000) });
    });
    const up = (e) => {
      if (!s.dragging || e.pointerId !== id) return;
      s.dragging = false;
      const dy = sy - e.clientY, dt = performance.now() - t0, moved = Math.hypot(e.clientX - sx, dy);
      const tap = moved < 10 && dt < 400;
      M.to(s.q('.rit-cubewrap'), { ...s.closedPose, sx: 1, sy: 1, o: 1 }, { k: 260, d: 14 });
      const flick = dy > 24 && dy / Math.max(1, dt) > 0.5; // quick upward swipe
      if (tap || flick || dy > 60 || s.lid > 26) openBox(s, tap);
      else { lidTo(s, 0, { k: 320, d: 11 }); }
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
  }

  /* ---------------- 3. open: lid flips, light + foil escape, Mochi & Miso arrive ---------------- */
  async function openBox(s, fromTap) {
    if (s.phase !== 'closed') return;
    s.phase = 'opening';
    const wrap = s.q('.rit-cubewrap');
    const hint = s.q('.rit-hint');
    M.to(hint, { y: 16, o: 0 }, { k: 320, d: 28 });
    if (fromTap) { sfx('paper'); lidTo(s, 22, { k: 600, d: 30 }); await beat(110); }
    sfx('open'); M.haptic(12);
    lidTo(s, 106, { k: 190, d: 13 });
    M.boing(wrap, 0.1);
    s.root.classList.add('rit-opened');
    // light rays + glow from inside
    const rays = s.q('.rit-rays');
    M.set(rays, { s: 0.2, o: 0 });
    M.to(rays, { s: 1, o: 1 }, { k: 120, d: 14 });
    await beat(90);
    burst(s);
    // Mochi: peek, then POP
    s.popTrack = true; trackPop(s);
    const mochi = s.q('.rit-mochi');
    mochi.innerHTML = art('cat', 'peek', { size: 150 });
    M.set(mochi, { y: 150, o: 1 });
    await beat(380);
    if (!alive(s)) return;
    // the box settles a little higher and smaller to make room for the rest
    const settled = { x: 0, y: 0, s: 1, sx: 1, sy: 1, o: 1 };
    M.to(wrap, settled, { k: 110, d: 19 });
    M.to(mochi, { y: 62 }, { k: 200, d: 22 });
    await beat(520);
    if (!alive(s)) return;
    mochi.innerHTML = art('cat', 'happy', { size: 150 });
    M.set(mochi, { sx: 0.84, sy: 1.18 });
    M.to(mochi, { y: 0, sx: 1, sy: 1 }, { k: 260, d: 13 });
    sfx('meow'); M.haptic(8);
    await beat(160);
    // tea-bag tag drops over the edge
    const tag = s.q('.rit-tag');
    tag.classList.add('on');
    M.set(tag, { y: -26, o: 0, r: -18 });
    M.to(tag, { y: 0, o: 1, r: 0 }, { k: 260, d: 11 }).then(() => tag.classList.add('swing'));
    await beat(420);
    if (!alive(s)) return;
    mochiIdle(s);
    // Miso strolls in from the left
    await misoStroll(s);
    if (!alive(s)) return;
    // note unfolds
    if (s.o.note) {
      await beat(150);
      const note = s.q('.rit-note');
      note.classList.add('on');
      sfx('paper');
      const card = s.q('.rit-note-card');
      M.set(note, { y: 30, o: 0 });
      M.to(note, { y: 0, o: 1 }, { k: 170, d: 20 });
      M.animate({ from: -96, to: 0, k: 150, d: 13, onUpdate: (v) => { card.style.transform = `rotateX(${v}deg)`; } });
      await beat(260);
      s.q('.rit-note-text').classList.add('write');
      await beat(500);
    } else await beat(100);
    if (!alive(s)) return;
    // choices
    showActions(s);
  }

  function showActions(s) {
    s.phase = 'choice';
    const bar = s.q('.rit-actions');
    bar.classList.add('on');
    [...bar.children].forEach((b, i) => {
      M.set(b, { y: 70, o: 0, s: 0.9 });
      M.to(b, { y: 0, o: 1, s: 1 }, { k: 220, d: 17, delay: i * 70 });
    });
    s.tscale = 1;
  }

  // foil sparkles + flakes escaping the box (gold, physical, gone in ~1.5s)
  function burst(s, origin, count) {
    const layer = s.q('.rit-burst');
    let ox, oy;
    if (origin) { ox = origin.x; oy = origin.y; } else {
      const r = s.q('.rit-mk-mouth').getBoundingClientRect();
      const lr = layer.getBoundingClientRect();
      ox = r.left - lr.left; oy = r.top - lr.top;
    }
    const n = count || (RM ? 6 : 26);
    const parts = [];
    for (let i = 0; i < n; i++) {
      const star = i % 3 === 0;
      const p = document.createElement('i');
      p.className = star ? 'rit-p rit-star' : 'rit-p rit-flake';
      const sz = star ? 10 + Math.random() * 12 : 5 + Math.random() * 4;
      p.style.width = sz + 'px'; p.style.height = (star ? sz : sz * 1.6) + 'px';
      layer.appendChild(p);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const sp = (star ? 420 : 520) + Math.random() * 420;
      parts.push({ p, x: ox + (Math.random() - 0.5) * 30, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: Math.random() * 360, vr: (Math.random() - 0.5) * 900, flip: Math.random() * 6, star, life: 1.2 + Math.random() * 0.7, t: -i * 0.008 });
    }
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      let any = false;
      for (const q of parts) {
        q.t += dt;
        if (q.t < 0) { any = true; continue; }
        if (q.t > q.life) { if (q.p.parentNode) q.p.remove(); continue; }
        any = true;
        const drag = q.star ? 2.2 : 3.2;
        q.vx -= q.vx * drag * dt; q.vy -= q.vy * drag * dt;
        q.vy += (q.star ? 380 : 260) * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        const k = q.t / q.life;
        const sc = q.star ? (k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.55) / 0.45)) : 1;
        const fl = q.star ? '' : ` rotateX(${(q.t * 9 + q.flip) * 57}deg)`;
        q.p.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) rotate(${q.r.toFixed(0)}deg)${fl} scale(${Math.max(0, sc).toFixed(3)})`;
        q.p.style.opacity = k > 0.75 ? (1 - (k - 0.75) / 0.25).toFixed(2) : 1;
      }
      if (any && S === s) { const id = requestAnimationFrame(step); s.rafs.add(id); } else parts.forEach((q) => q.p.remove());
    };
    requestAnimationFrame(step);
  }

  async function mochiIdle(s) {
    const mochi = s.q('.rit-mochi');
    while (alive(s) && (s.phase === 'opening' || s.phase === 'choice' || s.phase === 'closed')) {
      await beat(2600 + Math.random() * 2200);
      if (!alive(s) || !(s.phase === 'opening' || s.phase === 'choice')) return;
      // head tilt on the independent `rotate` property so it never fights the spring transforms
      mochi.style.rotate = (Math.random() < 0.5 ? -7 : 7) + 'deg';
      await beat(1100);
      mochi.style.rotate = '0deg';
      if (!alive(s) || s.phase === 'tobrew') return;
    }
  }

  async function misoStroll(s) {
    const k = s.q('.rit-miso');
    k.innerHTML = `<div class="rit-flip">${art('miso', 'idle', { size: 112 })}</div>`;
    k.classList.add('on');
    if (RM) { M.set(k, { x: 0, o: 1 }); sfx('purr'); return; }
    const startX = -k.getBoundingClientRect().right - 20;
    M.set(k, { x: startX, y: 0, r: 0, o: 1 });
    // waddle in: eased x, little hops in y and a rock in r, then sit with a squash
    const DUR = 1150, t0 = performance.now();
    await new Promise((res) => {
      const step = (now) => {
        if (S !== s) return res();
        const p = clamp((now - t0) / DUR, 0, 1);
        const e = 1 - Math.pow(1 - p, 3);
        const t = (now - t0) / 1000, amp = Math.min(1, (1 - p) * 4);
        M.set(k, { x: startX * (1 - e), y: -Math.abs(Math.sin(t * 12)) * 7 * amp, r: Math.sin(t * 12) * 5 * amp });
        if (p < 1) { const id = requestAnimationFrame(step); s.rafs.add(id); } else res();
      };
      requestAnimationFrame(step);
    });
    if (!alive(s)) return;
    M.set(k, { x: 0, y: 0, r: 0 });
    M.boing(k, 0.14);
    sfx('purr');
  }

  /* ---------------- 6. brew ---------------- */
  async function toBrew(s) {
    if (s.phase !== 'choice') return;
    s.phase = 'tobrew';
    const { root } = s;
    // clear the stage: buttons + note drop away
    [...s.q('.rit-actions').children].forEach((b, i) => M.to(b, { y: 90, o: 0 }, { k: 260, d: 26, delay: i * 40 }));
    if (s.o.note) M.to(s.q('.rit-note'), { y: 60, o: 0, s: 0.94 }, { k: 220, d: 24, delay: 40 });
    const tag = s.q('.rit-tag');
    M.to(tag, { o: 0, y: 20 }, { k: 300, d: 28 });
    root.classList.add('rit-brewing');
    const brew = s.q('.rit-brew');
    brew.classList.add('on');
    // Mochi crouches and leaps out of the box
    const mochi = s.q('.rit-mochi');
    M.to(mochi, { sx: 1.12, sy: 0.86, y: 8 }, { k: 400, d: 26 });
    await beat(150);
    sfx('whoosh');
    M.to(mochi, { y: -130, sx: 0.92, sy: 1.1 }, { k: 160, d: 16 });
    await beat(200);
    if (!alive(s)) return;
    // reparent to brew slots and arc to their new spots
    s.popTrack = false;
    const mSlot = s.q('.rit-slot-mochi'), mSlot2 = s.q('.rit-slot-miso');
    leap(s, mochi, mSlot, { h: 90, dur: 620, pose: () => { mochi.innerHTML = art('cat', 'idle', { size: 124 }); } });
    // the box sinks away, the light folds back in
    const wrap = s.q('.rit-cubewrap');
    M.to(wrap, { y: innerHeight * 0.75, s: 0.55, o: 0 }, { k: 90, d: 16 });
    M.to(s.q('.rit-rays'), { s: 0.2, o: 0 }, { k: 200, d: 26 });
    // ring + cup appear
    pickBrew(s, s.brew, false);
    pickType(s, s.type || 'Rooibos', false, true);
    renderCup(s, 0, false);
    const ringwrap = s.q('.rit-ringwrap');
    M.set(ringwrap, { s: 0.6, o: 0, y: 30 });
    M.to(ringwrap, { s: 1, o: 1, y: 0 }, { k: 170, d: 17 });
    ringwrap.classList.add('draw');
    const time = s.q('.rit-time');
    M.set(time, { y: 20, o: 0 }); M.to(time, { y: 0, o: 1 }, { k: 220, d: 20, delay: 120 });
    await beat(250);
    if (!alive(s)) return;
    // Miso hops into his giant-teacup bath
    const miso = s.q('.rit-miso');
    leap(s, miso, mSlot2, { h: 70, dur: 640, pose: () => {
      miso.innerHTML = `<div class="rit-flip">${art('miso', 'bath', { size: 118 })}</div>`;
    }, onLand: () => { sfx('bubble'); splash(s, miso, '#9fd3e6', 6); } });
    await beat(300);
    if (!alive(s)) return;
    // setup sheet slides up
    const sheet = s.q('.rit-sheet');
    sheet.classList.add('on');
    M.set(sheet, { y: 420 });
    M.to(sheet, { y: 0 }, { k: 170, d: 22 });
    [...sheet.querySelectorAll('.rit-chip, .rit-swatch')].forEach((c, i) => {
      M.set(c, { y: 30, o: 0, s: 0.8 });
      M.to(c, { y: 0, o: 1, s: 1 }, { k: 260, d: 16, delay: 140 + i * 45 });
    });
    await beat(500);
    if (!alive(s)) return;
    s.phase = 'setup';
    s.tscale = 1;
  }

  // reparent an element into a slot and hop there on an arc
  function leap(s, node, slot, { h = 80, dur = 600, pose, onLand } = {}) {
    const before = node.getBoundingClientRect();
    const cur = node.__m || {};
    slot.appendChild(node);
    M.set(node, { x: 0, y: 0, r: 0, sx: 1, sy: 1, s: cur.s || 1 });
    const after = node.getBoundingClientRect();
    const dx = before.left - after.left, dy = before.top - after.top;
    M.set(node, { x: dx, y: dy });
    if (RM) { M.set(node, { x: 0, y: 0 }); pose && pose(); onLand && onLand(); return; }
    const t0 = performance.now(); let swapped = false;
    const step = (now) => {
      if (S !== s) return;
      const t = clamp((now - t0) / dur, 0, 1);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // horizontal ease
      const arc = Math.sin(Math.PI * t) * h;
      M.set(node, { x: dx * (1 - e), y: dy * (1 - t) - arc, r: (1 - t) * (dx > 0 ? -10 : 10), sx: 1, sy: 1 + Math.sin(Math.PI * t) * 0.06 });
      if (!swapped && t > 0.45) { swapped = true; pose && pose(); }
      if (t < 1) { const id = requestAnimationFrame(step); s.rafs.add(id); }
      else { M.set(node, { x: 0, y: 0, r: 0 }); M.boing(node, 0.16); onLand && onLand(); }
    };
    requestAnimationFrame(step);
  }

  function splash(s, near, color, n = 5, at) {
    const layer = s.q('.rit-burst'), lr = layer.getBoundingClientRect();
    let ox, oy;
    if (at) { ox = at.x - lr.left; oy = at.y - lr.top; } else {
      const r = near.getBoundingClientRect(); ox = r.left + r.width / 2 - lr.left; oy = r.top + r.height * 0.62 - lr.top;
    }
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      d.className = 'rit-drop';
      d.style.background = color;
      layer.appendChild(d);
      const vx = (i - (n - 1) / 2) * 34 + (Math.random() - 0.5) * 16;
      const up = 70 + Math.random() * 50;
      M.set(d, { x: ox, y: oy, s: 0.6 + Math.random() * 0.6, o: 1 });
      M.animate({ from: 0, to: 1, k: 30, d: 11, onUpdate: (v) => {
        M.set(d, { x: ox + vx * v, y: oy - Math.sin(v * Math.PI) * up + v * 14, o: 1 - v * v });
      }, onDone: () => d.remove() });
      setTimeout(() => d.remove(), 900);
    }
  }

  function pickBrew(s, key, user) {
    s.brew = key;
    s.root.querySelectorAll('.rit-chip').forEach((c) => c.classList.toggle('sel', c.dataset.brew === key));
    if (s.phase === 'setup' || !user) setTimeLabel(s, BREWS.find((b) => b.key === key).min * 60000);
    if (user) { const c = s.q(`.rit-chip[data-brew="${CSS.escape(key)}"]`); M.boing(c, 0.1); bumpTime(s); }
  }
  function pickType(s, t, user, quiet) {
    s.type = t;
    s.root.querySelectorAll('.rit-swatch').forEach((c) => c.classList.toggle('sel', c.dataset.type === t));
    s.root.style.setProperty('--liquor', LIQUOR[t]);
    if (s.phase === 'brewing' || s.phase === 'done') colorLiquid(s, s.lastMix ?? 1);
    if (user) {
      const c = s.q(`.rit-swatch[data-type="${t}"]`); M.boing(c.querySelector('i'), 0.16);
      sfx('bubble');
      const tint = s.q('.rit-tint'); M.set(tint, { s: 0.85 }); M.to(tint, { s: 1 }, { k: 200, d: 12 });
    }
  }
  function setTimeLabel(s, ms) {
    const t = s.q('.rit-time .rit-foiltext');
    const txt = fmt(ms);
    if (t.textContent !== txt) t.textContent = txt;
  }
  function bumpTime(s) { const t = s.q('.rit-time'); M.set(t, { s: 1.1 }); M.to(t, { s: 1 }, { k: 300, d: 14 }); }

  /* cup: Art.cup rendered once; level + liquor are driven by CSS vars on the svg (--level, --liquor) */
  function renderCup(s, level, steam) {
    const host = s.q('.rit-cup');
    host.innerHTML = art('cup', { liquor: currentLiquor(s), level, size: 150, steam });
    s.cupLevel = level;
    colorLiquid(s, s.lastMix ?? 0);
  }
  function setLevel(s, level) {
    const svg = s.q('.rit-cup svg'); if (!svg) return;
    svg.style.setProperty('--level', level.toFixed(3));
    const liq = svg.querySelector('.art-liquid rect'); // fallback cup
    if (liq) liq.setAttribute('y', 88 - level * 46);
    s.cupLevel = level;
  }
  function currentLiquor(s) { return mix(WATER, LIQUOR[s.type] || LIQUOR.Rooibos, s.lastMix ?? 0); }
  function colorLiquid(s, m) {
    s.lastMix = m;
    const c = mix(WATER, LIQUOR[s.type] || LIQUOR.Rooibos, m);
    const svg = s.q('.rit-cup svg'); if (!svg) return;
    svg.style.setProperty('--liquor', c);
    svg.querySelectorAll('.art-liquid rect').forEach((n) => { n.style.fill = c; });
  }

  async function startBrew(s) {
    if (s.phase !== 'setup') return;
    s.phase = 'pouring';
    const total = BREWS.find((b) => b.key === s.brew).min * 60000;
    s.total = total;
    // sheet away, brew bar in
    const sheet = s.q('.rit-sheet');
    M.to(sheet, { y: sheet.offsetHeight + 60 }, { k: 200, d: 26 });
    requestWake(s);
    s.lastMix = 0;
    // kettle swings in and tips
    const kettle = s.q('.rit-kettle');
    kettle.classList.add('on');
    M.set(kettle, { x: 140, y: -60, r: 20, o: 0 });
    await M.to(kettle, { x: 0, y: 0, r: 0, o: 1 }, { k: 170, d: 18 });
    if (!alive(s)) return;
    M.to(kettle, { r: -34 }, { k: 160, d: 18 });
    await beat(320);
    if (!alive(s)) return;
    // the stream runs from the (measured) spout tip down to the cup's rim
    const stream = s.q('.rit-stream');
    const syncStream = () => {
      if (S !== s || !s.pouring) return;
      const box = s.q('.rit-cupbox').getBoundingClientRect();
      const sp = s.q('.rit-spout').getBoundingClientRect();
      const cupR = s.q('.rit-cup').getBoundingClientRect();
      const sy = cupR.top + cupR.height * 0.44;
      stream.style.left = (sp.left - box.left - 4) + 'px';
      stream.style.top = (sp.top - box.top - 2) + 'px';
      stream.style.height = Math.max(20, sy - sp.top) + 'px';
      s.surface = { x: sp.left, y: sy };
      const id = requestAnimationFrame(syncStream); s.rafs.add(id);
    };
    s.pouring = true; syncStream();
    stream.classList.add('on');
    const rip = setInterval(() => { if (S === s) ripple(s); }, 320);
    s.timers.add(rip);
    while (HOLD === 'pour' && alive(s)) await new Promise((r) => setTimeout(r, 100)); // debug: freeze mid-pour
    sfx('pour');
    // fill the cup with hot water (Art animates --level with its own spring transition)
    const FILL = RM ? 300 : 1500;
    for (let i = 1; i <= 5; i++) { setLevel(s, 0.92 * i / 5); await beat(FILL / 5); if (!alive(s)) return; }
    clearInterval(rip);
    s.pouring = false;
    stream.classList.remove('on');
    M.to(kettle, { r: 0 }, { k: 220, d: 18 });
    renderCup(s, 0.92, true);
    await beat(160);
    M.to(kettle, { x: 160, y: -80, r: 25, o: 0 }, { k: 140, d: 20 });
    // tea bag dunks
    const bag = s.q('.rit-bag');
    const bagclip = s.q('.rit-bagclip');
    placeBag(s);
    bagclip.classList.add('on');
    M.set(bag, { y: -150, o: 1, r: -8 });
    await M.to(bag, { y: 10, r: 0 }, { k: 220, d: 18 });
    if (!alive(s)) return;
    sfx('bubble');
    const surf = s.surface;
    splash(s, null, currentLiquorFull(s), 5, surf);
    ripple(s);
    setTimeout(() => sfx('bubble'), 140);
    M.to(bag, { y: 70 }, { k: 120, d: 16 });
    const ct = s.q('.rit-cuptag');
    ct.classList.add('on');
    M.set(ct, { y: -20, o: 0 }); M.to(ct, { y: 0, o: 1 }, { k: 260, d: 12 }).then(() => ct.classList.add('swing'));
    // brew bar + fact
    const bar = s.q('.rit-brewbar');
    bar.classList.add('on');
    [...bar.children].forEach((b, i) => { M.set(b, { y: 60, o: 0 }); M.to(b, { y: 0, o: 1 }, { k: 220, d: 18, delay: i * 60 }); });
    s.startAt = Date.now();
    s.phase = 'brewing';
    s.factIdx = -1;
    s.nextSwat = performance.now() + 3500;
    showFact(s, 0);
    brewLoop(s);
  }
  function currentLiquorFull(s) { return mix(WATER, LIQUOR[s.type] || LIQUOR.Rooibos, 0.6); }
  // align bag clip + cup tag with the liquid surface of whatever cup Art drew
  function placeBag(s) {
    const box = s.q('.rit-cupbox').getBoundingClientRect();
    const liq = s.q('.rit-cup .art-liquid-surface') || s.q('.rit-cup .art-liquid');
    const cup = s.q('.rit-cup').getBoundingClientRect();
    let top = cup.top + cup.height * 0.4;
    if (liq) { const r = liq.getBoundingClientRect(); if (r.height > 2) top = r.top + r.height * 0.55; }
    const clip = s.q('.rit-bagclip');
    clip.style.top = (top - box.top - 200 + 4) + 'px';
    s.surface = { x: cup.left + cup.width * 0.47, y: top + 4 };
  }
  function ripple(s) {
    const fx = s.q('.rit-burst'), lr = fx.getBoundingClientRect();
    const r = document.createElement('i'); r.className = 'rit-ripple';
    fx.appendChild(r);
    M.set(r, { x: s.surface.x - lr.left - 30, y: s.surface.y - lr.top - 6, s: 0.3, o: 0.9 });
    M.to(r, { s: 1.4, o: 0 }, { k: 40, d: 12 }).then(() => r.remove());
  }

  function brewLoop(s) {
    const step = (now) => {
      if (S !== s || s.phase !== 'brewing') return;
      tickBrew(s);
      // Mochi swats at the string now and then, then gets sleepy near the end
      const prog = s.prog || 0;
      if (prog > 0.78 && !s.sleepy) {
        s.sleepy = true; setPose(s, '.rit-slot-mochi .rit-mochi', 'cat', 'sleep', 124);
      } else if (!s.sleepy && now > s.nextSwat) {
        s.nextSwat = now + 6500 + Math.random() * 3500;
        swat(s);
      }
      const id = requestAnimationFrame(step); s.rafs.add(id);
    };
    requestAnimationFrame(step);
  }
  async function swat(s) {
    setPose(s, '.rit-mochi', 'cat', 'paw', 124);
    const ct = s.q('.rit-cuptag');
    await beat(260);
    if (!alive(s) || s.phase !== 'brewing') return;
    ct.classList.remove('swing');
    M.set(ct, { r: 26 }); M.to(ct, { r: 0 }, { k: 90, d: 3.5 });
    sfx('tap');
    await beat(1000);
    if (!alive(s) || s.phase !== 'brewing' || s.sleepy) return;
    setPose(s, '.rit-mochi', 'cat', 'idle', 124);
  }
  function setPose(s, sel, kind, pose, size) {
    const n = s.q(sel); if (!n) return;
    n.innerHTML = art(kind, pose, { size });
    M.boing(n, 0.08);
  }

  function tickBrew(s, force) {
    if (s.phase !== 'brewing') return;
    const el2 = (Date.now() - s.startAt) * SPEED;
    const left = s.total - el2;
    const prog = clamp(el2 / s.total, 0, 1);
    s.prog = prog;
    setTimeLabel(s, left);
    // ring + knob
    const C = 2 * Math.PI * 92;
    s.q('.rit-ring-prog').style.strokeDashoffset = (C * (1 - prog)).toFixed(1);
    s.q('.rit-ring-knob').style.transform = `rotate(${(prog * 360).toFixed(2)}deg)`;
    // colour diffuses from the bag: quick at first, then deepening slowly
    const m = 1 - Math.exp(-4.2 * prog);
    if (force || Math.abs(m - (s.lastMix || 0)) > 0.012) colorLiquid(s, m / (1 - Math.exp(-4.2)));
    // a new cosy line every tea-minute
    if (left <= 0) return finishBrew(s, false);
    const minute = Math.floor(el2 / 60000);
    if (minute !== s.factMinute) { s.factMinute = minute; if (minute > 0) showFact(s, minute); }
  }
  function showFact(s, i) {
    const f = s.q('.rit-fact span');
    const line = (s.prog || 0) > 0.7 ? 'The colour is deepening. Almost there.' : LINES[(s.o.day * 5 + i) % LINES.length];
    const go = () => { if (s.phase !== 'brewing') return; f.textContent = line; M.set(f, { y: 14, o: 0 }); M.to(f, { y: 0, o: 1 }, { k: 200, d: 20 }); };
    if (f.textContent) M.to(f, { y: -12, o: 0 }, { k: 300, d: 28 }).then(go); else go();
  }
  function addTime(s, b) {
    if (s.phase !== 'brewing') return;
    s.total += 30000;
    bumpTime(s);
    tickBrew(s, true);
  }

  async function finishBrew(s, early) {
    if (s.phase !== 'brewing') return;
    s.phase = 'done';
    if (!s.q('.rit-confirm').hidden) hideConfirm(s);
    releaseWake(s);
    setTimeLabel(s, 0);
    s.q('.rit-ring-prog').style.strokeDashoffset = '0';
    s.q('.rit-ring-knob').style.transform = 'rotate(360deg)';
    colorLiquid(s, 1);
    sfx('chime'); M.haptic(20);
    const bar = s.q('.rit-brewbar');
    [...bar.children].forEach((b, i) => M.to(b, { y: 70, o: 0 }, { k: 260, d: 26, delay: i * 40 }));
    M.to(s.q('.rit-fact span'), { y: -10, o: 0 }, { k: 300, d: 28 });
    M.to(s.q('.rit-time'), { y: -16, s: 0.8, o: 0 }, { k: 300, d: 26 });
    // bag lifts out, the ring flashes
    M.to(s.q('.rit-bag'), { y: -170, o: 0 }, { k: 160, d: 18 });
    M.to(s.q('.rit-cuptag'), { y: -40, o: 0 }, { k: 160, d: 18 });
    const rw = s.q('.rit-ringwrap');
    rw.classList.add('done');
    M.set(rw, { s: 1.06 }); M.to(rw, { s: 1 }, { k: 220, d: 10 });
    const c = s.q('.rit-cup').getBoundingClientRect();
    burst(s, (() => { const lr = s.q('.rit-burst').getBoundingClientRect(); return { x: c.left + c.width / 2 - lr.left, y: c.top + c.height * 0.3 - lr.top }; })(), RM ? 4 : 14);
    steamPuffs(s);
    await beat(250);
    if (!alive(s)) return;
    // the crew cheers
    s.q('.rit-slot-mochi .rit-mochi').innerHTML = art('cat', 'happy', { size: 124 });
    const mo = s.q('.rit-slot-mochi .rit-mochi');
    hop(s, mo, 34);
    sfx('meow');
    await beat(180);
    const kp = s.q('.rit-slot-miso .rit-miso');
    kp.innerHTML = `<div class="rit-flip">${art('miso', 'happy', { size: 118 })}</div>`;
    hop(s, kp, 22);
    sfx('tada');
    // title words pop one by one, then the CTA
    const ready = s.q('.rit-ready');
    ready.classList.add('on');
    const words = [...ready.querySelectorAll('.rit-ready-title span')];
    words.forEach((w, i) => { M.set(w, { y: 30, s: 0.4, o: 0 }); M.to(w, { y: 0, s: 1, o: 1 }, { k: 260, d: 14, delay: 120 + i * 70 }); });
    const sub = ready.querySelector('.rit-ready-sub');
    M.set(sub, { y: 14, o: 0 }); M.to(sub, { y: 0, o: 1 }, { k: 200, d: 20, delay: 520 });
    const btn = ready.querySelector('.rit-btn');
    M.set(btn, { y: 60, o: 0, s: 0.9 }); M.to(btn, { y: 0, o: 1, s: 1 }, { k: 220, d: 16, delay: 700 });
    s.tscale = 1;
  }
  function hop(s, n, h) {
    if (n.__mAnim) n.__mAnim.stop();
    const t0 = performance.now();
    const step = (now) => {
      if (S !== s) return;
      const t = (now - t0) / 1000;
      const k = Math.min(1, t / 1.3);
      const ph = Math.sin(t * 7.5), y = -Math.abs(ph) * h * (1 - k);
      const sq = Math.abs(ph) < 0.25 ? (0.25 - Math.abs(ph)) * 0.5 * (1 - k) : 0; // squash on each landing
      M.set(n, { y, sx: 1 + sq, sy: 1 - sq });
      if (k < 1) { const id = requestAnimationFrame(step); s.rafs.add(id); } else M.set(n, { y: 0, sx: 1, sy: 1 });
    };
    if (!RM) requestAnimationFrame(step);
  }
  function steamPuffs(s) {
    const fx = s.q('.rit-fx');
    for (let i = 0; i < (RM ? 0 : 5); i++) {
      const p = document.createElement('i');
      p.className = 'rit-puff';
      fx.appendChild(p);
      const x = -26 + i * 13 + (Math.random() - 0.5) * 8;
      M.set(p, { x, y: 0, s: 0.4, o: 0 });
      M.animate({ from: 0, to: 1, k: 18, d: 9, delay: i * 90, onUpdate: (v) => {
        M.set(p, { x: x + Math.sin(v * 5 + i) * 8, y: -v * 120, s: 0.5 + v * 1.4, o: v < 0.15 ? v / 0.15 * 0.85 : 0.85 * (1 - (v - 0.15) / 0.85) });
      }, onDone: () => p.remove() });
    }
  }

  /* ---------------- wake lock ---------------- */
  async function requestWake(s) {
    try {
      if ('wakeLock' in navigator && !s.wake && document.visibilityState === 'visible') {
        s.wake = await navigator.wakeLock.request('screen');
        s.wake.addEventListener && s.wake.addEventListener('release', () => { s.wake = null; });
      }
    } catch (_) { s.wake = null; }
  }
  function releaseWake(s) { try { s.wake && s.wake.release(); } catch (_) {} s.wake = null; }
  function stopBrewClock(s) { if (s.phase === 'brewing' || s.phase === 'pouring') s.phase = 'stopped'; releaseWake(s); }

  /* ---------------- close / confirm / leave ---------------- */
  function requestClose(s) {
    if (s.leaving) return;
    if (s.phase === 'brewing' || s.phase === 'pouring') return showConfirm(s);
    leave(s, 'close');
  }
  function showConfirm(s) {
    const c = s.q('.rit-confirm');
    c.hidden = false;
    const card = c.firstElementChild;
    M.set(card, { y: 40, s: 0.9, o: 0 }); M.to(card, { y: 0, s: 1, o: 1 }, { k: 260, d: 18 });
    c.querySelectorAll('.rit-btn').forEach((b) => M.pressable(b));
  }
  function hideConfirm(s) {
    const c = s.q('.rit-confirm');
    M.to(c.firstElementChild, { y: 30, o: 0, s: 0.95 }, { k: 300, d: 28 }).then(() => { c.hidden = true; });
  }

  async function leave(s, kind, info) {
    if (s.leaving) return;
    s.leaving = true;
    s.phase = 'leaving';
    releaseWake(s);
    [...s.beats].forEach((f) => f());
    const { root } = s;
    root.classList.add('rit-out');
    sfx(kind === 'rate' ? 'pop' : 'whoosh');
    // everything visible drops away with a small stagger, the backdrop fades
    const parts = root.querySelectorAll('.rit-head, .rit-cubewrap, .rit-miso, .rit-note.on, .rit-actions.on, .rit-ringwrap, .rit-time, .rit-fact, .rit-slot, .rit-sheet.on, .rit-brewbar.on, .rit-ready.on, .rit-hint.on, .rit-confirm-card');
    let i = 0;
    parts.forEach((p) => {
      if (getComputedStyle(p).display === 'none') return;
      const cur = p.__m || {};
      M.to(p, { y: (cur.y || 0) + 90, s: (cur.s || 1) * 0.9, o: 0 }, { k: 220, d: 26, delay: Math.min(i++, 6) * 30 });
    });
    await new Promise((r) => setTimeout(r, RM ? 150 : 380));
    destroy(false);
    try { kind === 'rate' ? s.o.onRate(info || { brew: '', type: s.type }) : s.o.onClose(); } catch (e) { console.error(e); }
  }
  function destroy(silent) {
    const s = S;
    if (!s) return;
    S = null;
    s.leaving = true;
    s.timers.forEach(clearTimeout);
    s.rafs.forEach(cancelAnimationFrame);
    s.beats.clear();
    s.unsubs.forEach((u) => u());
    releaseWake(s);
    window.removeEventListener('keydown', s.onKey);
    document.removeEventListener('visibilitychange', s.onVis);
    document.documentElement.style.overflow = s.prevOverflow || '';
    s.root.remove();
  }

  /* ---------------- debug: jump straight to a phase ---------------- */
  async function runJump(s, phase) {
    s.tscale = 0.02;
    await new Promise((r) => setTimeout(r, 800));
    if (!alive(s)) return;
    s.phase = 'closed';
    if (phase === 'closed') { s.tscale = 1; showHint(s); return; }
    openBox(s, false);
    while (alive(s) && s.phase !== 'choice') await new Promise((r) => setTimeout(r, 30));
    if (phase === 'choice' || !alive(s)) return;
    s.tscale = 0.02;
    toBrew(s);
    while (alive(s) && s.phase !== 'setup') await new Promise((r) => setTimeout(r, 30));
    if (phase === 'setup' || !alive(s)) return;
    await new Promise((r) => setTimeout(r, 400));
    startBrew(s);
    while (alive(s) && s.phase !== 'brewing') await new Promise((r) => setTimeout(r, 30));
    if (phase === 'brewing' || !alive(s)) return;
    finishBrew(s, true);
  }

  window.Ritual = {
    open,
    isOpen: () => !!S,
    close: () => { if (S) leave(S, 'close'); },
    _debug: {
      jump: (phase, opts = {}) => open({ day: 7, note: 'Gingerbread kind of day. I love you more than tea.', ...opts, _jump: phase }),
      speed: (n) => { if (n > 0) SPEED = n; return SPEED; },
      hold: (what) => { HOLD = what || ''; },
      state: () => S && { phase: S.phase, brew: S.brew, type: S.type, lid: S.lid, prog: S.prog },
      finish: () => { if (S && S.phase === 'brewing') S.startAt = Date.now() - S.total / SPEED; },
      setProgress: (p) => { if (S && S.phase === 'brewing') S.startAt = Date.now() - (S.total * p) / SPEED; },
    },
  };
})();
