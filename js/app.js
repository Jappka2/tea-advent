/* Tea Advent: app shell. Calendar, editor, storage, glue for the door ritual and the My Teas page.
   Everything is stored on this device (IndexedDB). Nothing leaves the phone. */
'use strict';

const YEAR = 2026;

// Exact layout of her Bird & Blend box: 6 columns x 4 rows.
const LAYOUT = [
  8, 9, 4, 21, 24, 3,
  15, 22, 17, 14, 1, 12,
  6, 13, 20, 7, 16, 19,
  23, 18, 11, 2, 5, 10,
];
const doorColor = (day) => { const i = LAYOUT.indexOf(day); return (Math.floor(i / 6) + (i % 6)) % 2 === 0 ? 'pink' : 'green'; };

const CATS = [
  { k: 'taste', i: 'cup', l: 'Taste' },
  { k: 'aroma', i: 'leaf', l: 'Smell' },
  { k: 'look', i: 'sparkle', l: 'Colour & look' },
  { k: 'cosy', i: 'heart', l: 'Cosiness' },
  { k: 'again', i: 'restore', l: 'Drink again?' },
];
const TYPES = [['Rooibos', '#b5532f'], ['Herbal', '#c9a640'], ['Fruit', '#c92a5c'], ['Other', '#8a5a3a']];
const MOODS = [['love', 'In love'], ['cosy', 'Cosy'], ['calm', 'Calm'], ['curious', 'Curious'], ['meh', 'Meh'], ['nope', 'Nope']];
const BREW = [['3', '3 min'], ['4', '4 min'], ['4+', '4+ min']];
const MILK = [['no', 'nomilk', 'No milk'], ['yes', 'milk', 'With milk']];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = window.Motion;

/* Art with graceful fallbacks (so the app never breaks if a pose is missing) */
const A = new Proxy({}, {
  get: (_, fn) => (...args) => {
    try { if (window.Art && typeof Art[fn] === 'function') return Art[fn](...args); } catch (e) { console.warn('Art', fn, e); }
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="currentColor" opacity=".5"/></svg>';
  },
});
// Miso, the second cat (grey tabby). Falls back to the cat art until Art.miso exists.
const miso = (pose, opts) => (window.Art && typeof Art.miso === 'function') ? A.miso(pose, opts) : A.cat(pose === 'bath' ? 'sip' : pose, opts);

let state = { name: '', entries: {}, lastBackup: 0, iosHintClosed: false, tiltOn: true };
let db = null;
let draft = null;
let dirty = false;
let firstCalendarRender = true;

