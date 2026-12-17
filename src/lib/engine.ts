/* Demo stage runtime: clocks, modes (?rec, ?t=, ?demo=0), window.__render, reduced motion, the virtual cursor.
   The demo only moves a cursor and presses it; every change goes through the component's own model events. */
import type { Controller } from '../components/PullCord';
import { clamp, outCubic } from './math';
import { cursorAt, EVENTS, STEP, T } from './demo';

export const STAGE_W = 1440, STAGE_H = 900;

declare global {
  interface Window { __render?: (t: number) => void; __T?: number }
}

export const query = new URLSearchParams(location.search);
export const REC = query.has('rec');

interface StageEls { stage: HTMLElement; cursor: SVGSVGElement; cursorRing: SVGCircleElement }

export function startStage(el: StageEls, ctrl: Controller) {
  const { m } = ctrl;
  const T_PARAM = query.has('t') ? parseFloat(query.get('t') ?? '') || 0 : null;
  const NO_DEMO = query.get('demo') === '0';
  const RM = !REC && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the scene is 1440 × 900 and scales to the window; on a narrow screen it zooms to the component */
  const fit = () => {
    const vw = innerWidth, vh = innerHeight, f = Math.min(vw / STAGE_W, vh / STAGE_H);
    const k = REC ? f : Math.max(f, Math.min(vw / 470, vh / 750, .85));
    const w = REC ? STAGE_W : vw / k, h = REC ? STAGE_H : vh / k;
    Object.assign(el.stage.style, { width: w + 'px', height: h + 'px', transform: `translate(${((vw - w * k) / 2).toFixed(2)}px,${((vh - h * k) / 2).toFixed(2)}px) scale(${k})` });
  };
  addEventListener('resize', fit); fit();

  let mode: 'live' | 'demo' = 'live', demoT = 0, demoN = 0, evK = 0, paused = false, takeWall = 0, lastInput = 0, lastWall = 0;
  let vc: { x: number; y: number; down: boolean; downT: number } | null = null;

  const anchor = ctrl.anchor;
  function demoStep(n: number) {
    const t = n * STEP; m.advance(t);
    const [x, y] = cursorAt(t, anchor), S = m.S;
    if (!vc) vc = { x, y, down: false, downT: -9 };
    m.ptrMove(x, y);
    while (evK < EVENTS.length && EVENTS[evK][0] <= t + 1e-9) {
      const ev = EVENTS[evK++][1], ps = m.pose(t);
      if (ev === 'down') { vc.down = true; vc.downT = t; if (m.inTag(ps, x, y)) m.tagDown(x, y, 'demo'); else S.pressed = ctrl.idAt(x, y); }
      else { vc.down = false; if (S.drag) m.tagUp('demo'); else if (S.pressed) { const id = S.pressed; S.pressed = null; if (ctrl.idAt(x, y) === id) m.action(id, 'demo'); } }
    }
    vc.x = x; vc.y = y;
    S.hover = S.drag ? 'tag' : ctrl.idAt(x, y);
  }
  const restart = () => { m.reset(0); demoN = 0; evK = 0; vc = null; };
  function seekDemo(td: number) {
    if (td < (demoN - 1) * STEP - 1e-9) restart();
    while (demoN * STEP <= td + 1e-9) { demoStep(demoN); demoN++; }
  }
  function startDemo() {
    const prev = m.S.theme; m.reset(prev);
    if (prev !== 0) m.select(0, 'demo', 'swatch');
    mode = 'demo'; demoT = 0; demoN = 0; evK = 0; paused = false; takeWall = 0; vc = null;
  }
  function takeover() {
    if (REC) return false;
    lastInput = performance.now();
    if (mode === 'demo') {
      mode = 'live'; takeWall = lastInput; lastWall = lastInput;
      const S = m.S;
      if (S.drag) m.tagUp('demo', true);
      S.hover = null; S.pressed = null; S.ptr = null;
    }
    return true;
  }
  function tick(now: number) {
    const dt = clamp((now - lastWall) / 1000, 0, .1); lastWall = now;
    if (mode === 'live') m.advance(m.S.t + dt);
    else if (!paused) {
      demoT += dt;
      if (demoT >= T) { demoT -= T; restart(); }
      seekDemo(demoT);
    }
  }

  ctrl.setHooks({
    wake(kind, x, y, pointerType) {
      if (REC) return false;
      if (mode === 'demo' && kind === 'move' && pointerType === 'mouse' && !ctrl.inRegion(x ?? 0, y ?? 0)) return false;
      if (!takeover()) return false;
      tick(performance.now());
      return true;
    },
    demoOn: () => mode === 'demo',
  });

  /* drawing: the component, the page colour, the virtual cursor */
  let baseShown = -1, baseKeyShown = '', themeShown = -1, themeKeyShown = '';
  const meta = document.querySelector('meta[name=theme-color]');
  function draw() {
    ctrl.draw();
    const S = m.S;
    if (baseShown !== S.base || baseKeyShown !== S.baseKey) {
      baseShown = S.base; baseKeyShown = S.baseKey;
      document.body.style.background = S.baseThemes[S.base].bg;
    }
    if (themeShown !== S.theme || themeKeyShown !== S.paletteKey) {
      themeShown = S.theme; themeKeyShown = S.paletteKey;
      meta?.setAttribute('content', S.themes[S.theme].bg);
    }
    let vo = 0;
    if (mode === 'demo' && vc) vo = 1; else if (vc && takeWall) vo = 1 - clamp((performance.now() - takeWall) / 180, 0, 1);
    if (vo <= 0 || !vc) { el.cursor.style.opacity = '0'; return; }
    const k = m.geo.k;
    el.cursor.style.opacity = vo.toFixed(3);
    el.cursor.style.transform = `translate(${(vc.x * k - 3).toFixed(1)}px,${(vc.y * k - 2.5).toFixed(1)}px) scale(${vc.down ? .88 : 1})`;
    const rp = clamp((S.t - vc.downT) / .4, 0, 1);
    el.cursorRing.setAttribute('r', (4 + 18 * outCubic(rp)).toFixed(1));
    el.cursorRing.setAttribute('stroke-opacity', (vc.downT < 0 ? 0 : .9 * (1 - rp)).toFixed(3));
    el.cursorRing.setAttribute('stroke', S.themes[S.theme].fg);
  }

  window.__T = T;
  window.__render = t => {        // any demo frame on a virtual clock: same t → same frame
    t = ((t % T) + T) % T;
    if (mode !== 'demo') { restart(); mode = 'demo'; }
    paused = true; demoT = t; seekDemo(t); draw();
  };

  const onKey = (e: KeyboardEvent) => {
    if (REC) { e.stopPropagation(); return; }
    const tgt = e.target instanceof Element ? e.target : null;
    if (tgt && (tgt.closest('[data-banner-modal]') || tgt.matches('input, textarea, select'))) return;
    const onBtn = tgt && tgt.closest('button');
    if (e.key === ' ' && !onBtn) { e.preventDefault(); e.stopPropagation(); if (mode === 'demo') paused = !paused; return; }
    if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey) { e.stopPropagation(); startDemo(); lastWall = performance.now(); }
  };
  addEventListener('keydown', onKey, true);

  let raf = 0, stopped = false;
  function frame(now: number) {
    tick(now);
    if (mode === 'live' && !RM && !NO_DEMO && T_PARAM === null && !m.S.drag && !document.hidden && now - lastInput > 10000) startDemo();
    draw();
    raf = requestAnimationFrame(frame);
  }

  const stored = ctrl.stored();
  if (REC) { mode = 'demo'; paused = true; }
  else if (T_PARAM !== null) { startDemo(); demoT = clamp(T_PARAM, 0, T - STEP); paused = true; }
  else if (RM || NO_DEMO || stored >= 0) { m.reset(stored >= 0 ? stored : 0); mode = 'live'; }
  else startDemo();
  lastWall = lastInput = performance.now();
  draw();

  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    if (stopped) return;
    ctrl.layout();
    if (mode === 'demo') { const td = demoT; restart(); seekDemo(td); }
    draw();
    document.documentElement.dataset.ready = '1';
    if (!REC) raf = requestAnimationFrame(n => { lastWall = n; lastInput = n; raf = requestAnimationFrame(frame); });
  });

  return { stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('keydown', onKey, true); delete window.__render; } };
}
