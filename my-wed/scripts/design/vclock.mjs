// A virtual clock for frame-by-frame recordings (tiktok-frames.mjs, guide-video.mjs): install with
// context.addInitScript(CLOCK), then window.__tick(ms) advances timers, requestAnimationFrame, performance.now, Date
// and every CSS animation, transition and element.animate() by exactly that much.
export const CLOCK = () => {
  let vt = 0;
  const RealDate = Date;
  const base = window.__VCLOCK_BASE ?? RealDate.now(); // TIKTOK_NOW: the recording's date (demo countdowns)
  performance.now = () => vt;
  class VDate extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(base + vt);
    }
    static now() {
      return base + vt;
    }
  }
  window.Date = VDate;
  let timers = [];
  let next = 1;
  window.setTimeout = (fn, ms = 0, ...args) => {
    timers.push({ id: next, at: vt + Math.max(0, Number(ms) || 0), fn, args });
    return next++;
  };
  window.setInterval = (fn, ms = 0, ...args) => {
    const every = Math.max(1, Number(ms) || 0);
    timers.push({ id: next, at: vt + every, every, fn, args });
    return next++;
  };
  window.clearTimeout = window.clearInterval = (i) => {
    timers = timers.filter((t) => t.id !== i);
  };
  let rafs = [];
  window.requestAnimationFrame = (fn) => {
    rafs.push({ id: next, fn });
    return next++;
  };
  window.cancelAnimationFrame = (i) => {
    rafs = rafs.filter((r) => r.id !== i);
  };
  const started = new WeakMap();
  const over = new WeakSet();
  window.__tick = (dt) => {
    const end = vt + dt;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0];
      if (!t || t.at > end) break;
      vt = t.at;
      if (t.every) t.at += t.every;
      else timers.shift();
      try {
        if (typeof t.fn === "function") t.fn(...t.args);
      } catch (e) {
        console.error(e);
      }
    }
    vt = end;
    const due = rafs;
    rafs = [];
    due.forEach((r) => {
      try {
        r.fn(vt);
      } catch (e) {
        console.error(e);
      }
    });
    // CSS animations and transitions, and element.animate(): each runs from the virtual moment it first appeared.
    // One that reaches its end is finished for real, so its "finish"/"animationend" fires (Mẫu 3 removes its burst
    // petals there; held paused past the end they would freeze on the screen)
    document.getAnimations().forEach((a) => {
      if (over.has(a)) return;
      let s = started.get(a);
      if (s === undefined) {
        s = vt - (a.currentTime || 0);
        started.set(a, s);
        a.pause();
      }
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      if (Number.isFinite(end) && vt - s >= end) {
        over.add(a);
        a.finish();
      } else a.currentTime = vt - s;
    });
  };
};