/* ---------- storage ---------- */
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('tea-advent', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function dbGet(key) {
  return new Promise((res) => {
    const q = db.transaction('kv').objectStore('kv').get(key);
    q.onsuccess = () => res(q.result);
    q.onerror = () => res(null);
  });
}
function dbPut(key, val) {
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
async function persist() {
  try { await dbPut('state', state); } catch (e) { toast('Could not save. Is the phone storage full?'); throw e; }
  try {
    const lite = { ...state, entries: {} };
    for (const [d, e] of Object.entries(state.entries)) lite.entries[d] = { ...e, photo: '' };
    localStorage.setItem('tea-advent-lite', JSON.stringify(lite));
  } catch (_) {}
}
async function loadState() {
  try {
    db = await openDB();
    const s = await dbGet('state');
    if (s) { state = { ...state, ...s }; return; }
  } catch (_) {}
  try {
    const lite = JSON.parse(localStorage.getItem('tea-advent-lite') || 'null');
    if (lite) state = { ...state, ...lite };
  } catch (_) {}
}

/* ---------- helpers ---------- */
function unlockedDay() {
  // ?all=1 unlocks every door for testing, but only on this computer (never on the real site)
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('all')) return 24;
  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  if (y > YEAR) return 24;
  if (y < YEAR || m < 11) return 0;
  return Math.min(d.getDate(), 24);
}
function overall(e) {
  const v = CATS.map((c) => (e.ratings || {})[c.k] || 0).filter(Boolean);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
const liquor = (t) => (TYPES.find((x) => x[0] === t) || [, '#b5532f'])[1];
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const dateLabel = (day) => new Date(YEAR, 11, day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function cubeHTML(day, extra = '') {
  return `<span class="paper"></span><span class="num">${day}</span>
    <span class="twinkle a">${A.icon('sparkle')}</span><span class="twinkle b">${A.icon('sparkle')}</span>${extra}`;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = A.icon(el.dataset.icon); });
}

/* ---------- sky ---------- */
function makeSnow() {
  const r = M.rng(7);
  document.querySelectorAll('.sky-layer').forEach((layer, li) => {
    const n = li ? 14 : 22;
    for (let i = 0; i < n; i++) {
      const f = document.createElement('i');
      f.className = 'flake';
      const size = li ? 3 + r() * 4 : 1.5 + r() * 2.5;
      f.style.left = r() * 100 + '%';
      f.style.width = f.style.height = size + 'px';
      f.style.opacity = li ? 0.55 + r() * 0.4 : 0.25 + r() * 0.35;
      f.style.animationDuration = (li ? 9 : 16) + r() * 10 + 's';
      f.style.animationDelay = -r() * 26 + 's';
      f.style.setProperty('--drift', (r() * 70 - 35) + 'px');
      layer.append(f);
    }
  });
}
let tiltUnsub = null;
function startTilt() {
  if (tiltUnsub || state.tiltOn === false) return;
  tiltUnsub = M.tilt.subscribe((t) => {
    const s = document.documentElement.style;
    s.setProperty('--tx', t.x.toFixed(3));
    s.setProperty('--ty', t.y.toFixed(3));
  });
}
function stopTilt() {
  if (tiltUnsub) { tiltUnsub(); tiltUnsub = null; }
  document.documentElement.style.setProperty('--tx', '0');
  document.documentElement.style.setProperty('--ty', '0');
}
async function enableTilt() {
  const ok = await M.tilt.enable();
  if (ok) { state.tiltGranted = true; persist(); startTilt(); }
  return ok;
}

/* ---------- characters on the calendar ---------- */
let bubbleTimer;
function say(text, who = 'cat', ms = 3800) {
  const perch = who === 'cat' ? $('#cat-perch') : $('#miso-perch');
  let b = perch.querySelector('.bubble');
  if (!b) { b = document.createElement('div'); b.className = 'bubble'; perch.append(b); }
  clearTimeout(bubbleTimer);
  b.classList.remove('hidden', 'out');
  b.textContent = text;
  void b.offsetWidth;
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  document.querySelectorAll('.bubble').forEach((x) => { if (x !== b) x.classList.add('hidden'); });
  bubbleTimer = setTimeout(() => { b.classList.add('out'); setTimeout(() => b.classList.add('hidden'), 260); }, ms);
}
function castPoses() {
  const h = new Date().getHours();
  const today = unlockedDay();
  const doneToday = today && state.entries[today];
  if (h >= 23 || h < 6) return { cat: 'sleep', miso: 'sleep' };
  if (doneToday) return { cat: 'love', miso: 'sip' };
  return { cat: 'peek', miso: 'bath' };
}
function renderCast() {
  const p = castPoses();
  $('#cat-perch').innerHTML = A.cat(p.cat) + ($('#cat-perch .bubble')?.outerHTML || '');
  $('#miso-perch').innerHTML = miso(p.miso);
}
function greet() {
  const today = unlockedDay();
  const h = new Date().getHours();
  const hi = h < 12 ? 'Good morning' : h < 18 ? 'Hi' : 'Good evening';
  let line;
  if (!today) line = `${hi}, ${state.name}! The first door opens on 1 December.`;
  else if (h >= 23 || h < 6) line = 'Zzz… (they are sleeping. Tea tomorrow?)';
  else if (state.entries[today]) line = pick([`You already had today's tea, ${state.name}. Mochi is proud.`, 'Same time tomorrow?', `Day ${today} is done!`]);
  else line = pick([`${hi}, ${state.name}! Door ${today} is waiting.`, `Door ${today}! Door ${today}! Open it!`, `Psst… door ${today} is today.`]);
  setTimeout(() => say(line, 'cat'), 900);
}
const CAT_LINES = ['Mrrp!', 'Is it tea time yet?', 'I helped. (I did not help.)', 'Pet me again.', 'That box smells like adventure.', 'Can I have a sip?'];
const MISO_LINES = ['Relax. Steep. Repeat.', 'I am at peace.', 'A warm cup is the answer.', 'Have you tried sitting very still?', '…', 'Wake me when the tea is ready.'];

/* ---------- calendar ---------- */
function renderCalendar() {
  $('#title').textContent = state.name ? `${state.name}'s Tea Advent` : 'Tea Advent';
  const h = new Date().getHours();
  $('#greeting').textContent = `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'} · Dec 2026`;
  const today = unlockedDay();
  const grid = $('#grid');
  grid.innerHTML = '';
  const r = M.rng(3);
  LAYOUT.forEach((day, i) => {
    const e = state.entries[day];
    const locked = day > today && !e;
    const b = document.createElement('button');
    b.className = `door ${doorColor(day)}`;
    b.dataset.day = day;
    b.setAttribute('aria-label', `Day ${day}`);
    b.style.setProperty('--tw', (r() * 3).toFixed(2) + 's');
    if (e) {
      b.classList.add('done');
      const sc = overall(e);
      const memo = e.photo
        ? `<span class="memo" style="background-image:url(${e.photo})"></span>`
        : `<span class="memo cupbg">${A.cup({ liquor: liquor(e.type), level: 0.8 })}</span>`;
      b.innerHTML = `${memo}<span class="badge">${day}</span>
        <span class="score">${sc ? fmt(sc) : ''}${sc ? A.paw({ filled: true }) : A.icon('check')}</span>`;
    } else {
      if (locked) b.classList.add('locked');
      else if (day === today) b.classList.add('today');
      else b.classList.add('pending');
      b.innerHTML = cubeHTML(day, !locked && day !== today ? '<span class="dot"></span>' : '');
    }
    if (firstCalendarRender && !M.reduced) {
      b.classList.add('enter');
      // drop in roughly in the order of a wave from the top-left
      b.style.setProperty('--d', (Math.floor(i / 6) * 70 + (i % 6) * 45 + r() * 40) + 'ms');
      b.style.setProperty('--rot', (r() * 16 - 8).toFixed(1) + 'deg');
      b.addEventListener('animationend', () => b.classList.remove('enter'), { once: true });
    }
    b.onclick = () => tapDoor(day, b, locked);
    grid.append(b);
  });
  firstCalendarRender = false;

  const n = Object.keys(state.entries).length;
  const pct = (n / 24) * 100;
  requestAnimationFrame(() => {
    $('#progress-bar').style.width = pct + '%';
  });
  $('#progress-text').textContent = `${n} / 24`;
  renderCast();
  renderBanners();
  renderTodayCard();
}

function renderTodayCard() {
  const c = $('#today-card');
  const today = unlockedDay();
  const e = today && state.entries[today];
  const sleeps = Math.max(0, 24 - (today || 0));
  let html;
  if (!today) {
    html = `<div class="tc-art">${miso('sleep')}</div><div class="tc-body"><div class="tc-eyebrow">Almost time</div><div class="tc-title">The first door opens on 1 December</div></div>`;
  } else if (e) {
    const sc = overall(e);
    html = `<div class="tc-photo">${e.photo ? `<img src="${e.photo}" alt="">` : A.cup({ liquor: liquor(e.type), level: 0.8, steam: true })}</div>
      <div class="tc-body"><div class="tc-eyebrow">Today's cup · day ${today}</div><div class="tc-title">${esc(e.name || 'A mystery tea')}</div>
      <div class="tc-paws">${[1, 2, 3, 4, 5].map((v) => `<span class="${v <= Math.round(sc) ? 'lit' : ''}">${A.paw({ filled: v <= Math.round(sc) })}</span>`).join('')}</div></div>`;
  } else {
    html = `<div class="tc-art">${A.cat('surprised')}</div><div class="tc-body"><div class="tc-eyebrow">Day ${today} · ${new Date(YEAR, 11, today).toLocaleDateString('en-GB', { weekday: 'long' })}</div>
      <div class="tc-title">Your cube is waiting</div><div class="tc-sub">Tap the glowing door in the box</div></div>`;
  }
  const foot = today < 24
    ? `<div class="tc-foot"><span>${A.icon('trophy')}</span>See your favourite teas so far</div>`
    : `<div class="tc-foot"><span>${A.icon('trophy')}</span>All 24 doors open · see your favourites</div>`;
  c.innerHTML = `<div class="tc-main">${html}</div>${foot}`;
  c.onclick = () => {
    if (e) return openEditor(today);
    const door = $(`.door[data-day="${today}"]`);
    if (door) { M.boing(door, 0.2); M.sfx.play('sparkle'); }
  };
  c.querySelector('.tc-foot').onclick = (ev) => { ev.stopPropagation(); document.querySelector('.tab[data-view=wrapped]').click(); };
}

function renderBanners() {
  const box = $('#banners');
  box.innerHTML = '';
  if (isIOS && !standalone && !state.iosHintClosed) {
    box.append(banner('share', 'Add me to your Home Screen: tap <b>Share</b>, then <b>Add to Home Screen</b>. I open like a real app and keep your ratings safe.', () => { state.iosHintClosed = true; persist(); renderBanners(); }));
  }
  const n = Object.keys(state.entries).length;
  if (n >= 3 && Date.now() - (state.lastBackup || 0) > 6 * 864e5) {
    const b = banner('backup', `You've rated ${n} teas. Save a quick backup so they're safe forever.`, null);
    b.classList.add('go');
    b.onclick = () => openSettings();
    box.append(b);
  }
}
function banner(icon, html, onClose) {
  const d = document.createElement('div');
  d.className = 'banner';
  d.innerHTML = `<span class="b-ico">${A.icon(icon)}</span><span class="b-text">${html}</span>${onClose ? `<button class="b-x" aria-label="Dismiss">${A.icon('close')}</button>` : ''}`;
  if (onClose) d.querySelector('.b-x').onclick = (ev) => { ev.stopPropagation(); onClose(); };
  return d;
}

function tapDoor(day, el, locked) {
  if (locked) {
    M.sfx.play('squeak');
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    const today = unlockedDay();
    const n = day - today;
    say(today ? pick([`No peeking! Day ${day} opens in ${n} day${n > 1 ? 's' : ''}.`, `Patience… ${n} more sleep${n > 1 ? 's' : ''}!`, 'Mochi is guarding that one.']) : `That one opens on ${day} December.`, 'cat', 2600);
    return;
  }
  if (state.entries[day]) { M.sfx.play('pop'); return openEditor(day); }
  M.sfx.play('tap');
  if (window.Ritual && typeof Ritual.open === 'function') {
    const rect = el.getBoundingClientRect();
    el.style.visibility = 'hidden';
    document.body.classList.add('overlay-open');
    try {
      Ritual.open({
        day, fromRect: rect, color: doorColor(day), typeHint: '', note: null,
        onRate: (info) => { el.style.visibility = ''; document.body.classList.remove('overlay-open'); openEditor(day, info || {}); },
        onClose: () => { el.style.visibility = ''; document.body.classList.remove('overlay-open'); },
      });
      return;
    } catch (e) { console.error(e); el.style.visibility = ''; }
  }
  openEditor(day);
}

/* ---------- editor ---------- */
function openEditor(day, info = {}) {
  const e = state.entries[day];
  if (!e && day > unlockedDay()) return; // future doors stay closed until their day
  draft = e ? JSON.parse(JSON.stringify(e)) : {
    day, name: '', type: info.type || '', photo: '', ratings: {}, mood: '', where: '',
    brew: info.brew || '', milk: '', second: '', notes: '', created: Date.now(),
  };
  dirty = !e && !!(info.type || info.brew);
  renderEditor(!!e);
  const sheet = $('#editor');
  sheet.classList.remove('hidden', 'closing');
  $('#editor .sheet-inner').scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeSheet(id) {
  const s = $('#' + id);
  s.classList.add('closing');
  setTimeout(() => { s.classList.add('hidden'); s.classList.remove('closing'); }, 280);
  document.body.style.overflow = '';
}
function closeEditor(force) {
  if (!force && dirty && !confirm('Close without saving?')) return;
  closeSheet('editor');
  draft = null;
}

const chip = (act, v, label, inner, on) => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(v)}">${inner}${esc(label)}</button>`;

function renderEditor(existing) {
  const d = draft;
  $('#editor-body').innerHTML = `
    <div class="sheet-grab"></div>
    <div class="ed-hero">
      <div class="ed-day door ${doorColor(d.day)}">${cubeHTML(d.day)}</div>
      <div class="ed-title"><h2>${existing ? esc(d.name || 'Day ' + d.day) : 'Day ' + d.day}</h2><div class="sub">${dateLabel(d.day)}</div></div>
      <button class="icon-btn dark" data-act="close" aria-label="Close">${A.icon('close')}</button>
    </div>

    <button class="photo-drop" data-act="photo">${photoInner()}</button>

    <label class="field"><span>Which tea is it?</span>
      <input id="ed-name" type="text" maxlength="60" placeholder="Name from the cube" value="${esc(d.name)}">
    </label>

    <div class="section-label">Kind of tea</div>
    <div class="chips" data-group="type">${TYPES.map(([t, c]) => chip('type', t, t, `<span class="swatch" style="background:${c}"></span>`, d.type === t)).join('')}</div>

    <div class="section-label">Your ratings</div>
    <div class="ratings">
      ${CATS.map((c) => `
        <div class="rate-row">
          <div class="rl"><span class="r-ico">${A.icon(c.i)}</span>${c.l}</div>
          <div class="paws" data-cat="${c.k}">
            ${[1, 2, 3, 4, 5].map((v) => `<button class="paw ${(d.ratings[c.k] || 0) >= v ? 'lit' : ''}" data-act="rate" data-cat="${c.k}" data-v="${v}" aria-label="${v} of 5"><span class="off">${A.paw({ filled: false })}</span><span class="on">${A.paw({ filled: true })}</span></button>`).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="overall"><div class="ov-art" id="ov-art"></div><div class="ov-lbl">Overall<br><small>the average of your cups</small></div><div class="ov-num" id="ov-num">–</div></div>

    <div class="section-label">How did it make you feel?</div>
    <div class="moods" data-group="mood">${MOODS.map(([k, l]) => `<button class="mood ${d.mood === k ? 'on' : ''}" data-act="mood" data-v="${k}"><span class="m-face">${A.mood(k)}</span>${l}</button>`).join('')}</div>


    <div class="section-label">How you brewed it</div>
    <div class="chips" data-group="brew">${BREW.map(([k, l]) => chip('brew', k, l, `<span class="c-ico">${A.icon('clock')}</span>`, d.brew === k)).join('')}</div>
    <div style="height:8px"></div>
    <div class="chips" data-group="milk">${MILK.map(([k, i, l]) => chip('milk', k, l, `<span class="c-ico">${A.icon(i)}</span>`, d.milk === k)).join('')}</div>


    <div class="section-label">A little note to future you</div>
    <label class="field"><textarea id="ed-notes" maxlength="1500" placeholder="What did it taste like? What did it remind you of? What happened today?">${esc(d.notes)}</textarea></label>

    <div class="save-bar">
      <button class="btn foil" data-act="save">${existing ? 'Save changes' : 'Save this tea'}</button>
      ${existing ? '<button class="btn danger" data-act="delete">Delete this entry</button>' : ''}
    </div>`;
  updateOverall(false);
  $('#ed-name').oninput = (ev) => { draft.name = ev.target.value; dirty = true; };
  $('#ed-notes').oninput = (ev) => { draft.notes = ev.target.value; dirty = true; };
  $('#editor-body').querySelectorAll('.btn, .chip, .mood, .photo-drop').forEach((b) => M.pressable(b, null));
}
function photoInner() {
  return draft.photo
    ? `<img src="${draft.photo}" alt=""><span class="change">${A.icon('camera')}Change photo</span>`
    : `<span class="ph"><span class="ph-art">${A.cat('paw')}</span><span class="ph-cam"><span>${A.icon('camera')}</span>Add a photo<br>of your cup</span></span>`;
}
let lastOvPose = '';
function updateOverall(animate = true) {
  const o = overall(draft);
  $('#ov-num').textContent = o ? fmt(o) : '–';
  const pose = !o ? 'idle' : o >= 4.5 ? 'love' : o >= 3.5 ? 'happy' : o >= 2.5 ? 'sip' : 'unimpressed';
  if (pose !== lastOvPose || !animate) {
    lastOvPose = pose;
    const art = $('#ov-art');
    art.innerHTML = A.cat(pose);
    if (animate) M.boing(art, 0.18);
  }
}

$('#editor').addEventListener('click', async (ev) => {
  if (ev.target.id === 'editor') return closeEditor();
  const t = ev.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act, v = t.dataset.v;
  switch (act) {
    case 'close': return closeEditor();
    case 'photo': return $('#file-photo').click();
    case 'rate': {
      const cat = t.dataset.cat, n = +v;
      const prev = draft.ratings[cat] || 0;
      draft.ratings[cat] = prev === n ? 0 : n;
      const val = draft.ratings[cat];
      t.parentElement.querySelectorAll('.paw').forEach((p) => {
        const pv = +p.dataset.v, lit = pv <= val;
        if (lit && !p.classList.contains('lit')) p.style.setProperty('--sd', Math.max(0, pv - prev - 1) * 55 + 'ms');
        p.classList.toggle('lit', lit);
      });
      M.sfx.play(val ? 'stamp' : 'tap');
      M.haptic(6);
      dirty = true;
      return updateOverall();
    }
    case 'mood': {
      draft.mood = draft.mood === v ? '' : v;
      t.parentElement.querySelectorAll('.mood').forEach((c) => c.classList.toggle('on', c.dataset.v === draft.mood));
      if (draft.mood) M.sfx.play(v === 'nope' || v === 'meh' ? 'squeak' : 'meow');
      dirty = true;
      return;
    }
    case 'type': case 'brew': case 'milk': {
      draft[act] = draft[act] === v ? '' : v;
      t.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c.dataset.v === draft[act]));
      M.sfx.play('pop');
      dirty = true;
      return;
    }
    case 'save': {
      const hasRating = Object.values(draft.ratings).some(Boolean);
      if (!draft.name.trim() && !hasRating) { M.sfx.play('squeak'); return toast('Add a name or at least one cup first'); }
      draft.updated = Date.now();
      const isNew = !state.entries[draft.day];
      const day = draft.day;
      state.entries[day] = draft;
      await persist();
      closeEditor(true);
      renderCalendar();
      const door = $(`.door[data-day="${day}"]`);
      if (door) door.classList.add('flip-in');
      if (isNew) celebrate(day);
      else { M.sfx.play('pop'); toast('Changes saved'); }
      if (!$('#view-wrapped').classList.contains('hidden')) renderWrappedTab();
      return;
    }
    case 'delete': {
      if (!confirm(`Delete your entry for day ${draft.day}? This can't be undone.`)) return;
      delete state.entries[draft.day];
      await persist();
      closeEditor(true);
      renderCalendar();
      if (!$('#view-wrapped').classList.contains('hidden')) renderWrappedTab();
      toast('Entry deleted');
      return;
    }
  }
});

