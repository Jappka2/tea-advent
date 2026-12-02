/* Art: original character art + icon set as SVG markup strings.
 * Mochi (calico cat) and Miso (grey tabby), mood faces, icons, rating paws, teacups, deco.
 * Every function returns a string; idle life (blink, breathe, tail, ears, steam) runs from css/art.css.
 */
'use strict';
(function () {
  /* ---------- palette (from the guide) ---------- */
  const C = {
    ink: '#3a2a20', cream: '#fff4e2', orange: '#e8964a', cocoa: '#5a3b2c', pink: '#f29aa6',
    eye: '#2b1d16', blush: '#f4a3a8', shade: '#efd9bb', mouth: '#7a2e33',
    yuzu: '#f6b23c', yuzuDark: '#e0962a', leaf: '#6fae4a',
    boxPink: '#e0457a', boxPinkD: '#c92a5c', berry: '#b8322a',
    gold: '#f0c66b', goldM: '#d9a441', goldD: '#b8892a',
    card: '#fbf5ea', card2: '#f3e8d4', green: '#8cc63f', pine: '#16352b',
    porcelain: '#fffaf1', porcelainShade: '#f0e2cb', wood: '#d49a5e', woodDark: '#a8703f',
  };
  const LIQUOR = { rooibos: '#b5532f', herbal: '#c9a640', fruit: '#c92a5c', other: '#8a5a3a' };
  const SW = 2.5; // outline width in viewBox units (120-unit characters)

  let uid = 0;
  const salt = Math.random().toString(36).slice(2, 6);
  const nid = () => 'art' + salt + (++uid).toString(36);
  const r2 = (n) => Math.round(n * 100) / 100;
  const rnd = (a, b) => r2(a + Math.random() * (b - a));

  /* per-instance random timings so a page full of characters never blinks in sync */
  function lifeStyle() {
    return `--art-blink:${rnd(3.2, 6)}s;--art-blink-delay:${rnd(-6, 0)}s;` +
      `--art-blink-name:${Math.random() < 0.3 ? 'art-blink2' : 'art-blink'};` +
      `--art-breathe:${rnd(3.2, 4.4)}s;--art-breathe-delay:${rnd(-4, 0)}s;` +
      `--art-twitch:${rnd(5, 9)}s;--art-twitch-delay:${rnd(-8, 0)}s;--art-swish:${rnd(2.8, 3.8)}s`;
  }

  function svg(kind, pose, vb, size, inner, opts = {}) {
    const p = vb.split(' ').map(Number);
    const w = p[2], h = p[3];
    const W = size ? size : w, H = size ? r2(size * h / w) : h;
    const cls = `art art-${kind}${pose ? ' art-pose-' + pose : ''}${opts.cls ? ' ' + opts.cls : ''}`;
    const style = [opts.life ? lifeStyle() : '', opts.style || ''].filter(Boolean).join(';');
    return `<svg class="${cls}" viewBox="${vb}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"${style ? ` style="${style}"` : ''}>${inner}</svg>`;
  }

  /* outlined "tube" (limbs, tails, handles): ink band + colour core */
  function tube(d, color, w = 6, o = {}) {
    const sw = o.sw ?? SW;
    const cap = o.cap || 'round';
    return `<g fill="none" stroke-linecap="${cap}" stroke-linejoin="round"${o.cls ? ` class="${o.cls}"` : ''}${o.style ? ` style="${o.style}"` : ''}>` +
      `<path d="${d}" stroke="${C.ink}" stroke-width="${w + sw * 2}"/><path d="${d}" stroke="${color}" stroke-width="${w}"/></g>`;
  }
  const S = (sw = SW) => `stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;

  /* ---------- little shared shapes ---------- */
  const HEART = 'M0,6 C-5,2.6 -8,-0.4 -8,-3.4 C-8,-6.2 -5.9,-8 -3.8,-8 C-2.2,-8 -0.8,-7 0,-5.6 C0.8,-7 2.2,-8 3.8,-8 C5.9,-8 8,-6.2 8,-3.4 C8,-0.4 5,2.6 0,6 Z';
  function heart(x, y, s = 1, o = {}) {
    const fill = o.fill || C.boxPink;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g${o.cls ? ` class="${o.cls}"` : ''}${o.style ? ` style="${o.style}"` : ''}>` +
      `<path d="${HEART}" fill="${fill}" ${S(r2((o.sw || 2) / s))}/>` +
      `<ellipse cx="-3.6" cy="-4" rx="1.6" ry="1.1" fill="#fff" opacity=".7" transform="rotate(-30 -3.6 -4)"/></g></g>`;
  }
  const STAR4 = 'M0,-10 C1.2,-3 3,-1.2 10,0 C3,1.2 1.2,3 0,10 C-1.2,3 -3,1.2 -10,0 C-3,-1.2 -1.2,-3 0,-10 Z';
  function sparkle(x, y, s = 1, o = {}) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><g${o.cls ? ` class="${o.cls}"` : ''}${o.style ? ` style="${o.style}"` : ''}>` +
      `<path d="${STAR4}" fill="${o.fill || C.gold}" ${S(r2((o.sw || 1.6) / s))}/></g></g>`;
  }
  /* a "z" for sleeping, outlined so it reads on pine and on cream */
  function zee(x, y, s, delay) {
    const d = 'M-3.5,-3.5 H3.5 L-3.5,3.5 H3.5';
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="art-zz" style="animation-delay:${delay}s">` +
      `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${r2(4.6 / s * s)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${C.card}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
  }
  function zees(x, y) {
    return `<g class="art-z">${zee(x, y, 1, 0)}${zee(x + 9, y - 10, 1.25, -1)}${zee(x + 20, y - 22, 1.5, -2)}</g>`;
  }
  function floatingHearts(pts) {
    return `<g class="art-hearts">${pts.map((p, i) => heart(p[0], p[1], p[2], { cls: 'art-float', style: `animation-delay:${-i * 0.9}s` })).join('')}</g>`;
  }
  function sparkles(pts) {
    return `<g class="art-sparkles">${pts.map((p, i) => sparkle(p[0], p[1], p[2], { cls: 'art-twinkle', style: `animation-delay:${-i * 0.6}s` })).join('')}</g>`;
  }
  const ground = (cx, cy, rx) => `<ellipse class="art-ground" cx="${cx}" cy="${cy}" rx="${rx}" ry="3.6" fill="${C.ink}" opacity=".14"/>`;

  /* ---------- coats: both cats share one skeleton, the coat decides colours + markings ---------- */
  const COATS = {
    mochi: { name: 'mochi', fur: C.cream, earL: C.orange, earR: C.cocoa, shade: C.shade, lid: C.cream, tail: C.orange, tip: C.cocoa, sock: C.cream, iris: null, tabby: false, chubby: false, defEyes: 'open' },
    miso: { name: 'miso', fur: '#9aa0a8', earL: '#9aa0a8', earR: '#9aa0a8', shade: '#7f8690', lid: '#9aa0a8', tail: '#9aa0a8', tip: '#6f7680', stripe: '#6f7680', white: '#fbf7f0', sock: '#fbf7f0', iris: '#c8c24e', irisRing: '#8c9232', tabby: true, chubby: true, defEyes: 'half' },
  };

  /* ---------- eyes (local coords 0,0) ---------- */
  function eyeShape(type, side, k = COATS.mochi) {
    const E = C.eye;
    const hl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
    const iris = (rx, ry, prx, pry) => `<ellipse rx="${rx}" ry="${ry}" fill="${k.iris}" stroke="${k.irisRing}" stroke-width="1.1"/><ellipse rx="${prx}" ry="${pry}" fill="${E}"/>`;
    switch (type) {
      case 'open':
        if (k.iris) return iris(4.9, 5.4, 3.3, 4.4) + hl(-1.5, -2, 1.8) + hl(1.6, 2.2, 0.85);
        return `<ellipse rx="4.5" ry="5.5" fill="${E}"/>${hl(-1.4, -2, 1.8)}${hl(1.6, 2.1, 0.85)}`;
      case 'round':
        if (k.iris) return iris(6.4, 6.8, 4.2, 5) + hl(-2.1, -2.5, 2.4) + hl(2.3, 2.6, 1.1);
        return `<ellipse rx="6.2" ry="6.8" fill="${E}"/>${hl(-2.1, -2.5, 2.5)}${hl(2.3, 2.6, 1.1)}`;
      case 'half': // calm: a soft lid resting over a full glossy eye
        return (k.iris ? iris(4.9, 5.3, 3.4, 4.5) : `<ellipse rx="4.5" ry="5.5" fill="${E}"/>`) + hl(-1.3, 0.8, 1.5) + hl(1.6, 2.6, 0.7) +
          `<path d="M-5.8,-3 C-5.8,-6 -2.8,-7 0,-7 C2.8,-7 5.8,-6 5.8,-3 C3,-0.6 -3,-0.6 -5.8,-3 Z" fill="${k.lid}"/>` +
          `<path d="M-5.8,-3 C-3,-0.6 3,-0.6 5.8,-3" fill="none" ${S(1.8)}/>`;
      case 'flat': // unimpressed / meh: side-eye under a flat lid
        return `<path d="M-5.2,0.4 A5.2,4.6 0 0 0 5.2,0.4 Z" fill="${k.iris || '#fff'}" ${S(1.2)}/><circle cx="2.4" cy="2" r="2.5" fill="${E}"/><path d="M-6.2,0.4 H6.2" fill="none" ${S(2.6)}/>`;
      case 'happy':
        return `<path d="M-5,2.6 Q0,-4.4 5,2.6" fill="none" stroke="${E}" stroke-width="2.7" stroke-linecap="round"/>`;
      case 'closed':
        return `<path d="M-5,-0.8 Q0,4.2 5,-0.8" fill="none" stroke="${E}" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'heart':
        return `<g transform="scale(.8)"><path d="${HEART}" fill="${C.boxPink}" stroke="${C.boxPinkD}" stroke-width="1.75" stroke-linejoin="round"/>` +
          `<ellipse cx="-3.6" cy="-4" rx="1.7" ry="1.2" fill="#fff" opacity=".85" transform="rotate(-30 -3.6 -4)"/></g>`;
      case 'squeeze': {
        const m = side === 'r' ? -1 : 1;
        return `<path d="M${-4 * m},-3.8 L${3.4 * m},0 L${-4 * m},3.8" fill="none" stroke="${E}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      default: return eyeShape('open', side, k);
    }
  }
  const BLINKABLE = { open: 1, round: 1, half: 1, flat: 1, heart: 0 };
  function eyes(type, xl, xr, y, scale, k) {
    const one = (x, side) => `<g transform="translate(${x} ${y}) scale(${scale})"><g class="art-eye${BLINKABLE[type] ? ' art-blink' : ''}">${eyeShape(type, side, k)}</g></g>`;
    return `<g class="art-eyes">${one(xl, 'l')}${one(xr, 'r')}</g>`;
  }

  /* ---------- cat head (local coords, centre 0,0; ~72 wide, ears to y=-38) ---------- */
  const CAT_HEAD = 'M0,-26 C20,-26 34,-16 35,0 C36,16 22,27 0,27 C-22,27 -36,16 -35,0 C-34,-16 -20,-26 0,-26 Z';
  const CAT_EAR = 'M-33,-2 C-37,-18 -35,-31 -29.5,-37.5 C-21,-35.5 -13,-29.5 -6,-22 Z';
  const CAT_EAR_IN = 'M-29.5,-11 C-31.5,-21 -30.8,-28 -28.4,-32 C-23.5,-30 -18.5,-27 -14.5,-23 Z';

  function catMouth(type) {
    const nose = `<path d="M-3.1,10 Q0,9 3.1,10 Q2.7,12.6 0,13.6 Q-2.7,12.6 -3.1,10 Z" fill="${C.pink}" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"/>`;
    const st = `fill="none" stroke="${C.ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"`;
    let m = '';
    switch (type) {
      case 'open':
        m = `<path d="M-5.6,15.3 Q0,14.6 5.6,15.3 Q5,23.4 0,23.4 Q-5,23.4 -5.6,15.3 Z" fill="${C.mouth}" ${S(1.7)}/>` +
          `<path d="M-3.2,21.4 Q0,18.8 3.2,21.4 Q2,23.1 0,23.1 Q-2,23.1 -3.2,21.4 Z" fill="${C.pink}"/>`; break;
      case 'o': m = `<path d="M0,13.6 V14.6" ${st}/><ellipse cx="0" cy="18.6" rx="2.7" ry="3.3" fill="${C.mouth}" ${S(1.6)}/>`; break;
      case 'flat': m = `<path d="M0,13.6 V15.6 M-4.6,16.6 H4.6" ${st}/>`; break;
      case 'wavy': m = `<path d="M-6.5,17.5 q1.6,-2.2 3.25,0 t3.25,0 t3.25,0 t3.25,0" ${st}/>`; break;
      case 'blep':
        m = `<path d="M0,13.6 V15 M-5,15 Q-2.5,18.2 0,15 Q2.5,18.2 5,15" ${st}/>` +
          `<path d="M-1.9,16.4 V18.6 A1.9,1.9 0 0 0 1.9,18.6 V16.4 Z" fill="${C.pink}" ${S(1.2)}/>`; break;
      case 'smile': m = `<path d="M0,13.6 V15 M-6,14.6 Q-3,19.4 0,15 Q3,19.4 6,14.6" ${st}/>`; break;
      default: m = `<path d="M0,13.6 V15 M-5,15 Q-2.5,18.2 0,15 Q2.5,18.2 5,15" ${st}/>`;
    }
    return `<g class="art-mouth">${nose}${m}</g>`;
  }

  function catHead(o = {}) {
    const k = o.coat || COATS.mochi;
    const sw = o.sw || SW;
    const earT = o.ears === 'up' ? 'translate(-20 -12) scale(1.04 1.16) translate(20 12)'
      : o.ears === 'back' ? 'rotate(-24 -19 -12) translate(-1 3)' : '';
    const ear = (fill, side) => `<g${earT ? ` transform="${earT}"` : ''}><g class="art-ear art-ear-${side}">` +
      `<path d="${CAT_EAR}" fill="${fill}" ${S(sw)}/><path d="${CAT_EAR_IN}" fill="${C.pink}"/>` +
      (k.tabby ? `<path d="M-33,-8 Q-30.5,-9 -29,-12" fill="none" stroke="${k.stripe}" stroke-width="2.2" stroke-linecap="round"/>` : '') + `</g></g>`;
    const blushO = o.blush ?? 0.6;
    const whisk = o.whiskers === false ? '' :
      `<g class="art-whiskers" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round" opacity=".55">` +
      `<path d="M-36.5,8 L-45,6 M-36,12.5 L-44,14.5 M36.5,8 L45,6 M36,12.5 L44,14.5"/></g>`;
    const markings = k.tabby
      ? `<g fill="none" stroke="${k.stripe}" stroke-width="2.8" stroke-linecap="round">` +
        `<path d="M-7.5,-23.6 Q-7,-18.6 -4.6,-15.4 M0,-24.4 V-15.8 M7.5,-23.6 Q7,-18.6 4.6,-15.4"/>` +
        `<path d="M-33,-1.4 Q-29.5,0 -26.2,-1.6 M-32.6,5 Q-29.4,6.4 -26.6,5.2 M33,-1.4 Q29.5,0 26.2,-1.6 M32.6,5 Q29.4,6.4 26.6,5.2"/></g>` +
        `<path d="M-12,11.4 C-12,6.2 -6.4,4.6 0,6.6 C6.4,4.6 12,6.2 12,11.4 C12,18 7,22.4 0,22.4 C-7,22.4 -12,18 -12,11.4 Z" fill="${k.white}"/>`
      : `<path d="M-34.3,-1 C-33.3,-16 -19.6,-25.5 -6,-25.5 C-2,-20 -9,-8 -19,-5.5 C-27,-3.5 -31,-4 -34.3,-1 Z" fill="${C.orange}"/>` +
        `<path d="M9,-25.4 C16,-25 24,-21 28.2,-16 C24,-11 13,-13 9,-25.4 Z" fill="${C.cocoa}"/>`;
    return `<g class="art-ears">${ear(k.earL, 'l')}<g transform="scale(-1 1)">${ear(k.earR, 'r')}</g></g>` +
      `<path d="${CAT_HEAD}" fill="${k.fur}"/>` +
      `<path d="M33,10 C30,20 20,26.4 0,26.4 C-20,26.4 -30,20 -33,10 C-24,19 -12,21 0,21 C12,21 24,19 33,10 Z" fill="${k.shade}" opacity="${k.tabby ? 0.45 : 0.85}"/>` +
      markings +
      `<path d="${CAT_HEAD}" fill="none" ${S(sw)}/>` +
      whisk +
      `<g class="art-blush" opacity="${blushO}"><ellipse cx="-22.5" cy="12" rx="5.6" ry="3.3" fill="${C.blush}"/><ellipse cx="22.5" cy="12" rx="5.6" ry="3.3" fill="${C.blush}"/></g>` +
      eyes(o.eyes || k.defEyes, -13, 13, 3.5, o.eyeScale || 1, k) +
      catMouth(o.mouth || 'w') +
      (o.towel ? `<rect x="-12" y="-33" width="24" height="9" rx="4.5" fill="${C.card}" ${S(2.2)}/><path d="M-4.5,-32.5 V-24.5 M4.5,-32.5 V-24.5" stroke="${C.boxPink}" stroke-width="2.4"/>` : '');
  }
  /* head placed in a scene: outer g carries the placement, inner .art-head is free for CSS */
  const placed = (cls, tf, inner) => `<g class="${cls}"><g transform="${tf}">${inner}</g></g>`;

  /* ---------- cat body bits (global coords in a 120×120 box) ---------- */
  const CAT_BODY = 'M60,63 C80,63 89,82 89,96 C89,108 80,112.5 60,112.5 C40,112.5 31,108 31,96 C31,82 40,63 60,63 Z';
  const MISO_BODY = 'M60,62 C83,62 93,81 93,97 C93,109 83,113 60,113 C37,113 27,109 27,97 C27,81 37,62 60,62 Z';
  function catBody(k) {
    if (k.tabby) {
      return `<path d="${MISO_BODY}" fill="${k.fur}"/>` +
        `<path d="M60,67 C69,67 73,76 71.5,87 C70,95 65,99.5 60,99.5 C55,99.5 50,95 48.5,87 C47,76 51,67 60,67 Z" fill="${k.white}"/>` +
        `<g fill="none" stroke="${k.stripe}" stroke-width="2.8" stroke-linecap="round"><path d="M31,84.5 Q34.6,86.2 38,83.8 M29.6,92.4 Q33.6,94.4 37.4,91.8 M29.8,100.6 Q33.8,102.4 37.4,100"/>` +
        `<path d="M89,84.5 Q85.4,86.2 82,83.8 M90.4,92.4 Q86.4,94.4 82.6,91.8 M90.2,100.6 Q86.2,102.4 82.6,100"/></g>` +
        `<ellipse cx="60" cy="69.5" rx="19" ry="6" fill="${k.shade}" opacity=".35"/>` +
        `<path d="${MISO_BODY}" fill="none" ${S()}/>`;
    }
    return `<path d="${CAT_BODY}" fill="${C.cream}"/>` +
      `<path d="M35.8,78.6 C33.4,83 32,89 32,96 C32,104 35,109 42,111.6 C47,104 47,90 41,80 C39.5,77.8 37.5,77.6 35.8,78.6 Z" fill="${C.orange}"/>` +
      `<path d="M88.2,100 C87,105.5 82,110 74,111.4 C76,106 82,101 88.2,100 Z" fill="${C.cocoa}"/>` +
      `<ellipse cx="60" cy="70" rx="19" ry="6.5" fill="${C.shade}"/>` +
      `<path d="${CAT_BODY}" fill="none" ${S()}/>`;
  }
  /* Miso's tiny knitted scarf, worn on the neck below the chin */
  function scarf() {
    const red = C.berry;
    return `<g class="art-scarf"><path d="M44.5,76 L40.6,93 Q44.6,95.4 48.8,93.4 L50.6,78 Z" fill="${red}" ${S()}/>` +
      `<path d="M41.8,87.6 L48.2,88.4" stroke="${C.card}" stroke-width="2"/>` +
      `<path d="M41.6,96 V98.6 M44.6,96.6 V99.4 M47.6,96 V98.6" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="M37,68.6 Q60,80.4 83,68.6 L84,76.4 Q60,89 36,76.4 Z" fill="${red}" ${S()}/>` +
      `<path d="M43,72.4 l-.5,6 M51,75 l-.3,6.4 M59,76.2 v6.6 M67,75.6 l.3,6.4 M75,73 l.5,6" stroke="#8a2420" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></g>`;
  }
  function catFoot(x, y, rot = 0, k = COATS.mochi) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="7.6" ry="5.2" fill="${k.sock}" ${S()}/>` +
      `<path d="M-2,1.2 V-1.4 M2,1.2 V-1.4" fill="none" stroke="${C.ink}" stroke-width="1.3" stroke-linecap="round"/></g>`;
  }
  /* a paw seen from the palm side, with pink toe beans */
  function palm(x, y, r = 6.2, rot = 0, fur = C.cream) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" fill="${fur}" ${S()}/>` +
      `<ellipse cx="0" cy="${r2(r * 0.22)}" rx="${r2(r * 0.38)}" ry="${r2(r * 0.3)}" fill="${C.pink}"/>` +
      `<circle cx="${r2(-r * 0.42)}" cy="${r2(-r * 0.3)}" r="${r2(r * 0.15)}" fill="${C.pink}"/><circle cx="0" cy="${r2(-r * 0.46)}" r="${r2(r * 0.15)}" fill="${C.pink}"/><circle cx="${r2(r * 0.42)}" cy="${r2(-r * 0.3)}" r="${r2(r * 0.15)}" fill="${C.pink}"/></g>`;
  }
  function catTail(d, tip, w = 6.5, origin = '0% 95%', k = COATS.mochi) {
    const ww = k.tabby ? w + 1.5 : w;
    return `<g class="art-tail" style="transform-origin:${origin}">${tube(d, k.tail, ww)}` +
      (k.tabby ? `<path d="${d}" fill="none" stroke="${k.stripe}" stroke-width="${ww}" stroke-dasharray="2.8 5.2" stroke-dashoffset="-4"/>` : '') +
      `<path d="${tip}" fill="none" stroke="${k.tip}" stroke-width="${ww}" stroke-linecap="round"/></g>`;
  }
  const STD_TAIL = ['M83,104 C99,107 107,96 104.5,84 C102.5,74.5 92,74 94,82', 'M103.6,79.5 C100.5,74 92.5,74.5 94,82'];

  /* ---------- tiny teacup (shared by Art.cup and the sip poses) ---------- */
  // cup wall: its top edge is the FRONT half of the rim ellipse, so tea sinking below the rim hides behind it
  const CUP_BODY = 'M16,40 A34,11 0 0 0 84,40 C84,60 74,78 60,82 Q50,84.5 40,82 C26,78 16,60 16,40 Z';
  function cupParts(id, o = {}) {
    const sw = o.sw || SW;
    const liquor = o.liquor || LIQUOR.rooibos;
    const steam = o.steam ? `<g class="art-steam" fill="none" stroke-width="${o.steamW || 3.4}" stroke-linecap="round" style="stroke:var(--art-steam, rgba(255,255,255,.85))">` +
      `<path class="art-wisp" d="M38,30 C33,24 43,20 38,12"/><path class="art-wisp" d="M50,28 C45,21 55,16 50,7"/><path class="art-wisp" d="M62,30 C57,24 67,20 62,12"/></g>` : '';
    return steam +
      tube('M82.5,50 C99,47 101,70 79,72', C.porcelain, 5.5, { sw }) +
      `<ellipse cx="50" cy="40" rx="34" ry="11" fill="#f6ead6"/>` +
      `<ellipse cx="50" cy="46" rx="26" ry="4.6" fill="#e6d2b2"/>` +
      `<g class="art-liquid"><g class="art-liquid-surface"><ellipse cx="50" cy="40" rx="32.6" ry="9.8" style="fill:var(--liquor, ${liquor})"/>` +
      `<ellipse cx="50" cy="40" rx="32.6" ry="9.8" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/>` +
      `<ellipse cx="44" cy="37.6" rx="17" ry="3.4" fill="#fff" opacity=".22"/></g></g>` +
      `<path d="${CUP_BODY}" fill="${C.porcelain}"/>` +
      `<path d="M83.6,47 C83,63 73,77 60,81.6 C69,72 75,61 76,48.4 Q80.5,48 83.6,47 Z" fill="${C.porcelainShade}"/>` +
      `<path d="M16.6,50.4 Q50,61.6 83.4,50.4 L82.6,58.4 Q50,69.6 17.4,58.4 Z" fill="${C.boxPink}"/>` +
      `<path d="M18.6,63.4 Q50,74.4 81.4,63.4" fill="none" stroke="${C.green}" stroke-width="2.2"/>` +
      `<g fill="${C.gold}"><circle cx="31" cy="57.4" r="1.3"/><circle cx="50" cy="60.2" r="1.3"/><circle cx="69" cy="57.4" r="1.3"/></g>` +
      `<path d="${CUP_BODY}" fill="none" ${S(sw)}/>` +
      `<ellipse cx="50" cy="40" rx="34" ry="11" fill="none" ${S(sw)}/>`;
  }
  /* cup scaled into a character scene: centre x, rim y */
  function miniCup(cx, rimY, s, level = 0.75, liquor = LIQUOR.rooibos, steam = true) {
    return `<g class="art-cup-mini" style="--level:${level}"><g transform="translate(${r2(cx - 50 * s)} ${r2(rimY - 40 * s)}) scale(${s})">` +
      cupParts(nid(), { sw: r2(SW / s), liquor, steam, steamW: r2(2.6 / s) }) + `</g></g>`;
  }

  /* ---------- cat poses (Mochi and Miso share every pose; the coat changes the look) ---------- */
  function yuzu(x, y, r = 10, o = {}) {
    return `<g transform="translate(${x} ${y})${o.rot ? ` rotate(${o.rot})` : ''}"><g class="${o.cls || 'art-yuzu'}">` +
      `<path d="M-1,${-r + 1} C-4,${-r - 6} -10,${-r - 5} -12,${-r - 2} C-8,${-r + 1} -3,${-r + 1} -1,${-r + 1} Z" fill="${C.leaf}" ${S(o.sw || 2)}/>` +
      `<circle r="${r}" fill="${C.yuzu}" ${S(o.sw || SW)}/>` +
      `<g fill="${C.yuzuDark}"><circle cx="${r2(r * 0.35)}" cy="${r2(r * 0.25)}" r="${r2(r * 0.09)}"/><circle cx="${r2(-r * 0.15)}" cy="${r2(r * 0.5)}" r="${r2(r * 0.08)}"/><circle cx="${r2(r * 0.55)}" cy="${r2(-r * 0.2)}" r="${r2(r * 0.08)}"/></g>` +
      `<ellipse cx="${r2(-r * 0.38)}" cy="${r2(-r * 0.38)}" rx="${r2(r * 0.3)}" ry="${r2(r * 0.2)}" fill="#fff" opacity=".6" transform="rotate(-35 ${r2(-r * 0.38)} ${r2(-r * 0.38)})"/>` +
      `<path d="M0,${-r} V${-r - 3.5}" stroke="${C.cocoa}" stroke-width="2.2" stroke-linecap="round"/></g></g>`;
  }
  const steamWisps = (paths, w = 3.4) => `<g class="art-steam" fill="none" stroke-width="${w}" stroke-linecap="round" style="stroke:var(--art-steam, rgba(255,255,255,.85))">` +
    paths.map((d) => `<path class="art-wisp" d="${d}"/>`).join('') + `</g>`;

  function catScene(pose, k) {
    const H = (o, tf = 'translate(60 46)') => placed('art-head', tf, catHead({ coat: k, ...o }));
    const deco = k.tabby ? scarf() : '';
    const body = (extra = '') => `<g class="art-body">${catBody(k)}${extra}${deco}</g>`;
    const foot = (x, y, r) => catFoot(x, y, r, k);
    const feet = foot(50.5, 110) + foot(69.5, 110);
    const tail = catTail(STD_TAIL[0], STD_TAIL[1], 6.5, '0% 95%', k);
    const gr = (cy = 114, rx = 32) => ground(60, cy, k.chubby ? rx + 4 : rx);
    const P = (x, y, r, rot) => palm(x, y, r, rot, k.sock);
    const arm = (d, w = 6.5, o) => tube(d, k.fur, w, o);
    switch (pose) {
      case 'peek':
        return ground(60, 118, 30) +
          H({ eyeScale: 1.08, eyes: 'open' }, 'translate(60 82)') +
          `<g class="art-paws">${foot(43, 112, -6)}${foot(77, 112, 6)}</g>`;
      case 'sleep': {
        const LOAF = 'M22,100 C20,79 42,66 68,66 C93,66 106,81 104,100 C103,110 92,113 62,113 C34,113 23,110 22,100 Z';
        const marks = k.tabby
          ? `<path d="M67,68.8 Q71,74 69,80 M79,68.8 Q84,75 82,81.4 M90.6,71.6 Q95.6,78 93.6,84" fill="none" stroke="${k.stripe}" stroke-width="2.8" stroke-linecap="round"/>`
          : `<path d="M70,66.6 C88,67.4 99,74 102.6,86 C94,86 82,82 74,76 C70,73 68,69 70,66.6 Z" fill="${C.orange}"/>` +
            `<path d="M103.6,94 C103.6,101 101.6,106 96,109.6 C94,104 97,97 103.6,94 Z" fill="${C.cocoa}"/>`;
        const td = 'M101,104 C99,114 76,117 52,112.5', tt = 'M62,114.6 C58,114.2 55,113.5 52,112.5';
        return ground(62, 114, 44) +
          `<g class="art-body"><path d="${LOAF}" fill="${k.fur}"/>${marks}<path d="${LOAF}" fill="none" ${S()}/>` +
          catTail(td, tt, 6.5, '100% 0%', k) + `</g>` +
          H({ eyes: 'closed', mouth: 'w', blush: 0.75 }, 'translate(44 82) rotate(-9) scale(.94)') +
          foot(58, 108, -4) + zees(76, 46);
      }
      case 'happy':
        return gr() +
          `<g class="art-arms">${arm('M43,82 C34,78 26,70 21,58')}${arm('M77,82 C86,78 94,70 99,58')}</g>` +
          tail + body(feet) + H({ eyes: 'happy', mouth: 'open', blush: 0.85 }) +
          P(20, 55, 6.4, -18) + P(100, 55, 6.4, 18) +
          sparkles([[12, 30, 0.55], [108, 26, 0.45], [100, 8, 0.35]]);
      case 'paw':
        return gr() +
          tail + body(foot(51, 110)) + H({ eyes: 'round', mouth: 'o', ears: 'up', eyeScale: 0.9 }) +
          `<g class="art-arm-r" style="transform-origin:84px 84px">${arm('M83.5,86 C92,80 99,68 101,52', 7, { cap: 'butt' })}${P(101, 47, 7.6, 14)}</g>` +
          `<g class="art-swipe" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M110,34 Q116,42 114,52"/><path d="M116,27 Q123,38 121,50"/></g>`;
      case 'hold':
        return gr() + tail + body(feet) + H({ eyes: k.defEyes, mouth: 'smile' }) +
          `<g class="art-arm-l">${arm('M36.5,86 C28,80 21,70 20,60', 7, { cap: 'butt' })}</g>` +
          `<g class="art-teabag" style="transform-origin:20px 56px"><path d="M20,58 V82" stroke="${C.ink}" stroke-width="1.5"/>` +
          `<path d="M11,83 Q20,81 29,83 Q30.5,94 29,104 Q20,106 11,104 Q9.5,94 11,83 Z" fill="${C.card2}" ${S(2.2)}/>` +
          `<path d="M11.4,87.5 Q20,86 28.6,87.5" fill="none" stroke="${C.ink}" stroke-width="1.3" opacity=".45"/>` +
          `<path d="M15,99 C15,94 19,91 24,91 C24,96 20,99 15,99 Z M15,99 L20,94" fill="${C.leaf}" stroke="${C.ink}" stroke-width="1" opacity=".85"/></g>` +
          `<rect x="14" y="43.5" width="12" height="9.5" rx="2" fill="${C.boxPink}" ${S(2)} transform="rotate(8 20 48)"/>` +
          P(20, 56, 6.8, -10);
      case 'drum': {
        const stick = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${C.ink}" stroke-width="5.4" stroke-linecap="round"/><path d="M${x1},${y1} L${x2},${y2}" stroke="${C.wood}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="${x2}" cy="${y2}" r="3.6" fill="${C.boxPink}" ${S(2)}/>`;
        const drum = `<g class="art-drum"><path d="M38,93 V107 Q60,116 82,107 V93 Z" fill="${C.boxPink}" ${S()}/>` +
          `<path d="M38,98 L44,106 L50,99 L56,107 L62,99 L68,107 L74,99 L80,106" fill="none" stroke="${C.gold}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>` +
          `<ellipse cx="60" cy="93" rx="22" ry="6" fill="${C.card}" ${S()}/><ellipse cx="60" cy="93" rx="15" ry="3.6" fill="${C.card2}"/></g>`;
        return ground(60, 115, 36) + tail + body(feet) + H({ eyes: 'open', mouth: 'smile', ears: 'up' }) + drum +
          `<g class="art-arm-l">${stick(39, 80, 53, 91)}${P(37, 79, 6.6, -20)}</g>` +
          `<g class="art-arm-r">${stick(81, 80, 67, 91)}${P(83, 79, 6.6, 20)}</g>`;
      }
      case 'surprised':
        return gr() +
          catTail('M83,104 C99,105 108,94 106,80 C104.5,70 95,68 94,78', 'M105.6,74 C103,68 95,68 94,78', 9, '0% 95%', k) +
          body(feet) + H({ eyes: 'round', mouth: 'o', ears: 'up' }) +
          `<g class="art-startle" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"><path d="M60,4 V10"/><path d="M42,8 L45,13"/><path d="M78,8 L75,13"/></g>`;
      case 'unimpressed':
        return gr(114, 36) +
          catTail('M83,106 C94,110 104,110 113,104', 'M108,107.6 C110,106.6 111.6,105.5 113,104', 6.5, '0% 50%', k) +
          body(feet) + H({ eyes: 'flat', mouth: 'flat', ears: 'back', blush: 0.35 });
      case 'love':
        return gr() + tail + body(feet) +
          H({ eyes: 'heart', mouth: 'w', blush: 0.95 }) +
          floatingHearts([[16, 28, 0.6], [104, 22, 0.75], [94, 4, 0.45]]);
      case 'sip':
        return gr() + tail + body(feet) +
          H({ eyes: 'closed', mouth: 'w', blush: 0.8 }) +
          miniCup(60, 80, 0.36, 0.7) +
          `<ellipse cx="44" cy="90" rx="6" ry="5.4" fill="${k.sock}" ${S()} transform="rotate(-20 44 90)"/>` +
          `<ellipse cx="76" cy="90" rx="6" ry="5.4" fill="${k.sock}" ${S()} transform="rotate(20 76 90)"/>`;
      case 'bath': {
        // a giant teacup as a hot tub: head + paws on the rim, tea up to the chin
        const WALL = 'M10,78 A48,12 0 0 0 106,78 C106,96 94,108 76,111 Q58,113.5 40,111 C22,108 10,96 10,78 Z';
        const tea = `var(--liquor, ${LIQUOR.rooibos})`;
        const rimPaw = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="7.4" ry="5" fill="${k.sock}" ${S()}/><path d="M-2,-1.6 V1 M2,-1.6 V1" stroke="${C.ink}" stroke-width="1.3" stroke-linecap="round"/></g>`;
        return `<ellipse cx="58" cy="113" rx="54" ry="6.5" fill="${C.porcelain}" ${S()}/><ellipse cx="58" cy="112.4" rx="45" ry="4.4" fill="none" stroke="${C.boxPink}" stroke-width="1.6" opacity=".8"/>` +
          steamWisps(['M22,60 C17,52 27,48 22,38', 'M98,52 C93,44 103,40 98,30', 'M110,66 C106,60 114,56 110,48']) +
          tube('M104,86 C121,83 122,106 100,107', C.porcelain, 7) +
          `<ellipse cx="58" cy="78" rx="48" ry="12" fill="${C.porcelainShade}" ${S()}/>` +
          `<ellipse cx="58" cy="79.5" rx="44.5" ry="9.6" style="fill:${tea}"/>` +
          `<g class="art-body"><ellipse cx="58" cy="86" rx="27" ry="10" fill="${k.fur}" ${S()}/>${k.tabby ? `<ellipse cx="58" cy="84" rx="10" ry="6" fill="${k.white}"/>` : ''}</g>` +
          H({ eyes: 'closed', mouth: 'w', blush: 0.95, towel: true }, 'translate(58 55)') +
          `<path d="M13.5,79.5 A44.5,9.6 0 0 0 102.5,79.5 Z" style="fill:${tea}" opacity=".93"/>` +
          `<ellipse cx="44" cy="81" rx="12" ry="1.6" fill="#fff" opacity=".22"/>` +
          `<g class="art-ripples" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75">` +
          `<ellipse class="art-ripple" cx="58" cy="81" rx="30" ry="4"/><ellipse class="art-ripple" cx="58" cy="81" rx="30" ry="4" style="animation-delay:-1.4s"/></g>` +
          yuzu(25, 80, 5.6, { cls: 'art-yuzu-float', sw: 2 }) +
          `<path d="${WALL}" fill="${C.porcelain}"/>` +
          `<path d="M105.6,84 C104.6,98 95,107 80,110.4 C92,101 98,93 99,85.6 Q102.6,85 105.6,84 Z" fill="${C.porcelainShade}"/>` +
          `<path d="M11,86 Q58,101 105,86 L102.6,94.4 Q58,109.4 13.4,94.4 Z" fill="${C.boxPink}"/>` +
          `<path d="M17.6,99.4 Q58,112.6 98.4,99.4" fill="none" stroke="${C.green}" stroke-width="2.2"/>` +
          `<g fill="${C.gold}"><circle cx="32" cy="94.6" r="1.5"/><circle cx="58" cy="98.6" r="1.5"/><circle cx="84" cy="94.6" r="1.5"/></g>` +
          `<path d="${WALL}" fill="none" ${S()}/>` +
          `<g class="art-paws">${rimPaw(36, 88, -8)}${rimPaw(80, 88, 8)}</g>`;
      }
      case 'idle':
      default:
        return gr() + tail + body(feet) + H(k.tabby ? { mouth: 'smile', blush: 0.7 } : {});
    }
  }

  /* ---------- moods: Mochi face only, chunky for 36px ---------- */
  const MOODS = {
    love: { eyes: 'heart', mouth: 'w', blush: 0.95, eyeScale: 1.25 },
    cosy: { eyes: 'closed', mouth: 'w', blush: 0.9, eyeScale: 1.2 },
    calm: { eyes: 'half', mouth: 'smile', blush: 0.75, eyeScale: 1.2 },
    curious: { eyes: 'round', mouth: 'o', ears: 'up', blush: 0.5, eyeScale: 1.05, tilt: -10 },
    meh: { eyes: 'flat', mouth: 'flat', blush: 0.3, eyeScale: 1.2 },
    nope: { eyes: 'squeeze', mouth: 'wavy', ears: 'back', blush: 0.35, eyeScale: 1.2 },
  };

  /* ---------- icons (24×24, 2px round strokes in currentColor + soft fills) ---------- */
  const F = 'fill="currentColor" fill-opacity=".2"';
  const SOL = 'fill="currentColor" stroke="none"';
  const starPts = (() => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.3 : 9.2;
      pts.push(r2(12 + r * Math.cos(a)) + ',' + r2(12.8 + r * Math.sin(a)));
    }
    return pts.join(' ');
  })();
  const rays = (n, cx, cy, r1, r2_, extra = '') => Array.from({ length: n }, (_, i) => `<path transform="rotate(${i * 360 / n} ${cx} ${cy})" d="M${cx},${cy - r1} V${cy - r2_}${extra}"/>`).join('');
  const milk = `<path d="M7,9 L9,4.5 H15 L17,9 V19.5 A1.5,1.5 0 0 1 15.5,21 H8.5 A1.5,1.5 0 0 1 7,19.5 Z" ${F}/><path d="M7,9 H17 M9.5,4.5 V2.8 H14.5 V4.5"/><path d="M12,12.3 C11,13.8 10.2,15 10.2,15.9 A1.8,1.8 0 0 0 13.8,15.9 C13.8,15 13,13.8 12,12.3 Z" ${SOL}/>`;
  const speaker = `<path d="M3.5,9.5 H7 L11.5,5.5 V18.5 L7,14.5 H3.5 Z" ${F}/>`;
  const tinyCup = `<path d="M0,0 H7.5 V3.8 A3.75,3.75 0 0 1 0,3.8 Z" ${F}/><path d="M0,1.4 H-1.2 A1.7,1.7 0 0 0 -1.2,4.8 H0.3"/>`;
  const ICONS = {
    paw: `<path d="M12,12.5 C8.7,12.5 6,15.6 6,18 C6,19.8 7.4,20.7 8.9,20.7 C10.2,20.7 10.9,20 12,20 C13.1,20 13.8,20.7 15.1,20.7 C16.6,20.7 18,19.8 18,18 C18,15.6 15.3,12.5 12,12.5 Z" ${F}/>` +
      `<g ${SOL}><ellipse cx="4.6" cy="10.2" rx="2.1" ry="2.6" transform="rotate(-20 4.6 10.2)"/><ellipse cx="9" cy="5.6" rx="2.1" ry="2.7" transform="rotate(-8 9 5.6)"/><ellipse cx="15" cy="5.6" rx="2.1" ry="2.7" transform="rotate(8 15 5.6)"/><ellipse cx="19.4" cy="10.2" rx="2.1" ry="2.6" transform="rotate(20 19.4 10.2)"/></g>`,
    cup: `<path d="M4,9 H17 V12.5 A6.5,6.5 0 0 1 4,12.5 Z" ${F}/><path d="M17,10.5 H18.2 A2.6,2.6 0 0 1 18.2,15.7 H16.2 M2.5,21.5 H18.5 M8,6.2 C7,5 9,4.2 8,2.8 M12.5,6.2 C11.5,5 13.5,4.2 12.5,2.8"/>`,
    teabag: `<path d="M6.5,10.5 H17.5 L18.2,19.4 A1.6,1.6 0 0 1 16.6,21 H7.4 A1.6,1.6 0 0 1 5.8,19.4 Z" ${F}/><path d="M6.4,13.3 H17.6 M12,10.5 V6.5 C12,4.3 13.6,3.2 15.6,3.2"/><rect x="15.6" y="1.4" width="5.2" height="4.4" rx="1" ${F}/>`,
    leaf: `<path d="M4.5,19.5 C4.5,10.5 10.5,4 20,4 C20,13.5 14,19.5 4.5,19.5 Z" ${F}/><path d="M4.5,19.5 L13.5,10.5 M3,21 L4.5,19.5"/>`,
    sparkle: `<path d="M11,3 C11.7,8.2 13.8,10.3 19,11 C13.8,11.7 11.7,13.8 11,19 C10.3,13.8 8.2,11.7 3,11 C8.2,10.3 10.3,8.2 11,3 Z" ${F}/><path d="M18.5,15.5 V21 M15.75,18.25 H21.25"/>`,
    snowflake: rays(6, 12, 12, 0, 9, ' M9.8,4.6 L12,6.6 L14.2,4.6'),
    gift: `<rect x="4.5" y="11" width="15" height="9.5" rx="1.5" ${F}/><rect x="3" y="7.5" width="18" height="3.5" rx="1.2"/><path d="M12,7.5 V20.5 M12,7.5 C10.4,4.3 6.8,3.4 6.8,5.5 C6.8,7 9.6,7.5 12,7.5 C14.4,7.5 17.2,7 17.2,5.5 C17.2,3.4 13.6,4.3 12,7.5 Z"/>`,
    camera: `<rect x="2.5" y="7" width="19" height="13.5" rx="3" ${F}/><path d="M8.2,7 L9.8,4.3 H14.2 L15.8,7"/><circle cx="12" cy="13.6" r="3.6"/><circle cx="18" cy="10.2" r=".9" ${SOL}/>`,
    home: `<path d="M3.8,11.2 L12,4 L20.2,11.2 V19.3 A1.7,1.7 0 0 1 18.5,21 H5.5 A1.7,1.7 0 0 1 3.8,19.3 Z" ${F}/><path d="M9.8,21 V16.4 A2.2,2.2 0 0 1 14.2,16.4 V21"/>`,
    together: `<path d="M9,19.5 C4,16.4 2,13.4 2,10.9 C2,8.6 3.7,7 5.7,7 C7.1,7 8.3,7.8 9,9 C9.7,7.8 10.9,7 12.3,7 C14.3,7 16,8.6 16,10.9 C16,13.4 14,16.4 9,19.5 Z" ${F}/>` +
      `<path d="M15.4,14.6 C19.4,12.2 22,9.8 22,7.4 C22,5.6 20.7,4.3 19.1,4.3 C18,4.3 17.1,4.9 16.5,5.8 C15.9,4.9 15,4.3 13.9,4.3 C13,4.3 12.2,4.7 11.6,5.3" />`,
    walk: `<path d="M7.6,3 C10,3 10.9,6 10.4,9 C10.1,11 8.9,12 7.5,11.9 C5.9,11.8 5,10.5 5,8.7 C5,5.7 5.7,3 7.6,3 Z" ${F}/><path d="M5.8,14.3 H9.6 V15.6 A1.9,1.9 0 0 1 5.8,15.6 Z" ${F}/>` +
      `<g transform="translate(8 5.5)"><path d="M8.4,3 C6,3 5.1,6 5.6,9 C5.9,11 7.1,12 8.5,11.9 C10.1,11.8 11,10.5 11,8.7 C11,5.7 10.3,3 8.4,3 Z" ${F}/><path d="M10.2,14.3 H6.4 V15.6 A1.9,1.9 0 0 0 10.2,15.6 Z" ${F}/></g>`,
    work: `<rect x="3" y="7.5" width="18" height="12.5" rx="2.5" ${F}/><path d="M9,7.5 V5.5 A1.5,1.5 0 0 1 10.5,4 H13.5 A1.5,1.5 0 0 1 15,5.5 V7.5 M3,12.8 H21 M12,11.3 V14.3"/>`,
    milk,
    nomilk: milk + `<path d="M3.5,3.5 L20.5,20.5" stroke-width="2.4"/>`,
    clock: `<circle cx="12" cy="12" r="9" ${F}/><path d="M12,7 V12 L15.5,14"/>`,
    heart: `<path d="M12,20.5 C5.5,16.3 3,12.4 3,9.2 C3,6.2 5.2,4 7.8,4 C9.6,4 11.1,5 12,6.6 C12.9,5 14.4,4 16.2,4 C18.8,4 21,6.2 21,9.2 C21,12.4 18.5,16.3 12,20.5 Z" ${F}/>`,
    share: `<path d="M8.5,9.5 H6.5 A1.5,1.5 0 0 0 5,11 V19.5 A1.5,1.5 0 0 0 6.5,21 H17.5 A1.5,1.5 0 0 0 19,19.5 V11 A1.5,1.5 0 0 0 17.5,9.5 H15.5 M12,14.5 V3 M8.5,6.5 L12,3 L15.5,6.5"/>`,
    settings: `<path d="M4,6.5 H20 M4,12 H20 M4,17.5 H20"/><circle cx="9" cy="6.5" r="2.3" ${F}/><circle cx="15.5" cy="12" r="2.3" ${F}/><circle cx="8" cy="17.5" r="2.3" ${F}/>`,
    close: `<path d="M6.5,6.5 L17.5,17.5 M17.5,6.5 L6.5,17.5"/>`,
    calendar: `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" ${F}/><path d="M3.5,10 H20.5 M8,3 V7 M16,3 V7"/><g ${SOL}><circle cx="8" cy="14" r="1.1"/><circle cx="12" cy="14" r="1.1"/><circle cx="16" cy="14" r="1.1"/><circle cx="8" cy="17.3" r="1.1"/></g>`,
    trophy: `<path d="M7.5,4 H16.5 V9.5 A4.5,4.5 0 0 1 7.5,9.5 Z" ${F}/><path d="M7.5,6 H5.2 A2.4,2.4 0 0 0 7.9,11.3 M16.5,6 H18.8 A2.4,2.4 0 0 1 16.1,11.3 M12,14 V17 M9,20.5 H15 M9.7,17 H14.3 L14.8,20.5 H9.2 Z"/>`,
    note: `<path d="M6,3 H14 L19,8 V20 A1,1 0 0 1 18,21 H6 A1,1 0 0 1 5,20 V4 A1,1 0 0 1 6,3 Z" ${F}/><path d="M14,3 V8 H19 M8.2,12.5 H15.8 M8.2,16.5 H13"/>`,
    'sound-on': speaker + `<path d="M15,9.3 A3.8,3.8 0 0 1 15,14.7 M17.6,6.6 A7.6,7.6 0 0 1 17.6,17.4"/>`,
    'sound-off': speaker + `<path d="M15.5,9.5 L20.5,14.5 M20.5,9.5 L15.5,14.5"/>`,
    rooibos: `<path d="M6.2,14.2 C3.6,13.8 3.2,10 5.6,9.2 C5.4,6 9,4.2 11.3,6 C13,3.6 17.4,4.4 17.6,7.6 C20.6,8.2 20.6,13.6 17.4,14.2 Z" ${F}/><path d="M12,14.2 V20.5 M12,17 L9.4,15.2 M12,16.2 L14.4,14.6 M7.8,20.8 H16.2"/>`,
    herbal: Array.from({ length: 6 }, (_, i) => `<ellipse cx="12" cy="4.7" rx="1.9" ry="2.6" transform="rotate(${i * 60} 12 8.6)" ${F}/>`).join('') +
      `<circle cx="12" cy="8.6" r="1.8" ${SOL}/><path d="M12,13.4 V21 M12,17.6 C13.8,15.6 16,15.6 17.4,16.4"/>`,
    fruit: `<circle cx="7.8" cy="16.6" r="3.6" ${F}/><circle cx="16.2" cy="17" r="3.6" ${F}/><path d="M7.8,13 C8.8,8.6 11.5,5.5 14.5,4 M16.2,13.4 C15.8,9.6 15.2,6.6 14.5,4"/><path d="M14.5,4 C16,2.4 19,2.5 20.2,4.2 C18.6,5.7 16,5.7 14.5,4 Z" ${F}/>`,
    other: `<ellipse cx="11.5" cy="14.6" rx="6.6" ry="5.6" ${F}/><path d="M8.4,9.4 Q11.5,7.8 14.6,9.4 M5.3,13.6 L2.6,10.6 M17.9,12.4 A2.6,2.6 0 0 1 17.9,17.6 M7.6,20.6 H15.4"/><circle cx="11.5" cy="6.8" r="1.2" ${SOL}/>`,
    backup: `<path d="M4,14.5 V18.5 A2,2 0 0 0 6,20.5 H18 A2,2 0 0 0 20,18.5 V14.5"/><path d="M12,3.5 V14.5 M7.5,10 L12,14.5 L16.5,10"/>`,
    restore: `<path d="M4.6,12.8 A7.5,7.5 0 1 0 6.7,6.7" /><path d="M3.6,3.8 V7.8 H7.6"/><path d="M12,8.4 V12 L14.6,13.6"/>`,
    lock: `<rect x="5" y="10.5" width="14" height="10.5" rx="2.5" ${F}/><path d="M8,10.5 V8 A4,4 0 0 1 16,8 V10.5 M12,14.6 V16.9"/>`,
    check: `<path d="M5,12.5 L10,17.5 L19.5,7"/>`,
    star: `<polygon points="${starPts}" ${F}/>`,
    pencil: `<path d="M4.5,19.5 L5.3,15.4 L15.6,5.1 A2,2 0 0 1 18.4,5.1 L18.9,5.6 A2,2 0 0 1 18.9,8.4 L8.6,18.7 Z" ${F}/><path d="M14.2,6.5 L17.5,9.8"/>`,
    trash: `<path d="M6,7.5 L7,19 A2,2 0 0 0 9,21 H15 A2,2 0 0 0 17,19 L18,7.5" ${F}/><path d="M4,7.5 H20 M9.5,7.5 V5 A1,1 0 0 1 10.5,4 H13.5 A1,1 0 0 1 14.5,5 V7.5 M10.2,11 V17 M13.8,11 V17"/>`,
    back: `<path d="M15,5 L8,12 L15,19"/>`,
    play: `<path d="M8,5.6 V18.4 A.9,.9 0 0 0 9.4,19.2 L19.2,12.8 A.9,.9 0 0 0 19.2,11.2 L9.4,4.8 A.9,.9 0 0 0 8,5.6 Z" ${F}/>`,
    sun: `<circle cx="12" cy="12" r="4.2" ${F}/>` + rays(8, 12, 12, 7.2, 9.6),
    moon: `<path d="M19.5,14.6 A8,8 0 1 1 9.4,4.5 A6.4,6.4 0 0 0 19.5,14.6 Z" ${F}/><path d="M17,3.5 V6.5 M15.5,5 H18.5"/>`,
  };

  /* ---------- deco ---------- */
  function decoInner(name) {
    switch (name) {
      case 'holly':
        return { vb: '0 0 48 48', inner: `<path d="M24,26 C18,24 12,26 6,22 C8,19 6,15 8,12 C11,14 14,12 16,14 C17,17 21,17 21,20 C23,21 24,23 24,26 Z" fill="${C.leaf}" ${S(2)}/>` +
          `<path d="M24,26 C30,24 36,26 42,22 C40,19 42,15 40,12 C37,14 34,12 32,14 C31,17 27,17 27,20 C25,21 24,23 24,26 Z" fill="#4f9a3a" ${S(2)}/>` +
          `<path d="M23,24 L10,16 M25,24 L38,16" stroke="${C.ink}" stroke-width="1.2" opacity=".5"/>` +
          `<g fill="${C.berry}" ${S(2)}><circle cx="20" cy="28" r="4.4"/><circle cx="28" cy="28" r="4.4"/><circle cx="24" cy="34" r="4.4"/></g><g fill="#fff" opacity=".7"><circle cx="18.6" cy="26.6" r="1.1"/><circle cx="26.6" cy="26.6" r="1.1"/><circle cx="22.6" cy="32.6" r="1.1"/></g>` };
      case 'ornament':
        return { vb: '0 0 48 48', inner: `<g class="art-swing" style="transform-origin:24px 2px"><path d="M24,2 V9" stroke="${C.goldD}" stroke-width="1.6"/>` +
          `<rect x="19" y="8" width="10" height="6" rx="1.6" fill="${C.goldM}" ${S(2)}/>` +
          `<circle cx="24" cy="29" r="15" fill="${C.boxPink}" ${S()}/>` +
          `<path d="M9.6,25 Q24,31 38.4,25 M9.6,33 Q24,39 38.4,33" stroke="${C.gold}" stroke-width="3" fill="none"/>` +
          `<ellipse cx="18" cy="21" rx="4" ry="2.6" fill="#fff" opacity=".5" transform="rotate(-35 18 21)"/></g>` };
      case 'yuzu': return { vb: '0 0 48 48', inner: yuzu(24, 28, 14, { rot: 0 }) };
      case 'sparkles': return { vb: '0 0 48 48', inner: sparkles([[18, 26, 1.1], [36, 12, 0.6], [38, 36, 0.45]]) };
      case 'garland': {
        let s = `<path d="M2,8 Q40,30 80,8 Q120,30 158,8" fill="none" stroke="${C.leaf}" stroke-width="3"/>`;
        const cols = [C.boxPink, C.gold, C.berry, C.gold, C.boxPink];
        [20, 50, 80, 110, 140].forEach((x, i) => {
          const t = x < 80 ? (x - 2) / 78 : (x - 80) / 78, y = 8 + 44 * t * (1 - t);
          s += `<g class="art-twinkle" style="animation-delay:${-i * 0.4}s"><rect x="${x - 2.5}" y="${r2(y - 1)}" width="5" height="4" rx="1" fill="${C.goldD}"/><ellipse cx="${x}" cy="${r2(y + 8)}" rx="4.6" ry="6.4" fill="${cols[i]}" ${S(2)}/></g>`;
        });
        return { vb: '0 0 160 32', inner: s };
      }
      default: return { vb: '0 0 48 48', inner: '' };
    }
  }

  /* ---------- public API ---------- */
  const CAT_POSES = ['idle', 'peek', 'sleep', 'happy', 'paw', 'drum', 'surprised', 'unimpressed', 'love', 'sip', 'hold', 'bath'];
  const coatOf = (c) => (c === 'grey' || c === 'gray' || c === 'miso' || c === 'tabby') ? COATS.miso : COATS.mochi;
  function drawCat(k, pose, o) {
    if (!CAT_POSES.includes(pose)) pose = 'idle';
    const kind = k === COATS.miso ? 'miso' : 'cat';
    const cls = [kind === 'miso' ? 'art-cat' : '', o.className || ''].filter(Boolean).join(' ');
    return svg(kind, pose, '0 0 120 120', o.size, catScene(pose, k), { life: true, cls });
  }

  function liquorColor(l) {
    if (!l) return LIQUOR.rooibos;
    const k = String(l).toLowerCase();
    return LIQUOR[k] || (k[0] === '#' || k.startsWith('rgb') || k.startsWith('var') ? l : LIQUOR.other);
  }

  const Art = {
    palette: C,
    liquors: LIQUOR,
    liquor: liquorColor,
    poses: { cat: CAT_POSES, miso: CAT_POSES },
    moods: Object.keys(MOODS),
    icons: Object.keys(ICONS),
    decos: ['holly', 'ornament', 'garland', 'yuzu', 'sparkles'],

    /** Mochi the calico. {coat:'grey'} gives Miso instead. */
    cat(pose = 'idle', o = {}) { return drawCat(coatOf(o.coat), pose, o); },
    /** Miso the grey tabby: same poses as Mochi. */
    miso(pose = 'idle', o = {}) { return drawCat(COATS.miso, pose, o); },
    mood(key = 'calm', o = {}) {
      const m = MOODS[key] || MOODS.calm;
      const inner = `<g transform="translate(0 4)${m.tilt ? ` rotate(${m.tilt})` : ''}"><g class="art-head">${catHead({ ...m, coat: coatOf(o.coat), sw: 3.4, whiskers: false })}</g></g>`;
      return svg('mood', MOODS[key] ? key : 'calm', '-41 -41 82 82', o.size, inner, { life: true, cls: o.className });
    },
    icon(name, o = {}) {
      const inner = ICONS[name] || ICONS.sparkle;
      const sw = o.stroke || 2;
      return svg('icon', name, '0 0 24 24', o.size || 24,
        `<g fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`,
        { cls: `art-icon-${name}${o.className ? ' ' + o.className : ''}`, style: o.color ? `color:${o.color}` : '' });
    },
    paw(o = {}) {
      // Rating icon: a little teacup (was a paw; the name is kept so every caller keeps working).
      const filled = !!o.filled;
      const body = 'M6,13 H23 V17.5 C23,23 19.2,26.6 14.5,26.6 C9.8,26.6 6,23 6,17.5 Z';
      let inner;
      if (filled) {
        inner =
          `<path d="M11.6,3.2 C10,5.4 13.2,6.8 11.6,9.6 M17,3.6 C15.4,5.8 18.6,7.2 17,10" fill="none" stroke="#f0c66b" stroke-width="1.6" stroke-linecap="round" class="art-paw-steam"/>` +
          `<path d="M22.6,15 C28.2,14.6 28.2,22.4 21.8,21.6" fill="none" stroke="${C.boxPinkD}" stroke-width="2.2" stroke-linecap="round"/>` +
          `<ellipse cx="14.5" cy="28" rx="11" ry="2" fill="#f3d987" stroke="#b8892a" stroke-width="1.4"/>` +
          `<path d="${body}" fill="#fff4e2" stroke="${C.boxPinkD}" stroke-width="1.9" stroke-linejoin="round"/>` +
          `<path d="M6.4,19.2 H22.6" stroke="#e0457a" stroke-width="2.4"/>` +
          `<ellipse cx="14.5" cy="13.3" rx="8" ry="2.1" fill="#d9a441" stroke="${C.boxPinkD}" stroke-width="1.4"/>` +
          `<ellipse cx="11.6" cy="13" rx="2.2" ry=".6" fill="#fff3c4" opacity=".9"/>`;
      } else {
        const st = 'stroke="currentColor" stroke-opacity=".55" stroke-width="1.8" stroke-linejoin="round"';
        inner =
          `<path d="M22.6,15 C28.2,14.6 28.2,22.4 21.8,21.6" fill="none" stroke-linecap="round" ${st}/>` +
          `<ellipse cx="14.5" cy="28" rx="11" ry="2" fill="currentColor" fill-opacity=".08" ${st}/>` +
          `<path d="${body}" fill="currentColor" fill-opacity=".1" ${st}/>`;
      }
      return svg('paw', filled ? 'filled' : 'empty', '0 0 32 32', o.size || 32, `<g class="art-paw-shape">${inner}</g>`, { cls: o.className });
    },
    cup(o = {}) {
      const liquor = liquorColor(o.liquor);
      const level = Math.max(0, Math.min(1, o.level ?? 1));
      const inner = `<ellipse cx="50" cy="86" rx="44" ry="9.5" fill="${C.porcelain}" ${S()}/>` +
        `<ellipse cx="50" cy="85" rx="37" ry="7" fill="none" stroke="${C.boxPink}" stroke-width="1.6" opacity=".8"/>` +
        `<ellipse cx="50" cy="84.5" rx="26" ry="4.8" fill="${C.porcelainShade}"/>` +
        cupParts(nid(), { liquor, steam: o.steam });
      return svg('cup', o.steam ? 'steam' : 'still', '0 0 100 100', o.size, inner,
        { cls: o.className, style: `--level:${level};--liquor:${liquor}` });
    },
    deco(name, o = {}) {
      const d = decoInner(name);
      return svg('deco', name, d.vb, o.size, d.inner, { cls: o.className });
    },
    /** Parse markup into a live SVG element (handy for animating parts). */
    el(markup) {
      const t = document.createElement('template');
      t.innerHTML = markup.trim();
      return t.content.firstElementChild;
    },
  };
  window.Art = Art;
})();
