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

  /* No audio in this app (by request). sfx.play() is kept as a silent no-op so callers stay simple. */
  const sfx = { muted: true, play() {} };

  window.Motion = { spring, settleTime, animate, to, set, boing, pressable, wait, rng, haptic, tilt, sfx, reduced };
})();