$('#file-photo').addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f || !draft) return;
  try {
    draft.photo = await compress(f);
    dirty = true;
    $('#editor .photo-drop').innerHTML = photoInner();
    M.sfx.play('sparkle');
  } catch (_) { toast("Couldn't read that photo, try another one"); }
});
function compress(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1000, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s);
      c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
    img.src = url;
  });
}

/* ---------- celebration after saving a new tea ---------- */
function celebrate(day) {
  const n = Object.keys(state.entries).length;
  const lines = n === 24 ? 'All 24 teas tasted!' : n === 12 ? 'Halfway there!' : pick(['Tea-riffic!', 'Another memory saved', 'Purrfect', 'Steeped & saved', 'Lovely!']);
  const bg = document.createElement('div'); bg.className = 'celebrate-bg';
  const wrap = document.createElement('div'); wrap.className = 'celebrate';
  const tea = state.entries[day] && state.entries[day].name ? state.entries[day].name : '';
  wrap.innerHTML = `<div class="cel-cast"><div class="cel-text"><span class="cel-pill">${esc(lines)}</span>${tea ? `<span class="cel-tea">${esc(tea)} · day ${day}</span>` : ''}</div><div class="cel-miso">${miso('happy')}</div><div class="cel-cat">${A.cat('happy')}</div></div>`;
  document.body.append(bg, wrap);
  document.body.classList.add('celebrating');
  const misoEl = wrap.querySelector('.cel-miso'), cat = wrap.querySelector('.cel-cat'), txt = wrap.querySelector('.cel-text');
  M.set(misoEl, { x: -260, r: -12 }); M.set(cat, { y: 260, s: 0.6 }); M.set(txt, { y: 20, s: 0.4, o: 0 });
  M.sfx.play('tada');
  M.to(misoEl, { x: 0, r: 0 }, { k: 200, d: 16 });
  M.to(cat, { y: 0, s: 1 }, { k: 260, d: 13, delay: 120 });
  M.to(txt, { y: 0, s: 1, o: 1 }, { k: 240, d: 15, delay: 260 });
  setTimeout(() => M.sfx.play('meow'), 450);
  // tea-leaf & sparkle confetti with simple ballistic paths
  const r = M.rng(day * 31);
  for (let i = 0; i < 26; i++) {
    const bit = document.createElement('span');
    bit.className = 'leaf-bit';
    bit.style.color = ['#8cc63f', '#f0c66b', '#e0457a', '#fff3c4'][i % 4];
    bit.innerHTML = A.icon(i % 3 ? 'leaf' : 'sparkle');
    bit.style.left = '50%'; bit.style.top = '45%';
    document.body.append(bit);
    const ang = r() * Math.PI * 2, sp = 180 + r() * 260, spin = (r() - 0.5) * 900;
    const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp - 260;
    M.animate({
      from: 0, to: 1.6, k: 40, d: 60, // we only use it as a clock
      onUpdate: (_, p) => {
        const t = p * 1.6;
        bit.style.transform = `translate(${vx * t}px, ${vy * t + 420 * t * t}px) rotate(${spin * t}deg) scale(${1 - t * 0.35})`;
        bit.style.opacity = String(Math.max(0, 1 - t * 0.7));
      },
      onDone: () => bit.remove(),
    });
  }
  const out = () => {
    M.to(misoEl, { x: -300 }, { k: 170, d: 20 });
    M.to(cat, { y: 300 }, { k: 170, d: 20 });
    M.to(txt, { o: 0, s: 0.8 }, { k: 300, d: 30 });
    bg.style.transition = 'opacity .4s'; bg.style.opacity = '0';
    setTimeout(() => { bg.remove(); wrap.remove(); document.body.classList.remove('celebrating'); }, 500);
    setTimeout(() => say(n === 24 ? 'Go see which tea won!' : pick(['That was a good one.', 'See you tomorrow!', `${24 - n} doors to go!`]), 'cat'), 600);
  };
  const timer = setTimeout(out, 2200);
  bg.onclick = () => { clearTimeout(timer); out(); };
  bg.style.pointerEvents = 'auto';
}

