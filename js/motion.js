/* Motion: springs, tilt and small helpers. Shared by every module. */
'use strict';
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- closed-form damped spring, 0 → 1 ---------- */
  function spring(t, k = 170, d = 26) {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(k), z = d / (2 * w0);
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }
  // how long until a spring has settled (|1 - x| < eps and slow)
  function settleTime(k, d, eps = 0.001) {
    for (let t = 0.05; t < 6; t += 0.02) {
      let ok = true;
      for (let s = t; s < t + 0.3; s += 0.03) if (Math.abs(1 - spring(s, k, d)) > eps) { ok = false; break; }
      if (ok) return t;
    }
    return 6;
  }

  /**
   * animate({ from, to, k, d, delay, onUpdate(v, p), onDone }) → { stop(), finished: Promise }
   * from/to can be numbers or objects of numbers ({x:0, s:1}).
   */
  function animate(o) {
    const k = o.k ?? 170, d = o.d ?? 26, delay = (o.delay || 0) / 1000;
    const from = o.from ?? 0, to = o.to ?? 1;
    const isObj = typeof from === 'object';
    const dur = reduced ? Math.min(settleTime(k, d), 0.25) : settleTime(k, d);
    let raf, stopped = false, resolve;
    const finished = new Promise((r) => (resolve = r));
    const t0 = performance.now();
    const val = (p) => {
      if (!isObj) return from + (to - from) * p;
      const out = {};
      for (const key in to) out[key] = from[key] + (to[key] - from[key]) * p;
      return out;
    };
    function frame(now) {
      if (stopped) return;
      const t = (now - t0) / 1000 - delay;
      if (t < 0) { raf = requestAnimationFrame(frame); return; }
      const p = reduced ? Math.min(1, t / dur) : spring(t, k, d);
      if (t >= dur) {
        o.onUpdate && o.onUpdate(val(1), 1);
        o.onDone && o.onDone();
        resolve();
        return;
      }
      o.onUpdate && o.onUpdate(val(p), p);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { stop() { stopped = true; cancelAnimationFrame(raf); resolve(); }, finished };
  }

  /** Spring an element's transform. to = {x,y,s,sx,sy,r,o} (px, scale, deg, opacity). */
  function to(el, target, opts = {}) {
    const cur = el.__m || { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1 };
    // Merge with the previous goal, not the in-flight value: if a press interrupts an entrance,
    // the button still finishes arriving (full opacity, right place) instead of freezing half-way.
    const goal = { ...cur, ...(el.__goal || {}), ...target };
    el.__goal = goal;
    if (el.__mAnim) el.__mAnim.stop();
    el.style.willChange = 'transform, opacity';
    el.__mAnim = animate({
      from: { ...cur }, to: goal, k: opts.k, d: opts.d, delay: opts.delay,
      onUpdate(v) {
        el.__m = v;
        el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) rotate(${v.r}deg) scale(${v.s * v.sx}, ${v.s * v.sy})`;
        el.style.opacity = v.o;
      },
      onDone() { el.style.willChange = ''; opts.onDone && opts.onDone(); },
    });
    return el.__mAnim.finished;
  }
  /** Set the transform state instantly (no animation). */
  function set(el, state) {
    const v = { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1, ...(el.__m || {}), ...state };
    el.__m = v;
    el.__goal = { ...(el.__goal || v), ...state };
    el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) rotate(${v.r}deg) scale(${v.s * v.sx}, ${v.s * v.sy})`;
    el.style.opacity = v.o;
  }
  /** Quick squash & stretch "boing" on an element. */
  function boing(el, amount = 0.12) {
    set(el, { sx: 1 + amount, sy: 1 - amount });
    return to(el, { sx: 1, sy: 1 }, { k: 260, d: 12 });
  }
  /** Press feedback for any button-like element (adds listeners once). */
  function pressable(el, sound = 'tap') {
    if (el.__pressable) return el;
    el.__pressable = true;
    const down = () => { to(el, { s: 0.94 }, { k: 400, d: 30 }); };
    const up = () => { to(el, { s: 1 }, { k: 260, d: 14 }); };
    el.addEventListener('pointerdown', () => { down(); if (sound) sfx.play(sound); });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    return el;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 120) : ms));
  function rng(seed = 1) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };

  /* ---------- tilt (gyro on phone, pointer on desktop) ---------- */
  const tilt = {
    x: 0, y: 0, enabled: false, _subs: new Set(), _tx: 0, _ty: 0, _raf: 0,
    subscribe(fn) { this._subs.add(fn); fn(this); this._loop(); return () => this._subs.delete(fn); },
    _emit() { this._subs.forEach((fn) => fn(this)); },
    _loop() {
      if (this._raf) return;
      const step = () => {
        // smooth toward target (critically-damped-ish lerp)
        this.x += (this._tx - this.x) * 0.12;
        this.y += (this._ty - this.y) * 0.12;
        this._emit();
        this._raf = this._subs.size ? requestAnimationFrame(step) : 0;
      };
      this._raf = requestAnimationFrame(step);
    },
    /** Must be called from a user gesture on iOS (asks permission once). */
    async enable() {
      if (this.enabled || reduced) return this.enabled;
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const res = await DeviceOrientationEvent.requestPermission();
          if (res !== 'granted') return false;
        }
      } catch (_) { return false; }
      let base = null;
      window.addEventListener('deviceorientation', (e) => {
        if (e.beta == null) return;
        if (!base) base = { b: e.beta, g: e.gamma };
        // slowly re-centre so it follows how she naturally holds the phone
        base.b += (e.beta - base.b) * 0.01;
        base.g += (e.gamma - base.g) * 0.01;
        this._tx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 20));
        this._ty = Math.max(-1, Math.min(1, (e.beta - base.b) / 20));
      });
      this.enabled = true;
      return true;
    },
  };
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      tilt._tx = (e.clientX / innerWidth) * 2 - 1;
      tilt._ty = (e.clientY / innerHeight) * 2 - 1;
    });
  }

  /* ---------- very soft sounds ----------
     Only gentle, pure tones (felt-piano style): slow attacks, long soft fades, warm filter, quiet.
     No samples and no noise, so nothing can click, pop or hiss. All notes come from one calm key
     (C major pentatonic + maj7 colours) so every sound fits with every other. Most UI stays silent. */
  const sfx = {
    muted: localStorage.getItem('tea-sounds') === '0',
    ctx: null,
    setMuted(m) { this.muted = m; localStorage.setItem('tea-sounds', m ? '0' : '1'); },
    _ac() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.master.gain.value = 1.6;
        const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2200; warm.Q.value = 0.3;
        this.master.connect(warm); warm.connect(c.destination);
        // a little air: a soft, dark, smooth room (smoothed noise impulse, so no hiss)
        const len = Math.floor(c.sampleRate * 1.6), imp = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = imp.getChannelData(ch); let lp = 0;
          for (let i = 0; i < len; i++) { lp += 0.05 * ((Math.random() * 2 - 1) - lp); d[i] = lp * 3 * Math.min(1, i / (c.sampleRate * 0.02)) * Math.pow(1 - i / len, 3); }
        }
        const verb = c.createConvolver(); verb.buffer = imp;
        const wet = c.createGain(); wet.gain.value = 0.18;
        warm.connect(verb); verb.connect(wet); wet.connect(c.destination);
      }
      if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
      return this.ctx;
    },
    // one soft "felt piano" note
    _note(freq, { at = 0, vol = 0.03, attack = 0.012, len = 0.9 } = {}) {
      const c = this.ctx, t = c.currentTime + 0.01 + at;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.setTargetAtTime(0, t + attack, len / 4);
      [[1, 1], [2, 0.12], [3, 0.03]].forEach(([mul, amt]) => {
        const o = c.createOscillator(), og = c.createGain();
        o.type = 'sine'; o.frequency.value = freq * mul; og.gain.value = amt;
        o.connect(og); og.connect(g); o.start(t); o.stop(t + attack + len * 1.6);
      });
      g.connect(this.master);
    },
    N: { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, F4: 349.23, A3: 220 },
    play(name) {
      if (this.muted) return;
      const c = this._ac(); if (!c) return;
      const n = this.N, p = (f, o) => this._note(f, o);
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      switch (name) {
        case 'stamp': p(pick([n.C5, n.D5, n.E5, n.G5, n.A5]), { vol: 0.035, len: 0.7 }); break;      // a teacup rating
        case 'pop': p(pick([n.G4, n.A4, n.C5]), { vol: 0.022, len: 0.5 }); break;                       // picking a chip
        case 'open': [n.C5, n.E5, n.G5, n.B5].forEach((f, i) => p(f, { at: i * 0.14, vol: 0.026, attack: 0.03, len: 1.6 })); break; // the lid opens
        case 'chime': [n.F4, n.A4, n.C5, n.E5].forEach((f, i) => p(f, { at: i * 0.05, vol: 0.022, attack: 0.25, len: 2.6 })); break; // tea is ready
        case 'tada': [n.C5, n.E5, n.G5, n.B5, n.D5 * 2].forEach((f, i) => p(f, { at: i * 0.11, vol: 0.022, attack: 0.02, len: 1.4 })); break; // a tea is saved
        case 'sparkle': p(n.E6, { vol: 0.01, len: 0.8 }); break;
        case 'meow': case 'purr': case 'squeak': case 'bubble': p(n.A5, { vol: 0.016, len: 0.35 }); p(n.E5, { at: 0.12, vol: 0.016, len: 0.5 }); break; // a tiny "mrrp"
        default: break; // tap, paper, whoosh, pour, drum, tick: silent on purpose
      }
    },
  };
  document.addEventListener('visibilitychange', () => { if (sfx.ctx) { if (document.hidden) sfx.ctx.suspend(); else sfx.ctx.resume(); } });
  // iOS only lets audio start from a real tap (touchend / click); keep trying until it runs
  const UNLOCK = ['touchend', 'click', 'keydown'];
  const unlock = () => {
    if (sfx.muted) return;
    const c = sfx._ac();
    if (c && c.state === 'running') UNLOCK.forEach((e) => window.removeEventListener(e, unlock, true));
  };
  UNLOCK.forEach((e) => window.addEventListener(e, unlock, true));

  window.Motion = { spring, settleTime, animate, to, set, boing, pressable, wait, rng, haptic, tilt, sfx, reduced };
})();
