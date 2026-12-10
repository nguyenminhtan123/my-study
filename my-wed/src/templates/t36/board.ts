// Mẫu 24 (t36) "Bảng ký tên": the motion of the card, as in the approved mockup (design/t36/mockup.html).
// One screen, no scrolling. The pages (.t36-page) are stacked in place; the red heart at the bottom (or a swipe)
// turns them. The couple's photos are one layer of tiles over the pages: each page marks where it wants photos with
// spots ([data-tile]); on each turn every photo glides from its spot on this page to its spot on the next, one after
// another down the page ("wave", the owner's pick); a photo the page has no spot for waits off the side, faded.
// The heart fills with red a little more on each page and throws little ink marks when tapped.

type Box = { x: number; y: number; w: number; h: number; a: number; r: number };
type Tile = { el: HTMLElement; img: HTMLImageElement; cur: Box | null; from: Box | null; order: number; w: number; h: number };

const KEYS: (keyof Box)[] = ["x", "y", "w", "h", "a", "r"];
const clamp = (p: number) => (p < 0 ? 0 : p > 1 ? 1 : p);
const easeIO = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p: number) => 1 - Math.pow(1 - clamp(p), 3);
const sine = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(p));
const mix = (a: Box, b: Box, p: number) => {
  const o = {} as Box;
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * p;
  return o;
};

const DUR = 1150; // one photo's trip
const STEP = 42; // between photos, down the page
const TEXT_IN = 600; // the new page's words come in as the photos settle
const DOCK = 132; // room kept at the bottom of every page for the heart
const MIN_SCALE = 0.84; // a page taller than that scaled down scrolls instead (the RSVP form on a short phone)

// the ink marks a tap throws: 9 dashes in a ring, pointing out; 2 sparkles drifting up
const MARKS = [
  ...Array.from({ length: 9 }, (_, k) => ({ dash: true, ang: -90 + k * 40 + ((k * 17) % 11) - 5, r0: 40, r1: 64 + ((k * 13) % 14) })),
  { dash: false, ang: -128, r0: 38, r1: 84 },
  { dash: false, ang: -48, r0: 40, r1: 90 },
];
export const MARK_COUNT = MARKS.length;