/* ---------- My Teas tab ---------- */
function renderWrappedTab() {
  const v = $('#view-wrapped');
  if (window.Wrapped && typeof Wrapped.renderPage === 'function') {
    try {
      Wrapped.renderPage(v, state, {
        onOpenDay: (d) => openEditor(d),
        onOpenCalendar: () => document.querySelector('.tab[data-view=calendar]').click(),
      });
      return;
    } catch (e) { console.error(e); }
  }
  v.innerHTML = '<p class="center" style="padding:60px 20px;color:#cfe0d6">Your teas will show up here.</p>';
}

/* ---------- tabs ---------- */
function moveTabPill() {
  const a = document.querySelector('.tab.active'), pill = $('#tab-pill');
  if (!a) return;
  pill.style.width = a.offsetWidth + 'px';
  pill.style.transform = `translateX(${a.offsetLeft - 5}px)`;
}
document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    if (t.classList.contains('active')) return;
    M.sfx.play('whoosh');
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
    moveTabPill();
    const w = t.dataset.view === 'wrapped';
    $('#view-calendar').classList.toggle('hidden', w);
    $('#view-wrapped').classList.toggle('hidden', !w);
    if (w) renderWrappedTab();
    else { firstCalendarRender = true; renderCalendar(); }
    scrollTo({ top: 0 });
  };
});

