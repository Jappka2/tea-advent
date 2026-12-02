/* My Teas: the second tab (stats, "My top blends", podium, category winners, facts, full ranking).
   Global: Wrapped. Depends on Motion (js/motion.js) and Art (js/art.js, with small placeholders as a fallback). */
'use strict';
(function () {
  const M = window.Motion;
  const YEAR = 2026;
  const CATS = [
    { k: 'taste', title: 'Tastiest', icon: 'taste' },
    { k: 'aroma', title: 'Best smell', icon: 'aroma' },
    { k: 'look', title: 'Prettiest cup', icon: 'look' },
    { k: 'cosy', title: 'Cosiest', icon: 'cosy' },
    { k: 'again', title: 'Must have again', icon: 'again' },
  ];
  const MOODS = { love: 'In love', cosy: 'Cosy', calm: 'Calm', curious: 'Curious', meh: 'Meh', nope: 'Nope' };
  const PLACES = { home: 'My place', together: 'Together', out: 'On the go', work: 'Work' };
  const LIQUOR = { Rooibos: '#b5532f', Herbal: '#c9a640', Fruit: '#c92a5c', Other: '#8a5a3a' };
  // the real box layout, 6 x 4
  const LAYOUT = [8, 9, 4, 21, 24, 3, 15, 22, 17, 14, 1, 12, 6, 13, 20, 7, 16, 19, 23, 18, 11, 2, 5, 10];
  const FONT_HAND = '"Bradley Hand", "Snell Roundhand", "Segoe Print", cursive';
  const FONT_SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  const FONT_UI = 'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, "Segoe UI", sans-serif';

  /* ---------------- small helpers ---------------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const plural = (n, a, b) => `${n} ${n === 1 ? a : (b || a + 's')}`;
  const liquor = (t) => LIQUOR[t] || LIQUOR.Other;
  const teaName = (e) => (e.name && String(e.name).trim()) || `Day ${e.day} tea`;
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function overall(e) {
    const r = (e && e.ratings) || {};
    const v = CATS.map((c) => +r[c.k] || 0).filter(Boolean);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
  }
  const sfx = (n) => { try { M.sfx.play(n); } catch (_) {} };
  const reduced = !!(M && M.reduced);
  function lum(hex) {
    const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  // enter from a state to rest with a spring
  function enter(node, from, opts = {}) {
    if (!node) return Promise.resolve();
    M.set(node, { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1, ...from });
    return M.to(node, { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1 }, opts);
  }
  const POP = { k: 260, d: 14 }, CARD = { k: 170, d: 26 }, HEAVY = { k: 120, d: 22 }, SNAP = { k: 320, d: 28 };

  // CSS spring easings generated from the same closed-form spring
  (function springCSS() {
    const root = document.documentElement.style;
    const ok = window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
    const make = (k, d, name) => {
      const T = M.settleTime(k, d), n = 48, pts = [];
      for (let i = 0; i <= n; i++) pts.push(i === n ? 1 : +M.spring((T * i) / n, k, d).toFixed(4));
      root.setProperty(`--wr-${name}`, ok ? `linear(${pts.join(', ')})` : 'cubic-bezier(.3,1.35,.5,1)');
      root.setProperty(`--wr-${name}-ms`, `${Math.round(T * 1000)}ms`);
    };
    make(260, 14, 'pop'); make(170, 26, 'card');
  })();

  /* ---------------- Art (with tiny placeholders until/if art.js is missing something) ---------------- */
  const OL = '#3a2a20';
  const FB = {
    cat(pose = 'idle', o = {}) {
      const s = o.size || 120, sleep = pose === 'sleep', unim = pose === 'unimpressed';
      const eyes = sleep || pose === 'happy' || pose === 'sip'
        ? `<path d="M42 58q6 6 12 0M66 58q6 6 12 0" fill="none"/>`
        : unim ? `<path d="M41 57h13M66 57h13" fill="none"/>`
          : `<ellipse cx="48" cy="57" rx="5" ry="6.5" fill="#2b1d16"/><ellipse cx="72" cy="57" rx="5" ry="6.5" fill="#2b1d16"/><circle cx="50" cy="54.5" r="1.8" fill="#fff" stroke="none"/><circle cx="74" cy="54.5" r="1.8" fill="#fff" stroke="none"/>`;
      const paws = pose === 'drum' ? `<g class="art-paws"><ellipse cx="38" cy="98" rx="8" ry="6" fill="#fff4e2"/><ellipse cx="82" cy="98" rx="8" ry="6" fill="#fff4e2"/></g>` : pose === 'paw' ? `<ellipse cx="90" cy="70" rx="8" ry="7" fill="#fff4e2"/>` : '';
      return `<svg class="art art-cat art-pose-${pose} wr-fb" viewBox="0 0 120 120" width="${s}" height="${s}"><g stroke="${OL}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <path class="art-tail" d="M88 100q24-4 18-26q-4-10-10-4" fill="none" stroke-width="7" stroke="${OL}"/><path d="M88 100q24-4 18-26q-4-10-10-4" fill="none" stroke-width="3.5" stroke="#e8964a"/>
        <ellipse class="art-body" cx="60" cy="96" rx="30" ry="19" fill="#fff4e2"/>
        <g class="art-ears"><path d="M30 50L33 20L54 36Z" fill="#e8964a"/><path d="M90 50L87 20L66 36Z" fill="#5a3b2c"/></g>
        <circle cx="60" cy="58" r="31" fill="#fff4e2"/>
        <path d="M33 44q8-16 26-17q-2 14-14 20q-6 2-12-3z" fill="#e8964a" stroke="none"/><path d="M70 29q16 4 19 20q-10 2-18-8z" fill="#5a3b2c" stroke="none"/>
        <g class="art-eyes">${eyes}</g>
        <path d="M57 65h6l-3 3.5z" fill="#f29aa6" stroke-width="1.5"/><path d="M60 68.5q-3 5-7 3M60 68.5q3 5 7 3" fill="none" stroke-width="2"/>
        <ellipse cx="41" cy="68" rx="5" ry="3" fill="#f4a3a8" opacity=".6" stroke="none"/><ellipse cx="79" cy="68" rx="5" ry="3" fill="#f4a3a8" opacity=".6" stroke="none"/>
        ${paws}${sleep ? '<text x="88" y="30" font-size="16" fill="#fff" stroke="none" font-family="sans-serif">z</text>' : ''}</g></svg>`;
    },
    miso(pose = 'idle', o = {}) {
      // placeholder Miso: grey tabby, reuses the cat placeholder with grey fur
      return FB.cat(pose === 'bath' ? 'sleep' : pose, o).replace('art-cat', 'art-miso').replace(/#fff4e2/g, '#b9b4ae').replace(/#e8964a/g, '#8d8780').replace(/#5a3b2c/g, '#6f6a64');
    },
    mood(key = 'calm', o = {}) {
      const s = o.size || 64;
      const m = { love: 'M22 38q10 10 20 0', cosy: 'M24 38q8 6 16 0', calm: 'M25 39q7 3 14 0', curious: 'M27 40a5 5 0 1 0 10 0a5 5 0 1 0-10 0', meh: 'M24 40h16', nope: 'M24 42q8-7 16 0' }[key] || 'M24 40h16';
      const eyes = key === 'love' ? `<path d="M19 27l4 4 4-4a2.5 2.5 0 0 0-4-3a2.5 2.5 0 0 0-4 3zM37 27l4 4 4-4a2.5 2.5 0 0 0-4-3a2.5 2.5 0 0 0-4 3z" fill="#e0457a"/>` : key === 'cosy' || key === 'calm' ? `<path d="M19 29q4 3 8 0M37 29q4 3 8 0" fill="none"/>` : key === 'nope' ? `<path d="M19 25l7 4-7 4M45 25l-7 4 7 4" fill="none"/>` : `<circle cx="23" cy="29" r="3" fill="#2b1d16"/><circle cx="41" cy="29" r="3" fill="#2b1d16"/>`;
      return `<svg class="art art-mood art-pose-${key} wr-fb" viewBox="0 0 64 64" width="${s}" height="${s}"><g stroke="${OL}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 22L12 4L26 14Z" fill="#e8964a"/><path d="M54 22L52 4L38 14Z" fill="#5a3b2c"/><circle cx="32" cy="34" r="24" fill="#fff4e2"/>${eyes}<path d="${m}" fill="none"/><ellipse cx="17" cy="38" rx="4" ry="2.5" fill="#f4a3a8" opacity=".6" stroke="none"/><ellipse cx="47" cy="38" rx="4" ry="2.5" fill="#f4a3a8" opacity=".6" stroke="none"/></g></svg>`;
    },
    cup(o = {}) {
      const s = o.size || 80, c = o.liquor || '#b5532f', lv = Math.max(0, Math.min(1, o.level ?? 0.8));
      const top = 36 + (1 - lv) * 30;
      return `<svg class="art art-cup wr-fb" viewBox="0 0 80 80" width="${s}" height="${s}"><g stroke="${OL}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        ${o.steam ? '<g class="art-steam" fill="none" stroke="#fff" opacity=".7"><path d="M30 26q-4-6 0-10t0-10"/><path d="M44 26q-4-6 0-10t0-10"/></g>' : ''}
        <path d="M60 42q12 0 12 9t-14 9" fill="none"/><path d="M14 34h48l-4 28q-2 8-10 8H28q-8 0-10-8z" fill="#fbf5ea"/>
        <clipPath id="wrc${s}${c.slice(1)}"><path d="M15.5 35.5h45l-4 26q-2 7-9 7H29q-7 0-9-7z"/></clipPath>
        <rect class="art-liquid" x="10" y="${top}" width="60" height="40" fill="${c}" clip-path="url(#wrc${s}${c.slice(1)})" stroke="none"/>
        <path d="M14 34h48l-4 28q-2 8-10 8H28q-8 0-10-8z" fill="none"/><ellipse cx="38" cy="73" rx="26" ry="3" fill="#f3e8d4"/></g></svg>`;
    },
    paw(o = {}) {
      const s = o.size || 20, f = o.filled ? '#e0457a' : 'none', st = o.filled ? '#3a2a20' : 'currentColor';
      return `<svg class="art art-paw wr-fb" viewBox="0 0 24 24" width="${s}" height="${s}"><g fill="${f}" stroke="${st}" stroke-width="1.8"><ellipse cx="12" cy="16" rx="5.5" ry="4.5"/><circle cx="5.5" cy="10" r="2.3"/><circle cx="9.5" cy="6" r="2.3"/><circle cx="14.5" cy="6" r="2.3"/><circle cx="18.5" cy="10" r="2.3"/></g></svg>`;
    },
    icon(name, o = {}) { return ownIcon(name, o.size || 24); },
  };
  function art(kind, a, b) {
    const A = window.Art;
    try { if (A && typeof A[kind] === 'function') { const s = A[kind](a, b); if (s && String(s).indexOf('<svg') >= 0) return s; } } catch (_) {}
    return (FB[kind] || FB.miso)(a, b);
  }
  const cat = (pose, size) => art('cat', pose, { size });
  // Miso, the second cat (grey tabby). Falls back to a simple placeholder if the art is missing.
  const miso = (pose, size) => {
    const A = window.Art;
    if (A && typeof A.miso === 'function') return art('miso', pose, { size });
    return FB.miso(pose, { size });
  };
  const mood = (key, size) => art('mood', key, { size });
  const cup = (o) => art('cup', o);
  const paw = (filled, size = 18) => art('paw', { filled, size });
  // icons: prefer Art.icon, else a hand-drawn line icon in the same style
  const ICON_ALIASES = { taste: ['cup'], aroma: ['herbal'], look: ['sparkle'], cosy: ['moon'], again: ['restore'], home: ['home'], together: ['together'], out: ['walk', 'out'], work: ['work'], replay: ['restore'], flame: ['flame'] };
  function icon(name, size = 24, color) {
    const A = window.Art;
    if (A && typeof A.icon === 'function' && Array.isArray(A.icons)) {
      for (const n of ICON_ALIASES[name] || [name]) {
        if (!A.icons.includes(n)) continue;
        try { const s = A.icon(n, { size, color }); if (s && String(s).indexOf('<svg') >= 0) return s; } catch (_) {}
      }
    }
    return ownIcon(name, size);
  }
  function ownIcon(name, s) {
    const P = {
      play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
      close: '<path d="M6 6l12 12M18 6L6 18"/>',
      share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M6 11H5a1 1 0 0 0-1 1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1h-1"/>',
      replay: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/>',
      heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="#e0457a"/>',
      home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6 10v9.5h12V10" fill="#f6e2c4"/><path d="M10 19.5v-5h4v5"/>',
      together: '<path d="M9 18s-5-3-5-7a3 3 0 0 1 5-2 3 3 0 0 1 5 2c0 4-5 7-5 7z" fill="#e0457a"/><path d="M15 15.5s3.8-2.3 3.8-5.3a2.3 2.3 0 0 0-3.8-1.6" fill="none"/>',
      out: '<circle cx="13" cy="4.5" r="2"/><path d="M11 21l2-6-3-3 1.5-4.5L15 10l3 1M10 12l-3 1-1 3M13 15l3 6"/>',
      work: '<rect x="5" y="5" width="14" height="10" rx="1.5" fill="#dfe9f0"/><path d="M3 18.5h18"/>',
      taste: '<path d="M7 3v6a3 3 0 0 0 3 3v9M10 3v6M13 3v6a3 3 0 0 1-3 3"/><path d="M17 3c2 0 3 2.5 3 5.5S19 12 17 12v9" />',
      aroma: '<circle cx="12" cy="10" r="2.5" fill="#f6b23c"/><path d="M12 7.5c-1-3 2-4.5 2.5-2.3M14.5 10c3-1 4.5 2 2.3 2.5M12 12.5c1 3-2 4.5-2.5 2.3M9.5 10c-3 1-4.5-2-2.3-2.5" fill="#f4a3a8"/><path d="M12 15v6M12 19c-2-2-4-2-5-1"/>',
      look: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" fill="#8cc63f"/>',
      cosy: '<path d="M5 4h14v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#e0457a"/><path d="M8 12v8l3-2 3 2v-8" fill="#c92a5c"/><path d="M5 7h14"/>',
      again: '<path d="M17 4l3 3-3 3"/><path d="M4 12a5 5 0 0 1 5-5h11M7 20l-3-3 3-3"/><path d="M20 12a5 5 0 0 1-5 5H4"/>',
      leaf: '<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z" fill="#8cc63f"/><path d="M5 19c4-5 8-9 11-11"/>',
      teabag: '<path d="M12 2v6"/><path d="M7 9h10l1 10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#f3e8d4"/><rect x="9" y="12" width="6" height="5" rx="1" fill="#8cc63f"/>',
      camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/>',
      pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z" fill="#f6b23c"/><path d="M14 6l4 4"/>',
      flame: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 3 2 7 6 7 11 0 3-2 6-5 6z" fill="#f6b23c"/>',
      milk: '<path d="M9 3h6v3l2 3v12H7V9l2-3z" fill="#fff"/><path d="M7 13h10"/>',
      paw: '<ellipse cx="12" cy="16" rx="5" ry="4" fill="#e0457a"/><circle cx="6" cy="10" r="2"/><circle cx="10" cy="6.5" r="2"/><circle cx="14" cy="6.5" r="2"/><circle cx="18" cy="10" r="2"/>',
      star: '<path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.2 6.6 19.2l1.3-6-4.5-4 6-.6z" fill="#f0c66b"/>',
      calendar: '<rect x="4" y="5" width="16" height="15" rx="2" fill="#fff"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    };
    return `<svg class="wr-ico wr-ico-${name}" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${OL}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.leaf}</svg>`;
  }
  function paws(score, size = 16) {
    let h = '';
    for (let i = 1; i <= 5; i++) h += `<i class="wr-paw ${score >= i - 0.25 ? 'on' : score >= i - 0.75 ? 'half' : ''}">${paw(score >= i - 0.75, size)}</i>`;
    return `<span class="wr-paws">${h}</span>`;
  }
  function thumb(e, cls = 'wr-thumb') {
    return e.photo
      ? `<span class="${cls} has-photo" style="background-image:url('${e.photo}')"></span>`
      : `<span class="${cls}" style="--liq:${liquor(e.type)}">${cup({ liquor: liquor(e.type), level: 0.78, size: 64 })}</span>`;
  }
  // small hand-drawn sparkle / star (white, as on the box lid)
  const star4 = (s = 14, c = '#fff') => `<svg class="wr-star" viewBox="0 0 20 20" width="${s}" height="${s}"><path d="M10 1.5c.6 4.6 2.6 7.6 8.5 8.5-5.9.9-7.9 3.9-8.5 8.5-.6-4.6-2.6-7.6-8.5-8.5 5.9-.9 7.9-3.9 8.5-8.5z" fill="${c}"/></svg>`;

  /* ---------------- data ---------------- */
  function compute(state) {
    state = state || {};
    const name = (state.name && String(state.name).trim()) || '';
    const all = Object.values(state.entries || {}).filter((e) => e && +e.day >= 1)
      .map((e) => ({ ...e, day: +e.day, ratings: e.ratings || {} })).sort((a, b) => a.day - b.day);
    all.forEach((e) => { e._o = overall(e); });
    const rated = all.filter((e) => e._o > 0)
      .sort((a, b) => b._o - a._o || (+b.ratings.taste || 0) - (+a.ratings.taste || 0) || a.day - b.day);
    const avg = rated.length ? rated.reduce((a, e) => a + e._o, 0) / rated.length : 0;
    const loved = rated.filter((e) => e._o >= 4.5).length;
    let pawsGiven = 0;
    all.forEach((e) => CATS.forEach((c) => { pawsGiven += +e.ratings[c.k] || 0; }));
    const photos = all.filter((e) => e.photo).length;
    // longest run of consecutive days
    let streak = 0, run = 0, prev = -9;
    all.forEach((e) => { run = e.day === prev + 1 ? run + 1 : 1; prev = e.day; streak = Math.max(streak, run); });
    // types
    const typeMap = {};
    all.forEach((e) => { const t = LIQUOR[e.type] ? e.type : (e.type ? 'Other' : ''); if (!t) return; (typeMap[t] ||= { type: t, n: 0, sum: 0, rn: 0 }).n++; if (e._o) { typeMap[t].sum += e._o; typeMap[t].rn++; } });
    const types = Object.values(typeMap).map((t) => ({ ...t, avg: t.rn ? t.sum / t.rn : 0 })).sort((a, b) => b.n - a.n);
    const minN = all.length >= 6 ? 2 : 1;
    const fav = [...types].filter((t) => t.rn >= minN).sort((a, b) => b.avg - a.avg || b.n - a.n)[0] || null;
    const count = (key, labels) => {
      const c = {};
      all.forEach((e) => { if (labels[e[key]]) c[e[key]] = (c[e[key]] || 0) + 1; });
      return Object.entries(c).map(([k, n]) => ({ key: k, n, label: labels[k] })).sort((a, b) => b.n - a.n);
    };
    const moods = count('mood', MOODS);
    const places = count('where', PLACES);
    const second = { shared: 0, both: 0, saved: 0 };
    all.forEach((e) => { if (e.second in second) second[e.second]++; });
    const secondTotal = second.shared + second.both + second.saved;
    const milk = all.filter((e) => e.milk === 'yes').length;
    // category winners: the top score wins; among ties prefer a tea that hasn't won yet (more variety)
    const used = new Set();
    const champs = CATS.map((c) => {
      const list = rated.filter((e) => +e.ratings[c.k] > 0).sort((a, b) => (+b.ratings[c.k] - +a.ratings[c.k]) || (b._o - a._o) || a.day - b.day);
      if (!list.length) return null;
      const max = +list[0].ratings[c.k];
      const best = list.find((e) => +e.ratings[c.k] === max && !used.has(e.day)) || list[0];
      used.add(best.day);
      return { ...c, e: best, score: +best.ratings[c.k] };
    }).filter(Boolean);
    const flop = rated.length >= 4 ? rated[rated.length - 1] : null;
    // a memory: prefer a well-rated tea with a note of a nice length
    const noted = all.filter((e) => e.notes && String(e.notes).trim().length >= 6);
    const scoreNote = (e) => { const L = String(e.notes).trim().length; return e._o * 1.2 + (L >= 30 && L <= 170 ? 4 : L >= 15 ? 2 : L > 170 ? 1.5 : 0); };
    const qe = noted.sort((a, b) => scoreNote(b) - scoreNote(a) || a.day - b.day)[0] || null;
    let quote = null;
    if (qe) {
      let txt = String(qe.notes).trim().replace(/\s+/g, ' ');
      if (txt.length > 170) txt = txt.slice(0, 165).replace(/\s+\S*$/, '') + '…';
      quote = { e: qe, text: txt };
    }
    const now = (Wrapped.now ? Wrapped.now() : new Date());
    const final = all.length >= 24 && now >= new Date(YEAR, 11, 24);
    return { name, all, rated, count: all.length, avg, loved, pawsGiven, photos, streak, types, fav, moods, places, second, secondTotal, milk, champs, flop, quote, final, top5: rated.slice(0, 5), byDay: Object.fromEntries(all.map((e) => [e.day, e])) };
  }
  const possessive = (n) => (n ? (/s$/i.test(n) ? `${n}'` : `${n}'s`) : 'Your');

  /* =====================================================================
     PAGE
     ===================================================================== */
  function renderPage(container, state, opts = {}) {
    if (!container) return;
    if (container.__wrCleanup) container.__wrCleanup();
    const D = compute(state);
    const cleanups = [];
    container.__wrCleanup = () => cleanups.forEach((f) => { try { f(); } catch (_) {} });
    container.innerHTML = '';
    const page = el(`<div class="wr-page"></div>`);
    container.appendChild(page);

    if (!D.count) {
      page.innerHTML = `
        <section class="wr-empty">
          <div class="wr-empty-scene">
            <div class="wr-moon"></div>
            <div class="wr-empty-miso wr-a">${miso('sleep', 150)}</div>
            <div class="wr-empty-cat wr-a">${cat('sleep', 120)}</div>
            <div class="wr-zzz"><i>z</i><i>z</i><i>Z</i></div>
            <div class="wr-blanket"></div>
          </div>
          <h2 class="wr-h2 wr-a">No teas yet</h2>
          <p class="wr-a">Mochi and Miso are napping until your first cup. Rate today's tea and your list starts here, one door at a time.</p>
          <button type="button" class="wr-empty-go wr-a">Open today's door</button>
        </section>`;
      const go = page.querySelector('.wr-empty-go');
      M.pressable(go, null);
      go.addEventListener('click', () => { opts.onOpenCalendar && opts.onOpenCalendar(); });
      const items = page.querySelectorAll('.wr-a');
      items.forEach((n, i) => enter(n, { y: 30, o: 0, s: 0.9 }, { ...POP, delay: 80 + i * 70 }));
      return;
    }

    const top3 = D.rated.slice(0, 3);
    const nm = D.name;
    const facts = buildFacts(D);
    page.innerHTML = `
      <section class="wr-hero">
        <div class="wr-hero-sky">${[...Array(9)].map((_, i) => `<span class="wr-hs" style="--i:${i}">${star4(8 + (i % 3) * 3)}</span>`).join('')}</div>
        <div class="wr-hero-scene">
          <div class="wr-hero-cat wr-a" data-in="pop">${cat('happy', 118)}</div>
          <div class="wr-hero-cup wr-a" data-in="drop">${cup({ liquor: liquor((D.fav && D.fav.type) || 'Rooibos'), level: 0.85, size: 96, steam: true })}</div>
          <div class="wr-hero-miso wr-a" data-in="pop">${miso('hold', 132)}</div>
        </div>
        <div class="wr-eyebrow wr-a" data-in="rise">${D.count} of 24 tasted</div>
        <h1 class="wr-title wr-a" data-in="rise"><span class="wr-hand">${esc(possessive(nm))}</span><span class="wr-foil">Teas</span></h1>
        <p class="wr-sub wr-a" data-in="rise">Your favourites so far. Tap any tea to see or change your rating.</p>
      </section>

      <section class="wr-stats">
        ${stat('cups', D.count, 0, D.count === 1 ? 'cup brewed' : 'cups brewed', cup({ liquor: '#b5532f', level: 0.8, size: 34 }))}
        ${stat('avg', D.avg, 1, 'out of 5 on average', paw(true, 30))}
        ${stat('loved', D.loved, 0, 'loved (4.5+)', icon('heart', 30))}
        ${stat('kinds', new Set(D.all.map((e) => e.type).filter(Boolean)).size, 0, 'kinds of tea tried', icon('leaf', 30))}
      </section>

      ${lidCard(D)}

      ${D.rated.length >= 3 ? `<section class="wr-sec wr-podium-sec">
        <h3 class="wr-h3">The podium</h3>
        <div class="wr-podium">${[top3[1], top3[0], top3[2]].map((e) => {
          if (!e) return '<div class="wr-pod wr-pod-empty"></div>';
          const r = top3.indexOf(e) + 1;
          return `<div class="wr-pod wr-pod-${r}" data-day="${e.day}">
            <div class="wr-pod-pic wr-a">${thumb(e, 'wr-pod-img')}<span class="wr-medal wr-medal-${r}">${r}</span></div>
            <div class="wr-pod-name">${esc(teaName(e))}</div>
            <div class="wr-pod-block wr-a"><span>${fmt(e._o)}</span>${paw(true, 14)}</div>
          </div>`;
        }).join('')}</div></section>` : ''}

      ${D.champs.length && D.rated.length >= 3 ? `<section class="wr-sec">
        <h3 class="wr-h3">Category winners</h3>
        <div class="wr-champs">${D.champs.map((c, i) => `
          <button type="button" class="wr-champ wr-a ${i === D.champs.length - 1 && D.champs.length % 2 ? 'wide' : ''}" data-day="${c.e.day}" data-in="${i % 2 ? 'right' : 'left'}">
            <span class="wr-rosette">${rosette(c.icon, 46)}</span>
            <span class="wr-champ-t">${c.title}</span>
            <span class="wr-champ-n">${esc(teaName(c.e))}</span>
            <span class="wr-champ-d">Day ${c.e.day} · ${paws(c.score, 13)}</span>
          </button>`).join('')}</div></section>` : ''}

      ${facts.length && D.count >= 3 ? `<section class="wr-sec wr-facts-sec">
        <h3 class="wr-h3">Little facts</h3>
        <ul class="wr-facts">${facts.map((f) => `<li class="wr-fact wr-a" data-in="right" ${f.day ? `data-day="${f.day}"` : ''}><span class="wr-fact-ico">${f.ico}</span><span>${f.html}</span></li>`).join('')}</ul></section>` : ''}

      ${D.quote ? `<section class="wr-note wr-a" data-in="tilt" data-day="${D.quote.e.day}">
        <span class="wr-tape"></span>
        <p class="wr-note-q">&ldquo;${esc(D.quote.text)}&rdquo;</p>
        <p class="wr-note-by">you, about ${esc(teaName(D.quote.e))}, day ${D.quote.e.day}</p>
        <span class="wr-note-cat">${cat('sleep', 70)}</span>
      </section>` : ''}

      ${D.rated.length ? `<section class="wr-sec">
        <h3 class="wr-h3">Full ranking</h3>
        <ol class="wr-rank">${D.rated.map((e, i) => `
          <li class="wr-rank-row wr-a" data-day="${e.day}" data-in="row">
            <span class="wr-rank-n">${i + 1}</span>${thumb(e, 'wr-rank-img')}
            <span class="wr-rank-info"><b>${esc(teaName(e))}</b><small>Day ${e.day}${e.type ? ' · ' + esc(e.type) : ''}${e.mood && MOODS[e.mood] ? ' · ' + MOODS[e.mood] : ''}</small></span>
            <span class="wr-rank-sc">${fmt(e._o)}${paw(true, 14)}</span>
          </li>`).join('')}</ol>
        ${D.all.length > D.rated.length ? `<p class="wr-muted">${plural(D.all.length - D.rated.length, 'tea')} still waiting for a rating.</p>` : ''}
      </section>` : ''}
      <div class="wr-tabspace"></div>`;

    // taps
    page.querySelectorAll('[data-day]').forEach((n) => {
      M.pressable(n, 'tap');
      n.addEventListener('click', () => { opts.onOpenDay && opts.onOpenDay(+n.dataset.day); });
    });

    // entrances: hero now, the rest as it scrolls into view
    const hero = page.querySelector('.wr-hero');
    animateIn(hero, 60);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
      // reveal when visible, and also anything she already scrolled past
      ents.forEach((en) => { if (en.isIntersecting || en.boundingClientRect.top < 0) { io.unobserve(en.target); animateIn(en.target, 0); } });
    }, { threshold: 0, rootMargin: '0px 0px -4% 0px' }) : null;
    page.querySelectorAll('.wr-stats, .wr-lid, .wr-sec, .wr-note').forEach((s) => {
      prepIn(s);
      if (io) io.observe(s); else animateIn(s, 0);
    });
    if (io) cleanups.push(() => io.disconnect());
  }

  function stat(kind, value, dec, label, ico) {
    return `<div class="wr-stat wr-a wr-stat-${kind}" data-in="flip"><span class="wr-stat-ico">${ico}</span><b class="wr-count" data-to="${value}" data-dec="${dec}">${dec ? (0).toFixed(dec) : 0}</b><span class="wr-stat-l">${label}</span></div>`;
  }
  function rosette(ic, s = 46) {
    return `<svg class="wr-ros" viewBox="0 0 60 60" width="${s}" height="${s}"><g stroke="${OL}" stroke-width="2" stroke-linejoin="round"><path d="M20 38l-6 20 8-4 5 6 4-18zM40 38l6 20-8-4-5 6-4-18z" fill="#c92a5c"/>
      <path d="M30 4l4.6 3.4 5.7-.3 2.3 5.2 5.2 2.3-.3 5.7L51 24.9l-3.4 4.6.3 5.7-5.2 2.3-2.3 5.2-5.7-.3L30 45.8l-4.6-3.4-5.7.3-2.3-5.2-5.2-2.3.3-5.7L9 24.9l3.4-4.6-.3-5.7 5.2-2.3 2.3-5.2 5.7.3z" fill="#f0c66b"/>
      <circle cx="30" cy="25" r="13" fill="#fbf5ea"/></g>${nest(icon(ic, 18, OL), 21, 16, 18, 18, `style="color:${OL}"`)}</svg>`;
  }

  function lidCard(D) {
    const rows = [0, 1, 2, 3, 4].map((i) => {
      const e = D.top5[i];
      return e
        ? `<li data-day="${e.day}" class="wr-lid-row"><span class="wr-lid-n">${i + 1}.</span><span class="wr-lid-name">${esc(teaName(e))}</span><span class="wr-lid-sc">${fmt(e._o)}</span></li>`
        : `<li class="wr-lid-row blank"><span class="wr-lid-n">${i + 1}.</span><span class="wr-lid-name"></span></li>`;
    }).join('');
    const stars = [[6, 10, 16], [92, 6, 12], [3, 52, 11], [96, 44, 15], [8, 92, 13], [90, 90, 11], [50, 2, 10], [48, 97, 12], [97, 72, 9], [2, 30, 9]];
    return `<section class="wr-lid wr-a" data-in="tilt">
      <div class="wr-lid-frame">
        ${stars.map(([x, y, s], i) => `<span class="wr-lid-star" style="left:${x}%;top:${y}%;--d:${i * 0.37}s">${star4(s)}</span>`).join('')}
        <div class="wr-lid-card">
          <h3 class="wr-lid-title">My top blends</h3>
          <ol class="wr-lid-list">${rows}</ol>
          <span class="wr-lid-mochi">${cat('peek', 74)}</span>
        </div>
      </div>
    </section>`;
  }

  function buildFacts(D) {
    const f = [];
    if (D.fav) f.push({ ico: `<span class="wr-dot" style="--c:${liquor(D.fav.type)}">${icon('leaf', 22)}</span>`, html: `Your favourite kind is <b>${esc(D.fav.type)}</b>, ${fmt(D.fav.avg)} out of 5 on average over ${plural(D.fav.n, 'cup')}.` });
    if (D.moods[0]) f.push({ ico: mood(D.moods[0].key, 34), html: `Most common feeling: <b>${D.moods[0].label.toLowerCase()}</b> (${D.moods[0].n}×).` });
    if (D.places[0]) {
      const p = D.places[0];
      const where = { home: 'at your place', together: 'together', out: 'on the go', work: 'at work' }[p.key];
      f.push({ ico: icon(p.key, 26), html: `Most cups were drunk <b>${where}</b> (${p.n}×).` });
    }
    if (D.second.shared) f.push({ ico: icon('heart', 26), html: `You shared the second tea bag <b>${plural(D.second.shared, 'time')}</b>.` });
    if (D.streak >= 3) f.push({ ico: icon('flame', 26), html: `Longest streak: <b>${D.streak} days</b> in a row without missing a door.` });
    if (D.photos) f.push({ ico: icon('camera', 26), html: `<b>${plural(D.photos, 'photo')}</b> of pretty cups.` });
    if (D.milk) f.push({ ico: icon('milk', 26), html: `<b>${plural(D.milk, 'cup')}</b> with a splash of milk.` });
    if (D.flop) f.push({ ico: misoFace(), html: `The one to forget: <b>${esc(teaName(D.flop))}</b> (${fmt(D.flop._o)} out of 5). Miso agrees.`, day: D.flop.day });
    return f;
  }
  function misoFace() { return `<span class="wr-mini-miso">${miso('unimpressed', 40)}</span>`; }

  // entrance choreography for a section
  function prepIn(sec) {
    sec.querySelectorAll('.wr-a').forEach((n) => { n.style.opacity = '0'; });
    if (sec.classList.contains('wr-a')) sec.style.opacity = '0';
    sec.querySelectorAll('.wr-pod-block').forEach((b) => { b.style.transform = 'scaleY(0)'; });
  }
  function animateIn(sec, base) {
    const list = [...(sec.classList.contains('wr-a') ? [sec] : []), ...sec.querySelectorAll('.wr-a')];
    let i = 0;
    list.forEach((n) => {
      const kind = n.dataset.in || (n.classList.contains('wr-pod-block') ? 'grow' : 'rise');
      const delay = base + i++ * (kind === 'row' ? 38 : 55);
      if (kind === 'grow') {
        n.style.transformOrigin = '50% 100%';
        M.set(n, { sy: 0.02, o: 1 });
        M.to(n, { sy: 1 }, { k: 200, d: 15, delay: delay + 80 });
        return;
      }
      const from = {
        rise: { y: 28, o: 0 }, pop: { s: 0.4, o: 0, y: 20 }, drop: { y: -60, o: 0, r: -12 },
        left: { x: -50, o: 0, r: -3 }, right: { x: 50, o: 0, r: 3 }, row: { x: 36, o: 0 },
        tilt: { y: 50, r: -5, o: 0, s: 0.94 }, flip: { y: 30, s: 0.7, o: 0, r: -6 },
      }[kind] || { y: 24, o: 0 };
      const sp = kind === 'pop' || kind === 'drop' || kind === 'flip' ? POP : kind === 'row' ? SNAP : kind === 'tilt' ? { k: 150, d: 16 } : CARD;
      M.set(n, { x: 0, y: 0, s: 1, r: 0, o: 1, ...from });
      setTimeout(() => {
        M.to(n, { x: 0, y: 0, s: 1, r: 0, o: 1 }, sp);
        if (n.classList.contains('wr-stat')) countUp(n.querySelector('.wr-count'), 120);
      }, delay);
    });
    sec.querySelectorAll('.wr-lid-row').forEach((r, j) => {
      M.set(r, { x: -16, o: 0 });
      M.to(r, { x: 0, o: 1 }, { ...SNAP, delay: base + 380 + j * 90 });
    });
    if (sec.classList.contains('wr-lid')) setTimeout(() => sfx('paper'), base + 150);
  }
  function countUp(node, delay = 0) {
    if (!node) return;
    const to = +node.dataset.to || 0, dec = +node.dataset.dec || 0;
    M.animate({ from: 0, to, k: 60, d: 16, delay, onUpdate: (v) => { node.textContent = Math.max(0, v).toFixed(dec); } })
      .finished.then(() => { node.textContent = to.toFixed(dec); M.boing(node, 0.14); });
  }

  function nest(svg, x, y, w, h, extra = '') {
    return String(svg).replace(/^\s*<svg\b([^>]*)>/, (m, attrs) => `<svg${attrs.replace(/\s(width|height|x|y|style)="[^"]*"/g, '')} x="${x}" y="${y}" width="${w}" height="${h}" overflow="visible" ${extra}>`);
  }

  const Wrapped = {
    renderPage, overall, compute,
    now: null,
  };
  window.Wrapped = Wrapped;
})();