export function startBoard(stage: HTMLElement) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const pages = Array.from(stage.querySelectorAll<HTMLElement>(".t36-page"));
  const LAST = pages.length - 1;
  const tiles: Tile[] = Array.from(stage.querySelectorAll<HTMLElement>(".t36-tile")).map((el) => ({
    el,
    img: el.querySelector("img")!,
    cur: null,
    from: null,
    order: 0,
    w: 0,
    h: 0,
  }));
  const BIG = tiles.length - 1;
  const btn = stage.querySelector<HTMLElement>(".t36-heart")!;
  const fill = stage.querySelector<HTMLElement>(".t36-fill")!;
  const hint = stage.querySelector<HTMLElement>(".t36-hint")!;
  const back = stage.querySelector<HTMLElement>(".t36-back")!;
  const marks = Array.from(stage.querySelectorAll<HTMLElement>(".t36-mark"));

  let page = 0;
  let prev = -1;
  let opened = false;
  let t0 = -1e9;
  let burstT0 = -1e9;
  let colorFrom = 0;
  let raf = 0;
  let base = { left: 0, top: 0, width: 0, height: 0 };
  // where each page wants each photo; measured when the layout changes, not every frame
  let targets: Map<number, Box>[] = [];

  const parked = (i: number): Box => ({
    x: i % 2 ? base.width + 40 : -40,
    y: base.height * (0.15 + ((i * 37) % 70) / 100),
    w: 40,
    h: 40,
    a: 0,
    r: (i % 2 ? 1 : -1) * 20,
  });
  const target = (p: number, i: number) => targets[p]?.get(i) ?? parked(i);

  // each page fits the screen above the heart: scaled down on short screens, centred in the free height
  const fit = () => {
    const room = (pages[0]?.clientHeight ?? stage.clientHeight) - DOCK;
    pages.forEach((pg) => {
      const box = pg.querySelector<HTMLElement>(".t36-pg");
      if (!box) return;
      box.style.transform = "none";
      const h = box.offsetHeight;
      const k = Math.max(MIN_SCALE, Math.min(1, room / h));
      const top = Math.max(0, (room - h * k) / 2);
      box.style.transform = `translateY(${top}px) scale(${k})`;
      box.dataset.k = String(k);
      pg.classList.toggle("t36-scroll", h * k > room + 1);
    });
  };
  const measure = () => {
    const r = stage.getBoundingClientRect();
    base = { left: r.left, top: r.top, width: r.width, height: r.height };
    targets = pages.map((pg) => {
      const k = Number(pg.querySelector<HTMLElement>(".t36-pg")?.dataset.k || 1);
      const m = new Map<number, Box>();
      pg.querySelectorAll<HTMLElement>("[data-tile]").forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        m.set(Number(el.dataset.tile), {
          x: b.left + b.width / 2 - base.left,
          y: b.top + b.height / 2 - base.top,
          w: el.offsetWidth * k,
          h: el.offsetHeight * k,
          a: 1,
          r: Number(el.dataset.rot || 0),
        });
      });
      return m;
    });
  };
  const layout = () => {
    fit();
    measure();
  };

  const step = (t: number) => {
    const e = t - t0;
    const c = opened ? colorFrom + (1 - colorFrom) * Math.min(1, e / 1200) : 0;
    tiles.forEach((tl, i) => {
      const to = target(page, i);
      let s: Box;
      let end = 0;
      if (!tl.cur || !tl.from) s = { ...to };
      else {
        const delay = tl.order * STEP;
        const p = sine((e - delay) / DUR);
        s = mix(tl.from, to, p);
        const bell = Math.sin(Math.PI * p);
        s.w *= 1 - 0.04 * bell;
        s.h *= 1 - 0.04 * bell;
        end = delay + DUR;
      }
      // at rest the photos keep breathing, barely
      const rest = reduced ? 0 : clamp((e - end) / 600);
      const y = s.y + Math.sin(t / 1400 + i * 1.7) * 1.4 * rest;
      const r = s.r + Math.sin(t / 1900 + i * 1.1) * 0.5 * rest;
      tl.cur = s;
      tl.el.style.opacity = s.a.toFixed(3);
      tl.el.style.transform = `translate(${(s.x - s.w / 2).toFixed(1)}px, ${(y - s.h / 2).toFixed(1)}px) rotate(${r.toFixed(2)}deg)`;
      if (Math.abs(tl.w - s.w) > 0.05 || Math.abs(tl.h - s.h) > 0.05) {
        tl.el.style.width = `${s.w.toFixed(1)}px`;
        tl.el.style.height = `${s.h.toFixed(1)}px`;
        tl.w = s.w;
        tl.h = s.h;
      }
      const g = i === BIG ? 0 : 1 - c;
      const f = g > 0.001 ? `grayscale(${g.toFixed(3)})` : "none";
      if (tl.img.style.filter !== f) tl.img.style.filter = f;
    });
    // the words: the old page fades out at once, the new one comes in as the photos settle
    pages.forEach((pg, j) => {
      let o = 0;
      if (j === page) o = prev < 0 ? 1 : clamp((e - TEXT_IN) / 800);
      else if (j === prev) o = 1 - clamp(e / 450);
      const on = o > 0.001;
      if (pg.classList.contains("t36-on") !== on) pg.classList.toggle("t36-on", on);
      pg.style.opacity = o.toFixed(3);
    });
    // the ink marks of the tap
    const q = (t - burstT0) / 620;
    marks.forEach((el, k) => {
      const m = MARKS[k];
      if (q < 0 || q > 1.2) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        return;
      }
      const u = clamp(q - (m.dash ? 0 : 0.08));
      const rr = m.r0 + (m.r1 - m.r0) * easeOut(u);
      const a = (m.ang * Math.PI) / 180;
      const o = u < 0.15 ? u / 0.15 : 1 - Math.pow((u - 0.15) / 0.85, 1.6);
      const turn = m.dash ? m.ang + 90 : (k % 2 ? 1 : -1) * 25 * u;
      const sc = m.dash ? 1 - 0.35 * u : 0.8 + 0.3 * Math.sin(Math.PI * u);
      el.style.opacity = Math.max(0, o).toFixed(3);
      el.style.transform = `translate(${(Math.cos(a) * rr).toFixed(1)}px, ${(Math.sin(a) * rr).toFixed(1)}px) translate(-50%, -50%) rotate(${turn.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    });
    // the heart fills a little more with each page: the level rises over a second, its edge sloshes, then calms
    const lv = (j: number) => (j + 1) / pages.length;
    const from = lv(prev < 0 ? page : prev);
    const qq = clamp((e - 150) / 1100);
    const level = from + (lv(page) - from) * easeIO(qq);
    const amp = 2 + (reduced || prev < 0 ? 0 : 7 * Math.sin(Math.PI * qq));
    const top = (1 - level) * 100;
    const pts: string[] = [];
    for (let x = 0; x <= 100; x += 5) pts.push(`${x}% ${(top + amp * Math.sin(x / 16 + t / 260)).toFixed(2)}%`);
    const clip = `polygon(${pts.join(",")}, 100% 100%, 0% 100%)`;
    fill.style.clipPath = clip;
    fill.style.setProperty("-webkit-clip-path", clip);
  };

  const loop = () => {
    step(performance.now());
    raf = requestAnimationFrame(loop);
  };

  const go = (to: number) => {
    if (to === page || to < 0 || to > LAST) return;
    layout();
    tiles.forEach((tl) => (tl.from = tl.cur ? { ...tl.cur } : null));
    // the photos settle from the top of the page down; the unused ones leave at once
    tiles
      .map((tl, i) => ({ tl, i, r: target(to, i) }))
      .sort((a, b) => (a.r.a !== b.r.a ? b.r.a - a.r.a : a.r.y - b.r.y || a.r.x - b.r.x))
      .forEach((o, k) => (o.tl.order = reduced ? 0 : o.r.a > 0.5 ? k : (o.i % 4) * 0.5));
    colorFrom = opened ? 1 : 0;
    opened = true;
    prev = page;
    page = to;
    t0 = performance.now() - (reduced ? DUR * 3 : 0);
    burstT0 = reduced ? -1e9 : performance.now();
    stage.dataset.page = String(page);
    pages.forEach((pg, j) => j === page && (pg.scrollTop = 0));
    back.classList.toggle("t36-back-on", page > 1);
    hint.textContent = page === LAST ? "xem lại" : "";
  };
  const next = () => go(page === LAST ? 1 : page + 1);
  const before = () => page > 1 && go(page - 1);

  // the layout changed (a gift card opened, fonts or photos loaded): the photos glide to the new spots
  const refresh = () => {
    layout();
    tiles.forEach((tl) => (tl.from = tl.cur ? { ...tl.cur } : null));
    tiles.forEach((tl) => (tl.order = 0));
    prev = page;
    t0 = performance.now() - TEXT_IN - 800;
  };

  // a swipe turns the page too: up for the next, down for the one before; not while a long page scrolls
  let sy: number | null = null;
  let sx = 0;
  let scroller: HTMLElement | null = null;
  const onStart = (ev: TouchEvent) => {
    const el = ev.target as HTMLElement;
    if (el.closest("input, textarea, select")) {
      sy = null;
      return;
    }
    sy = ev.touches[0].clientY;
    sx = ev.touches[0].clientX;
    scroller = el.closest<HTMLElement>(".t36-scroll");
  };
  const onEnd = (ev: TouchEvent) => {
    if (sy == null) return;
    const dy = ev.changedTouches[0].clientY - sy;
    const dx = ev.changedTouches[0].clientX - sx;
    sy = null;
    if (Math.abs(dy) < 45 || Math.abs(dy) < Math.abs(dx) * 1.4) return;
    if (scroller) {
      const atTop = scroller.scrollTop <= 2;
      const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      if ((dy < 0 && !atEnd) || (dy > 0 && !atTop)) return;
    }
    if (dy < 0) next();
    else before();
  };
  let wheelAt = 0;
  const onWheel = (ev: WheelEvent) => {
    if (Math.abs(ev.deltaY) < 20 || performance.now() - wheelAt < 900) return;
    if ((ev.target as HTMLElement).closest(".t36-scroll")) return;
    wheelAt = performance.now();
    if (ev.deltaY > 0) next();
    else before();
  };

  const onScroll = () => measure();
  const ro = new ResizeObserver(() => layout());
  ro.observe(stage);
  pages.forEach((pg) => pg.addEventListener("scroll", onScroll, { passive: true }));
  btn.addEventListener("click", next);
  back.addEventListener("click", before);
  stage.addEventListener("touchstart", onStart, { passive: true });
  stage.addEventListener("touchend", onEnd, { passive: true });
  stage.addEventListener("wheel", onWheel, { passive: true });
  document.fonts?.ready.then(layout);
  stage.querySelectorAll("img").forEach((im) => !im.complete && im.addEventListener("load", layout, { once: true }));

  layout();
  stage.dataset.page = "0";
  stage.dataset.pages = String(pages.length);
  hint.textContent = "chạm vào trái tim";
  loop();

  return {
    refresh,
    go,
    destroy: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      pages.forEach((pg) => pg.removeEventListener("scroll", onScroll));
      btn.removeEventListener("click", next);
      back.removeEventListener("click", before);
      stage.removeEventListener("touchstart", onStart);
      stage.removeEventListener("touchend", onEnd);
      stage.removeEventListener("wheel", onWheel);
    },
  };
}