/* ---------- settings ---------- */
$('#tog-sound').onclick = () => {
  M.sfx.setMuted(!M.sfx.muted);
  $('#tog-sound').classList.toggle('on', !M.sfx.muted);
  M.sfx.play('stamp');
};
$('#btn-tilt').onclick = async () => {
  if (state.tiltOn !== false && tiltUnsub) {
    state.tiltOn = false; persist(); stopTilt();
    $('#btn-tilt').textContent = 'Turn on';
    return;
  }
  state.tiltOn = true; persist();
  const ok = await enableTilt();
  $('#btn-tilt').textContent = ok ? 'Turn off' : 'Not available';
  if (ok) toast('Tilt your phone!');
};

function openSettings() {
  $('#set-name').value = state.name;
  $('#backup-status').textContent = state.lastBackup
    ? `Last backup: ${new Date(state.lastBackup).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
    : 'No backup yet.';
  $('#btn-tilt').textContent = tiltUnsub ? 'Turn off' : 'Turn on';
  $('#tog-sound').classList.toggle('on', !M.sfx.muted);
  const card = $('#install-card');
  if (!standalone && isIOS) {
    card.classList.remove('hidden');
    $('#install-text').innerHTML = 'In Safari, tap <b>Share</b> and then <b>Add to Home Screen</b>. It opens full screen like a real app. Start rating from the Home Screen app, because Safari and the app keep separate data on iPhone.';
  } else card.classList.add('hidden');
  $('#settings').classList.remove('hidden', 'closing');
}
$('#open-settings').onclick = openSettings;
$('#settings').addEventListener('click', (ev) => {
  if (ev.target.id === 'settings' || ev.target.closest('[data-close]')) { closeSheet('settings'); renderCalendar(); }
});
$('#set-name').addEventListener('change', (ev) => { state.name = ev.target.value.trim(); persist(); renderCalendar(); });

$('#btn-export').onclick = async () => {
  const stamp = new Date().toISOString().slice(0, 10);
  const data = JSON.stringify({ app: 'tea-advent', version: 2, exported: Date.now(), state });
  const file = new File([data], `tea-advent-backup-${stamp}.json`, { type: 'application/json' });
  let ok = false;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Tea Advent backup' }); ok = true; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (!ok) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  state.lastBackup = Date.now();
  await persist();
  openSettings();
  M.sfx.play('chime');
  toast('Backup saved');
};
$('#file-import').addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  try {
    const parsed = JSON.parse(await f.text());
    const s = parsed.state || parsed;
    if (!s || typeof s.entries !== 'object') throw new Error('not a backup');
    const n = Object.keys(s.entries).length;
    if (!confirm(`Restore this backup with ${n} tea${n === 1 ? '' : 's'}? It replaces what's in the app now.`)) return;
    state = { ...state, ...s };
    await persist();
    closeSheet('settings');
    renderCalendar();
    toast(`Restored ${n} tea${n === 1 ? '' : 's'}`);
  } catch (_) { toast("That file doesn't look like a Tea Advent backup"); }
});

/* ---------- welcome ---------- */
function showWelcome() {
  $('#welcome').classList.remove('hidden');
  $('#wel-miso').innerHTML = miso('idle');
  $('#wel-cat').innerHTML = A.cat('happy');
  if (isIOS && !standalone) {
    const h = $('#welcome-ios');
    h.innerHTML = `<span class="ico">${A.icon('share')}</span><span>Tip: tap <b>Share</b> then <b>Add to Home Screen</b> first, and open me from there. Then I feel like a real app and keep your ratings safe.</span>`;
    h.classList.remove('hidden');
  }
  const misoEl = $('#wel-miso'), cat = $('#wel-cat');
  const parts = [...document.querySelectorAll('.wel-title span, .wel-lead, .wel-form, #welcome-ios')];
  M.set(misoEl, { x: -220, r: -10 }); M.set(cat, { y: 160, s: 0.5 });
  parts.forEach((p) => M.set(p, { y: 24, o: 0 }));
  setTimeout(() => {
    M.to(misoEl, { x: 0, r: 0 }, { k: 150, d: 17 });
    M.to(cat, { y: 0, s: 1 }, { k: 240, d: 12, delay: 350 });
    parts.forEach((p, i) => M.to(p, { y: 0, o: 1 }, { k: 170, d: 22, delay: 550 + i * 90 }));
  }, 150);
  cat.onclick = () => { M.sfx.play('meow'); M.boing(cat, 0.2); };
  misoEl.onclick = () => { M.sfx.play('squeak'); M.boing(misoEl, 0.15); };
  M.pressable($('#welcome-go'), null);
  const go = async () => {
    const n = $('#welcome-name').value.trim();
    if (!n) { $('#welcome-name').focus(); M.boing($('#welcome-name'), 0.06); return toast('Tell us your name first'); }
    state.name = n;
    M.sfx.play('chime');
    enableTilt();
    await persist();
    M.to(cat, { y: -40, s: 1.1 }, { k: 260, d: 14 });
    M.to($('.wel-stage'), { s: 0.92, o: 0 }, { k: 170, d: 24, delay: 250 });
    setTimeout(() => {
      $('#welcome').classList.add('hidden');
      showApp();
    }, 650);
  };
  $('#welcome-go').onclick = go;
  $('#welcome-name').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}

function showApp() {
  $('#app').classList.remove('hidden');
  fillIcons();
  $('#open-settings').innerHTML = A.icon('settings');
  renderCalendar();
  requestAnimationFrame(moveTabPill);
  greet();
  $('#cat-perch').onclick = (e) => {
    if (e.target.closest('.bubble')) return;
    M.sfx.play(Math.random() < 0.3 ? 'purr' : 'meow'); M.boing($('#cat-perch'), 0.15); say(pick(CAT_LINES), 'cat', 2400);
  };
  $('#miso-perch').onclick = () => { M.sfx.play('bubble'); M.boing($('#miso-perch'), 0.1); say(pick(MISO_LINES), 'miso', 2400); };
  [$('#open-settings'), ...document.querySelectorAll('.tab')].forEach((b) => M.pressable(b, null));
}

/* ---------- no zooming, like a real app ----------
   iPhone Safari ignores user-scalable=no, so block pinch-zoom here (Safari's gesture events and
   two-finger moves). Double-tap zoom is switched off with touch-action: manipulation in base.css,
   which keeps quick repeated taps (like rating several teacups) working. One-finger taps,
   scrolling and the lid swipe are untouched. */
function lockZoom() {
  const stop = (e) => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

/* ---------- start ---------- */
async function start() {
  lockZoom();
  makeSnow();
  await loadState();
  if (matchMedia('(pointer: fine)').matches) startTilt();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/localhost|127\.0\.0\.1/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }
  // iOS only allows motion access from a real tap. If she already allowed it once, re-enable it on her
  // first tap (but never on a door tap, so no prompt can ever pop up while a cube is opening).
  if (state.tiltOn !== false && state.tiltGranted) {
    window.addEventListener('click', function once(e) {
      if (e.target.closest && e.target.closest('.door')) return;
      window.removeEventListener('click', once, true);
      if (!M.tilt.enabled) enableTilt(); else startTilt();
    }, true);
  }
  window.addEventListener('resize', moveTabPill);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || $('#app').classList.contains('hidden')) return;
    if ((window.Ritual && Ritual.isOpen && Ritual.isOpen()) || !$('#editor').classList.contains('hidden')) return;
    renderCalendar();
  });
  if (!state.name) showWelcome();
  else showApp();
}
start();
